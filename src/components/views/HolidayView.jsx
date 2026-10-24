import React, { useState, useMemo } from 'react';
import { 
  Calendar, 
  Plus, 
  Search, 
  Filter, 
  CheckCircle2, 
  Clock, 
  ArrowRight, 
  Trash2, 
  Edit3, 
  AlertCircle, 
  ShieldCheck, 
  GitBranch, 
  Moon, 
  Sun, 
  Check, 
  X,
  ChevronDown,
  CalendarPlus,
  Sparkles,
  Layers,
  Info
} from 'lucide-react';
import { INITIAL_HOLIDAYS } from '../../data/mockTasks.js';

export const HolidayView = () => {
  const [holidays, setHolidays] = useState(INITIAL_HOLIDAYS);
  const [showAddModal, setShowAddModal] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedScope, setSelectedScope] = useState('All');
  
  // Weekly off state
  const [weeklySchedule, setWeeklySchedule] = useState([
    { day: 'Monday', short: 'MON', isOff: false, note: 'Regular 9h Shift (09:00 - 18:00)' },
    { day: 'Tuesday', short: 'TUE', isOff: false, note: 'Regular 9h Shift (09:00 - 18:00)' },
    { day: 'Wednesday', short: 'WED', isOff: false, note: 'Regular 9h Shift (09:00 - 18:00)' },
    { day: 'Thursday', short: 'THU', isOff: false, note: 'Regular 9h Shift (09:00 - 18:00)' },
    { day: 'Friday', short: 'FRI', isOff: false, note: 'Regular 9h Shift (09:00 - 18:00)' },
    { day: 'Saturday', short: 'SAT', isOff: true, note: '2nd & 4th Saturday Off' },
    { day: 'Sunday', short: 'SUN', isOff: true, note: 'Standard Weekly Off' },
  ]);

  // Add form fields
  const [date, setDate] = useState('');
  const [name, setName] = useState('');
  const [scope, setScope] = useState('Overall');
  const [taskRule, setTaskRule] = useState('Move to Next Working Day');

  // Toggle Day Off
  const toggleDayOff = (dayName) => {
    setWeeklySchedule((prev) =>
      prev.map((d) => (d.day === dayName ? { ...d, isOff: !d.isOff } : d))
    );
  };

  // Handle Add Holiday
  const handleAddHoliday = (e) => {
    e.preventDefault();
    if (!date || !name.trim()) return;

    const newHol = {
      id: `hol-${Date.now()}`,
      holidayDate: date,
      holidayName: name.trim(),
      scope,
      taskRule,
    };

    setHolidays([newHol, ...holidays]);
    setDate('');
    setName('');
    setScope('Overall');
    setTaskRule('Move to Next Working Day');
    setShowAddModal(false);
  };

  // Handle Delete Holiday
  const handleDeleteHoliday = (id) => {
    setHolidays((prev) => prev.filter((h) => h.id !== id));
  };

  // Filtered Holidays
  const filteredHolidays = useMemo(() => {
    return holidays.filter((h) => {
      const matchesSearch = 
        h.holidayName.toLowerCase().includes(searchQuery.toLowerCase()) ||
        h.holidayDate.includes(searchQuery);
      const matchesScope = selectedScope === 'All' || h.scope === selectedScope;
      return matchesSearch && matchesScope;
    });
  }, [holidays, searchQuery, selectedScope]);

  // Format Date Nicely (e.g. 15 Aug, 2026)
  const formatHolidayDate = (dateStr) => {
    if (!dateStr) return '';
    try {
      const parts = dateStr.split('-');
      if (parts.length === 3) {
        const d = new Date(parts[0], parts[1] - 1, parts[2]);
        return {
          formatted: d.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' }),
          weekday: d.toLocaleDateString('en-GB', { weekday: 'long' }),
        };
      }
    } catch {
      // fallback
    }
    return { formatted: dateStr, weekday: 'Working Schedule' };
  };

  const workingDaysCount = weeklySchedule.filter((d) => !d.isOff).length;
  const offDaysCount = weeklySchedule.filter((d) => d.isOff).length;

  return (
    <div className="holiday-page-container">
      {/* 1. Task Date Revision Rule Engine (Landify Light Enterprise Card) */}
      <div className="landify-card rule-engine-card">
        {/* Top Header */}
        <div className="rule-engine-header">
          <div className="rule-engine-title-wrap">
            <div className="rule-engine-icon-box">
              <GitBranch size={20} className="rule-engine-icon" />
            </div>
            <div>
              <div className="title-row-badges">
                <h2 className="rule-engine-title">Task Date Revision Rule Engine</h2>
                <span className="engine-status-pill">
                  <span className="status-dot-green"></span>
                  Active Policy Engine
                </span>
              </div>
              <p className="rule-engine-desc">
                Automated business logic verifying scheduled task dates against organization non-working days and official holiday calendar.
              </p>
            </div>
          </div>
          <div className="rule-engine-badges-right">
            <div className="rule-engine-sop-badge">
              <ShieldCheck size={14} />
              <span>SOP §21 Standard</span>
            </div>
          </div>
        </div>

        {/* Pipeline Architecture Track */}
        <div className="rule-pipeline-track">
          {/* Step 1 */}
          <div className="pipeline-step-node node-step-1">
            <div className="node-step-header">
              <span className="node-num-pill pill-blue">01</span>
              <span className="node-tag">Input Trigger</span>
            </div>
            <div className="node-content-row">
              <div className="node-icon-circle icon-blue">
                <Calendar size={16} />
              </div>
              <div>
                <h4 className="node-title">Task Scheduled</h4>
                <p className="node-subtext">Due date assigned by user or recurring schedule.</p>
              </div>
            </div>
          </div>

          <div className="pipeline-arrow-connector">
            <div className="connector-circle">
              <ArrowRight size={14} />
            </div>
          </div>

          {/* Step 2 */}
          <div className="pipeline-step-node node-step-2">
            <div className="node-step-header">
              <span className="node-num-pill pill-purple">02</span>
              <span className="node-tag">Schedule Scan</span>
            </div>
            <div className="node-content-row">
              <div className="node-icon-circle icon-purple">
                <Sun size={16} />
              </div>
              <div>
                <h4 className="node-title">Check Weekly Off</h4>
                <p className="node-subtext">Cross-checks 7-day organization shift ledger.</p>
              </div>
            </div>
          </div>

          <div className="pipeline-arrow-connector">
            <div className="connector-circle">
              <ArrowRight size={14} />
            </div>
          </div>

          {/* Step 3 */}
          <div className="pipeline-step-node node-step-3">
            <div className="node-step-header">
              <span className="node-num-pill pill-amber">03</span>
              <span className="node-tag">Holiday Scan</span>
            </div>
            <div className="node-content-row">
              <div className="node-icon-circle icon-amber">
                <AlertCircle size={16} />
              </div>
              <div>
                <h4 className="node-title">Holiday Ledger</h4>
                <p className="node-subtext">Scans gazetted and company recognized holidays.</p>
              </div>
            </div>
          </div>

          <div className="pipeline-arrow-connector">
            <div className="connector-circle">
              <ArrowRight size={14} />
            </div>
          </div>

          {/* Step 4: Decision Node */}
          <div className="pipeline-step-node node-decision-card">
            <div className="node-step-header">
              <span className="node-num-pill pill-indigo">04</span>
              <span className="node-tag tag-indigo">Resolution Engine</span>
            </div>
            <h4 className="node-title decision-title">Working Day Decision</h4>
            <div className="decision-routes">
              <div className="decision-route route-yes">
                <Check size={13} className="route-icon" />
                <span><strong>Yes:</strong> Keep Scheduled SLA</span>
              </div>
              <div className="decision-route route-no">
                <Clock size={13} className="route-icon" />
                <span><strong>No:</strong> Auto-Shift to Next Working Day</span>
              </div>
            </div>
          </div>
        </div>

        {/* Bottom Rule Engine Footer Strip */}
        <div className="rule-engine-footer">
          <div className="footer-rules-list">
            <span className="footer-rule-item">
              <span className="footer-rule-bullet">●</span>
              <strong>Default Rollover:</strong> Next Working Day
            </span>
            <span className="footer-rule-sep">•</span>
            <span className="footer-rule-item">
              <span className="footer-rule-bullet">●</span>
              <strong>SLA Penalty:</strong> 0% on holiday collision
            </span>
            <span className="footer-rule-sep">•</span>
            <span className="footer-rule-item">
              <span className="footer-rule-bullet">●</span>
              <strong>Audit Tracking:</strong> Automated revision history
            </span>
          </div>
          <span className="footer-version-tag">Engine v2.4 (Active)</span>
        </div>
      </div>

      {/* 2. Organization Weekly Off Schedule */}
      <div className="landify-card weekly-off-section">
        <div className="weekly-card-header">
          <div>
            <h3 className="section-title">Organization Weekly Off Schedule</h3>
            <p className="section-subtitle">
              Default non-working days for task SLA calculations, turnaround metrics, and doer scoring.
            </p>
          </div>
          <div className="weekly-summary-pills">
            <span className="summary-pill green">
              <Sun size={13} />
              {workingDaysCount} Working Days
            </span>
            <span className="summary-pill blue">
              <Moon size={13} />
              {offDaysCount} Off Days
            </span>
          </div>
        </div>

        <div className="days-cards-grid">
          {weeklySchedule.map((d) => (
            <div 
              key={d.day} 
              className={`day-card-item ${d.isOff ? 'is-off' : 'is-working'}`}
              onClick={() => toggleDayOff(d.day)}
              title={`Click to toggle ${d.day} status`}
            >
              <div className="day-card-top">
                <span className="day-short-code">{d.short}</span>
                <span className={`day-status-chip ${d.isOff ? 'chip-off' : 'chip-working'}`}>
                  {d.isOff ? 'Weekly Off' : 'Working Day'}
                </span>
              </div>
              <h5 className="day-full-name">{d.day}</h5>
              <p className="day-note-text">{d.note}</p>
              <div className="day-card-footer">
                <span className="toggle-hint-text">
                  {d.isOff ? 'Click to set Working' : 'Click to set Off'}
                </span>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* 3. Official Holiday Calendar Table */}
      <div className="landify-card holiday-table-card">
        <div className="holiday-header-flex">
          <div className="holiday-title-box">
            <div className="flex-title-row">
              <h3 className="section-title">Official Holiday Calendar</h3>
              <span className="landify-count-badge">
                {filteredHolidays.length} Configured
              </span>
            </div>
            <p className="section-subtitle">
              Company recognized dates where task collision rules are automatically enforced.
            </p>
          </div>

          {/* Search, Filter & Add Action */}
          <div className="holiday-actions-row">
            <div className="holiday-search-box">
              <Search size={15} className="search-icon-muted" />
              <input
                type="text"
                placeholder="Search holiday name..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="holiday-search-input"
              />
              {searchQuery && (
                <button 
                  type="button" 
                  className="clear-search-btn"
                  onClick={() => setSearchQuery('')}
                >
                  <X size={13} />
                </button>
              )}
            </div>

            <select
              className="holiday-scope-dropdown"
              value={selectedScope}
              onChange={(e) => setSelectedScope(e.target.value)}
            >
              <option value="All">All Scopes</option>
              <option value="Overall">Overall Organization</option>
              <option value="Operations">Operations Only</option>
              <option value="Sales">Sales Department</option>
            </select>

            <button 
              type="button" 
              className="btn-landify-primary"
              onClick={() => setShowAddModal(true)}
            >
              <Plus size={15} />
              <span>Add Holiday</span>
            </button>
          </div>
        </div>

        {/* Holiday Data Table */}
        <div className="table-responsive">
          <table className="landify-data-table">
            <thead>
              <tr>
                <th style={{ width: '180px' }}>Holiday Date</th>
                <th>Occasion / Holiday Name</th>
                <th>Applicable Scope</th>
                <th>Task Collision Business Rule</th>
                <th style={{ width: '120px' }}>Status</th>
                <th style={{ width: '60px', textAlign: 'center' }}>Action</th>
              </tr>
            </thead>
            <tbody>
              {filteredHolidays.length === 0 ? (
                <tr>
                  <td colSpan={6} className="empty-row-cell">
                    <p>No holidays found matching the current search or scope filter.</p>
                  </td>
                </tr>
              ) : (
                filteredHolidays.map((hol) => {
                  const dateInfo = formatHolidayDate(hol.holidayDate);
                  return (
                    <tr key={hol.id} className="landify-tr">
                      {/* Date with Calendar Badge */}
                      <td>
                        <div className="holiday-date-cell">
                          <div className="holiday-cal-icon">
                            <Calendar size={15} />
                          </div>
                          <div className="date-text-wrap">
                            <span className="holiday-date-bold">{dateInfo.formatted}</span>
                            <span className="holiday-weekday-sub">{dateInfo.weekday}</span>
                          </div>
                        </div>
                      </td>

                      {/* Holiday Name */}
                      <td>
                        <span className="holiday-name-bold">{hol.holidayName}</span>
                      </td>

                      {/* Scope Badge */}
                      <td>
                        <span className="scope-pill-badge">
                          {hol.scope}
                        </span>
                      </td>

                      {/* Business Rule */}
                      <td>
                        <span className={`rule-pill-badge ${
                          hol.taskRule.includes('Next Working') 
                            ? 'rule-next-day' 
                            : hol.taskRule.includes('Before') 
                            ? 'rule-before' 
                            : 'rule-skip'
                        }`}>
                          <Clock size={12} />
                          {hol.taskRule}
                        </span>
                      </td>

                      {/* Status */}
                      <td>
                        <span className="landify-pill-status pill-completed">
                          Active Rule
                        </span>
                      </td>

                      {/* Actions */}
                      <td style={{ textAlign: 'center' }}>
                        <button
                          type="button"
                          className="btn-trash-action"
                          title={`Delete ${hol.holidayName}`}
                          onClick={() => handleDeleteHoliday(hol.id)}
                        >
                          <Trash2 size={15} />
                        </button>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Add Holiday Modal (Professional Landify Form) */}
      {showAddModal && (
        <div className="modal-backdrop-fixed" onClick={() => setShowAddModal(false)}>
          <div className="landify-modal-card" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header-row">
              <div className="modal-header-content">
                <div className="modal-header-icon-box">
                  <CalendarPlus size={20} className="modal-icon-blue" />
                </div>
                <div>
                  <h3 className="modal-title-bold">Add Company Holiday</h3>
                  <p className="modal-sub-text">Define a non-working date and configure automated SLA revision.</p>
                </div>
              </div>
              <button 
                type="button" 
                className="modal-close-btn"
                onClick={() => setShowAddModal(false)}
                title="Close modal"
              >
                <X size={18} />
              </button>
            </div>

            <form onSubmit={handleAddHoliday} className="holiday-modal-form">
              {/* Holiday Date */}
              <div className="form-group-field">
                <label className="field-label">
                  Holiday Date <span className="required-star">*</span>
                </label>
                <div className="input-with-icon-wrap">
                  <Calendar size={16} className="input-prefix-icon" />
                  <input
                    type="date"
                    required
                    value={date}
                    onChange={(e) => setDate(e.target.value)}
                    className="field-input has-prefix-icon"
                  />
                </div>
              </div>

              {/* Occasion / Name */}
              <div className="form-group-field">
                <label className="field-label">
                  Holiday Occasion / Name <span className="required-star">*</span>
                </label>
                <div className="input-with-icon-wrap">
                  <Sparkles size={16} className="input-prefix-icon" />
                  <input
                    type="text"
                    required
                    placeholder="e.g. Republic Day or Factory Annual Maintenance"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    className="field-input has-prefix-icon"
                  />
                </div>
              </div>

              {/* Scope & Rule Duo */}
              <div className="form-row-duo">
                <div className="form-group-field">
                  <label className="field-label">Applicable Scope</label>
                  <div className="input-with-icon-wrap select-wrap">
                    <Layers size={16} className="input-prefix-icon" />
                    <select
                      value={scope}
                      onChange={(e) => setScope(e.target.value)}
                      className="field-select has-prefix-icon"
                    >
                      <option value="Overall">Overall Organization</option>
                      <option value="Operations">Operations Only</option>
                      <option value="Sales">Sales Department</option>
                    </select>
                    <ChevronDown size={14} className="select-chevron-icon" />
                  </div>
                </div>

                <div className="form-group-field">
                  <label className="field-label">Task Collision Policy</label>
                  <div className="input-with-icon-wrap select-wrap">
                    <Clock size={16} className="input-prefix-icon" />
                    <select
                      value={taskRule}
                      onChange={(e) => setTaskRule(e.target.value)}
                      className="field-select has-prefix-icon"
                    >
                      <option value="Move to Next Working Day">Move to Next Working Day (Recommended)</option>
                      <option value="Execute Before Holiday">Execute Before Holiday</option>
                      <option value="Skip Execution">Skip Execution</option>
                    </select>
                    <ChevronDown size={14} className="select-chevron-icon" />
                  </div>
                </div>
              </div>

              {/* SOP Policy Recommendation Note */}
              <div className="form-policy-note">
                <Info size={15} className="policy-note-icon" />
                <p className="policy-note-text">
                  <strong>SOP §21 Policy:</strong> Scheduled tasks falling on this holiday will automatically shift forward to the next working day without SLA or score penalty.
                </p>
              </div>

              {/* Action Buttons */}
              <div className="modal-actions-bar">
                <button
                  type="button"
                  className="btn-form-cancel"
                  onClick={() => setShowAddModal(false)}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="btn-form-submit"
                >
                  <Check size={16} />
                  <span>Save Holiday Rule</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
