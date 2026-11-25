import React, { useState, useEffect } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { Mail, Lock, Eye, EyeOff, ArrowRight, ShieldCheck, AlertCircle, User, CheckCircle2, UserPlus, Users, KeyRound, ArrowLeft, RefreshCw, Check, ExternalLink, LogOut, Building2 } from 'lucide-react';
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
  const { currentUser, isAuthChecking, setCurrentUser, loginUser, logoutUser, selectCompanyContext, users, pendingRegistrations, submitRegistrationRequest } = useTaskContext();

  // Mode: 'login', 'register', or 'forgot'
  const [mode, setMode] = useState('login');

  // Login State - start completely empty, no pre-filled credentials
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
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
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [resendCooldown, setResendCooldown] = useState(0);
  const [tenantCompany, setTenantCompany] = useState(null);

  // Check ?company= query param for dedicated company portal link resolution
  useEffect(() => {
    const params = new URLSearchParams(location.search);
    const companyParam = params.get('company') || params.get('companyId');
    if (companyParam) {
      setEmail('');
      setPassword('');
      import('../../utils/api.js').then(({ companyApi }) => {
        companyApi.getPublicInfo(companyParam).then((res) => {
          if (res?.success && res.data) {
            setTenantCompany(res.data);
          }
        }).catch(() => { });
      });
    }
  }, [location.search]);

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

  const isSuperAdminUser = currentUser?.role === 'super_admin' || currentUser?.roleName === 'super_admin' || currentUser?.backendRole === 'super_admin';
  const defaultTarget = isSuperAdminUser ? '/tasks/companies' : '/tasks/dashboard';
  const from = location.state?.from?.pathname || defaultTarget;

  // If already authenticated and active valid token present, redirect to destination
  useEffect(() => {
    const params = new URLSearchParams(location.search);
    const companyParam = params.get('company') || params.get('companyId');
    // If accessing dedicated company portal link, DO NOT auto-redirect away to Super Admin
    if (companyParam) {
      return;
    }
    const hasToken = !!(localStorage.getItem('nexton_token') || localStorage.getItem('niltone_token'));
    if (!isAuthChecking && currentUser && hasToken) {
      navigate(from, { replace: true });
    }
  }, [currentUser, isAuthChecking, navigate, from, location.search]);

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

    const isEmail = cleanIdentifier.includes('@');
    if (!isEmail && /^\d+$/.test(cleanIdentifier) && cleanIdentifier.length !== 10) {
      setError('Please enter a valid 10-digit mobile number');
      return;
    }

    setLoading(true);

    try {
      // Live backend authentication via authApi (supports Email OR Mobile)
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

        const compObj = backendUser.company || mappedUser.company || null;
        const canCreateUsers = Boolean(compObj?.allowCompanyUserCreation ?? mappedUser.allowCompanyUserCreation);
        const canCreateDepartments = Boolean(compObj?.allowCompanyDepartmentCreation ?? mappedUser.allowCompanyDepartmentCreation);

        const isOwner = Boolean(
          mappedUser.isCompanyOwner === true ||
          mappedUser.isCompanyAccount === true ||
          mappedUser.role === 'owner' ||
          mappedUser.companyRole === 'owner'
        );
        const isUnrestrictedAdmin = isSuperAdmin || isOwner;
        const userPerms = Array.isArray(backendUser.permissions) ? backendUser.permissions : (Array.isArray(mappedUser.permissions) ? mappedUser.permissions : []);
        const hasCustomPerms = userPerms.length > 0;

        const userPermsArray = [...userPerms];
        userPermsArray.hasTaskAccess = true;
        userPermsArray.hasCrmAccess = isUnrestrictedAdmin;
        userPermsArray.canAccessCRM = isUnrestrictedAdmin;
        userPermsArray.canViewAllTasks = isUnrestrictedAdmin || (hasCustomPerms ? userPerms.includes('view_task') : isAdm);
        userPermsArray.canViewTeamTasks = isUnrestrictedAdmin || (hasCustomPerms ? userPerms.includes('view_task') : isMgr);
        userPermsArray.canCreateTask = isUnrestrictedAdmin || (hasCustomPerms ? userPerms.includes('create_task') : isAdm);
        userPermsArray.canEditTask = isUnrestrictedAdmin || (hasCustomPerms ? userPerms.includes('edit_task') : isAdm);
        userPermsArray.canDeleteTask = isUnrestrictedAdmin || (hasCustomPerms ? (userPerms.includes('delete_task') || userPerms.includes('cancel_task')) : isAdm);
        userPermsArray.canAssignTask = isUnrestrictedAdmin || (hasCustomPerms ? userPerms.includes('assign_task') : isMgr);
        userPermsArray.canChangeStatus = isUnrestrictedAdmin || (hasCustomPerms ? userPerms.includes('change_status') : isAdm);
        userPermsArray.canCompleteTask = isUnrestrictedAdmin || (hasCustomPerms ? userPerms.includes('complete_task') : isAdm);
        userPermsArray.canViewDoerScore = isUnrestrictedAdmin || (hasCustomPerms ? userPerms.includes('view_doer_score') : isAdm);
        userPermsArray.canViewReports = isUnrestrictedAdmin || (hasCustomPerms ? userPerms.includes('view_task_reports') : isAdm);
        userPermsArray.canManageHolidays = isUnrestrictedAdmin || (hasCustomPerms ? (userPerms.includes('manage_holidays') || userPerms.includes('manage_weekly_off')) : isAdm);
        userPermsArray.canManageUsers = isUnrestrictedAdmin || (hasCustomPerms ? userPerms.includes('manage_users') : isAdm);
        userPermsArray.canManageCompanies = isSuperAdmin;
        userPermsArray.canAssignToEveryone = isUnrestrictedAdmin || (hasCustomPerms ? userPerms.includes('assign_task') : isMgr);

        const authenticatedUser = {
          ...mappedUser,
          company: compObj,
          allowCompanyUserCreation: canCreateUsers,
          allowCompanyDepartmentCreation: canCreateDepartments,
          permissions: userPermsArray,
          permissionsList: userPerms
        };

        loginUser(authenticatedUser, backendUser.token);
        let destination = isSuperAdmin ? '/tasks/companies' : '/tasks/dashboard';
        if (!isSuperAdmin && hasCustomPerms && !userPerms.includes('view_task') && userPerms.includes('view_doer_score')) {
          destination = '/tasks/doer-score';
        }
        navigate(destination, { replace: true });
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
  // Step 1: Send Password Reset Link & OTP (POST /api/auth/forgot-password)
  const handleForgotRequestOtp = async (e) => {
    if (e) e.preventDefault();
    setError('');
    setSuccessMsg('');

    const identifier = forgotIdentifier.trim();
    if (!identifier) {
      setError('Please enter your registered email address.');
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
        setSuccessMsg(res.message || 'A 6-digit OTP code has been dispatched to your email address.');
        if (res.data?.otp) {
          setForgotOtp(res.data.otp);
        }
        setResendCooldown(60);
        setForgotStep(2);
      } else {
        setError(res?.message || 'Unable to process password reset request. Please check details.');
      }
    } catch (err) {
      console.warn('Forgot password step 1 error:', err);
      setError(err?.data?.message || err?.message || 'Failed to process request. Please check the registered email.');
    } finally {
      setLoading(false);
    }
  };

  // Resend Link in Step 2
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
        setSuccessMsg(res.message || 'A fresh password reset OTP has been sent to your email.');
        if (res.data?.otp) {
          setForgotOtp(res.data.otp);
        }
        setResendCooldown(60);
      } else {
        setError(res?.message || 'Failed to resend reset email.');
      }
    } catch (err) {
      setError(err?.data?.message || err?.message || 'Failed to resend reset email.');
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
            alt="Nexton Enterprise Operations"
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
                      ? 'Enter your registered email to receive an OTP'
                      : forgotStep === 2
                        ? `Enter the 6-digit code sent to ${forgotIdentifier || 'your email'}`
                        : forgotStep === 3
                          ? 'Set a new password for your account'
                          : 'Your credentials have been successfully updated'}
              </p>
            </div>

            {/* Back button for Forgot Password */}
            {mode === 'forgot' && forgotStep <= 3 && (
              <div style={{ marginBottom: 14 }}>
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
                    fontWeight: 600,
                    fontSize: 12.5,
                    cursor: 'pointer',
                    padding: 0
                  }}
                >
                  <ArrowLeft size={15} /> Back to Sign In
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

            {/* Dedicated Company Portal Header Banner */}
            {(() => {
              const compQueryParam = new URLSearchParams(location.search).get('company') || new URLSearchParams(location.search).get('companyId');
              if (!tenantCompany && !compQueryParam) return null;
              return (
                <div style={{
                  marginBottom: 14,
                  padding: '10px 14px',
                  borderRadius: 8,
                  background: '#f0f9ff',
                  border: '1px solid #bae6fd',
                  display: 'flex',
                  alignItems: 'center',
                  gap: 8,
                  fontSize: 12.5,
                  color: '#0369a1',
                  fontWeight: 600
                }}>
                  <Building2 size={16} color="#0284c7" />
                  <span>Signing in to <strong>{tenantCompany?.name || compQueryParam}</strong> Company Portal</span>
                </div>
              );
            })()}

            {/* If currently logged in as Super Admin or another user when viewing company portal */}
            {(() => {
              const compQueryParam = new URLSearchParams(location.search).get('company') || new URLSearchParams(location.search).get('companyId');
              if (!currentUser || !compQueryParam) return null;
              return (
                <div style={{
                  marginBottom: 16,
                  padding: '12px 14px',
                  borderRadius: 8,
                  backgroundColor: '#eff6ff',
                  border: '1px solid #bfdbfe',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: 10
                }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: '12.5px', color: '#1e40af', fontWeight: 600 }}>
                    <ShieldCheck size={16} color="#2563eb" />
                    <span>Logged in as: {currentUser.name || currentUser.email} ({isSuperAdminUser ? 'Super Admin' : currentUser.role})</span>
                  </div>
                  <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                    <button
                      type="button"
                      onClick={async () => {
                        if (tenantCompany) {
                          await selectCompanyContext(tenantCompany);
                        } else {
                          await selectCompanyContext({ _id: compQueryParam, companyCode: compQueryParam, name: tenantCompany?.name || compQueryParam });
                        }
                        navigate('/tasks/dashboard');
                      }}
                      style={{
                        flex: 1,
                        minWidth: 150,
                        padding: '8px 12px',
                        borderRadius: 6,
                        backgroundColor: BRAND,
                        color: '#ffffff',
                        border: 'none',
                        fontSize: '12px',
                        fontWeight: 600,
                        cursor: 'pointer',
                        display: 'inline-flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        gap: 6
                      }}
                    >
                      <ExternalLink size={13} /> Enter {tenantCompany?.name || 'Company'} Workspace
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        logoutUser();
                        setEmail('');
                        setPassword('');
                      }}
                      style={{
                        padding: '8px 12px',
                        borderRadius: 6,
                        backgroundColor: '#ffffff',
                        color: '#dc2626',
                        border: '1px solid #fca5a5',
                        fontSize: '12px',
                        fontWeight: 600,
                        cursor: 'pointer',
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: 6
                      }}
                    >
                      <LogOut size={13} /> Sign In as Company User
                    </button>
                  </div>
                </div>
              );
            })()}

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
                        placeholder="Enter your email or mobile no"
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
            ) : (
              /* ── FORGOT PASSWORD 3-STEP FLOW ── */
              <div style={{ width: '100%' }}>
                {/* Step 1: Request Password Reset Link */}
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
                        Enter your <strong>registered email address</strong>. We will send you a secure password reset link valid for 30 minutes.
                      </span>
                    </div>

                    <div className="auth-input-group">
                      <label className="auth-label">
                        Registered Email Address <span style={{ color: '#e11d48' }}>*</span>
                      </label>
                      <div className="auth-input-wrapper">
                        <Mail size={18} className="auth-input-icon" />
                        <input
                          type="email"
                          value={forgotIdentifier}
                          required
                          onChange={(e) => setForgotIdentifier(e.target.value)}
                          placeholder="e.g. user@nexton.com"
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
                      {loading ? 'Sending Reset Link…' : (<>Send Password Reset Link <ArrowRight size={16} /></>)}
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

                {/* Step 2: OTP Verification */}
                {forgotStep === 2 && (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
                    <form onSubmit={handleForgotVerifyOtp} style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                      <div className="auth-input-group" style={{ textAlign: 'left' }}>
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
                          style={{
                            letterSpacing: '8px',
                            textAlign: 'center',
                            fontSize: '22px',
                            fontWeight: 700
                          }}
                        />
                      </div>

                      <button
                        type="submit"
                        disabled={loading || forgotOtp.trim().length !== 6}
                        className="auth-submit-btn"
                      >
                        {loading ? 'Verifying OTP…' : (<>Verify OTP Code <ArrowRight size={16} /></>)}
                      </button>
                    </form>

                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: 4 }}>
                      <span style={{ fontSize: 12, color: '#64748b' }}>
                        Didn't receive email?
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
                        {resendCooldown > 0 ? `Resend in ${resendCooldown}s` : 'Resend OTP Email'}
                      </button>
                    </div>

                    <div style={{ textAlign: 'center', marginTop: 6 }}>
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
                  </div>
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
                        Identity verified! Set a new strong password for your Nexton account.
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
              © 2026 Nexton Industrial Solutions Pvt Ltd — All rights reserved
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

