const crypto = require('crypto');
const jwt = require('jsonwebtoken');
const User = require('../models/User');
const { sendOtpEmail, sendOtpSms } = require('../utils/otpService');
const { sendPasswordResetEmail } = require('../services/emailService');

const DEFAULT_JWT_SECRET = 'super_secret_jwt_key_task_mgmt_2026_secure';

/**
 * Generate JWT Token helper
 */
const generateToken = (id) => {
  return jwt.sign({ id }, process.env.JWT_SECRET || DEFAULT_JWT_SECRET, {
    expiresIn: process.env.JWT_EXPIRES_IN || '7d',
  });
};

/**
 * @desc    Register a new user
 * @route   POST /api/auth/register
 * @access  Public (if no admin exists) or Admin only
 */
const register = async (req, res, next) => {
  try {
    const { name, email, password, role, reportingManager } = req.body;

    const existingUser = await User.findOne({ email: email.toLowerCase() });
    if (existingUser) {
      return res.status(400).json({
        success: false,
        message: 'A user with this email address already exists',
      });
    }

    // Check if any super_admin or admin exists.
    const adminCount = await User.countDocuments({ role: { $in: ['super_admin', 'admin'] } });
    let assignedRole = (role || 'employee').toLowerCase();

    if (adminCount > 0 && (!req.user || req.user.role !== 'super_admin')) {
      return res.status(403).json({
        success: false,
        message: 'Public registration is disabled. User accounts must be created by an Administrator inside the application.',
      });
    }

    const user = await User.create({
      name,
      email: email.toLowerCase(),
      password,
      role: assignedRole,
      reportingManager: reportingManager || null,
      isActive: true,
    });

    await user.populate('reportingManager', 'name email role');
    const token = generateToken(user._id);

    res.status(201).json({
      success: true,
      message: 'User registered successfully',
      data: {
        _id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
        reportingManager: user.reportingManager,
        isActive: user.isActive,
        token,
      },
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Login user & get token
 * @route   POST /api/auth/login
 * @access  Public
 */
const login = async (req, res, next) => {
  try {
    const rawIdentifier = (req.body.identifier || req.body.email || req.body.mobile || '').trim();
    const { password } = req.body;

    if (!rawIdentifier || !password) {
      return res.status(400).json({
        success: false,
        message: 'Please provide email or mobile number, and password',
      });
    }

    const cleanLower = rawIdentifier.toLowerCase();
    // Build array of identifier candidates to handle common email typos (@gamil.com vs @gmail.com) and brand variants
    const emailVariants = [cleanLower];
    if (cleanLower.includes('@gamil.com')) {
      emailVariants.push(cleanLower.replace('@gamil.com', '@gmail.com'));
    } else if (cleanLower.includes('@gmail.com')) {
      emailVariants.push(cleanLower.replace('@gmail.com', '@gamil.com'));
    }
    if (cleanLower.endsWith('@niltone.com')) {
      emailVariants.push(cleanLower.replace('@niltone.com', '@nexton.com'));
      emailVariants.push(cleanLower.replace('@niltone.com', '@nextone.com'));
    } else if (cleanLower.endsWith('@nexton.com')) {
      emailVariants.push(cleanLower.replace('@nexton.com', '@niltone.com'));
      emailVariants.push(cleanLower.replace('@nexton.com', '@nextone.com'));
    } else if (cleanLower.endsWith('@nextone.com')) {
      emailVariants.push(cleanLower.replace('@nextone.com', '@nexton.com'));
      emailVariants.push(cleanLower.replace('@nextone.com', '@niltone.com'));
    }

    // Support Login via Email OR Mobile Number
    let user = await User.findOne({
      $or: [
        ...emailVariants.map(e => ({ email: e })),
        { mobile: rawIdentifier },
        { mobile: cleanLower },
      ],
    })
      .select('+password')
      .populate('company', 'name email mobile isActive startDate endDate allowCompanyUserCreation allowCompanyDepartmentCreation mongoDbIdentifier mongoDbUri addressLine1 addressLine2 city state country postalCode userSubscriptionStartDate userSubscriptionEndDate userLimit adminUser')
      .populate('reportingManager', 'name email role')
      .populate('department', 'departmentName departmentCode')
      .populate('designation', 'designationName designationCode level')
      .populate('roleRef', 'roleName roleCode permissions module');

    // Tenant lookup fallback: If user was registered in a dedicated company tenant DB
    if (!user) {
      const Company = require('../models/Company');
      const { withTenantContext } = require('../config/tenantManager');
      const companiesWithTenant = await Company.find({ mongoDbUri: { $exists: true, $ne: '' } });
      for (const comp of companiesWithTenant) {
        try {
          const tenantUser = await withTenantContext(comp, async () => {
            return await User.findOne({
              $or: [
                ...emailVariants.map(e => ({ email: e })),
                { mobile: rawIdentifier },
                { mobile: cleanLower },
              ],
            }).select('+password');
          });

          if (tenantUser) {
            // Replicate user to Master DB with identical password hash
            try {
              const plain = typeof tenantUser.toObject === 'function' ? tenantUser.toObject() : tenantUser;
              delete plain.__v;
              const finalTenantCompId = tenantUser.company?._id || tenantUser.company || comp._id;
              await User.updateOne(
                { _id: tenantUser._id },
                {
                  $set: {
                    ...plain,
                    company: finalTenantCompId,
                    companyId: finalTenantCompId,
                    password: tenantUser.password,
                    approvalStatus: tenantUser.approvalStatus || 'Approved',
                    isActive: tenantUser.isActive !== false,
                  },
                },
                { upsert: true }
              );

              user = await User.findById(tenantUser._id)
                .select('+password')
                .populate('company', 'name email mobile isActive startDate endDate allowCompanyUserCreation allowCompanyDepartmentCreation mongoDbIdentifier mongoDbUri addressLine1 addressLine2 city state country postalCode userSubscriptionStartDate userSubscriptionEndDate userLimit adminUser')
                .populate('reportingManager', 'name email role')
                .populate('department', 'departmentName departmentCode')
                .populate('designation', 'designationName designationCode level')
                .populate('roleRef', 'roleName roleCode permissions module');
            } catch (errSync) {
              console.warn('[login] Tenant sync to master warning:', errSync.message);
              user = tenantUser;
              user.company = comp;
            }
            break;
          }
        } catch (e) {
          console.warn('[login] Tenant search error:', e.message);
        }
      }
    }

    // Company Root Login fallback: If logging in with Company credentials directly
    if (!user) {
      const Company = require('../models/Company');
      const companyRecord = await Company.findOne({
        $or: [
          ...emailVariants.map(e => ({ email: e })),
          { mobile: rawIdentifier },
          { mobile: cleanLower },
        ],
      }).select('+password');

      if (companyRecord && companyRecord.password) {
        const bcrypt = require('bcryptjs');
        const isCompMatch = await bcrypt.compare(password, companyRecord.password);
        if (isCompMatch) {
          // Find or provision root company owner account
          let adminU = null;
          if (companyRecord.adminUser) {
            adminU = await User.findById(companyRecord.adminUser).select('+password');
          }
          if (!adminU) {
            adminU = await User.findOne({
              $or: emailVariants.map(e => ({ email: e })),
            }).select('+password');
          }
          if (!adminU) {
            adminU = await User.create({
              name: `${companyRecord.name} (Company Owner)`,
              email: companyRecord.email,
              mobile: companyRecord.mobile,
              password,
              role: 'owner',
              companyRole: 'owner',
              company: companyRecord._id,
              isCompanyAccount: true,
              isCompanyOwner: true,
              isActive: true,
              approvalStatus: 'Approved',
              permissions: [
                'view_task', 'create_task', 'assign_task', 'edit_task',
                'change_status', 'complete_task', 'cancel_task',
                'view_doer_score', 'view_task_reports', 'manage_task_settings',
                'manage_frequency', 'manage_holidays', 'manage_weekly_off',
                'manage_users',
              ],
            });
            companyRecord.adminUser = adminU._id;
            await companyRecord.save();
          } else {
            adminU.company = companyRecord._id;
            adminU.isCompanyAccount = true;
            adminU.isCompanyOwner = true;
            adminU.companyRole = 'owner';
            adminU.role = 'owner';
            adminU.isActive = true;
            adminU.approvalStatus = 'Approved';
            adminU.password = password;
            await adminU.save();
            if (!companyRecord.adminUser || companyRecord.adminUser.toString() !== adminU._id.toString()) {
              companyRecord.adminUser = adminU._id;
              await companyRecord.save();
            }
          }

          user = await User.findById(adminU._id)
            .select('+password')
            .populate('company', 'name email mobile isActive startDate endDate allowCompanyUserCreation allowCompanyDepartmentCreation mongoDbIdentifier mongoDbUri addressLine1 addressLine2 city state country postalCode userSubscriptionStartDate userSubscriptionEndDate userLimit adminUser')
            .populate('reportingManager', 'name email role')
            .populate('department', 'departmentName departmentCode')
            .populate('designation', 'designationName designationCode level')
            .populate('roleRef', 'roleName roleCode permissions module');
        }
      }
    }

    if (!user) {
      return res.status(401).json({
        success: false,
        message: 'Invalid credentials. User account not found.',
      });
    }

    // STRICT SECURITY: Only Super Admin can approve company users. Non-super_admin users CANNOT log in unless approved by Super Admin.
    if (user.role !== 'super_admin' && user.approvalStatus !== 'Approved') {
      return res.status(403).json({
        success: false,
        isPendingApproval: user.approvalStatus === 'Pending Approval',
        isRejected: user.approvalStatus === 'Rejected',
        message: user.approvalStatus === 'Rejected'
          ? 'Your account was declined by Super Administrator.'
          : 'Your account is pending Super Administrator approval. Only Super Admin can approve your account before you can log in.',
      });
    }

    if (user.isActive === false) {
      return res.status(403).json({
        success: false,
        message: 'Account is inactive. Please contact Super Administrator to activate your account.',
      });
    }

    let isMatch = await user.matchPassword(password);
    if (!isMatch && (user.isCompanyAccount || user.isCompanyOwner || (user.company && user.company.email === user.email))) {
      // Also check against company.password in case company password was used or updated
      const Company = require('../models/Company');
      const comp = await Company.findById(user.company?._id || user.company).select('+password');
      if (comp && comp.password) {
        const bcrypt = require('bcryptjs');
        const compMatch = await bcrypt.compare(password, comp.password);
        if (compMatch) {
          isMatch = true;
          user.password = password;
          await user.save();
        }
      }
    }

    if (!isMatch) {
      return res.status(401).json({
        success: false,
        message: 'Invalid email/mobile or password.',
      });
    }

    // Enforce Company Validity and Expiration (Inclusive Start and End Date)
    if (user.company) {
      const company = user.company;
      if (company.isActive === false) {
        return res.status(403).json({
          success: false,
          isCompanyInactive: true,
          message: 'Company account is inactive. Please contact system administrator.',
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
            message: `Company validity expired on ${new Date(company.endDate).toLocaleDateString()}. Access restricted. Please contact Super Administrator to renew.`,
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

      // Check User Subscription End Date (Separate from company tenure validity)
      if (company.userSubscriptionEndDate) {
        const userSubEndOfDay = new Date(company.userSubscriptionEndDate);
        userSubEndOfDay.setHours(23, 59, 59, 999);
        if (now > userSubEndOfDay) {
          return res.status(403).json({
            success: false,
            isUserSubscriptionExpired: true,
            message: `Company user subscription expired on ${new Date(company.userSubscriptionEndDate).toLocaleDateString()}. Access restricted. Please contact Super Administrator to renew.`,
          });
        }
      }
    }

    // Enforce Individual User Validity and Expiration (User-wise Validity)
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

    // Determine if user is the root company owner
    const isOwner = Boolean(
      user.isCompanyAccount === true ||
      user.isCompanyOwner === true ||
      user.role === 'owner' ||
      user.companyRole === 'owner' ||
      (user.company && (
        (user.company.adminUser && (
          String(user.company.adminUser) === String(user._id) ||
          String(user.company.adminUser?._id) === String(user._id)
        )) ||
        (user.company.email && user.email && user.company.email.toLowerCase() === user.email.toLowerCase())
      ))
    );

    if (isOwner) {
      user.isCompanyOwner = true;
      user.isCompanyAccount = true;
      user.companyRole = 'owner';
      user.role = 'owner';
      User.updateOne(
        { _id: user._id },
        { $set: { isCompanyOwner: true, isCompanyAccount: true, companyRole: 'owner', role: 'owner' } }
      ).catch(() => { });
    }

    const token = generateToken(user._id);

    res.json({
      success: true,
      message: 'Login successful',
      data: {
        _id: user._id,
        name: user.name,
        email: user.email,
        mobile: user.mobile,
        role: isOwner ? 'owner' : user.role,
        companyRole: isOwner ? 'owner' : (user.companyRole || undefined),
        isHod: Boolean(user.isHod),
        isCompanyAccount: Boolean(user.isCompanyAccount || isOwner),
        isCompanyOwner: isOwner,
        company: user.company,
        allowCompanyUserCreation: Boolean(user.company?.allowCompanyUserCreation ?? user.allowCompanyUserCreation),
        allowCompanyDepartmentCreation: Boolean(user.company?.allowCompanyDepartmentCreation ?? user.allowCompanyDepartmentCreation),
        roleRef: user.roleRef,
        department: user.department,
        departmentIds: user.departmentIds || [],
        designation: user.designation,
        permissions: user.permissions || [],
        reportingManager: user.reportingManager,
        isActive: user.isActive,
        token,
      },
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Get current authenticated user profile
 * @route   GET /api/auth/me
 * @access  Private
 */
const getMe = async (req, res, next) => {
  try {
    const user = await User.findById(req.user._id)
      .populate('company', 'name email mobile isActive startDate endDate allowCompanyUserCreation allowCompanyDepartmentCreation mongoDbIdentifier mongoDbUri addressLine1 addressLine2 city state country postalCode adminUser')
      .populate('reportingManager', 'name email role')
      .populate('department', 'departmentName departmentCode')
      .populate('designation', 'designationName designationCode level')
      .populate('roleRef', 'roleName roleCode permissions module');

    if (!user) {
      return res.status(404).json({ success: false, message: 'User not found' });
    }

    const Company = require('../models/Company');
    let companyDoc = user.company && typeof user.company === 'object' && user.company.name ? user.company : null;
    if (!companyDoc) {
      companyDoc = await Company.findOne({
        $or: [
          ...(user.company ? [{ _id: user.company }] : []),
          ...(user._id ? [{ adminUser: user._id }] : []),
          ...(user.email ? [{ email: user.email.toLowerCase() }] : []),
        ]
      }).select('name email mobile isActive startDate endDate allowCompanyUserCreation allowCompanyDepartmentCreation mongoDbIdentifier mongoDbUri addressLine1 addressLine2 city state country postalCode adminUser userLimit userSubscriptionStartDate userSubscriptionEndDate');
    }

    const isOwner = Boolean(
      user.isCompanyAccount === true ||
      user.isCompanyOwner === true ||
      user.role === 'owner' ||
      user.companyRole === 'owner' ||
      (companyDoc && (
        (companyDoc.adminUser && (
          String(companyDoc.adminUser) === String(user._id) ||
          String(companyDoc.adminUser?._id) === String(user._id)
        )) ||
        (companyDoc.email && user.email && companyDoc.email.toLowerCase() === user.email.toLowerCase())
      ))
    );

    const userObj = user.toObject ? user.toObject() : { ...user };
    if (companyDoc) {
      userObj.company = companyDoc;
      userObj.allowCompanyUserCreation = Boolean(companyDoc.allowCompanyUserCreation);
      userObj.allowCompanyDepartmentCreation = Boolean(companyDoc.allowCompanyDepartmentCreation);
    } else {
      userObj.allowCompanyUserCreation = Boolean(user.allowCompanyUserCreation);
      userObj.allowCompanyDepartmentCreation = Boolean(user.allowCompanyDepartmentCreation);
    }

    if (isOwner) {
      userObj.isCompanyOwner = true;
      userObj.isCompanyAccount = true;
      userObj.companyRole = 'owner';
      userObj.role = 'owner';
    }

    res.json({
      success: true,
      data: userObj,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Logout user / clear session
 * @route   POST /api/auth/logout
 * @access  Private
 */
const logout = async (req, res, next) => {
  try {
    res.json({
      success: true,
      message: 'Logged out successfully',
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Helper to mask email address for security
 * e.g., "john.doe@example.com" -> "j***e@example.com"
 */
const maskEmail = (email) => {
  if (!email || !email.includes('@')) return email;
  const [localPart, domain] = email.split('@');
  if (localPart.length <= 2) {
    return `${localPart[0]}*@${domain}`;
  }
  return `${localPart[0]}***${localPart[localPart.length - 1]}@${domain}`;
};

/**
 * Helper to mask mobile number for security
 * e.g., "9876543210" -> "98******10"
 */
const maskMobile = (mobile) => {
  if (!mobile || mobile.length < 4) return mobile;
  const start = mobile.slice(0, 2);
  const end = mobile.slice(-2);
  return `${start}${'*'.repeat(Math.max(2, mobile.length - 4))}${end}`;
};

/**
 * Helper to find user by email, mobile, or generic identifier
 */
const findUserByIdentifier = async ({ identifier, email, mobile }, selectFields = '') => {
  const queryOr = [];
  const rawEmail = (email || '').toString().trim();
  const rawMobile = (mobile || '').toString().trim();
  const rawId = (identifier || '').toString().trim();

  if (rawEmail) {
    queryOr.push({ email: rawEmail.toLowerCase() });
  }
  if (rawMobile) {
    queryOr.push({ mobile: rawMobile });
  }
  if (rawId) {
    if (rawId.includes('@')) {
      queryOr.push({ email: rawId.toLowerCase() });
    } else {
      queryOr.push({ mobile: rawId });
      queryOr.push({ email: rawId.toLowerCase() });
    }
  }

  if (queryOr.length === 0) return null;

  let query = User.findOne({ $or: queryOr });
  if (selectFields) {
    query = query.select(selectFields);
  }
  return await query.exec();
};

/**
 * @desc    Forgot Password - Generate and send 6-digit OTP to Email/Mobile
 * @route   POST /api/auth/forgot-password
 * @access  Public
 */
/**
 * @desc    Forgot Password - Generate secure reset token & send real email
 * @route   POST /api/auth/forgot-password
 * @access  Public
 */
const forgotPassword = async (req, res, next) => {
  try {
    const { email, mobile, identifier } = req.body;
    const rawInput = (email || identifier || mobile || '').toString().trim();

    if (!rawInput) {
      return res.status(400).json({
        success: false,
        message: 'Please provide your registered email address or mobile number',
      });
    }

    const user = await findUserByIdentifier(
      { identifier, email, mobile },
      '+resetPasswordToken +resetPasswordExpire +resetPasswordOtp +resetPasswordOtpExpire'
    );

    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'No account found with this email address or mobile number.',
      });
    }

    if (user.isActive === false) {
      return res.status(403).json({
        success: false,
        message: 'Your account is deactivated. Please contact your administrator.',
      });
    }

    // 1. Generate secure random 32-byte token and store SHA256 hashed in DB (valid 30 mins)
    const resetToken = user.getResetPasswordToken();

    // 2. Generate 6-digit numeric OTP for verification (valid 10 mins)
    const otp = user.generateResetPasswordOtp();
    await user.save({ validateBeforeSave: false });

    let emailSent = false;
    let emailError = null;

    if (user.email) {
      const frontendUrl = process.env.FRONTEND_URL || 'https://nextone-product-ydyq.vercel.app';
      const resetUrl = `${frontendUrl}/reset-password?token=${resetToken}`;

      try {
        const mailRes = await sendPasswordResetEmail({
          to: user.email,
          name: user.name,
          resetUrl,
          otp,
          expiresInMinutes: 10,
        });
        emailSent = mailRes && mailRes.success === true;
        if (!emailSent && mailRes?.error) {
          emailError = mailRes.error;
        }
      } catch (mailErr) {
        emailError = mailErr.message;
        console.error('[authController:forgotPassword] Email send error:', mailErr.message);
      }
    }

    console.log('\n======================================================');
    console.log(`🔑 [PASSWORD RESET] User: ${user.name} (${user.email || user.mobile})`);
    console.log(`✉️ Email Status: ${emailSent ? 'DISPATCHED SUCCESSFULLY' : 'FAILED: ' + (emailError || 'SMTP error')}`);
    console.log('======================================================\n');

    if (!emailSent) {
      const isProd = process.env.NODE_ENV === 'production';
      console.error(`[authController:forgotPassword] Email dispatch failed for ${user.email}: ${emailError || 'SMTP error'}`);
      if (isProd) {
        return res.status(500).json({
          success: false,
          message: 'Unable to send password reset email at the moment. Please contact your administrator.',
        });
      }
      console.log(`\n⚠️ [PASSWORD RESET DEV FALLBACK] Fallback OTP for ${user.email}: ${otp}\n`);
      return res.status(200).json({
        success: true,
        message: `Password reset OTP generated! (Dev mode fallback. Your OTP is: ${otp})`,
        data: {
          emailSent: false,
          otp: String(otp),
          expiresIn: '10 minutes',
          notice: 'Development fallback OTP provided.'
        },
      });
    }

    return res.status(200).json({
      success: true,
      message: 'Password reset OTP has been sent to your registered email address. Please check your inbox.',
      data: {
        emailSent: true,
        expiresIn: '10 minutes',
      },
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Verify Password Reset OTP
 * @route   POST /api/auth/verify-reset-otp
 * @access  Public
 */
const verifyResetOtp = async (req, res, next) => {
  try {
    const { email, mobile, identifier, otp } = req.body;
    const rawOtp = otp !== undefined && otp !== null ? otp.toString().trim() : '';
    const input = (identifier || email || mobile || '').toString().trim();

    if (!input) {
      return res.status(400).json({
        success: false,
        message: 'Please provide your registered email address or mobile number',
      });
    }

    if (!rawOtp) {
      return res.status(400).json({
        success: false,
        message: 'Please provide the 6-digit OTP sent to your email or mobile',
      });
    }

    const user = await findUserByIdentifier(
      { identifier, email, mobile },
      '+resetPasswordOtp +resetPasswordOtpExpire +isResetOtpVerified'
    );

    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'No account found with this email address or mobile number',
      });
    }

    if (!user.resetPasswordOtp || !user.resetPasswordOtpExpire) {
      return res.status(400).json({
        success: false,
        message: 'No active OTP request found. Please request a new OTP first.',
      });
    }

    // Check if OTP has expired
    if (user.resetPasswordOtpExpire < Date.now()) {
      return res.status(400).json({
        success: false,
        message: 'The OTP has expired. Please request a new OTP.',
      });
    }

    // Hash entered OTP and compare with DB
    const hashedEnteredOtp = crypto
      .createHash('sha256')
      .update(rawOtp)
      .digest('hex');

    if (user.resetPasswordOtp !== hashedEnteredOtp) {
      return res.status(400).json({
        success: false,
        message: 'Invalid OTP. Please check the code and try again.',
      });
    }

    // Mark OTP as successfully verified
    user.isResetOtpVerified = true;
    await user.save({ validateBeforeSave: false });

    return res.status(200).json({
      success: true,
      message: 'OTP verified successfully. You can now set your new password.',
      data: {
        email: user.email,
        mobile: user.mobile,
      },
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Verify if a reset password token is valid and not expired
 * @route   GET /api/auth/verify-reset-token/:token
 * @access  Public
 */
const verifyResetToken = async (req, res, next) => {
  try {
    const rawToken = req.params.token || req.query.token;
    if (!rawToken || !rawToken.trim()) {
      return res.status(400).json({
        success: false,
        message: 'Reset token is required',
      });
    }

    const hashedToken = crypto
      .createHash('sha256')
      .update(rawToken.trim())
      .digest('hex');

    const user = await User.findOne({
      resetPasswordToken: hashedToken,
      resetPasswordExpire: { $gt: Date.now() },
    }).select('name email resetPasswordExpire');

    if (!user) {
      return res.status(400).json({
        success: false,
        message: 'Invalid or expired password reset link. Please request a new password reset.',
      });
    }

    return res.status(200).json({
      success: true,
      message: 'Password reset token is valid',
      data: {
        email: user.email,
        name: user.name,
        expiresAt: user.resetPasswordExpire,
      },
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Reset Password (via secure email token OR verified OTP session)
 * @route   POST /api/auth/reset-password
 * @access  Public
 */
const resetPassword = async (req, res, next) => {
  try {
    const token = req.params.token || req.body.token || req.query.token;
    const password = req.body.password || req.body.newPassword;
    const confirmPassword = req.body.confirmPassword;

    if (!password || password.length < 6) {
      return res.status(400).json({
        success: false,
        message: 'Please provide a valid new password (minimum 6 characters)',
      });
    }

    if (!confirmPassword) {
      return res.status(400).json({
        success: false,
        message: 'Confirm password is required',
      });
    }

    if (password !== confirmPassword) {
      return res.status(400).json({
        success: false,
        message: 'New password and confirm password do not match',
      });
    }

    // 1. TOKEN-BASED REAL EMAIL RESET FLOW
    if (token && token.trim()) {
      const hashedToken = crypto
        .createHash('sha256')
        .update(token.trim())
        .digest('hex');

      const user = await User.findOne({
        resetPasswordToken: hashedToken,
        resetPasswordExpire: { $gt: Date.now() },
      }).select('+password +resetPasswordToken +resetPasswordExpire');

      if (!user) {
        return res.status(400).json({
          success: false,
          message: 'Invalid or expired password reset link. Please request a new link.',
        });
      }

      // Single-use: Update password and immediately invalidate the token
      user.password = password;
      user.resetPasswordToken = undefined;
      user.resetPasswordExpire = undefined;
      user.resetPasswordOtp = undefined;
      user.resetPasswordOtpExpire = undefined;
      user.isResetOtpVerified = false;
      await user.save();

      return res.status(200).json({
        success: true,
        message: 'Password has been reset successfully. You can now log in with your new password.',
      });
    }

    // 2. OTP-BASED FALLBACK (if token not provided)
    const { email, mobile, identifier } = req.body;
    const user = await findUserByIdentifier(
      { identifier, email, mobile },
      '+resetPasswordOtp +resetPasswordOtpExpire +isResetOtpVerified'
    );

    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'No account found with this email address or mobile number',
      });
    }

    if (!user.isResetOtpVerified) {
      return res.status(400).json({
        success: false,
        message: 'OTP has not been verified yet. Please verify your OTP before resetting password.',
      });
    }

    if (user.resetPasswordOtpExpire && user.resetPasswordOtpExpire < Date.now()) {
      return res.status(400).json({
        success: false,
        message: 'Password reset session has expired. Please request a new OTP.',
      });
    }

    user.password = password;
    user.resetPasswordOtp = undefined;
    user.resetPasswordOtpExpire = undefined;
    user.isResetOtpVerified = false;
    await user.save();

    const tokenJwt = generateToken(user._id);

    return res.status(200).json({
      success: true,
      message: 'Password has been reset successfully. You are now logged in with your new password.',
      data: {
        _id: user._id,
        name: user.name,
        email: user.email,
        mobile: user.mobile,
        role: user.role,
        token: tokenJwt,
      },
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  register,
  login,
  getMe,
  logout,
  forgotPassword,
  verifyResetOtp,
  verifyResetToken,
  resetPassword,
};