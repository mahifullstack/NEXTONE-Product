const crypto = require('crypto');
const jwt = require('jsonwebtoken');
const User = require('../models/User');
const { sendOtpEmail, sendOtpSms } = require('../utils/otpService');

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
    // Support Login via Email OR Mobile Number
    const user = await User.findOne({
      $or: [
        { email: cleanLower },
        { mobile: rawIdentifier },
        { mobile: cleanLower },
      ],
    })
      .select('+password')
      .populate('company', 'name email mobile isActive startDate endDate allowCompanyUserCreation mongoDbIdentifier addressLine1 addressLine2 city state country postalCode')
      .populate('reportingManager', 'name email role')
      .populate('department', 'departmentName departmentCode')
      .populate('designation', 'designationName designationCode level')
      .populate('roleRef', 'roleName roleCode permissions module');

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

    const isMatch = await user.matchPassword(password);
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
        role: user.role,
        company: user.company,
        roleRef: user.roleRef,
        department: user.department,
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
      .populate('company', 'name email mobile isActive startDate endDate allowCompanyUserCreation mongoDbIdentifier addressLine1 addressLine2 city state country postalCode')
      .populate('reportingManager', 'name email role')
      .populate('department', 'departmentName departmentCode')
      .populate('designation', 'designationName designationCode level')
      .populate('roleRef', 'roleName roleCode permissions module');
    res.json({
      success: true,
      data: user,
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
const forgotPassword = async (req, res, next) => {
  try {
    const { email, mobile, identifier } = req.body;
    const input = (identifier || email || mobile || '').toString().trim();

    if (!input) {
      return res.status(400).json({
        success: false,
        message: 'Please provide your registered email address or mobile number',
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

    if (user.isActive === false) {
      return res.status(403).json({
        success: false,
        message: 'Your account is deactivated. Please contact your administrator.',
      });
    }

    // Generate 6-digit OTP and set expiry (10 minutes)
    const otp = user.generateResetPasswordOtp();
    await user.save({ validateBeforeSave: false });

    // Send OTP to email
    let emailSent = false;
    if (user.email) {
      const emailResult = await sendOtpEmail({
        to: user.email,
        name: user.name,
        otp,
      });
      emailSent = emailResult && emailResult.sent;
    }

    // Send OTP to mobile if available
    const targetMobile = user.mobile || (mobile && !user.email.includes(mobile) ? mobile : null);
    if (targetMobile) {
      await sendOtpSms({
        mobile: targetMobile,
        name: user.name,
        otp,
      });
    }

    const responseData = {
      identifier: maskEmail(user.email) || maskMobile(user.mobile),
      email: maskEmail(user.email),
      mobile: user.mobile ? maskMobile(user.mobile) : undefined,
      expiresIn: '10 minutes',
    };

    // In non-production environments or if SMTP not sent, include OTP for testing convenience
    if (process.env.NODE_ENV !== 'production' || !emailSent) {
      responseData.otp = otp;
    }

    return res.status(200).json({
      success: true,
      message: 'Password reset OTP has been sent successfully to your registered email/mobile.',
      data: responseData,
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
 * @desc    Reset Password (using verified OTP session)
 * @route   POST /api/auth/reset-password
 * @access  Public
 */
const resetPassword = async (req, res, next) => {
  try {
    const { email, mobile, identifier } = req.body;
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

    // Check if OTP was verified
    if (!user.isResetOtpVerified) {
      return res.status(400).json({
        success: false,
        message: 'OTP has not been verified yet. Please verify your OTP before resetting password.',
      });
    }

    // Check if OTP session expired (10 mins)
    if (user.resetPasswordOtpExpire && user.resetPasswordOtpExpire < Date.now()) {
      return res.status(400).json({
        success: false,
        message: 'Password reset session has expired. Please request a new OTP.',
      });
    }

    // Set new password (will be automatically hashed by User pre-save hook)
    user.password = password;
    user.resetPasswordOtp = undefined;
    user.resetPasswordOtpExpire = undefined;
    user.isResetOtpVerified = false;
    await user.save();

    // Generate fresh JWT token so user is automatically logged in
    const token = generateToken(user._id);

    return res.status(200).json({
      success: true,
      message: 'Password has been reset successfully. You are now logged in with your new password.',
      data: {
        _id: user._id,
        name: user.name,
        email: user.email,
        mobile: user.mobile,
        role: user.role,
        token,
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
  resetPassword,
};
