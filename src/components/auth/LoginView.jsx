import React, { useState } from 'react';
import { Shield, Briefcase, UserCheck, Lock, Mail, ArrowRight, CheckCircle2, Sparkles } from 'lucide-react';
import { CRM_USERS } from '../../data/mockCrmData.js';

export const LoginView = ({ onLoginSuccess }) => {
  const [selectedRole, setSelectedRole] = useState('admin');
  const [email, setEmail] = useState('admin@niltone.com');
  const [password, setPassword] = useState('admin123');
  const [rememberMe, setRememberMe] = useState(true);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleQuickSelectRole = (roleKey) => {
    setSelectedRole(roleKey);
    setError('');
    if (roleKey === 'admin') {
      setEmail('admin@niltone.com');
      setPassword('admin123');
    } else if (roleKey === 'sales_manager') {
      setEmail('manager@niltone.com');
      setPassword('manager123');
    } else if (roleKey === 'sales_executive') {
      setEmail('executive@niltone.com');
      setPassword('exec123');
    }
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    setTimeout(() => {
      let matchedUser = CRM_USERS.find((u) => u.email.toLowerCase() === email.trim().toLowerCase());
      
      // If user altered credentials or clicked specific role
      if (!matchedUser) {
        if (selectedRole === 'admin') matchedUser = CRM_USERS[0];
        else if (selectedRole === 'sales_manager') matchedUser = CRM_USERS[1];
        else matchedUser = CRM_USERS[2];
      }

      setLoading(false);
      onLoginSuccess(matchedUser);
    }, 450);
  };

  return (
    <div className="login-portal-wrapper">
      <div className="login-portal-container">
        {/* Left Branding & Highlights Column */}
        <div className="login-brand-panel">
          <div className="login-brand-top">
            <div className="brand-ident-row">
              <div className="niltone-logo-circle large">
                <svg viewBox="0 0 32 32" fill="none" className="niltone-logo-svg">
                  <defs>
                    <linearGradient id="loginLogoGrad" x1="0%" y1="0%" x2="100%" y2="100%">
                      <stop offset="0%" stopColor="#3b82f6" />
                      <stop offset="100%" stopColor="#1d4ed8" />
                    </linearGradient>
                  </defs>
                  <circle cx="16" cy="16" r="15" fill="url(#loginLogoGrad)" />
                  <path d="M10 22V10L22 22V10" stroke="#ffffff" strokeWidth="2.8" strokeLinecap="round" strokeLinejoin="round" />
                  <circle cx="22" cy="10" r="1.5" fill="#60a5fa" />
                </svg>
              </div>
              <div>
                <h1 className="login-brand-title">Niltone Enterprise</h1>
                <p className="login-brand-tagline">CRM &amp; Task Management Portal</p>
              </div>
            </div>
          </div>

          <div className="login-features-list">
            <div className="login-feature-item">
              <div className="feature-icon-badge blue">
                <Shield size={18} />
              </div>
              <div>
                <h4 className="feature-title">Enterprise CRM Lifecycle</h4>
                <p className="feature-desc">Lead → Assignment → Contact → Follow-up → Quotation → Order → Payment → Customer Service</p>
              </div>
            </div>

            <div className="login-feature-item">
              <div className="feature-icon-badge green">
                <Briefcase size={18} />
              </div>
              <div>
                <h4 className="feature-title">Independent Task Management</h4>
                <p className="feature-desc">Task Delegation, Due Dates, Recurring Frequencies, Proof Attachments &amp; Doer Score</p>
              </div>
            </div>

            <div className="login-feature-item">
              <div className="feature-icon-badge amber">
                <UserCheck size={18} />
              </div>
              <div>
                <h4 className="feature-title">3 Role-Based Workspaces</h4>
                <p className="feature-desc">Admin Control, Sales Manager Oversight &amp; Sales Executive Task Execution</p>
              </div>
            </div>
          </div>

          <div className="login-portal-footer-notice">
            <Sparkles size={16} className="text-amber-400" />
            <span>Two completely independent modules with role-based authority matrix.</span>
          </div>
        </div>

        {/* Right Authentication Card */}
        <div className="login-form-panel">
          <div className="login-header-group">
            <span className="auth-badge">Secure Access Portal</span>
            <h2 className="login-heading">Welcome Back</h2>
            <p className="login-subtext">Select your role or enter credentials to access your workspace</p>
          </div>

          {/* 3 Quick Role Switchers */}
          <div className="quick-role-selector">
            <label className="input-label mb-2">Quick Role Select:</label>
            <div className="role-cards-grid">
              <button
                type="button"
                className={`role-select-card ${selectedRole === 'admin' ? 'active' : ''}`}
                onClick={() => handleQuickSelectRole('admin')}
              >
                <div className="role-card-header">
                  <span className="role-icon-pill admin" style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}>
                    <Shield size={13} /> Admin
                  </span>
                  {selectedRole === 'admin' && <CheckCircle2 size={16} className="active-tick" />}
                </div>
                <div className="role-card-name">Rajesh Mehta</div>
                <div className="role-card-desc">Full Master &amp; Permission Access</div>
              </button>

              <button
                type="button"
                className={`role-select-card ${selectedRole === 'sales_manager' ? 'active' : ''}`}
                onClick={() => handleQuickSelectRole('sales_manager')}
              >
                <div className="role-card-header">
                  <span className="role-icon-pill manager" style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}>
                    <Briefcase size={13} /> Sales Manager
                  </span>
                  {selectedRole === 'sales_manager' && <CheckCircle2 size={16} className="active-tick" />}
                </div>
                <div className="role-card-name">Priya Sharma</div>
                <div className="role-card-desc">Team Leads &amp; Quotation Approvals</div>
              </button>

              <button
                type="button"
                className={`role-select-card ${selectedRole === 'sales_executive' ? 'active' : ''}`}
                onClick={() => handleQuickSelectRole('sales_executive')}
              >
                <div className="role-card-header">
                  <span className="role-icon-pill executive" style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}>
                    <UserCheck size={13} /> Sales Executive
                  </span>
                  {selectedRole === 'sales_executive' && <CheckCircle2 size={16} className="active-tick" />}
                </div>
                <div className="role-card-name">Amit Patel</div>
                <div className="role-card-desc">Assigned Leads &amp; Task Execution</div>
              </button>
            </div>
          </div>

          <form onSubmit={handleSubmit} className="login-form">
            {error && <div className="login-error-alert">{error}</div>}

            <div className="form-group">
              <label className="input-label" htmlFor="email-input">Work Email</label>
              <div className="input-with-icon">
                <Mail size={18} className="field-icon" />
                <input
                  id="email-input"
                  type="email"
                  className="landify-input"
                  placeholder="name@company.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                />
              </div>
            </div>

            <div className="form-group">
              <div className="flex-between">
                <label className="input-label" htmlFor="password-input">Password</label>
                <span className="forgot-pass-link">Demo password ready</span>
              </div>
              <div className="input-with-icon">
                <Lock size={18} className="field-icon" />
                <input
                  id="password-input"
                  type="password"
                  className="landify-input"
                  placeholder="••••••••"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                />
              </div>
            </div>

            <div className="form-row-checkbox">
              <label className="checkbox-label">
                <input
                  type="checkbox"
                  checked={rememberMe}
                  onChange={(e) => setRememberMe(e.target.checked)}
                />
                <span>Keep me logged in on this computer</span>
              </label>
            </div>

            <button type="submit" className="login-submit-btn" disabled={loading}>
              <span>{loading ? 'Authenticating...' : `Enter as ${selectedRole === 'admin' ? 'Admin' : selectedRole === 'sales_manager' ? 'Sales Manager' : 'Sales Executive'}`}</span>
              <ArrowRight size={18} />
            </button>
          </form>

          <div className="demo-credentials-helper">
            <span className="font-semibold text-slate-700">Quick Credentials Helper:</span>
            <div className="helper-pills">
              <code>admin@niltone.com</code>
              <code>manager@niltone.com</code>
              <code>executive@niltone.com</code>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
