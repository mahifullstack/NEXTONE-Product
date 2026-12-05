import React, { useState } from 'react';
import { 
  Settings, 
  Users, 
  ShieldCheck, 
  MapPin, 
  Plus, 
  Check, 
  X, 
  AlertCircle,
  Building2,
  Lock
} from 'lucide-react';
import { CRM_USERS, INITIAL_AREAS, INITIAL_PERMISSIONS } from '../../data/mockCrmData.js';

export const CrmSettingsView = ({
  currentUser,
  onShowToast
}) => {
  const [activeSubTab, setActiveSubTab] = useState('permissions'); // 'permissions', 'users', 'areas'
  const [permissionsMatrix, setPermissionsMatrix] = useState(INITIAL_PERMISSIONS);
  const [usersList, setUsersList] = useState(CRM_USERS);
  const [areasList, setAreasList] = useState(INITIAL_AREAS);

  // New Area Modal state
  const [isAddAreaOpen, setIsAddAreaOpen] = useState(false);
  const [newAreaName, setNewAreaName] = useState('');
  const [newAreaState, setNewAreaState] = useState('');
  const [newAreaManager, setNewAreaManager] = useState('Priya Sharma');
  const [newAreaExecutive, setNewAreaExecutive] = useState('Amit Patel');

  const isAdmin = currentUser?.role === 'admin';

  const handleTogglePermission = (roleKey, permissionKey) => {
    if (!isAdmin) {
      if (onShowToast) onShowToast('Only Admin can modify system permission matrix.');
      return;
    }

    setPermissionsMatrix((prev) => ({
      ...prev,
      [roleKey]: {
        ...prev[roleKey],
        [permissionKey]: !prev[roleKey][permissionKey]
      }
    }));

    if (onShowToast) onShowToast(`Updated ${permissionKey} permission for ${roleKey}.`);
  };

  const handleAddArea = (e) => {
    e.preventDefault();
    if (!newAreaName.trim()) return;

    const newArea = {
      id: `area-${Date.now()}`,
      name: newAreaName,
      state: newAreaState || 'Pan-India',
      manager: newAreaManager,
      executive: newAreaExecutive
    };

    setAreasList([...areasList, newArea]);
    setIsAddAreaOpen(false);
    setNewAreaName('');
    setNewAreaState('');
    if (onShowToast) onShowToast(`Added territory: ${newAreaName}`);
  };

  const permissionLabels = [
    { key: 'viewLeads', label: 'View Leads' },
    { key: 'addLead', label: 'Add Lead' },
    { key: 'editLead', label: 'Edit Lead' },
    { key: 'assignLead', label: 'Assign Lead' },
    { key: 'changeStatus', label: 'Change Pipeline Status' },
    { key: 'approveQuotation', label: 'Approve Quotation' },
    { key: 'viewPayments', label: 'View Payments & Collections' },
    { key: 'manageCustomers', label: 'Manage Customer Service' },
    { key: 'viewReports', label: 'View Executive Reports' },
    { key: 'manageMaster', label: 'Master Settings Admin Control' }
  ];

  return (
    <div className="crm-settings-view-container">
      {/* Header */}
      <div className="view-header-row">
        <div>
          <h2 className="view-page-title">CRM Master Settings &amp; Roles Control</h2>
          <p className="view-page-subtitle">
            Configure system users, roles, designations, area/territory mapping, and the CRM Permissions Matrix
          </p>
        </div>

        {!isAdmin && (
          <div className="admin-only-tag">
            <Lock size={14} /> Read-only mode (Admin access required to modify rules)
          </div>
        )}
      </div>

      {/* Tabs */}
      <div className="quotation-filter-tabs">
        <button
          type="button"
          className={`tab-pill ${activeSubTab === 'permissions' ? 'active' : ''}`}
          onClick={() => setActiveSubTab('permissions')}
        >
          <ShieldCheck size={14} /> Roles &amp; Permissions Matrix
        </button>
        <button
          type="button"
          className={`tab-pill ${activeSubTab === 'users' ? 'active' : ''}`}
          onClick={() => setActiveSubTab('users')}
        >
          <Users size={14} /> User Accounts &amp; Designations
        </button>
        <button
          type="button"
          className={`tab-pill ${activeSubTab === 'areas' ? 'active' : ''}`}
          onClick={() => setActiveSubTab('areas')}
        >
          <MapPin size={14} /> Area-Wise Lead Assignment
        </button>
      </div>

      {/* SUB-TAB 1: ROLES & PERMISSIONS MATRIX */}
      {activeSubTab === 'permissions' && (
        <div className="crm-panel">
          <div className="panel-header">
            <div>
              <h3 className="panel-title">CRM Permissions Matrix (PDF Specification Page 5 Section 12)</h3>
              <p className="panel-subtitle">
                Controls UI access and backend action permissions across Admin, Sales Manager, and Sales Executive
              </p>
            </div>
          </div>

          <div className="leads-table-wrapper">
            <table className="landify-table permissions-table">
              <thead>
                <tr>
                  <th>Permission Action</th>
                  <th className="text-center">
                    <span style={{ display: 'inline-flex', alignItems: 'center', justifyContent: 'center', gap: 5 }}>
                      <ShieldCheck size={14} /> Admin
                    </span>
                  </th>
                  <th className="text-center">
                    <span style={{ display: 'inline-flex', alignItems: 'center', justifyContent: 'center', gap: 5 }}>
                      <Users size={14} /> Sales Manager
                    </span>
                  </th>
                  <th className="text-center">
                    <span style={{ display: 'inline-flex', alignItems: 'center', justifyContent: 'center', gap: 5 }}>
                      <Users size={14} /> Sales Executive
                    </span>
                  </th>
                </tr>
              </thead>
              <tbody>
                {permissionLabels.map((perm) => (
                  <tr key={perm.key}>
                    <td className="font-medium text-slate-800">{perm.label}</td>

                    {/* Admin */}
                    <td className="text-center">
                      <button
                        type="button"
                        disabled={!isAdmin}
                        className={`perm-toggle-btn ${permissionsMatrix.admin[perm.key] ? 'allowed' : 'denied'}`}
                        onClick={() => handleTogglePermission('admin', perm.key)}
                        title={permissionsMatrix.admin[perm.key] ? 'Allowed' : 'Denied'}
                      >
                        {permissionsMatrix.admin[perm.key] ? <Check size={15} /> : <X size={15} />}
                      </button>
                    </td>

                    {/* Sales Manager */}
                    <td className="text-center">
                      <button
                        type="button"
                        disabled={!isAdmin}
                        className={`perm-toggle-btn ${permissionsMatrix.sales_manager[perm.key] ? 'allowed' : 'denied'}`}
                        onClick={() => handleTogglePermission('sales_manager', perm.key)}
                        title={permissionsMatrix.sales_manager[perm.key] ? 'Allowed' : 'Denied'}
                      >
                        {permissionsMatrix.sales_manager[perm.key] ? <Check size={15} /> : <X size={15} />}
                      </button>
                    </td>

                    {/* Sales Executive */}
                    <td className="text-center">
                      <button
                        type="button"
                        disabled={!isAdmin}
                        className={`perm-toggle-btn ${permissionsMatrix.sales_executive[perm.key] ? 'allowed' : 'denied'}`}
                        onClick={() => handleTogglePermission('sales_executive', perm.key)}
                        title={permissionsMatrix.sales_executive[perm.key] ? 'Allowed' : 'Denied'}
                      >
                        {permissionsMatrix.sales_executive[perm.key] ? <Check size={15} /> : <X size={15} />}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* SUB-TAB 2: USERS & DESIGNATIONS */}
      {activeSubTab === 'users' && (
        <div className="crm-panel">
          <div className="panel-header">
            <div>
              <h3 className="panel-title">System Users &amp; Role Designations</h3>
              <p className="panel-subtitle">Current enterprise team members configured in CRM</p>
            </div>
          </div>

          <div className="leads-table-wrapper">
            <table className="landify-table">
              <thead>
                <tr>
                  <th>User</th>
                  <th>Designation</th>
                  <th>Assigned Role</th>
                  <th>Territory / Area</th>
                  <th>Contact Email &amp; Phone</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {usersList.map((user) => (
                  <tr key={user.id}>
                    <td>
                      <div className="flex items-center gap-3">
                        <img src={user.avatar} alt={user.name} className="w-8 h-8 rounded-full object-cover" />
                        <div>
                          <div className="font-semibold text-slate-900">{user.name}</div>
                          <div className="text-xs text-slate-400 font-mono">{user.id}</div>
                        </div>
                      </div>
                    </td>

                    <td className="text-xs text-slate-700 font-medium">
                      {user.designation}
                    </td>

                    <td>
                      <span className={`role-badge-chip ${user.role}`}>
                        {user.roleLabel}
                      </span>
                    </td>

                    <td className="text-xs text-slate-600">
                      {user.area}
                    </td>

                    <td>
                      <div className="text-xs text-slate-800">{user.email}</div>
                      <div className="text-xs text-slate-500 font-mono">{user.phone}</div>
                    </td>

                    <td>
                      <span className="text-xs text-emerald-700 font-semibold bg-emerald-50 px-2 py-1 rounded">
                        Active
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* SUB-TAB 3: AREA-WISE MAPPING */}
      {activeSubTab === 'areas' && (
        <div className="crm-panel">
          <div className="panel-header">
            <div>
              <h3 className="panel-title">Area-Wise Lead Assignment &amp; Territory Mapping</h3>
              <p className="panel-subtitle">Configure geographical clusters and default salesperson ownership</p>
            </div>
            {isAdmin && (
              <button
                type="button"
                className="btn-create-lead-primary text-xs py-1.5"
                onClick={() => setIsAddAreaOpen(true)}
              >
                <Plus size={14} /> Add Territory
              </button>
            )}
          </div>

          <div className="leads-table-wrapper">
            <table className="landify-table">
              <thead>
                <tr>
                  <th>Territory / Area Name</th>
                  <th>State / Cluster</th>
                  <th>Supervising Manager</th>
                  <th>Default Lead Executive</th>
                  <th>GPS Coordinates Support</th>
                </tr>
              </thead>
              <tbody>
                {areasList.map((area) => (
                  <tr key={area.id}>
                    <td className="font-semibold text-slate-900">
                      <div className="flex items-center gap-2">
                        <MapPin size={15} className="text-blue-600" />
                        <span>{area.name}</span>
                      </div>
                    </td>

                    <td className="text-slate-700">{area.state}</td>

                    <td>
                      <span className="owner-badge">{area.manager}</span>
                    </td>

                    <td>
                      <span className="owner-badge">{area.executive}</span>
                    </td>

                    <td>
                      <span className="text-xs text-slate-500 font-mono">
                        Latitude &amp; Longitude enabled
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* ADD AREA MODAL */}
      {isAddAreaOpen && (
        <div className="modal-backdrop-blur">
          <div className="modal-card-medium">
            <div className="modal-header-clean">
              <div className="flex items-center gap-2">
                <div className="modal-icon-badge blue">
                  <MapPin size={20} />
                </div>
                <div>
                  <h3 className="modal-title-text">Add New Territory Area</h3>
                  <p className="modal-subtitle-text">Define geographical zone for automatic lead allocation</p>
                </div>
              </div>
              <button type="button" className="btn-modal-close" onClick={() => setIsAddAreaOpen(false)}>
                <X size={20} />
              </button>
            </div>

            <form onSubmit={handleAddArea} className="modal-form-body">
              <div className="form-group">
                <label className="form-label">Territory Area Name *</label>
                <input
                  type="text"
                  required
                  className="form-input"
                  placeholder="e.g. South - Coimbatore &amp; Tirupur Textile Belt"
                  value={newAreaName}
                  onChange={(e) => setNewAreaName(e.target.value)}
                />
              </div>

              <div className="form-group">
                <label className="form-label">State / Region</label>
                <input
                  type="text"
                  className="form-input"
                  placeholder="e.g. Tamil Nadu"
                  value={newAreaState}
                  onChange={(e) => setNewAreaState(e.target.value)}
                />
              </div>

              <div className="form-grid-two">
                <div className="form-group">
                  <label className="form-label">Supervising Manager</label>
                  <select
                    className="form-input"
                    value={newAreaManager}
                    onChange={(e) => setNewAreaManager(e.target.value)}
                  >
                    <option value="Priya Sharma">Priya Sharma (Sales Manager)</option>
                    <option value="Rajesh Mehta">Rajesh Mehta (Admin)</option>
                  </select>
                </div>

                <div className="form-group">
                  <label className="form-label">Assigned Executive</label>
                  <select
                    className="form-input"
                    value={newAreaExecutive}
                    onChange={(e) => setNewAreaExecutive(e.target.value)}
                  >
                    <option value="Amit Patel">Amit Patel (Industrial Equipments)</option>
                    <option value="Vikram Singh">Vikram Singh (Northern Belt)</option>
                  </select>
                </div>
              </div>

              <div className="modal-footer-row mt-4">
                <button type="button" className="btn-secondary" onClick={() => setIsAddAreaOpen(false)}>
                  Cancel
                </button>
                <button type="submit" className="btn-primary-blue">
                  Save Territory
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
