const RegistrationRequest = require('../models/RegistrationRequest');
const User = require('../models/User');

/**
 * @desc    Get all registration requests (filterable by status)
 * @route   GET /api/registration-requests
 * @access  Public / Optional Auth (used by Admin Dashboard and registration checks)
 */
const getRegistrationRequests = async (req, res, next) => {
  try {
    if (req.user?.role !== 'super_admin') {
      return res.status(403).json({
        success: false,
        message: 'Only Super Administrator is authorized to view or manage registration requests.',
      });
    }

    const { status, search } = req.query;
    const filter = {};

    if (status) {
      // Case-insensitive match for status like 'Pending Approval'
      filter.status = { $regex: new RegExp(`^${status.trim()}$`, 'i') };
    }

    if (search) {
      filter.$or = [
        { name: { $regex: search, $options: 'i' } },
        { email: { $regex: search, $options: 'i' } },
        { department: { $regex: search, $options: 'i' } },
        { designation: { $regex: search, $options: 'i' } },
      ];
    }

    const requests = await RegistrationRequest.find(filter)
      .populate('company', 'name email mobile')
      .populate('departmentId', 'departmentName departmentCode')
      .populate('designationId', 'designationName designationCode level')
      .populate('roleRef', 'roleName roleCode')
      .populate('approvedBy', 'name email role')
      .sort({ createdAt: -1 });

    return res.status(200).json({
      success: true,
      count: requests.length,
      data: requests,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Get single registration request by ID
 * @route   GET /api/registration-requests/:id
 * @access  Private (Admin)
 */
const getRegistrationRequestById = async (req, res, next) => {
  try {
    const request = await RegistrationRequest.findById(req.params.id)
      .populate('departmentId', 'departmentName departmentCode')
      .populate('designationId', 'designationName designationCode level')
      .populate('roleRef', 'roleName roleCode')
      .populate('approvedBy', 'name email role');

    if (!request) {
      return res.status(404).json({
        success: false,
        message: 'Registration request not found',
      });
    }

    return res.status(200).json({
      success: true,
      data: request,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Submit a new user registration request
 * @route   POST /api/registration-requests
 * @access  Public
 */
const createRegistrationRequest = async (req, res, next) => {
  try {
    const {
      name,
      email,
      password,
      role,
      roleRef,
      department,
      departmentId,
      designation,
      designationId,
      mobile,
      reason,
    } = req.body;

    if (!name || !email) {
      return res.status(400).json({
        success: false,
        message: 'Name and email are required',
      });
    }

    const cleanEmail = email.trim().toLowerCase();

    // 1. Check if user already exists in User collection
    const existingUser = await User.findOne({ email: cleanEmail });
    if (existingUser) {
      return res.status(400).json({
        success: false,
        message: 'An account with this email address already exists',
      });
    }

    // 2. Check if already awaiting approval
    const existingRequest = await RegistrationRequest.findOne({
      email: cleanEmail,
      status: 'Pending Approval',
    });

    if (existingRequest) {
      return res.status(400).json({
        success: false,
        message: 'A registration request for this email is already awaiting Administrator approval.',
      });
    }

    const request = await RegistrationRequest.create({
      name: name.trim(),
      email: cleanEmail,
      password: password ? password.trim() : 'password123',
      role: role || 'sales_executive',
      roleRef: roleRef || null,
      department: department || '',
      departmentId: departmentId || null,
      designation: designation || '',
      designationId: designationId || null,
      mobile: mobile ? mobile.trim() : '',
      reason: reason ? reason.trim() : '',
      status: 'Pending Approval',
    });

    return res.status(201).json({
      success: true,
      message: 'Registration request submitted successfully. Awaiting Administrator approval.',
      data: request,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Approve registration request & create live User account
 * @route   POST /api/registration-requests/:id/approve
 * @access  Private (Admin / Optional Auth)
 */
const approveRegistrationRequest = async (req, res, next) => {
  try {
    if (req.user?.role !== 'super_admin') {
      return res.status(403).json({
        success: false,
        message: 'Super Admin privilege required to approve user requests. Company admins cannot approve users.',
      });
    }

    const request = await RegistrationRequest.findById(req.params.id);

    if (!request) {
      return res.status(404).json({
        success: false,
        message: 'Registration request not found',
      });
    }

    if (request.status === 'Approved') {
      return res.status(400).json({
        success: false,
        message: 'This registration request has already been approved',
      });
    }

    // Check if user already exists
    let user = await User.findOne({ email: request.email.toLowerCase() });
    if (!user) {
      user = await User.create({
        name: request.name,
        email: request.email.toLowerCase(),
        password: request.password || 'password123',
        role: request.role || 'sales_executive',
        company: request.company || null,
        roleRef: request.roleRef || null,
        department: request.departmentId || null,
        designation: request.designationId || null,
        mobile: request.mobile || null,
        isActive: true,
        approvalStatus: 'Approved',
      });
    } else {
      user.isActive = true;
      user.approvalStatus = 'Approved';
      if (request.company) user.company = request.company;
      if (request.role) user.role = request.role;
      if (request.departmentId) user.department = request.departmentId;
      if (request.designationId) user.designation = request.designationId;
      await user.save();
    }

    request.status = 'Approved';
    request.approvedAt = new Date();
    if (req.user) request.approvedBy = req.user._id;
    await request.save();

    return res.status(200).json({
      success: true,
      message: 'Registration request approved successfully',
      data: user,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Reject registration request
 * @route   POST /api/registration-requests/:id/reject
 * @access  Private (Admin / Optional Auth)
 */
const rejectRegistrationRequest = async (req, res, next) => {
  try {
    if (req.user?.role !== 'super_admin') {
      return res.status(403).json({
        success: false,
        message: 'Super Admin privilege required to reject user requests. Company admins cannot reject users.',
      });
    }

    const request = await RegistrationRequest.findById(req.params.id);

    if (!request) {
      return res.status(404).json({
        success: false,
        message: 'Registration request not found',
      });
    }

    request.status = 'Rejected';
    request.rejectionReason = req.body.reason || 'Declined by Administrator';
    await request.save();

    // Also update User record if present
    const user = await User.findOne({ email: request.email.toLowerCase() });
    if (user) {
      user.isActive = false;
      user.approvalStatus = 'Rejected';
      await user.save();
    }

    return res.status(200).json({
      success: true,
      message: `Registration request for "${request.name}" was declined.`,
      data: request,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Delete a registration request
 * @route   DELETE /api/registration-requests/:id
 * @access  Private (Admin / Optional Auth)
 */
const deleteRegistrationRequest = async (req, res, next) => {
  try {
    const request = await RegistrationRequest.findByIdAndDelete(req.params.id);

    if (!request) {
      return res.status(404).json({
        success: false,
        message: 'Registration request not found',
      });
    }

    return res.status(200).json({
      success: true,
      message: 'Registration request deleted successfully',
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getRegistrationRequests,
  getRegistrationRequestById,
  createRegistrationRequest,
  approveRegistrationRequest,
  rejectRegistrationRequest,
  deleteRegistrationRequest,
};
