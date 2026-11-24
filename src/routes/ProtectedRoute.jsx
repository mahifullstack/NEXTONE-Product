import React from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { useTaskContext } from '../context/TaskContext.jsx';

/**
 * ProtectedRoute
 * requiredRole:
 *   'admin'     → only admin
 *   'manager'   → admin + manager (sales_manager)
 *   'any'       → any authenticated user (default)
 */
export const ProtectedRoute = ({ children, requiredRole, requiredPermission }) => {
  const { currentUser, isAuthChecking, checkPermission, activeCompanyContext } = useTaskContext();
  const location = useLocation();

  if (isAuthChecking) {
    return (
      <div style={{
        minHeight: '100vh',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        background: '#f8fafc',
        fontFamily: "'Inter', -apple-system, sans-serif"
      }}>
        <div style={{ textAlign: 'center' }}>
          <div style={{
            width: 38,
            height: 38,
            border: '3.5px solid #e2e8f0',
            borderTopColor: '#2E6FA0',
            borderRadius: '50%',
            animation: 'spin 0.8s linear infinite',
            margin: '0 auto 12px'
          }} />
          <style>{`@keyframes spin { 0% { transform: rotate(0deg); } 100% { transform: rotate(360deg); } }`}</style>
          <span style={{ fontSize: 13, fontWeight: 600, color: '#64748b' }}>
            Verifying secure session...
          </span>
        </div>
      </div>
    );
  }

  if (!currentUser) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  const roleName = (currentUser.roleName || currentUser.role || currentUser.backendRole || 'user').toLowerCase();
  const isSuperAdmin = roleName === 'super_admin' || roleName === 'super admin' || roleName === 'superadmin' || currentUser.backendRole === 'super_admin';
  const isCompanyOwner = Boolean(
    currentUser.isCompanyOwner === true ||
    currentUser.isCompanyAccount === true ||
    roleName === 'owner' ||
    currentUser.backendRole === 'owner' ||
    currentUser.companyRole === 'owner'
  );
  const isAdmin = isSuperAdmin || isCompanyOwner || roleName === 'admin' || currentUser.backendRole === 'admin';
  const isManager = roleName.includes('manager') || roleName === 'sales_manager' || isAdmin;

  // Super Admin governance: When no company workspace is active, Super Admin must stay in Company Directory
  if (isSuperAdmin && !activeCompanyContext) {
    if (!location.pathname.startsWith('/tasks/companies')) {
      return <Navigate to="/tasks/companies" replace />;
    }
  }

  if (!isAdmin) {
    if (requiredRole === 'admin') {
      return <Navigate to="/tasks/dashboard" replace />;
    }
    if (requiredRole === 'manager' && !isManager) {
      return <Navigate to="/tasks/dashboard" replace />;
    }
    if (requiredPermission && checkPermission && !checkPermission(requiredPermission)) {
      if (requiredPermission === 'manage_users' && currentUser?.isHod) {
        return children;
      }
      return <Navigate to="/tasks/dashboard" replace />;
    }
  }

  return children;
};
