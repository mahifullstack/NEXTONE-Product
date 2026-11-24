import React, { useState, useEffect } from 'react';
import { CalendarOff, CalendarCheck, Users, ShieldCheck, Sparkles, RefreshCw } from 'lucide-react';
import { useTaskContext } from '../../context/TaskContext.jsx';
import { HolidayTable } from '../../components/holiday/HolidayTable.jsx';
import { WeeklyOffTable } from '../../components/holiday/WeeklyOffTable.jsx';
import { AnnualHolidayReminderModal } from '../../components/holiday/AnnualHolidayReminderModal.jsx';
import { USERS } from '../../data/users.js';

const BRAND = '#2E6FA0';

export const Holidays = () => {
  const { 
    holidays = [], 
    fetchHolidays,
    selectedHolidayYear,
    setSelectedHolidayYear,
    holidayReminder,
    checkHolidayReminder,
    handleHolidayReminderAction,
    addHoliday, 
    deleteHoliday, 
    weeklyOffs = {}, 
    updateWeeklyOffs, 
    currentUser,
    users = USERS,
    addToast 
  } = useTaskContext();

  const [isLoadingHolidays, setIsLoadingHolidays] = useState(false);
  const [isReminderModalOpen, setIsReminderModalOpen] = useState(false);

  const currentYear = new Date().getFullYear();
  const activeYear = selectedHolidayYear || currentYear;

  const userPerms = Array.isArray(currentUser?.permissions) 
    ? currentUser.permissions 
    : (Array.isArray(currentUser?.permissionsList) ? currentUser.permissionsList : []);

  const isAdmin = (
    currentUser?.role === 'admin' || 
    currentUser?.backendRole === 'admin' || 
    currentUser?.role === 'super_admin' ||
    currentUser?.backendRole === 'super_admin' ||
    currentUser?.role === 'superadmin' ||
    currentUser?.backendRole === 'superadmin' ||
    currentUser?.isCompanyOwner === true ||
    userPerms.includes('manage_holidays') ||
    userPerms.includes('manage_weekly_off')
  );

  // Sync reminder modal with context reminder status
  useEffect(() => {
    if (holidayReminder?.shouldShow) {
      setIsReminderModalOpen(true);
    }
  }, [holidayReminder]);

  const handleYearChange = async (newYear) => {
    if (setSelectedHolidayYear) {
      setSelectedHolidayYear(newYear);
    }
    if (fetchHolidays) {
      setIsLoadingHolidays(true);
      try {
        await fetchHolidays({ year: newYear });
      } finally {
        setIsLoadingHolidays(false);
      }
    }
  };

  const handleRefresh = async () => {
    if (fetchHolidays) {
      setIsLoadingHolidays(true);
      try {
        await fetchHolidays({ year: activeYear });
        addToast?.('Holidays reloaded from live server.', 'info');
      } finally {
        setIsLoadingHolidays(false);
      }
    }
  };

  const handleAddHoliday = async (newHoliday) => {
    if (addHoliday) {
      return await addHoliday(newHoliday);
    }
  };

  const handleDeleteHoliday = async (holidayId) => {
    if (deleteHoliday) {
      try {
        return await deleteHoliday(holidayId);
      } catch (err) {
        console.warn('handleDeleteHoliday caught error:', err);
      }
    }
  };


  const handleReminderAction = async (action, targetYear) => {
    try {
      if (handleHolidayReminderAction) {
        await handleHolidayReminderAction(action, targetYear);
      }
      setIsReminderModalOpen(false);
      if (action === 'CREATE_TODAY') {
        addToast?.(`Switched to calendar year ${targetYear}. Configure new holidays below.`, 'success');
      } else {
        addToast?.(`Annual holiday reminder snoozed. We'll remind you later!`, 'info');
      }
    } catch (err) {
      addToast?.(err?.message || 'Could not record reminder response.', 'error');
    }
  };

  const formatWeeklyOffDisplay = (offs) => {
    if (!offs) return 'Sunday';
    if (Array.isArray(offs)) return offs.join(' & ');
    return String(offs);
  };

  const handleUpdateOverallOff = (dayOrDays) => {
    const daysArray = Array.isArray(dayOrDays) ? dayOrDays : [dayOrDays];
    if (updateWeeklyOffs) {
      updateWeeklyOffs({
        ...weeklyOffs,
        overallWeeklyOff: daysArray
      });
    }
    if (addToast) {
      addToast(`Standard corporate weekly off updated to ${daysArray.join(' & ')}.`, 'success');
    }
  };

  const handleUpdateMemberOff = (userId, days) => {
    if (updateWeeklyOffs) {
      const updated = {
        ...weeklyOffs,
        memberWeeklyOffs: {
          ...(weeklyOffs.memberWeeklyOffs || {}),
          [userId]: days
        }
      };
      updateWeeklyOffs(updated);
    }
    if (addToast) {
      addToast('Member-specific weekly off roster updated successfully!', 'success');
    }
  };

  const recurringCount = holidays.filter(h => h.holidayType === 'FIXED_YEARLY' || h.isFixedYearly).length;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 24, paddingBottom: 48 }}>
      {/* ── Page Header ── */}
      <div style={{
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        flexWrap: 'wrap',
        gap: 16
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
          <div style={{
            width: 46,
            height: 46,
            borderRadius: 14,
            background: '#f0f6fb',
            border: '1.5px solid #deeaf4',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            color: BRAND,
            flexShrink: 0
          }}>
            <CalendarOff size={24} />
          </div>
          <div>
            <h1 style={{
              fontSize: 22,
              fontWeight: 900,
              color: '#0d2137',
              margin: 0,
              letterSpacing: '-0.02em'
            }}>
              Corporate Holidays &amp; Weekly Offs
            </h1>
            <p style={{ fontSize: 13, color: '#5a7d96', margin: '3px 0 0 0' }}>
              Rosters governing non-working days and date conflict prevention in task scheduling
            </p>
          </div>
        </div>

        {/* Quick KPI Stat Chips & Action Buttons */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
          <div style={{
            background: '#ffffff',
            border: '1px solid #e0edf5',
            borderRadius: 10,
            padding: '6px 14px',
            display: 'flex',
            alignItems: 'center',
            gap: 8,
            boxShadow: '0 1px 3px rgba(46,111,160,0.05)'
          }}>
            <div style={{ width: 8, height: 8, borderRadius: '50%', background: '#3b82f6' }} />
            <span style={{ fontSize: 11.5, color: '#5a7d96', fontWeight: 600 }}>Total ({activeYear}):</span>
            <span style={{ fontSize: 12.5, color: '#0d2137', fontWeight: 800 }}>{holidays.length}</span>
          </div>

          <div style={{
            background: '#ffffff',
            border: '1px solid #e0edf5',
            borderRadius: 10,
            padding: '6px 14px',
            display: 'flex',
            alignItems: 'center',
            gap: 8,
            boxShadow: '0 1px 3px rgba(46,111,160,0.05)'
          }}>
            <div style={{ width: 8, height: 8, borderRadius: '50%', background: '#8b5cf6' }} />
            <span style={{ fontSize: 11.5, color: '#5a7d96', fontWeight: 600 }}>Fixed Yearly:</span>
            <span style={{ fontSize: 12.5, color: '#0d2137', fontWeight: 800 }}>{recurringCount}</span>
          </div>

          <div style={{
            background: '#ffffff',
            border: '1px solid #e0edf5',
            borderRadius: 10,
            padding: '6px 14px',
            display: 'flex',
            alignItems: 'center',
            gap: 8,
            boxShadow: '0 1px 3px rgba(46,111,160,0.05)'
          }}>
            <div style={{ width: 8, height: 8, borderRadius: '50%', background: '#10b981' }} />
            <span style={{ fontSize: 11.5, color: '#5a7d96', fontWeight: 600 }}>Standard Off:</span>
            <span style={{ fontSize: 12.5, color: '#0d2137', fontWeight: 800 }}>
              {formatWeeklyOffDisplay(weeklyOffs.overallWeeklyOff)}
            </span>
          </div>

        </div>
      </div>

      {/* ── Section 1: Holiday Calendar Table ── */}
      <HolidayTable
        holidays={holidays}
        onAddHoliday={handleAddHoliday}
        onDeleteHoliday={handleDeleteHoliday}
        isAdmin={isAdmin}
        selectedYear={activeYear}
        onYearChange={handleYearChange}
        isLoading={isLoadingHolidays}
        onRefresh={handleRefresh}
      />

      {/* ── Section 2: Weekly Off Roster Table ── */}
      <WeeklyOffTable
        weeklyOffs={weeklyOffs}
        users={users || USERS}
        onUpdateOverallOff={handleUpdateOverallOff}
        onUpdateMemberOff={handleUpdateMemberOff}
        isAdmin={isAdmin}
      />

      {/* ── Annual Holiday Planning Reminder Modal (December Routine) ── */}
      <AnnualHolidayReminderModal
        isOpen={isReminderModalOpen}
        reminderData={holidayReminder}
        onClose={() => setIsReminderModalOpen(false)}
        onAction={handleReminderAction}
        recurringHolidaysCount={recurringCount}
      />
    </div>
  );
};
