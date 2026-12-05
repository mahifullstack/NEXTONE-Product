import React, { useState } from 'react';
import { 
  Users, 
  Plus, 
  Filter, 
  Search, 
  Kanban, 
  Table as TableIcon, 
  MapPin, 
  Phone, 
  Mail, 
  Calendar, 
  FileText, 
  ChevronRight, 
  ArrowUpDown,
  Building2,
  ExternalLink
} from 'lucide-react';
import { PIPELINE_STAGES, CRM_USERS, INITIAL_AREAS } from '../../data/mockCrmData.js';

export const LeadsView = ({
  leads = [],
  currentUser,
  onOpenCreateLead,
  onOpenLeadDetail,
  onScheduleFollowup,
  onCreateQuotation,
  onUpdateLeadStage,
  onAssignLead
}) => {
  const [viewMode, setViewMode] = useState('table'); // 'table' or 'kanban'
  const [stageFilter, setStageFilter] = useState('All');
  const [ownerFilter, setOwnerFilter] = useState(
    currentUser?.role === 'sales_executive' ? currentUser.id : 'All'
  );
  const [areaFilter, setAreaFilter] = useState('All');
  const [localSearch, setLocalSearch] = useState('');

  const formatINR = (val) => {
    return new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: 'INR',
      maximumFractionDigits: 0,
    }).format(val || 0);
  };

  const filteredLeads = leads.filter((lead) => {
    if (stageFilter !== 'All' && lead.stage !== stageFilter) return false;
    if (ownerFilter !== 'All' && lead.ownerId !== ownerFilter) return false;
    if (areaFilter !== 'All' && !lead.area?.toLowerCase().includes(areaFilter.toLowerCase())) return false;
    if (localSearch.trim()) {
      const q = localSearch.toLowerCase();
      return (
        lead.company?.toLowerCase().includes(q) ||
        lead.contactPerson1?.toLowerCase().includes(q) ||
        lead.city?.toLowerCase().includes(q) ||
        lead.area?.toLowerCase().includes(q) ||
        lead.productRequirement?.toLowerCase().includes(q) ||
        lead.id?.toLowerCase().includes(q)
      );
    }
    return true;
  });

  const totalFilteredValue = filteredLeads.reduce((sum, l) => sum + (Number(l.estimatedValue) || 0), 0);

  return (
    <div className="leads-view-container">
      {/* View Header & Action Bar */}
      <div className="view-header-row">
        <div>
          <h2 className="view-page-title">CRM Leads &amp; Pipeline Management</h2>
          <p className="view-page-subtitle">
            Create, assign, qualify, and advance potential customers across the pipeline
          </p>
        </div>

        <div className="view-header-buttons">
          <div className="view-switcher-toggle">
            <button
              type="button"
              className={`switcher-btn ${viewMode === 'table' ? 'active' : ''}`}
              onClick={() => setViewMode('table')}
              title="Table View"
            >
              <TableIcon size={16} /> Table
            </button>
            <button
              type="button"
              className={`switcher-btn ${viewMode === 'kanban' ? 'active' : ''}`}
              onClick={() => setViewMode('kanban')}
              title="Kanban Board View"
            >
              <Kanban size={16} /> Pipeline Kanban
            </button>
          </div>

          <button
            type="button"
            className="btn-create-lead-primary"
            onClick={onOpenCreateLead}
          >
            <Plus size={16} /> Add New Lead
          </button>
        </div>
      </div>

      {/* Filter and Search Bar */}
      <div className="leads-filter-toolbar">
        <div className="search-box-wrap">
          <Search size={16} className="search-icon" />
          <input
            type="text"
            className="filter-search-input"
            placeholder="Search company, contact, requirement..."
            value={localSearch}
            onChange={(e) => setLocalSearch(e.target.value)}
          />
        </div>

        <div className="filter-dropdowns-row">
          <div className="filter-item">
            <label>Stage:</label>
            <select
              value={stageFilter}
              onChange={(e) => setStageFilter(e.target.value)}
              className="filter-select"
            >
              <option value="All">All Stages ({leads.length})</option>
              {PIPELINE_STAGES.map((s) => (
                <option key={s} value={s}>{s}</option>
              ))}
            </select>
          </div>

          <div className="filter-item">
            <label>Owner:</label>
            <select
              value={ownerFilter}
              onChange={(e) => setOwnerFilter(e.target.value)}
              className="filter-select"
            >
              <option value="All">All Owners</option>
              {CRM_USERS.map((u) => (
                <option key={u.id} value={u.id}>{u.name} ({u.roleLabel})</option>
              ))}
            </select>
          </div>

          <div className="filter-item">
            <label>Area:</label>
            <select
              value={areaFilter}
              onChange={(e) => setAreaFilter(e.target.value)}
              className="filter-select"
            >
              <option value="All">All Areas</option>
              {INITIAL_AREAS.map((a) => (
                <option key={a.id} value={a.state}>{a.name}</option>
              ))}
            </select>
          </div>
        </div>

        <div className="filtered-metric-badge">
          <span>{filteredLeads.length} Leads</span>
          <span className="dot">•</span>
          <span className="font-semibold text-emerald-700">{formatINR(totalFilteredValue)}</span>
        </div>
      </div>

      {/* VIEW MODE 1: INTERACTIVE TABLE */}
      {viewMode === 'table' ? (
        <div className="leads-table-wrapper">
          <table className="landify-table leads-table">
            <thead>
              <tr>
                <th>Lead ID / Company</th>
                <th>Contact Persons</th>
                <th>Area / Region</th>
                <th>Product Requirement</th>
                <th>Estimated Value</th>
                <th>Stage</th>
                <th>Lead Owner</th>
                <th>Next Follow-up</th>
                <th className="text-right">Actions</th>
              </tr>
            </thead>
            <tbody>
              {filteredLeads.length === 0 ? (
                <tr>
                  <td colSpan={9} className="text-center py-8 text-slate-500">
                    No leads match the current filters.
                  </td>
                </tr>
              ) : (
                filteredLeads.map((lead) => (
                  <tr key={lead.id} className="lead-table-row">
                    <td>
                      <div className="font-mono text-xs text-blue-600 font-semibold">{lead.id}</div>
                      <button
                        type="button"
                        className="company-link-btn"
                        onClick={() => onOpenLeadDetail(lead)}
                      >
                        {lead.company}
                      </button>
                    </td>

                    <td>
                      <div className="text-sm font-medium text-slate-800">{lead.contactPerson1}</div>
                      <div className="text-xs text-slate-500">{lead.mobile}</div>
                    </td>

                    <td>
                      <div className="text-sm text-slate-700">{lead.city}</div>
                      <div className="text-xs text-slate-500">{lead.area}</div>
                    </td>

                    <td className="max-w-xs text-xs text-slate-700">
                      <div className="truncate-two-lines" title={lead.productRequirement}>
                        {lead.productRequirement}
                      </div>
                    </td>

                    <td className="font-bold text-slate-900">
                      {formatINR(lead.estimatedValue)}
                    </td>

                    <td>
                      <select
                        className={`stage-select-pill ${lead.stage.toLowerCase().replace(/[^a-z0-9]/g, '-')}`}
                        value={lead.stage}
                        onChange={(e) => onUpdateLeadStage && onUpdateLeadStage(lead.id, e.target.value)}
                      >
                        {PIPELINE_STAGES.map((s) => (
                          <option key={s} value={s}>{s}</option>
                        ))}
                      </select>
                    </td>

                    <td>
                      {currentUser?.role === 'admin' || currentUser?.role === 'sales_manager' ? (
                        <select
                          className="owner-select-pill"
                          value={lead.ownerId}
                          onChange={(e) => onAssignLead && onAssignLead(lead.id, e.target.value)}
                        >
                          {CRM_USERS.map((u) => (
                            <option key={u.id} value={u.id}>{u.name}</option>
                          ))}
                        </select>
                      ) : (
                        <span className="owner-badge">{lead.ownerName}</span>
                      )}
                    </td>

                    <td>
                      <div className="text-xs font-semibold text-slate-800">
                        {lead.nextFollowupDate || 'None'}
                      </div>
                      <div className="text-xs text-slate-500 truncate max-w-[140px]">
                        {lead.plannedCall}
                      </div>
                    </td>

                    <td>
                      <div className="table-actions-group">
                        <button
                          type="button"
                          className="btn-action-icon"
                          title="Schedule Follow-up"
                          onClick={() => onScheduleFollowup(lead)}
                        >
                          <Calendar size={14} className="text-blue-600" />
                        </button>
                        <button
                          type="button"
                          className="btn-action-icon"
                          title="Create Quotation"
                          onClick={() => onCreateQuotation(lead)}
                        >
                          <FileText size={14} className="text-emerald-600" />
                        </button>
                        <button
                          type="button"
                          className="btn-action-details"
                          onClick={() => onOpenLeadDetail(lead)}
                        >
                          Details
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      ) : (
        /* VIEW MODE 2: KANBAN BOARD */
        <div className="kanban-board-container">
          <div className="kanban-columns-scroll">
            {PIPELINE_STAGES.slice(0, 10).map((stage) => {
              const stageLeads = filteredLeads.filter((l) => l.stage === stage);
              return (
                <div key={stage} className="kanban-column">
                  <div className="kanban-column-header">
                    <span className="kanban-stage-title">{stage}</span>
                    <span className="kanban-badge">{stageLeads.length}</span>
                  </div>

                  <div className="kanban-cards-stack">
                    {stageLeads.map((lead) => (
                      <div key={lead.id} className="kanban-lead-card">
                        <div className="kanban-card-top">
                          <span className="kanban-lead-id">{lead.id}</span>
                          <span className="kanban-owner">{lead.ownerName?.split(' ')[0]}</span>
                        </div>

                        <h4 
                          className="kanban-company-title"
                          onClick={() => onOpenLeadDetail(lead)}
                        >
                          {lead.company}
                        </h4>

                        <p className="kanban-requirement">{lead.productRequirement}</p>

                        <div className="kanban-val-row">
                          <span className="kanban-val">{formatINR(lead.estimatedValue)}</span>
                          <span className="kanban-location">{lead.city}</span>
                        </div>

                        <div className="kanban-card-actions">
                          <button
                            type="button"
                            className="btn-kanban-action"
                            onClick={() => onOpenLeadDetail(lead)}
                          >
                            Details
                          </button>
                          <button
                            type="button"
                            className="btn-kanban-action primary"
                            onClick={() => onScheduleFollowup(lead)}
                          >
                            Follow-up
                          </button>
                        </div>
                      </div>
                    ))}
                    {stageLeads.length === 0 && (
                      <div className="kanban-empty-column">No leads in this stage</div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
};
