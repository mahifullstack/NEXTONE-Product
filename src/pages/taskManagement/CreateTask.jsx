import React, { useState, useMemo, useEffect, useCallback } from 'react';
import { useNavigate, useParams, useSearchParams } from 'react-router-dom';
import {
  ArrowLeft, ArrowRight, FileText, User, Paperclip,
  RotateCw, AlertTriangle, CheckCircle2, X, RefreshCw,
  CalendarDays, Check, Clock, Calendar, ShieldAlert,
  AlertCircle, ChevronRight, CheckSquare, Layers, Sparkles, ChevronDown, Save
} from 'lucide-react';
import { useTaskContext } from '../../context/TaskContext.jsx';
import { taskApi } from '../../utils/api.js';
import { USERS } from '../../data/users.js';
import { validateTaskDate, getNextWorkingDay, isNthWeekdayOff } from '../../utils/taskValidation.js';
import { CustomSelect } from '../../components/common/CustomSelect.jsx';

// ── Design Tokens ──────────────────────────────────────────────────────────────
const BRAND = '#2E6FA0';
const BRAND_HOVER = '#245a84';
const BRAND_LIGHT = '#f0f6fa';
const BRAND_BORDER = '#e2e8f0';
const FONT = "'Poppins', system-ui, -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif";

// ── Data ───────────────────────────────────────────────────────────────────────
const CATEGORIES = [
  'Sales Outreach & Calls',
  'Client Meetings & Visits',
  'Documentation & Reporting',
  'Audit & Quality Inspection',
  'Payment Collection & Follow-up',
  'General Operations',
  'Compliance & Regulatory',
  'Training & Development',
];

const PRIORITIES = [
  { id: 'Low', label: 'Low', dot: '#64748b', color: '#475569', activeBorder: '#64748b', activeBg: '#f1f5f9' },
  { id: 'Medium', label: 'Medium', dot: '#0284c7', color: '#0369a1', activeBorder: '#0284c7', activeBg: '#e0f2fe' },
  { id: 'High', label: 'High', dot: '#d97706', color: '#b45309', activeBorder: '#d97706', activeBg: '#fef3c7' },
  { id: 'Urgent', label: 'Urgent', dot: '#dc2626', color: '#b91c1c', activeBorder: '#dc2626', activeBg: '#fee2e2' },
];

const FREQUENCY_OPTIONS = [
  { id: 'Daily', label: 'Daily', desc: 'Repeats every working day' },
  { id: 'Weekly', label: 'Weekly', desc: 'Repeats once every week (Date-wise or Day-wise)' },
  { id: 'Fortnightly', label: 'Fortnightly (15 Days)', desc: 'Repeats every 15 days / 2-week cycle (Date-wise or Day-wise)' },
  { id: 'Monthly', label: 'Monthly', desc: 'Repeats once every month (Date-wise or Day-wise)' },
  { id: 'Quarterly', label: 'Quarterly (3 Months)', desc: 'Repeats every 3 months (Date-wise or Day-wise)' },
  { id: 'Half-Yearly', label: 'Half-Yearly (6 Months)', desc: 'Repeats every 6 months (Date-wise or Day-wise)' },
  { id: 'Yearly', label: 'Yearly', desc: 'Repeats once every calendar year (Date-wise or Day-wise)' },
  { id: 'One-Time', label: 'One-Time', desc: 'Single execution on scheduled date' },
];

const OFF_SLOTS = [
  { key: 'first_off', label: 'First-Off', sub: '1st occurrence in month', color: '#2E6FA0', bg: '#f0f6fa', border: '#cbd5e1' },
  { key: 'second_off', label: 'Second-Off', sub: '2nd occurrence in month', color: '#0284c7', bg: '#f0f9ff', border: '#bae6fd' },
  { key: 'third_off', label: 'Third-Off', sub: '3rd occurrence in month', color: '#7c3aed', bg: '#f5f3ff', border: '#ddd6fe' },
  { key: 'fourth_off', label: 'Fourth-Off', sub: '4th occurrence in month', color: '#d97706', bg: '#fffbeb', border: '#fde68a' },
  { key: 'fifth_off', label: 'Fifth-Off', sub: '5th occurrence in month', color: '#16a34a', bg: '#f0fdf4', border: '#bbf7d0' },
  { key: 'sixth_off', label: 'Sixth-Off', sub: '6th occurrence in month', color: '#e11d48', bg: '#fff1f2', border: '#fecdd3' },
];

const WEEKDAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

const STEPS = [
  { n: 1, label: 'Details', title: 'Task Information', Icon: FileText },
  { n: 2, label: 'Schedule & Time', title: 'Assignment & Due Time', Icon: User },
  { n: 3, label: 'Proof Rule', title: 'Compulsory Proof & Attachment Needed?', Icon: Paperclip },
  { n: 4, label: 'Repeat & Dispatch', title: 'Recurrence & Auto-Dispatch', Icon: RotateCw },
];

// ── Helpers ────────────────────────────────────────────────────────────────────
const nextDateForWeekday = (name) => {
  const idx = WEEKDAYS.indexOf(name);
  if (idx === -1) return '';
  const today = new Date();
  let diff = idx - today.getDay();
  if (diff <= 0) diff += 7;
  return new Date(today.getTime() + diff * 86400000).toISOString().slice(0, 10);
};

const getDateForNthWeekday = (weekOccurrence, weekdayName, referenceDate = new Date()) => {
  const idx = WEEKDAYS.indexOf(weekdayName);
  if (idx === -1) return '';

  const getTargetDateInMonth = (year, month) => {
    const daysInMonth = new Date(year, month + 1, 0).getDate();
    const dates = [];
    for (let d = 1; d <= daysInMonth; d++) {
      const cur = new Date(year, month, d);
      if (cur.getDay() === idx) {
        dates.push(cur);
      }
    }

    const normWeek = (weekOccurrence || '1st').toLowerCase();
    if (normWeek === '1st' || normWeek === 'week 1') return dates[0];
    if (normWeek === '2nd' || normWeek === 'week 2') return dates[1] || dates[0];
    if (normWeek === '3rd') return dates[2] || dates[dates.length - 1];
    if (normWeek === '4th') return dates[3] || dates[dates.length - 1];
    if (normWeek === 'last' || normWeek === '5th') return dates[dates.length - 1];
    return dates[0];
  };

  const ref = new Date(referenceDate);
  const nowMidnight = new Date(ref.getFullYear(), ref.getMonth(), ref.getDate()).getTime();

  let target = getTargetDateInMonth(ref.getFullYear(), ref.getMonth());
  if (target && target.getTime() < nowMidnight) {
    target = getTargetDateInMonth(ref.getFullYear(), ref.getMonth() + 1);
  }

  if (!target) return '';
  const y = target.getFullYear();
  const m = String(target.getMonth() + 1).padStart(2, '0');
  const d = String(target.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
};

const tomorrow = () => {
  return new Date(Date.now() + 86400000).toISOString().slice(0, 10);
};

const getTodayStr = () => {
  const d = new Date();
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
};

const addDaysToStr = (dateStr, days) => {
  if (!dateStr) return '';
  const parts = dateStr.split('-');
  if (parts.length !== 3) return dateStr;
  const d = new Date(parseInt(parts[0], 10), parseInt(parts[1], 10) - 1, parseInt(parts[2], 10));
  d.setDate(d.getDate() + days);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
};

const to24Hour = (hour12, amPm) => {
  let h = parseInt(hour12, 10);
  if (amPm === 'AM') {
    if (h === 12) h = 0;
  } else {
    if (h !== 12) h += 12;
  }
  return h;
};

const getNextFutureTime = (dateStr) => {
  return { hour: '11', min: '59', amPm: 'PM' };
};

const isPastTime = (dateStr, hour12, minStr, amPm) => {
  if (!dateStr) return false;
  const todayStr = getTodayStr();
  if (dateStr < todayStr) return true;
  if (dateStr > todayStr) return false;

  const h = to24Hour(hour12, amPm);
  const m = parseInt(minStr, 10);

  const now = new Date();
  const curH = now.getHours();
  const curM = now.getMinutes();

  if (h < curH) return true;
  if (h === curH && m <= curM) return true;
  return false;
};

const inputStyle = {
  width: '100%',
  padding: '10px 14px',
  fontSize: 13.5,
  fontWeight: 400,
  borderRadius: 8,
  border: '1px solid #e2e8f0',
  background: '#ffffff',
  outline: 'none',
  color: '#0f172a',
  fontFamily: FONT,
  transition: 'border-color 0.15s ease, box-shadow 0.15s ease',
  boxSizing: 'border-box',
};

const onFocus = e => {
  e.currentTarget.style.borderColor = BRAND;
  e.currentTarget.style.boxShadow = `0 0 0 3px rgba(46, 111, 160, 0.12)`;
};

const onBlur = e => {
  e.currentTarget.style.borderColor = '#e2e8f0';
  e.currentTarget.style.boxShadow = 'none';
};

export const CreateTask = () => {
  const navigate = useNavigate();
  const { id } = useParams();
  const [searchParams] = useSearchParams();
  const editTaskId = id || searchParams.get('edit');
  const isEditMode = Boolean(editTaskId);

  const {
    currentUser, addTask, updateTask, tasks = [], addTasksBatch, saveFrequencyConfig,
    triggerRecurringTasks, holidays = [], weeklyOffs = {}, users = USERS, addToast,
    designations = [], departments = [], checkPermission
  } = useTaskContext();

  const role = currentUser?.role || currentUser?.backendRole || 'user';
  const isSuperAdmin = role === 'super_admin' || currentUser?.backendRole === 'super_admin';
  const isCompanyOwner = Boolean(currentUser?.isCompanyOwner || currentUser?.isCompanyAccount || role === 'owner');
  const isAdmin = isSuperAdmin || isCompanyOwner || role === 'admin' || role === 'company_admin' || role === 'company admin' || currentUser?.companyRole === 'admin' || currentUser?.companyRole === 'company_admin' || currentUser?.backendRole === 'admin';
  const isHod = currentUser?.isHod === true || role === 'hod';
  const isManager = role === 'manager' || role === 'sales_manager' || isAdmin || isHod;
  const isExec = !isManager;
  const currentId = currentUser?.id || currentUser?._id;

  const userPerms = Array.isArray(currentUser?.permissions)
    ? currentUser.permissions
    : (Array.isArray(currentUser?.permissionsList) ? currentUser.permissionsList : []);

  const canCreateTask = Boolean(
    isAdmin ||
    (userPerms.length > 0
      ? userPerms.includes('create_task')
      : (currentUser?.permissions?.canCreateTask || (typeof checkPermission === 'function' && checkPermission('create_task'))))
  );

  const canEditTask = Boolean(
    isAdmin ||
    (userPerms.length > 0
      ? userPerms.includes('edit_task')
      : (currentUser?.permissions?.canEditTask || (typeof checkPermission === 'function' && checkPermission('edit_task'))))
  );

  // Guard: If user doesn't have create/edit task permission, notify and redirect
  useEffect(() => {
    if (!currentUser) return;
    if (isEditMode && !canEditTask) {
      if (typeof addToast === 'function') {
        addToast('Access Denied: You do not have permission to edit tasks. Please contact your administrator.', 'error');
      }
      navigate('/tasks/dashboard', { replace: true });
    } else if (!isEditMode && !canCreateTask) {
      if (typeof addToast === 'function') {
        addToast('Access Denied: You do not have permission to create tasks. Please contact your administrator.', 'error');
      }
      navigate('/tasks/dashboard', { replace: true });
    }
  }, [currentUser, isEditMode, canCreateTask, canEditTask, navigate, addToast]);

  const assignableUsers = useMemo(() => {
    let all = (users && users.length > 0) ? [...users] : [];
    const currentUid = currentUser?.id || currentUser?._id;
    const userCompId = (currentUser?.company?._id || currentUser?.company || currentUser?.companyId)?.toString();

    // Strictly enforce company isolation: Non-super-admins can NEVER see users from other companies
    if (!isSuperAdmin && userCompId) {
      all = all.filter(u => {
        const uCompId = (u.company?._id || u.company || u.companyId)?.toString();
        return !uCompId || uCompId === userCompId;
      });
    }

    if (currentUser) {
      const alreadyPresent = all.some(u => {
        const uid = u.id || u._id;
        return (currentUid && String(uid) === String(currentUid)) || (currentUser.email && u.email && u.email.toLowerCase() === currentUser.email.toLowerCase());
      });
      if (!alreadyPresent) {
        all.unshift({
          ...currentUser,
          id: currentUid,
          _id: currentUid,
          name: currentUser.name || currentUser.fullName || currentUser.username || (currentUser.email ? currentUser.email.split('@')[0] : 'Current User'),
          role: currentUser.role || currentUser.backendRole || 'user'
        });
      }
    }

    if (isAdmin) return all.length > 0 ? all : (currentUser ? [currentUser] : []);

    const userPerms = Array.isArray(currentUser?.permissions) 
      ? currentUser.permissions 
      : (Array.isArray(currentUser?.permissionsList) ? currentUser.permissionsList : []);
    const canAssignToOthers = isManager || userPerms.includes('assign_task');

    if (!canAssignToOthers) {
      // User without assign_task permission can only assign tasks to themselves
      const myObj = all.find(u => String(u.id || u._id) === String(currentUid)) || {
        ...currentUser,
        id: currentUid,
        _id: currentUid,
        name: currentUser?.name || 'Current User'
      };
      return [myObj];
    }

    // Department Member / HOD: Any person in the same department can assign tasks to other doers in the same department!
    const myDeptIdStrs = new Set();
    if (currentUser?.department) {
      myDeptIdStrs.add(String(currentUser.department?._id || currentUser.department));
    }
    if (Array.isArray(currentUser?.departmentIds)) {
      currentUser.departmentIds.forEach(d => myDeptIdStrs.add(String(d?._id || d)));
    }
    if (Array.isArray(departments)) {
      departments.forEach(d => {
        const dId = String(d._id || d.id);
        const isMember = Array.isArray(d.users) && d.users.some(uid => String(uid?._id || uid) === String(currentUid));
        const isDeptHod = String(d.hodId || d.hod?._id || d.hod || '') === String(currentUid);
        if (isMember || isDeptHod) {
          myDeptIdStrs.add(dId);
        }
      });
    }

    if (myDeptIdStrs.size > 0) {
      return all.filter(u => {
        const uId = String(u.id || u._id || '');
        if (uId === String(currentUid)) return true;

        const uDept = String(u.department?._id || u.department || '');
        if (uDept && myDeptIdStrs.has(uDept)) return true;

        if (Array.isArray(u.departmentIds) && u.departmentIds.some(d => myDeptIdStrs.has(String(d?._id || d)))) {
          return true;
        }

        // Check if user is in any shared department's users list
        if (Array.isArray(departments)) {
          const inSharedDept = departments.some(d => {
            if (!myDeptIdStrs.has(String(d._id || d.id))) return false;
            return Array.isArray(d.users) && d.users.some(uid => String(uid?._id || uid) === uId);
          });
          if (inSharedDept) return true;
        }

        return false;
      });
    }

    if (isManager) {
      return all.filter(u => {
        const uId = String(u.id || u._id || '');
        return uId === String(currentId) ||
          u.role === 'user' || u.backendRole === 'sales_executive' ||
          String(u.reportingManager || u.reportingManager?._id || '') === String(currentId) ||
          (currentUser?.subordinates && currentUser.subordinates.map(String).includes(uId));
      });
    }

    const self = all.find(u => String(u.id || u._id || '') === String(currentId) || (currentUser?.email && u.email && u.email.toLowerCase() === currentUser.email.toLowerCase()));
    return self ? [self] : [currentUser].filter(Boolean);
  }, [users, currentUser, isSuperAdmin, isAdmin, isHod, isManager, currentId, departments]);

  // Default logged-in user ID
  const defaultLoggedInUserId = useMemo(() => {
    if (!currentUser) return '';
    const currentUid = currentUser.id || currentUser._id;
    const matched = assignableUsers.find(u => {
      const uid = u.id || u._id;
      return (currentUid && uid === currentUid) || (currentUser.email && u.email && u.email.toLowerCase() === currentUser.email.toLowerCase());
    });
    return matched ? (matched.id || matched._id) : (currentUid || '');
  }, [currentUser, assignableUsers]);

  // ── State ──────────────────────────────────────────────────────────────────
  const [step, setStep] = useState(1);
  const [taskCode, setTaskCode] = useState(() => `TSK-${Math.floor(1000 + Math.random() * 9000)}`);
  const [isLoadingTask, setIsLoadingTask] = useState(false);
  const [isEditDataReady, setIsEditDataReady] = useState(false);

  // Step 1: Details
  const [category, setCategory] = useState(CATEGORIES[0]);
  const [title, setTitle] = useState('');
  const [errors, setErrors] = useState({});
  const [description, setDesc] = useState('');
  const [remarks, setRemarks] = useState('');

  // Step 2: Schedule & Time (Pre-fill assigned employee with logged-in user, priority with Medium)
  const [doerId, setDoerId] = useState(defaultLoggedInUserId);
  const [priority, setPriority] = useState('Medium');
  const [dueDate, setDueDate] = useState('');
  const [timeHour, setTimeHour] = useState('11');
  const [timeMin, setTimeMin] = useState('59');
  const [timeAmPm, setTimeAmPm] = useState('PM');
  const [isRevised, setIsRevised] = useState(false);

  // Load task for editing when in edit mode
  useEffect(() => {
    if (!editTaskId) return;

    let isMounted = true;
    const fetchTaskDetails = async () => {
      let t = tasks?.find(item => String(item.id || item._id || item.code) === String(editTaskId));
      if (!t) {
        setIsLoadingTask(true);
        try {
          const res = await taskApi.getTaskById(editTaskId);
          t = res?.data || res;
        } catch (err) {
          console.error('Error fetching task for editing:', err);
          addToast?.('Failed to load task details for editing', 'error');
        } finally {
          if (isMounted) setIsLoadingTask(false);
        }
      }

      if (!t || !isMounted) return;

      if (t.code) setTaskCode(t.code);
      if (t.title) setTitle(t.title);
      if (t.description) setDesc(t.description);
      if (t.category) setCategory(t.category);
      else if (t.taskType) setCategory(t.taskType);

      // Assigned Employee
      const assignedUserRef = (typeof t.assignedTo === 'object' ? t.assignedTo?._id || t.assignedTo?.id : t.assignedTo) || t.doerId;
      if (assignedUserRef) setDoerId(String(assignedUserRef));

      // Priority
      if (t.priority) {
        const normPriority = t.priority.charAt(0).toUpperCase() + t.priority.slice(1).toLowerCase();
        setPriority(normPriority);
      }

      // Proof / Attachment
      const isCompulsory = t.attachmentRule === 'compulsory' || t.requiresAttachment === true || t.isProofRequired === true;
      setAttRule(isCompulsory ? 'compulsory' : 'optional');

      // Due Date
      const rawDate = t.dueDate || t.revisedDate;
      if (rawDate) {
        const dStr = typeof rawDate === 'string' ? rawDate.slice(0, 10) : new Date(rawDate).toISOString().slice(0, 10);
        setDueDate(dStr);
      }

      // Due Time
      if (t.dueTime) {
        const timeParts = t.dueTime.match(/(\d+):(\d+)\s*(AM|PM)?/i);
        if (timeParts) {
          let h = parseInt(timeParts[1], 10);
          const m = timeParts[2].padStart(2, '0');
          let ampm = timeParts[3] ? timeParts[3].toUpperCase() : null;
          if (!ampm) {
            if (h >= 12) {
              ampm = 'PM';
              if (h > 12) h -= 12;
            } else {
              ampm = 'AM';
              if (h === 0) h = 12;
            }
          }
          setTimeHour(String(h).padStart(2, '0'));
          setTimeMin(m);
          setTimeAmPm(ampm);
        }
      }

      // Frequency
      if (t.frequency) {
        const f = t.frequency.toLowerCase();
        let matchedFreq = 'One-Time';
        if (f === 'daily') matchedFreq = 'Daily';
        else if (f === 'weekly') matchedFreq = 'Weekly';
        else if (f === 'fortnightly') matchedFreq = 'Fortnightly';
        else if (f === 'monthly') matchedFreq = 'Monthly';
        else if (f === 'quarterly') matchedFreq = 'Quarterly';
        else if (f === 'half_yearly' || f === 'half-yearly') matchedFreq = 'Half-Yearly';
        else if (f === 'yearly') matchedFreq = 'Yearly';
        setFrequency(matchedFreq);
      }

      // Frequency Config
      const fConfig = t.frequencyConfig || t.customRule;
      if (fConfig) {
        if (fConfig.scheduleMode) setScheduleMode(fConfig.scheduleMode);
        if (fConfig.dayWiseConfig?.dayOfWeek) setDayWiseDay(fConfig.dayWiseConfig.dayOfWeek);
        if (fConfig.dayWiseConfig?.weekOccurrence) setDayWiseWeek(fConfig.dayWiseConfig.weekOccurrence);
        if (fConfig.weeklyRunDay) setWRD(fConfig.weeklyRunDay);
        if (fConfig.dateWiseConfig?.fortnightDate1) setFortnightDate1(fConfig.dateWiseConfig.fortnightDate1);
        if (fConfig.dateWiseConfig?.fortnightDate2) setFortnightDate2(fConfig.dateWiseConfig.fortnightDate2);
        if (fConfig.customRule?.fortnightDate1) setFortnightDate1(fConfig.customRule.fortnightDate1);
        if (fConfig.customRule?.fortnightDate2) setFortnightDate2(fConfig.customRule.fortnightDate2);
        if (fConfig.customRule?.dayWiseDay) setDayWiseDay(fConfig.customRule.dayWiseDay);
        if (fConfig.customRule?.dayWiseWeek) setDayWiseWeek(fConfig.customRule.dayWiseWeek);
      }

      setIsEditDataReady(true);
    };

    fetchTaskDetails();
    return () => { isMounted = false; };
  }, [editTaskId, tasks]);

  // Auto-correct time if selected time has passed for today (only in create mode)
  useEffect(() => {
    if (isEditMode) return;
    if (dueDate && isPastTime(dueDate, timeHour, timeMin, timeAmPm)) {
      const next = getNextFutureTime(dueDate);
      setTimeHour(next.hour);
      setTimeMin(next.min);
      setTimeAmPm(next.amPm);
    }
  }, [dueDate, timeHour, timeMin, timeAmPm, isEditMode]);

  // Auto-select logged-in user as assigned employee whenever users/assignableUsers load (only in create mode)
  useEffect(() => {
    if (isEditMode) return;
    if (currentUser && assignableUsers.length > 0) {
      const currentUid = currentUser.id || currentUser._id;
      const matched = assignableUsers.find(u => {
        const uid = u.id || u._id;
        return (currentUid && uid === currentUid) || (currentUser.email && u.email && u.email.toLowerCase() === currentUser.email.toLowerCase());
      });
      const resolvedId = matched ? (matched.id || matched._id) : currentUid;

      // If doerId is empty or matches initial placeholder, set to logged-in user
      if (!doerId || doerId === currentUid || doerId === currentUser.id || doerId === currentUser._id) {
        if (resolvedId) {
          setDoerId(resolvedId);
        }
      }
    }
  }, [assignableUsers, currentUser, isEditMode]);

  // Sync doerId only if selected user was removed from list
  useEffect(() => {
    if (isEditMode) return;
    if (doerId && assignableUsers.length > 0) {
      const exists = assignableUsers.some(u => (u.id || u._id) === doerId);
      if (!exists) {
        const currentUid = currentUser?.id || currentUser?._id;
        const matched = assignableUsers.find(u => {
          const uid = u.id || u._id;
          return (currentUid && uid === currentUid) || (currentUser?.email && u.email && u.email.toLowerCase() === currentUser.email.toLowerCase());
        });
        setDoerId(matched ? (matched.id || matched._id) : (assignableUsers[0]?.id || assignableUsers[0]?._id || ''));
      }
    }
  }, [assignableUsers, doerId, currentUser, isEditMode]);

  // Step 3: Proof Rule (No pre-fill)
  const [attachmentRule, setAttRule] = useState('optional'); // Default to 'No' (optional)

  // Step 4: Repeat & Recurrence (No pre-fill)
  const [frequency, setFrequency] = useState('');
  const [weeklyRunDay, setWRD] = useState('Monday');
  const [scheduleMode, setScheduleMode] = useState('day_wise'); // 'date_wise' | 'day_wise'
  const [dateWiseDate, setDateWiseDate] = useState(getTodayStr);
  const [dayWiseDay, setDayWiseDay] = useState('Monday');
  const [dayWiseWeek, setDayWiseWeek] = useState('1st'); // '1st', '2nd', '3rd', '4th', 'last' (or 'Week 1', 'Week 2' for Fortnightly)
  const [fortnightDate1, setFortnightDate1] = useState(getTodayStr);
  const [fortnightDate2, setFortnightDate2] = useState(() => addDaysToStr(getTodayStr(), 15));
  const [offDays, setOffDays] = useState({
    first_off: 'Sunday', second_off: 'Sunday', third_off: 'Sunday',
    fourth_off: 'Sunday', fifth_off: 'Sunday', sixth_off: 'Sunday',
  });
  const [skipWeeklyOff, setSkipWO] = useState(true);
  const [skipHolidays, setSkipHol] = useState(true);
  const [offAction, setOffAction] = useState('next_working_day');

  // Submission
  const [submitting, setSubmitting] = useState(false);
  const [showModal, setShowModal] = useState(false);
  const [conflictReason, setConflictReason] = useState('');
  const [suggestedDate, setSuggestedDate] = useState('');

  // ── Derived ────────────────────────────────────────────────────────────────
  const dueTime24 = useMemo(() => {
    let h = parseInt(timeHour, 10);
    if (timeAmPm === 'AM') { if (h === 12) h = 0; }
    else { if (h !== 12) h += 12; }
    return `${String(h).padStart(2, '0')}:${timeMin}`;
  }, [timeHour, timeMin, timeAmPm]);

  const dueTimeDisplay = `${parseInt(timeHour, 10)}:${timeMin} ${timeAmPm}`;
  const assignedUser = useMemo(() => assignableUsers.find(u => (u.id || u._id) === doerId), [assignableUsers, doerId]);

  const getUserRole = useCallback((u) => {
    if (!u) return '';
    const r = (u.backendRole || u.role || '').toLowerCase();
    if (r === 'super_admin' || r === 'superadmin' || r === 'super admin') return 'Super Admin';
    if (r === 'admin' || r === 'company_admin') return 'Admin';
    if (r === 'owner' || r === 'company_owner') return 'Company Owner';
    if (r === 'hod') return 'HOD';
    if (r === 'sales_manager' || r === 'manager') return 'Manager';
    if (r === 'sales_executive' || r === 'executive' || r === 'employee' || r === 'user') return 'Employee';
    return u.roleLabel || 'Employee';
  }, []);

  const getUserDesignation = useCallback((u) => {
    if (!u) return '';
    let desig = (typeof u.designation === 'object' ? u.designation?.designationName : u.designation) || u.designationName;
    if (!desig && designations && designations.length > 0) {
      const found = designations.find(d => (d._id || d.id) === (u.designationId || u.designation));
      if (found) desig = found.designationName || found.name;
    }
    return desig || '';
  }, [designations]);

  const getUserRoleAndDesignation = useCallback((u) => {
    if (!u) return '';
    const roleStr = getUserRole(u);
    const desigStr = getUserDesignation(u);
    if (desigStr && desigStr.toLowerCase().trim() !== roleStr.toLowerCase().trim()) {
      return `Role: ${roleStr} • Designation: ${desigStr}`;
    }
    if (desigStr) {
      return `Role: ${roleStr} • Designation: ${desigStr}`;
    }
    return `Role: ${roleStr} • Designation: ${roleStr}`;
  }, [getUserRole, getUserDesignation]);

  // Recurrence display summary for review strip
  const recurrenceSummaryText = useMemo(() => {
    if (frequency === 'One-Time') return 'One-Time';
    if (frequency === 'Daily') return 'Daily (Every Working Day)';
    if (frequency === 'Weekly') {
      return `Weekly · Every ${dayWiseDay}`;
    }
    if (frequency === 'Fortnightly') {
      if (scheduleMode === 'date_wise') {
        return `Fortnightly · ${fortnightDate1} & ${fortnightDate2}`;
      }
      return `Fortnightly · ${dayWiseWeek} (${dayWiseDay})`;
    }
    if (scheduleMode === 'date_wise') {
      return `${frequency} · Date-wise (${dateWiseDate || dueDate})`;
    }
    return `${frequency} · ${dayWiseWeek} Week (${dayWiseDay})`;
  }, [frequency, scheduleMode, dateWiseDate, dueDate, dayWiseDay, dayWiseWeek, fortnightDate1, fortnightDate2]);

  const showCalendarPicker = !frequency || frequency === 'One-Time' || frequency === 'Daily';

  const memberOff = useMemo(() => {
    const mOff = weeklyOffs?.memberWeeklyOffs?.[doerId];
    if (mOff) return Array.isArray(mOff) ? mOff.flat(Infinity) : [mOff];
    const oOff = weeklyOffs?.overallWeeklyOff;
    if (Array.isArray(oOff)) return oOff.flat(Infinity);
    return [oOff || 'Sunday'];
  }, [weeklyOffs, doerId]);

  const dateval = useMemo(() => {
    if (!dueDate) return { isValid: true };
    const overallOff = weeklyOffs?.overallWeeklyOff || 'Sunday';
    return validateTaskDate(dueDate, holidays, overallOff, memberOff, assignedUser?.name || 'Assignee');
  }, [dueDate, holidays, weeklyOffs, memberOff, assignedUser]);

  const nextWD = useMemo(() => {
    if (!dueDate || dateval.isValid) return '';
    const overallOff = weeklyOffs?.overallWeeklyOff || 'Sunday';
    return getNextWorkingDay(dueDate, holidays, overallOff, memberOff, assignedUser?.name || 'Assignee');
  }, [dueDate, dateval.isValid, holidays, weeklyOffs, memberOff, assignedUser]);

  const isToday = dueDate === getTodayStr();
  const now = new Date();
  const curHour = now.getHours();
  const curMin = now.getMinutes();

  const isHourDisabled = (h12) => {
    if (!isToday) return false;
    const h24 = to24Hour(h12, timeAmPm);
    if (h24 < curHour) return true;
    if (h24 === curHour && curMin >= 59) return true;
    return false;
  };

  const isMinDisabled = (minVal) => {
    if (!isToday) return false;
    const selectedH24 = to24Hour(timeHour, timeAmPm);
    if (selectedH24 < curHour) return true;
    if (selectedH24 === curHour && parseInt(minVal, 10) <= curMin) return true;
    return false;
  };

  // ── Stepper Navigation ─────────────────────────────────────────────────────
  const goToStep = (target) => {
    if (target === step) return;
    setStep(target);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleNextFromStep1 = () => {
    if (!title.trim()) {
      setTitleErr(true);
      addToast?.('Please enter a task title to continue.', 'warning');
      return;
    }
    setTitleErr(false);
    setStep(2);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleNextFromStep2 = () => {
    if (!doerId) {
      addToast?.('Please select an assigned employee.', 'warning');
      return;
    }
    if (!dueDate) {
      addToast?.('Please select a due date.', 'warning');
      return;
    }
    if (isPastTime(dueDate, timeHour, timeMin, timeAmPm)) {
      addToast?.('Selected due time has already passed for today. Please select an upcoming time.', 'error');
      return;
    }
    // Block if the selected date is a holiday or weekly off
    if (!dateval.isValid) {
      const reason = dateval.reason || 'Selected date is a holiday or weekly off day.';
      addToast?.(
        nextWD
          ? `${reason} Please shift to ${nextWD} or pick another working day.`
          : `${reason} Please select a valid working day before continuing.`,
        'error'
      );
      return;
    }
    setStep(3);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleNextFromStep3 = () => {
    setStep(4);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  // ── Frequency & Offs Handlers ──────────────────────────────────────────────
  const selectFreq = (id) => {
    setFrequency(id);
    if (id === 'Daily') {
      if (!dueDate) setDueDate(getTodayStr());
      addToast?.('Daily frequency selected — task will repeat every working day.', 'info');
    } else if (id === 'Weekly') {
      setScheduleMode('day_wise');
      const day = dayWiseDay || weeklyRunDay || 'Monday';
      setWRD(day);
      const nd = nextDateForWeekday(day);
      if (nd) { setDueDate(nd); setIsRevised(false); }
      addToast?.(`Weekly frequency selected — task scheduled every ${day}.`, 'info');
    } else if (id === 'Fortnightly') {
      const d1 = fortnightDate1 || getTodayStr();
      const d2 = fortnightDate2 || addDaysToStr(d1, 15);
      setFortnightDate1(d1);
      setFortnightDate2(d2);
      if (scheduleMode === 'date_wise') {
        setDueDate(d1);
      } else {
        const day = dayWiseDay || 'Monday';
        const nd = nextDateForWeekday(day);
        if (nd) setDueDate(nd);
      }
      setIsRevised(false);
      addToast?.('Fortnightly (15 Days) selected — scheduled for 2 dates every month.', 'info');
    } else if (id === 'Monthly') {
      if (dayWiseWeek.startsWith('Week')) setDayWiseWeek('1st');
      if (scheduleMode === 'date_wise') {
        setDueDate(dateWiseDate || getTodayStr());
      } else {
        const nd = getDateForNthWeekday(dayWiseWeek || '1st', dayWiseDay || 'Monday');
        if (nd) setDueDate(nd);
      }
      addToast?.('Monthly frequency selected — task scheduled once each month.', 'info');
    } else if (id === 'Quarterly') {
      if (dayWiseWeek.startsWith('Week')) setDayWiseWeek('1st');
      if (scheduleMode === 'date_wise') {
        setDueDate(dateWiseDate || getTodayStr());
      } else {
        const nd = getDateForNthWeekday(dayWiseWeek || '1st', dayWiseDay || 'Monday');
        if (nd) setDueDate(nd);
      }
      addToast?.('Quarterly frequency selected — task scheduled every 3 months.', 'info');
    } else if (id === 'Half-Yearly') {
      if (dayWiseWeek.startsWith('Week')) setDayWiseWeek('1st');
      if (scheduleMode === 'date_wise') {
        setDueDate(dateWiseDate || getTodayStr());
      } else {
        const nd = getDateForNthWeekday(dayWiseWeek || '1st', dayWiseDay || 'Monday');
        if (nd) setDueDate(nd);
      }
      addToast?.('Half-Yearly (6 Months) selected — task scheduled every 6 months.', 'info');
    } else if (id === 'Yearly') {
      if (scheduleMode === 'date_wise') {
        setDueDate(dateWiseDate || getTodayStr());
      } else {
        const nd = getDateForNthWeekday(dayWiseWeek || '1st', dayWiseDay || 'Monday');
        if (nd) setDueDate(nd);
      }
      addToast?.('Yearly frequency selected — task scheduled once each year.', 'info');
    } else if (id === 'One-Time') {
      if (!dueDate) setDueDate(getTodayStr());
      addToast?.('One-Time task selected — single execution on scheduled due date.', 'info');
    }
  };

  const setRunDay = (day) => {
    setWRD(day);
    setDayWiseDay(day);
    const nd = nextDateForWeekday(day);
    if (nd) { setDueDate(nd); setIsRevised(false); }
  };

  const setOffSlot = (key, val) => {
    setOffDays(p => ({ ...p, [key]: val }));
  };

  const applyAllSundays = () => {
    setOffDays({
      first_off: 'Sunday', second_off: 'Sunday', third_off: 'Sunday',
      fourth_off: 'Sunday', fifth_off: 'Sunday', sixth_off: 'Sunday',
    });
    addToast?.('Configured all Sundays (1st to 6th occurrence) as OFF.', 'info');
  };

  const applySatSunAlternate = () => {
    setOffDays({
      first_off: 'Sunday', second_off: 'Saturday', third_off: 'Sunday',
      fourth_off: 'Saturday', fifth_off: 'Sunday', sixth_off: 'Sunday',
    });
    addToast?.('Configured 2nd & 4th Saturday + All Sundays as OFF.', 'info');
  };

  const applyAllSaturdays = () => {
    setOffDays({
      first_off: 'Saturday', second_off: 'Saturday', third_off: 'Saturday',
      fourth_off: 'Saturday', fifth_off: 'Saturday', sixth_off: 'Saturday',
    });
    addToast?.('Configured all Saturdays (1st to 6th occurrence) as OFF.', 'info');
  };

  const clearAllOffs = () => {
    setOffDays({
      first_off: '', second_off: '', third_off: '',
      fourth_off: '', fifth_off: '', sixth_off: '',
    });
    addToast?.('Cleared all off-day rules (all days are working).', 'info');
  };

  const activeOffSummary = useMemo(() => {
    const entries = [
      { label: '1st', val: offDays.first_off },
      { label: '2nd', val: offDays.second_off },
      { label: '3rd', val: offDays.third_off },
      { label: '4th', val: offDays.fourth_off },
      { label: '5th', val: offDays.fifth_off },
      { label: '6th', val: offDays.sixth_off },
    ].filter(e => Boolean(e.val));

    if (entries.length === 0) return 'No off days configured (All 7 days are working)';

    if (entries.length === 6 && entries.every(e => e.val === 'Sunday')) {
      return 'Every Sunday is OFF (1st through 6th occurrence of each month)';
    }
    if (entries.length === 6 && entries.every(e => e.val === 'Saturday')) {
      return 'Every Saturday is OFF (1st through 6th occurrence of each month)';
    }

    return entries.map(e => `${e.label} ${e.val} OFF`).join(' • ');
  }, [offDays]);

  // ── Final Submission & Advance Dispatch ────────────────────────────────────
  const doCreateAndDispatch = async (finalDate) => {
    if (submitting) return;
    setSubmitting(true);
    try {
      const targetUser = assignableUsers.find(u => (u.id || u._id) === doerId);
      const activeOffs = Object.entries(offDays).filter(([, v]) => v && v.trim()).map(([k, v]) => `${k}:${v}`);
      const freqVal = frequency === 'One-Time' ? 'one_time'
        : frequency === 'Fortnightly' ? 'fortnightly'
          : frequency === 'Half-Yearly' ? 'half_yearly'
            : frequency.toLowerCase();

      // Recurrence template config
      const isDateWise = scheduleMode === 'date_wise';
      const isDayWise = scheduleMode === 'day_wise';
      const isMultiRecurring = frequency !== 'One-Time' && frequency !== 'Daily';

      const freqConfig = {
        frequencyType: freqVal,
        scheduleMode: isMultiRecurring ? scheduleMode : 'standard',
        dateWiseConfig: isMultiRecurring && isDateWise ? {
          targetDate: frequency === 'Fortnightly' ? fortnightDate1 : (dateWiseDate || finalDate),
          fortnightDate1: frequency === 'Fortnightly' ? fortnightDate1 : undefined,
          fortnightDate2: frequency === 'Fortnightly' ? fortnightDate2 : undefined,
        } : null,
        dayWiseConfig: isMultiRecurring && isDayWise ? {
          weekOccurrence: dayWiseWeek,
          dayOfWeek: dayWiseDay
        } : null,
        weeklyRunDay: isDayWise ? dayWiseDay : (weeklyRunDay || 'Monday'),
        offConfig: [
          ...(skipWeeklyOff ? ['skip_weekly_offs'] : []),
          ...(skipHolidays ? ['skip_holidays'] : []),
          ...activeOffs,
        ],
        customRule: {
          offAction,
          scheduleMode: isMultiRecurring ? scheduleMode : 'standard',
          dateWiseDate: frequency === 'Fortnightly' ? fortnightDate1 : (dateWiseDate || finalDate),
          fortnightDate1: frequency === 'Fortnightly' ? fortnightDate1 : undefined,
          fortnightDate2: frequency === 'Fortnightly' ? fortnightDate2 : undefined,
          dayWiseWeek,
          dayWiseDay,
          firstOff: offDays.first_off || '',
          secondOff: offDays.second_off || '',
          thirdOff: offDays.third_off || '',
          fourthOff: offDays.fourth_off || '',
          fifthOff: offDays.fifth_off || '',
          sixthOff: offDays.sixth_off || '',
          weeklyRunDay: isDayWise ? dayWiseDay : (weeklyRunDay || 'Monday'),
          assignedOffDay: memberOff?.[0] || weeklyOffs.overallWeeklyOff || 'Sunday',
        },
      };

      // If editing existing task
      if (isEditMode) {
        const updatePayload = {
          title: title.trim(),
          description: description.trim(),
          category,
          taskType: category,
          assignedTo: doerId,
          doerId,
          doerName: targetUser?.name || 'Assigned User',
          priority: priority || 'Medium',
          frequency: freqVal,
          frequencyConfig: freqConfig,
          dueDate: finalDate,
          dueTime: dueTime24,
          attachmentRule,
          requiresAttachment: attachmentRule === 'compulsory',
        };

        await updateTask(editTaskId, updatePayload);
        addToast?.('Task updated successfully!', 'success');
        navigate(`/tasks/${editTaskId}`);
        return;
      }

      // Build task object
      const singleTask = {
        code: taskCode,
        title: title.trim(),
        description: description.trim(),
        remarks: remarks.trim() ? [{ text: remarks.trim(), createdAt: new Date().toISOString() }] : [],
        category,
        taskType: category,
        doerId,
        doerName: targetUser?.name || 'Assigned User',
        assignedTo: doerId,
        assignedBy: currentUser?.id || currentUser?._id,
        priority: priority || 'Medium',
        frequency: freqVal,
        frequencyConfig: freqConfig,
        dueDate: finalDate,
        dueTime: dueTime24,
        attachmentRule,
        requiresAttachment: attachmentRule === 'compulsory',
        recurrenceDates: frequency === 'Fortnightly' && isDateWise ? [fortnightDate1, fortnightDate2] : undefined,
        status: 'Pending',
        createdAt: new Date().toISOString(),
      };

      // Save task into backend and state
      await addTask(singleTask);

      // Register recurring frequency configuration on backend if recurring
      if (frequency !== 'One-Time' && saveFrequencyConfig) {
        try {
          await saveFrequencyConfig({
            title: title.trim(),
            frequencyType: freqVal,
            scheduleMode: isMultiRecurring ? scheduleMode : 'standard',
            dateWiseConfig: isMultiRecurring && isDateWise ? { targetDate: dateWiseDate || finalDate } : null,
            dayWiseConfig: isMultiRecurring && isDayWise ? {
              weekOccurrence: dayWiseWeek,
              dayOfWeek: dayWiseDay
            } : null,
            offConfig: freqConfig.offConfig,
            customRule: freqConfig.customRule,
            applicableTo: { type: 'User', userRef: doerId },
            taskTemplate: {
              title: title.trim(),
              description: description.trim(),
              priority: (priority || 'Medium').toLowerCase(),
              attachmentRule,
              assignedTo: doerId,
              assignedBy: currentUser?.id || currentUser?._id,
            }
          });
        } catch (e) {
          console.warn('Frequency config note:', e.message);
        }
      }

      addToast?.('Task created & assigned successfully!', 'success', { notify: true, title: 'Task Created', force: true, source: 'task' });
      navigate(isExec ? '/tasks/my-tasks' : '/tasks/all');
    } catch (err) {
      console.error('Task creation error:', err);
      addToast?.('Failed to create tasks. Please try again.', 'error');
    } finally {
      setSubmitting(false);
      setShowModal(false);
    }
  };

  const handleSubmit = async (e) => {
    if (e && e.preventDefault) e.preventDefault();
    if (submitting) return;

    const newErrors = {};

    if (!title.trim()) {
      newErrors.title = 'Task title is required.';
    }
    if (!doerId) {
      newErrors.doerId = 'Please select an assigned employee.';
    }
    // Priority is optional (defaults to 'Medium')
    if (!dueDate) {
      newErrors.dueDate = 'Please select a valid due date.';
    } else if (isPastTime(dueDate, timeHour, timeMin, timeAmPm)) {
      newErrors.dueTime = 'Selected due time has already passed for today. Please select an upcoming time.';
    }
    if (!attachmentRule) {
      newErrors.attachmentRule = 'Please select Yes or No for compulsory proof/attachment.';
    }
    if (!frequency) {
      newErrors.frequency = 'Please select a repeat schedule frequency.';
    }
    if (frequency === 'Fortnightly' && scheduleMode === 'date_wise') {
      if (!fortnightDate1 || !fortnightDate2) {
        newErrors.dueDate = 'Please select both 1st and 2nd assignment dates for Fortnightly frequency.';
      }
    }

    if (Object.keys(newErrors).length > 0) {
      setErrors(newErrors);

      // Focus and scroll to first invalid field
      if (newErrors.title) {
        addToast?.('Please enter a task title.', 'warning');
        const el = document.getElementById('task-title-input');
        if (el) { el.focus(); el.scrollIntoView({ behavior: 'smooth', block: 'center' }); }
      } else if (newErrors.doerId) {
        addToast?.('Please select an assigned employee.', 'warning');
        const el = document.getElementById('task-assignee-select');
        if (el) { el.focus(); el.scrollIntoView({ behavior: 'smooth', block: 'center' }); }
      } else if (newErrors.dueDate) {
        addToast?.(newErrors.dueDate, 'warning');
        const el = document.getElementById('task-due-date-input') || document.getElementById('repeat-frequency-select');
        if (el) { el.focus?.(); el.scrollIntoView({ behavior: 'smooth', block: 'center' }); }
      } else if (newErrors.dueTime) {
        addToast?.(newErrors.dueTime, 'error');
        const el = document.getElementById('task-due-date-input') || document.getElementById('repeat-frequency-select');
        if (el) { el.scrollIntoView({ behavior: 'smooth', block: 'center' }); }
      } else if (newErrors.attachmentRule) {
        addToast?.('Please specify if proof/attachment is compulsory (Yes or No).', 'warning');
        const el = document.getElementById('section-proof-rule');
        if (el) { el.scrollIntoView({ behavior: 'smooth', block: 'center' }); }
      } else if (newErrors.frequency) {
        addToast?.('Please select repeat schedule frequency.', 'warning');
        const el = document.getElementById('repeat-frequency-select');
        if (el) { el.focus(); el.scrollIntoView({ behavior: 'smooth', block: 'center' }); }
      }
      return;
    }

    if (!dateval.isValid && frequency === 'One-Time') {
      setShowModal(true);
      return;
    }

    await doCreateAndDispatch(dueDate);
  };

  return (
    <div style={{ maxWidth: 980, margin: '0 auto', paddingBottom: 32, fontFamily: FONT }}>

      {/* Page Header */}
      <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 18 }}>
        <button
          type="button"
          onClick={() => navigate(-1)}
          aria-label="Back"
          style={{
            width: 34, height: 34, borderRadius: 8, flexShrink: 0,
            background: '#fff', border: '1px solid #e2e8f0',
            color: '#475569', display: 'flex', alignItems: 'center', justifyContent: 'center',
            cursor: 'pointer', transition: 'all 0.15s ease'
          }}
          onMouseEnter={e => { e.currentTarget.style.borderColor = BRAND; e.currentTarget.style.color = BRAND; e.currentTarget.style.background = BRAND_LIGHT; }}
          onMouseLeave={e => { e.currentTarget.style.borderColor = '#e2e8f0'; e.currentTarget.style.color = '#475569'; e.currentTarget.style.background = '#fff'; }}
        >
          <ArrowLeft size={15} />
        </button>
        <h1 style={{ fontSize: 19, fontWeight: 700, color: '#0f172a', margin: 0, letterSpacing: '-0.02em' }}>
          {isEditMode ? 'Edit Task' : 'Create New Task'}
        </h1>
        <span style={{
          fontSize: 10.5, color: '#64748b', fontFamily: 'monospace', fontWeight: 500,
          background: '#f8fafc', border: '1px solid #e2e8f0', padding: '2px 8px', borderRadius: 5
        }}>
          {taskCode}
        </span>
      </div>

      {/* Main Form Card */}
      <div style={{
        background: '#fff', borderRadius: 14, border: '1px solid #e2e8f0',
        boxShadow: '0 4px 24px -4px rgba(15,23,42,0.09)', position: 'relative'
      }}>

        {/* Card Header */}
        <div 
          className="create-task-card-header"
          style={{
            background: 'linear-gradient(135deg, #2E6FA0 0%, #245a87 60%, #1a4f72 100%)',
            padding: '16px 28px',
            borderTopLeftRadius: 13,
            borderTopRightRadius: 13,
            display: 'flex', alignItems: 'center', justifyContent: 'space-between',
            flexWrap: 'wrap', gap: 10
          }}
        >
          <div>
            <div style={{ fontSize: 15, fontWeight: 700, color: '#fff', letterSpacing: '-0.01em' }}>
              {isEditMode ? 'Task Edit & Assignment Form' : 'Task Creation & Assignment Form'}
            </div>
            <div style={{ fontSize: 11.5, color: 'rgba(255,255,255,0.65)', marginTop: 2 }}>
              {isEditMode ? 'Modify task deliverables, schedule, or assigned employee' : 'All fields visible at once'}
            </div>
          </div>
          {/* Live summary pills */}
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
            {title && (
              <span style={{ background: 'rgba(255,255,255,0.14)', color: '#fff', padding: '3px 11px', borderRadius: 20, fontSize: 11, fontWeight: 600, border: '1px solid rgba(255,255,255,0.2)' }}>
                {title.slice(0, 26)}{title.length > 26 ? '...' : ''}
              </span>
            )}
            {assignedUser && (
              <span style={{ background: 'rgba(255,255,255,0.14)', color: '#fff', padding: '3px 11px', borderRadius: 20, fontSize: 11, fontWeight: 600, border: '1px solid rgba(255,255,255,0.2)' }}>
                {assignedUser.name} · {getUserRoleAndDesignation(assignedUser)}
              </span>
            )}
            {priority && (
              <span style={{ background: 'rgba(255,255,255,0.14)', color: '#fff', padding: '3px 11px', borderRadius: 20, fontSize: 11, fontWeight: 600, border: '1px solid rgba(255,255,255,0.2)' }}>
                {priority} Priority
              </span>
            )}
          </div>
        </div>
        <div 
          className="create-task-form-grid"
          style={{ padding: '20px 28px', display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px 24px' }}
        >

          {/* ─ ROW 1 LEFT: Task Title ─ */}
          <div>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 }}>
              <label htmlFor="task-title-input" style={{ fontSize: 12, fontWeight: 700, color: '#374151', letterSpacing: '0.01em' }}>
                Task Title <span style={{ color: '#ef4444' }}>*</span>
              </label>
              <span style={{ fontSize: 10.5, color: '#9ca3af' }}>{title.length}/100</span>
            </div>
            <input
              id="task-title-input"
              type="text"
              value={title}
              maxLength={100}
              onChange={e => { setTitle(e.target.value); if (e.target.value.trim()) setErrors(p => ({ ...p, title: undefined })); }}
              placeholder="e.g. Call 20 High-Value Inactive Customers for Follow-up"
              style={{
                ...inputStyle,
                height: 40,
                padding: '0 13px', fontSize: 13,
                borderColor: errors.title ? '#ef4444' : '#d1d5db',
                background: errors.title ? '#fff1f2' : '#fff'
              }}
              onFocus={onFocus} onBlur={onBlur}
            />
            {errors.title && (
              <div style={{ marginTop: 4, fontSize: 11, color: '#ef4444', display: 'flex', alignItems: 'center', gap: 4 }}>
                <AlertCircle size={11} /> {errors.title}
              </div>
            )}
          </div>

          {/* ─ ROW 1 RIGHT: Description ─ */}
          <div>
            <label style={{ display: 'block', fontSize: 12, fontWeight: 700, color: '#374151', marginBottom: 6, letterSpacing: '0.01em' }}>
              Description <span style={{ fontSize: 10.5, color: '#9ca3af', fontWeight: 400 }}>(Optional)</span>
            </label>
            <input
              type="text"
              value={description}
              onChange={e => setDesc(e.target.value)}
              placeholder="Explain deliverables, targets, or step-by-step instructions..."
              style={{ ...inputStyle, height: 40, padding: '0 13px', fontSize: 13, borderColor: '#d1d5db' }}
              onFocus={onFocus} onBlur={onBlur}
            />
          </div>

          {/* ─ ROW 2 LEFT: Repeat Frequency ─ */}
          <div>
            <label htmlFor="repeat-frequency-select" style={{ display: 'block', fontSize: 12, fontWeight: 700, color: '#374151', marginBottom: 6 }}>
              Repeat Frequency <span style={{ color: '#ef4444' }}>*</span>
            </label>
            <CustomSelect
              id="repeat-frequency-select"
              value={frequency}
              onChange={(val) => {
                selectFreq(val);
                if (val) setErrors(p => ({ ...p, frequency: undefined }));
              }}
              placeholder="-- Select Repeat Frequency --"
              options={FREQUENCY_OPTIONS.map(opt => ({
                value: opt.id,
                label: opt.label,
                subLabel: opt.desc
              }))}
              error={errors.frequency}
            />
            {errors.frequency && (
              <div style={{ marginTop: 4, fontSize: 11, color: '#ef4444', display: 'flex', alignItems: 'center', gap: 4 }}>
                <AlertCircle size={11} /> {errors.frequency}
              </div>
            )}
            {/* Skip options if recurring */}
            {frequency && frequency !== 'One-Time' && (
              <div style={{ display: 'flex', gap: 14, marginTop: 7, alignItems: 'center' }}>
                <label style={{ display: 'inline-flex', alignItems: 'center', gap: 5, fontSize: 11, color: '#4b5563', cursor: 'pointer', userSelect: 'none' }}>
                  <input type="checkbox" checked={skipWeeklyOff} onChange={e => setSkipWO(e.target.checked)} style={{ accentColor: BRAND, width: 13, height: 13 }} />
                  Skip Weekly Offs
                </label>
                <label style={{ display: 'inline-flex', alignItems: 'center', gap: 5, fontSize: 11, color: '#4b5563', cursor: 'pointer', userSelect: 'none' }}>
                  <input type="checkbox" checked={skipHolidays} onChange={e => setSkipHol(e.target.checked)} style={{ accentColor: BRAND }} />
                  Skip Holidays
                </label>
              </div>
            )}
          </div>

          {/* ─ ROW 2 RIGHT: Recurrence Config ─ */}
          <div>
            <label style={{ display: 'block', fontSize: 12, fontWeight: 700, color: '#374151', marginBottom: 6 }}>
              Recurrence Schedule
            </label>
            {/* Daily Banner */}
            {frequency === 'Daily' && (
              <div style={{
                height: 40, display: 'flex', alignItems: 'center',
                background: '#f0fdf4', border: '1px solid #86efac', borderRadius: 8, padding: '0 12px', gap: 8, boxSizing: 'border-box'
              }}>
                <CheckCircle2 size={15} color="#16a34a" style={{ flexShrink: 0 }} />
                <span style={{ fontSize: 11.5, fontWeight: 600, color: '#166534', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                  Daily Active · Repeats every working day automatically
                </span>
              </div>
            )}

            {/* Weekly Recurrence */}
            {frequency === 'Weekly' && (
              <div style={{ display: 'flex', gap: 4 }}>
                {['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map((d, i) => {
                  const full = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'][i];
                  const active = dayWiseDay === full;
                  return (
                    <button key={full} type="button" onClick={() => { setDayWiseDay(full); setRunDay(full); }}
                      style={{ flex: 1, height: 40, padding: 0, borderRadius: 6, fontSize: 11, fontWeight: active ? 700 : 500, cursor: 'pointer', fontFamily: FONT, border: active ? `2px solid ${BRAND}` : '1px solid #d1d5db', background: active ? BRAND : '#fff', color: active ? '#fff' : '#374151', textAlign: 'center', transition: 'all 0.1s' }}>
                      {d}
                    </button>
                  );
                })}
              </div>
            )}

            {/* Fortnightly (15 Days) Recurrence */}
            {frequency === 'Fortnightly' && (
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <div style={{ display: 'inline-flex', background: '#e5e7eb', padding: 2, borderRadius: 6, gap: 2, flexShrink: 0 }}>
                  {[{ id: 'date_wise', label: 'Date' }, { id: 'day_wise', label: 'Day' }].map(m => (
                    <button key={m.id} type="button" onClick={() => {
                      setScheduleMode(m.id);
                      if (m.id === 'date_wise') {
                        setDueDate(fortnightDate1 || getTodayStr());
                      } else {
                        const nd = nextDateForWeekday(dayWiseDay || 'Monday');
                        if (nd) setDueDate(nd);
                      }
                    }}
                      style={{
                        padding: '3px 10px', borderRadius: 5, fontSize: 11, fontWeight: 600,
                        cursor: 'pointer', border: 'none', fontFamily: FONT,
                        background: scheduleMode === m.id ? '#fff' : 'transparent',
                        color: scheduleMode === m.id ? BRAND : '#6b7280',
                        transition: 'all 0.12s'
                      }}>
                      {m.label}
                    </button>
                  ))}
                </div>

                {scheduleMode === 'date_wise' ? (
                  <div style={{ display: 'flex', gap: 6, flex: 1 }}>
                    <input
                      type="date"
                      value={fortnightDate1}
                      min={getTodayStr()}
                      onChange={e => {
                        const val = e.target.value;
                        setFortnightDate1(val);
                        setFortnightDate2(addDaysToStr(val, 15));
                        setDueDate(val);
                        setIsRevised(false);
                      }}
                      title="1st Assignment Date"
                      style={{ flex: 1, height: 40, padding: '0 8px', borderRadius: 7, border: '1px solid #d1d5db', fontSize: 11.5, fontFamily: FONT, outline: 'none', cursor: 'pointer', background: '#fff', color: '#0f172a', fontWeight: 600, boxSizing: 'border-box' }}
                    />
                    <input
                      type="date"
                      value={fortnightDate2}
                      min={fortnightDate1 || getTodayStr()}
                      onChange={e => setFortnightDate2(e.target.value)}
                      title="2nd Assignment Date (Re-assign)"
                      style={{ flex: 1, height: 40, padding: '0 8px', borderRadius: 7, border: '1px solid #d1d5db', fontSize: 11.5, fontFamily: FONT, outline: 'none', cursor: 'pointer', background: '#fff', color: '#0f172a', fontWeight: 600, boxSizing: 'border-box' }}
                    />
                  </div>
                ) : (
                  <div style={{ display: 'flex', gap: 3, flex: 1 }}>
                    {['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map((d, i) => {
                      const full = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'][i];
                      const active = dayWiseDay === full;
                      return (
                        <button key={full} type="button" onClick={() => { setDayWiseDay(full); setRunDay(full); }}
                          style={{ flex: 1, height: 40, padding: 0, borderRadius: 5, fontSize: 10, fontWeight: active ? 700 : 500, cursor: 'pointer', fontFamily: FONT, border: active ? `2px solid ${BRAND}` : '1px solid #d1d5db', background: active ? BRAND : '#fff', color: active ? '#fff' : '#374151', textAlign: 'center' }}>
                          {d}
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>
            )}

            {/* Other Recurring: Monthly, Quarterly, Half-Yearly, Yearly */}
            {frequency && frequency !== 'One-Time' && frequency !== 'Daily' && frequency !== 'Weekly' && frequency !== 'Fortnightly' && (
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                <div style={{ display: 'inline-flex', background: '#e5e7eb', padding: 2, borderRadius: 6, gap: 2, flexShrink: 0 }}>
                  {[{ id: 'date_wise', label: 'Date' }, { id: 'day_wise', label: 'Day' }].map(m => (
                    <button key={m.id} type="button" onClick={() => {
                      setScheduleMode(m.id);
                      if (m.id === 'date_wise') {
                        setDueDate(dateWiseDate || getTodayStr());
                      } else {
                        const nd = getDateForNthWeekday(dayWiseWeek || '1st', dayWiseDay || 'Monday');
                        if (nd) setDueDate(nd);
                      }
                    }}
                      style={{
                        padding: '3px 10px', borderRadius: 5, fontSize: 11, fontWeight: 600,
                        cursor: 'pointer', border: 'none', fontFamily: FONT,
                        background: scheduleMode === m.id ? '#fff' : 'transparent',
                        color: scheduleMode === m.id ? BRAND : '#6b7280',
                        transition: 'all 0.12s'
                      }}>
                      {m.label}
                    </button>
                  ))}
                </div>

                {scheduleMode === 'date_wise' ? (
                  <input
                    type="date"
                    value={dateWiseDate}
                    min={getTodayStr()}
                    onChange={e => { setDateWiseDate(e.target.value); setDueDate(e.target.value); }}
                    style={{ flex: 1, height: 40, padding: '0 10px', borderRadius: 7, border: '1px solid #d1d5db', fontSize: 12, fontFamily: FONT, outline: 'none', cursor: 'pointer', background: '#fff', color: '#0f172a', fontWeight: 600, boxSizing: 'border-box' }}
                  />
                ) : (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 5, flex: 1, minWidth: 260 }}>
                    {/* Week selection: 1st, 2nd, 3rd, 4th, Last */}
                    <div style={{ display: 'flex', alignItems: 'center', gap: 3 }}>
                      <span style={{ fontSize: 9.5, fontWeight: 700, color: '#64748b', textTransform: 'uppercase', minWidth: 32 }}>Week:</span>
                      {['1st', '2nd', '3rd', '4th', 'Last'].map((wk) => {
                        const active = (dayWiseWeek || '1st').toLowerCase() === wk.toLowerCase();
                        return (
                          <button
                            key={wk}
                            type="button"
                            onClick={() => {
                              setDayWiseWeek(wk);
                              const nd = getDateForNthWeekday(wk, dayWiseDay || 'Monday');
                              if (nd) setDueDate(nd);
                            }}
                            style={{
                              flex: 1,
                              height: 24,
                              borderRadius: 4,
                              fontSize: 10,
                              fontWeight: active ? 700 : 600,
                              cursor: 'pointer',
                              fontFamily: FONT,
                              border: active ? `2px solid ${BRAND}` : '1px solid #d1d5db',
                              background: active ? BRAND : '#fff',
                              color: active ? '#fff' : '#475569',
                              transition: 'all 0.12s',
                              textAlign: 'center',
                              padding: 0
                            }}
                          >
                            {wk}
                          </button>
                        );
                      })}
                    </div>

                    {/* Day selection: Mon - Sun */}
                    <div style={{ display: 'flex', alignItems: 'center', gap: 3 }}>
                      <span style={{ fontSize: 9.5, fontWeight: 700, color: '#64748b', textTransform: 'uppercase', minWidth: 32 }}>Day:</span>
                      {['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map((d, i) => {
                        const full = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'][i];
                        const active = dayWiseDay === full;
                        return (
                          <button
                            key={full}
                            type="button"
                            onClick={() => {
                              setDayWiseDay(full);
                              setRunDay(full);
                              const nd = getDateForNthWeekday(dayWiseWeek || '1st', full);
                              if (nd) setDueDate(nd);
                            }}
                            style={{
                              flex: 1,
                              height: 26,
                              padding: 0,
                              borderRadius: 4,
                              fontSize: 9.5,
                              fontWeight: active ? 700 : 500,
                              cursor: 'pointer',
                              fontFamily: FONT,
                              border: active ? `2px solid ${BRAND}` : '1px solid #d1d5db',
                              background: active ? BRAND : '#fff',
                              color: active ? '#fff' : '#374151',
                              textAlign: 'center'
                            }}
                          >
                            {d}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* Placeholder when no frequency or One-Time */}
            {(!frequency || frequency === 'One-Time') && (
              <div style={{
                height: 40, display: 'flex', alignItems: 'center',
                background: '#f9fafb', border: '1px dashed #d1d5db', borderRadius: 8, padding: '0 12px', boxSizing: 'border-box'
              }}>
                <span style={{ fontSize: 11.5, color: '#9ca3af', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                  {frequency === 'One-Time'
                    ? 'One-time execution on selected due date & time'
                    : 'Select frequency on left to configure schedule'}
                </span>
              </div>
            )}
          </div>

          {/* ─ ROW 3 LEFT: Due Date & Time ─ */}
          <div>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 6 }}>
              <label style={{ fontSize: 12, fontWeight: 700, color: '#374151', display: 'flex', alignItems: 'center', gap: 5 }}>
                <Calendar size={13} color={BRAND} />
                {showCalendarPicker ? 'Due Date & Time' : 'Execution Time & Schedule'} <span style={{ color: '#ef4444' }}>*</span>
              </label>
              {dueDate && (
                <span style={{
                  fontSize: 10, fontWeight: 700, padding: '1px 8px', borderRadius: 12,
                  background: dateval.isValid ? '#dcfce7' : '#fef9c3',
                  color: dateval.isValid ? '#15803d' : '#854d0e',
                  border: dateval.isValid ? '1px solid #86efac' : '1px solid #fde047'
                }}>
                  {dateval.isValid ? 'Working Day' : dateval.isHoliday ? 'Holiday' : 'Weekly Off'}
                </span>
              )}
            </div>

            <div 
              className="create-task-datetime-row"
              style={{ display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap' }}
            >
              {showCalendarPicker ? (
                /* Date input for Daily, One-Time and unselected */
                <input
                  id="task-due-date-input"
                  type="date"
                  value={dueDate}
                  min={getTodayStr()}
                  onChange={e => { setDueDate(e.target.value); setIsRevised(false); if (e.target.value) setErrors(p => ({ ...p, dueDate: undefined })); }}
                  style={{
                    flex: '1 1 160px', minWidth: 130, height: 42, padding: '0 12px', fontSize: 13, fontFamily: FONT,
                    borderRadius: 8, border: `1px solid ${errors.dueDate ? '#ef4444' : '#d1d5db'}`,
                    background: errors.dueDate ? '#fff1f2' : '#fff', outline: 'none', cursor: 'pointer',
                    color: '#0f172a', fontWeight: 600, boxSizing: 'border-box'
                  }}
                  onFocus={onFocus} onBlur={onBlur}
                />
              ) : (
                /* Informative schedule display badge for Weekly, Fortnightly & other recurring */
                <div style={{
                  flex: '1 1 160px', minWidth: 130, height: 42, padding: '0 12px', background: '#fff', border: `1px solid ${errors.dueDate ? '#ef4444' : '#d1d5db'}`,
                  borderRadius: 8, display: 'flex', alignItems: 'center', gap: 6, boxSizing: 'border-box', overflow: 'hidden'
                }}>
                  <CalendarDays size={14} color={BRAND} style={{ flexShrink: 0 }} />
                  <div style={{ fontSize: 12, color: '#374151', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                    {frequency === 'Weekly' ? (
                      <>Every <strong style={{ color: BRAND }}>{dayWiseDay}</strong> · Next: <strong style={{ color: '#0f172a' }}>{dueDate}</strong></>
                    ) : frequency === 'Fortnightly' && scheduleMode === 'date_wise' ? (
                      <>15-Day: <strong style={{ color: BRAND }}>{fortnightDate1}</strong> &amp; <strong style={{ color: BRAND }}>{fortnightDate2}</strong></>
                    ) : frequency === 'Fortnightly' && scheduleMode === 'day_wise' ? (
                      <>15-Day: <strong style={{ color: BRAND }}>{dayWiseWeek} ({dayWiseDay})</strong></>
                    ) : (
                      <>Next Run: <strong style={{ color: BRAND }}>{dueDate}</strong></>
                    )}
                  </div>
                </div>
              )}

              {/* Time Picker */}
              <div 
                className="create-task-time-picker"
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  height: 42,
                  border: '1px solid #d1d5db',
                  borderRadius: 8,
                  overflow: 'hidden',
                  background: '#fff',
                  flexShrink: 0,
                  boxSizing: 'border-box'
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: 4, paddingLeft: 10 }}>
                  <Clock size={13} color="#6b7280" style={{ flexShrink: 0, marginRight: 2 }} />
                  <select
                    value={timeHour}
                    onChange={e => setTimeHour(e.target.value)}
                    aria-label="Hour"
                    style={{
                      padding: '0 2px',
                      fontSize: 13,
                      fontWeight: 700,
                      border: 'none',
                      outline: 'none',
                      background: 'transparent',
                      color: '#0f172a',
                      cursor: 'pointer',
                      height: '100%',
                      fontFamily: FONT,
                      minWidth: 32,
                      textAlign: 'center',
                      appearance: 'none'
                    }}
                  >
                    {['01', '02', '03', '04', '05', '06', '07', '08', '09', '10', '11', '12'].map(h => {
                      const disabled = isHourDisabled(h);
                      return <option key={h} value={h} disabled={disabled} style={{ color: disabled ? '#9ca3af' : '#0f172a' }}>{h}</option>;
                    })}
                  </select>
                  <span style={{ fontSize: 13, fontWeight: 800, color: '#9ca3af', userSelect: 'none' }}>:</span>
                  <select
                    value={timeMin}
                    onChange={e => setTimeMin(e.target.value)}
                    aria-label="Minute"
                    style={{
                      padding: '0 2px',
                      fontSize: 13,
                      fontWeight: 700,
                      border: 'none',
                      outline: 'none',
                      background: 'transparent',
                      color: '#0f172a',
                      cursor: 'pointer',
                      height: '100%',
                      fontFamily: FONT,
                      minWidth: 32,
                      textAlign: 'center',
                      appearance: 'none'
                    }}
                  >
                    {['00', '05', '10', '15', '20', '25', '30', '35', '40', '45', '50', '55', '59'].map(m => {
                      const disabled = isMinDisabled(m);
                      return <option key={m} value={m} disabled={disabled} style={{ color: disabled ? '#9ca3af' : '#0f172a' }}>{m}</option>;
                    })}
                  </select>
                </div>

                <div style={{ display: 'flex', height: '100%', borderLeft: '1px solid #e5e7eb', background: '#f8fafc', padding: '3px 4px', gap: 3, alignItems: 'center' }}>
                  {['AM', 'PM'].map(p => {
                    const isChosen = timeAmPm === p;
                    const isPassed = isToday && p === 'AM' && curHour >= 12;
                    return (
                      <button
                        key={p}
                        type="button"
                        disabled={isPassed}
                        onClick={() => { if (!isPassed) setTimeAmPm(p); }}
                        style={{
                          padding: '0 10px',
                          height: '100%',
                          minHeight: 28,
                          fontSize: 11,
                          fontWeight: 800,
                          border: 'none',
                          borderRadius: 6,
                          cursor: isPassed ? 'not-allowed' : 'pointer',
                          fontFamily: FONT,
                          background: isChosen ? BRAND : 'transparent',
                          color: isChosen ? '#fff' : (isPassed ? '#d1d5db' : '#64748b'),
                          boxShadow: isChosen ? '0 1px 3px rgba(46, 111, 160, 0.25)' : 'none',
                          opacity: isPassed ? 0.45 : 1,
                          transition: 'all 0.12s ease'
                        }}
                      >
                        {p}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>

            {errors.dueDate && (
              <div style={{ marginTop: 4, fontSize: 11, color: '#ef4444', display: 'flex', alignItems: 'center', gap: 4 }}>
                <AlertCircle size={11} /> {errors.dueDate}
              </div>
            )}
            <div style={{ marginTop: 4, fontSize: 10.5, color: '#6b7280', display: 'flex', alignItems: 'center', gap: 4 }}>
              <Clock size={10} color={BRAND} />
              Deadline: <strong style={{ color: '#111827' }}>{dueTimeDisplay}</strong>
            </div>

            {/* Holiday Warning */}
            {!dateval.isValid && dueDate && (
              <div style={{ marginTop: 6, padding: '6px 9px', borderRadius: 6, background: '#fefce8', border: '1px solid #fde047', display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 6 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 5 }}>
                  <AlertTriangle size={12} color="#ca8a04" />
                  <span style={{ fontSize: 10.5, color: '#713f12', fontWeight: 600 }}>
                    {dateval.reason || 'Falls on holiday or weekly off.'}
                  </span>
                </div>
                {nextWD && (
                  <button type="button" onClick={() => { setDueDate(nextWD); setIsRevised(true); }}
                    style={{ padding: '3px 7px', borderRadius: 4, fontSize: 10.5, fontWeight: 700, background: '#ca8a04', color: '#fff', border: 'none', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 3, fontFamily: FONT, flexShrink: 0 }}>
                    <RotateCw size={9} /> Shift to {nextWD}
                  </button>
                )}
              </div>
            )}
          </div>

          {/* ─ ROW 3 RIGHT: Assigned Employee ─ */}
          <div>
            <label htmlFor="task-assignee-select" style={{ display: 'block', fontSize: 12, fontWeight: 700, color: '#374151', marginBottom: 6 }}>
              Assigned Employee <span style={{ color: '#ef4444' }}>*</span>
            </label>
            <CustomSelect
              id="task-assignee-select"
              value={doerId}
              onChange={(val) => {
                setDoerId(val);
                if (val) setErrors(p => ({ ...p, doerId: undefined }));
              }}
              placeholder="-- Select Assigned Employee --"
              options={assignableUsers.map(u => ({
                value: u.id || u._id,
                label: u.name,
                subLabel: getUserRoleAndDesignation(u)
              }))}
              error={errors.doerId}
            />
            {errors.doerId && (
              <div style={{ marginTop: 4, fontSize: 11, color: '#ef4444', display: 'flex', alignItems: 'center', gap: 4 }}>
                <AlertCircle size={11} /> {errors.doerId}
              </div>
            )}
          </div>

          {/* ─ ROW 4 LEFT: Priority Level (Optional) ─ */}
          <div>
            <label htmlFor="task-priority-select" style={{ display: 'block', fontSize: 12, fontWeight: 700, color: '#374151', marginBottom: 6 }}>
              Priority Level <span style={{ fontSize: 11, fontWeight: 500, color: '#64748b' }}>(Optional)</span>
            </label>
            <CustomSelect
              id="task-priority-select"
              value={priority}
              onChange={(val) => {
                setPriority(val);
                if (val) setErrors(p => ({ ...p, priority: undefined }));
              }}
              placeholder="-- Select Priority Level (Default: Medium) --"
              options={PRIORITIES.map(p => ({
                value: p.id,
                label: p.label,
                dotColor: p.dot
              }))}
              error={errors.priority}
            />
            {errors.priority && (
              <div style={{ marginTop: 4, fontSize: 11, color: '#ef4444', display: 'flex', alignItems: 'center', gap: 4 }}>
                <AlertCircle size={11} /> {errors.priority}
              </div>
            )}
          </div>

          {/* ─ ROW 4 RIGHT: Compulsory Proof Required? ─ */}
          <div id="section-proof-rule">
            <label style={{ display: 'block', fontSize: 12, fontWeight: 700, color: '#374151', marginBottom: 6 }}>
              Compulsory Proof Required? <span style={{ color: '#ef4444' }}>*</span>
            </label>
            <div style={{ display: 'flex', gap: 8 }}>
              {[
                { val: 'compulsory', label: 'Yes' },
                { val: 'optional', label: 'No' },
              ].map(opt => {
                const isSelected = attachmentRule === opt.val;
                return (
                  <button
                    key={opt.val}
                    type="button"
                    onClick={() => { setAttRule(opt.val); setErrors(p => ({ ...p, attachmentRule: undefined })); }}
                    style={{
                      flex: 1,
                      height: 40,
                      borderRadius: 7,
                      cursor: 'pointer',
                      fontFamily: FONT,
                      fontSize: 12.5,
                      fontWeight: isSelected ? 700 : 500,
                      border: isSelected ? `2px solid ${BRAND}` : '1px solid #d1d5db',
                      background: isSelected ? '#eff6ff' : '#fff',
                      color: isSelected ? BRAND : '#374151',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      gap: 7,
                      transition: 'all 0.12s ease',
                      boxShadow: isSelected ? '0 1px 3px rgba(46, 111, 160, 0.15)' : 'none'
                    }}
                  >
                    <div style={{
                      width: 14, height: 14, borderRadius: 3,
                      border: `1.5px solid ${isSelected ? BRAND : '#9ca3af'}`,
                      background: isSelected ? BRAND : '#fff',
                      display: 'flex', alignItems: 'center', justifyContent: 'center',
                      transition: 'all 0.12s ease', flexShrink: 0
                    }}>
                      {isSelected && <Check size={9} color="#fff" strokeWidth={3} />}
                    </div>
                    <span>{opt.label}</span>
                  </button>
                );
              })}
            </div>
            {errors.attachmentRule && (
              <div style={{ marginTop: 4, fontSize: 11, color: '#ef4444', display: 'flex', alignItems: 'center', gap: 4 }}>
                <AlertCircle size={11} /> {errors.attachmentRule}
              </div>
            )}
          </div>
        </div>

        {/* Action Footer */}
        <div 
          className="create-task-footer"
          style={{
            padding: '16px 28px', background: '#f9fafb', borderTop: '1px solid #e5e7eb',
            borderBottomLeftRadius: 13, borderBottomRightRadius: 13,
            display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 14,
            flexWrap: 'wrap'
          }}
        >
          <div style={{ fontSize: 11.5, color: '#6b7280' }}>
            Fields marked with <span style={{ color: '#ef4444', fontWeight: 700 }}>*</span> are required
          </div>
          <div 
            className="create-task-footer-btns"
            style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}
          >
            <button
              type="button"
              onClick={() => navigate(-1)}
              style={{ padding: '9px 22px', borderRadius: 8, fontSize: 13, fontWeight: 500, background: '#fff', border: '1px solid #d1d5db', color: '#4b5563', cursor: 'pointer', fontFamily: FONT, transition: 'all 0.15s ease' }}
              onMouseEnter={e => { e.currentTarget.style.background = '#f3f4f6'; e.currentTarget.style.borderColor = '#9ca3af'; }}
              onMouseLeave={e => { e.currentTarget.style.background = '#fff'; e.currentTarget.style.borderColor = '#d1d5db'; }}
            >
              Cancel
            </button>
            <button
              type="button"
              disabled={submitting}
              onClick={handleSubmit}
              style={{
                padding: '10px 28px', borderRadius: 8, fontSize: 13, fontWeight: 700,
                background: submitting ? '#93c5fd' : BRAND,
                border: 'none', color: '#fff', cursor: submitting ? 'not-allowed' : 'pointer',
                display: 'flex', alignItems: 'center', gap: 8,
                boxShadow: submitting ? 'none' : '0 2px 12px rgba(29,78,216,0.35)',
                fontFamily: FONT, transition: 'all 0.15s ease'
              }}
              onMouseEnter={e => { if (!submitting) e.currentTarget.style.background = BRAND_HOVER; }}
              onMouseLeave={e => { if (!submitting) e.currentTarget.style.background = BRAND; }}
            >
              <CheckCircle2 size={15} />
              {submitting ? (isEditMode ? 'Updating Task...' : 'Creating Task...') : (isEditMode ? 'Update Task' : 'Create & Assign Task')}
            </button>
          </div>
        </div>

      </div>

      {/* Holiday Conflict Modal */}
      {showModal && (
        <div style={{
          position: 'fixed', inset: 0, background: 'rgba(15,23,42,0.6)',
          backdropFilter: 'blur(4px)', display: 'flex', alignItems: 'center', justifyContent: 'center',
          zIndex: 9999, padding: 16
        }}>
          <div style={{
            background: '#fff', borderRadius: 16, width: '100%', maxWidth: 420,
            boxShadow: '0 24px 48px rgba(0,0,0,0.22)', border: '1px solid #fed7aa', overflow: 'hidden'
          }}>
            <div style={{ padding: '18px 22px 14px', borderBottom: '1px solid #fef3c7' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                <div style={{ width: 38, height: 38, borderRadius: 10, background: '#fef3c7', border: '1px solid #fde68a', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                  <AlertTriangle size={18} color="#d97706" />
                </div>
                <div>
                  <h3 style={{ fontSize: 14.5, fontWeight: 800, color: '#0d2137', margin: 0 }}>Non-Working Day Detected</h3>
                  <p style={{ fontSize: 12, color: '#b45309', fontWeight: 600, margin: '3px 0 0' }}>
                    Scheduled date falls on a holiday or weekly off
                  </p>
                </div>
              </div>
            </div>
            <div style={{ padding: '16px 22px' }}>
              <div style={{ background: '#fffbeb', padding: '11px 13px', borderRadius: 8, border: '1px solid #fde68a', marginBottom: 14, fontSize: 12, color: '#92400e', lineHeight: 1.5 }}>
                <strong>Selected date ({dueDate})</strong> falls on {dateval.holiday?.name ? `holiday "${dateval.holiday.name}"` : 'a scheduled weekly off'}.
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                {nextWD && (
                  <button type="button" disabled={submitting} onClick={() => doCreateAndDispatch(nextWD)}
                    style={{ padding: '11px 14px', borderRadius: 8, background: BRAND, border: 'none', color: '#fff', fontSize: 13, fontWeight: 700, cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 7, fontFamily: FONT }}>
                    <RefreshCw size={13} /> Shift to Next Working Day ({nextWD})
                  </button>
                )}
                <button type="button" onClick={() => setShowModal(false)}
                  style={{ padding: '9px', background: 'transparent', border: 'none', color: '#6b7280', fontSize: 12.5, fontWeight: 600, cursor: 'pointer', textAlign: 'center', fontFamily: FONT }}>
                  Choose a Different Date
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

    </div>
  );
};

export default CreateTask;
