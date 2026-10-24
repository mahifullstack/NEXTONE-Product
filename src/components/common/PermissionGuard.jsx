import React from 'react';
import { useTaskContext } from '../../context/TaskContext.jsx';
import { checkUserPermission, hasModuleAccess } from '../../utils/permissions.js';
import { ShieldAlert, ArrowLeft } from 'lucide-react';
import { useNavigate } from 'react-router-dom';


export const PermissionGuard = ({
  permission,
  module,
  requireAll = false,
  fallback = null,
  showForbiddenPage = false,
  children
}) => {
  const navigate = useNavigate();
  const { currentUser, rolePermissions, userPermissions, designationPermissions } = useTaskContext();

  if (!currentUser) return fallback;

  let isAllowed = true;

  if (module) {
    isAllowed = hasModuleAccess(currentUser, module, rolePermissions, userPermissions, designationPermissions);
  }

  if (isAllowed && permission) {
    if (Array.isArray(permission)) {
      if (requireAll) {
        isAllowed = permission.every(p =>
          checkUserPermission(currentUser, p, rolePermissions, userPermissions, designationPermissions)
        );
      } else {
        isAllowed = permission.some(p =>
          checkUserPermission(currentUser, p, rolePermissions, userPermissions, designationPermissions)
        );
      }
    } else {
      isAllowed = checkUserPermission(currentUser, permission, rolePermissions, userPermissions, designationPermissions);
    }
  }

  if (!isAllowed) {
    if (showForbiddenPage) {
      return (
        <div style={{
          minHeight: '65vh',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          padding: 24,
          fontFamily: 'Inter, system-ui, sans-serif'
        }}>
          <div style={{
            maxWidth: 480,
            width: '100%',
            backgroundColor: '#ffffff',
            borderRadius: 16,
            padding: 32,
            border: '1px solid #fee2e2',
            boxShadow: '0 10px 25px -5px rgba(239, 68, 68, 0.1)',
            textAlign: 'center'
          }}>
            <div style={{
              width: 56,
              height: 56,
              borderRadius: 16,
              backgroundColor: '#fee2e2',
              color: '#dc2626',
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'center',
              marginBottom: 16
            }}>
              <ShieldAlert size={28} />
            </div>

            <h2 style={{ fontSize: 20, fontWeight: 800, color: '#0f172a', margin: '0 0 8px 0' }}>
              403 - Access Denied
            </h2>

            <p style={{ fontSize: 13.5, color: '#64748b', lineHeight: 1.5, margin: '0 0 24px 0' }}>
              You do not have permission to access this module or page. Please contact your system Administrator if you require access.
            </p>

            <button
              type="button"
              onClick={() => navigate(-1)}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: 8,
                padding: '9px 18px',
                backgroundColor: '#2E6FA0',
                color: '#ffffff',
                border: 'none',
                borderRadius: 8,
                fontSize: 13,
                fontWeight: 700,
                cursor: 'pointer',
                transition: 'all 0.15s ease'
              }}
            >
              <ArrowLeft size={16} />
              <span>Go Back</span>
            </button>
          </div>
        </div>
      );
    }

    return fallback;
  }

  return children;
};

export default PermissionGuard;
