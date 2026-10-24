import React, { useState } from 'react';
import { Users, Calendar, Check, Edit2, CalendarCheck, Shield } from 'lucide-react';

const BRAND = '#2E6FA0';

export const WeeklyOffTable = ({ 
  weeklyOffs = {}, 
  users = [], 
  onUpdateOverallOff, 
  onUpdateMemberOff,
  isAdmin = false 
}) => {
  const [editingUserId, setEditingUserId] = useState(null);
  const [selectedDays, setSelectedDays] = useState([]);

  const daysOfWeek = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];
  const dayShortMap = {
    Monday: 'Mon',
    Tuesday: 'Tue',
    Wednesday: 'Wed',
    Thursday: 'Thu',
    Friday: 'Fri',
    Saturday: 'Sat',
    Sunday: 'Sun'
  };

  const handleEdit = (user) => {
    const uId = user.id || user._id;
    setEditingUserId(uId);
    const rawOffs = weeklyOffs.memberWeeklyOffs?.[uId] || weeklyOffs.overallWeeklyOff || ['Sunday'];
    const currentOffs = Array.isArray(rawOffs) ? rawOffs.flat(Infinity) : [rawOffs];
    setSelectedDays(currentOffs);
  };

  const handleSave = (userId) => {
    if (onUpdateMemberOff) {
      onUpdateMemberOff(userId, selectedDays);
    }
    setEditingUserId(null);
  };

  const toggleDay = (day) => {
    if (selectedDays.includes(day)) {
      if (selectedDays.length > 1) {
        setSelectedDays(selectedDays.filter(d => d !== day));
      }
    } else {
      setSelectedDays([...selectedDays, day]);
    }
  };

  const getRoleBadge = (role) => {
    const r = (role || 'user').toLowerCase();
    if (r === 'admin' || r === 'superadmin') {
      return { label: 'Administrator', bg: '#faf5ff', color: '#7e22ce', border: '#e9d5ff' };
    }
    if (r === 'manager' || r === 'sales_manager') {
      return { label: 'Sales Manager', bg: '#eff6ff', color: '#1d4ed8', border: '#bfdbfe' };
    }
    return { label: 'Sales Executive', bg: '#f0fdf4', color: '#15803d', border: '#bbf7d0' };
  };

  const currentOverallDays = Array.isArray(weeklyOffs.overallWeeklyOff)
    ? weeklyOffs.overallWeeklyOff
    : [weeklyOffs.overallWeeklyOff || 'Sunday'];

  const handleToggleOverallDay = (day) => {
    let updated;
    if (currentOverallDays.includes(day)) {
      if (currentOverallDays.length > 1) {
        updated = currentOverallDays.filter((d) => d !== day);
      } else {
        // Keep at least 1 day selected
        return;
      }
    } else {
      if (currentOverallDays.length >= 2) {
        // Keep up to 2 days: roll forward by replacing the older day
        updated = [currentOverallDays[1], day];
      } else {
        updated = [...currentOverallDays, day];
      }
    }
    if (onUpdateOverallOff) {
      onUpdateOverallOff(updated);
    }
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
      {/* ── Section 1: Overall Corporate Weekly Off ── */}
      <div
        className="weekly-off-header-card"
        style={{
          background: '#ffffff',
          borderRadius: 16,
          border: '1.5px solid #e0edf5',
          boxShadow: '0 2px 10px rgba(46,111,160,0.06)',
          padding: '16px 20px',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          flexWrap: 'wrap',
          gap: 14
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 12, minWidth: 0, maxWidth: '100%' }}>
          <div style={{
            width: 42,
            height: 42,
            borderRadius: 12,
            background: '#eef5fa',
            border: '1px solid #deeaf4',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            color: BRAND,
            flexShrink: 0
          }}>
            <CalendarCheck size={22} />
          </div>
          <div style={{ minWidth: 0 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
              <h3 style={{ fontSize: 15, fontWeight: 800, color: '#0d2137', margin: 0 }}>
                Overall Corporate Weekly Off
              </h3>
              <span style={{
                fontSize: 11,
                fontWeight: 700,
                padding: '2px 8px',
                borderRadius: 99,
                background: '#f0fdf4',
                color: '#15803d',
                border: '1px solid #bbf7d0',
                whiteSpace: 'nowrap'
              }}>
                Active Standard: {currentOverallDays.join(' & ')}
              </span>
              <span style={{
                fontSize: 10.5,
                fontWeight: 700,
                padding: '2px 7px',
                borderRadius: 99,
                background: '#eff6ff',
                color: '#1d4ed8',
                border: '1px solid #bfdbfe',
                whiteSpace: 'nowrap'
              }}>
                {currentOverallDays.length} {currentOverallDays.length === 1 ? 'Day' : 'Days'}/Week
              </span>
            </div>
            <p style={{ fontSize: 12, color: '#5a7d96', margin: '3px 0 0 0', lineHeight: 1.4 }}>
              Default non-working days applied across all organization rosters (select 1 or 2 days, e.g. Saturday &amp; Sunday)
            </p>
          </div>
        </div>

        {/* Day Selector Pills */}
        <div 
          className="weekly-off-selector-wrap"
          style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap', maxWidth: '100%' }}
        >
          <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-start', gap: 1 }}>
            <span style={{ fontSize: 12, fontWeight: 700, color: '#5a7d96' }}>
              Standard Off Days:
            </span>
            <span style={{ fontSize: 10, color: '#8bafc4', fontWeight: 600 }}>
              (Pick up to 2 days)
            </span>
          </div>
          {isAdmin ? (
            <div 
              className="weekly-off-days-pill-row"
              style={{
                display: 'flex',
                alignItems: 'center',
                flexWrap: 'wrap',
                background: '#f8fbfe',
                padding: 3,
                borderRadius: 10,
                border: '1.5px solid #deeaf4',
                gap: 2,
                maxWidth: '100%',
                boxSizing: 'border-box'
              }}
            >
              {daysOfWeek.map((day) => {
                const isSelected = currentOverallDays.includes(day);
                return (
                  <button
                    key={day}
                    type="button"
                    onClick={() => handleToggleOverallDay(day)}
                    style={{
                      padding: '5px 8px',
                      borderRadius: 7,
                      border: 'none',
                      background: isSelected ? BRAND : 'transparent',
                      color: isSelected ? '#ffffff' : '#475569',
                      fontSize: 11.5,
                      fontWeight: isSelected ? 800 : 600,
                      cursor: 'pointer',
                      boxShadow: isSelected ? '0 1px 3px rgba(46,111,160,0.3)' : 'none',
                      transition: 'all 0.15s ease',
                      flex: '1 1 auto',
                      textAlign: 'center',
                      minWidth: 0
                    }}
                    title={isSelected ? `Remove ${day} from standard weekly off` : `Add ${day} to standard weekly off (up to 2 days)`}
                  >
                    {dayShortMap[day] || day}
                  </button>
                );
              })}
            </div>
          ) : (
            <span style={{
              padding: '6px 14px',
              borderRadius: 8,
              background: BRAND,
              color: '#ffffff',
              fontSize: 12.5,
              fontWeight: 800,
              letterSpacing: '0.02em'
            }}>
              {currentOverallDays.join(' & ')}
            </span>
          )}
        </div>
      </div>

      {/* ── Section 2: Member-Specific Weekly Offs Roster ── */}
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
          gap: 12,
          background: '#f8fbfe'
        }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            <div style={{
              width: 38,
              height: 38,
              borderRadius: 10,
              background: '#eef5fa',
              border: '1px solid #deeaf4',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              color: BRAND
            }}>
              <Users size={20} />
            </div>
            <div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <h3 style={{ fontSize: 15, fontWeight: 800, color: '#0d2137', margin: 0 }}>
                  Member-Specific Weekly Offs
                </h3>
                <span style={{
                  fontSize: 11,
                  fontWeight: 700,
                  padding: '2px 8px',
                  borderRadius: 99,
                  background: '#eef5fa',
                  color: BRAND,
                  border: '1px solid #deeaf4'
                }}>
                  {users.length} {users.length === 1 ? 'Team Member' : 'Team Members'}
                </span>
              </div>
              <p style={{ fontSize: 12, color: '#5a7d96', margin: '2px 0 0 0' }}>
                Departmental shift schedules and individual rest day overrides
              </p>
            </div>
          </div>
        </div>

        {/* Member Table */}
        <div className="clean-table-container no-scrollbar task-desktop-only" style={{ width: '100%', overflowX: 'auto' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 13 }}>
            <thead>
              <tr style={{ background: '#f8fbfe', borderBottom: '2px solid #e0edf5' }}>
                <th style={{ padding: '12px 18px', textAlign: 'left', fontSize: 11, fontWeight: 800, color: '#5a7d96', textTransform: 'uppercase', letterSpacing: '0.06em', width: '32%' }}>
                  Member Name
                </th>
                <th style={{ padding: '12px 16px', textAlign: 'left', fontSize: 11, fontWeight: 800, color: '#5a7d96', textTransform: 'uppercase', letterSpacing: '0.06em', width: '25%' }}>
                  Role & Department
                </th>
                <th style={{ padding: '12px 16px', textAlign: 'left', fontSize: 11, fontWeight: 800, color: '#5a7d96', textTransform: 'uppercase', letterSpacing: '0.06em' }}>
                  Designated Weekly Off(s)
                </th>
                {isAdmin && (
                  <th style={{ padding: '12px 18px', textAlign: 'right', fontSize: 11, fontWeight: 800, color: '#5a7d96', textTransform: 'uppercase', letterSpacing: '0.06em', width: '12%' }}>
                    Roster Action
                  </th>
                )}
              </tr>
            </thead>
            <tbody>
              {users.map((user) => {
                const uId = user.id || user._id;
                const isEditing = editingUserId === uId;
                const rawMemberOff = weeklyOffs.memberWeeklyOffs?.[uId] || weeklyOffs.overallWeeklyOff || ['Sunday'];
                const offList = Array.isArray(rawMemberOff) ? rawMemberOff.flat(Infinity) : [rawMemberOff];
                const initial = (user.name || 'U')[0].toUpperCase();
                const roleInfo = getRoleBadge(user.role || user.backendRole);

                return (
                  <tr
                    key={uId}
                    style={{
                      borderBottom: '1px solid #eef5fa',
                      transition: 'background 0.12s ease',
                      background: isEditing ? '#fbfcfe' : 'transparent'
                    }}
                    onMouseEnter={(e) => { if (!isEditing) e.currentTarget.style.background = '#f9fcfe'; }}
                    onMouseLeave={(e) => { if (!isEditing) e.currentTarget.style.background = 'transparent'; }}
                  >
                    {/* Member Name */}
                    <td style={{ padding: '12px 18px', whiteSpace: 'nowrap' }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                        <div style={{
                          width: 30,
                          height: 30,
                          borderRadius: '50%',
                          background: BRAND,
                          color: '#ffffff',
                          fontSize: 12,
                          fontWeight: 800,
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          flexShrink: 0
                        }}>
                          {initial}
                        </div>
                        <div>
                          <div style={{ fontSize: 13, fontWeight: 700, color: '#0d2137' }}>
                            {user.name}
                          </div>
                          <div style={{ fontSize: 11, color: '#8bafc4' }}>
                            {user.email || 'Niltone Team'}
                          </div>
                        </div>
                      </div>
                    </td>

                    {/* Role & Department */}
                    <td style={{ padding: '12px 16px', whiteSpace: 'nowrap' }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                        <span style={{
                          fontSize: 11,
                          fontWeight: 700,
                          padding: '2.5px 8px',
                          borderRadius: 6,
                          background: roleInfo.bg,
                          color: roleInfo.color,
                          border: `1px solid ${roleInfo.border}`
                        }}>
                          {roleInfo.label}
                        </span>
                        <span style={{ fontSize: 11.5, color: '#64748b' }}>
                          • {user.department || 'Sales Operations'}
                        </span>
                      </div>
                    </td>

                    {/* Designated Weekly Off(s) */}
                    <td style={{ padding: '12px 16px' }}>
                      {isEditing ? (
                        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 4, alignItems: 'center' }}>
                          {daysOfWeek.map((day) => {
                            const isChosen = selectedDays.includes(day);
                            return (
                              <button
                                key={day}
                                type="button"
                                onClick={() => toggleDay(day)}
                                style={{
                                  padding: '4px 9px',
                                  borderRadius: 6,
                                  fontSize: 11.5,
                                  fontWeight: 700,
                                  cursor: 'pointer',
                                  border: isChosen ? `1.5px solid ${BRAND}` : '1.5px solid #deeaf4',
                                  background: isChosen ? BRAND : '#ffffff',
                                  color: isChosen ? '#ffffff' : '#475569',
                                  transition: 'all 0.15s ease'
                                }}
                              >
                                {dayShortMap[day]}
                              </button>
                            );
                          })}
                        </div>
                      ) : (
                        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                          {offList.map((day) => (
                            <span
                              key={day}
                              style={{
                                display: 'inline-flex',
                                alignItems: 'center',
                                gap: 4,
                                padding: '3px 9px',
                                borderRadius: 6,
                                background: '#f0f6fb',
                                color: BRAND,
                                border: '1px solid #deeaf4',
                                fontSize: 11.5,
                                fontWeight: 700
                              }}
                            >
                              <Check size={11} strokeWidth={2.5} />
                              {day}
                            </span>
                          ))}
                        </div>
                      )}
                    </td>

                    {/* Roster Action */}
                    {isAdmin && (
                      <td style={{ padding: '12px 18px', textAlign: 'right', whiteSpace: 'nowrap' }}>
                        {isEditing ? (
                          <div style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                            <button
                              type="button"
                              onClick={() => handleSave(uId)}
                              style={{
                                display: 'inline-flex',
                                alignItems: 'center',
                                gap: 4,
                                padding: '5px 11px',
                                background: '#16a34a',
                                color: '#ffffff',
                                border: 'none',
                                borderRadius: 7,
                                fontSize: 11.5,
                                fontWeight: 700,
                                cursor: 'pointer',
                                boxShadow: '0 1px 3px rgba(22, 163, 74, 0.28)'
                              }}
                            >
                              <Check size={12} strokeWidth={2.5} />
                              Save
                            </button>
                            <button
                              type="button"
                              onClick={() => setEditingUserId(null)}
                              style={{
                                padding: '5px 10px',
                                background: '#f1f5f9',
                                color: '#475569',
                                border: '1px solid #cbd5e1',
                                borderRadius: 7,
                                fontSize: 11.5,
                                fontWeight: 600,
                                cursor: 'pointer'
                              }}
                            >
                              Cancel
                            </button>
                          </div>
                        ) : (
                          <button
                            type="button"
                            onClick={() => handleEdit(user)}
                            style={{
                              display: 'inline-flex',
                              alignItems: 'center',
                              gap: 5,
                              padding: '5px 12px',
                              background: '#f8fbfe',
                              color: BRAND,
                              border: '1.5px solid #deeaf4',
                              borderRadius: 7,
                              fontSize: 11.5,
                              fontWeight: 700,
                              cursor: 'pointer',
                              transition: 'all 0.15s ease'
                            }}
                            onMouseEnter={(e) => {
                              e.currentTarget.style.background = BRAND;
                              e.currentTarget.style.color = '#ffffff';
                            }}
                            onMouseLeave={(e) => {
                              e.currentTarget.style.background = '#f8fbfe';
                              e.currentTarget.style.color = BRAND;
                            }}
                            title="Edit Member Roster"
                          >
                            <Edit2 size={12} />
                            <span>Edit</span>
                          </button>
                        )}
                      </td>
                    )}
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        {/* ── Mobile Member Weekly Off Cards View (Visible on <= 768px screens) ── */}
        <div className="task-mobile-only" style={{ padding: '12px 14px' }}>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            {users.map((user) => {
              const uId = user.id || user._id;
              const isEditing = editingUserId === uId;
              const rawMemberOff = weeklyOffs.memberWeeklyOffs?.[uId] || weeklyOffs.overallWeeklyOff || ['Sunday'];
              const offList = Array.isArray(rawMemberOff) ? rawMemberOff.flat(Infinity) : [rawMemberOff];
              const initial = (user.name || 'U')[0].toUpperCase();
              const roleInfo = getRoleBadge(user.role || user.backendRole);

              return (
                <div
                  key={uId}
                  style={{
                    background: isEditing ? '#f8fafc' : '#ffffff',
                    borderRadius: 12,
                    border: `1px solid ${isEditing ? '#cbd5e1' : '#e2e8f0'}`,
                    borderLeft: `4px solid ${roleInfo.color}`,
                    padding: '14px',
                    boxShadow: '0 1px 3px rgba(15, 23, 42, 0.04)',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: 10
                  }}
                >
                  {/* Member Name & Role */}
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                      <div style={{
                        width: 32,
                        height: 32,
                        borderRadius: '50%',
                        background: BRAND,
                        color: '#ffffff',
                        fontSize: 12,
                        fontWeight: 800,
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        flexShrink: 0
                      }}>
                        {initial}
                      </div>
                      <div>
                        <div style={{ fontSize: 13.5, fontWeight: 700, color: '#0d2137' }}>
                          {user.name}
                        </div>
                        <div style={{ fontSize: 11, color: '#8bafc4' }}>
                          {user.email || 'Niltone Team'}
                        </div>
                      </div>
                    </div>

                    <span style={{
                      fontSize: 10.5,
                      fontWeight: 700,
                      padding: '2.5px 8px',
                      borderRadius: 6,
                      background: roleInfo.bg,
                      color: roleInfo.color,
                      border: `1px solid ${roleInfo.border}`
                    }}>
                      {roleInfo.label}
                    </span>
                  </div>

                  {/* Designated Weekly Offs or Day Picker if editing */}
                  <div style={{
                    padding: '8px 10px',
                    background: '#ffffff',
                    borderRadius: 8,
                    border: '1px solid #edf2f7'
                  }}>
                    <div style={{ fontSize: 11, fontWeight: 700, color: '#64748b', marginBottom: 6 }}>
                      {isEditing ? 'Select Rest Days (Max 2):' : 'Designated Weekly Off(s):'}
                    </div>

                    {isEditing ? (
                      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                        {daysOfWeek.map((day) => {
                          const isSelected = selectedDays.includes(day);
                          return (
                            <button
                              key={day}
                              type="button"
                              onClick={() => toggleDay(day)}
                              style={{
                                display: 'inline-flex',
                                alignItems: 'center',
                                gap: 3,
                                padding: '4px 8px',
                                borderRadius: 6,
                                fontSize: 11,
                                fontWeight: 700,
                                cursor: 'pointer',
                                border: isSelected ? '1.5px solid #16a34a' : '1px solid #cbd5e1',
                                background: isSelected ? '#f0fdf4' : '#ffffff',
                                color: isSelected ? '#15803d' : '#475569'
                              }}
                            >
                              {isSelected && <Check size={10} />}
                              <span>{dayShortMap[day]}</span>
                            </button>
                          );
                        })}
                      </div>
                    ) : (
                      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                        {offList.map((day, idx) => (
                          <span
                            key={idx}
                            style={{
                              display: 'inline-flex',
                              alignItems: 'center',
                              gap: 4,
                              fontSize: 11,
                              fontWeight: 700,
                              padding: '2.5px 8px',
                              borderRadius: 6,
                              background: '#f0fdf4',
                              color: '#15803d',
                              border: '1px solid #bbf7d0'
                            }}
                          >
                            <Calendar size={10} />
                            {day}
                          </span>
                        ))}
                      </div>
                    )}
                  </div>

                  {/* Actions (Admin) */}
                  {isAdmin && (
                    <div style={{ display: 'flex', justifyContent: 'flex-end', paddingTop: 6, borderTop: '1px solid #f1f5f9' }}>
                      {isEditing ? (
                        <div style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                          <button
                            type="button"
                            onClick={() => handleSave(uId)}
                            style={{
                              padding: '6px 14px',
                              background: '#16a34a',
                              color: '#ffffff',
                              border: 'none',
                              borderRadius: 7,
                              fontSize: 11.5,
                              fontWeight: 700,
                              cursor: 'pointer',
                              display: 'inline-flex',
                              alignItems: 'center',
                              gap: 4
                            }}
                          >
                            <Check size={12} />
                            <span>Save Roster</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => setEditingUserId(null)}
                            style={{
                              padding: '6px 10px',
                              background: '#ffffff',
                              color: '#64748b',
                              border: '1px solid #cbd5e1',
                              borderRadius: 7,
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
                          onClick={() => handleEdit(user)}
                          style={{
                            padding: '6px 12px',
                            background: '#f8fbfe',
                            color: BRAND,
                            border: '1.5px solid #deeaf4',
                            borderRadius: 7,
                            fontSize: 11.5,
                            fontWeight: 700,
                            cursor: 'pointer',
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: 4
                          }}
                        >
                          <Edit2 size={11} />
                          <span>Edit Roster</span>
                        </button>
                      )}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
};
