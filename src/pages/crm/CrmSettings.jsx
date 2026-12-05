import React, { useState } from 'react';
import { useCrm } from '../../context/CrmContext.jsx';
import {
  Shield, Users, MapPin, Sliders, Check, X, Plus,
  Layers, Clock, Globe, Briefcase, Tag, Trash2, Edit3
} from 'lucide-react';
import { CRM_DEFAULT_PERMISSIONS, FOLLOWUP_TYPES, CRM_USERS } from '../../data/mockCrmData.js';
import { CRM_MAIN_STAGES } from '../../components/crm/common/CrmPipeline.jsx';

export const CrmSettings = () => {
  const {
    currentUser,
    users = CRM_USERS,
    areas = [],
    permissions = CRM_DEFAULT_PERMISSIONS,
    setPermissions,
    addToast
  } = useCrm();

  const [activeTab, setActiveTab] = useState('permissions');
  const [selectedRole, setSelectedRole] = useState('sales_manager');

  // Master lists
  const [leadStages, setLeadStages] = useState([
    'New Lead', 'Qualified', 'Not Qualified', 'Not Interested', 'Quotation', 'Sample', 'Order', 'Lost'
  ]);
  const [followupTypesList, setFollowupTypesList] = useState([
    'Personal Meeting', 'Phone Call', 'WhatsApp Message', 'Email Dispatch', 'Virtual Video Conference', 'Other'
  ]);
  const [leadSourcesList, setLeadSourcesList] = useState([
    'Manually', 'Website', 'IndiaMART', 'Referral', 'Cold Call', 'LinkedIn', 'Trade Expo / Exhibition', 'WhatsApp', 'Direct Visit'
  ]);
  const [customerCategoriesList, setCustomerCategoriesList] = useState([
    'Tier-1 OEM Manufacturer', 'Industrial EPC Contractor', 'Precision Equipment Builder', 'Regional Machinery Dealer', 'Automotive Tier-2 Vendor'
  ]);

  const [newStageInput, setNewStageInput] = useState('');
  const [newTypeInput, setNewTypeInput] = useState('');
  const [newSourceInput, setNewSourceInput] = useState('');
  const [newCategoryInput, setNewCategoryInput] = useState('');

  const safePermissions = permissions || CRM_DEFAULT_PERMISSIONS;

  const handleTogglePermission = (module, action) => {
    if (!setPermissions) return;
    setPermissions(prev => {
      const base = prev || CRM_DEFAULT_PERMISSIONS;
      const rolePerms = base[selectedRole] || CRM_DEFAULT_PERMISSIONS[selectedRole] || {};
      const modulePerms = rolePerms[module] || {};
      const currentVal = Boolean(modulePerms[action]);

      const updated = {
        ...base,
        [selectedRole]: {
          ...rolePerms,
          [module]: {
            ...modulePerms,
            [action]: !currentVal
          }
        }
      };

      if (addToast) {
        addToast(`Updated ${selectedRole} permission: ${module} -> ${action} = ${!currentVal ? 'Allowed' : 'Denied'}`, 'info');
      }
      return updated;
    });
  };

  // RBAC standard action list: View, Create, Edit, Delete, Approve, Export
  const rbacModules = [
    {
      id: 'leads',
      name: 'Leads Management',
      actions: ['view', 'create', 'edit', 'delete', 'approve', 'export']
    },
    {
      id: 'followups',
      name: 'Follow-ups Management',
      actions: ['view', 'create', 'edit', 'delete', 'approve', 'export']
    },
    {
      id: 'quotations',
      name: 'Quotations & Commercials',
      actions: ['view', 'create', 'edit', 'delete', 'approve', 'export']
    },
    {
      id: 'samples',
      name: 'Sample Dispatch & Trials',
      actions: ['view', 'create', 'edit', 'delete', 'approve', 'export']
    },
    {
      id: 'orders',
      name: 'Orders & ERP Handover',
      actions: ['view', 'create', 'edit', 'delete', 'approve', 'export']
    },
    {
      id: 'customerService',
      name: 'Customer Service & Quality',
      actions: ['view', 'create', 'edit', 'delete', 'approve', 'export']
    }
  ];

  const handleAddStage = () => {
    if (!newStageInput.trim()) return;
    setLeadStages(prev => [...prev, newStageInput.trim()]);
    setNewStageInput('');
    addToast('Lead Stage registered.', 'success');
  };

  const handleAddType = () => {
    if (!newTypeInput.trim()) return;
    setFollowupTypesList(prev => [...prev, newTypeInput.trim()]);
    setNewTypeInput('');
    addToast('Follow-up Type added.', 'success');
  };

  const handleAddSource = () => {
    if (!newSourceInput.trim()) return;
    setLeadSourcesList(prev => [...prev, newSourceInput.trim()]);
    setNewSourceInput('');
    addToast('Lead Source registered.', 'success');
  };

  const handleAddCategory = () => {
    if (!newCategoryInput.trim()) return;
    setCustomerCategoriesList(prev => [...prev, newCategoryInput.trim()]);
    setNewCategoryInput('');
    addToast('Customer Category registered.', 'success');
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
      
      {/* Header */}
      <div>
        <h1 style={{ fontSize: 21, fontWeight: 800, color: '#0f172a', margin: 0, letterSpacing: '-0.02em' }}>
          CRM Master Control & System Settings
        </h1>
        <p style={{ fontSize: 13, color: '#64748b', margin: '3px 0 0' }}>
          Configure RBAC permissions, pipeline stages, master categories, territory assignments, and users
        </p>
      </div>

      {/* Tabs */}
      <div style={{ display: 'flex', gap: 6, borderBottom: '1px solid #e2e8f0', overflowX: 'auto', paddingBottom: 2 }}>
        {[
          { id: 'permissions', label: 'RBAC Permissions', icon: Shield },
          { id: 'stages', label: `Lead Stages (${leadStages.length})`, icon: Layers },
          { id: 'followupTypes', label: `Follow-up Types (${followupTypesList.length})`, icon: Clock },
          { id: 'sources', label: `Lead Sources (${leadSourcesList.length})`, icon: Globe },
          { id: 'categories', label: `Customer Categories (${customerCategoriesList.length})`, icon: Tag },
          { id: 'users', label: `Users & Roles (${users.length})`, icon: Users },
          { id: 'areas', label: `Territory Areas (${areas.length})`, icon: MapPin }
        ].map(tab => {
          const Icon = tab.icon;
          const isActive = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: 6,
                padding: '9px 14px',
                border: 'none',
                borderBottom: isActive ? '2.5px solid #2E6FA0' : '2.5px solid transparent',
                backgroundColor: 'transparent',
                color: isActive ? '#2E6FA0' : '#64748b',
                fontSize: 12.5,
                fontWeight: isActive ? 800 : 500,
                cursor: 'pointer',
                marginBottom: -1,
                whiteSpace: 'nowrap',
                transition: 'all 0.15s ease'
              }}
            >
              <Icon size={14} />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      {/* TAB 1: RBAC PERMISSIONS MATRIX */}
      {activeTab === 'permissions' && (
        <div style={{ backgroundColor: '#ffffff', borderRadius: 12, border: '1px solid #e2e8f0', padding: '18px' }}>
          
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 10, marginBottom: 16 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
              <span style={{ fontSize: 13, fontWeight: 700, color: '#475569' }}>Configure Role:</span>
              {['sales_manager', 'sales_executive'].map(role => (
                <button
                  key={role}
                  type="button"
                  onClick={() => setSelectedRole(role)}
                  style={{
                    padding: '6px 14px',
                    borderRadius: 7,
                    border: selectedRole === role ? '1.5px solid #2E6FA0' : '1px solid #cbd5e1',
                    backgroundColor: selectedRole === role ? '#edf5fb' : '#ffffff',
                    color: selectedRole === role ? '#2E6FA0' : '#475569',
                    fontSize: 12.5,
                    fontWeight: 700,
                    cursor: 'pointer'
                  }}
                >
                  {role === 'sales_manager' ? 'Sales Manager' : 'Sales Executive'}
                </button>
              ))}
            </div>

            <span style={{ fontSize: 11.5, color: '#64748b' }}>
              Permissions support: <b>View, Create, Edit, Delete, Approve, Export</b>
            </span>
          </div>

          <div style={{ border: '1px solid #e2e8f0', borderRadius: 8, overflow: 'hidden' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 12.5 }}>
              <thead>
                <tr style={{ backgroundColor: '#f8fafc', borderBottom: '1px solid #e2e8f0', color: '#475569' }}>
                  <th style={{ padding: '10px 14px', textAlign: 'left', fontWeight: 800 }}>CRM Module</th>
                  <th style={{ padding: '10px 10px', textAlign: 'center' }}>View</th>
                  <th style={{ padding: '10px 10px', textAlign: 'center' }}>Create</th>
                  <th style={{ padding: '10px 10px', textAlign: 'center' }}>Edit</th>
                  <th style={{ padding: '10px 10px', textAlign: 'center' }}>Delete</th>
                  <th style={{ padding: '10px 10px', textAlign: 'center' }}>Approve</th>
                  <th style={{ padding: '10px 10px', textAlign: 'center' }}>Export</th>
                </tr>
              </thead>
              <tbody>
                {rbacModules.map(mod => {
                  const roleModPerms = safePermissions?.[selectedRole]?.[mod.id] || {};
                  return (
                    <tr key={mod.id} style={{ borderBottom: '1px solid #f1f5f9' }}>
                      <td style={{ padding: '10px 14px', fontWeight: 700, color: '#0f172a' }}>
                        {mod.name}
                      </td>
                      {mod.actions.map(actKey => {
                        const isAllowed = Boolean(roleModPerms[actKey] ?? (actKey === 'view'));
                        return (
                          <td key={actKey} style={{ textAlign: 'center', padding: '8px' }}>
                            <input
                              type="checkbox"
                              checked={isAllowed}
                              onChange={() => handleTogglePermission(mod.id, actKey)}
                              style={{ width: 16, height: 16, accentColor: '#2E6FA0', cursor: 'pointer' }}
                            />
                          </td>
                        );
                      })}
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB 2: LEAD STAGES */}
      {activeTab === 'stages' && (
        <div style={{ backgroundColor: '#ffffff', borderRadius: 12, border: '1px solid #e2e8f0', padding: '18px' }}>
          <div style={{ fontSize: 14, fontWeight: 800, color: '#0f172a', marginBottom: 4 }}>
            CRM Pipeline Stages (Standard 8 Stages)
          </div>
          <p style={{ fontSize: 12, color: '#64748b', margin: '0 0 14px' }}>
            These stages govern the progression of opportunities from initial inquiry to booked order.
          </p>

          <div style={{ display: 'flex', gap: 8, marginBottom: 14 }}>
            <input
              type="text"
              placeholder="Add custom pipeline stage..."
              value={newStageInput}
              onChange={e => setNewStageInput(e.target.value)}
              style={{ padding: '7px 12px', borderRadius: 7, border: '1px solid #cbd5e1', fontSize: 12.5, width: 280, outline: 'none' }}
            />
            <button
              type="button"
              onClick={handleAddStage}
              style={{ padding: '7px 14px', borderRadius: 7, border: 'none', backgroundColor: '#2E6FA0', color: '#ffffff', fontSize: 12, fontWeight: 700, cursor: 'pointer' }}
            >
              Add Stage
            </button>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: 10 }}>
            {leadStages.map((stage, idx) => (
              <div
                key={stage}
                style={{
                  padding: '10px 14px',
                  backgroundColor: '#f8fafc',
                  border: '1px solid #e2e8f0',
                  borderRadius: 8,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between'
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  <span style={{ fontSize: 11, fontWeight: 800, color: '#2E6FA0', backgroundColor: '#edf5fb', width: 22, height: 22, borderRadius: 99, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                    {idx + 1}
                  </span>
                  <span style={{ fontSize: 13, fontWeight: 700, color: '#0f172a' }}>{stage}</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* TAB 3: FOLLOW-UP TYPES */}
      {activeTab === 'followupTypes' && (
        <div style={{ backgroundColor: '#ffffff', borderRadius: 12, border: '1px solid #e2e8f0', padding: '18px' }}>
          <div style={{ fontSize: 14, fontWeight: 800, color: '#0f172a', marginBottom: 4 }}>
            Interaction & Follow-up Channels
          </div>
          <p style={{ fontSize: 12, color: '#64748b', margin: '0 0 14px' }}>
            Channels supported across sales activity tracking and scheduling.
          </p>

          <div style={{ display: 'flex', gap: 8, marginBottom: 14 }}>
            <input
              type="text"
              placeholder="Add new follow-up channel..."
              value={newTypeInput}
              onChange={e => setNewTypeInput(e.target.value)}
              style={{ padding: '7px 12px', borderRadius: 7, border: '1px solid #cbd5e1', fontSize: 12.5, width: 280, outline: 'none' }}
            />
            <button
              type="button"
              onClick={handleAddType}
              style={{ padding: '7px 14px', borderRadius: 7, border: 'none', backgroundColor: '#2E6FA0', color: '#ffffff', fontSize: 12, fontWeight: 700, cursor: 'pointer' }}
            >
              Add Channel
            </button>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: 10 }}>
            {followupTypesList.map(t => (
              <div key={t} style={{ padding: '10px 14px', backgroundColor: '#f8fafc', border: '1px solid #e2e8f0', borderRadius: 8, fontSize: 13, fontWeight: 700, color: '#0f172a' }}>
                {t}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* TAB 4: LEAD SOURCES */}
      {activeTab === 'sources' && (
        <div style={{ backgroundColor: '#ffffff', borderRadius: 12, border: '1px solid #e2e8f0', padding: '18px' }}>
          <div style={{ fontSize: 14, fontWeight: 800, color: '#0f172a', marginBottom: 4 }}>
            Inbound & Marketing Lead Sources
          </div>
          <p style={{ fontSize: 12, color: '#64748b', margin: '0 0 14px' }}>
            Origin of incoming inquiries for attribution and conversion ROI tracking.
          </p>

          <div style={{ display: 'flex', gap: 8, marginBottom: 14 }}>
            <input
              type="text"
              placeholder="Add new lead source..."
              value={newSourceInput}
              onChange={e => setNewSourceInput(e.target.value)}
              style={{ padding: '7px 12px', borderRadius: 7, border: '1px solid #cbd5e1', fontSize: 12.5, width: 280, outline: 'none' }}
            />
            <button
              type="button"
              onClick={handleAddSource}
              style={{ padding: '7px 14px', borderRadius: 7, border: 'none', backgroundColor: '#2E6FA0', color: '#ffffff', fontSize: 12, fontWeight: 700, cursor: 'pointer' }}
            >
              Add Source
            </button>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: 10 }}>
            {leadSourcesList.map(s => (
              <div key={s} style={{ padding: '10px 14px', backgroundColor: '#f8fafc', border: '1px solid #e2e8f0', borderRadius: 8, fontSize: 13, fontWeight: 700, color: '#0f172a' }}>
                {s}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* TAB 5: CUSTOMER CATEGORIES */}
      {activeTab === 'categories' && (
        <div style={{ backgroundColor: '#ffffff', borderRadius: 12, border: '1px solid #e2e8f0', padding: '18px' }}>
          <div style={{ fontSize: 14, fontWeight: 800, color: '#0f172a', marginBottom: 4 }}>
            Customer Industry Segments & Categories
          </div>
          <p style={{ fontSize: 12, color: '#64748b', margin: '0 0 14px' }}>
            Classification of enterprise clients for pricing rules and commercial terms.
          </p>

          <div style={{ display: 'flex', gap: 8, marginBottom: 14 }}>
            <input
              type="text"
              placeholder="Add new customer category..."
              value={newCategoryInput}
              onChange={e => setNewCategoryInput(e.target.value)}
              style={{ padding: '7px 12px', borderRadius: 7, border: '1px solid #cbd5e1', fontSize: 12.5, width: 280, outline: 'none' }}
            />
            <button
              type="button"
              onClick={handleAddCategory}
              style={{ padding: '7px 14px', borderRadius: 7, border: 'none', backgroundColor: '#2E6FA0', color: '#ffffff', fontSize: 12, fontWeight: 700, cursor: 'pointer' }}
            >
              Add Category
            </button>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: 10 }}>
            {customerCategoriesList.map(c => (
              <div key={c} style={{ padding: '10px 14px', backgroundColor: '#f8fafc', border: '1px solid #e2e8f0', borderRadius: 8, fontSize: 13, fontWeight: 700, color: '#0f172a' }}>
                {c}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* TAB 6: USERS & ROLES */}
      {activeTab === 'users' && (
        <div style={{ backgroundColor: '#ffffff', borderRadius: 12, border: '1px solid #e2e8f0', padding: '18px' }}>
          <div style={{ fontSize: 14, fontWeight: 800, color: '#0f172a', marginBottom: 12 }}>
            Registered CRM Personnel & Roles
          </div>

          <div style={{ border: '1px solid #e2e8f0', borderRadius: 8, overflow: 'hidden' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 12.5 }}>
              <thead>
                <tr style={{ backgroundColor: '#f8fafc', borderBottom: '1px solid #e2e8f0', color: '#64748b' }}>
                  <th style={{ padding: '10px 14px', textAlign: 'left' }}>User Name</th>
                  <th style={{ padding: '10px 14px', textAlign: 'left' }}>Email</th>
                  <th style={{ padding: '10px 14px', textAlign: 'left' }}>Role</th>
                  <th style={{ padding: '10px 14px', textAlign: 'left' }}>Territory</th>
                </tr>
              </thead>
              <tbody>
                {users.map(u => (
                  <tr key={u.id || u.email} style={{ borderBottom: '1px solid #f1f5f9' }}>
                    <td style={{ padding: '10px 14px', fontWeight: 700, color: '#0f172a' }}>{u.name}</td>
                    <td style={{ padding: '10px 14px', color: '#64748b' }}>{u.email}</td>
                    <td style={{ padding: '10px 14px' }}>
                      <span style={{ fontSize: 11, fontWeight: 800, padding: '2px 8px', borderRadius: 99, backgroundColor: '#edf5fb', color: '#2E6FA0' }}>
                        {u.roleLabel || u.role}
                      </span>
                    </td>
                    <td style={{ padding: '10px 14px', color: '#475569' }}>{u.area || 'All Areas'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB 7: TERRITORY AREAS */}
      {activeTab === 'areas' && (
        <div style={{ backgroundColor: '#ffffff', borderRadius: 12, border: '1px solid #e2e8f0', padding: '18px' }}>
          <div style={{ fontSize: 14, fontWeight: 800, color: '#0f172a', marginBottom: 12 }}>
            Industrial Territories & Automated Delegations
          </div>

          <div style={{ border: '1px solid #e2e8f0', borderRadius: 8, overflow: 'hidden' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 12.5 }}>
              <thead>
                <tr style={{ backgroundColor: '#f8fafc', borderBottom: '1px solid #e2e8f0', color: '#64748b' }}>
                  <th style={{ padding: '10px 14px', textAlign: 'left' }}>Territory Area</th>
                  <th style={{ padding: '10px 14px', textAlign: 'left' }}>Assigned Manager</th>
                  <th style={{ padding: '10px 14px', textAlign: 'left' }}>Primary Executive</th>
                </tr>
              </thead>
              <tbody>
                {areas.map(a => (
                  <tr key={a._id || a.id || a.area_name} style={{ borderBottom: '1px solid #f1f5f9' }}>
                    <td style={{ padding: '10px 14px', fontWeight: 700, color: '#0f172a' }}>{a.area_name || a.areaName || a.name}</td>
                    <td style={{ padding: '10px 14px', color: '#475569' }}>{a.assignedManager}</td>
                    <td style={{ padding: '10px 14px', fontWeight: 600, color: '#059669' }}>{a.assignedExecutive}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

    </div>
  );
};

export default CrmSettings;
