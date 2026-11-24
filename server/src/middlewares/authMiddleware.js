const jwt = require('jsonwebtoken');
const User = require('../models/User');
const Company = require('../models/Company');
const { withTenantContext } = require('../config/tenantManager');

const DEFAULT_JWT_SECRET = 'super_secret_jwt_key_task_mgmt_2026_secure';

/**
 * Authentication Middleware
 * Enforces valid Bearer JWT token on protected routes.
 */
const authenticate = async (req, res, next) => {
  let token;
  const authHeader = req.headers.authorization || req.headers.Authorization;

  // 1. Extract Bearer token cleanly (header or query param for browser PDF viewing)
  if (authHeader && typeof authHeader === 'string') {
    const parts = authHeader.trim().split(/\s+/);
    if (parts.length === 2 && /^Bearer$/i.test(parts[0])) {
      token = parts[1];
    }
  } else if (req.query && req.query.token) {
    token = req.query.token;
  }

  if (!token) {
    return res.status(401).json({
      success: false,
      message: 'Not authorized, no bearer token provided in header',
    });
  }

  // 2. Verify JWT signature & expiration
  let decoded;
  try {
    const secret = process.env.JWT_SECRET || DEFAULT_JWT_SECRET;
    decoded = jwt.verify(token, secret);
  } catch (jwtError) {
    return res.status(401).json({
      success: false,
      message: 'Not authorized, token failed or expired',
      error: jwtError.message,
    });
  }

  // 3. Query User from Database (pass DB errors to global handler, do not mask as 401)
  try {
    const user = await User.findById(decoded.id)
      .populate('company', 'name email mobile isActive startDate endDate allowCompanyUserCreation allowCompanyDepartmentCreation mongoDbIdentifier mongoDbUri userSubscriptionStartDate userSubscriptionEndDate userLimit')
      .populate('reportingManager', 'name email role')
      .populate('department', 'departmentName departmentCode')
      .populate('departmentIds', 'departmentName departmentCode')
      .populate('designation', 'designationName designationCode level')
      .populate('roleRef', 'roleName roleCode permissions module');

    if (!user) {
      return res.status(401).json({
        success: false,
        message: 'User belonging to this token no longer exists',
      });
    }

    // STRICT SECURITY: Non-super_admin users MUST be approved by Super Admin
    if (user.role !== 'super_admin' && user.approvalStatus !== 'Approved') {
      return res.status(403).json({
        success: false,
        isPendingApproval: user.approvalStatus === 'Pending Approval',
        message: 'Your account is pending Super Administrator approval. You cannot access the system until Super Admin approves.',
      });
    }

    if (user.isActive === false) {
      return res.status(403).json({
        success: false,
        message: 'User account is inactive. Please contact administrator',
      });
    }

    // Enforce Individual User Validity (User-wise Validity)
    if (user.role !== 'super_admin') {
      const now = new Date();
      if (user.validUntil) {
        const userEndOfDay = new Date(user.validUntil);
        userEndOfDay.setHours(23, 59, 59, 999);
        if (now > userEndOfDay) {
          return res.status(403).json({
            success: false,
            isUserExpired: true,
            message: `Your user account access expired on ${new Date(user.validUntil).toLocaleDateString()}. Access restricted. Please contact your administrator to renew your access.`,
          });
        }
      }

      if (user.validFrom) {
        const userStartOfDay = new Date(user.validFrom);
        userStartOfDay.setHours(0, 0, 0, 0);
        if (now < userStartOfDay) {
          return res.status(403).json({
            success: false,
            message: `Your user account access begins on ${new Date(user.validFrom).toLocaleDateString()}.`,
          });
        }
      }
    }

    // Enforce Company Validity and Expiration (Inclusive Start and End Date)
    if (user.company) {
      const company = user.company;
      if (company.isActive === false) {
        return res.status(403).json({
          success: false,
          isCompanyInactive: true,
          message: 'Company account is currently inactive. Please contact system administrator.',
        });
      }

      const now = new Date();
      if (company.endDate) {
        const endOfDay = new Date(company.endDate);
        endOfDay.setHours(23, 59, 59, 999);
        if (now > endOfDay) {
          return res.status(403).json({
            success: false,
            isCompanyExpired: true,
            message: `Company validity expired on ${new Date(company.endDate).toLocaleDateString()}. Please contact Super Administrator to renew.`,
          });
        }
      }

      if (company.startDate) {
        const startOfDay = new Date(company.startDate);
        startOfDay.setHours(0, 0, 0, 0);
        if (now < startOfDay) {
          return res.status(403).json({
            success: false,
            message: `Company access period starts on ${new Date(company.startDate).toLocaleDateString()}.`,
          });
        }
      }

      // Enforce Company User Subscription Validity (Separated from company tenure)
      if (company.userSubscriptionEndDate) {
        const userSubEndOfDay = new Date(company.userSubscriptionEndDate);
        userSubEndOfDay.setHours(23, 59, 59, 999);
        if (now > userSubEndOfDay) {
          return res.status(403).json({
            success: false,
            isUserSubscriptionExpired: true,
            message: `Company user subscription expired on ${new Date(company.userSubscriptionEndDate).toLocaleDateString()}. Please contact Super Administrator to renew.`,
          });
        }
      }

      req.companyId = company._id;
    } else {
      // For Super Admin: allow optional tenant scoping via header or query param
      const headerCompanyId = req.headers['x-company-id'] || req.query.companyId;
      if (headerCompanyId && /^[0-9a-fA-F]{24}$/.test(headerCompanyId)) {
        req.companyId = headerCompanyId;
        user.company = headerCompanyId;
      }
    }

    req.user = user;

    // Multi-tenant per-company MongoDB connection routing
    let targetMongoUri = (user.company && typeof user.company === "object") ? user.company.mongoDbUri : null;
    if (!targetMongoUri && req.companyId && user.role === 'super_admin') {
      try {
        const tenantComp = await Company.findById(req.companyId).select('mongoDbUri');
        if (tenantComp?.mongoDbUri) {
          targetMongoUri = tenantComp.mongoDbUri;
        }
      } catch (e) { }
    }

    if (targetMongoUri && typeof targetMongoUri === 'string' && targetMongoUri.trim()) {
      try {
        return await withTenantContext(targetMongoUri.trim(), () => next());
      } catch (tErr) {
        console.warn('[authMiddleware] Tenant context routing failed, continuing on master DB:', tErr.message);
        return next();
      }
    }

    return next();
  } catch (dbError) {
    return next(dbError);
  }
};

const requireSuperAdmin = (req, res, next) => {
  if (req.user?.role !== 'super_admin') {
    return res.status(403).json({
      success: false,
      message: 'Access denied. Super Administrator privileges required.',
    });
  }
  next();
};

module.exports = {
  authenticate,
  protect: authenticate,
  requireSuperAdmin,
};