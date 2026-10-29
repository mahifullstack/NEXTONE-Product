import React, { useState } from 'react';
import { Sidebar } from './Sidebar.jsx';
import { Header } from './Header.jsx';
import { Toast } from '../common/Toast.jsx';
import { CompanySearchModal } from '../common/CompanySearchModal.jsx';
import { useTaskContext } from '../../context/TaskContext.jsx';

export const TaskLayout = ({ children }) => {
  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState(() => {
    return localStorage.getItem('niltone_sidebar_collapsed') === 'true';
  });
  const [isMobileDrawerOpen, setIsMobileDrawerOpen] = useState(false);
  const { toasts = [], removeToast, isCompanySearchModalOpen, closeCompanySearchModal } = useTaskContext();

  return (
    <div className="landify-app-layout" style={{ position: 'relative' }}>
      {/* Center Screen Company Search Modal (Super Admin) */}
      <CompanySearchModal
        isOpen={Boolean(isCompanySearchModalOpen)}
        onClose={closeCompanySearchModal}
      />

      {/* Mobile Drawer Dimmed Backdrop */}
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

      {/* Main App Container */}
      <div className={`landify-main-container ${isSidebarCollapsed ? 'sidebar-collapsed' : ''}`}>
        <Header onToggleMobileMenu={() => setIsMobileDrawerOpen(prev => !prev)} />

        <main className="landify-main-content">
          {children}
        </main>
      </div>

      {/* Floating Alerts / Toasts Container (STRICTLY FIXED OVERLAY - ZERO DOM LAYOUT IMPACT) */}
      <aside
        aria-label="Notifications"
        style={{
          position: 'fixed',
          top: 24,
          right: 28,
          zIndex: 999999,
          display: 'flex',
          flexDirection: 'column',
          gap: 10,
          pointerEvents: 'none',
          maxWidth: 400,
          width: 'calc(100vw - 56px)'
        }}
      >
        {toasts.map(toast => (
          <div
            key={toast.id}
            style={{
              pointerEvents: 'auto',
              animation: 'slideInRight 0.22s cubic-bezier(0.16, 1, 0.3, 1)'
            }}
          >
            <Toast
              message={toast.message}
              type={toast.type}
              onClose={() => removeToast(toast.id)}
            />
          </div>
        ))}
      </aside>
    </div>
  );
};
