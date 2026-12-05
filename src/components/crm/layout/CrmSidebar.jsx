import React from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import {
  LayoutDashboard,
  Users,
  Clock,
  FileText,
  Package,
  ShoppingCart,
  CreditCard,
  Headphones,
  History,
  BarChart3,
  Settings,
  ChevronLeft,
  ChevronRight,
  Shield,
  Briefcase,
  Award,
  ArrowLeftRight,
  LogOut,
  X,
  MessageSquare,
  Building2
} from 'lucide-react';
import { useCrm } from '../../../context/CrmContext.jsx';
import { useTaskContext } from '../../../context/TaskContext.jsx';
import logoImg from '../../../assets/images.png';

export const CrmSidebar = ({ isCollapsed, setIsCollapsed, isMobileOpen, setIsMobileOpen }) => {
  const navigate = useNavigate();
  const { currentUser: crmUser, hasPermission } = useCrm();
  const taskCtx = useTaskContext();
  const currentUser = taskCtx?.currentUser || crmUser;

  const handleLogout = async () => {
    try {
      if (taskCtx?.logout) {
        await taskCtx.logout();
      }
    } catch (err) {
      console.warn('Logout error:', err);
    }
    try {
      localStorage.removeItem('niltone_token');
      localStorage.removeItem('niltone_user');
      localStorage.removeItem('crm_current_user');
      sessionStorage.clear();
    } catch { }
    navigate('/login');
  };

  // Define CRM navigation items — exactly matching RBAC matrix sub-modules
  const navItems = [
    {
      to: '/crm/dashboard',
      label: 'Dashboard',
      icon: LayoutDashboard,
      allowed: hasPermission('dashboard', 'view')
    },
    {
      to: '/crm/leads',
      label: 'Leads',
      icon: Users,
      allowed: hasPermission('leads', 'view')
    },
    {
      to: '/crm/customers',
      label: 'Customers',
      icon: Building2,
      allowed: hasPermission('customers', 'view')
    },
    {
      to: '/crm/followups',
      label: 'Follow-ups',
      icon: Clock,
      allowed: hasPermission('followups', 'view')
    },
    {
      to: '/crm/communication',
      label: 'Communication',
      icon: MessageSquare,
      allowed: hasPermission('communication', 'view')
    },
    {
      to: '/crm/quotations',
      label: 'Quotations',
      icon: FileText,
      allowed: hasPermission('quotations', 'view')
    },
    {
      to: '/crm/samples',
      label: 'Samples',
      icon: Package,
      allowed: hasPermission('samples', 'view')
    },
    {
      to: '/crm/orders',
      label: 'Orders',
      icon: ShoppingCart,
      allowed: hasPermission('orders', 'view')
    },
    {
      to: '/crm/customer-service',
      label: 'Customer Service & Tickets',
      icon: Headphones,
      allowed: hasPermission('service', 'view') || hasPermission('customerService', 'view')
    },
    {
      to: '/crm/reports',
      label: 'Reports',
      icon: BarChart3,
      allowed: hasPermission('reports', 'view')
    },
    {
      to: '/crm/settings',
      label: 'Settings',
      icon: Settings,
      allowed: hasPermission('settings', 'view') || currentUser?.role === 'admin'
    }
  ];

  const visibleNavItems = navItems.filter(item => item.allowed);

  const getRoleBadge = (role) => {
    switch (role) {
      case 'admin':
        return { label: 'Admin', icon: Shield, bg: '#fee2e2', color: '#dc2626' };
      case 'sales_manager':
        return { label: 'Sales Manager', icon: Briefcase, bg: '#ede9fe', color: '#7c3aed' };
      default:
        return { label: 'Sales Exec', icon: Award, bg: '#ecfdf5', color: '#059669' };
    }
  };

  const badge = getRoleBadge(currentUser?.role);
  const RoleIcon = badge.icon;

  return (
    <aside
      className={`landify-sidebar ${isCollapsed ? 'is-collapsed collapsed' : ''} ${isMobileOpen ? 'mobile-open' : ''}`}
      style={{
        width: isCollapsed ? 76 : 240,
        minWidth: isCollapsed ? 76 : 240,
        backgroundColor: '#ffffff',
        borderRight: '1px solid #e2e8f0',
        display: 'flex',
        flexDirection: 'column',
        height: '100vh',
        position: 'sticky',
        top: 0,
        zIndex: 100,
        transition: 'width 0.2s cubic-bezier(0.16, 1, 0.3, 1), transform 0.28s cubic-bezier(0.16, 1, 0.3, 1)',
        overflow: 'hidden'
      }}
    >
      {/* Brand & Collapse Header — Niltone Logo Only */}
      <div
        style={{
          height: 64,
          padding: isCollapsed ? '12px 8px' : '14px 18px',
          display: 'flex',
          alignItems: 'center',
          justifyContent: isCollapsed ? 'center' : 'space-between',
          borderBottom: '1px solid #f1f5f9',
          gap: 10
        }}
      >
        {!isCollapsed ? (
          <>
            <div
              onClick={() => {
                navigate('/crm/dashboard');
                setIsMobileOpen?.(false);
              }}
              style={{
                display: 'flex',
                alignItems: 'center',
                cursor: 'pointer',
                transition: 'opacity 0.15s ease'
              }}
              title="Niltone Dashboard"
              onMouseEnter={(e) => e.currentTarget.style.opacity = '0.85'}
              onMouseLeave={(e) => e.currentTarget.style.opacity = '1'}
            >
              <img
                src={logoImg}
                alt="Niltone"
                style={{
                  height: 44,
                  maxWidth: 160,
                  objectFit: 'contain',
                  display: 'block'
                }}
              />
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
              <button
                type="button"
                onClick={() => setIsCollapsed(true)}
                style={{
                  background: '#f8fafc',
                  border: '1px solid #e2e8f0',
                  borderRadius: 6,
                  width: 26,
                  height: 26,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  cursor: 'pointer',
                  color: '#64748b',
                  flexShrink: 0,
                  transition: 'all 0.15s ease'
                }}
                onMouseEnter={(e) => {
                  e.currentTarget.style.background = '#eef5fa';
                  e.currentTarget.style.borderColor = '#2E6FA0';
                  e.currentTarget.style.color = '#2E6FA0';
                }}
                onMouseLeave={(e) => {
                  e.currentTarget.style.background = '#f8fafc';
                  e.currentTarget.style.borderColor = '#e2e8f0';
                  e.currentTarget.style.color = '#64748b';
                }}
                title="Collapse Sidebar"
              >
                <ChevronLeft size={16} />
              </button>

              {/* Dedicated Mobile Drawer Close Button */}
              <button
                type="button"
                className="mobile-drawer-close-btn"
                onClick={() => setIsMobileOpen?.(false)}
                title="Close Menu"
                aria-label="Close navigation menu"
              >
                <X size={18} />
              </button>
            </div>
          </>
        ) : (
          <div
            style={{
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              gap: 6,
              width: '100%'
            }}
          >
            <div
              onClick={() => setIsCollapsed(false)}
              style={{
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                padding: '2px 0'
              }}
              title="Expand Niltone Sidebar"
            >
              <img
                src={logoImg}
                alt="Niltone"
                style={{
                  width: 'auto',
                  maxWidth: 58,
                  height: 32,
                  objectFit: 'contain',
                  display: 'block'
                }}
              />
            </div>
            <button
              type="button"
              onClick={() => setIsCollapsed(false)}
              style={{
                background: '#f8fafc',
                border: '1px solid #e2e8f0',
                borderRadius: 6,
                width: 22,
                height: 22,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                cursor: 'pointer',
                color: '#64748b',
                padding: 0
              }}
              title="Expand Sidebar"
            >
              <ChevronRight size={13} />
            </button>
          </div>
        )}
      </div>

      {/* Role Pill Banner */}
      {!isCollapsed && (
        <div style={{ padding: '10px 14px', borderBottom: '1px solid #f8fafc' }}>
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 7,
              padding: '6px 10px',
              borderRadius: 8,
              background: badge.bg,
              color: badge.color,
              fontSize: 11.5,
              fontWeight: 700
            }}
          >
            <RoleIcon size={14} strokeWidth={2.5} />
            <span>{badge.label} Access</span>
          </div>
        </div>
      )}

      {/* Navigation Links */}
      <nav
        style={{
          flex: 1,
          padding: '12px 8px',
          display: 'flex',
          flexDirection: 'column',
          gap: 2,
          overflowY: 'auto'
        }}
      >
        {visibleNavItems.map(item => {
          const Icon = item.icon;
          return (
            <NavLink
              key={item.to}
              to={item.to}
              onClick={() => setIsMobileOpen?.(false)}
              style={({ isActive }) => ({
                display: 'flex',
                alignItems: 'center',
                gap: 12,
                padding: isCollapsed ? '10px 0' : '9px 12px',
                justifyContent: isCollapsed ? 'center' : 'flex-start',
                borderRadius: 8,
                textDecoration: 'none',
                fontSize: 13,
                fontWeight: isActive ? 700 : 500,
                color: isActive ? '#2E6FA0' : '#475569',
                backgroundColor: isActive ? '#eef5fa' : 'transparent',
                transition: 'all 0.12s'
              })}
              title={isCollapsed ? item.label : undefined}
            >
              <Icon size={18} strokeWidth={2} />
              {!isCollapsed && <span>{item.label}</span>}
            </NavLink>
          );
        })}
      </nav>

      {/* Module Switcher to Tasks */}
      <div style={{ padding: isCollapsed ? '8px 4px' : '8px 12px', borderTop: '1px solid #f1f5f9' }}>
        <NavLink
          to="/tasks/dashboard"
          onClick={() => setIsMobileOpen?.(false)}
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: 10,
            padding: isCollapsed ? '8px 0' : '8px 12px',
            justifyContent: isCollapsed ? 'center' : 'flex-start',
            borderRadius: 8,
            textDecoration: 'none',
            fontSize: 12,
            fontWeight: 700,
            color: '#475569',
            background: '#f8fafc',
            border: '1px solid #e2e8f0',
            transition: 'all 0.15s ease'
          }}
          title={isCollapsed ? 'Switch to Task Management' : undefined}
        >
          <ArrowLeftRight size={15} color="#2E6FA0" />
          {!isCollapsed && <span>Task Management</span>}
        </NavLink>
      </div>

      {/* Bottom User Summary + Proper Logout Option */}
      {!isCollapsed ? (
        <div
          style={{
            padding: '10px 12px',
            borderTop: '1px solid #f1f5f9',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: 10,
            background: '#fafcfd'
          }}
        >
          {/* User Info Container */}
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, minWidth: 0, flex: 1 }}>
            <div
              style={{
                width: 34,
                height: 34,
                borderRadius: '50%',
                background: '#2E6FA0',
                color: '#ffffff',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                fontSize: 13,
                fontWeight: 800,
                flexShrink: 0,
                boxShadow: '0 2px 5px rgba(46,111,160,0.22)'
              }}
            >
              {currentUser?.name ? currentUser.name[0].toUpperCase() : 'U'}
            </div>
            <div style={{ overflow: 'hidden', minWidth: 0 }}>
              <div
                style={{
                  fontSize: 12.5,
                  fontWeight: 700,
                  color: '#0f172a',
                  whiteSpace: 'nowrap',
                  overflow: 'hidden',
                  textOverflow: 'ellipsis',
                  lineHeight: 1.25
                }}
                title={currentUser?.name}
              >
                {currentUser?.name || 'User'}
              </div>
              <div
                style={{
                  fontSize: 10.5,
                  color: '#64748b',
                  whiteSpace: 'nowrap',
                  overflow: 'hidden',
                  textOverflow: 'ellipsis',
                  lineHeight: 1.2
                }}
                title={currentUser?.email}
              >
                {currentUser?.email || 'admin@niltone.com'}
              </div>
            </div>
          </div>

          {/* Proper Logout Button */}
          <button
            type="button"
            onClick={handleLogout}
            title="Logout / Sign Out"
            style={{
              width: 32,
              height: 32,
              borderRadius: 8,
              border: '1px solid #fecaca',
              background: '#fee2e2',
              color: '#dc2626',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              cursor: 'pointer',
              flexShrink: 0,
              transition: 'all 0.15s ease'
            }}
            onMouseEnter={(e) => {
              e.currentTarget.style.background = '#dc2626';
              e.currentTarget.style.color = '#ffffff';
              e.currentTarget.style.borderColor = '#dc2626';
              e.currentTarget.style.boxShadow = '0 2px 8px rgba(220, 38, 38, 0.28)';
            }}
            onMouseLeave={(e) => {
              e.currentTarget.style.background = '#fee2e2';
              e.currentTarget.style.color = '#dc2626';
              e.currentTarget.style.borderColor = '#fecaca';
              e.currentTarget.style.boxShadow = 'none';
            }}
          >
            <LogOut size={15} strokeWidth={2.2} />
          </button>
        </div>
      ) : (
        /* Collapsed Sidebar User + Logout */
        <div
          style={{
            padding: '10px 6px',
            borderTop: '1px solid #f1f5f9',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            gap: 8,
            background: '#fafcfd'
          }}
        >
          <div
            style={{
              width: 32,
              height: 32,
              borderRadius: '50%',
              background: '#2E6FA0',
              color: '#ffffff',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              fontSize: 12.5,
              fontWeight: 800,
              flexShrink: 0
            }}
            title={`${currentUser?.name || 'User'} (${currentUser?.email || ''})`}
          >
            {currentUser?.name ? currentUser.name[0].toUpperCase() : 'U'}
          </div>

          <button
            type="button"
            onClick={handleLogout}
            title="Logout"
            style={{
              width: 30,
              height: 30,
              borderRadius: 8,
              border: '1px solid #fecaca',
              background: '#fee2e2',
              color: '#dc2626',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              cursor: 'pointer',
              flexShrink: 0,
              transition: 'all 0.15s ease'
            }}
            onMouseEnter={(e) => {
              e.currentTarget.style.background = '#dc2626';
              e.currentTarget.style.color = '#ffffff';
              e.currentTarget.style.borderColor = '#dc2626';
            }}
            onMouseLeave={(e) => {
              e.currentTarget.style.background = '#fee2e2';
              e.currentTarget.style.color = '#dc2626';
              e.currentTarget.style.borderColor = '#fecaca';
            }}
          >
            <LogOut size={14} strokeWidth={2.2} />
          </button>
        </div>
      )}
    </aside>
  );
};

export default CrmSidebar;
