import React, { useState } from 'react';
import { Sidebar } from '../../layout/Sidebar.jsx';
import { CrmHeader } from './CrmHeader.jsx';
import { useCrm } from '../../../context/CrmContext.jsx';
import { CheckCircle2, AlertCircle, Info, X } from 'lucide-react';

export const CrmLayout = ({ children }) => {
  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState(() => {
    return localStorage.getItem('niltone_sidebar_collapsed') === 'true';
  });
  const [isMobileDrawerOpen, setIsMobileDrawerOpen] = useState(false);
  const { toasts, removeToast } = useCrm();

  return (
    <div style={{ display: 'flex', minHeight: '100vh', backgroundColor: '#ffffff', position: 'relative' }}>
      {/* Mobile Backdrop Overlay */}
      {isMobileDrawerOpen && (
        <div
          className="landify-mobile-backdrop"
          onClick={() => setIsMobileDrawerOpen(false)}
          aria-hidden="true"
        />
      )}

      {/* Dedicated Module Navigation Sidebar */}
      <Sidebar
        isCollapsed={isSidebarCollapsed}
        setIsCollapsed={setIsSidebarCollapsed}
        isMobileOpen={isMobileDrawerOpen}
        setIsMobileOpen={setIsMobileDrawerOpen}
      />

      {/* Main Area */}
      <div className={`landify-main-container ${isSidebarCollapsed ? 'sidebar-collapsed' : ''}`}>
        <CrmHeader onToggleMobileMenu={() => setIsMobileDrawerOpen(prev => !prev)} />

        <style>{`
          .crm-layout-main-content {
            flex: 1;
            width: 100%;
            max-width: 100%;
            margin: 0;
            padding: 24px 28px;
            box-sizing: border-box;
          }
          @media (max-width: 768px) {
            .crm-layout-main-content {
              padding: 12px 12px 32px !important;
            }
          }
        `}</style>

        <main
          className="landify-main-content crm-layout-main-content"
        >
          {children}
        </main>
      </div>

      {/* Floating Notifications (CRM Toasts) */}
      <aside
        aria-label="CRM Notifications"
        style={{
          position: 'fixed',
          top: 24,
          right: 28,
          zIndex: 999999,
          display: 'flex',
          flexDirection: 'column',
          gap: 10,
          pointerEvents: 'none',
          maxWidth: 380,
          width: 'calc(100vw - 56px)'
        }}
      >
        {toasts.map((toast) => {
          const isSuccess = toast.type === 'success';
          const isError = toast.type === 'error';
          const isWarning = toast.type === 'warning';

          return (
            <div
              key={toast.id}
              style={{
                pointerEvents: 'auto',
                padding: '12px 16px',
                borderRadius: 10,
                backgroundColor: '#ffffff',
                border: `1px solid ${isSuccess ? '#a7f3d0' : isError ? '#fecaca' : isWarning ? '#fed7aa' : '#e2e8f0'}`,
                boxShadow: '0 4px 14px rgba(0,0,0,0.08)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: 12,
                animation: 'slideInRight 0.2s cubic-bezier(0.16, 1, 0.3, 1)'
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                {isSuccess ? (
                  <CheckCircle2 size={18} color="#059669" />
                ) : isError ? (
                  <AlertCircle size={18} color="#dc2626" />
                ) : (
                  <Info size={18} color="#b45309" />
                )}
                <span style={{ fontSize: 12.5, fontWeight: 600, color: '#0f172a' }}>
                  {toast.message}
                </span>
              </div>
              <button
                type="button"
                onClick={() => removeToast(toast.id)}
                style={{
                  background: 'none',
                  border: 'none',
                  color: '#94a3b8',
                  cursor: 'pointer',
                  padding: 2
                }}
              >
                <X size={14} />
              </button>
            </div>
          );
        })}
      </aside>
    </div>
  );
};

export default CrmLayout;
