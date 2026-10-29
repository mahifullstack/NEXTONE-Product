const express = require('express');
const { body } = require('express-validator');
const {
  register,
  login,
  getMe,
  logout,
  forgotPassword,
  verifyResetOtp,
  verifyResetToken,
  resetPassword,
} = require('../controllers/authController');
const { authenticate } = require('../middlewares/authMiddleware');
const { validateRequest } = require('../middlewares/validateRequest');

const router = express.Router();

// Register route
router.post(
  '/register',
  [
    body('name').trim().notEmpty().withMessage('Name is required'),
    body('email').isEmail().withMessage('Please provide a valid email address'),
    body('password')
      .isLength({ min: 6 })
      .withMessage('Password must be at least 6 characters long'),
    body('role').optional().isIn(['admin', 'sales_manager', 'sales_executive']).withMessage('Invalid role'),
  ],
  validateRequest,
  register
);

// Login route (supports Email OR Mobile Number)
router.post(
  '/login',
  [
    body().custom((_, { req }) => {
      const id = req.body.identifier || req.body.email || req.body.mobile;
      if (!id || typeof id !== 'string' || !id.trim()) {
        throw new Error('Please provide email address or mobile number');
      }
      return true;
    }),
    body('password').notEmpty().withMessage('Password is required'),
  ],
  validateRequest,
  login
);

// 1. Forgot password route (Generate and send OTP to Email / Mobile)
router.post(
  '/forgot-password',
  [
    body('email').optional().isEmail().withMessage('Please provide a valid email address'),
    body('mobile').optional().trim().notEmpty().withMessage('Please provide a valid mobile number'),
    body('identifier').optional().trim().notEmpty(),
    body().custom((_, { req }) => {
      if (!req.body.email && !req.body.mobile && !req.body.identifier) {
        throw new Error('Please provide email, mobile, or identifier');
      }
      return true;
    }),
  ],
  validateRequest,
  forgotPassword
);

// 2. Verify OTP route
router.post(
  '/verify-reset-otp',
  [
    body('otp')
      .trim()
      .notEmpty()
      .withMessage('OTP is required')
      .isLength({ min: 6, max: 6 })
      .withMessage('OTP must be a 6-digit number'),
    body().custom((_, { req }) => {
      if (!req.body.email && !req.body.mobile && !req.body.identifier) {
        throw new Error('Please provide email, mobile, or identifier');
      }
      return true;
    }),
  ],
  validateRequest,
  verifyResetOtp
);

// 3. Reset password route (Requires verified OTP session and matching confirmPassword)
router.post(
  '/reset-password',
  [
    body('password')
      .isLength({ min: 6 })
      .withMessage('Password must be at least 6 characters long'),
    body('confirmPassword')
      .notEmpty()
      .withMessage('Confirm password is required')
      .custom((value, { req }) => {
        const pass = req.body.password || req.body.newPassword;
        if (value !== pass) {
          throw new Error('New password and confirm password do not match');
        }
        return true;
      }),
  ],
  validateRequest,
  resetPassword
);

// 4. Verify Reset Password Token validity
router.get('/verify-reset-token/:token', verifyResetToken);

// 5. Reset password with token route param
router.post(
  '/reset-password/:token',
  [
    body('password')
      .isLength({ min: 6 })
      .withMessage('Password must be at least 6 characters long'),
    body('confirmPassword')
      .notEmpty()
      .withMessage('Confirm password is required')
      .custom((value, { req }) => {
        const pass = req.body.password || req.body.newPassword;
        if (value !== pass) {
          throw new Error('New password and confirm password do not match');
        }
        return true;
      }),
  ],
  validateRequest,
  resetPassword
);

// Protected routes
router.get('/me', authenticate, getMe);
router.post('/logout', authenticate, logout);

module.exports = router;
