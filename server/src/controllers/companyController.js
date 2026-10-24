const Company = require('../models/Company');
const User = require('../models/User');
const Task = require('../models/Task');
const { testMongoConnection, withTenantContext } = require('../config/tenantManager');

/**
 * Helper to compute validity status and days remaining
 */
const getCompanyValidityInfo = (company) => {
  const now = new Date();
  const startDate = company.startDate ? new Date(company.startDate) : null;
  const endDate = company.endDate ? new Date(company.endDate) : null;

  let validityStatus = 'active';
  let daysRemaining = 0;

  if (company.isActive === false) {
    validityStatus = 'inactive';
  } else if (endDate) {
    const endOfDay = new Date(endDate);
    endOfDay.setHours(23, 59, 59, 999);

    if (now > endOfDay) {
      validityStatus = 'expired';
      const diffMs = now - endOfDay;
      daysRemaining = -Math.ceil(diffMs / (1000 * 60 * 60 * 24));
    } else {
      if (startDate) {
        const startOfDay = new Date(startDate);
        startOfDay.setHours(0, 0, 0, 0);

        if (now < startOfDay) {
          validityStatus = 'upcoming';
        }
      }
      const diffMs = endOfDay - now;
      daysRemaining = Math.max(0, Math.ceil(diffMs / (1000 * 60 * 60 * 24)));
    }
  }

  return { validityStatus, daysRemaining };
};

/**
 * @desc    Get all companies (Super Admin only)
 * @route   GET /api/companies
 * @access  Private (Super Admin)
 */
const getCompanies = async (req, res, next) => {
  try {
    const { search, status, sortBy = 'createdAt', sortOrder = 'desc' } = req.query;

    const query = {};

    if (search && search.trim()) {
      const q = search.trim();
      query.$or = [
        { name: { $regex: q, $options: 'i' } },
        { email: { $regex: q, $options: 'i' } },
        { mobile: { $regex: q, $options: 'i' } },
        { city: { $regex: q, $options: 'i' } },
        { mongoDbIdentifier: { $regex: q, $options: 'i' } },
      ];
    }

    if (status === 'active') {
      query.isActive = true;
      query.endDate = { $gte: new Date(new Date().setHours(0, 0, 0, 0)) };
    } else if (status === 'inactive') {
      query.isActive = false;
    } else if (status === 'expired') {
      query.endDate = { $lt: new Date(new Date().setHours(0, 0, 0, 0)) };
    }

    const sortOptions = {};
    sortOptions[sortBy] = sortOrder === 'asc' ? 1 : -1;

    const companies = await Company.find(query)
      .select('-mongoDbPassword -cloudinaryApiSecret -password')
      .populate('adminUser', 'name email role mobile isActive')
      .sort(sortOptions)
      .lean();

    // Attach userCount and taskCount for each company
    const companyIds = companies.map((c) => c._id);
    const [userCounts, taskCounts] = await Promise.all([
      User.aggregate([
        { $match: { company: { $in: companyIds }, isCompanyAccount: { $ne: true } } },
        { $group: { _id: '$company', count: { $sum: 1 } } },
      ]),
      Task.aggregate([
        { $match: { company: { $in: companyIds } } },
        { $group: { _id: '$company', count: { $sum: 1 } } },
      ]),
    ]);

    const userCountMap = {};
    userCounts.forEach((u) => {
      userCountMap[u._id.toString()] = u.count;
    });

    const taskCountMap = {};
    taskCounts.forEach((t) => {
      taskCountMap[t._id.toString()] = t.count;
    });

    const result = companies.map((company) => {
      const { validityStatus, daysRemaining } = getCompanyValidityInfo(company);
      const isExpired = validityStatus === 'expired';
      const cId = company._id.toString();
      return {
        ...company,
        companyName: company.name,
        companyEmail: company.email,
        isExpired,
        validityStatus,
        daysRemaining,
        userCount: userCountMap[cId] || 0,
        taskCount: taskCountMap[cId] || 0,
      };
    });

    res.json({
      success: true,
      count: result.length,
      data: result,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Get single company details
 * @route   GET /api/companies/:id
 * @access  Private (Super Admin or Company Admin of that company)
 */
const getCompanyById = async (req, res, next) => {
  try {
    const { id } = req.params;

    // Access check: Super Admin or member of that company
    if (req.user.role !== 'super_admin' && (!req.user.company || req.user.company._id?.toString() !== id && req.user.company.toString() !== id)) {
      return res.status(403).json({
        success: false,
        message: 'Access denied. You can only view your own company details.',
      });
    }

    const company = await Company.findById(id)
      .select('-mongoDbPassword -cloudinaryApiSecret -password')
      .populate('adminUser', 'name email role mobile isActive')
      .lean();

    if (!company) {
      return res.status(404).json({
        success: false,
        message: 'Company not found',
      });
    }

    const [userCount, taskCount] = await Promise.all([
      User.countDocuments({ company: company._id, isCompanyAccount: { $ne: true } }),
      Task.countDocuments({ company: company._id }),
    ]);

    const { validityStatus, daysRemaining } = getCompanyValidityInfo(company);
    const isExpired = validityStatus === 'expired';

    res.json({
      success: true,
      data: {
        ...company,
        companyName: company.name,
        companyEmail: company.email,
        isExpired,
        validityStatus,
        daysRemaining,
        userCount,
        taskCount,
      },
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Create a new company & auto-provision Company Admin account
 * @route   POST /api/companies
 * @access  Private (Super Admin)
 */
const createCompany = async (req, res, next) => {
  try {
    const {
      name,
      email,
      mobile,
      password,
      addressLine1,
      addressLine2,
      city,
      state,
      country,
      postalCode,
      startDate,
      endDate,
      mongoDbIdentifier,
      mongoDbHost,
      mongoDbPort,
      mongoDbUser,
      mongoDbPassword,
      mongoDbUri,
      cloudinaryCloudName,
      cloudinaryApiKey,
      cloudinaryApiSecret,
    } = req.body;

    const finalName = (name || req.body.companyName || '').trim();
    const finalEmail = (email || req.body.companyEmail || '').trim().toLowerCase();
    const finalMobile = (mobile || req.body.companyMobile || '').trim();
    const finalIdentifier = (mongoDbIdentifier || req.body.mongoDbDatabase || '').trim();

    if (!finalName) {
      return res.status(400).json({ success: false, message: 'Company name is required' });
    }
    if (!finalEmail) {
      return res.status(400).json({ success: false, message: 'Company email is required' });
    }
    if (!finalMobile) {
      return res.status(400).json({ success: false, message: 'Company mobile number is required' });
    }
    if (!password || password.length < 6) {
      return res.status(400).json({ success: false, message: 'Password must be at least 6 characters long' });
    }
    if (!startDate) {
      return res.status(400).json({ success: false, message: 'Validity start date is required' });
    }
    if (!endDate) {
      return res.status(400).json({ success: false, message: 'Validity end date is required' });
    }

    const cleanEmail = finalEmail;
    const cleanMobile = finalMobile;

    // Check duplicate company email
    const existingCompany = await Company.findOne({
      $or: [{ email: cleanEmail }, { mobile: cleanMobile }],
    });
    if (existingCompany) {
      return res.status(400).json({
        success: false,
        message: existingCompany.email === cleanEmail
          ? 'A company with this email address already exists'
          : 'A company with this mobile number already exists',
      });
    }

    // Check if user with this email or mobile already exists
    const existingUser = await User.findOne({
      $or: [{ email: cleanEmail }, { mobile: cleanMobile }],
    });
    if (existingUser) {
      return res.status(400).json({
        success: false,
        message: existingUser.email === cleanEmail
          ? 'A user account with this email address already exists'
          : 'A user account with this mobile number already exists',
      });
    }

    // 1. Create Company record
    const company = await Company.create({
      name: name.trim(),
      email: cleanEmail,
      mobile: cleanMobile,
      password,
      addressLine1: addressLine1?.trim() || '',
      addressLine2: addressLine2?.trim() || '',
      city: city?.trim() || '',
      state: state?.trim() || '',
      country: country?.trim() || 'India',
      postalCode: postalCode?.trim() || '',
      startDate: new Date(startDate),
      endDate: new Date(endDate),
      isActive: true,
      mongoDbIdentifier: mongoDbIdentifier?.trim() || '',
      mongoDbHost: mongoDbHost?.trim() || '',
      mongoDbPort: mongoDbPort ? Number(mongoDbPort) : 27017,
      mongoDbUser: mongoDbUser?.trim() || '',
      mongoDbPassword: mongoDbPassword?.trim() || '',
      mongoDbUri: mongoDbUri?.trim() || '',
      cloudinaryCloudName: cloudinaryCloudName?.trim() || '',
      cloudinaryApiKey: cloudinaryApiKey?.trim() || '',
      cloudinaryApiSecret: cloudinaryApiSecret?.trim() || '',
      allowCompanyUserCreation: req.body.allowCompanyUserCreation !== undefined ? Boolean(req.body.allowCompanyUserCreation) : false,
    });

    // 2. Provision initial Company Admin User (Root Tenant Account)
    const adminUser = await User.create({
      name: `${name.trim()} Admin`,
      email: cleanEmail,
      mobile: cleanMobile,
      password,
      role: 'admin',
      company: company._id,
      isCompanyAccount: true,
      isActive: true,
      approvalStatus: 'Approved',
      permissions: [
        'view_task',
        'create_task',
        'assign_task',
        'edit_task',
        'change_status',
        'complete_task',
        'cancel_task',
        'view_doer_score',
        'view_task_reports',
        'manage_task_settings',
        'manage_frequency',
        'manage_holidays',
        'manage_weekly_off',
        'manage_users',
      ],
    });

    // Link admin user to company
    company.adminUser = adminUser._id;
    await company.save();



    const { validityStatus, daysRemaining } = getCompanyValidityInfo(company);

    res.status(201).json({
      success: true,
      message: `Company "${company.name}" and Company Admin account created successfully!`,
      data: {
        _id: company._id,
        name: company.name,
        email: company.email,
        mobile: company.mobile,
        city: company.city,
        state: company.state,
        country: company.country,
        startDate: company.startDate,
        endDate: company.endDate,
        isActive: company.isActive,
        mongoDbIdentifier: company.mongoDbIdentifier,
        cloudinaryCloudName: company.cloudinaryCloudName,
        adminUser: {
          _id: adminUser._id,
          name: adminUser.name,
          email: adminUser.email,
          role: adminUser.role,
        },
        validityStatus,
        daysRemaining,
        userCount: 1,
        taskCount: 0,
      },
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Update company details
 * @route   PUT /api/companies/:id
 * @access  Private (Super Admin, or Company Admin of that company)
 */
const updateCompany = async (req, res, next) => {
  try {
    const { id } = req.params;

    if (req.user.role !== 'super_admin' && (!req.user.company || req.user.company._id?.toString() !== id && req.user.company.toString() !== id)) {
      return res.status(403).json({
        success: false,
        message: 'Access denied. You can only update your own company.',
      });
    }

    const company = await Company.findById(id);
    if (!company) {
      return res.status(404).json({ success: false, message: 'Company not found' });
    }

    const isSuperAdmin = req.user.role === 'super_admin';

    // Allowable fields to update
    const {
      name,
      email,
      mobile,
      addressLine1,
      addressLine2,
      city,
      state,
      country,
      postalCode,
      startDate,
      endDate,
      isActive,
      mongoDbIdentifier,
      mongoDbHost,
      mongoDbPort,
      mongoDbUser,
      mongoDbPassword,
      mongoDbUri,
      cloudinaryCloudName,
      cloudinaryApiKey,
      cloudinaryApiSecret,
    } = req.body;

    if (name) company.name = name.trim();
    if (mobile) company.mobile = mobile.trim();
    if (addressLine1 !== undefined) company.addressLine1 = addressLine1?.trim() || '';
    if (addressLine2 !== undefined) company.addressLine2 = addressLine2?.trim() || '';
    if (city !== undefined) company.city = city?.trim() || '';
    if (state !== undefined) company.state = state?.trim() || '';
    if (country !== undefined) company.country = country?.trim() || 'India';
    if (postalCode !== undefined) company.postalCode = postalCode?.trim() || '';
    if (mongoDbIdentifier !== undefined) company.mongoDbIdentifier = mongoDbIdentifier?.trim() || '';
    if (cloudinaryCloudName !== undefined) company.cloudinaryCloudName = cloudinaryCloudName?.trim() || '';
    if (cloudinaryApiKey !== undefined) company.cloudinaryApiKey = cloudinaryApiKey?.trim() || '';

    // Protected fields updated only if provided
    if (cloudinaryApiSecret) company.cloudinaryApiSecret = cloudinaryApiSecret.trim();
    if (mongoDbPassword) company.mongoDbPassword = mongoDbPassword.trim();
    if (mongoDbHost) company.mongoDbHost = mongoDbHost.trim();
    if (mongoDbUser) company.mongoDbUser = mongoDbUser.trim();
    if (mongoDbUri) company.mongoDbUri = mongoDbUri.trim();
    if (mongoDbPort) company.mongoDbPort = Number(mongoDbPort);

    // Super Admin privileged updates
    if (isSuperAdmin) {
      if (startDate) company.startDate = new Date(startDate);
      if (endDate) company.endDate = new Date(endDate);
      if (isActive !== undefined) company.isActive = Boolean(isActive);
      if (req.body.allowCompanyUserCreation !== undefined) {
        company.allowCompanyUserCreation = Boolean(req.body.allowCompanyUserCreation);
      }
      if (email && email.toLowerCase().trim() !== company.email) {
        const cleanEmail = email.toLowerCase().trim();
        const existing = await Company.findOne({ email: cleanEmail, _id: { $ne: company._id } });
        if (existing) {
          return res.status(400).json({ success: false, message: 'Email already used by another company' });
        }
        company.email = cleanEmail;
      }
    }

    await company.save();

    const { validityStatus, daysRemaining } = getCompanyValidityInfo(company);

    res.json({
      success: true,
      message: 'Company updated successfully',
      data: {
        _id: company._id,
        name: company.name,
        email: company.email,
        mobile: company.mobile,
        addressLine1: company.addressLine1,
        addressLine2: company.addressLine2,
        city: company.city,
        state: company.state,
        country: company.country,
        postalCode: company.postalCode,
        startDate: company.startDate,
        endDate: company.endDate,
        isActive: company.isActive,
        mongoDbIdentifier: company.mongoDbIdentifier,
        cloudinaryCloudName: company.cloudinaryCloudName,
        validityStatus,
        daysRemaining,
      },
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Renew company validity (Super Admin only)
 * @route   POST /api/companies/:id/renew
 * @access  Private (Super Admin)
 */
const renewCompany = async (req, res, next) => {
  try {
    const { id } = req.params;
    const targetEndDate = req.body.endDate || req.body.newEndDate;
    const { startDate, activate = true } = req.body;

    if (!targetEndDate) {
      return res.status(400).json({
        success: false,
        message: 'Please provide a valid new End Date for renewal',
      });
    }

    const company = await Company.findById(id);
    if (!company) {
      return res.status(404).json({ success: false, message: 'Company not found' });
    }

    company.endDate = new Date(targetEndDate);
    if (startDate) {
      company.startDate = new Date(startDate);
    }
    if (activate) {
      company.isActive = true;
    }

    await company.save();

    const { validityStatus, daysRemaining } = getCompanyValidityInfo(company);

    res.json({
      success: true,
      message: `Company "${company.name}" renewed successfully until ${new Date(company.endDate).toLocaleDateString()}!`,
      data: {
        _id: company._id,
        name: company.name,
        startDate: company.startDate,
        endDate: company.endDate,
        isActive: company.isActive,
        validityStatus,
        daysRemaining,
      },
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Toggle company active/inactive status (Super Admin only)
 * @route   PATCH /api/companies/:id/status
 * @access  Private (Super Admin)
 */
const toggleCompanyStatus = async (req, res, next) => {
  try {
    const { id } = req.params;
    const company = await Company.findById(id);

    if (!company) {
      return res.status(404).json({ success: false, message: 'Company not found' });
    }

    const newStatus = !(company.isActive !== false);
    company.isActive = newStatus;
    await company.save();

    // Also toggle active status of company users
    await User.updateMany({ company: company._id }, { isActive: newStatus });

    const { validityStatus, daysRemaining } = getCompanyValidityInfo(company);

    res.json({
      success: true,
      message: `Company "${company.name}" is now ${newStatus ? 'Active' : 'Deactivated'}`,
      data: {
        _id: company._id,
        name: company.name,
        isActive: company.isActive,
        validityStatus,
        daysRemaining,
      },
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Delete company (Super Admin only)
 * @route   DELETE /api/companies/:id
 * @access  Private (Super Admin)
 */
const deleteCompany = async (req, res, next) => {
  try {
    const { id } = req.params;
    const company = await Company.findById(id);

    if (!company) {
      return res.status(404).json({ success: false, message: 'Company not found' });
    }

    // Cascade delete users and tasks of this company
    await Promise.all([
      User.deleteMany({ company: company._id }),
      Task.deleteMany({ company: company._id }),
      Company.findByIdAndDelete(id),
    ]);

    res.json({
      success: true,
      message: `Company "${company.name}" and associated records deleted successfully.`,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Get all users belonging to a company
 * @route   GET /api/companies/:id/users
 * @access  Private (Super Admin or Company Admin of that company)
 */
const getCompanyUsers = async (req, res, next) => {
  try {
    const { id } = req.params;

    if (req.user.role !== 'super_admin' && (!req.user.company || req.user.company._id?.toString() !== id && req.user.company.toString() !== id)) {
      return res.status(403).json({
        success: false,
        message: 'Access denied. You can only view users of your own company.',
      });
    }

    const companyRec = await Company.findById(id).select('adminUser email mongoDbUri name');
    const userQuery = {
      company: id,
      isCompanyAccount: { $ne: true },
    };
    if (companyRec?.adminUser) userQuery._id = { $ne: companyRec.adminUser };
    if (companyRec?.email) userQuery.email = { $ne: companyRec.email.toLowerCase() };

    const executeUserQuery = async () => {
      return await User.find(userQuery)
        .select('-password')
        .populate('reportingManager', 'name email role')
        .populate('department', 'departmentName departmentCode')
        .populate('designation', 'designationName designationCode level')
        .sort({ createdAt: -1 });
    };

    const users = await executeUserQuery();

    res.json({
      success: true,
      count: users.length,
      data: users,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Create a user inside a company
 * @route   POST /api/companies/:id/users
 * @access  Private (Super Admin or Company Admin of that company)
 */
const createCompanyUser = async (req, res, next) => {
  try {
    const { id } = req.params;
    const company = await Company.findById(id);
    if (!company) {
      return res.status(404).json({ success: false, message: 'Company not found' });
    }

    // Access check: Super Admin can ALWAYS create users in ANY company
    if (req.user.role !== 'super_admin') {
      const userCompId = req.user.company?._id?.toString() || req.user.company?.toString();
      if (!userCompId || userCompId !== id) {
        return res.status(403).json({
          success: false,
          message: 'Access denied. You can only create users in your own company.',
        });
      }

      // Strictly enforce: If Super Admin has NOT ticked allowCompanyUserCreation, company CANNOT create users!
      if (!company.allowCompanyUserCreation) {
        return res.status(403).json({
          success: false,
          message: 'Permission Restricted: Your company is not allowed to create users. Please contact Super Administrator to add users.',
        });
      }
    }

    const { name, email, mobile, password, role = 'sales_executive', isActive = true, permissions = [] } = req.body;

    if (!name || !name.trim()) {
      return res.status(400).json({ success: false, message: 'User name is required' });
    }
    if (!email || !email.trim()) {
      return res.status(400).json({ success: false, message: 'User email is required' });
    }
    if (!password || password.length < 6) {
      return res.status(400).json({ success: false, message: 'Password must be at least 6 characters' });
    }

    const cleanEmail = email.toLowerCase().trim();
    const existingUser = await User.findOne({ email: cleanEmail });
    if (existingUser) {
      return res.status(400).json({
        success: false,
        message: 'A user account with this email address already exists',
      });
    }

    // Role mapping: Super Admin cannot be created inside a company
    let targetRole = role.toLowerCase();
    if (targetRole === 'employee') targetRole = 'sales_executive';
    if (targetRole === 'manager') targetRole = 'sales_manager';
    if (targetRole === 'super_admin') {
      if (req.user.role !== 'super_admin') {
        targetRole = 'admin';
      }
    }

    const isSuperAdmin = req.user.role === 'super_admin';
    // If Super Admin adds user -> directly Approved and Active
    // If Company Admin adds user -> Pending Approval and Inactive until Super Admin approves
    const isApproved = isSuperAdmin;
    const approvalStatus = isApproved ? 'Approved' : 'Pending Approval';
    const activeState = isApproved ? Boolean(isActive) : false;

    const newUser = await User.create({
      name: name.trim(),
      email: cleanEmail,
      mobile: mobile?.trim() || null,
      password,
      role: targetRole,
      company: company._id,
      isActive: activeState,
      approvalStatus: approvalStatus,
      permissions: Array.isArray(permissions) ? permissions : ['view_task', 'change_status', 'complete_task'],
    });

    // If added by Company Admin, also create a RegistrationRequest for Super Admin approval queue
    if (!isSuperAdmin) {
      const RegistrationRequest = require('../models/RegistrationRequest');
      await RegistrationRequest.create({
        company: company._id,
        name: name.trim(),
        email: cleanEmail,
        password,
        role: targetRole,
        mobile: mobile?.trim() || '',
        status: 'Pending Approval',
        reason: `User creation request submitted by Company Admin of "${company.name}". Awaiting Super Admin approval.`,
      });
    }

    const responseMsg = isSuperAdmin
      ? `User "${newUser.name}" added to company "${company.name}" successfully (Directly Approved).`
      : `User "${newUser.name}" created successfully and submitted to Super Admin for approval!`;

    res.status(201).json({
      success: true,
      message: responseMsg,
      isApproved,
      approvalStatus,
      data: {
        _id: newUser._id,
        name: newUser.name,
        email: newUser.email,
        mobile: newUser.mobile,
        role: newUser.role,
        company: company._id,
        isActive: newUser.isActive,
        approvalStatus: newUser.approvalStatus,
        permissions: newUser.permissions,
        createdAt: newUser.createdAt,
      },
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Get tasks belonging to a company
 * @route   GET /api/companies/:id/tasks
 * @access  Private (Super Admin or Company Admin of that company)
 */
const getCompanyTasks = async (req, res, next) => {
  try {
    const { id } = req.params;

    if (req.user.role !== 'super_admin' && (!req.user.company || req.user.company._id?.toString() !== id && req.user.company.toString() !== id)) {
      return res.status(403).json({
        success: false,
        message: 'Access denied.',
      });
    }

    const companyRec = await Company.findById(id).select('mongoDbUri name');

    const executeTaskQuery = async () => {
      return await Task.find({ company: id })
        .populate('assignedTo', 'name email role')
        .populate('assignedBy', 'name email role')
        .sort({ createdAt: -1 })
        .limit(300);
    };

    const tasks = await executeTaskQuery();

    res.json({
      success: true,
      count: tasks.length,
      data: tasks,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Get reports and analytics for a company
 * @route   GET /api/companies/:id/reports
 * @access  Private (Super Admin or Company Admin)
 */
const getCompanyReports = async (req, res, next) => {
  try {
    const { id } = req.params;

    if (req.user.role !== 'super_admin' && (!req.user.company || req.user.company._id?.toString() !== id && req.user.company.toString() !== id)) {
      return res.status(403).json({
        success: false,
        message: 'Access denied.',
      });
    }

    const [tasks, users] = await Promise.all([
      Task.find({ company: id }).lean(),
      User.find({ company: id }).select('name email role isActive').lean(),
    ]);

    const totalTasks = tasks.length;
    let completed = 0;
    let pending = 0;
    let inProgress = 0;
    let delayed = 0;
    let cancelled = 0;

    const byPriority = { low: 0, medium: 0, high: 0, urgent: 0 };
    const userStatsMap = {};

    users.forEach((u) => {
      userStatsMap[u._id.toString()] = {
        _id: u._id,
        name: u.name,
        email: u.email,
        role: u.role,
        total: 0,
        completed: 0,
        pending: 0,
        inProgress: 0,
      };
    });

    const now = new Date();
    let overdueCount = 0;

    tasks.forEach((t) => {
      const s = (t.status || 'pending').toLowerCase();
      if (s === 'completed') completed++;
      else if (s === 'in_progress') inProgress++;
      else if (s === 'delayed') delayed++;
      else if (s === 'cancelled') cancelled++;
      else pending++;

      const p = (t.priority || 'medium').toLowerCase();
      if (byPriority[p] !== undefined) byPriority[p]++;

      if (t.dueDate && new Date(t.dueDate) < now && s !== 'completed' && s !== 'cancelled') {
        overdueCount++;
      }

      if (t.assignedTo) {
        const uId = t.assignedTo.toString();
        if (userStatsMap[uId]) {
          userStatsMap[uId].total++;
          if (s === 'completed') userStatsMap[uId].completed++;
          else if (s === 'in_progress') userStatsMap[uId].inProgress++;
          else userStatsMap[uId].pending++;
        }
      }
    });

    const completionRate = totalTasks > 0 ? Math.round((completed / totalTasks) * 100) : 0;

    res.json({
      success: true,
      data: {
        summary: {
          totalTasks,
          completed,
          pending,
          inProgress,
          delayed,
          cancelled,
          overdueCount,
          completionRate,
          totalUsers: users.length,
        },
        byPriority,
        byStatus: {
          completed,
          pending,
          in_progress: inProgress,
          delayed,
          cancelled,
        },
        userPerformance: Object.values(userStatsMap),
      },
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Test MongoDB connection URL
 * @route   POST /api/companies/test-db
 * @access  Private (Super Admin)
 */
const testDbConnection = async (req, res, next) => {
  try {
    const { mongoDbUri } = req.body;
    if (!mongoDbUri || !mongoDbUri.trim()) {
      return res.status(400).json({ success: false, message: 'MongoDB Connection URL is required' });
    }
    const result = await testMongoConnection(mongoDbUri);
    return res.json(result);
  } catch (err) {
    return res.status(400).json({ success: false, message: err.message });
  }
};

/**
 * @desc    Approve a company user (Super Admin only)
 * @route   PATCH /api/companies/:id/users/:userId/approve
 * @access  Private (Super Admin)
 */
const approveCompanyUser = async (req, res, next) => {
  try {
    const { id, userId } = req.params;
    if (req.user.role !== 'super_admin') {
      return res.status(403).json({ success: false, message: 'Super Admin privilege required to approve users' });
    }

    const user = await User.findOne({ _id: userId, company: id });
    if (!user) {
      return res.status(404).json({ success: false, message: 'User not found in this company' });
    }

    user.approvalStatus = 'Approved';
    user.isActive = true;
    await user.save();

    // Also mark any corresponding registration request as Approved
    try {
      const RegistrationRequest = require('../models/RegistrationRequest');
      await RegistrationRequest.updateMany(
        { email: user.email.toLowerCase() },
        { status: 'Approved', approvedAt: new Date(), approvedBy: req.user._id }
      );
    } catch (e) {
      console.warn('[ApproveUser] RegistrationRequest sync note:', e.message);
    }

    res.json({
      success: true,
      message: `User "${user.name}" has been approved & activated successfully!`,
      data: {
        _id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
        isActive: user.isActive,
        approvalStatus: user.approvalStatus,
      },
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Reject a company user registration (Super Admin only)
 * @route   PATCH /api/companies/:id/users/:userId/reject
 * @access  Private (Super Admin)
 */
const rejectCompanyUser = async (req, res, next) => {
  try {
    const { id, userId } = req.params;
    if (req.user.role !== 'super_admin') {
      return res.status(403).json({ success: false, message: 'Super Admin privilege required to reject users' });
    }

    const user = await User.findOne({ _id: userId, company: id });
    if (!user) {
      return res.status(404).json({ success: false, message: 'User not found in this company' });
    }

    user.approvalStatus = 'Rejected';
    user.isActive = false;
    await user.save();

    try {
      const RegistrationRequest = require('../models/RegistrationRequest');
      await RegistrationRequest.updateMany(
        { email: user.email.toLowerCase() },
        { status: 'Rejected', rejectionReason: req.body.reason || 'Declined by Super Administrator' }
      );
    } catch (e) {
      console.warn('[RejectUser] RegistrationRequest sync note:', e.message);
    }

    res.json({
      success: true,
      message: `User "${user.name}" registration was rejected.`,
      data: {
        _id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
        isActive: user.isActive,
        approvalStatus: user.approvalStatus,
      },
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getCompanies,
  getCompanyById,
  createCompany,
  updateCompany,
  renewCompany,
  toggleCompanyStatus,
  deleteCompany,
  getCompanyUsers,
  createCompanyUser,
  approveCompanyUser,
  rejectCompanyUser,
  getCompanyTasks,
  getCompanyReports,
  testDbConnection,
};
