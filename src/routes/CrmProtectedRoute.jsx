import React from 'react';
import { Navigate } from 'react-router-dom';
import { useCrm } from '../context/CrmContext.jsx';
import { checkUserPermission } from '../utils/permissions.js';

export const CrmProtectedRoute = ({ children, requiredRole = null, requiredPermission = null }) => {
  const { currentUser, hasPermission, addToast, rolePermissions, userPermissions, designationPermissions } = useCrm();

  if (!currentUser) {
    return <Navigate to="/login" replace />;
  }

  const roleName = (currentUser.roleName || currentUser.role || currentUser.backendRole || '').toLowerCase();
  const isAdmin = roleName === 'admin' || roleName === 'super admin' || roleName === 'superadmin' || roleName === 'super_admin' || currentUser.backendRole === 'admin';

  if (!isAdmin) {
    if (requiredRole && currentUser.role !== requiredRole && !isAdmin) {
      addToast(`Access Denied: ${requiredRole} privileges required.`, 'error');
      return <Navigate to="/crm/dashboard" replace />;
    }

    if (requiredPermission) {
      let isAllowed = false;
      if (typeof requiredPermission === 'string') {
        isAllowed = checkUserPermission(currentUser, requiredPermission, rolePermissions, userPermissions, designationPermissions);
      } else if (requiredPermission.module && requiredPermission.action) {
        isAllowed = hasPermission(requiredPermission.module, requiredPermission.action);
      }
      if (!isAllowed) {
        addToast('Access Denied: You do not possess permission for this CRM resource.', 'error');
        return <Navigate to="/crm/dashboard" replace />;
      }
    }
  }

  return children;
};

export default CrmProtectedRoute;
