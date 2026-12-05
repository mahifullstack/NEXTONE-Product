const Company = require('../models/Company');
const User = require('../models/User');
const Task = require('../models/Task');
const Department = require('../models/Department');
const {
  testMongoConnection,
  withTenantContext,
  syncCompanyToTenantDb,
  syncUserToTenantDb,
  deleteUserFromTenantDb,
} = require('../config/tenantManager');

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

    // Attach userCount, taskCount, and departmentCount for each company
    const companyIds = companies.map((c) => c._id);
    const [userCounts, taskCounts, deptCounts] = await Promise.all([
      User.aggregate([
        { $match: { company: { $in: companyIds }, isCompanyAccount: { $ne: true } } },
        { $group: { _id: '$company', count: { $sum: 1 } } },
      ]),
      Task.aggregate([
        { $match: { company: { $in: companyIds } } },
        { $group: { _id: '$company', count: { $sum: 1 } } },
      ]),
      Department.aggregate([
        { $match: { $or: [{ company: { $in: companyIds } }, { companyId: { $in: companyIds } }] } },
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

    const departmentCountMap = {};
    deptCounts.forEach((d) => {
      if (d._id) departmentCountMap[d._id.toString()] = d.count;
    });

    // Populate counts from dedicated tenant databases when applicable
    await Promise.all(
      companies.map(async (company) => {
        if (company.mongoDbUri) {
          try {
            const [tCount, uCount, dCount] = await withTenantContext(company, async () => {
              return await Promise.all([
                Task.countDocuments({}),
                User.countDocuments({ isCompanyAccount: { $ne: true } }),
                Department.countDocuments({}),
              ]);
            });
            taskCountMap[company._id.toString()] = tCount;
            if (uCount > 0) userCountMap[company._id.toString()] = uCount;
            if (dCount > 0) departmentCountMap[company._id.toString()] = dCount;
          } catch (e) {
            // Keep master aggregate count on error
          }
        }
      })
    );

    const result = companies.map((company) => {
      const { validityStatus, daysRemaining } = getCompanyValidityInfo(company);
      const isExpired = validityStatus === 'expired';
      const cId = company._id.toString();
      const uLimit = company.userLimit || 5;
      const curUsers = userCountMap[cId] || 0;
      const isLimitExhausted = curUsers >= uLimit;
      const availableSlots = Math.max(0, uLimit - curUsers);
      return {
        ...company,
        companyName: company.name,
        companyEmail: company.email,
        isExpired,
        validityStatus,
        daysRemaining,
        userLimit: uLimit,
        userCount: curUsers,
        activeUsersCount: curUsers,
        availableSlots,
        isLimitExhausted,
        userSubscriptionStartDate: company.userSubscriptionStartDate,
        userSubscriptionEndDate: company.userSubscriptionEndDate,
        taskCount: taskCountMap[cId] || 0,
        departmentCount: departmentCountMap[cId] || 0,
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

    let userCount = 0;
    let taskCount = 0;
    let departmentCount = 0;

    if (company.mongoDbUri) {
      try {
        [userCount, taskCount, departmentCount] = await withTenantContext(company, async () => {
          return await Promise.all([
            User.countDocuments({ isCompanyAccount: { $ne: true } }),
            Task.countDocuments({}),
            Department.countDocuments({}),
          ]);
        });
      } catch (err) {
        console.error(`[getCompanyById] Failed counting tenant users/tasks/departments: ${err.message}`);
      }
    }

    if (!userCount && !taskCount && !departmentCount) {
      const [uC, tC, dC] = await Promise.all([
        User.countDocuments({ company: company._id, isCompanyAccount: { $ne: true } }),
        Task.countDocuments({ company: company._id }),
        Department.countDocuments({ $or: [{ company: company._id }, { companyId: company._id }] }),
      ]);
      userCount = userCount || uC;
      taskCount = taskCount || tC;
      departmentCount = departmentCount || dC;
    }

    const { validityStatus, daysRemaining } = getCompanyValidityInfo(company);
    const isExpired = validityStatus === 'expired';
    const uLimit = company.userLimit || 5;
    const isLimitExhausted = userCount >= uLimit;
    const availableSlots = Math.max(0, uLimit - userCount);

    res.json({
      success: true,
      data: {
        ...company,
        companyName: company.name,
        companyEmail: company.email,
        isExpired,
        validityStatus,
        daysRemaining,
        userLimit: uLimit,
        userCount,
        activeUsersCount: userCount,
        availableSlots,
        isLimitExhausted,
        userSubscriptionStartDate: company.userSubscriptionStartDate,
        userSubscriptionEndDate: company.userSubscriptionEndDate,
        taskCount,
        departmentCount,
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
    const cleanMobileDigits = finalMobile.replace(/\D/g, '');
    if (cleanMobileDigits.length !== 10) {
      return res.status(400).json({ success: false, message: 'Please provide a valid 10-digit mobile number' });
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

    // Validate tenant MongoDB URI if provided
    if (mongoDbUri && mongoDbUri.trim()) {
      const testResult = await testMongoConnection(mongoDbUri.trim());
      if (!testResult.success) {
        return res.status(400).json({
          success: false,
          message: `Tenant Database Connection Failed: ${testResult.message}. Please verify the MongoDB URL and ensure network access.`,
        });
      }
    }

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
      name: finalName,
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
      customDomain: req.body.customDomain ? req.body.customDomain.trim().toLowerCase() : '',
      companyLink: req.body.customDomain ? `https://${req.body.customDomain.trim().toLowerCase()}` : `${process.env.FRONTEND_URL || 'https://nexton.nexallianceit.com'}/login?company=${cleanEmail}`,
      allowCompanyUserCreation: req.body.allowCompanyUserCreation !== undefined ? Boolean(req.body.allowCompanyUserCreation) : false,
      allowCompanyDepartmentCreation: req.body.allowCompanyDepartmentCreation !== undefined ? Boolean(req.body.allowCompanyDepartmentCreation) : false,
      userLimit: req.body.userLimit ? Math.max(1, Number(req.body.userLimit)) : 5,
      userSubscriptionStartDate: req.body.userSubscriptionStartDate ? new Date(req.body.userSubscriptionStartDate) : new Date(startDate),
      userSubscriptionEndDate: req.body.userSubscriptionEndDate ? new Date(req.body.userSubscriptionEndDate) : new Date(endDate),
    });

    // 2. Provision initial Company Owner User (Root Tenant Account)
    const adminUser = await User.create({
      name: `${finalName} (Company Owner)`,
      email: cleanEmail,
      mobile: cleanMobile,
      password,
      role: 'owner',
      companyRole: 'owner',
      company: company._id,
      isCompanyAccount: true,
      isCompanyOwner: true,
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

    // 3. Immediately store and initialize this company & admin user directly inside the custom Tenant Database
    if (company.mongoDbUri && company.mongoDbUri.trim()) {
      try {
        await syncCompanyToTenantDb(company, password, company.mongoDbUri);
        await syncUserToTenantDb(adminUser, password, company.mongoDbUri);
        console.log(`[CreateCompany] Tenant database initialized for "${company.name}"`);
      } catch (tenantSyncErr) {
        console.error(`[CreateCompany] Tenant database sync note:`, tenantSyncErr.message);
      }
    }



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
        userLimit: company.userLimit || 5,
        userSubscriptionStartDate: company.userSubscriptionStartDate,
        userSubscriptionEndDate: company.userSubscriptionEndDate,
        availableSlots: Math.max(0, (company.userLimit || 5)),
        isLimitExhausted: false,
        userCount: 0,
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
    if (mobile) {
      const cleanDigits = mobile.replace(/\D/g, '');
      if (cleanDigits.length !== 10) {
        return res.status(400).json({ success: false, message: 'Please provide a valid 10-digit mobile number' });
      }
      company.mobile = cleanDigits;
    }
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

    // Password update (Reset Password from Company Edit modal)
    let updatedPasswordPlain = null;
    if (req.body.password && typeof req.body.password === 'string' && req.body.password.trim().length >= 6) {
      updatedPasswordPlain = req.body.password.trim();
      company.password = updatedPasswordPlain;
    }

    // Super Admin privileged updates
    if (isSuperAdmin) {
      if (startDate) company.startDate = new Date(startDate);
      if (endDate) company.endDate = new Date(endDate);
      if (isActive !== undefined) company.isActive = Boolean(isActive);
      if (req.body.allowCompanyUserCreation !== undefined) {
        company.allowCompanyUserCreation = Boolean(req.body.allowCompanyUserCreation);
      }
      if (req.body.allowCompanyDepartmentCreation !== undefined) {
        company.allowCompanyDepartmentCreation = Boolean(req.body.allowCompanyDepartmentCreation);
      }
      if (req.body.userLimit !== undefined) {
        const parsedLimit = Number(req.body.userLimit);
        if (!isNaN(parsedLimit) && parsedLimit > 0) {
          if (company.userLimit !== parsedLimit) {
            company.renewalHistory.push({
              renewedAt: new Date(),
              renewedBy: req.user._id,
              type: 'user_limit',
              previousLimit: company.userLimit || 5,
              newLimit: parsedLimit,
              additionalSlots: parsedLimit - (company.userLimit || 5),
              notes: req.body.renewalNotes || 'Direct user limit update by Super Admin',
            });
            company.userLimit = parsedLimit;
          }
        }
      }
      if (req.body.userSubscriptionStartDate !== undefined) {
        company.userSubscriptionStartDate = req.body.userSubscriptionStartDate ? new Date(req.body.userSubscriptionStartDate) : null;
      }
      if (req.body.userSubscriptionEndDate !== undefined) {
        company.userSubscriptionEndDate = req.body.userSubscriptionEndDate ? new Date(req.body.userSubscriptionEndDate) : null;
      }
      if (email && email.toLowerCase().trim() !== company.email) {
        const cleanEmail = email.toLowerCase().trim();
        const existing = await Company.findOne({ email: cleanEmail, _id: { $ne: company._id } });
        if (existing) {
          return res.status(400).json({ success: false, message: 'Email already used by another company' });
        }
        company.email = cleanEmail;
      }
      if (req.body.customDomain !== undefined) {
        company.customDomain = req.body.customDomain ? req.body.customDomain.trim().toLowerCase() : '';
        company.companyLink = company.customDomain
          ? `https://${company.customDomain}`
          : `${process.env.FRONTEND_URL || 'https://nextone-product-ydyq.vercel.app'}/?company=${company.companyCode || company._id}`;
      }
      if (req.body.cloudflareDnsRecordId !== undefined) {
        company.cloudflareDnsRecordId = req.body.cloudflareDnsRecordId?.trim() || '';
      }
      if (req.body.companyLink !== undefined && !company.customDomain) {
        company.companyLink = req.body.companyLink?.trim() || '';
      }
    }

    await company.save();

    // Sync user records permissions for company admin/owner
    try {
      const userUpdateFields = {};
      if (req.body.allowCompanyUserCreation !== undefined) {
        userUpdateFields.allowCompanyUserCreation = Boolean(req.body.allowCompanyUserCreation);
      }
      if (req.body.allowCompanyDepartmentCreation !== undefined) {
        userUpdateFields.allowCompanyDepartmentCreation = Boolean(req.body.allowCompanyDepartmentCreation);
      }
      if (Object.keys(userUpdateFields).length > 0) {
        await User.updateMany(
          {
            $or: [
              { company: company._id },
              ...(company.adminUser ? [{ _id: company.adminUser }] : []),
              ...(company.email ? [{ email: company.email.toLowerCase() }] : []),
            ]
          },
          { $set: userUpdateFields }
        );
      }
    } catch (uErr) {
      console.warn('[updateCompany] User permission sync note:', uErr.message);
    }

    let adminU = null;
    if (updatedPasswordPlain) {
      if (company.adminUser) {
        adminU = await User.findById(company.adminUser);
      }
      if (!adminU && company.email) {
        adminU = await User.findOne({ email: company.email.toLowerCase() });
      }
      if (adminU) {
        adminU.password = updatedPasswordPlain;
        await adminU.save();
      }
    }

    // ALWAYS sync company and admin user to tenant database if custom mongoDbUri is provided
    if (company.mongoDbUri && company.mongoDbUri.trim()) {
      try {
        await syncCompanyToTenantDb(company, updatedPasswordPlain, company.mongoDbUri);
        if (!adminU) {
          if (company.adminUser) {
            adminU = await User.findById(company.adminUser);
          }
          if (!adminU && company.email) {
            adminU = await User.findOne({ email: company.email.toLowerCase() });
          }
        }
        if (adminU) {
          await syncUserToTenantDb(adminU, updatedPasswordPlain, company.mongoDbUri);
        }
      } catch (tErr) {
        console.warn('[updateCompany] Tenant db sync note:', tErr.message);
      }
    }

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
        allowCompanyUserCreation: company.allowCompanyUserCreation,
        allowCompanyDepartmentCreation: company.allowCompanyDepartmentCreation,
        userLimit: company.userLimit || 5,
        userSubscriptionStartDate: company.userSubscriptionStartDate || null,
        userSubscriptionEndDate: company.userSubscriptionEndDate || null,
        renewalHistory: company.renewalHistory || [],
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
    };
    if (req.query.excludeCompanyAccount === 'true') {
      userQuery.isCompanyAccount = { $ne: true };
      if (companyRec?.adminUser) userQuery._id = { $ne: companyRec.adminUser };
      if (companyRec?.email) userQuery.email = { $ne: companyRec.email.toLowerCase() };
    }

    const executeUserQuery = async () => {
      return await User.find(userQuery)
        .select('-password')
        .populate('reportingManager', 'name email role')
        .populate('department', 'departmentName name departmentCode')
        .populate('departmentIds', 'departmentName name departmentCode')
        .populate('designation', 'designationName designationCode level')
        .sort({ createdAt: -1 });
    };

    let users;
    if (companyRec?.mongoDbUri) {
      users = await withTenantContext(companyRec, executeUserQuery);
      // Auto-sync fallback: If tenant DB has no users yet, replicate master users into tenant DB
      if (!users || users.length === 0) {
        const masterUsers = await executeUserQuery();
        if (masterUsers && masterUsers.length > 0) {
          for (const u of masterUsers) {
            await syncUserToTenantDb(u, null, companyRec.mongoDbUri);
          }
          users = await withTenantContext(companyRec, executeUserQuery);
        }
      }
    } else {
      users = await executeUserQuery();
    }

    // Ensure company owner user has role 'owner', isCompanyOwner: true, and companyRole: 'owner'
    const ownerIdsToUpdate = [];
    const formattedUsers = (users || []).map((u) => {
      const uObj = typeof u.toObject === 'function' ? u.toObject() : { ...u };
      const isOwner = Boolean(
        uObj.role === 'owner' ||
        uObj.isCompanyOwner === true ||
        uObj.isCompanyAccount === true ||
        uObj.companyRole === 'owner' ||
        (companyRec?.adminUser && String(companyRec.adminUser) === String(uObj._id)) ||
        (companyRec?.email && uObj.email && companyRec.email.toLowerCase() === uObj.email.toLowerCase())
      );

      if (isOwner) {
        uObj.role = 'owner';
        uObj.isCompanyOwner = true;
        uObj.isCompanyAccount = true;
        uObj.companyRole = 'owner';
        if (u._id) ownerIdsToUpdate.push(u._id);
      }
      return uObj;
    });

    if (ownerIdsToUpdate.length > 0) {
      User.updateMany(
        { _id: { $in: ownerIdsToUpdate } },
        { $set: { role: 'owner', isCompanyOwner: true, isCompanyAccount: true, companyRole: 'owner' } }
      ).catch(() => {});
    }

    res.json({
      success: true,
      count: formattedUsers.length,
      data: formattedUsers,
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

      // Strictly enforce User Limit:
      const allowedLimit = company.userLimit || 5;
      const currentUsersCount = await User.countDocuments({
        company: company._id,
        isCompanyAccount: { $ne: true },
        isDeleted: { $ne: true },
      });

      if (currentUsersCount >= allowedLimit) {
        return res.status(403).json({
          success: false,
          isLimitExhausted: true,
          message: 'Your user limit is exhausted. Please request renewal from Super Admin.',
          userLimit: allowedLimit,
          currentUsers: currentUsersCount,
        });
      }

      // Strictly enforce User Subscription Validity:
      if (company.userSubscriptionEndDate) {
        const subEnd = new Date(company.userSubscriptionEndDate);
        subEnd.setHours(23, 59, 59, 999);
        if (new Date() > subEnd) {
          return res.status(403).json({
            success: false,
            isUserSubscriptionExpired: true,
            message: `Your user subscription period expired on ${new Date(company.userSubscriptionEndDate).toLocaleDateString()}. Please request renewal from Super Admin.`,
          });
        }
      }
    }

    const {
      name,
      email,
      mobile,
      password,
      role = 'sales_executive',
      isActive = true,
      permissions = [],
      department,
      departmentIds,
      isHod = false,
    } = req.body;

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

    // Validate departmentIds with Company Isolation
    const rawDeptIds = Array.isArray(departmentIds)
      ? departmentIds
      : (department ? [department] : []);
    const cleanDeptIds = [];
    const mongoose = require('mongoose');
    for (const d of rawDeptIds) {
      const dId = d?._id || d?.id || d;
      if (dId && mongoose.Types.ObjectId.isValid(dId)) {
        cleanDeptIds.push(new mongoose.Types.ObjectId(dId));
      }
    }

    if (cleanDeptIds.length > 0) {
      const depts = await Department.find({ _id: { $in: cleanDeptIds } });
      const invalidDept = depts.find(
        (d) => (d.company || d.companyId) && (d.company || d.companyId).toString() !== company._id.toString()
      );
      if (invalidDept) {
        return res.status(400).json({
          success: false,
          message: `Cross-company assignment forbidden: Department "${invalidDept.departmentName || invalidDept.name}" belongs to another company`,
        });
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
      department: cleanDeptIds.length > 0 ? cleanDeptIds[0] : (department || null),
      departmentIds: cleanDeptIds,
      isHod: Boolean(isHod),
      isActive: activeState,
      approvalStatus: approvalStatus,
      validFrom: req.body.validFrom ? new Date(req.body.validFrom) : null,
      validUntil: req.body.validUntil ? new Date(req.body.validUntil) : null,
      permissions: Array.isArray(permissions) ? permissions : ['view_task', 'change_status', 'complete_task'],
    });

    // Many-to-Many Sync: Link user to departments without duplicating user account
    if (cleanDeptIds.length > 0) {
      await Department.updateMany(
        { _id: { $in: cleanDeptIds } },
        { $addToSet: { users: newUser._id } }
      );
    }

    // Replicate and store user directly in the company's custom Tenant Database
    if (company.mongoDbUri) {
      try {
        await syncUserToTenantDb(newUser, password, company.mongoDbUri);
        console.log(`[CreateCompanyUser] Replicated user "${newUser.email}" to tenant database`);
      } catch (syncErr) {
        console.error('[CreateCompanyUser] Tenant database sync note:', syncErr.message);
      }
    }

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
        department: newUser.department,
        departmentIds: newUser.departmentIds,
        isHod: newUser.isHod,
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
 * @desc    Get all departments of a specific company
 * @route   GET /api/companies/:id/departments
 * @access  Private
 */
const getCompanyDepartments = async (req, res, next) => {
  try {
    const { id } = req.params;
    if (req.user?.role !== 'super_admin') {
      const userCompId = req.user.company?._id?.toString() || req.user.company?.toString();
      if (!userCompId || userCompId !== id) {
        return res.status(403).json({ success: false, message: 'Access denied: You can only view your own company departments.' });
      }
    }

    const company = await Company.findById(id);
    if (!company) {
      return res.status(404).json({ success: false, message: 'Company not found' });
    }

    const executeDeptQuery = async () => {
      const departments = await Department.find({
        $or: [
          { company: id },
          { companyId: id },
        ],
      })
        .populate('hodId', 'name email role mobile isHod')
        .populate('hod', 'name email role mobile isHod')
        .populate('users', 'name email role mobile isHod departmentIds company')
        .sort({ departmentName: 1 });

      return await Promise.all(
        departments.map(async (dept) => {
          const userCount = await User.countDocuments({
            company: id,
            $or: [
              { department: dept._id },
              { departmentIds: dept._id },
              { _id: { $in: dept.users || [] } },
            ],
            isCompanyAccount: { $ne: true },
          });

          const deptObj = dept.toObject();
          // Filter dept.users to only include users from this company
          if (Array.isArray(deptObj.users)) {
            deptObj.users = deptObj.users.filter(u => {
              const uCompId = (u.company?._id || u.company)?.toString();
              return !uCompId || uCompId === id.toString();
            });
          }

          return {
            ...deptObj,
            userCount,
          };
        })
      );
    };

    let departmentsWithCounts;
    if (company.mongoDbUri) {
      departmentsWithCounts = await withTenantContext(company, executeDeptQuery);
    } else {
      departmentsWithCounts = await executeDeptQuery();
    }

    res.json({
      success: true,
      count: departmentsWithCounts.length,
      data: departmentsWithCounts,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Create a department inside a company
 * @route   POST /api/companies/:id/departments
 * @access  Private (Super Admin or Company Admin)
 */
const createCompanyDepartment = async (req, res, next) => {
  try {
    const { id } = req.params;
    const company = await Company.findById(id);
    if (!company) {
      return res.status(404).json({ success: false, message: 'Company not found' });
    }

    if (req.user.role !== 'super_admin') {
      const userCompId = req.user.company?._id?.toString() || req.user.company?.toString();
      if (!userCompId || userCompId !== id) {
        return res.status(403).json({
          success: false,
          message: 'Access denied: You can only manage departments in your own company.',
        });
      }
      if (!company.allowCompanyDepartmentCreation) {
        return res.status(403).json({
          success: false,
          message: 'Department creation is restricted for this company. Please contact Super Admin.',
        });
      }
    }

    const {
      departmentName,
      name,
      departmentCode,
      description,
      isActive,
      hodId,
      hod,
      users,
      userIds,
    } = req.body;

    const rawName = departmentName || name;
    if (!rawName || !rawName.trim()) {
      return res.status(400).json({ success: false, message: 'Department name is required' });
    }

    const cleanName = rawName.trim();

    // Check duplicate name in this company
    const duplicate = await Department.findOne({
      $or: [
        { departmentName: { $regex: new RegExp(`^${cleanName}$`, 'i') } },
        { name: { $regex: new RegExp(`^${cleanName}$`, 'i') } },
      ],
      $and: [{ $or: [{ company: id }, { companyId: id }] }],
    });

    if (duplicate) {
      return res.status(400).json({
        success: false,
        message: `Department with name '${cleanName}' already exists in this company`,
      });
    }

    let targetHodId = hodId || hod || null;
    if (targetHodId) {
      const hodUser = await User.findById(targetHodId);
      if (!hodUser) {
        return res.status(404).json({ success: false, message: 'Selected HOD user not found' });
      }
      const hodCompId = (hodUser.company?._id || hodUser.company?.id || hodUser.company || hodUser.companyId || '').toString();
      if (req.user.role === 'super_admin' && (!hodCompId || hodCompId !== id.toString())) {
        hodUser.company = company._id;
        hodUser.companyId = company._id;
        await hodUser.save();
      } else if (req.user.role !== 'super_admin' && hodCompId && hodCompId !== id.toString()) {
        return res.status(400).json({
          success: false,
          message: 'Cross-company assignment forbidden: HOD must belong to the same company',
        });
      }
      if (!hodUser.isHod) {
        hodUser.isHod = true;
        await hodUser.save();
      }
    }

    const rawUsers = Array.isArray(users) ? users : (Array.isArray(userIds) ? userIds : []);
    const mongoose = require('mongoose');
    const cleanUserIds = [];
    for (const u of rawUsers) {
      const uId = u?._id || u?.id || u;
      if (uId && mongoose.Types.ObjectId.isValid(uId)) {
        cleanUserIds.push(new mongoose.Types.ObjectId(uId));
      }
    }

    if (cleanUserIds.length > 0) {
      const userDocs = await User.find({ _id: { $in: cleanUserIds } }).select('company name email');
      for (const u of userDocs) {
        const uCompId = (u.company?._id || u.company?.id || u.company || u.companyId || '').toString();
        if (req.user.role === 'super_admin' && (!uCompId || uCompId !== id.toString())) {
          u.company = company._id;
          u.companyId = company._id;
          await u.save();
        } else if (req.user.role !== 'super_admin' && uCompId && uCompId !== id.toString()) {
          return res.status(400).json({
            success: false,
            message: `Cross-company assignment forbidden: User "${u.name}" belongs to another company`,
          });
        }
      }
    }

    const department = await Department.create({
      company: company._id,
      companyId: company._id,
      departmentName: cleanName,
      name: cleanName,
      departmentCode: departmentCode ? departmentCode.trim().toUpperCase() : undefined,
      description: description ? description.trim() : '',
      isActive: isActive !== undefined ? Boolean(isActive) : true,
      hodId: targetHodId,
      hod: targetHodId,
      users: cleanUserIds,
    });

    // Many-to-Many Sync
    if (cleanUserIds.length > 0) {
      await User.updateMany(
        { _id: { $in: cleanUserIds } },
        { $addToSet: { departmentIds: department._id } }
      );
      const assignedUsers = await User.find({ _id: { $in: cleanUserIds }, department: null });
      for (const u of assignedUsers) {
        u.department = department._id;
        await u.save();
      }
    }

    // Tenant DB Sync
    try {
      const { syncDepartmentToTenantDb } = require('../config/tenantManager');
      await syncDepartmentToTenantDb(department, company);
    } catch (errSync) {
      console.warn('[Department] Tenant DB sync notice:', errSync.message);
    }

    await department.populate([
      { path: 'hodId', select: 'name email role mobile isHod' },
      { path: 'users', select: 'name email role mobile isHod departmentIds' },
    ]);

    res.status(201).json({
      success: true,
      message: `Department '${cleanName}' created successfully in '${company.name}'`,
      data: department,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Get eligible HOD users for a specific company
 * @route   GET /api/companies/:id/hods
 * @access  Private
 */
const getCompanyHods = async (req, res, next) => {
  try {
    const { id } = req.params;
    if (req.user?.role !== 'super_admin') {
      const userCompId = req.user.company?._id?.toString() || req.user.company?.toString();
      if (!userCompId || userCompId !== id) {
        return res.status(403).json({ success: false, message: 'Access denied: You can only view your own company HODs.' });
      }
    }

    const hodUsers = await User.find({
      company: id,
      isCompanyAccount: { $ne: true },
      isActive: true,
    })
      .select('name email role mobile isHod department departmentIds')
      .populate('department', 'departmentName name departmentCode')
      .sort({ isHod: -1, name: 1 });

    res.json({
      success: true,
      count: hodUsers.length,
      data: hodUsers,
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
      const companyUserIds = await User.find({ company: id }).distinct('_id');
      return await Task.find({
        $or: [
          { company: id },
          { assignedTo: { $in: companyUserIds } }
        ]
      })
        .populate('assignedTo', 'name email role')
        .populate('assignedBy', 'name email role')
        .sort({ createdAt: -1 })
        .limit(500);
    };

    const tasks = companyRec?.mongoDbUri
      ? await withTenantContext(companyRec, executeTaskQuery)
      : await executeTaskQuery();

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

    const companyRec = await Company.findById(id).select('mongoDbUri name adminUser');

    const fetchReportsData = async () => {
      const companyUserQuery = {
        $or: [
          { company: id },
          ...(companyRec?.adminUser ? [{ _id: companyRec.adminUser }] : [])
        ]
      };
      const companyUserIds = await User.find(companyUserQuery).distinct('_id');
      return await Promise.all([
        Task.find({
          $or: [
            { company: id },
            { assignedTo: { $in: companyUserIds } }
          ]
        }).lean(),
        User.find(companyUserQuery).select('name email role isActive department company').lean(),
      ]);
    };

    let tasks, users;
    if (companyRec?.mongoDbUri) {
      [tasks, users] = await withTenantContext(companyRec, fetchReportsData);
    } else {
      [tasks, users] = await fetchReportsData();
    }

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
        userId: u._id,
        name: u.name,
        email: u.email,
        role: u.role,
        department: u.department,
        total: 0,
        totalAssigned: 0,
        completed: 0,
        totalDone: 0,
        onTime: 0,
        delayed: 0,
        pending: 0,
        inProgress: 0,
        revisedTotal: 0,
        deficitScore: 0,
        scoreString: '0.00%',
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
        const uId = t.assignedTo._id ? t.assignedTo._id.toString() : t.assignedTo.toString();
        if (userStatsMap[uId]) {
          userStatsMap[uId].total++;
          userStatsMap[uId].totalAssigned++;

          // Revision count calculation
          let revCount = 0;
          if (typeof t.revisionCount === 'number' && t.revisionCount > 0) {
            revCount = t.revisionCount;
          } else if (Array.isArray(t.revisions) && t.revisions.length > 0) {
            revCount = t.revisions.length;
          } else if (Array.isArray(t.revisionHistory) && t.revisionHistory.length > 0) {
            revCount = t.revisionHistory.length;
          } else if (t.isRevised || t.latestRevisionAt) {
            revCount = 1;
          }
          userStatsMap[uId].revisedTotal += revCount;

          if (s === 'completed') {
            userStatsMap[uId].completed++;
            userStatsMap[uId].totalDone++;

            const isTaskDelayed =
              t.isOnTime === false ||
              t.isDelayed === true ||
              t.isLate === true ||
              t.scoreStatus === 'delayed' ||
              t.scoreStatus === 'late' ||
              (t.dueDate && t.completionDate && new Date(t.completionDate) > new Date(t.dueDate));

            if (isTaskDelayed) {
              userStatsMap[uId].delayed++;
            } else {
              userStatsMap[uId].onTime++;
            }
          } else if (s === 'in_progress') {
            userStatsMap[uId].inProgress++;
            userStatsMap[uId].pending++;
          } else if (s === 'delayed') {
            userStatsMap[uId].delayed++;
            userStatsMap[uId].pending++;
          } else {
            userStatsMap[uId].pending++;
          }
        }
      }
    });

    let totalAssignedAll = 0;
    let onTimeAll = 0;
    let delayedAll = 0;

    Object.values(userStatsMap).forEach((u) => {
      totalAssignedAll += u.total;
      onTimeAll += u.onTime;
      delayedAll += u.delayed;

      const evaluated = u.onTime + u.delayed;
      if (evaluated > 0) {
        const earned = (u.onTime * 1.0) + (u.delayed * 0.5);
        const rate = (earned / evaluated) * 100;
        const deficit = Math.min(0, Math.round((rate - 100) * 100) / 100);
        u.deficitScore = deficit;
        u.scoreString = deficit === 0 ? '0.00%' : (deficit % 1 === 0 ? `${deficit.toFixed(0)}%` : `${deficit.toFixed(2)}%`);
      } else {
        u.deficitScore = 0;
        u.scoreString = '0.00%';
      }
    });

    let avgDeficitScore = '0.00%';
    const totalEvaluatedAll = onTimeAll + delayedAll;
    if (totalEvaluatedAll > 0) {
      const earned = (onTimeAll * 1.0) + (delayedAll * 0.5);
      const rate = (earned / totalEvaluatedAll) * 100;
      const deficit = Math.min(0, Math.round((rate - 100) * 100) / 100);
      avgDeficitScore = deficit === 0 ? '0.00%' : (deficit % 1 === 0 ? `${deficit.toFixed(0)}%` : `${deficit.toFixed(2)}%`);
    }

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
          avgDeficitScore,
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

    const company = await Company.findById(id);
    if (!company) {
      return res.status(404).json({ success: false, message: 'Company not found' });
    }

    let user = await User.findOne({ _id: userId, company: id });
    let inTenant = false;

    // If user is not in master DB, search inside company tenant DB
    if (!user && company.mongoDbUri) {
      user = await withTenantContext(company, async () => {
        return await User.findOne({ _id: userId });
      });
      if (user) {
        inTenant = true;
      }
    }

    if (!user) {
      return res.status(404).json({ success: false, message: 'User not found in this company' });
    }

    if (inTenant) {
      await withTenantContext(company, async () => {
        const tUser = await User.findById(userId);
        if (tUser) {
          tUser.approvalStatus = 'Approved';
          tUser.isActive = true;
          await tUser.save();
        }
      });

      // Also ensure user exists in Master DB with Approved status
      try {
        const plainUser = typeof user.toObject === 'function' ? user.toObject() : user;
        delete plainUser.__v;
        let masterUser = await User.findById(userId);
        if (!masterUser) {
          masterUser = new User({
            ...plainUser,
            _id: userId,
            company: id,
            approvalStatus: 'Approved',
            isActive: true,
          });
        } else {
          masterUser.approvalStatus = 'Approved';
          masterUser.isActive = true;
        }
        await masterUser.save();
      } catch (errSync) {
        console.warn('[ApproveUser] Master DB sync note:', errSync.message);
      }
    } else {
      user.approvalStatus = 'Approved';
      user.isActive = true;
      await user.save();

      // Replicate approval status to company's Tenant Database
      try {
        if (company.mongoDbUri) {
          await syncUserToTenantDb(user, null, company.mongoDbUri);
        }
      } catch (e) {
        console.warn('[ApproveUser] Tenant DB sync note:', e.message);
      }
    }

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
        isActive: true,
        approvalStatus: 'Approved',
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
    const { reason = '' } = req.body;
    if (req.user.role !== 'super_admin') {
      return res.status(403).json({ success: false, message: 'Super Admin privilege required to reject users' });
    }

    const company = await Company.findById(id);
    if (!company) {
      return res.status(404).json({ success: false, message: 'Company not found' });
    }

    let user = await User.findOne({ _id: userId, company: id });
    let inTenant = false;

    if (!user && company.mongoDbUri) {
      user = await withTenantContext(company, async () => {
        return await User.findOne({ _id: userId });
      });
      if (user) {
        inTenant = true;
      }
    }

    if (!user) {
      return res.status(404).json({ success: false, message: 'User not found in this company' });
    }

    if (inTenant) {
      await withTenantContext(company, async () => {
        const tUser = await User.findById(userId);
        if (tUser) {
          tUser.approvalStatus = 'Rejected';
          tUser.isActive = false;
          await tUser.save();
        }
      });
      try {
        const masterUser = await User.findById(userId);
        if (masterUser) {
          masterUser.approvalStatus = 'Rejected';
          masterUser.isActive = false;
          await masterUser.save();
        }
      } catch (errSync) {
        console.warn('[RejectUser] Master DB sync note:', errSync.message);
      }
    } else {
      user.approvalStatus = 'Rejected';
      user.isActive = false;
      await user.save();

      // Replicate rejection status to company's Tenant Database
      try {
        if (company.mongoDbUri) {
          await syncUserToTenantDb(user, null, company.mongoDbUri);
        }
      } catch (e) {
        console.warn('[RejectUser] Tenant DB sync note:', e.message);
      }
    }

    try {
      const RegistrationRequest = require('../models/RegistrationRequest');
      await RegistrationRequest.updateMany(
        { email: user.email.toLowerCase() },
        { status: 'Rejected', rejectionReason: reason || 'Declined by Super Administrator' }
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
        isActive: false,
        approvalStatus: 'Rejected',
      },
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Get public company portal branding & status by companyCode, ID, or custom domain
 * @route   GET /api/companies/public/:identifier
 * @access  Public
 */
const getCompanyPublicInfo = async (req, res, next) => {
  try {
    const { identifier } = req.params;
    const mongoose = require('mongoose');
    const isObjectId = mongoose.Types.ObjectId.isValid(identifier);

    const query = {
      isDeleted: { $ne: true },
      $or: [
        ...(isObjectId ? [{ _id: identifier }] : []),
        { companyCode: identifier.toUpperCase() },
        { email: identifier.toLowerCase() },
        { customDomain: identifier.toLowerCase() },
      ],
    };

    const company = await Company.findOne(query).select(
      'name companyCode email mobile city state country startDate endDate status isActive customDomain companyLink'
    );

    if (!company) {
      return res.status(404).json({
        success: false,
        message: 'Company portal not found',
      });
    }

    const { validityStatus, daysRemaining } = getCompanyValidityInfo(company);

    res.json({
      success: true,
      data: {
        _id: company._id,
        name: company.name,
        companyCode: company.companyCode,
        customDomain: company.customDomain,
        companyLink: company.companyLink,
        isActive: company.isActive,
        validityStatus,
        daysRemaining,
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
  getCompanyDepartments,
  createCompanyDepartment,
  getCompanyHods,
  getCompanyPublicInfo,
};
