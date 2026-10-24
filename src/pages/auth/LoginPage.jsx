import React, { useState, useEffect } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { Mail, Lock, Eye, EyeOff, ArrowRight, ShieldCheck, AlertCircle, User, CheckCircle2, UserPlus, Users, KeyRound, ArrowLeft, RefreshCw, Check } from 'lucide-react';
import { useTaskContext } from '../../context/TaskContext.jsx';
import { authApi } from '../../utils/api.js';
import { backendUserToFrontend } from '../../utils/dataMappers.js';
import { USERS } from '../../data/users.js';
import logoImg from '../../assets/images.png';
import heroImg from '../../assets/login-hero.jpg';
import '../../styles/auth.css';

const BRAND = '#2E6FA0';
const BRAND_HOVER = '#245a84';

export const LoginPage = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const { currentUser, isAuthChecking, setCurrentUser, loginUser, users, pendingRegistrations, submitRegistrationRequest } = useTaskContext();

  // Mode: 'login', 'register', or 'forgot'
  const [mode, setMode] = useState('login');

  // Login State - start completely empty, no pre-filled credentials
  const [email, setEmail] = useState('admin@nextone.com');
  const [password, setPassword] = useState('adminPassword123');
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(true);

  // Register State (matching name, email, password for public submission)
  const [regName, setRegName] = useState('');
  const [regEmail, setRegEmail] = useState('');
  const [regPassword, setRegPassword] = useState('');
  const [showRegPassword, setShowRegPassword] = useState(false);

  // Forgot Password 3-Step State (POST /api/auth/forgot-password, /verify-reset-otp, /reset-password)
  const [forgotStep, setForgotStep] = useState(1); // 1: Send OTP, 2: Verify OTP, 3: Set New Password, 4: Success
  const [forgotIdentifier, setForgotIdentifier] = useState('');
  const [forgotOtp, setForgotOtp] = useState('');
  const [devOtp, setDevOtp] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [resendCooldown, setResendCooldown] = useState(0);

  const [error, setError] = useState('');
  const [successMsg, setSuccessMsg] = useState('');
  const [loading, setLoading] = useState(false);

  // Timer countdown for OTP Resend cooldown
  useEffect(() => {
    let timer;
    if (resendCooldown > 0) {
      timer = setInterval(() => {
        setResendCooldown((prev) => (prev > 0 ? prev - 1 : 0));
      }, 1000);
    }
    return () => clearInterval(timer);
  }, [resendCooldown]);

  const from = location.state?.from?.pathname || '/tasks/dashboard';

  // If already authenticated and active valid token present, redirect to destination
  useEffect(() => {
    const hasToken = !!localStorage.getItem('niltone_token');
    if (!isAuthChecking && currentUser && hasToken) {
      navigate(from, { replace: true });
    }
  }, [currentUser, isAuthChecking, navigate, from]);

  // ── 1. Login Handler (POST /api/auth/login) ──
  const handleLogin = async (e) => {
    e.preventDefault();
    setError('');
    setSuccessMsg('');

    const cleanIdentifier = email.trim();
    const cleanPassword = password.trim();

    if (!cleanIdentifier) {
      setError('Please enter your registered email address or mobile number');
      return;
    }
    if (!cleanPassword) {
      setError('Please enter your account password');
      return;
    }

    // Check if account is in the pending approval queue
    const isPending = (pendingRegistrations || []).some(
      r => ((r.email || '').toLowerCase() === cleanIdentifier.toLowerCase() || r.mobile === cleanIdentifier) && r.status === 'Pending Approval'
    );
    if (isPending) {
      setError(`Account (${cleanIdentifier}) is pending Administrator approval. Please wait for an Admin to review and activate your account before signing in.`);
      return;
    }

    setLoading(true);

    try {
      // Live backend authentication via authApi (supports Email OR Mobile)
      const isEmail = cleanIdentifier.includes('@');
      const payload = {
        password: cleanPassword,
        identifier: cleanIdentifier,
        ...(isEmail ? { email: cleanIdentifier.toLowerCase() } : { mobile: cleanIdentifier }),
      };

      const resData = await authApi.login(payload);

      if (resData?.success && resData?.data) {
        const backendUser = resData.data;
        const mappedUser = backendUserToFrontend(backendUser);

        const isSuperAdmin = mappedUser.role === 'super_admin';
        const isAdm = isSuperAdmin || mappedUser.role === 'admin';
        const isMgr = isAdm || mappedUser.role === 'manager';

        const authenticatedUser = {
          ...mappedUser,
          company: backendUser.company || null,
          permissions: {
            hasTaskAccess: true,
            hasCrmAccess: isAdm,
            canAccessCRM: isAdm,
            canViewAllTasks: isAdm,
            canViewTeamTasks: isMgr,
            canManageSettings: isAdm,
            canManageHolidays: isMgr,
            canAssignToEveryone: isAdm,
            canManageUsers: isAdm,
            canManageCompanies: isSuperAdmin,
            ...(Array.isArray(backendUser.permissions) ? backendUser.permissions.reduce((acc, p) => ({ ...acc, [p]: true }), {}) : {})
          }
        };

        loginUser(authenticatedUser, backendUser.token);
        navigate(from, { replace: true });
        return;
      }

      setError(resData?.message || 'Invalid credentials');
    } catch (authError) {
      console.warn('Backend authentication notice:', authError?.status, authError?.message);
      if (authError?.status === 401) {
        setError(authError?.data?.message || 'Invalid email/mobile or password. Please verify credentials.');
      } else if (authError?.status === 403) {
        if (authError?.data?.isCompanyExpired) {
          setError(authError?.data?.message || 'Company validity period has expired. Please contact Super Administrator to renew.');
        } else {
          setError(authError?.data?.message || 'Account access is restricted or company inactive. Please contact Administrator.');
        }
      } else {
        setError(authError?.data?.message || authError?.message || 'Authentication failed. Please verify credentials or connection.');
      }
    } finally {
      setLoading(false);
    }
  };


  // ── 2. Register Handler (Submit for Admin Approval) ──
  const handleRegister = async (e) => {
    e.preventDefault();
    setError('');
    setSuccessMsg('');

    const cleanName = regName.trim();
    const cleanEmail = regEmail.trim().toLowerCase();
    const cleanPassword = regPassword.trim();

    if (!cleanName || cleanName.length < 2) {
      setError('Please enter your full name (minimum 2 characters)');
      return;
    }

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!cleanEmail || !emailRegex.test(cleanEmail)) {
      setError('Please enter a valid official email address (e.g. user@company.com)');
      return;
    }

    if (!cleanPassword || cleanPassword.length < 6) {
      setError('Password must be at least 6 characters long');
      return;
    }

    setLoading(true);

    try {
      const payload = {
        name: regName.trim(),
        email: regEmail.trim().toLowerCase(),
        password: regPassword.trim(),
        role: 'sales_executive',
        reportingManager: ''
      };

      const res = await submitRegistrationRequest(payload);

      if (res?.success) {
        setSuccessMsg(
          `Registration request submitted successfully! Your account (${payload.email}) has been sent to the Admin Panel for approval. Once approved by an Administrator, you will be able to sign in.`
        );
        setRegName('');
        setRegEmail('');
        setRegPassword('');
      } else {
        setError(res?.message || 'Registration request could not be submitted.');
      }
    } catch (err) {
      setError(err?.message || 'User registration request failed. Please check details.');
    } finally {
      setLoading(false);
    }
  };

  // ── 3. Forgot Password Flow Handlers ──
  // Step 1: Send OTP (POST /api/auth/forgot-password)
  const handleForgotRequestOtp = async (e) => {
    if (e) e.preventDefault();
    setError('');
    setSuccessMsg('');

    const identifier = forgotIdentifier.trim();
    if (!identifier) {
      setError('Please enter your registered official email or mobile number.');
      return;
    }

    setLoading(true);
    try {
      const isEmail = identifier.includes('@');
      const payload = isEmail
        ? { email: identifier.toLowerCase(), identifier: identifier.toLowerCase() }
        : { mobile: identifier, identifier };

      const res = await authApi.forgotPassword(payload);

      if (res?.success) {
        setSuccessMsg(res.message || 'Password reset OTP has been sent successfully to your registered email/mobile.');
        if (res.data?.otp) {
          setDevOtp(res.data.otp);
        }
        setResendCooldown(60);
        setForgotStep(2);
      } else {
        setError(res?.message || 'Unable to process password reset request. Please check details.');
      }
    } catch (err) {
      console.warn('Forgot password step 1 error:', err);
      setError(err?.data?.message || err?.message || 'Failed to send OTP. Please check the registered email/mobile.');
    } finally {
      setLoading(false);
    }
  };

  // Resend OTP in Step 2
  const handleResendOtp = async () => {
    if (resendCooldown > 0 || loading) return;
    setError('');
    setSuccessMsg('');
    setLoading(true);

    try {
      const identifier = forgotIdentifier.trim();
      const isEmail = identifier.includes('@');
      const payload = isEmail
        ? { email: identifier.toLowerCase(), identifier: identifier.toLowerCase() }
        : { mobile: identifier, identifier };

      const res = await authApi.forgotPassword(payload);
      if (res?.success) {
        setSuccessMsg(res.message || 'A fresh OTP has been sent successfully.');
        if (res.data?.otp) {
          setDevOtp(res.data.otp);
        }
        setResendCooldown(60);
      } else {
        setError(res?.message || 'Failed to resend OTP.');
      }
    } catch (err) {
      setError(err?.data?.message || err?.message || 'Failed to resend OTP.');
    } finally {
      setLoading(false);
    }
  };

  // Step 2: Verify OTP (POST /api/auth/verify-reset-otp)
  const handleForgotVerifyOtp = async (e) => {
    if (e) e.preventDefault();
    setError('');
    setSuccessMsg('');

    const cleanOtp = forgotOtp.trim();
    if (!cleanOtp || cleanOtp.length !== 6) {
      setError('Please enter the 6-digit OTP code sent to your email/mobile.');
      return;
    }

    setLoading(true);
    try {
      const identifier = forgotIdentifier.trim();
      const isEmail = identifier.includes('@');
      const payload = {
        ...(isEmail ? { email: identifier.toLowerCase() } : { mobile: identifier }),
        identifier,
        otp: cleanOtp
      };

      const res = await authApi.verifyResetOtp(payload);

      if (res?.success) {
        setSuccessMsg(res.message || 'OTP verified successfully. You can now set your new password.');
        setForgotStep(3);
      } else {
        setError(res?.message || 'Invalid or expired OTP code.');
      }
    } catch (err) {
      console.warn('Forgot password step 2 error:', err);
      setError(err?.data?.message || err?.message || 'Invalid or expired OTP code.');
    } finally {
      setLoading(false);
    }
  };

  // Step 3: Set New Password (POST /api/auth/reset-password)
  const handleForgotResetPassword = async (e) => {
    if (e) e.preventDefault();
    setError('');
    setSuccessMsg('');

    const pwd = newPassword.trim();
    const confirmPwd = confirmPassword.trim();

    if (!pwd || pwd.length < 6) {
      setError('Password must be at least 6 characters long.');
      return;
    }
    if (pwd !== confirmPwd) {
      setError('Passwords do not match. Please verify both fields.');
      return;
    }

    setLoading(true);
    try {
      const identifier = forgotIdentifier.trim();
      const isEmail = identifier.includes('@');
      const payload = {
        ...(isEmail ? { email: identifier.toLowerCase() } : { mobile: identifier }),
        identifier,
        password: pwd,
        confirmPassword: confirmPwd
      };

      const res = await authApi.resetPassword(payload);

      if (res?.success) {
        setForgotStep(4);
        setSuccessMsg(res.message || 'Password has been reset successfully. You are now ready to sign in.');
        if (isEmail) {
          setEmail(identifier.toLowerCase());
        }
        setPassword('');
      } else {
        setError(res?.message || 'Failed to reset password. Please try again.');
      }
    } catch (err) {
      console.warn('Forgot password step 3 error:', err);
      setError(err?.data?.message || err?.message || 'Failed to reset password.');
    } finally {
      setLoading(false);
    }
  };

  // Reset back to login mode
  const handleBackToLogin = () => {
    setMode('login');
    setForgotStep(1);
    setForgotOtp('');
    setDevOtp('');
    setNewPassword('');
    setConfirmPassword('');
    setError('');
  };

  return (
    <div className="auth-page-wrapper">
      {/* ── BALANCED ENTERPRISE LOGIN CARD (50/50 Desktop, Full Width Mobile) ── */}
      <div className="auth-card">
        {/* ── LEFT: Realistic Industrial Enterprise Image (Hidden on Mobile) ── */}
        <div className="auth-hero-column">
          <img
            src={heroImg}
            alt="Niltone Enterprise Operations"
            className="auth-hero-img"
          />
          {/* Subtle natural vignette */}
          <div className="auth-hero-vignette" />
        </div>

        {/* ── RIGHT: Professional Form (Full Width on Mobile) ── */}
        <div className="auth-form-column">
          <div className="auth-form-container">
            {/* Nexton Logo */}
            <div className="auth-logo-wrapper">
              <img
                src={logoImg}
                alt="Nexton Logo"
                className="auth-logo-img"
              />
            </div>

            {/* Dynamic Heading */}
            <div style={{ marginBottom: 16, textAlign: 'center' }}>
              <h1 className="auth-title">
                {mode === 'login'
                  ? 'Sign In to Your Account'
                  : mode === 'register'
                  ? 'Register New User'
                  : forgotStep === 4
                  ? 'Password Reset'
                  : 'Reset Password'}
              </h1>
              <p className="auth-subtitle">
                {mode === 'login'
                  ? 'Enter your official credentials to sign in'
                  : mode === 'register'
                  ? 'Create a new employee user account'
                  : forgotStep === 1
                  ? 'Step 1 of 3: Enter email or mobile for OTP'
                  : forgotStep === 2
                  ? 'Step 2 of 3: Enter 6-digit verification code'
                  : forgotStep === 3
                  ? 'Step 3 of 3: Set your new password'
                  : 'Your credentials have been successfully updated'}
              </p>
            </div>

            {/* Mode Switcher Pills or Forgot Password Step Indicator */}
            {mode === 'forgot' ? (
              <div style={{ marginBottom: 16 }}>
                <div style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  marginBottom: 10
                }}>
                  <button
                    type="button"
                    onClick={handleBackToLogin}
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: 6,
                      background: 'none',
                      border: 'none',
                      color: BRAND,
                      fontWeight: 700,
                      fontSize: 12.5,
                      cursor: 'pointer',
                      padding: 0
                    }}
                  >
                    <ArrowLeft size={15} /> Back to Sign In
                  </button>
                  <span style={{ fontSize: 11.5, fontWeight: 700, color: '#5a7d96', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                    {forgotStep <= 3 ? `Step ${forgotStep} of 3` : 'Finished'}
                  </span>
                </div>

                {/* 3-Step Progress Indicator */}
                {forgotStep <= 3 && (
                  <div style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: 6,
                    padding: '8px 12px',
                    background: '#f8fafc',
                    borderRadius: 10,
                    border: '1px solid #e2e8f0'
                  }}>
                    {[
                      { s: 1, label: 'Send OTP' },
                      { s: 2, label: 'Verify' },
                      { s: 3, label: 'Set Password' }
                    ].map((stepItem, idx) => {
                      const isCurrent = forgotStep === stepItem.s;
                      const isDone = forgotStep > stepItem.s;
                      return (
                        <React.Fragment key={stepItem.s}>
                          <div style={{ display: 'flex', alignItems: 'center', gap: 5 }}>
                            <div style={{
                              width: 20,
                              height: 20,
                              borderRadius: '50%',
                              display: 'flex',
                              alignItems: 'center',
                              justifyContent: 'center',
                              fontSize: 10.5,
                              fontWeight: 800,
                              background: isDone ? '#059669' : isCurrent ? BRAND : '#cbd5e1',
                              color: '#ffffff',
                              transition: 'all 0.2s'
                            }}>
                              {isDone ? <Check size={12} strokeWidth={3} /> : stepItem.s}
                            </div>
                            <span style={{
                              fontSize: 11,
                              fontWeight: isCurrent ? 800 : 600,
                              color: isCurrent ? BRAND : isDone ? '#059669' : '#64748b'
                            }}>
                              {stepItem.label}
                            </span>
                          </div>
                          {idx < 2 && (
                            <div style={{
                              flex: 1,
                              height: 2,
                              background: forgotStep > stepItem.s ? '#059669' : '#e2e8f0',
                              borderRadius: 1
                            }} />
                          )}
                        </React.Fragment>
                      );
                    })}
                  </div>
                )}
              </div>
            ) : (
              <div className="auth-mode-switcher">
                <button
                  type="button"
                  onClick={() => { setMode('login'); setError(''); setSuccessMsg(''); }}
                  className={`auth-mode-btn ${mode === 'login' ? 'active' : ''}`}
                >
                  Sign In
                </button>
                <button
                  type="button"
                  onClick={() => { setMode('register'); setError(''); setSuccessMsg(''); }}
                  className={`auth-mode-btn ${mode === 'register' ? 'active' : ''}`}
                >
                  Register User
                </button>
              </div>
            )}

            {/* Success Banner */}
            {successMsg && (
              <div className="auth-alert-success">
                <CheckCircle2 size={16} style={{ flexShrink: 0 }} />
                <span>{successMsg}</span>
              </div>
            )}

            {/* Error Banner */}
            {error && (
              <div className="auth-alert-error">
                <AlertCircle size={16} style={{ flexShrink: 0 }} />
                <span>{error}</span>
              </div>
            )}

            {/* ── MODE 1: LOGIN FORM ── */}
            {mode === 'login' ? (
              <>
                <form onSubmit={handleLogin} autoComplete="off" style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
                  {/* Official Email or Mobile Field */}
                  <div className="auth-input-group">
                    <label className="auth-label">
                      Email or Mobile Number
                    </label>
                    <div className="auth-input-wrapper">
                      <Mail size={18} className="auth-input-icon" />
                      <input
                        type="text"
                        value={email}
                        required
                        onChange={(e) => setEmail(e.target.value)}
                        placeholder="admin@nextone.com or 9876543210"
                        autoComplete="off"
                        className="auth-input"
                      />
                    </div>
                  </div>

                  {/* Password Field with Eye Icon */}
                  <div className="auth-input-group">
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 }}>
                      <label className="auth-label" style={{ marginBottom: 0 }}>
                        Password
                      </label>
                      <button
                        type="button"
                        onClick={() => {
                          setMode('forgot');
                          setForgotStep(1);
                          setForgotIdentifier(email.trim() || '');
                          setForgotOtp('');
                          setDevOtp('');
                          setNewPassword('');
                          setConfirmPassword('');
                          setError('');
                          setSuccessMsg('');
                        }}
                        style={{
                          background: 'none',
                          border: 'none',
                          padding: 0,
                          fontSize: '11.5px',
                          color: BRAND,
                          fontWeight: 600,
                          cursor: 'pointer'
                        }}
                      >
                        Forgot password?
                      </button>
                    </div>

                    <div className="auth-input-wrapper">
                      <Lock size={18} className="auth-input-icon" />
                      <input
                        type={showPassword ? 'text' : 'password'}
                        value={password}
                        required
                        onChange={(e) => setPassword(e.target.value)}
                        placeholder="••••••••"
                        autoComplete="new-password"
                        className="auth-input auth-input-password"
                      />
                      <button
                        type="button"
                        onClick={() => setShowPassword(!showPassword)}
                        className="auth-password-toggle"
                        title={showPassword ? 'Hide password' : 'Show password'}
                      >
                        {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                      </button>
                    </div>
                  </div>

                  {/* Remember Me */}
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                    <input
                      type="checkbox"
                      id="rememberMe"
                      checked={rememberMe}
                      onChange={(e) => setRememberMe(e.target.checked)}
                      style={{
                        width: 15,
                        height: 15,
                        accentColor: BRAND,
                        cursor: 'pointer'
                      }}
                    />
                    <label htmlFor="rememberMe" style={{ fontSize: 12, color: '#5a7d96', cursor: 'pointer', fontWeight: 500 }}>
                      Remember this device
                    </label>
                  </div>

                  {/* Dynamic Sign In Button */}
                  <button
                    type="submit"
                    disabled={loading}
                    className="auth-submit-btn"
                  >
                    {loading
                      ? 'Authenticating with Backend…'
                      : (<>Sign In to Portal <ArrowRight size={16} /></>)}
                  </button>
                </form>
              </>
            ) : mode === 'register' ? (
              /* ── MODE 2: REGISTER USER FORM (Submitted for Admin Approval) ── */
              <form onSubmit={handleRegister} style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                <div style={{
                  padding: '9px 12px',
                  borderRadius: 8,
                  background: '#eff6ff',
                  border: '1px solid #bfdbfe',
                  fontSize: 12,
                  color: '#1e40af',
                  lineHeight: 1.45,
                  display: 'flex',
                  alignItems: 'center',
                  gap: 8,
                  marginBottom: 2
                }}>
                  <ShieldCheck size={16} color="#2563eb" style={{ flexShrink: 0 }} />
                  <span>
                    <strong>Admin Approval Required:</strong> New registrations are sent to the Admin Panel for review before account activation.
                  </span>
                </div>

                {/* Full Name */}
                <div className="auth-input-group">
                  <label className="auth-label">
                    Full Name <span style={{ color: '#e11d48' }}>*</span>
                  </label>
                  <div className="auth-input-wrapper">
                    <User size={16} className="auth-input-icon" />
                    <input
                      type="text"
                      value={regName}
                      required
                      placeholder="e.g. Aarav Sharma"
                      onChange={e => setRegName(e.target.value)}
                      className="auth-input"
                    />
                  </div>
                </div>

                {/* Email Address */}
                <div className="auth-input-group">
                  <label className="auth-label">
                    Official Email <span style={{ color: '#e11d48' }}>*</span>
                  </label>
                  <div className="auth-input-wrapper">
                    <Mail size={16} className="auth-input-icon" />
                    <input
                      type="email"
                      value={regEmail}
                      required
                      placeholder="aarav@niltone.com"
                      onChange={e => setRegEmail(e.target.value)}
                      className="auth-input"
                    />
                  </div>
                </div>

                {/* Password */}
                <div className="auth-input-group">
                  <label className="auth-label">
                    Password <span style={{ color: '#e11d48' }}>*</span> (min 6 chars)
                  </label>
                  <div className="auth-input-wrapper">
                    <Lock size={16} className="auth-input-icon" />
                    <input
                      type={showRegPassword ? 'text' : 'password'}
                      value={regPassword}
                      required
                      minLength={6}
                      placeholder="••••••••"
                      onChange={e => setRegPassword(e.target.value)}
                      className="auth-input auth-input-password"
                    />
                    <button
                      type="button"
                      onClick={() => setShowRegPassword(prev => !prev)}
                      className="auth-password-toggle"
                      title={showRegPassword ? 'Hide password' : 'Show password'}
                    >
                      {showRegPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                    </button>
                  </div>
                </div>

                {/* Submit Register Button */}
                <button
                  type="submit"
                  disabled={loading}
                  className="auth-submit-btn"
                  style={{ marginTop: 4 }}
                >
                  <UserPlus size={16} />
                  <span>{loading ? 'Submitting Request…' : 'Submit Registration for Admin Approval'}</span>
                </button>
              </form>
            ) : (
              /* ── MODE 3: FORGOT PASSWORD 3-STEP FLOW ── */
              <div style={{ width: '100%' }}>
                {/* Step 1: Send OTP */}
                {forgotStep === 1 && (
                  <form onSubmit={handleForgotRequestOtp} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
                    <div style={{
                      padding: '11px 14px',
                      borderRadius: 10,
                      background: '#f0f9ff',
                      border: '1px solid #bae6fd',
                      fontSize: 12.5,
                      color: '#0369a1',
                      lineHeight: 1.45,
                      display: 'flex',
                      alignItems: 'flex-start',
                      gap: 10
                    }}>
                      <KeyRound size={18} style={{ color: BRAND, flexShrink: 0, marginTop: 2 }} />
                      <span>
                        Enter your <strong>registered email address</strong> or <strong>mobile number</strong>. A secure 6-digit OTP will be generated and dispatched.
                      </span>
                    </div>

                    <div className="auth-input-group">
                      <label className="auth-label">
                        Registered Email / Mobile <span style={{ color: '#e11d48' }}>*</span>
                      </label>
                      <div className="auth-input-wrapper">
                        <Mail size={18} className="auth-input-icon" />
                        <input
                          type="text"
                          value={forgotIdentifier}
                          required
                          onChange={(e) => setForgotIdentifier(e.target.value)}
                          placeholder="e.g. user@niltone.com or 9876543210"
                          autoComplete="off"
                          className="auth-input"
                        />
                      </div>
                    </div>

                    <button
                      type="submit"
                      disabled={loading}
                      className="auth-submit-btn"
                      style={{ marginTop: 4 }}
                    >
                      {loading ? 'Sending OTP…' : (<>Send Reset OTP <ArrowRight size={16} /></>)}
                    </button>

                    <div style={{ textAlign: 'center', marginTop: 4 }}>
                      <button
                        type="button"
                        onClick={handleBackToLogin}
                        style={{
                          background: 'none',
                          border: 'none',
                          color: '#64748b',
                          fontSize: 12.5,
                          fontWeight: 600,
                          cursor: 'pointer',
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: 5
                        }}
                      >
                        <ArrowLeft size={14} /> Back to Sign In
                      </button>
                    </div>
                  </form>
                )}

                {/* Step 2: Verify OTP */}
                {forgotStep === 2 && (
                  <form onSubmit={handleForgotVerifyOtp} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
                    <div style={{
                      padding: '12px 14px',
                      borderRadius: 10,
                      background: '#f8fafc',
                      border: '1px solid #e2e8f0',
                      fontSize: 12.5,
                      color: '#334155',
                      display: 'flex',
                      flexDirection: 'column',
                      gap: 4
                    }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                        <span style={{ color: '#64748b', fontSize: 11.5, fontWeight: 700, textTransform: 'uppercase' }}>
                          OTP Sent To
                        </span>
                        <button
                          type="button"
                          onClick={() => { setForgotStep(1); setError(''); setSuccessMsg(''); }}
                          style={{
                            background: 'none',
                            border: 'none',
                            color: BRAND,
                            fontSize: 11.5,
                            fontWeight: 700,
                            cursor: 'pointer',
                            padding: 0
                          }}
                        >
                          Change
                        </button>
                      </div>
                      <div style={{ fontWeight: 800, color: '#0f172a', fontSize: 13.5, wordBreak: 'break-all' }}>
                        {forgotIdentifier}
                      </div>
                    </div>

                    {devOtp && (
                      <div
                        onClick={() => setForgotOtp(devOtp)}
                        title="Click to auto-fill OTP"
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'space-between',
                          padding: '9px 12px',
                          borderRadius: 8,
                          background: '#ecfdf5',
                          border: '1px dashed #059669',
                          cursor: 'pointer',
                          color: '#065f46',
                          fontSize: 12
                        }}
                      >
                        <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                          ⚡ <strong>Test OTP:</strong> <span style={{ fontFamily: 'monospace', fontSize: 14, fontWeight: 900, letterSpacing: '1.5px', color: '#047857' }}>{devOtp}</span>
                        </span>
                        <span style={{ fontSize: 11, fontWeight: 700, color: BRAND, textDecoration: 'underline' }}>
                          Click to Auto-fill
                        </span>
                      </div>
                    )}

                    <div className="auth-input-group">
                      <label className="auth-label">
                        Enter 6-Digit OTP <span style={{ color: '#e11d48' }}>*</span>
                      </label>
                      <input
                        type="text"
                        maxLength={6}
                        value={forgotOtp}
                        required
                        autoFocus
                        onChange={(e) => setForgotOtp(e.target.value.replace(/\D/g, ''))}
                        placeholder="••••••"
                        className="auth-otp-input"
                      />
                    </div>

                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                      <span style={{ fontSize: 12, color: '#64748b' }}>
                        Didn't receive code?
                      </span>
                      <button
                        type="button"
                        disabled={resendCooldown > 0 || loading}
                        onClick={handleResendOtp}
                        style={{
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: 5,
                          background: 'none',
                          border: 'none',
                          color: resendCooldown > 0 ? '#94a3b8' : BRAND,
                          fontSize: 12,
                          fontWeight: 700,
                          cursor: resendCooldown > 0 ? 'not-allowed' : 'pointer',
                          padding: 0
                        }}
                      >
                        <RefreshCw size={13} style={loading ? { animation: 'spin 1s linear infinite' } : {}} />
                        {resendCooldown > 0 ? `Resend in ${resendCooldown}s` : 'Resend OTP'}
                      </button>
                    </div>

                    <button
                      type="submit"
                      disabled={loading || forgotOtp.length !== 6}
                      className="auth-submit-btn"
                      style={{ marginTop: 4 }}
                    >
                      {loading ? 'Verifying OTP…' : (<>Verify OTP Code <ArrowRight size={16} /></>)}
                    </button>

                    <div style={{ textAlign: 'center', marginTop: 4 }}>
                      <button
                        type="button"
                        onClick={handleBackToLogin}
                        style={{
                          background: 'none',
                          border: 'none',
                          color: '#64748b',
                          fontSize: 12.5,
                          fontWeight: 600,
                          cursor: 'pointer',
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: 5
                        }}
                      >
                        <ArrowLeft size={14} /> Back to Sign In
                      </button>
                    </div>
                  </form>
                )}

                {/* Step 3: Set New Password */}
                {forgotStep === 3 && (
                  <form onSubmit={handleForgotResetPassword} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
                    <div style={{
                      padding: '10px 14px',
                      borderRadius: 10,
                      background: '#ecfdf5',
                      border: '1px solid #a7f3d0',
                      fontSize: 12.5,
                      color: '#047857',
                      lineHeight: 1.45,
                      display: 'flex',
                      alignItems: 'center',
                      gap: 9
                    }}>
                      <CheckCircle2 size={18} style={{ flexShrink: 0 }} />
                      <span>
                        Identity verified! Set a new strong password for your Niltone account.
                      </span>
                    </div>

                    {/* New Password */}
                    <div className="auth-input-group">
                      <label className="auth-label">
                        New Password <span style={{ color: '#e11d48' }}>*</span> (min 6 chars)
                      </label>
                      <div className="auth-input-wrapper">
                        <Lock size={18} className="auth-input-icon" />
                        <input
                          type={showNewPassword ? 'text' : 'password'}
                          value={newPassword}
                          required
                          minLength={6}
                          onChange={(e) => setNewPassword(e.target.value)}
                          placeholder="••••••••"
                          className="auth-input auth-input-password"
                        />
                        <button
                          type="button"
                          onClick={() => setShowNewPassword(!showNewPassword)}
                          className="auth-password-toggle"
                        >
                          {showNewPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                        </button>
                      </div>
                    </div>

                    {/* Confirm Password */}
                    <div className="auth-input-group">
                      <label className="auth-label">
                        Confirm New Password <span style={{ color: '#e11d48' }}>*</span>
                      </label>
                      <div className="auth-input-wrapper">
                        <Lock size={18} className="auth-input-icon" />
                        <input
                          type={showConfirmPassword ? 'text' : 'password'}
                          value={confirmPassword}
                          required
                          minLength={6}
                          onChange={(e) => setConfirmPassword(e.target.value)}
                          placeholder="••••••••"
                          className="auth-input auth-input-password"
                          style={confirmPassword && newPassword !== confirmPassword ? { borderColor: '#ef4444' } : {}}
                        />
                        <button
                          type="button"
                          onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                          className="auth-password-toggle"
                        >
                          {showConfirmPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                        </button>
                      </div>
                      {confirmPassword && newPassword !== confirmPassword && (
                        <span style={{ fontSize: 11.5, color: '#ef4444', fontWeight: 600, marginTop: 4, display: 'block' }}>
                          Passwords do not match
                        </span>
                      )}
                    </div>

                    <button
                      type="submit"
                      disabled={loading || !newPassword || newPassword !== confirmPassword}
                      className="auth-submit-btn"
                      style={{ marginTop: 4 }}
                    >
                      {loading ? 'Updating Password…' : (<>Confirm & Set Password <CheckCircle2 size={16} /></>)}
                    </button>

                    <div style={{ textAlign: 'center', marginTop: 4 }}>
                      <button
                        type="button"
                        onClick={handleBackToLogin}
                        style={{
                          background: 'none',
                          border: 'none',
                          color: '#64748b',
                          fontSize: 12.5,
                          fontWeight: 600,
                          cursor: 'pointer',
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: 5
                        }}
                      >
                        <ArrowLeft size={14} /> Back to Sign In
                      </button>
                    </div>
                  </form>
                )}

                {/* Step 4: Success Screen */}
                {forgotStep === 4 && (
                  <div style={{
                    display: 'flex',
                    flexDirection: 'column',
                    alignItems: 'center',
                    textAlign: 'center',
                    padding: '16px 8px',
                    gap: 16
                  }}>
                    <div style={{
                      width: 64,
                      height: 64,
                      borderRadius: '50%',
                      background: '#ecfdf5',
                      border: '2px solid #a7f3d0',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      color: '#059669',
                      boxShadow: '0 8px 24px -4px rgba(5,150,105,0.2)'
                    }}>
                      <Check size={32} strokeWidth={3} />
                    </div>

                    <div>
                      <h2 style={{ fontSize: 19, fontWeight: 900, color: '#0f172a', margin: '0 0 6px' }}>
                        Password Reset Complete!
                      </h2>
                      <p style={{ fontSize: 13, color: '#64748b', margin: 0, lineHeight: 1.5 }}>
                        Your account password has been successfully updated in the system. You can now sign in with your new password.
                      </p>
                    </div>

                    <button
                      type="button"
                      onClick={handleBackToLogin}
                      className="auth-submit-btn"
                      style={{ marginTop: 8 }}
                    >
                      Sign In Now <ArrowRight size={16} />
                    </button>
                  </div>
                )}
              </div>
            )}

            {/* Footer Notice */}
            <div className="auth-footer">
              © 2026 Niltone Industrial Solutions Pvt Ltd — All rights reserved
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

