const Company = require('../models/Company');
const User = require('../models/User');
const RenewalRequest = require('../models/RenewalRequest');
const Notification = require('../models/Notification');
const { syncCompanyToTenantDb } = require('../config/tenantManager');

/**
 * @desc    Create a new renewal request for additional user slots / subscription
 * @route   POST /api/renewal-requests
 * @access  Private (Company Admin or Super Admin)
 */
const createRenewalRequest = async (req, res, next) => {
  try {
    const isSuperAdmin = req.user.role === 'super_admin';
    let targetCompanyId = req.body.companyId;

    if (!targetCompanyId || !isSuperAdmin) {
      targetCompanyId = req.companyId || req.user.company?._id || req.user.company;
    }

    if (!targetCompanyId) {
      return res.status(400).json({
        success: false,
        message: 'No company identified for this renewal request.',
      });
    }

    const company = await Company.findById(targetCompanyId);
    if (!company) {
      return res.status(404).json({
        success: false,
        message: 'Target company not found.',
      });
    }

    const requestedSlots = Number(req.body.requestedSlots);
    if (!requestedSlots || isNaN(requestedSlots) || requestedSlots < 1) {
      return res.status(400).json({
        success: false,
        message: 'Please specify a valid number of requested user slots (minimum 1).',
      });
    }

    // Check if there is an existing pending request
    const existingPending = await RenewalRequest.findOne({
      company: company._id,
      status: 'Pending',
    });

    if (existingPending) {
      return res.status(400).json({
        success: false,
        message: `A renewal request for +${existingPending.requestedSlots} slots is already pending approval from Super Admin.`,
        data: existingPending,
      });
    }

    const currentLimit = company.userLimit || 5;

    const renewalRequest = await RenewalRequest.create({
      company: company._id,
      requestedBy: req.user._id,
      requestedSlots,
      currentLimit,
      requestedUserSubscriptionEndDate: req.body.requestedUserSubscriptionEndDate
        ? new Date(req.body.requestedUserSubscriptionEndDate)
        : null,
      reason: req.body.reason ? req.body.reason.trim() : '',
      status: 'Pending',
    });

    await renewalRequest.populate([
      { path: 'company', select: 'name companyCode email userLimit userSubscriptionEndDate' },
      { path: 'requestedBy', select: 'name email role' },
    ]);

    // Send notifications to Super Admins
    try {
      const superAdmins = await User.find({ role: 'super_admin' }).select('_id');
      const notifs = superAdmins.map((sa) => ({
        recipient: sa._id,
        sender: req.user._id,
        title: 'New User Limit Renewal Request',
        message: `${company.name} requested +${requestedSlots} user slots (Current limit: ${currentLimit}).`,
        link: '/tasks/companies?tab=renewals',
        type: 'warning',
        source: 'company',
      }));
      if (notifs.length > 0) {
        await Notification.insertMany(notifs);
      }
    } catch (notifErr) {
      console.warn('Notification creation notice:', notifErr.message);
    }

    return res.status(201).json({
      success: true,
      message: `Renewal request for +${requestedSlots} slots submitted successfully. Super Admin will review it.`,
      data: renewalRequest,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Get all renewal requests (Super Admin sees all, Company Admin sees own)
 * @route   GET /api/renewal-requests
 * @access  Private
 */
const getRenewalRequests = async (req, res, next) => {
  try {
    const isSuperAdmin = req.user.role === 'super_admin';
    const filter = {};

    const targetCompany = req.query.companyId || req.query.company;

    if (!isSuperAdmin) {
      const userCompany = req.companyId || req.user.company?._id || req.user.company;
      if (!userCompany) {
        return res.status(403).json({
          success: false,
          message: 'Access denied: No company assigned to your account.',
        });
      }
      filter.company = userCompany;
    } else if (targetCompany) {
      filter.company = targetCompany;
    }

    if (req.query.status) {
      filter.status = req.query.status;
    }

    const requests = await RenewalRequest.find(filter)
      .populate('company', 'name companyCode email userLimit userSubscriptionStartDate userSubscriptionEndDate')
      .populate('requestedBy', 'name email role mobile')
      .populate('reviewedBy', 'name email role')
      .sort({ createdAt: -1 });

    return res.json({
      success: true,
      count: requests.length,
      data: requests,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Get renewal history and stats for a specific company
 * @route   GET /api/renewal-requests/company/:companyId
 * @access  Private (Super Admin or Company Admin of that company)
 */
const getCompanyRenewalHistory = async (req, res, next) => {
  try {
    const { companyId } = req.params;
    const isSuperAdmin = req.user.role === 'super_admin';

    if (!isSuperAdmin) {
      const userCompany = req.companyId || req.user.company?._id || req.user.company;
      if (!userCompany || userCompany.toString() !== companyId.toString()) {
        return res.status(403).json({
          success: false,
          message: 'Access denied: You can only view your own company renewal history.',
        });
      }
    }

    const company = await Company.findById(companyId)
      .select('name companyCode userLimit userSubscriptionStartDate userSubscriptionEndDate renewalHistory startDate endDate')
      .populate('renewalHistory.renewedBy', 'name email role');

    if (!company) {
      return res.status(404).json({
        success: false,
        message: 'Company not found',
      });
    }

    const activeUsersCount = await User.countDocuments({
      company: companyId,
      isCompanyAccount: { $ne: true },
      isDeleted: { $ne: true },
    });

    const requests = await RenewalRequest.find({ company: companyId })
      .populate('requestedBy', 'name email role')
      .populate('reviewedBy', 'name email role')
      .sort({ createdAt: -1 });

    const pendingRequest = requests.find((r) => r.status === 'Pending') || null;

    return res.json({
      success: true,
      data: {
        companyId: company._id,
        companyName: company.name,
        userLimit: company.userLimit || 5,
        activeUsersCount,
        availableSlots: Math.max(0, (company.userLimit || 5) - activeUsersCount),
        isLimitExhausted: activeUsersCount >= (company.userLimit || 5),
        userSubscriptionStartDate: company.userSubscriptionStartDate,
        userSubscriptionEndDate: company.userSubscriptionEndDate,
        companyStartDate: company.startDate,
        companyEndDate: company.endDate,
        pendingRequest,
        renewalHistory: company.renewalHistory || [],
        allRequests: requests,
      },
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Approve a company user limit renewal request (Super Admin only)
 * @route   PATCH /api/renewal-requests/:id/approve
 * @access  Private (Super Admin only)
 */
const approveRenewalRequest = async (req, res, next) => {
  try {
    if (req.user.role !== 'super_admin') {
      return res.status(403).json({
        success: false,
        message: 'Only Super Administrators can approve renewal requests.',
      });
    }

    const request = await RenewalRequest.findById(req.params.id);
    if (!request) {
      return res.status(404).json({
        success: false,
        message: 'Renewal request not found.',
      });
    }

    if (request.status !== 'Pending') {
      return res.status(400).json({
        success: false,
        message: `This renewal request has already been ${request.status.toLowerCase()}.`,
      });
    }

    const company = await Company.findById(request.company);
    if (!company) {
      return res.status(404).json({
        success: false,
        message: 'Company associated with this request not found.',
      });
    }

    // Determine approved slots (can override or use requested)
    const approvedSlots = Number(req.body.approvedSlots || request.requestedSlots);
    if (isNaN(approvedSlots) || approvedSlots < 1) {
      return res.status(400).json({
        success: false,
        message: 'Approved slots must be at least 1.',
      });
    }

    const previousLimit = company.userLimit || 5;
    const newLimit = previousLimit + approvedSlots;
    company.userLimit = newLimit;

    // Optional update to user subscription end date if provided
    let previousSubEnd = company.userSubscriptionEndDate;
    if (req.body.newUserSubscriptionEndDate) {
      company.userSubscriptionEndDate = new Date(req.body.newUserSubscriptionEndDate);
    } else if (request.requestedUserSubscriptionEndDate) {
      company.userSubscriptionEndDate = new Date(request.requestedUserSubscriptionEndDate);
    }

    // Maintain renewal history on Company model
    company.renewalHistory.push({
      renewedAt: new Date(),
      renewedBy: req.user._id,
      type: 'user_limit',
      previousLimit,
      newLimit,
      additionalSlots: approvedSlots,
      previousUserSubscriptionEndDate: previousSubEnd,
      newUserSubscriptionEndDate: company.userSubscriptionEndDate,
      notes: req.body.reviewNotes ? req.body.reviewNotes.trim() : (request.reason || `Approved +${approvedSlots} user slots`),
      requestId: request._id,
    });

    await company.save();

    // Update RenewalRequest
    request.status = 'Approved';
    request.approvedSlots = approvedSlots;
    request.newLimit = newLimit;
    request.reviewedBy = req.user._id;
    request.reviewedAt = new Date();
    request.reviewNotes = req.body.reviewNotes ? req.body.reviewNotes.trim() : 'Approved by Super Administrator';
    await request.save();

    // Multi-tenant sync
    if (company.mongoDbUri) {
      try {
        await syncCompanyToTenantDb(company, null, company.mongoDbUri);
      } catch (syncErr) {
        console.warn('Tenant sync notice on renewal approve:', syncErr.message);
      }
    }

    // Notify Company Admin
    try {
      await Notification.create({
        recipient: request.requestedBy,
        sender: req.user._id,
        title: 'User Limit Renewal Approved! 🎉',
        message: `Your request for +${approvedSlots} user slots was approved by Super Admin. Your company limit is now ${newLimit} users.`,
        link: '/tasks/users',
        type: 'success',
        source: 'company',
      });
    } catch (notifErr) {
      console.warn('Notification notice on renewal approve:', notifErr.message);
    }

    await request.populate([
      { path: 'company', select: 'name companyCode userLimit userSubscriptionEndDate' },
      { path: 'requestedBy', select: 'name email role' },
      { path: 'reviewedBy', select: 'name email role' },
    ]);

    return res.json({
      success: true,
      message: `Renewal request approved! Company user limit increased from ${previousLimit} to ${newLimit} users.`,
      data: {
        request,
        company: {
          _id: company._id,
          name: company.name,
          userLimit: company.userLimit,
          userSubscriptionEndDate: company.userSubscriptionEndDate,
          renewalHistory: company.renewalHistory,
        },
      },
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Reject a company user limit renewal request (Super Admin only)
 * @route   PATCH /api/renewal-requests/:id/reject
 * @access  Private (Super Admin only)
 */
const rejectRenewalRequest = async (req, res, next) => {
  try {
    if (req.user.role !== 'super_admin') {
      return res.status(403).json({
        success: false,
        message: 'Only Super Administrators can reject renewal requests.',
      });
    }

    const request = await RenewalRequest.findById(req.params.id);
    if (!request) {
      return res.status(404).json({
        success: false,
        message: 'Renewal request not found.',
      });
    }

    if (request.status !== 'Pending') {
      return res.status(400).json({
        success: false,
        message: `This renewal request has already been ${request.status.toLowerCase()}.`,
      });
    }

    const reviewNotes = req.body.reviewNotes || req.body.rejectionReason || 'Declined by Super Administrator';

    request.status = 'Rejected';
    request.reviewedBy = req.user._id;
    request.reviewedAt = new Date();
    request.reviewNotes = reviewNotes.trim();
    await request.save();

    // Notify Company Admin
    try {
      await Notification.create({
        recipient: request.requestedBy,
        sender: req.user._id,
        title: 'User Limit Renewal Request Rejected',
        message: `Your user limit renewal request (+${request.requestedSlots} slots) was rejected: "${reviewNotes.trim()}".`,
        link: '/tasks/users',
        type: 'error',
        source: 'company',
      });
    } catch (notifErr) {
      console.warn('Notification notice on renewal reject:', notifErr.message);
    }

    await request.populate([
      { path: 'company', select: 'name companyCode userLimit userSubscriptionEndDate' },
      { path: 'requestedBy', select: 'name email role' },
      { path: 'reviewedBy', select: 'name email role' },
    ]);

    return res.json({
      success: true,
      message: 'Renewal request rejected. The company user limit remains unchanged.',
      data: request,
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  createRenewalRequest,
  getRenewalRequests,
  getCompanyRenewalHistory,
  approveRenewalRequest,
  rejectRenewalRequest,
};
