import React, { useState, useMemo, useEffect, useRef } from 'react';
import { NavLink, useNavigate, useLocation } from 'react-router-dom';
import {
  LayoutDashboard, Users, CalendarClock, FileCheck, ShoppingBag,
  CreditCard, Headphones, BarChart3, UserCheck, CalendarOff,
  ChevronRight, ChevronLeft, ChevronDown, Layers, Award, PlusCircle,
  LogOut, FolderLock, Settings, TrendingDown, ClipboardList, ShieldCheck,
  Briefcase, X, Shield, Package, Truck, Flame, Box, QrCode, Factory, CheckSquare, Building, History,
  MessageSquare, MapPin, Thermometer, FlaskConical, Search, RotateCcw, Building2, Check, ArrowRight
} from 'lucide-react';
import { useTaskContext } from '../../context/TaskContext.jsx';
import { hasModuleAccess, checkUserPermission } from '../../utils/permissions.js';
import { companyApi } from '../../utils/api.js';
import logoImg from '../../assets/images.png';

const BRAND = '#2E6FA0';

const MODULE_CONFIG = [
  { id: 'task', label: 'Task Management', shortLabel: 'Task Mgmt', icon: CheckSquare, color: '#2E6FA0', bg: '#eef5fa', defaultRoute: '/tasks/dashboard' },
  { id: 'crm', label: 'CRM Operations', shortLabel: 'CRM', icon: Briefcase, color: '#2E6FA0', bg: '#eef5fa', defaultRoute: '/crm/dashboard' }
];

export const Sidebar = ({ isCollapsed, setIsCollapsed, isMobileOpen = false, setIsMobileOpen }) => {
  const navigate = useNavigate();
  const location = useLocation();
  const {
    currentUser,
    tasks = [],
    logout,
    checkPermission,
    pendingRegistrations = [],
    rolePermissions,
    userPermissions,
    designationPermissions,
    activeCompanyContext,
    selectCompanyContext,
    clearCompanyContext,
    openCompanySearchModal
  } = useTaskContext();

  // User & Role
  const roleName = (currentUser?.roleName || currentUser?.role || currentUser?.backendRole || 'user').toLowerCase();
  const isSuperAdmin = roleName === 'super_admin' || roleName === 'super admin' || roleName === 'superadmin' || currentUser?.backendRole === 'super_admin';
  const isCompanyOwner = Boolean(
    currentUser?.isCompanyOwner === true ||
    currentUser?.isCompanyAccount === true ||
    roleName === 'owner' ||
    currentUser?.backendRole === 'owner' ||
    currentUser?.companyRole === 'owner'
  );
  const isAdmin = isSuperAdmin || isCompanyOwner || roleName === 'admin' || roleName === 'company_admin' || currentUser?.backendRole === 'admin';
  const canCompanyCreateDept = isSuperAdmin || Boolean(
    currentUser?.allowCompanyDepartmentCreation ||
    currentUser?.company?.allowCompanyDepartmentCreation
  );

  const activeModuleId = location.pathname.startsWith('/crm') ? 'crm' : 'task';
  const [openModuleId, setOpenModuleId] = useState(activeModuleId);

  useEffect(() => {
    setOpenModuleId(location.pathname.startsWith('/crm') ? 'crm' : 'task');
  }, [location.pathname]);

  // Task Counts
  const currentUid = currentUser?.id || currentUser?._id;
  const pendingCount = useMemo(
    () => tasks.filter(t => t.status === 'Pending' || t.status === 'pending').length,
    [tasks]
  );
  const myPendingCount = useMemo(
    () => tasks.filter(t => {
      const doerId = t.doerId || t.assignedTo?._id || t.assignedTo;
      return doerId === currentUid && (t.status === 'Pending' || t.status === 'pending');
    }).length,
    [tasks, currentUid]
  );
  const pendingApprovalsCount = (pendingRegistrations || []).length;

  // Strict permission check helper for non-admin users
  const can = (permKey) => {
    if (isAdmin) return true;
    return checkPermission ? checkPermission(permKey) : checkUserPermission(currentUser, permKey, rolePermissions, userPermissions, designationPermissions);
  };

  // 1. Task Items - All task management modules
  const taskMenuItems = useMemo(() => {
    const userPerms = Array.isArray(currentUser?.permissions)
      ? currentUser.permissions
      : (Array.isArray(currentUser?.permissionsList) ? currentUser.permissionsList : []);
    const hasCustomPerms = userPerms.length > 0;
    const isUnrestrictedAdmin = isSuperAdmin || isCompanyOwner;

    const canViewAllTasks = isUnrestrictedAdmin || (hasCustomPerms ? userPerms.includes('view_task') : (isAdmin || can('view_task') || can('task.tasks.view')));
    const canViewMyTasks = isUnrestrictedAdmin || (hasCustomPerms ? userPerms.includes('view_task') : true);
    const canViewHolidays = isUnrestrictedAdmin || (hasCustomPerms ? (userPerms.includes('manage_holidays') || userPerms.includes('manage_weekly_off')) : (isAdmin || can('manage_holidays') || can('task.holidays.view')));
    const canViewScore = isUnrestrictedAdmin || (hasCustomPerms ? userPerms.includes('view_doer_score') : (isAdmin || can('view_doer_score') || can('task.doerscore.view')));
    const canViewReports = isUnrestrictedAdmin || (hasCustomPerms ? userPerms.includes('view_task_reports') : (isAdmin || can('view_task_reports') || can('task.reports.view')));
    const canViewDashboard = isUnrestrictedAdmin || (hasCustomPerms ? (userPerms.includes('view_task') || userPerms.includes('view_doer_score') || userPerms.includes('view_task_reports')) : true);

    const items = [];

    if (canViewDashboard) {
      items.push({ id: 'task-dash', to: '/tasks/dashboard', label: 'Dashboard', icon: LayoutDashboard, exact: true });
    }

    if (canViewAllTasks) {
      items.push({ id: 'task-all', to: '/tasks/all', label: 'Tasks', icon: Layers, badge: pendingCount });
    }

    if (canViewMyTasks) {
      items.push({ id: 'task-mine', to: '/tasks/my-tasks', label: 'My Tasks', icon: UserCheck, badge: myPendingCount });
    }

    if (canViewHolidays) {
      items.push({ id: 'task-hol', to: '/tasks/holidays', label: 'Holiday / Weekly Off', icon: CalendarOff });
    }

    if (canViewScore) {
      items.push({ id: 'task-score', to: '/tasks/doer-score', label: 'Doer Score', icon: TrendingDown });
    }

    if (canViewReports) {
      items.push({ id: 'task-reports', to: '/tasks/reports', label: 'Task Reports', icon: BarChart3 });
    }

    return items;
  }, [pendingCount, myPendingCount, currentUser, isAdmin, isCompanyOwner]);

  // 2. CRM Items - Exact Niltone CRM modules (Filtered per user access)
  const crmMenuItems = useMemo(() => {
    const items = [];
    if (can('crm.dashboard.view') || isAdmin) {
      items.push({ id: 'crm-dash', to: '/crm/dashboard', label: 'Dashboard', icon: LayoutDashboard, exact: true });
    }
    if (can('crm.leads.view') || isAdmin) {
      items.push({ id: 'crm-leads', to: '/crm/leads', label: 'Leads Pipeline', icon: Users });
    }
    if (can('crm.customers.view') || can('crm.leads.view') || isAdmin) {
      items.push({ id: 'crm-customers', to: '/crm/customers', label: 'Customers', icon: Building });
    }
    if (can('crm.followups.view') || isAdmin) {
      items.push({ id: 'crm-followups', to: '/crm/followups', label: 'Follow-ups', icon: CalendarClock });
    }
    if (can('crm.communication.view') || isAdmin) {
      items.push({ id: 'crm-comm', to: '/crm/communication', label: 'Communication', icon: MessageSquare });
    }
    if (can('crm.quotations.view') || isAdmin) {
      items.push({ id: 'crm-quotations', to: '/crm/quotations', label: 'Quotations', icon: FileCheck });
    }
    if (can('crm.samples.view') || isAdmin) {
      items.push({ id: 'crm-samples', to: '/crm/samples', label: 'Sample Requests', icon: Package });
    }
    if (can('crm.orders.view') || isAdmin) {
      items.push({ id: 'crm-orders', to: '/crm/orders', label: 'Customer Orders', icon: ShoppingBag });
    }
    if (can('crm.service.view') || isAdmin) {
      items.push({ id: 'crm-service', to: '/crm/customer-service', label: 'Customer Service & Tickets', icon: Headphones });
    }
    if (can('crm.reports.view') || isAdmin) {
      items.push({ id: 'crm-reports', to: '/crm/reports', label: 'Reports', icon: BarChart3 });
    }
    return items;
  }, [isAdmin, currentUser, rolePermissions, userPermissions, designationPermissions]);

  // Available modules: Task Management & CRM
  // Super Admin only sees modules when an activeCompanyContext is chosen!
  const showTaskManagement = !isSuperAdmin || Boolean(activeCompanyContext);
  const availableModules = useMemo(() => {
    if (!showTaskManagement) return [];
    const mods = [];
    if (taskMenuItems.length > 0) mods.push(MODULE_CONFIG[0]);
    if (crmMenuItems.length > 0) mods.push(MODULE_CONFIG[1]);
    return mods;
  }, [showTaskManagement, taskMenuItems, crmMenuItems]);

  const isItemActive = (item) => {
    if (!item || !item.to) return false;
    const currentPath = location.pathname;
    const currentSearch = location.search;

    if (item.id === 'company-departments' && (currentPath === '/tasks/departments' || (currentPath === '/tasks/settings' && currentSearch.includes('tab=departments')))) {
      return true;
    }

    if (item.to.includes('?')) {
      const [itemPath, itemQuery] = item.to.split('?');
      if (currentPath !== itemPath) return false;
      const itemParams = new URLSearchParams(itemQuery);
      const currentParams = new URLSearchParams(currentSearch);
      for (const [key, val] of itemParams.entries()) {
        if (currentParams.get(key) !== val) return false;
      }
      return true;
    }

    if (currentSearch && currentSearch.includes('tab=')) {
      return false;
    }

    if (item.exact) {
      return currentPath === item.to;
    }

    return currentPath === item.to || currentPath.startsWith(item.to + '/');
  };

  const handleAccordionHeaderClick = (mod) => {
    if (openModuleId === mod.id) {
      navigate(mod.defaultRoute);
    } else {
      setOpenModuleId(mod.id);
      navigate(mod.defaultRoute);
    }
    setIsMobileOpen?.(false);
  };

  const renderNavItem = (item, modColor) => {
    if (item.isSectionHeader) {
      if (isCollapsed) return null;
      return (
        <li key={`hdr-${item.label}`} style={{ listStyle: 'none', margin: '10px 0 2px 4px' }}>
          <span style={{ fontSize: 9.5, fontWeight: 800, color: modColor || '#059669', letterSpacing: '0.06em', textTransform: 'uppercase' }}>
            {item.label}
          </span>
        </li>
      );
    }

    const Icon = item.icon;
    const showNumBadge = typeof item.badge === 'number' && item.badge > 0;
    const showStrBadge = typeof item.badge === 'string' && item.badge.length > 0;
    const active = isItemActive(item);

    const itemColor = item.color || modColor;

    return (
      <li key={item.id} className="nav-item" style={{ listStyle: 'none' }}>
        <NavLink
          to={item.to}
          end={item.exact}
          onClick={() => setIsMobileOpen?.(false)}
          title={isCollapsed ? item.label : undefined}
          className={() => `nav-link ${active ? 'active' : ''}`}
          style={active ? {
            color: itemColor,
            backgroundColor: `${itemColor}15`,
            fontWeight: 700
          } : {}}
        >
          <Icon size={17} className="nav-link-icon" style={active ? { color: itemColor } : {}} />
          {!isCollapsed && (
            <>
              <span className="nav-link-label">{item.label}</span>
              {showNumBadge && <span className="nav-badge" style={{ backgroundColor: modColor || '#e11d48' }}>{item.badge}</span>}
              {showStrBadge && (
                <span
                  style={{
                    fontSize: 9,
                    fontWeight: 800,
                    padding: '2px 5px',
                    borderRadius: 5,
                    background: '#fee2e2',
                    color: '#dc2626',
                    marginLeft: 'auto',
                    letterSpacing: '0.04em'
                  }}
                >
                  {item.badge}
                </span>
              )}
            </>
          )}
        </NavLink>
      </li>
    );
  };

  return (
    <aside className={`landify-sidebar ${isCollapsed ? 'collapsed' : ''} ${isMobileOpen ? 'mobile-open' : ''}`}>

      {/* ── Brand Header ── */}
      <div
        className="landify-sidebar-brand"
        style={isCollapsed ? {
          height: 72,
          padding: '8px 4px 6px',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          gap: 6
        } : { height: 72, padding: '0 14px' }}
      >
        {!isCollapsed ? (
          <>
            <div
              style={{ display: 'flex', alignItems: 'center', gap: 8, cursor: 'pointer' }}
              onClick={() => {
                if (isSuperAdmin && !activeCompanyContext) {
                  navigate('/tasks/companies');
                } else {
                  navigate('/tasks/dashboard');
                }
                setIsMobileOpen?.(false);
              }}
            >
              <img src={logoImg} alt="Nexton Logo" className="nexton-logo-img" style={{ height: 42, maxWidth: 175, objectFit: 'contain' }} />
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
              <button
                type="button"
                className="mobile-drawer-close-btn"
                onClick={() => setIsMobileOpen?.(false)}
                title="Close Navigation"
              >
                <X size={18} />
              </button>
              <button
                type="button"
                className="sidebar-collapse-btn"
                onClick={() => setIsCollapsed(true)}
                title="Collapse Sidebar"
              >
                <ChevronLeft size={16} />
              </button>
            </div>
          </>
        ) : (
          <>
            <div
              onClick={() => {
                if (isSuperAdmin && !activeCompanyContext) {
                  navigate('/tasks/companies');
                } else {
                  setIsCollapsed(false);
                }
              }}
              style={{ cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center' }}
              title="Nexton"
            >
              <img src={logoImg} alt="Nexton" style={{ maxWidth: 46, height: 32, objectFit: 'contain' }} />
            </div>
            <button
              type="button"
              className="sidebar-collapse-btn"
              onClick={() => setIsCollapsed(false)}
              style={{ width: 22, height: 22, borderRadius: 6, display: 'flex', alignItems: 'center', justifyContent: 'center' }}
              title="Expand Sidebar"
            >
              <ChevronRight size={14} />
            </button>
          </>
        )}
      </div>

      {/* ── Scrollable Nav: Vertical Module Accordion List ── */}
      <div className="landify-sidebar-nav" style={{ overflowY: 'auto', flex: 1, padding: '12px 10px' }}>
        {!isCollapsed ? (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>

            {/* ── Super Admin: Company Workspace Selector / Active Company Banner ── */}
            {isSuperAdmin && (
              <div style={{ marginBottom: 10 }}>
                {activeCompanyContext ? (
                  <div style={{
                    background: '#f8fafc',
                    border: '1px solid #cbd5e1',
                    borderRadius: 8,
                    padding: '6px 9px',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: 6
                  }}>
                    <div
                      onClick={openCompanySearchModal}
                      style={{ display: 'flex', alignItems: 'center', gap: 7, minWidth: 0, cursor: 'pointer', flex: 1 }}
                      title={`Active: ${activeCompanyContext.name} (Click to switch)`}
                    >
                      <div style={{
                        width: 22, height: 22, borderRadius: 5,
                        background: '#2563eb', color: '#ffffff',
                        display: 'flex', alignItems: 'center', justifyContent: 'center',
                        fontSize: 11, fontWeight: 700, flexShrink: 0
                      }}>
                        {(activeCompanyContext.name || 'C').charAt(0).toUpperCase()}
                      </div>
                      <div style={{ minWidth: 0 }}>
                        <div style={{
                          fontSize: 12, fontWeight: 700, color: '#0f172a',
                          whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis'
                        }}>
                          {activeCompanyContext.name}
                        </div>
                        <div style={{ fontSize: 9.5, color: '#2563eb', fontWeight: 600 }}>
                          Company Active
                        </div>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={async () => {
                        await clearCompanyContext();
                        navigate('/tasks/companies');
                      }}
                      title="Exit company workspace"
                      style={{
                        width: 20, height: 20, borderRadius: 4,
                        border: 'none', background: '#fee2e2', color: '#dc2626',
                        display: 'flex', alignItems: 'center', justifyContent: 'center',
                        cursor: 'pointer', flexShrink: 0
                      }}
                    >
                      <X size={12} strokeWidth={2.5} />
                    </button>
                  </div>
                ) : (
                  /* Clean, simple search button that opens Center Search Modal */
                  <button
                    type="button"
                    onClick={openCompanySearchModal}
                    style={{
                      width: '100%',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      padding: '7px 10px',
                      background: '#f8fafc',
                      border: '1px solid #e2e8f0',
                      borderRadius: 8,
                      cursor: 'pointer',
                      textAlign: 'left',
                      transition: 'all 0.15s ease',
                      color: '#64748b'
                    }}
                    onMouseEnter={e => {
                      e.currentTarget.style.borderColor = BRAND;
                      e.currentTarget.style.background = '#ffffff';
                      e.currentTarget.style.boxShadow = '0 1px 3px rgba(0,0,0,0.04)';
                    }}
                    onMouseLeave={e => {
                      e.currentTarget.style.borderColor = '#e2e8f0';
                      e.currentTarget.style.background = '#f8fafc';
                      e.currentTarget.style.boxShadow = 'none';
                    }}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', gap: 7, minWidth: 0 }}>
                      <Search size={14} color="#64748b" />
                      <span style={{ fontSize: 12, color: '#64748b', fontWeight: 500 }}>
                        Search company...
                      </span>
                    </div>
                    <kbd style={{
                      fontSize: 10,
                      fontWeight: 600,
                      background: '#e2e8f0',
                      color: '#64748b',
                      padding: '1px 5px',
                      borderRadius: 4,
                      fontFamily: 'inherit'
                    }}>
                      Ctrl K
                    </kbd>
                  </button>
                )}
              </div>
            )}

            {availableModules.map(mod => {
              const Icon = mod.icon;
              const isActive = activeModuleId === mod.id;
              const isOpen = openModuleId === mod.id;
              const items = mod.id === 'crm' ? crmMenuItems : taskMenuItems;
              const badgeNum = mod.id === 'crm' ? 0 : pendingCount;

              return (
                <div key={mod.id} style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
                  {/* Module Accordion Header Card */}
                  <div
                    onClick={() => handleAccordionHeaderClick(mod)}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      padding: '9px 12px',
                      borderRadius: 10,
                      border: isActive ? `1.5px solid ${mod.color}` : '1px solid #e2e8f0',
                      backgroundColor: isActive ? mod.bg : '#ffffff',
                      color: isActive ? mod.color : '#334155',
                      fontSize: 13,
                      fontWeight: isActive ? 800 : 700,
                      cursor: 'pointer',
                      boxShadow: isActive ? `0 2px 8px ${mod.color}18` : '0 1px 2px rgba(0,0,0,0.02)',
                      transition: 'all 0.16s ease'
                    }}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', gap: 10, minWidth: 0 }}>
                      <div style={{
                        width: 28,
                        height: 28,
                        borderRadius: 7,
                        backgroundColor: isActive ? mod.color : '#f1f5f9',
                        color: isActive ? '#ffffff' : '#64748b',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        flexShrink: 0
                      }}>
                        <Icon size={15} />
                      </div>
                      <span style={{ whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{mod.label}</span>
                    </div>

                    <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                      {badgeNum > 0 && (
                        <span style={{
                          fontSize: 10,
                          fontWeight: 800,
                          padding: '2px 6px',
                          borderRadius: 99,
                          backgroundColor: '#e11d48',
                          color: '#ffffff',
                          lineHeight: 1
                        }}>
                          {badgeNum}
                        </span>
                      )}
                      <div style={{
                        color: isActive ? mod.color : '#94a3b8',
                        display: 'flex',
                        alignItems: 'center',
                        transition: 'transform 0.2s ease',
                        transform: isOpen ? 'rotate(0deg)' : 'rotate(-90deg)'
                      }}>
                        <ChevronDown size={16} />
                      </div>
                    </div>
                  </div>

                  {/* Sub-menu Navigation List (Expanded for open module) */}
                  {isOpen && (
                    <ul className="nav-item-list" style={{
                      padding: '2px 0 4px 8px',
                      margin: 0,
                      display: 'flex',
                      flexDirection: 'column',
                      gap: 2,
                      borderLeft: `2.5px solid ${mod.color}`
                    }}>
                      {items.map(item => renderNavItem(item, mod.color))}
                    </ul>
                  )}
                </div>
              );
            })}

            {/* Enterprise / User Management Section */}
            {isSuperAdmin ? (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 4, marginTop: activeCompanyContext ? 10 : 2 }}>
                <div style={{
                  padding: '6px 8px 2px',
                  fontSize: 10,
                  fontWeight: 800,
                  color: '#94a3b8',
                  letterSpacing: '0.06em',
                  textTransform: 'uppercase'
                }}>
                  Company Management
                </div>
                <ul className="nav-item-list" style={{ padding: 0, margin: 0, listStyle: 'none' }}>
                  {renderNavItem({
                    id: 'company-mgmt',
                    to: '/tasks/companies',
                    label: 'Company Management',
                    icon: Building,
                    color: BRAND
                  }, BRAND)}
                  {activeCompanyContext && (
                    renderNavItem({
                      id: 'company-users',
                      to: '/tasks/users',
                      label: `${activeCompanyContext.name} Users`,
                      icon: Users,
                      color: BRAND
                    }, BRAND)
                  )}
                </ul>
              </div>
            ) : (isSuperAdmin || isCompanyOwner || isAdmin || (Array.isArray(currentUser?.permissions) && currentUser.permissions.length > 0 ? currentUser.permissions.includes('manage_users') : (currentUser?.isHod || can('manage_users')))) ? (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 4, marginTop: 10 }}>
                <div style={{
                  padding: '6px 8px 2px',
                  fontSize: 10,
                  fontWeight: 800,
                  color: '#94a3b8',
                  letterSpacing: '0.06em',
                  textTransform: 'uppercase'
                }}>
                  {currentUser?.isHod && !isAdmin ? 'Department' : 'Administration'}
                </div>
                <ul className="nav-item-list" style={{ padding: 0, margin: 0, listStyle: 'none' }}>
                  {renderNavItem({
                    id: 'company-users',
                    to: '/tasks/users',
                    label: currentUser?.isHod && !isAdmin ? 'Department Users' : 'User Management',
                    icon: Users,
                    color: BRAND
                  }, BRAND)}
                </ul>
              </div>
            ) : null}
          </div>
        ) : (
          /* Collapsed View Icons */
          <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 10 }}>
            {isSuperAdmin && (
              <div style={{ borderBottom: '1px solid #e2e8f0', paddingBottom: 8, width: '100%', display: 'flex', justifyContent: 'center' }}>
                <button
                  type="button"
                  onClick={openCompanySearchModal}
                  title={activeCompanyContext ? `Active: ${activeCompanyContext.name} (Click to switch)` : "Search Company Workspace"}
                  style={{
                    width: 38,
                    height: 38,
                    borderRadius: 10,
                    border: activeCompanyContext ? '1.5px solid #2563eb' : '1.5px dashed #cbd5e1',
                    backgroundColor: activeCompanyContext ? '#eff6ff' : '#f8fafc',
                    color: activeCompanyContext ? '#2563eb' : '#64748b',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    cursor: 'pointer'
                  }}
                >
                  {activeCompanyContext ? <Building size={18} /> : <Search size={16} />}
                </button>
              </div>
            )}
            {availableModules.map(mod => {
              const Icon = mod.icon;
              const isActive = activeModuleId === mod.id;
              const isOpen = openModuleId === mod.id;
              const items = mod.id === 'crm' ? crmMenuItems : taskMenuItems;

              return (
                <div key={mod.id} style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 4 }}>
                  <button
                    type="button"
                    onClick={() => handleAccordionHeaderClick(mod)}
                    style={{
                      width: 38,
                      height: 38,
                      borderRadius: 10,
                      border: isActive ? `1.5px solid ${mod.color}` : '1px solid #e2e8f0',
                      backgroundColor: isActive ? mod.color : '#ffffff',
                      color: isActive ? '#ffffff' : '#64748b',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      cursor: 'pointer',
                      boxShadow: isActive ? `0 2px 6px ${mod.color}33` : 'none',
                      transition: 'all 0.15s ease'
                    }}
                    title={`Module: ${mod.label}`}
                  >
                    <Icon size={18} />
                  </button>
                  {isOpen && (
                    <ul className="nav-item-list" style={{ padding: 0, margin: 0, display: 'flex', flexDirection: 'column', gap: 4 }}>
                      {items.map(item => renderNavItem(item, mod.color))}
                    </ul>
                  )}
                </div>
              );
            })}

            {/* Standalone User / Company Management - Collapsed */}
            {isSuperAdmin ? (
              <div style={{ borderTop: '1px solid #e2e8f0', paddingTop: 8, width: '100%', display: 'flex', justifyContent: 'center' }}>
                <NavLink
                  to="/tasks/companies"
                  title="Company Management"
                  onClick={() => setIsMobileOpen?.(false)}
                  className={() => `nav-link ${isItemActive({ to: '/tasks/companies' }) ? 'active' : ''}`}
                  style={{
                    width: 38,
                    height: 38,
                    borderRadius: 10,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    color: isItemActive({ to: '/tasks/companies' }) ? BRAND : '#64748b',
                    backgroundColor: isItemActive({ to: '/tasks/companies' }) ? `${BRAND}18` : 'transparent',
                    transition: 'all 0.15s ease'
                  }}
                >
                  <Building size={18} />
                </NavLink>
              </div>
            ) : (isSuperAdmin || isCompanyOwner || isAdmin || (Array.isArray(currentUser?.permissions) && currentUser.permissions.length > 0 ? currentUser.permissions.includes('manage_users') : (currentUser?.isHod || can('manage_users')))) ? (
              <div style={{ borderTop: '1px solid #e2e8f0', paddingTop: 8, width: '100%', display: 'flex', justifyContent: 'center' }}>
                <NavLink
                  to="/tasks/users"
                  title={currentUser?.isHod && !isAdmin ? 'Department Users' : 'User Management'}
                  onClick={() => setIsMobileOpen?.(false)}
                  className={() => `nav-link ${isItemActive({ to: '/tasks/users' }) ? 'active' : ''}`}
                  style={{
                    width: 38,
                    height: 38,
                    borderRadius: 10,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    color: isItemActive({ to: '/tasks/users' }) ? BRAND : '#64748b',
                    backgroundColor: isItemActive({ to: '/tasks/users' }) ? `${BRAND}18` : 'transparent',
                    transition: 'all 0.15s ease'
                  }}
                >
                  <Users size={18} />
                </NavLink>
              </div>
            ) : null}
          </div>
        )}
      </div>


      {/* ── Footer: User Profile + Logout ── */}
      <div className="landify-sidebar-footer">
        {!isCollapsed ? (
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: 8,
              padding: '6px 8px',
              borderRadius: 10,
              background: '#f8fbfe',
              border: '1.5px solid #e0edf5'
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, minWidth: 0, flex: 1 }}>
              <div
                style={{
                  width: 32,
                  height: 32,
                  borderRadius: '50%',
                  background: BRAND,
                  color: '#ffffff',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  fontSize: 12,
                  fontWeight: 800,
                  flexShrink: 0
                }}
              >
                {currentUser?.name ? currentUser.name[0].toUpperCase() : 'U'}
              </div>
              <div style={{ overflow: 'hidden', minWidth: 0 }}>
                <div
                  style={{
                    fontSize: 12,
                    fontWeight: 700,
                    color: '#0f172a',
                    whiteSpace: 'nowrap',
                    overflow: 'hidden',
                    textOverflow: 'ellipsis',
                    lineHeight: 1.25
                  }}
                  title={currentUser?.name || 'User'}
                >
                  {currentUser?.name?.replace(/\s*\([^)]*\)/, '') || 'User'}
                </div>
                <div
                  style={{
                    fontSize: 10,
                    color: '#64748b',
                    whiteSpace: 'nowrap',
                    overflow: 'hidden',
                    textOverflow: 'ellipsis',
                    lineHeight: 1.2
                  }}
                  title={currentUser?.email || ''}
                >
                  {currentUser?.email || 'admin@nexton.com'}
                </div>
              </div>
            </div>

            <button
              type="button"
              onClick={() => {
                if (logout) logout();
                navigate('/login');
              }}
              title="Logout"
              style={{
                width: 30,
                height: 30,
                borderRadius: 6,
                background: '#fee2e2',
                border: '1px solid #fecaca',
                cursor: 'pointer',
                color: '#dc2626',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                flexShrink: 0
              }}
            >
              <LogOut size={14} strokeWidth={2.2} />
            </button>
          </div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 6, padding: '4px 0' }}>
            <div
              style={{
                width: 32,
                height: 32,
                borderRadius: '50%',
                background: BRAND,
                color: '#ffffff',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                fontSize: 12,
                fontWeight: 800
              }}
              title={currentUser?.name || 'User'}
            >
              {currentUser?.name ? currentUser.name[0].toUpperCase() : 'U'}
            </div>
            <button
              type="button"
              onClick={() => { if (logout) logout(); navigate('/login', { replace: true }); }}
              title="Logout"
              style={{
                width: 28,
                height: 28,
                borderRadius: 6,
                border: '1px solid #fecaca',
                background: '#fee2e2',
                color: '#dc2626',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                cursor: 'pointer'
              }}
            >
              <LogOut size={13} strokeWidth={2.2} />
            </button>
          </div>
        )}
      </div>
    </aside>
  );
};
