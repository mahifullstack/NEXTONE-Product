import React, { useState } from 'react';
import { 
  Calendar, 
  Plus, 
  Trash2, 
  Tag, 
  CalendarOff, 
  Check, 
  X, 
  Sparkles, 
  Repeat, 
  ArrowRightCircle, 
  RefreshCw,
  Info,
  ShieldAlert,
  Layers,
  Clock
} from 'lucide-react';

const BRAND = '#2E6FA0';

export const HolidayTable = ({ 
  holidays = [], 
  onAddHoliday, 
  onDeleteHoliday, 
  isAdmin = false,
  selectedYear = 2026,
  onYearChange,
  isLoading = false,
  onRefresh
}) => {
  const [isAdding, setIsAdding] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [confirmDeleteId, setConfirmDeleteId] = useState(null);
  const [deletingId, setDeletingId] = useState(null);

  // Form states
  const [newDate, setNewDate] = useState('');
  const [newName, setNewName] = useState('');
  const [holidayType, setHolidayType] = useState('FIXED_YEARLY'); // 'FIXED_YEARLY' | 'ONE_TIME'
  const [taskRule, setTaskRule] = useState('move_to_next_working_day');
  const [scope, setScope] = useState('organization');
  const [description, setDescription] = useState('');
  const [categoryType, setCategoryType] = useState('National Holiday');

  const availableYears = [selectedYear - 1, selectedYear, selectedYear + 1, selectedYear + 2].filter(
    (yr, idx, arr) => arr.indexOf(yr) === idx
  );

  const handleOpenAdd = () => {
    // Pre-fill date with current selected year
    const today = new Date();
    const mm = String(today.getMonth() + 1).padStart(2, '0');
    const dd = String(today.getDate()).padStart(2, '0');
    setNewDate(`${selectedYear}-${mm}-${dd}`);
    setIsAdding(true);
  };

  const handleAdd = async (e) => {
    e.preventDefault();
    if (!newDate || !newName.trim() || submitting) return;

    try {
      setSubmitting(true);
      if (onAddHoliday) {
        await onAddHoliday({
          date: newDate,
          name: newName.trim(),
          holidayName: newName.trim(),
          holidayType,
          taskRule,
          scope,
          type: categoryType,
          description: description.trim()
        });
      }

      setNewName('');
      setDescription('');
      setIsAdding(false);
    } catch (err) {
      console.error('Error adding holiday:', err);
    } finally {
      setSubmitting(false);
    }
  };

  const getDayName = (dateStr) => {
    try {
      if (!dateStr) return '';
      const parts = dateStr.split('-');
      if (parts.length === 3) {
        const d = new Date(parseInt(parts[0]), parseInt(parts[1]) - 1, parseInt(parts[2]));
        return d.toLocaleDateString('en-US', { weekday: 'long' });
      }
      const d = new Date(dateStr);
      return d.toLocaleDateString('en-US', { weekday: 'long' });
    } catch {
      return '';
    }
  };

  const formatDisplayDate = (dateStr) => {
    try {
      if (!dateStr) return '';
      const parts = dateStr.split('-');
      if (parts.length === 3) {
        const d = new Date(parseInt(parts[0]), parseInt(parts[1]) - 1, parseInt(parts[2]));
        return d.toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' });
      }
      const d = new Date(dateStr);
      return d.toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' });
    } catch {
      return dateStr;
    }
  };

  const getTaskRuleLabel = (rule) => {
    switch (rule) {
      case 'move_to_next_working_day':
        return { label: 'Next Working Day', icon: ArrowRightCircle, color: '#16a34a', bg: '#f0fdf4', border: '#bbf7d0' };
      case 'remain':
        return { label: 'Remain on Date', icon: Clock, color: '#d97706', bg: '#fffbeb', border: '#fde68a' };
      case 'revise_as_configured':
        return { label: 'Custom Revision', icon: Layers, color: '#7c3aed', bg: '#faf5ff', border: '#e9d5ff' };
      default:
        return { label: 'Next Working Day', icon: ArrowRightCircle, color: '#16a34a', bg: '#f0fdf4', border: '#bbf7d0' };
    }
  };

  const getCategoryBadge = (type) => {
    const t = (type || 'Corporate Off').toLowerCase();
    if (t.includes('national')) {
      return { bg: '#fffbeb', color: '#b45309', border: '#fde68a', dot: '#f59e0b' };
    }
    if (t.includes('festival')) {
      return { bg: '#faf5ff', color: '#7e22ce', border: '#e9d5ff', dot: '#a855f7' };
    }
    if (t.includes('emergency')) {
      return { bg: '#fef2f2', color: '#dc2626', border: '#fecaca', dot: '#ef4444' };
    }
    return { bg: '#eff6ff', color: '#1d4ed8', border: '#bfdbfe', dot: '#3b82f6' };
  };

  return (
    <div style={{
      background: '#ffffff',
      borderRadius: 16,
      border: '1.5px solid #e0edf5',
      boxShadow: '0 2px 10px rgba(46,111,160,0.06)',
      overflow: 'hidden'
    }}>
      {/* Card Header */}
      <div style={{
        padding: '16px 20px',
        borderBottom: '1.5px solid #e0edf5',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        flexWrap: 'wrap',
        gap: 14,
        background: '#f8fbfe'
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          <div style={{
            width: 40,
            height: 40,
            borderRadius: 11,
            background: '#eef5fa',
            border: '1px solid #deeaf4',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            color: BRAND
          }}>
            <CalendarOff size={22} />
          </div>
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
              <h3 style={{ fontSize: 16, fontWeight: 800, color: '#0d2137', margin: 0 }}>
                Corporate Holiday Calendar ({selectedYear})
              </h3>
              <span style={{
                fontSize: 11.5,
                fontWeight: 700,
                padding: '2px 9px',
                borderRadius: 99,
                background: '#eef5fa',
                color: BRAND,
                border: '1px solid #deeaf4'
              }}>
                {holidays.length} {holidays.length === 1 ? 'Holiday' : 'Holidays'}
              </span>
              {isLoading && (
                <span style={{ fontSize: 11.5, color: '#5a7d96', display: 'flex', alignItems: 'center', gap: 4 }}>
                  <RefreshCw size={12} className="spin" /> Syncing...
                </span>
              )}
            </div>
            <p style={{ fontSize: 12.5, color: '#5a7d96', margin: '3px 0 0 0' }}>
              Tasks falling on these dates shift according to task rules (auto-includes recurring yearly holidays)
            </p>
          </div>
        </div>

        {/* Right Controls: Year Selector & Add Button */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
          {/* Year Pills */}
          <div style={{
            display: 'flex',
            alignItems: 'center',
            background: '#ffffff',
            border: '1.5px solid #d4e3ee',
            borderRadius: 10,
            padding: '2px',
            gap: 2
          }}>
            {availableYears.map((yr) => {
              const isActive = yr === Number(selectedYear);
              return (
                <button
                  key={yr}
                  type="button"
                  onClick={() => onYearChange && onYearChange(yr)}
                  style={{
                    border: 'none',
                    background: isActive ? BRAND : 'transparent',
                    color: isActive ? '#ffffff' : '#5a7d96',
                    fontWeight: isActive ? 800 : 600,
                    fontSize: 12,
                    padding: '5px 11px',
                    borderRadius: 8,
                    cursor: 'pointer',
                    transition: 'all 0.15s ease'
                  }}
                >
                  {yr}
                </button>
              );
            })}
          </div>

          {onRefresh && (
            <button
              type="button"
              onClick={onRefresh}
              title="Refresh holidays from backend"
              style={{
                width: 34,
                height: 34,
                borderRadius: 8,
                border: '1.5px solid #d4e3ee',
                background: '#ffffff',
                color: '#5a7d96',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                cursor: 'pointer',
                transition: 'all 0.15s ease'
              }}
              onMouseEnter={(e) => {
                e.currentTarget.style.color = BRAND;
                e.currentTarget.style.borderColor = BRAND;
              }}
              onMouseLeave={(e) => {
                e.currentTarget.style.color = '#5a7d96';
                e.currentTarget.style.borderColor = '#d4e3ee';
              }}
            >
              <RefreshCw size={14} className={isLoading ? 'spin' : ''} />
            </button>
          )}

          {isAdmin && (
            <button
              type="button"
              onClick={() => (isAdding ? setIsAdding(false) : handleOpenAdd())}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: 6,
                padding: '7px 15px',
                background: isAdding ? '#f1f5f9' : BRAND,
                color: isAdding ? '#475569' : '#ffffff',
                border: isAdding ? '1px solid #cbd5e1' : 'none',
                borderRadius: 8,
                fontSize: 12.5,
                fontWeight: 700,
                cursor: 'pointer',
                boxShadow: isAdding ? 'none' : '0 2px 6px rgba(46,111,160,0.25)',
                transition: 'all 0.15s ease'
              }}
            >
              {isAdding ? (
                <>
                  <X size={14} />
                  <span>Close</span>
                </>
              ) : (
                <>
                  <Plus size={14} strokeWidth={2.5} />
                  <span>Add Holiday</span>
                </>
              )}
            </button>
          )}
        </div>
      </div>

      {/* Expandable Add Holiday Form */}
      {isAdding && (
        <form
          onSubmit={handleAdd}
          style={{
            padding: '20px 22px',
            background: '#f0f6fb',
            borderBottom: '1.5px solid #deeaf4',
            display: 'flex',
            flexDirection: 'column',
            gap: 16
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', borderBottom: '1px solid #deeaf4', paddingBottom: 10 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 7, fontSize: 13, fontWeight: 800, color: '#0d2137' }}>
              <Sparkles size={16} color={BRAND} />
              <span>Create Official Holiday for Calendar Year {selectedYear}</span>
            </div>
            <span style={{ fontSize: 11, color: '#5a7d96', fontWeight: 600 }}>
              Directly synced with backend <code>/api/holidays</code>
            </span>
          </div>

          <div style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
            gap: 14
          }}>
            {/* Date */}
            <div>
              <label style={{ display: 'block', fontSize: 11.5, fontWeight: 700, color: '#2c4a60', marginBottom: 5 }}>
                Holiday Date <span style={{ color: '#dc2626' }}>*</span>
              </label>
              <input
                type="date"
                value={newDate}
                onChange={(e) => setNewDate(e.target.value)}
                required
                style={{
                  width: '100%',
                  padding: '8px 12px',
                  borderRadius: 8,
                  border: '1.5px solid #c0d8ec',
                  background: '#ffffff',
                  fontSize: 13,
                  fontWeight: 600,
                  color: '#0d2137',
                  outline: 'none'
                }}
              />
            </div>

            {/* Title */}
            <div>
              <label style={{ display: 'block', fontSize: 11.5, fontWeight: 700, color: '#2c4a60', marginBottom: 5 }}>
                Holiday Name / Title <span style={{ color: '#dc2626' }}>*</span>
              </label>
              <input
                type="text"
                placeholder="e.g., Independence Day, Diwali, Annual Off"
                value={newName}
                onChange={(e) => setNewName(e.target.value)}
                required
                style={{
                  width: '100%',
                  padding: '8px 12px',
                  borderRadius: 8,
                  border: '1.5px solid #c0d8ec',
                  background: '#ffffff',
                  fontSize: 13,
                  fontWeight: 600,
                  color: '#0d2137',
                  outline: 'none'
                }}
              />
            </div>

            {/* Holiday Type: FIXED_YEARLY vs ONE_TIME */}
            <div>
              <label style={{ display: 'block', fontSize: 11.5, fontWeight: 700, color: '#2c4a60', marginBottom: 5 }}>
                Recurrence Type
              </label>
              <select
                value={holidayType}
                onChange={(e) => setHolidayType(e.target.value)}
                style={{
                  width: '100%',
                  padding: '8px 12px',
                  borderRadius: 8,
                  border: '1.5px solid #c0d8ec',
                  background: '#ffffff',
                  fontSize: 13,
                  fontWeight: 600,
                  color: '#0d2137',
                  outline: 'none',
                  cursor: 'pointer'
                }}
              >
                <option value="FIXED_YEARLY">🔁 Fixed Yearly (Auto-Repeats Every Year)</option>
                <option value="ONE_TIME">1️⃣ One-Time (Specific to {selectedYear})</option>
              </select>
            </div>

            {/* Task Shift Rule */}
            <div>
              <label style={{ display: 'block', fontSize: 11.5, fontWeight: 700, color: '#2c4a60', marginBottom: 5 }}>
                Task Rule (On Conflict)
              </label>
              <select
                value={taskRule}
                onChange={(e) => setTaskRule(e.target.value)}
                style={{
                  width: '100%',
                  padding: '8px 12px',
                  borderRadius: 8,
                  border: '1.5px solid #c0d8ec',
                  background: '#ffffff',
                  fontSize: 13,
                  fontWeight: 600,
                  color: '#0d2137',
                  outline: 'none',
                  cursor: 'pointer'
                }}
              >
                <option value="move_to_next_working_day">Move Due Date to Next Working Day (Recommended)</option>
                <option value="remain">Keep Task On Holiday (Remain)</option>
                <option value="revise_as_configured">Revise As Configured</option>
              </select>
            </div>

            {/* Category / Type */}
            <div>
              <label style={{ display: 'block', fontSize: 11.5, fontWeight: 700, color: '#2c4a60', marginBottom: 5 }}>
                Category
              </label>
              <select
                value={categoryType}
                onChange={(e) => setCategoryType(e.target.value)}
                style={{
                  width: '100%',
                  padding: '8px 12px',
                  borderRadius: 8,
                  border: '1.5px solid #c0d8ec',
                  background: '#ffffff',
                  fontSize: 13,
                  fontWeight: 600,
                  color: '#0d2137',
                  outline: 'none',
                  cursor: 'pointer'
                }}
              >
                <option value="National Holiday">National Holiday</option>
                <option value="Festival">Festival</option>
                <option value="Corporate Off">Corporate Off</option>
                <option value="Emergency Off">Emergency Off</option>
              </select>
            </div>

            {/* Scope */}
            <div>
              <label style={{ display: 'block', fontSize: 11.5, fontWeight: 700, color: '#2c4a60', marginBottom: 5 }}>
                Scope
              </label>
              <select
                value={scope}
                onChange={(e) => setScope(e.target.value)}
                style={{
                  width: '100%',
                  padding: '8px 12px',
                  borderRadius: 8,
                  border: '1.5px solid #c0d8ec',
                  background: '#ffffff',
                  fontSize: 13,
                  fontWeight: 600,
                  color: '#0d2137',
                  outline: 'none',
                  cursor: 'pointer'
                }}
              >
                <option value="organization">Entire Organization</option>
                <option value="specific_users">Specific Users</option>
              </select>
            </div>
          </div>

          {/* Description input */}
          <div>
            <label style={{ display: 'block', fontSize: 11.5, fontWeight: 700, color: '#2c4a60', marginBottom: 5 }}>
              Description / Notes (Optional)
            </label>
            <input
              type="text"
              placeholder="e.g., Mandatory gazetted holiday across all regional offices"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              style={{
                width: '100%',
                padding: '8px 12px',
                borderRadius: 8,
                border: '1.5px solid #c0d8ec',
                background: '#ffffff',
                fontSize: 13,
                fontWeight: 500,
                color: '#0d2137',
                outline: 'none'
              }}
            />
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: 10, justifyContent: 'flex-end', paddingTop: 6 }}>
            <button
              type="button"
              onClick={() => setIsAdding(false)}
              disabled={submitting}
              style={{
                padding: '8px 16px',
                background: '#ffffff',
                color: '#5a7d96',
                border: '1.5px solid #c0d8ec',
                borderRadius: 8,
                fontSize: 13,
                fontWeight: 700,
                cursor: 'pointer'
              }}
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: 6,
                padding: '8px 20px',
                background: '#16a34a',
                color: '#ffffff',
                border: 'none',
                borderRadius: 8,
                fontSize: 13,
                fontWeight: 800,
                cursor: submitting ? 'wait' : 'pointer',
                boxShadow: '0 2px 6px rgba(22, 163, 74, 0.3)'
              }}
            >
              {submitting ? (
                <>
                  <RefreshCw size={14} className="spin" />
                  <span>Saving to Live Backend...</span>
                </>
              ) : (
                <>
                  <Check size={15} strokeWidth={2.5} />
                  <span>Save Holiday</span>
                </>
              )}
            </button>
          </div>
        </form>
      )}

      {/* Holiday Table */}
      <div className="clean-table-container no-scrollbar task-desktop-only" style={{ width: '100%', overflowX: 'auto' }}>
        <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 13 }}>
          <thead>
            <tr style={{ background: '#f8fbfe', borderBottom: '2px solid #e0edf5' }}>
              <th style={{ padding: '12px 18px', textAlign: 'left', fontSize: 11, fontWeight: 800, color: '#5a7d96', textTransform: 'uppercase', letterSpacing: '0.06em', width: '20%' }}>
                Date &amp; Day
              </th>
              <th style={{ padding: '12px 18px', textAlign: 'left', fontSize: 11, fontWeight: 800, color: '#5a7d96', textTransform: 'uppercase', letterSpacing: '0.06em' }}>
                Holiday Title &amp; Details
              </th>
              <th style={{ padding: '12px 14px', textAlign: 'left', fontSize: 11, fontWeight: 800, color: '#5a7d96', textTransform: 'uppercase', letterSpacing: '0.06em', width: '15%' }}>
                Recurrence
              </th>
              <th style={{ padding: '12px 14px', textAlign: 'left', fontSize: 11, fontWeight: 800, color: '#5a7d96', textTransform: 'uppercase', letterSpacing: '0.06em', width: '18%' }}>
                Task Rule
              </th>
              <th style={{ padding: '12px 14px', textAlign: 'left', fontSize: 11, fontWeight: 800, color: '#5a7d96', textTransform: 'uppercase', letterSpacing: '0.06em', width: '14%' }}>
                Category
              </th>
              {isAdmin && (
                <th style={{ padding: '12px 18px', textAlign: 'right', fontSize: 11, fontWeight: 800, color: '#5a7d96', textTransform: 'uppercase', letterSpacing: '0.06em', width: '8%' }}>
                  Actions
                </th>
              )}
            </tr>
          </thead>
          <tbody>
            {holidays.length === 0 ? (
              <tr>
                <td colSpan={isAdmin ? 6 : 5} style={{ padding: '44px 20px', textAlign: 'center' }}>
                  <div style={{
                    width: 46,
                    height: 46,
                    borderRadius: 12,
                    background: '#f0f6fb',
                    color: BRAND,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    margin: '0 auto 12px',
                    border: '1px solid #deeaf4'
                  }}>
                    <CalendarOff size={24} />
                  </div>
                  <div style={{ fontSize: 15, fontWeight: 800, color: '#0d2137' }}>
                    No Corporate Holidays in Calendar Year {selectedYear}
                  </div>
                  <div style={{ fontSize: 12.5, color: '#5a7d96', marginTop: 4 }}>
                    {isAdmin
                      ? `Click "+ Add Holiday" to add non-working days, or use the year switcher to check other years.`
                      : `No holidays have been listed for ${selectedYear} yet.`}
                  </div>
                </td>
              </tr>
            ) : (
              holidays.map((h) => {
                const badge = getCategoryBadge(h.type);
                const dayName = getDayName(h.date);
                const displayDate = formatDisplayDate(h.date);
                const isRecurring = h.holidayType === 'FIXED_YEARLY' || h.isFixedYearly;
                const ruleInfo = getTaskRuleLabel(h.taskRule);
                const RuleIcon = ruleInfo.icon;

                return (
                  <tr
                    key={h._id || h.id || h.date}
                    style={{
                      borderBottom: '1px solid #eef5fa',
                      transition: 'background 0.12s ease'
                    }}
                    onMouseEnter={(e) => (e.currentTarget.style.background = '#f9fcfe')}
                    onMouseLeave={(e) => (e.currentTarget.style.background = 'transparent')}
                  >
                    {/* Date & Day */}
                    <td style={{ padding: '14px 18px', whiteSpace: 'nowrap' }}>
                      <div style={{ display: 'inline-flex', alignItems: 'center', gap: 9 }}>
                        <div style={{
                          width: 32,
                          height: 32,
                          borderRadius: 8,
                          background: '#f0f6fb',
                          border: '1px solid #deeaf4',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          color: BRAND,
                          flexShrink: 0
                        }}>
                          <Calendar size={15} />
                        </div>
                        <div>
                          <div style={{ fontSize: 13, fontWeight: 800, color: '#0d2137' }}>
                            {displayDate}
                          </div>
                          <div style={{ fontSize: 11.5, color: '#5a7d96', fontWeight: 600 }}>
                            {dayName}
                          </div>
                        </div>
                      </div>
                    </td>

                    {/* Holiday Title & Details */}
                    <td style={{ padding: '14px 18px' }}>
                      <div style={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                          <span style={{
                            width: 8,
                            height: 8,
                            borderRadius: '50%',
                            background: badge.dot,
                            flexShrink: 0
                          }} />
                          <span style={{ fontSize: 13.5, fontWeight: 800, color: '#0d2137' }}>
                            {h.name || h.holidayName}
                          </span>
                        </div>
                        {h.description && (
                          <span style={{ fontSize: 11.5, color: '#5a7d96', marginLeft: 16 }}>
                            {h.description}
                          </span>
                        )}
                      </div>
                    </td>

                    {/* Recurrence Type */}
                    <td style={{ padding: '14px 14px', whiteSpace: 'nowrap' }}>
                      {isRecurring ? (
                        <span style={{
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: 5,
                          fontSize: 11,
                          fontWeight: 700,
                          padding: '3px 8px',
                          borderRadius: 6,
                          background: '#eff6ff',
                          color: '#1d4ed8',
                          border: '1px solid #bfdbfe'
                        }}>
                          <Repeat size={11} />
                          Fixed Yearly
                        </span>
                      ) : (
                        <span style={{
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: 5,
                          fontSize: 11,
                          fontWeight: 600,
                          padding: '3px 8px',
                          borderRadius: 6,
                          background: '#f8fafc',
                          color: '#475569',
                          border: '1px solid #e2e8f0'
                        }}>
                          One-Time
                        </span>
                      )}
                    </td>

                    {/* Task Shift Rule */}
                    <td style={{ padding: '14px 14px', whiteSpace: 'nowrap' }}>
                      <span style={{
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: 5,
                        fontSize: 11,
                        fontWeight: 700,
                        padding: '3px 8px',
                        borderRadius: 6,
                        background: ruleInfo.bg,
                        color: ruleInfo.color,
                        border: `1px solid ${ruleInfo.border}`
                      }}>
                        <RuleIcon size={12} />
                        {ruleInfo.label}
                      </span>
                    </td>

                    {/* Category */}
                    <td style={{ padding: '14px 14px', whiteSpace: 'nowrap' }}>
                      <span style={{
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: 4,
                        fontSize: 11,
                        fontWeight: 700,
                        padding: '3px 8px',
                        borderRadius: 6,
                        background: badge.bg,
                        color: badge.color,
                        border: `1px solid ${badge.border}`
                      }}>
                        <Tag size={10} />
                        {h.type || 'Corporate Off'}
                      </span>
                    </td>

                    {/* Actions */}
                    {isAdmin && (
                      <td style={{ padding: '14px 18px', textAlign: 'right', whiteSpace: 'nowrap' }}>
                        {confirmDeleteId === (h._id || h.id || h.date) ? (
                          <div style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                            <button
                              type="button"
                              disabled={deletingId === (h._id || h.id || h.date)}
                              onClick={async () => {
                                const hid = h._id || h.id || h.date;
                                try {
                                  setDeletingId(hid);
                                  if (onDeleteHoliday) await onDeleteHoliday(hid);
                                } catch (err) {
                                  console.warn('Could not delete holiday:', err?.message || err);
                                } finally {
                                  setDeletingId(null);
                                  setConfirmDeleteId(null);
                                }
                              }}
                              style={{
                                padding: '4px 9px',
                                fontSize: 11,
                                fontWeight: 800,
                                background: '#dc2626',
                                color: '#ffffff',
                                border: 'none',
                                borderRadius: 6,
                                cursor: 'pointer',
                                display: 'inline-flex',
                                alignItems: 'center',
                                gap: 4
                              }}
                            >
                              {deletingId === (h._id || h.id || h.date) ? '...' : 'Confirm'}
                            </button>
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteId(null)}
                              style={{
                                padding: '4px 8px',
                                fontSize: 11,
                                fontWeight: 600,
                                background: '#f1f5f9',
                                color: '#475569',
                                border: '1px solid #cbd5e1',
                                borderRadius: 6,
                                cursor: 'pointer'
                              }}
                            >
                              Cancel
                            </button>
                          </div>
                        ) : (
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteId(h._id || h.id || h.date)}
                            style={{
                              width: 30,
                              height: 30,
                              borderRadius: 7,
                              border: '1px solid #e2e8f0',
                              background: '#ffffff',
                              color: '#94a3b8',
                              display: 'inline-flex',
                              alignItems: 'center',
                              justifyContent: 'center',
                              cursor: 'pointer',
                              transition: 'all 0.15s ease'
                            }}
                            onMouseEnter={(e) => {
                              e.currentTarget.style.background = '#fef2f2';
                              e.currentTarget.style.borderColor = '#fecaca';
                              e.currentTarget.style.color = '#dc2626';
                            }}
                            onMouseLeave={(e) => {
                              e.currentTarget.style.background = '#ffffff';
                              e.currentTarget.style.borderColor = '#e2e8f0';
                              e.currentTarget.style.color = '#94a3b8';
                            }}
                            title="Delete Holiday"
                          >
                            <Trash2 size={13} />
                          </button>
                        )}
                      </td>
                    )}
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>

      {/* ── Mobile Holiday Cards View (Visible on <= 768px screens) ── */}
      <div className="task-mobile-only" style={{ padding: '12px 14px' }}>
        {holidays.length === 0 ? (
          <div style={{ padding: '36px 16px', textAlign: 'center' }}>
            <div style={{
              width: 44,
              height: 44,
              borderRadius: 12,
              background: '#f0f6fb',
              color: BRAND,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              margin: '0 auto 10px',
              border: '1px solid #deeaf4'
            }}>
              <CalendarOff size={22} />
            </div>
            <div style={{ fontSize: 14, fontWeight: 800, color: '#0d2137' }}>
              No Corporate Holidays in Calendar Year {selectedYear}
            </div>
          </div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            {holidays.map((h) => {
              const badge = getCategoryBadge(h.type);
              const dayName = getDayName(h.date);
              const displayDate = formatDisplayDate(h.date);
              const isRecurring = h.holidayType === 'FIXED_YEARLY' || h.isFixedYearly;
              const ruleInfo = getTaskRuleLabel(h.taskRule);
              const RuleIcon = ruleInfo.icon;
              const hid = h._id || h.id || h.date;

              return (
                <div
                  key={hid}
                  style={{
                    background: '#ffffff',
                    borderRadius: 12,
                    border: '1px solid #e2e8f0',
                    borderLeft: `4px solid ${isRecurring ? '#8b5cf6' : BRAND}`,
                    padding: '14px',
                    boxShadow: '0 1px 3px rgba(15, 23, 42, 0.04)',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: 10
                  }}
                >
                  {/* Top Row: Date & Recurring Badge */}
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                      <div style={{
                        width: 32,
                        height: 32,
                        borderRadius: 8,
                        background: '#f0f6fb',
                        border: '1px solid #deeaf4',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        color: BRAND,
                        flexShrink: 0
                      }}>
                        <Calendar size={15} />
                      </div>
                      <div>
                        <div style={{ fontSize: 13, fontWeight: 800, color: '#0d2137' }}>
                          {displayDate}
                        </div>
                        <div style={{ fontSize: 11, color: '#5a7d96', fontWeight: 600 }}>
                          {dayName}
                        </div>
                      </div>
                    </div>

                    <span style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: 4,
                      fontSize: 10.5,
                      fontWeight: 800,
                      padding: '2px 8px',
                      borderRadius: 6,
                      background: isRecurring ? '#f5f3ff' : '#f0fdf4',
                      color: isRecurring ? '#7c3aed' : '#15803d',
                      border: `1px solid ${isRecurring ? '#ddd6fe' : '#bbf7d0'}`
                    }}>
                      <Repeat size={10} />
                      {isRecurring ? 'Fixed Yearly' : 'One-Time'}
                    </span>
                  </div>

                  {/* Holiday Title & Description */}
                  <div>
                    <div style={{ fontSize: 14, fontWeight: 700, color: '#0d2137' }}>
                      {h.name || h.holidayName}
                    </div>
                    {h.description && (
                      <div style={{ fontSize: 11.5, color: '#64748b', marginTop: 2 }}>
                        {h.description}
                      </div>
                    )}
                  </div>

                  {/* Tags Row: Rule & Category */}
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                    <span style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: 4,
                      fontSize: 10.5,
                      fontWeight: 600,
                      padding: '2px 8px',
                      borderRadius: 6,
                      background: ruleInfo.bg,
                      color: ruleInfo.color,
                      border: `1px solid ${ruleInfo.border}`
                    }}>
                      <RuleIcon size={11} />
                      {ruleInfo.label}
                    </span>

                    <span style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: 4,
                      fontSize: 10.5,
                      fontWeight: 700,
                      padding: '2px 8px',
                      borderRadius: 6,
                      background: badge.bg,
                      color: badge.color,
                      border: `1px solid ${badge.border}`
                    }}>
                      <Tag size={10} />
                      {h.type || 'Corporate Off'}
                    </span>
                  </div>

                  {/* Admin Delete Action */}
                  {isAdmin && (
                    <div style={{ display: 'flex', justifyContent: 'flex-end', paddingTop: 6, borderTop: '1px solid #f1f5f9' }}>
                      {confirmDeleteId === hid ? (
                        <div style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                          <button
                            type="button"
                            disabled={deletingId === hid}
                            onClick={async () => {
                              try {
                                setDeletingId(hid);
                                if (onDeleteHoliday) await onDeleteHoliday(hid);
                              } catch (err) {
                                console.warn('Could not delete holiday:', err?.message || err);
                              } finally {
                                setDeletingId(null);
                                setConfirmDeleteId(null);
                              }
                            }}
                            style={{
                              padding: '5px 12px',
                              background: '#dc2626',
                              color: '#fff',
                              border: 'none',
                              borderRadius: 6,
                              fontSize: 11.5,
                              fontWeight: 700,
                              cursor: 'pointer'
                            }}
                          >
                            {deletingId === hid ? 'Deleting...' : 'Confirm Delete'}
                          </button>
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteId(null)}
                            style={{
                              padding: '5px 8px',
                              background: '#f1f5f9',
                              color: '#475569',
                              border: '1px solid #cbd5e1',
                              borderRadius: 6,
                              fontSize: 11.5,
                              cursor: 'pointer'
                            }}
                          >
                            Cancel
                          </button>
                        </div>
                      ) : (
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteId(hid)}
                          style={{
                            padding: '5px 10px',
                            background: '#fef2f2',
                            color: '#dc2626',
                            border: '1px solid #fecaca',
                            borderRadius: 6,
                            fontSize: 11.5,
                            fontWeight: 700,
                            cursor: 'pointer',
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: 4
                          }}
                        >
                          <Trash2 size={12} />
                          <span>Delete</span>
                        </button>
                      )}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};
