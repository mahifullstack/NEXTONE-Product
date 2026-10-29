import React, { useState, useEffect } from 'react';
import { useNavigate, useSearchParams, useParams, Link } from 'react-router-dom';
import { Lock, Eye, EyeOff, CheckCircle2, AlertCircle, ArrowLeft, KeyRound, ShieldCheck, Check } from 'lucide-react';
import { authApi } from '../../utils/api.js';
import logoImg from '../../assets/images.png';
import heroImg from '../../assets/login-hero.jpg';
import '../../styles/auth.css';

const BRAND = '#2E6FA0';
const BRAND_HOVER = '#245a84';

export const ResetPasswordPage = () => {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const { token: routeToken } = useParams();

  // Extract token from query param ?token=... or route param /:token
  const token = searchParams.get('token') || routeToken || '';

  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  const [isValidatingToken, setIsValidatingToken] = useState(true);
  const [tokenError, setTokenError] = useState('');
  const [accountEmail, setAccountEmail] = useState('');

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [isSuccess, setIsSuccess] = useState(false);

  // Validate token on component mount
  useEffect(() => {
    if (!token) {
      setIsValidatingToken(false);
      setTokenError('No password reset token found in link. Please request a new password reset link.');
      return;
    }

    let isMounted = true;
    const verifyToken = async () => {
      try {
        const res = await authApi.verifyResetToken(token);
        if (isMounted) {
          if (res?.success) {
            setAccountEmail(res.data?.email || '');
            setTokenError('');
          } else {
            setTokenError(res?.message || 'Invalid or expired password reset link.');
          }
        }
      } catch (err) {
        if (isMounted) {
          setTokenError(err?.data?.message || err?.message || 'Invalid or expired password reset link. Please request a new reset link.');
        }
      } finally {
        if (isMounted) {
          setIsValidatingToken(false);
        }
      }
    };

    verifyToken();
    return () => {
      isMounted = false;
    };
  }, [token]);

  // Handle Reset Password Submit
  const handleResetPassword = async (e) => {
    e.preventDefault();
    setError('');

    const cleanPass = password.trim();
    const cleanConfirm = confirmPassword.trim();

    if (!cleanPass || cleanPass.length < 6) {
      setError('Password must be at least 6 characters long.');
      return;
    }

    if (cleanPass !== cleanConfirm) {
      setError('New password and confirm password do not match.');
      return;
    }

    setLoading(true);
    try {
      const res = await authApi.resetPassword(
        {
          token,
          password: cleanPass,
          confirmPassword: cleanConfirm,
        },
        token
      );

      if (res?.success) {
        setIsSuccess(true);
      } else {
        setError(res?.message || 'Failed to reset password. Please try again or request a new link.');
      }
    } catch (err) {
      setError(err?.data?.message || err?.message || 'Failed to reset password. The link may have expired.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="auth-page-wrapper">
      <div className="auth-card">
        {/* Left Column: Hero Image */}
        <div className="auth-hero-column">
          <img
            src={heroImg}
            alt="Nexton Enterprise Operations"
            className="auth-hero-img"
          />
          <div className="auth-hero-vignette" />
        </div>

        {/* Right Column: Reset Form */}
        <div className="auth-form-column">
          <div className="auth-form-container">
            {/* Logo */}
            <div className="auth-logo-wrapper">
              <img
                src={logoImg}
                alt="Nexton Logo"
                className="auth-logo-img"
              />
            </div>

            {/* Title */}
            <div style={{ marginBottom: 20, textAlign: 'center' }}>
              <h1 className="auth-title">
                {isSuccess ? 'Password Reset Successful' : 'Set New Password'}
              </h1>
              <p className="auth-subtitle">
                {isSuccess
                  ? 'Your account credentials have been updated securely'
                  : accountEmail
                    ? `Create a strong new password for ${accountEmail}`
                    : 'Enter and confirm your new password below'}
              </p>
            </div>

            {/* Error Message */}
            {error && (
              <div className="auth-alert error">
                <AlertCircle size={16} className="auth-alert-icon" />
                <span>{error}</span>
              </div>
            )}

            {/* 1. Loading State */}
            {isValidatingToken ? (
              <div style={{ textAlign: 'center', padding: '40px 20px', color: '#64748b' }}>
                <div style={{ width: 36, height: 36, border: `3px solid ${BRAND}33`, borderTopColor: BRAND, borderRadius: '50%', animation: 'spin 0.8s linear infinite', margin: '0 auto 16px' }} />
                <span style={{ fontSize: '13.5px', fontWeight: 600 }}>Verifying secure reset link...</span>
              </div>
            ) : tokenError ? (
              /* 2. Token Invalid or Expired State */
              <div style={{ textAlign: 'center', padding: '16px 8px' }}>
                <div style={{
                  width: 56,
                  height: 56,
                  borderRadius: '50%',
                  backgroundColor: '#fee2e2',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  margin: '0 auto 16px',
                  color: '#dc2626'
                }}>
                  <AlertCircle size={28} />
                </div>
                <h3 style={{ fontSize: '16px', fontWeight: 700, color: '#0f172a', margin: '0 0 8px' }}>
                  Invalid or Expired Link
                </h3>
                <p style={{ fontSize: '13px', color: '#64748b', lineHeight: 1.5, margin: '0 0 24px' }}>
                  {tokenError} Password reset links are valid for 30 minutes and can only be used once.
                </p>
                <button
                  type="button"
                  onClick={() => navigate('/login')}
                  style={{
                    width: '100%',
                    padding: '11px',
                    borderRadius: 8,
                    backgroundColor: BRAND,
                    color: '#ffffff',
                    border: 'none',
                    fontWeight: 700,
                    fontSize: '14px',
                    cursor: 'pointer'
                  }}
                >
                  Request a New Reset Link
                </button>
              </div>
            ) : isSuccess ? (
              /* 3. Success State */
              <div style={{ textAlign: 'center', padding: '16px 8px' }}>
                <div style={{
                  width: 56,
                  height: 56,
                  borderRadius: '50%',
                  backgroundColor: '#dcfce7',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  margin: '0 auto 16px',
                  color: '#16a34a'
                }}>
                  <CheckCircle2 size={30} />
                </div>
                <h3 style={{ fontSize: '16px', fontWeight: 700, color: '#0f172a', margin: '0 0 8px' }}>
                  Password Changed!
                </h3>
                <p style={{ fontSize: '13px', color: '#64748b', lineHeight: 1.5, margin: '0 0 24px' }}>
                  Your password has been successfully updated. You can now use your new password to sign in.
                </p>
                <button
                  type="button"
                  onClick={() => navigate('/login')}
                  style={{
                    width: '100%',
                    padding: '11px',
                    borderRadius: 8,
                    backgroundColor: BRAND,
                    color: '#ffffff',
                    border: 'none',
                    fontWeight: 700,
                    fontSize: '14px',
                    cursor: 'pointer'
                  }}
                >
                  Sign In to NEXTONE
                </button>
              </div>
            ) : (
              /* 4. Reset Form */
              <form onSubmit={handleResetPassword} className="auth-form">
                {/* New Password */}
                <div className="auth-input-group">
                  <label className="auth-label">New Password</label>
                  <div className="auth-input-wrapper">
                    <span className="auth-input-icon">
                      <Lock size={16} />
                    </span>
                    <input
                      type={showPassword ? 'text' : 'password'}
                      required
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="Minimum 6 characters"
                      className="auth-input"
                      autoFocus
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword(!showPassword)}
                      className="auth-password-toggle"
                    >
                      {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                    </button>
                  </div>
                </div>

                {/* Confirm Password */}
                <div className="auth-input-group">
                  <label className="auth-label">Confirm New Password</label>
                  <div className="auth-input-wrapper">
                    <span className="auth-input-icon">
                      <KeyRound size={16} />
                    </span>
                    <input
                      type={showConfirmPassword ? 'text' : 'password'}
                      required
                      value={confirmPassword}
                      onChange={(e) => setConfirmPassword(e.target.value)}
                      placeholder="Re-enter new password"
                      className="auth-input"
                    />
                    <button
                      type="button"
                      onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                      className="auth-password-toggle"
                    >
                      {showConfirmPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                    </button>
                  </div>
                </div>

                {/* Password Match Indicator */}
                {password && confirmPassword && (
                  <div style={{
                    fontSize: '12px',
                    fontWeight: 600,
                    color: password === confirmPassword ? '#15803d' : '#dc2626',
                    display: 'flex',
                    alignItems: 'center',
                    gap: 6,
                    marginBottom: 10
                  }}>
                    {password === confirmPassword ? <Check size={14} /> : <AlertCircle size={14} />}
                    <span>{password === confirmPassword ? 'Passwords match' : 'Passwords do not match'}</span>
                  </div>
                )}

                {/* Submit Button */}
                <button
                  type="submit"
                  disabled={loading}
                  className="auth-submit-btn"
                  style={{ marginTop: 8 }}
                >
                  {loading ? 'Updating Password...' : 'Reset Password'}
                </button>

                {/* Back Link */}
                <div style={{ textAlign: 'center', marginTop: 18 }}>
                  <Link
                    to="/login"
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: 6,
                      fontSize: '13px',
                      color: BRAND,
                      textDecoration: 'none',
                      fontWeight: 600
                    }}
                  >
                    <ArrowLeft size={14} />
                    <span>Back to Sign In</span>
                  </Link>
                </div>
              </form>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default ResetPasswordPage;
