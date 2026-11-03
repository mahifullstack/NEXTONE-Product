import React, { useState, useMemo, useEffect } from 'react';
import { 
  PieChart as PieIcon, 
  Table2, 
  Search, 
  Filter, 
  Edit3, 
  ChevronLeft, 
  ChevronRight, 
  X, 
  RotateCw, 
  RotateCcw,
  CheckCircle2, 
  Clock, 
  AlertTriangle,
  TrendingUp,
  User,
  Users,
  Building2,
  GitCompare,
  ArrowDownRight,
  Target,
  Info,
  Calendar,
  Award,
  BarChart3,
  Check,
  AlertCircle
} from 'lucide-react';
import { useTaskContext } from '../../context/TaskContext.jsx';
import { scoreApi, reportApi } from '../../utils/api.js';
import { calculateDoerScore, isTaskCompletedDelayed, calculateMinusScore } from '../../utils/score.js';

const BRAND = '#2E6FA0';

export const DoerScoreView = () => {
  const { 
    currentUser, 
    tasks = [], 
    users = [], 
    departments = [], 
    designations = [], 
    fetchRolesData, 
    refreshData 
  } = useTaskContext();

  // Navigation & View Mode: 'department' (Dept Scorecard), 'table' (Doers), 'chart' (Pie/Donut)
  const [viewMode, setViewMode] = useState('department'); 
  
  // Filter States
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedDepartment, setSelectedDepartment] = useState('all');
  const [selectedRoleFilter, setSelectedRoleFilter] = useState('all'); // 'all' | 'managers' | 'executives'
  const [fromDate, setFromDate] = useState('');
  const [toDate, setToDate] = useState('');
  const [datePreset, setDatePreset] = useState('all'); // 'all' | 'today' | 'this_month' | 'last_month' | 'custom'
  const [showOnlyRevised, setShowOnlyRevised] = useState(false);

  // Department Comparison States
  const [compareDeptA, setCompareDeptA] = useState('');
  const [compareDeptB, setCompareDeptB] = useState('');

  // Drawer & Interaction States
  const [selectedDoerId, setSelectedDoerId] = useState(null);
  const [isDrawerOpen, setIsDrawerOpen] = useState(true);
  const [isRecalculating, setIsRecalculating] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [liveScores, setLiveScores] = useState({});
  const [liveDeptScores, setLiveDeptScores] = useState([]);
  const [windowWidth, setWindowWidth] = useState(typeof window !== 'undefined' ? window.innerWidth : 1200);

  // Responsive window resize listener
  useEffect(() => {
    const handleResize = () => setWindowWidth(window.innerWidth);
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  const isSmallScreen = windowWidth <= 992;
  const isPhone = windowWidth <= 640;

  // Role detection
  const role = currentUser?.role || currentUser?.backendRole || 'user';
  const isAdmin = role === 'admin' || role === 'super_admin' || currentUser?.backendRole === 'admin' || currentUser?.backendRole === 'super_admin';
  const isManager = (role === 'manager' || role === 'sales_manager') && !isAdmin;
  const isExec = !isAdmin && !isManager;
  const currentId = currentUser?.id || currentUser?._id;

  // Fetch backend scores, roles and performance reports with smooth circular loader
  useEffect(() => {
    let isMounted = true;
    const fetchBackendScores = async () => {
      setIsLoading(true);
      const start = Date.now();
      try {
        // Trigger live department/roles fetch and company-wide department scores
        const [scoreRes, perfRes, deptScoreRes] = await Promise.allSettled([
          scoreApi.getAllScores(),
          reportApi.getUserPerformance(),
          scoreApi.getDepartmentScores({ fromDate, toDate }),
          fetchRolesData ? fetchRolesData() : Promise.resolve(),
          refreshData ? refreshData() : Promise.resolve()
        ]);

        if (!isMounted) return;

        const map = {};

        if (scoreRes.status === 'fulfilled' && scoreRes.value?.success && scoreRes.value?.data) {
          scoreRes.value.data.forEach(item => {
            const uid = item.user?._id || item.user?.id || item.user;
            if (uid) map[uid] = item;
          });
        }

        if (deptScoreRes.status === 'fulfilled' && deptScoreRes.value?.success && Array.isArray(deptScoreRes.value?.data)) {
          setLiveDeptScores(deptScoreRes.value.data);
        }

        if (perfRes.status === 'fulfilled' && perfRes.value?.success && Array.isArray(perfRes.value?.data)) {
          perfRes.value.data.forEach(item => {
            const uid = item._id || item.id || item.userId?._id || item.userId || item.user;
            if (uid) {
              map[uid] = {
                ...map[uid],
                ...item,
                totalAssigned: item.totalAssigned ?? item.assigned ?? 0,
                totalDone: item.totalDone ?? item.completed ?? 0,
                doneOnTime: item.onTime ?? item.doneOnTime ?? 0,
                doneDelayed: item.delayed ?? item.doneDelayed ?? 0,
                pending: item.pending ?? 0
              };
            }
          });
        }

        setLiveScores(map);
      } catch (err) {
        console.warn('Backend scores fetch:', err.message);
      } finally {
        const elapsed = Date.now() - start;
        const remaining = Math.max(0, 500 - elapsed);
        setTimeout(() => {
          if (isMounted) setIsLoading(false);
        }, remaining);
      }
    };
    fetchBackendScores();

    return () => {
      isMounted = false;
    };
  }, [tasks, fromDate, toDate]);

  // Handle Date Range Presets
  const handleDatePresetChange = (preset) => {
    setDatePreset(preset);
    const now = new Date();
    if (preset === 'all') {
      setFromDate('');
      setToDate('');
    } else if (preset === 'today') {
      const todayStr = now.toISOString().slice(0, 10);
      setFromDate(todayStr);
      setToDate(todayStr);
    } else if (preset === 'this_month') {
      const firstDay = new Date(now.getFullYear(), now.getMonth(), 1).toISOString().slice(0, 10);
      const lastDay = new Date(now.getFullYear(), now.getMonth() + 1, 0).toISOString().slice(0, 10);
      setFromDate(firstDay);
      setToDate(lastDay);
    } else if (preset === 'last_month') {
      const firstDay = new Date(now.getFullYear(), now.getMonth() - 1, 1).toISOString().slice(0, 10);
      const lastDay = new Date(now.getFullYear(), now.getMonth(), 0).toISOString().slice(0, 10);
      setFromDate(firstDay);
      setToDate(lastDay);
    }
  };

  // Reset all filters
  const handleResetFilters = () => {
    setSearchQuery('');
    setSelectedDepartment('all');
    setSelectedRoleFilter('all');
    setFromDate('');
    setToDate('');
    setDatePreset('all');
    setShowOnlyRevised(false);
  };

  const isFilterActive = searchQuery || selectedDepartment !== 'all' || selectedRoleFilter !== 'all' || fromDate || toDate || showOnlyRevised;

  // Filter Tasks by Date Range (From Date to To Date)
  const filteredTasksByDate = useMemo(() => {
    if (!fromDate && !toDate) return tasks;
    return tasks.filter(t => {
      const dateStr = t.dueDate || t.createdAt || t.date || '';
      if (!dateStr) return true;
      const d = new Date(dateStr);
      if (isNaN(d.getTime())) return true;
      const dayIso = d.toISOString().slice(0, 10);
      if (fromDate && dayIso < fromDate) return false;
      if (toDate && dayIso > toDate) return false;
      return true;
    });
  }, [tasks, fromDate, toDate]);

  /**
   * Available Departments:
   * 1. Official Live Backend Departments from Task Settings (departments)
   * 2. Any departments dynamically present on users or tasks
   */
  const availableDepartments = useMemo(() => {
    const deptSet = new Set();

    // 1. Live Official Departments for this company
    if (departments && Array.isArray(departments) && departments.length > 0) {
      departments.forEach(dept => {
        const name = (dept.departmentName || dept.name || '').trim();
        if (name) deptSet.add(name);
      });
      return Array.from(deptSet).sort();
    }

    // 2. Fallback to users/tasks only if company has no official departments defined
    const allUsers = Array.isArray(users) ? users : [];
    allUsers.forEach(u => {
      let dName = (u.department?.departmentName || u.department?.name || u.department || '').trim();
      if (dName && !/^[0-9a-fA-F]{24}$/.test(dName)) {
        deptSet.add(dName);
      }
    });

    tasks.forEach(t => {
      const tDept = (t.department || '').trim();
      if (tDept) deptSet.add(tDept);
    });

    return Array.from(deptSet).sort();
  }, [departments, users, tasks]);

  // Default comparison departments
  useEffect(() => {
    if (availableDepartments.length > 0) {
      if (!compareDeptA) setCompareDeptA(availableDepartments[0]);
      if (!compareDeptB) setCompareDeptB(availableDepartments[1] || availableDepartments[0]);
    }
  }, [availableDepartments, compareDeptA, compareDeptB]);

  /**
   * Build Dynamic Doer List with Exact Minus Scoring Formula:
   * 1. On-time completed = 100% (1.0 weight)
   * 2. Delayed completed = 50% (0.5 weight)
   * 3. Incomplete / Pending / Overdue not done = 0% (0.0 weight)
   * 4. Score (-Deficit) = ((onTime * 1.0 + delayed * 0.5) / totalTask * 100) - 100%
   */
  const doerData = useMemo(() => {
    const allUsers = Array.isArray(users) ? users : [];
    let eligibleUsers = allUsers;

    // Role Scoping: Exec sees self, Manager sees self and allotted subordinates, Admin sees all
    if (isExec) {
      eligibleUsers = allUsers.filter(u => {
        const uid = String(u.id || u._id || '');
        return uid === String(currentId) || (currentUser?.email && u.email?.toLowerCase() === currentUser.email.toLowerCase());
      });
      if (eligibleUsers.length === 0 && currentUser) {
        eligibleUsers = [currentUser];
      }
    } else if (isManager) {
      eligibleUsers = allUsers.filter(u => {
        const uid = String(u.id || u._id || '');
        const isSelf = uid === String(currentId) || (currentUser?.email && u.email?.toLowerCase() === currentUser.email.toLowerCase());
        const repMgrId = String(u.reportingManager?._id || u.reportingManager || '');
        const isSubordinate = repMgrId === String(currentId) ||
          (Array.isArray(currentUser?.subordinates) && currentUser.subordinates.map(String).includes(uid));
        return isSelf || isSubordinate;
      });
      if (eligibleUsers.length === 0 && currentUser) {
        eligibleUsers = [currentUser];
      }
    }

    return eligibleUsers.map((u, idx) => {
      const uid = u.id || u._id || `user-${idx}`;
      const live = liveScores[uid] || {};

      // User tasks filtered by selected Date Range
      const userTasks = filteredTasksByDate.filter(t => {
        const doer = t.doerId || t.assignedTo?._id || t.assignedTo;
        const doerEmail = t.assignedTo?.email?.toLowerCase();
        return doer === uid || (u.email && doerEmail && doerEmail === u.email.toLowerCase());
      });

      // Filter out Cancelled tasks
      const activeTasks = userTasks.filter(t => t.status !== 'Cancelled' && t.status !== 'cancelled');
      const taskAssigned = activeTasks.length;

      // 1. ON-TIME & DELAYED CLASSIFICATION (100% credit for on-time, 50% credit for delayed)
      const completedTasks = activeTasks.filter(t => (t.status || '').toLowerCase() === 'completed');
      const taskDelayed = completedTasks.filter(isTaskCompletedDelayed).length;
      const taskOnTime = completedTasks.length - taskDelayed;
      const taskDone = completedTasks.length;
      const taskPending = Math.max(0, taskAssigned - taskDone);

      // 4. REVISED TASKS: Rescheduled / revised due date
      const taskRevised = activeTasks.filter(t => 
        Boolean(
          t.isRevised || 
          t.revisedDate || 
          t.rescheduledDate || 
          t.rescheduled ||
          (typeof t.revisionCount === 'number' && t.revisionCount > 0) ||
          (Array.isArray(t.revisions) && t.revisions.length > 0) ||
          (Array.isArray(t.revisionHistory) && t.revisionHistory.length > 0) ||
          (t.remarksList && Array.isArray(t.remarksList) && t.remarksList.some(r => {
            const text = typeof r === 'string' ? r : (r?.text || r?.comment || '');
            return text.toLowerCase().includes('revise') || text.toLowerCase().includes('reschedule');
          })) ||
          (typeof t.remarks === 'string' && (t.remarks.toLowerCase().includes('revised') || t.remarks.toLowerCase().includes('rescheduled'))) ||
          (t._raw?.isRevised || t._raw?.revisedDate || (t._raw?.revisionCount && Number(t._raw.revisionCount) > 0))
        )
      ).length;

      // In case no date filter is active and local tasks are 0, fallback to live summary stats
      const hasDateFilter = Boolean(fromDate || toDate);
      const hasLiveStats = !hasDateFilter && taskAssigned === 0 && live && typeof live.totalAssigned === 'number';

      const totalTask = taskAssigned > 0 ? taskAssigned : (hasLiveStats ? live.totalAssigned : 0);
      const totalDone = taskAssigned > 0 ? taskDone : (hasLiveStats ? (live.totalDone ?? (live.doneOnTime || 0) + (live.doneDelayed || 0)) : 0);
      const onTime = taskAssigned > 0 ? taskOnTime : (hasLiveStats ? (live.doneOnTime ?? live.onTime ?? 0) : 0);
      const delayed = taskAssigned > 0 ? taskDelayed : (hasLiveStats ? (live.doneDelayed ?? live.delayed ?? 0) : 0);
      const revised = taskAssigned > 0 ? taskRevised : (hasLiveStats ? (live.revisedTotal ?? live.revisedCount ?? live.revised ?? 0) : taskRevised);
      const pending = taskAssigned > 0 ? taskPending : (hasLiveStats ? (live.pending ?? Math.max(0, totalTask - totalDone)) : 0);

      /**
       * SCORING LOGIC:
       * - On time complete: 100% (1.0 weight)
       * - Delay complete: 50% (0.5 weight)
       * - Incomplete / Pending: 0% (0.0 weight)
       * Formula: ((onTime * 1.0 + delayed * 0.5) / totalTask * 100) - 100%
       * Example: 10 tasks (3 on-time, 3 delayed, 4 pending)
       * Earned = (3 * 1.0) + (3 * 0.5) = 4.5 pts
       * Performance Rate = (4.5 / 10) * 100 = 45%
       * Deficit Score = 45% - 100% = -55%
       */
      const scoreMetrics = calculateDoerScore(totalTask, onTime, delayed);
      const earnedPoints = scoreMetrics.earnedPoints;
      const performanceRate = scoreMetrics.performanceRate;
      const deficitScore = scoreMetrics.deficitScore;
      const scoreString = scoreMetrics.scoreString;
      const performanceString = scoreMetrics.performanceString;

      // Resolve department name from company departments master
      let resolvedDept = '';
      if (u.department && typeof u.department === 'object') {
        resolvedDept = u.department.departmentName || u.department.name || '';
      } else if (u.department) {
        resolvedDept = String(u.department).trim();
      }
      if (/^[0-9a-fA-F]{24}$/.test(resolvedDept) || !resolvedDept) {
        const found = departments.find(d => 
          String(d._id || d.id) === String(u.department?._id || u.department || u.departmentId)
        );
        if (found) {
          resolvedDept = found.departmentName || found.name || resolvedDept;
        } else if (Array.isArray(u.departmentIds) && u.departmentIds.length > 0) {
          for (const did of u.departmentIds) {
            const didStr = String(did?._id || did?.id || did || '');
            const foundDid = departments.find(d => String(d._id || d.id) === didStr);
            if (foundDid) {
              resolvedDept = foundDid.departmentName || foundDid.name;
              break;
            }
          }
        }
      }
      if (!resolvedDept && departments.length > 0) {
        const foundDept = departments.find(d => Array.isArray(d.users) && d.users.some(du => String(du?._id || du) === String(uid)));
        if (foundDept) {
          resolvedDept = foundDept.departmentName || foundDept.name;
        }
      }
      if (!resolvedDept) {
        resolvedDept = 'General';
      }

      // Resolve designation name from designations master if user has an ObjectId
      let resolvedDesig = (typeof u.designation === 'object' ? u.designation?.designationName : u.designation) || u.designationName || u.roleLabel || u.role || 'Staff';
      if (/^[0-9a-fA-F]{24}$/.test(String(resolvedDesig))) {
        const foundDes = designations.find(des => String(des._id || des.id) === String(resolvedDesig));
        if (foundDes) {
          resolvedDesig = foundDes.designationName || foundDes.name || resolvedDesig;
        }
      }

      // Check if user is a manager
      const isUserDeptManager = 
        u.role === 'admin' || 
        u.role === 'manager' || 
        u.backendRole === 'sales_manager' || 
        u.isManager === true || 
        u.department?.toLowerCase() === 'management' ||
        Boolean(u.subordinates && u.subordinates.length > 0);

      return {
        id: uid,
        name: u.name || 'Sales User',
        email: u.email || '',
        department: resolvedDept,
        role: u.role || 'user',
        designation: resolvedDesig,
        isManager: isUserDeptManager,
        totalTask,
        totalDone,
        onTime,
        delayed,
        revised,
        pending,
        earnedPoints,
        performanceRate,
        rawCompletion: totalTask > 0 ? (totalDone / totalTask) * 100 : 0,
        score: deficitScore,
        scoreString: deficitScore === 0 ? '0.00%' : `${deficitScore.toFixed(2)}%`,
        performanceString: `${performanceRate.toFixed(1)}%`,
        tasksList: activeTasks
      };
    });
  }, [users, filteredTasksByDate, liveScores, isExec, isManager, currentId, currentUser, fromDate, toDate, departments, designations]);

  // Apply Top Filters (Search, Department, Role/Manager)
  const filteredDoers = useMemo(() => {
    return doerData.filter(d => {
      // 1. Search filter
      const matchesSearch = !searchQuery ||
        d.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        d.email.toLowerCase().includes(searchQuery.toLowerCase()) ||
        (d.department && d.department.toLowerCase().includes(searchQuery.toLowerCase()));

      if (!matchesSearch) return false;

      // 2. Department filter
      if (selectedDepartment !== 'all') {
        if (d.department !== selectedDepartment) return false;
      }

      // 3. Role / Manager filter
      if (selectedRoleFilter === 'managers') {
        if (!d.isManager) return false;
      } else if (selectedRoleFilter === 'executives') {
        if (d.isManager) return false;
      }

      // 4. Revised tasks filter
      if (showOnlyRevised && (!d.revised || d.revised <= 0)) {
        return false;
      }

      return true;
    });
  }, [doerData, searchQuery, selectedDepartment, selectedRoleFilter, showOnlyRevised]);

  // Selected doer for Drawer
  const selectedDoer = useMemo(() => {
    return filteredDoers.find(d => d.id === selectedDoerId) || filteredDoers[0] || doerData[0];
  }, [filteredDoers, selectedDoerId, doerData]);

  // Set default selected user
  useEffect(() => {
    if (!selectedDoerId && filteredDoers.length > 0) {
      setSelectedDoerId(filteredDoers[0].id);
    }
  }, [filteredDoers, selectedDoerId]);

  /**
   * Aggregate Totals across filtered doers
   */
  const aggregateTotals = useMemo(() => {
    const agg = filteredDoers.reduce(
      (acc, curr) => ({
        totalAssigned: acc.totalAssigned + curr.totalTask,
        totalDone: acc.totalDone + curr.totalDone,
        onTime: acc.onTime + curr.onTime,
        delayed: acc.delayed + curr.delayed,
        pending: acc.pending + curr.pending,
        earnedPoints: acc.earnedPoints + curr.earnedPoints
      }),
      { totalAssigned: 0, totalDone: 0, onTime: 0, delayed: 0, pending: 0, earnedPoints: 0 }
    );
    const avgPerformance = agg.totalAssigned > 0 ? (agg.earnedPoints / agg.totalAssigned) * 100 : 100;
    const avgDeficit = agg.totalAssigned > 0 ? Math.min(0, avgPerformance - 100) : 0;
    return { ...agg, avgPerformance, avgDeficit };
  }, [filteredDoers]);

  /**
   * Department-Wise Aggregated Scorecard
   * Fully synchronized with Task Settings (departments master from live backend)
   */
  const departmentData = useMemo(() => {
    const deptMap = {};

    // 1. Initialize ALL official company departments from Task Settings / Context
    const hasOfficialDepts = departments && Array.isArray(departments) && departments.length > 0;

    if (hasOfficialDepts) {
      departments.forEach(dept => {
        const deptName = (dept.departmentName || dept.name || '').trim();
        if (!deptName) return;

        deptMap[deptName] = {
          id: dept._id || dept.id,
          name: deptName,
          code: dept.departmentCode || '',
          members: [],
          totalTask: 0,
          totalDone: 0,
          onTime: 0,
          delayed: 0,
          revised: 0,
          pending: 0,
          earnedPoints: 0,
          memberCount: dept.userCount || 0
        };
      });
    }

    // Helper to find matching department key in deptMap
    const getDeptKey = (val) => {
      if (!val) return null;
      if (typeof val === 'object') {
        const fromObj = (val.departmentName || val.name || '').trim();
        if (fromObj) {
          const m = Object.keys(deptMap).find(k => k.trim().toLowerCase() === fromObj.toLowerCase());
          if (m) return m;
        }
        const objId = String(val._id || val.id || '');
        if (objId) {
          const idMatch = Object.keys(deptMap).find(k => String(deptMap[k].id) === objId);
          if (idMatch) return idMatch;
        }
      }
      const strVal = String(val).trim();
      const idMatch = Object.keys(deptMap).find(k => String(deptMap[k].id) === strVal);
      if (idMatch) return idMatch;

      const clean = strVal.toLowerCase();
      const nameMatch = Object.keys(deptMap).find(k => k.trim().toLowerCase() === clean);
      if (nameMatch) return nameMatch;

      // If official departments are loaded, strictly do not create new ad-hoc departments
      return hasOfficialDepts ? null : strVal;
    };

    // Build user department lookup from ALL company users
    const allUsers = Array.isArray(users) ? users : [];
    const userDeptMap = {};

    allUsers.forEach(u => {
      const uid = String(u.id || u._id || '');
      let deptKey = getDeptKey(u.department);

      // Check departmentIds array
      if (!deptKey && Array.isArray(u.departmentIds) && u.departmentIds.length > 0) {
        for (const did of u.departmentIds) {
          deptKey = getDeptKey(did);
          if (deptKey) break;
        }
      }

      // Check if user is listed in department's users list
      if (!deptKey && hasOfficialDepts) {
        const foundDept = departments.find(d =>
          Array.isArray(d.users) && d.users.some(du => String(du?._id || du?.id || du) === uid)
        );
        if (foundDept) {
          deptKey = (foundDept.departmentName || foundDept.name || '').trim();
        }
      }

      if (deptKey) {
        if (uid) userDeptMap[uid] = deptKey;
        if (u.email) userDeptMap[u.email.toLowerCase()] = deptKey;

        if (!deptMap[deptKey]) {
          if (hasOfficialDepts) return;
          deptMap[deptKey] = {
            name: deptKey,
            members: [],
            totalTask: 0,
            totalDone: 0,
            onTime: 0,
            delayed: 0,
            revised: 0,
            pending: 0,
            earnedPoints: 0,
            memberCount: 0
          };
        }

        deptMap[deptKey].members.push({
          id: uid,
          name: u.name || 'User',
          email: u.email || '',
          department: deptKey,
          role: u.role || 'user'
        });
        deptMap[deptKey].memberCount = deptMap[deptKey].members.length;
      }
    });

    // Aggregate tasks company-wide from filteredTasksByDate across company departments
    if (filteredTasksByDate && filteredTasksByDate.length > 0) {
      filteredTasksByDate.forEach(t => {
        if (t.status === 'Cancelled' || t.status === 'cancelled') return;

        let deptName = (t.department || '').trim();
        const doerId = String(t.doerId || t.assignedTo?._id || t.assignedTo || '');
        const doerEmail = t.assignedTo?.email?.toLowerCase();

        let targetKey = getDeptKey(deptName);
        if (!targetKey && doerId && userDeptMap[doerId]) {
          targetKey = userDeptMap[doerId];
        } else if (!targetKey && doerEmail && userDeptMap[doerEmail]) {
          targetKey = userDeptMap[doerEmail];
        }

        if (!targetKey) return; // Skip tasks not belonging to company departments

        if (!deptMap[targetKey]) {
          if (hasOfficialDepts) return;
          deptMap[targetKey] = {
            name: targetKey,
            members: [],
            totalTask: 0,
            totalDone: 0,
            onTime: 0,
            delayed: 0,
            revised: 0,
            pending: 0,
            earnedPoints: 0,
            memberCount: 0
          };
        }

        const dObj = deptMap[targetKey];
        dObj.totalTask += 1;

        const isCompleted = (t.status || '').toLowerCase() === 'completed';
        if (isCompleted) {
          dObj.totalDone += 1;
          const isDelayed = isTaskCompletedDelayed(t);
          if (isDelayed) {
            dObj.delayed += 1;
            dObj.earnedPoints += 0.5;
          } else {
            dObj.onTime += 1;
            dObj.earnedPoints += 1.0;
          }
        } else {
          dObj.pending += 1;
        }

        const isRevised = Boolean(
          t.isRevised || 
          t.revisedDate || 
          t.rescheduledDate || 
          t.rescheduled ||
          (typeof t.revisionCount === 'number' && t.revisionCount > 0) ||
          (Array.isArray(t.revisions) && t.revisions.length > 0) ||
          (Array.isArray(t.revisionHistory) && t.revisionHistory.length > 0) ||
          (t.remarksList && Array.isArray(t.remarksList) && t.remarksList.some(r => {
            const text = typeof r === 'string' ? r : (r?.text || r?.comment || '');
            return text.toLowerCase().includes('revise') || text.toLowerCase().includes('reschedule');
          })) ||
          (typeof t.remarks === 'string' && (t.remarks.toLowerCase().includes('revised') || t.remarks.toLowerCase().includes('rescheduled'))) ||
          (t._raw?.isRevised || t._raw?.revisedDate || (t._raw?.revisionCount && Number(t._raw.revisionCount) > 0))
        );
        if (isRevised) {
          dObj.revised += 1;
        }
      });
    }

    // Merge liveDeptScores from backend strictly for company departments
    if (liveDeptScores && Array.isArray(liveDeptScores) && liveDeptScores.length > 0) {
      liveDeptScores.forEach(live => {
        const liveName = (live.name || '').trim();
        if (!liveName) return;
        const targetKey = getDeptKey(liveName);
        if (!targetKey || !deptMap[targetKey]) return;

        if (deptMap[targetKey].totalTask === 0 && live.totalTask > 0) {
          deptMap[targetKey].totalTask = live.totalTask;
          deptMap[targetKey].totalDone = live.totalDone;
          deptMap[targetKey].onTime = live.onTime;
          deptMap[targetKey].delayed = live.delayed;
          deptMap[targetKey].revised = live.revised;
          deptMap[targetKey].pending = live.pending;
          deptMap[targetKey].earnedPoints = live.earnedPoints;
          if (live.memberCount && !deptMap[targetKey].memberCount) {
            deptMap[targetKey].memberCount = live.memberCount;
          }
        }
      });
    }

    return Object.values(deptMap)
      .map(dept => {
        const performanceRate = dept.totalTask > 0 ? (dept.earnedPoints / dept.totalTask) * 100 : 100;
        const deficitScore = dept.totalTask > 0 ? Math.min(0, performanceRate - 100) : 0;
        const onTimeRate = dept.totalDone > 0 ? (dept.onTime / dept.totalDone) * 100 : (dept.totalTask === 0 ? 100 : 0);
        const delayedRate = dept.totalDone > 0 ? (dept.delayed / dept.totalDone) * 100 : 0;

        return {
          ...dept,
          performanceRate,
          score: deficitScore,
          scoreString: deficitScore === 0 ? '0.00%' : `${deficitScore.toFixed(2)}%`,
          performanceString: `${performanceRate.toFixed(1)}%`,
          onTimeRate,
          delayedRate,
          revised: dept.revised || 0,
          memberCount: dept.members.length || dept.memberCount || 0
        };
      })
      .sort((a, b) => b.score - a.score);
  }, [departments, users, filteredTasksByDate, liveDeptScores]);

  // Selected doer's overall department data for Image 1 drawer
  const selectedDoerDept = useMemo(() => {
    if (!selectedDoer) return null;
    const deptName = selectedDoer.department?.trim().toLowerCase();
    return departmentData.find(d => {
      const dName = d.name?.trim().toLowerCase();
      if (dName === deptName) return true;
      if ((deptName === 'sales operations' || deptName === 'sales') && dName === 'sales & marketing') return true;
      return false;
    }) || null;
  }, [departmentData, selectedDoer]);

  // Total revised tasks count across all loaded members
  const totalRevisedCount = useMemo(() => {
    return doerData.reduce((acc, d) => acc + (d.revised || 0), 0);
  }, [doerData]);

  // Department Comparison Data (Dept A vs Dept B)
  const deptAData = useMemo(() => {
    return departmentData.find(d => d.name === compareDeptA) || departmentData[0] || null;
  }, [departmentData, compareDeptA]);

  const deptBData = useMemo(() => {
    return departmentData.find(d => d.name === compareDeptB) || departmentData[1] || departmentData[0] || null;
  }, [departmentData, compareDeptB]);

  // Drawer Prev/Next Nav
  const handleNav = (direction) => {
    const currentIndex = filteredDoers.findIndex(d => d.id === selectedDoerId);
    if (direction === 'next') {
      const nextIndex = (currentIndex + 1) % filteredDoers.length;
      setSelectedDoerId(filteredDoers[nextIndex].id);
    } else {
      const prevIndex = (currentIndex - 1 + filteredDoers.length) % filteredDoers.length;
      setSelectedDoerId(filteredDoers[prevIndex].id);
    }
  };

  const handleRecalculate = async () => {
    setIsRecalculating(true);
    setIsLoading(true);
    const start = Date.now();
    try {
      if (scoreApi?.recalculate) {
        await scoreApi.recalculate();
      }
      if (refreshData) {
        await refreshData();
      }
      if (fetchRolesData) {
        await fetchRolesData();
      }
      const [scoreRes, perfRes, deptScoreRes] = await Promise.allSettled([
        scoreApi.getAllScores(),
        reportApi.getUserPerformance(),
        scoreApi.getDepartmentScores({ fromDate, toDate })
      ]);
      const map = {};
      if (scoreRes.status === 'fulfilled' && scoreRes.value?.success && scoreRes.value?.data) {
        scoreRes.value.data.forEach(item => {
          const uid = item.user?._id || item.user?.id || item.user;
          if (uid) map[uid] = item;
        });
      }
      if (deptScoreRes.status === 'fulfilled' && deptScoreRes.value?.success && Array.isArray(deptScoreRes.value?.data)) {
        setLiveDeptScores(deptScoreRes.value.data);
      }
      if (perfRes.status === 'fulfilled' && perfRes.value?.success && Array.isArray(perfRes.value?.data)) {
        perfRes.value.data.forEach(item => {
          const uid = item._id || item.id || item.userId?._id || item.userId || item.user;
          if (uid) {
            map[uid] = {
              ...map[uid],
              ...item,
              totalAssigned: item.totalAssigned ?? item.assigned ?? 0,
              totalDone: item.totalDone ?? item.completed ?? 0,
              doneOnTime: item.onTime ?? item.doneOnTime ?? 0,
              doneDelayed: item.delayed ?? item.doneDelayed ?? 0,
              pending: item.pending ?? 0
            };
          }
        });
      }
      setLiveScores(map);
    } catch (e) {
      console.log('Recalculate error:', e);
    } finally {
      const elapsed = Date.now() - start;
      const remaining = Math.max(0, 500 - elapsed);
      setTimeout(() => {
        setIsRecalculating(false);
        setIsLoading(false);
      }, remaining);
    }
  };

  // Pie chart calculation for selected doer
  const pieStats = selectedDoer || aggregateTotals;
  const onTimePct = pieStats.totalTask > 0 ? (pieStats.onTime / pieStats.totalTask) * 100 : 100;
  const delayedPct = pieStats.totalTask > 0 ? (pieStats.delayed / pieStats.totalTask) * 100 : 0;
  const pendingPct = pieStats.totalTask > 0 ? (pieStats.pending / pieStats.totalTask) * 100 : 0;

  return (
    <div style={{ background: '#f8fafc', minHeight: 'calc(100vh - 75px)', display: 'flex', flexDirection: 'column' }}>
      
      {/* ── Keyframe Animations ── */}
      <style>{`
        @keyframes nextonSpin {
          0% { transform: rotate(0deg); }
          100% { transform: rotate(360deg); }
        }
        @keyframes nextonSpinRev {
          0% { transform: rotate(0deg); }
          100% { transform: rotate(-360deg); }
        }
        @keyframes nextonFadeIn {
          from { opacity: 0; transform: scale(0.98); }
          to { opacity: 1; transform: scale(1); }
        }
        @keyframes nextonSlideInRight {
          from { transform: translateX(100%); }
          to { transform: translateX(0); }
        }
      `}</style>

      {/* ── Nexton Header & View Mode Switcher ── */}
      <div style={{
        borderBottom: '1px solid #e2e8f0',
        padding: isPhone ? '10px 14px' : '10px 24px',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        flexWrap: 'wrap',
        gap: 12,
        background: '#ffffff',
        boxShadow: '0 1px 3px rgba(0,0,0,0.02)'
      }}>
        {/* Left: Title & Badge */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <div style={{
            width: 34, height: 34, borderRadius: 8,
            background: '#e0f2fe', color: BRAND,
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            flexShrink: 0
          }}>
            <Target size={19} />
          </div>
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
              <span style={{ fontSize: 15, fontWeight: 800, color: '#0f172a' }}>
                Nexton Doer Scorecard
              </span>
            </div>
          </div>
        </div>

        {/* Right: View Mode Toggle Tabs & Recalculate */}
        <div style={{
          display: 'flex',
          alignItems: 'center',
          gap: 8,
          flexWrap: 'wrap'
        }}>
          {/* View Modes */}
          <div style={{
            display: 'inline-flex',
            background: '#f1f5f9',
            padding: 3,
            borderRadius: 8,
            border: '1px solid #e2e8f0'
          }}>
            <button
              onClick={() => setViewMode('department')}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: 5,
                background: viewMode === 'department' ? '#ffffff' : 'transparent',
                color: viewMode === 'department' ? BRAND : '#64748b',
                border: 'none',
                padding: '5px 12px',
                borderRadius: 6,
                fontSize: 12,
                fontWeight: 700,
                cursor: 'pointer',
                boxShadow: viewMode === 'department' ? '0 1px 2px rgba(0,0,0,0.06)' : 'none'
              }}
            >
              <Building2 size={13} />
              <span>Department Scorecard</span>
            </button>

            <button
              onClick={() => setViewMode('table')}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: 5,
                background: viewMode === 'table' ? '#ffffff' : 'transparent',
                color: viewMode === 'table' ? BRAND : '#64748b',
                border: 'none',
                padding: '5px 12px',
                borderRadius: 6,
                fontSize: 12,
                fontWeight: 700,
                cursor: 'pointer',
                boxShadow: viewMode === 'table' ? '0 1px 2px rgba(0,0,0,0.06)' : 'none'
              }}
            >
              <Table2 size={13} />
              <span>Doer Scorecard</span>
            </button>



            <button
              onClick={() => setViewMode('chart')}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: 5,
                background: viewMode === 'chart' ? '#ffffff' : 'transparent',
                color: viewMode === 'chart' ? BRAND : '#64748b',
                border: 'none',
                padding: '5px 12px',
                borderRadius: 6,
                fontSize: 12,
                fontWeight: 700,
                cursor: 'pointer',
                boxShadow: viewMode === 'chart' ? '0 1px 2px rgba(0,0,0,0.06)' : 'none'
              }}
            >
              <PieIcon size={13} />
              <span>Pie Chart</span>
            </button>
          </div>

          {/* Recalculate Button */}
          {(isAdmin || isManager) && (
            <button
              onClick={handleRecalculate}
              disabled={isRecalculating}
              style={{
                background: '#ffffff',
                border: '1px solid #cbd5e1',
                borderRadius: 8,
                padding: '6px 12px',
                color: '#475569',
                cursor: isRecalculating ? 'not-allowed' : 'pointer',
                display: 'flex',
                alignItems: 'center',
                gap: 5,
                fontSize: 12,
                fontWeight: 600,
                opacity: isRecalculating ? 0.7 : 1
              }}
              title="Recalculate Scores from Live Database"
            >
              <RotateCw size={13} style={{ animation: isRecalculating ? 'nextonSpin 0.7s linear infinite' : 'none' }} />
              <span>{isRecalculating ? 'Calculating...' : 'Recalculate'}</span>
            </button>
          )}
        </div>
      </div>

      {/* ── TOP FILTERS STRIP (Department, Manager/Role, Date Range, Search) ── */}
      <div style={{
        background: '#ffffff',
        borderBottom: '1px solid #e2e8f0',
        padding: '10px 24px',
        display: 'flex',
        alignItems: 'center',
        flexWrap: isPhone ? 'wrap' : 'nowrap',
        overflowX: isPhone ? 'visible' : 'auto',
        gap: 10,
        fontSize: 12.5
      }}>

        {/* Department Filter */}
        <div style={{
          display: 'inline-flex',
          alignItems: 'center',
          height: 34,
          padding: '0 8px 0 10px',
          gap: 6,
          background: '#ffffff',
          border: '1px solid #cbd5e1',
          borderRadius: 6,
          boxSizing: 'border-box',
          flexShrink: 0
        }}>
          <Building2 size={14} color="#64748b" style={{ flexShrink: 0 }} />
          <select
            value={selectedDepartment}
            onChange={e => setSelectedDepartment(e.target.value)}
            style={{
              border: 'none',
              background: 'transparent',
              fontSize: 12,
              fontWeight: 600,
              color: '#1e293b',
              cursor: 'pointer',
              outline: 'none',
              height: '100%'
            }}
          >
            <option value="all">All Departments</option>
            {availableDepartments.map(dept => (
              <option key={dept} value={dept}>{dept}</option>
            ))}
          </select>
        </div>


        {/* Date Range: From Date & To Date (Single Unified Clean Box) */}
        <div style={{
          display: 'inline-flex',
          alignItems: 'center',
          height: 34,
          padding: '0 8px',
          gap: 4,
          background: '#ffffff',
          border: '1px solid #cbd5e1',
          borderRadius: 6,
          boxSizing: 'border-box',
          whiteSpace: 'nowrap',
          flexShrink: 0
        }}>
          <Calendar size={13} color="#64748b" style={{ flexShrink: 0 }} />
          <span style={{ fontSize: 11, color: '#64748b', fontWeight: 600 }}>From:</span>
          <input
            type="date"
            value={fromDate}
            onChange={e => {
              setFromDate(e.target.value);
              setDatePreset('custom');
            }}
            style={{
              border: 'none',
              background: 'transparent',
              height: 28,
              width: 106,
              fontSize: 11.5,
              color: '#1e293b',
              outline: 'none',
              padding: 0,
              cursor: 'pointer'
            }}
          />
          <span style={{ fontSize: 11, color: '#94a3b8', fontWeight: 600, margin: '0 1px' }}>To:</span>
          <input
            type="date"
            value={toDate}
            onChange={e => {
              setToDate(e.target.value);
              setDatePreset('custom');
            }}
            style={{
              border: 'none',
              background: 'transparent',
              height: 28,
              width: 106,
              fontSize: 11.5,
              color: '#1e293b',
              outline: 'none',
              padding: 0,
              cursor: 'pointer'
            }}
          />
        </div>

        {/* Quick Date Presets Segmented Group */}
        <div style={{
          display: 'inline-flex',
          alignItems: 'center',
          height: 34,
          background: '#f1f5f9',
          border: '1px solid #e2e8f0',
          borderRadius: 6,
          padding: 2,
          gap: 2,
          boxSizing: 'border-box',
          flexShrink: 0
        }}>
          {['all', 'this_month', 'last_month'].map(p => {
            const labels = { all: 'All Time', this_month: 'This Month', last_month: 'Last Month' };
            const isActive = datePreset === p;
            return (
              <button
                key={p}
                type="button"
                onClick={() => handleDatePresetChange(p)}
                style={{
                  height: 28,
                  padding: '0 8px',
                  borderRadius: 4,
                  border: 'none',
                  background: isActive ? '#ffffff' : 'transparent',
                  color: isActive ? BRAND : '#475569',
                  fontSize: 11,
                  fontWeight: isActive ? 700 : 500,
                  cursor: 'pointer',
                  boxShadow: isActive ? '0 1px 2px rgba(0,0,0,0.06)' : 'none',
                  transition: 'all 0.15s ease'
                }}
              >
                {labels[p]}
              </button>
            );
          })}
        </div>

        {/* Revised Task Filter Option Button */}
        <button
          type="button"
          onClick={() => setShowOnlyRevised(prev => !prev)}
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: 6,
            height: 34,
            padding: '0 11px',
            borderRadius: 6,
            border: showOnlyRevised ? '1.5px solid #f59e0b' : '1px solid #cbd5e1',
            background: showOnlyRevised ? '#fffbeb' : '#ffffff',
            color: showOnlyRevised ? '#b45309' : '#475569',
            fontSize: 11.5,
            fontWeight: 700,
            cursor: 'pointer',
            boxSizing: 'border-box',
            flexShrink: 0,
            transition: 'all 0.15s ease'
          }}
          title="Filter table to members with revised tasks"
        >
          <RotateCcw size={12} color={showOnlyRevised ? '#b45309' : '#64748b'} />
          <span>Revised Tasks</span>
          {totalRevisedCount > 0 && (
            <span style={{
              background: showOnlyRevised ? '#b45309' : '#f1f5f9',
              color: showOnlyRevised ? '#ffffff' : '#64748b',
              padding: '1px 6px',
              borderRadius: 10,
              fontSize: 10.5,
              fontWeight: 800
            }}>
              {totalRevisedCount}
            </span>
          )}
        </button>

        {/* Reset Filters */}
        {isFilterActive && (
          <button
            type="button"
            onClick={handleResetFilters}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: 4,
              height: 34,
              background: '#fef2f2',
              color: '#dc2626',
              border: '1px solid #fecaca',
              padding: '0 12px',
              borderRadius: 6,
              fontSize: 11.5,
              fontWeight: 700,
              cursor: 'pointer',
              marginLeft: 'auto',
              flexShrink: 0,
              transition: 'all 0.15s ease'
            }}
          >
            <X size={12} />
            <span>Reset Filters</span>
          </button>
        )}
      </div>



      {/* ── LOADER STATE ── */}
      {isLoading ? (
        <div style={{
          flex: 1,
          minHeight: 'calc(100vh - 220px)',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          padding: '48px 20px',
          background: '#ffffff',
          animation: 'nextonFadeIn 0.25s ease'
        }}>
          <div style={{
            position: 'relative',
            width: 68,
            height: 68,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            marginBottom: 18
          }}>
            <div style={{
              position: 'absolute',
              width: '100%',
              height: '100%',
              borderRadius: '50%',
              border: '4px solid #f1f5f9',
              borderTopColor: '#2E6FA0',
              borderRightColor: '#38bdf8',
              animation: 'nextonSpin 0.85s cubic-bezier(0.4, 0, 0.2, 1) infinite'
            }} />
            <div style={{
              width: 38,
              height: 38,
              borderRadius: '50%',
              border: '3px solid transparent',
              borderBottomColor: '#2E6FA0',
              borderLeftColor: '#0284c7',
              animation: 'nextonSpinRev 0.65s linear infinite'
            }} />
          </div>

          <div style={{ textAlign: 'center' }}>
            <div style={{ fontSize: 15, fontWeight: 800, color: '#0f172a' }}>
              Calculating Live SLA Scores...
            </div>
          </div>
        </div>
      ) : (
        <>
          {/* ══════════════════════════════════════════════════════════════
              VIEW MODE 1: DOER SCORECARD (TABLE + SLIDING DETAIL DRAWER)
             ══════════════════════════════════════════════════════════════ */}
          {viewMode === 'table' && (
            <div style={{
              flex: 1,
              display: 'flex',
              position: 'relative',
              overflow: 'hidden',
              height: 'calc(100vh - 210px)'
            }}>
              {/* Left: Table */}
              <div
                className="responsive-table-wrapper"
                style={{
                  flex: (!isSmallScreen && isDrawerOpen) ? '1 1 64%' : '1 1 100%',
                  overflowY: 'auto',
                  overflowX: 'auto',
                  background: '#ffffff',
                  borderRight: (!isSmallScreen && isDrawerOpen) ? '1px solid #e2e8f0' : 'none'
                }}
              >
                {selectedDepartment !== 'all' && (
                  <div style={{
                    padding: '8px 16px',
                    background: '#f0f9ff',
                    borderBottom: '1.5px solid #bae6fd',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    flexWrap: 'wrap',
                    gap: 8,
                    fontSize: 12
                  }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 6, color: '#0369a1', fontWeight: 700 }}>
                      <Building2 size={14} />
                      <span>Showing designation &amp; personnel scores for: <strong>{selectedDepartment}</strong> Department</span>
                    </div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                      <button
                        type="button"
                        onClick={() => setViewMode('department')}
                        style={{
                          background: '#ffffff',
                          border: '1px solid #bae6fd',
                          borderRadius: 6,
                          padding: '3px 10px',
                          fontSize: 11.5,
                          fontWeight: 700,
                          color: BRAND,
                          cursor: 'pointer'
                        }}
                      >
                        ← Back to Department Cards
                      </button>
                      <button
                        type="button"
                        onClick={() => setSelectedDepartment('all')}
                        style={{
                          background: 'none',
                          border: 'none',
                          fontSize: 11.5,
                          fontWeight: 600,
                          color: '#64748b',
                          cursor: 'pointer',
                          textDecoration: 'underline'
                        }}
                      >
                        Show All Departments
                      </button>
                    </div>
                  </div>
                )}
                <div className="task-desktop-only">
                  <table style={{ width: '100%', minWidth: 640, borderCollapse: 'collapse', textAlign: 'left', fontSize: 13 }}>
                  <thead>
                    <tr style={{ borderBottom: '2px solid #e2e8f0', background: '#f8fafc' }}>
                      <th style={{ padding: '12px 16px', fontWeight: 700, color: '#475569', width: '17%' }}>
                        Score (-Deficit)
                      </th>
                      <th style={{ padding: '12px 16px', fontWeight: 700, color: '#475569', width: '23%' }}>Doer</th>
                      <th style={{ padding: '12px 14px', fontWeight: 700, color: '#475569', width: '12%' }}>Assigned</th>
                      <th style={{ padding: '12px 14px', fontWeight: 700, color: '#475569', width: '12%' }}>Completed</th>
                      <th style={{ padding: '12px 14px', fontWeight: 700, color: '#475569', width: '12%' }}>On-time</th>
                      <th style={{ padding: '12px 14px', fontWeight: 700, color: '#475569', width: '12%' }}>Delayed</th>
                      <th style={{ padding: '12px 14px', fontWeight: 700, color: '#475569', width: '12%' }}>Revised</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredDoers.length === 0 ? (
                      <tr>
                        <td colSpan={7} style={{ padding: 48, textAlign: 'center', color: '#94a3b8' }}>
                          No doer records match current filters.
                        </td>
                      </tr>
                    ) : (
                      filteredDoers.map(doer => {
                        const isSelected = doer.id === selectedDoerId;
                        const isTargetMet = doer.score === 0;

                        return (
                          <tr
                            key={doer.id}
                            onClick={() => {
                              setSelectedDoerId(doer.id);
                              setIsDrawerOpen(true);
                            }}
                            style={{
                              borderBottom: '1px solid #f1f5f9',
                              background: isSelected ? '#e0f2fe' : 'transparent',
                              cursor: 'pointer',
                              transition: 'background 0.1s ease'
                            }}
                          >
                            {/* Score (-Deficit) */}
                            <td style={{ padding: '12px 16px' }}>
                              <div style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                                <span style={{
                                  display: 'inline-block',
                                  padding: '3px 8px',
                                  borderRadius: 6,
                                  fontWeight: 800,
                                  fontSize: 12.5,
                                  background: isTargetMet ? '#ecfdf5' : '#fef2f2',
                                  color: isTargetMet ? '#059669' : '#dc2626',
                                  border: `1px solid ${isTargetMet ? '#a7f3d0' : '#fecaca'}`
                                }}>
                                  {doer.scoreString}
                                </span>
                                <span style={{ fontSize: 11, color: '#64748b', fontWeight: 600 }}>
                                  ({doer.performanceString})
                                </span>
                              </div>
                            </td>

                            {/* Doer Name & Department & Manager Badge */}
                            <td style={{ padding: '12px 16px' }}>
                              <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                                <span style={{ fontWeight: 700, color: '#0f172a' }}>{doer.name}</span>
                                {doer.isManager && (
                                  <span style={{
                                    fontSize: 10,
                                    fontWeight: 700,
                                    background: '#f1f5f9',
                                    color: '#475569',
                                    padding: '1px 5px',
                                    borderRadius: 4,
                                    border: '1px solid #cbd5e1'
                                  }}>
                                    Manager
                                  </span>
                                )}
                              </div>
                              <div style={{ fontSize: 11.5, color: '#64748b' }}>
                                {doer.department} · {doer.designation || doer.role || 'user'}
                              </div>
                            </td>

                            {/* Total Assigned */}
                            <td style={{ padding: '12px 14px', fontWeight: 700, color: '#1e293b' }}>
                              {doer.totalTask}
                            </td>

                            {/* Total Done */}
                            <td style={{ padding: '12px 14px', color: '#334155', fontWeight: 600 }}>
                              {doer.totalDone}
                            </td>

                            {/* On-Time */}
                            <td style={{ padding: '12px 14px', color: '#059669', fontWeight: 700 }}>
                              <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                                <CheckCircle2 size={13} /> {doer.onTime}
                              </span>
                            </td>

                            {/* Delayed */}
                            <td style={{ padding: '12px 14px', color: '#d97706', fontWeight: 600 }}>
                              <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                                <Clock size={13} /> {doer.delayed}
                              </span>
                            </td>

                            {/* Revised Tasks */}
                            <td style={{ padding: '12px 14px' }}>
                              <span
                                style={{
                                  display: 'inline-flex',
                                  alignItems: 'center',
                                  gap: 4,
                                  padding: '2px 8px',
                                  borderRadius: 6,
                                  background: (doer.revised || 0) > 0 ? '#fffbeb' : '#f8fafc',
                                  color: (doer.revised || 0) > 0 ? '#b45309' : '#94a3b8',
                                  border: `1px solid ${(doer.revised || 0) > 0 ? '#fde68a' : '#f1f5f9'}`,
                                  fontWeight: 700,
                                  fontSize: 12
                                }}
                                title={`Revised ${doer.revised || 0} task${(doer.revised || 0) === 1 ? '' : 's'}`}
                              >
                                <RotateCcw size={11} color={(doer.revised || 0) > 0 ? '#b45309' : '#94a3b8'} />
                                <span>{doer.revised || 0}</span>
                              </span>
                            </td>
                          </tr>
                        );
                      })
                    )}
                  </tbody>
                </table>
                </div>

                {/* ── Mobile Doer Scoreboard Cards View (Visible on <= 768px screens) ── */}
                <div className="task-mobile-only" style={{ padding: '12px 14px' }}>
                  {filteredDoers.length === 0 ? (
                    <div style={{ padding: '36px 16px', textAlign: 'center', color: '#94a3b8' }}>
                      No doer records match current filters.
                    </div>
                  ) : (
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                      {filteredDoers.map(doer => {
                        const isSelected = doer.id === selectedDoerId;
                        const isTargetMet = doer.score === 0;
                        const initial = (doer.name || 'U')[0].toUpperCase();

                        return (
                          <div
                            key={doer.id}
                            onClick={() => {
                              setSelectedDoerId(doer.id);
                              setIsDrawerOpen(true);
                            }}
                            style={{
                              background: isSelected ? '#f0f9ff' : '#ffffff',
                              borderRadius: 12,
                              border: `1px solid ${isSelected ? BRAND : '#e2e8f0'}`,
                              borderLeft: `4px solid ${isTargetMet ? '#10b981' : '#ef4444'}`,
                              padding: '14px',
                              boxShadow: '0 1px 3px rgba(15, 23, 42, 0.04)',
                              cursor: 'pointer',
                              display: 'flex',
                              flexDirection: 'column',
                              gap: 10
                            }}
                          >
                            {/* Top row: Profile & Score */}
                            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
                              <div style={{ display: 'flex', alignItems: 'center', gap: 9 }}>
                                <div style={{
                                  width: 34,
                                  height: 34,
                                  borderRadius: '50%',
                                  background: BRAND,
                                  color: '#ffffff',
                                  fontSize: 13,
                                  fontWeight: 800,
                                  display: 'flex',
                                  alignItems: 'center',
                                  justifyContent: 'center',
                                  flexShrink: 0
                                }}>
                                  {initial}
                                </div>
                                <div>
                                  <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                                    <span style={{ fontSize: 13.5, fontWeight: 800, color: '#0f172a' }}>{doer.name}</span>
                                    {doer.isManager && (
                                      <span style={{
                                        fontSize: 9.5,
                                        fontWeight: 800,
                                        padding: '1px 5px',
                                        borderRadius: 4,
                                        background: '#eff6ff',
                                        color: '#1d4ed8',
                                        border: '1px solid #bfdbfe'
                                      }}>
                                        Mgr
                                      </span>
                                    )}
                                  </div>
                                  <div style={{ fontSize: 11, color: '#64748b' }}>
                                    {doer.department} · {doer.designation || doer.role || 'user'}
                                  </div>
                                </div>
                              </div>

                              <div style={{ textAlign: 'right' }}>
                                <span style={{
                                  display: 'inline-block',
                                  padding: '3px 8px',
                                  borderRadius: 6,
                                  fontWeight: 800,
                                  fontSize: 12.5,
                                  background: isTargetMet ? '#ecfdf5' : '#fef2f2',
                                  color: isTargetMet ? '#059669' : '#dc2626',
                                  border: `1px solid ${isTargetMet ? '#a7f3d0' : '#fecaca'}`
                                }}>
                                  {doer.scoreString}
                                </span>
                                <div style={{ fontSize: 10.5, color: '#64748b', fontWeight: 600, marginTop: 1 }}>
                                  {doer.performanceString}
                                </div>
                              </div>
                            </div>

                            {/* Metrics Grid */}
                            <div style={{
                              display: 'grid',
                              gridTemplateColumns: 'repeat(5, 1fr)',
                              gap: 6,
                              padding: '8px 10px',
                              background: '#f8fafc',
                              borderRadius: 8,
                              textAlign: 'center'
                            }}>
                              <div>
                                <div style={{ fontSize: 10, color: '#64748b', fontWeight: 600 }}>Assigned</div>
                                <div style={{ fontSize: 13, fontWeight: 800, color: '#0f172a' }}>{doer.totalTask}</div>
                              </div>
                              <div>
                                <div style={{ fontSize: 10, color: '#64748b', fontWeight: 600 }}>Done</div>
                                <div style={{ fontSize: 13, fontWeight: 800, color: '#059669' }}>{doer.totalDone}</div>
                              </div>
                              <div>
                                <div style={{ fontSize: 10, color: '#64748b', fontWeight: 600 }}>On-time</div>
                                <div style={{ fontSize: 13, fontWeight: 800, color: '#0284c7' }}>{doer.onTime}</div>
                              </div>
                              <div>
                                <div style={{ fontSize: 10, color: '#64748b', fontWeight: 600 }}>Delayed</div>
                                <div style={{ fontSize: 13, fontWeight: 800, color: doer.delayed > 0 ? '#dc2626' : '#94a3b8' }}>{doer.delayed}</div>
                              </div>
                              <div>
                                <div style={{ fontSize: 10, color: '#64748b', fontWeight: 600 }}>Revised</div>
                                <div style={{ fontSize: 13, fontWeight: 800, color: (doer.revised || 0) > 0 ? '#b45309' : '#94a3b8' }}>{doer.revised || 0}</div>
                              </div>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              </div>

              {/* Right Detail Pane / Drawer */}
              {isDrawerOpen && selectedDoer && (
                <>
                  {isSmallScreen && (
                    <div
                      onClick={() => setIsDrawerOpen(false)}
                      style={{
                        position: 'fixed',
                        inset: 0,
                        background: 'rgba(15, 23, 42, 0.45)',
                        backdropFilter: 'blur(2px)',
                        zIndex: 9998,
                        animation: 'nextonFadeIn 0.2s ease'
                      }}
                    />
                  )}

                  <div style={{
                    ...(isSmallScreen ? {
                      position: 'fixed',
                      top: 0,
                      right: 0,
                      bottom: 0,
                      width: isPhone ? '100%' : '420px',
                      maxWidth: '100%',
                      zIndex: 9999,
                      boxShadow: '-6px 0 28px rgba(0, 0, 0, 0.18)',
                      animation: 'nextonSlideInRight 0.25s cubic-bezier(0.16, 1, 0.3, 1)'
                    } : {
                      flex: '0 0 36%',
                      maxWidth: '36%',
                      borderLeft: '1.5px solid #e2e8f0'
                    }),
                    background: '#ffffff',
                    display: 'flex',
                    flexDirection: 'column',
                    overflowY: 'auto'
                  }}>
                    {/* Drawer Header */}
                    <div style={{
                      height: 50,
                      borderBottom: '1px solid #e2e8f0',
                      padding: '0 16px',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      background: '#fafbfc'
                    }}>
                      <span style={{ fontSize: 13, fontWeight: 800, color: (selectedDoerDept?.score ?? selectedDoer.score) === 0 ? '#059669' : '#dc2626' }}>
                        {selectedDoerDept ? `${selectedDoerDept.name} Dept Score: ${selectedDoerDept.scoreString}` : `Score: ${selectedDoer.scoreString}`}
                      </span>

                      <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                        <button
                          onClick={() => handleNav('prev')}
                          style={{ background: 'none', border: 'none', color: '#64748b', cursor: 'pointer', padding: 4 }}
                          title="Previous Doer"
                        >
                          <ChevronLeft size={18} />
                        </button>
                        <button
                          onClick={() => handleNav('next')}
                          style={{ background: 'none', border: 'none', color: '#64748b', cursor: 'pointer', padding: 4 }}
                          title="Next Doer"
                        >
                          <ChevronRight size={18} />
                        </button>
                        <button
                          onClick={() => setIsDrawerOpen(false)}
                          style={{ background: 'none', border: 'none', color: '#94a3b8', cursor: 'pointer', padding: 4 }}
                          title="Close Pane"
                        >
                          <X size={18} />
                        </button>
                      </div>
                    </div>

                    {/* Drawer Body */}
                    <div style={{ padding: '20px 18px', display: 'flex', flexDirection: 'column', gap: 16 }}>
                      
                      {/* ── BIG CARD: OVERALL DEPARTMENT SCORE ── */}
                      <div style={{
                        textAlign: 'center',
                        background: (selectedDoerDept?.score ?? selectedDoer.score) === 0 ? '#f0fdf4' : '#fef2f2',
                        border: `1.5px solid ${(selectedDoerDept?.score ?? selectedDoer.score) === 0 ? '#bbf7d0' : '#fecaca'}`,
                        borderRadius: 12,
                        padding: '16px 14px'
                      }}>
                        <div style={{
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: 6,
                          fontSize: 11,
                          fontWeight: 800,
                          color: '#0369a1',
                          textTransform: 'uppercase',
                          letterSpacing: '0.04em',
                          background: '#e0f2fe',
                          border: '1px solid #bae6fd',
                          padding: '3px 10px',
                          borderRadius: 6,
                          marginBottom: 6
                        }}>
                          <Building2 size={12} />
                          <span>Overall Department SLA Score</span>
                        </div>

                        <div style={{ fontSize: 13, fontWeight: 700, color: '#0f172a' }}>
                          {selectedDoerDept?.name || selectedDoer.department}
                        </div>

                        <div style={{
                          fontSize: 34,
                          fontWeight: 900,
                          color: (selectedDoerDept?.score ?? selectedDoer.score) === 0 ? '#059669' : '#dc2626',
                          marginTop: 2
                        }}>
                          {selectedDoerDept?.scoreString || selectedDoer.scoreString}
                        </div>

                        <div style={{ fontSize: 12, color: '#64748b', marginTop: 4 }}>
                          {(selectedDoerDept?.score ?? selectedDoer.score) === 0 ? (
                            <span style={{ color: '#15803d', fontWeight: 700, display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                              <CheckCircle2 size={14} /> 100% Target Met (Zero Deficit)
                            </span>
                          ) : (
                            <span>Deficit: {Math.abs(selectedDoerDept?.score ?? selectedDoer.score).toFixed(2)}% below target</span>
                          )}
                        </div>

                        {/* Overall Department Quick Breakdown Grid */}
                        {selectedDoerDept && (
                          <div style={{
                            display: 'grid',
                            gridTemplateColumns: 'repeat(4, 1fr)',
                            gap: 6,
                            marginTop: 12,
                            paddingTop: 12,
                            borderTop: '1px solid rgba(0,0,0,0.06)',
                            fontSize: 11
                          }}>
                            <div style={{ background: '#ffffff', padding: '6px 4px', borderRadius: 6, border: '1px solid #e2e8f0' }}>
                              <div style={{ color: '#64748b', fontSize: 10 }}>Assigned</div>
                              <strong style={{ color: '#0f172a', fontSize: 13 }}>{selectedDoerDept.totalTask}</strong>
                            </div>
                            <div style={{ background: '#ffffff', padding: '6px 4px', borderRadius: 6, border: '1px solid #e2e8f0' }}>
                              <div style={{ color: '#15803d', fontSize: 10 }}>Done</div>
                              <strong style={{ color: '#15803d', fontSize: 13 }}>{selectedDoerDept.totalDone}</strong>
                            </div>
                            <div style={{ background: '#ffffff', padding: '6px 4px', borderRadius: 6, border: '1px solid #e2e8f0' }}>
                              <div style={{ color: '#b45309', fontSize: 10 }}>Revised</div>
                              <strong style={{ color: '#b45309', fontSize: 13 }}>{selectedDoerDept.revised || 0}</strong>
                            </div>
                            <div style={{ background: '#ffffff', padding: '6px 4px', borderRadius: 6, border: '1px solid #e2e8f0' }}>
                              <div style={{ color: '#dc2626', fontSize: 10 }}>Pending</div>
                              <strong style={{ color: '#dc2626', fontSize: 13 }}>{selectedDoerDept.pending}</strong>
                            </div>
                          </div>
                        )}
                      </div>

                      {/* ── SELECTED MEMBER CARD ── */}
                      <div style={{
                        padding: '12px 14px',
                        borderRadius: 8,
                        background: '#f8fafc',
                        border: '1px solid #e2e8f0',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        gap: 12
                      }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                          <div style={{
                            width: 40, height: 40, borderRadius: '50%',
                            background: BRAND, color: '#ffffff',
                            display: 'flex', alignItems: 'center', justifyContent: 'center',
                            fontWeight: 800, fontSize: 15, flexShrink: 0
                          }}>
                            {selectedDoer.name.charAt(0)}
                          </div>
                          <div>
                            <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                              <span style={{ fontSize: 14.5, fontWeight: 800, color: '#0f172a' }}>{selectedDoer.name}</span>
                              {selectedDoer.isManager && (
                                <span style={{
                                  fontSize: 10,
                                  fontWeight: 700,
                                  background: '#e0f2fe',
                                  color: '#0284c7',
                                  padding: '1px 6px',
                                  borderRadius: 4,
                                  border: '1px solid #bae6fd'
                                }}>
                                  Manager
                                </span>
                              )}
                            </div>
                            <div style={{ fontSize: 12, color: '#64748b' }}>
                              {selectedDoer.department} · {selectedDoer.designation || selectedDoer.role || 'user'}
                            </div>
                          </div>
                        </div>

                        <div style={{ textAlign: 'right', flexShrink: 0 }}>
                          <div style={{ fontSize: 10.5, color: '#64748b', fontWeight: 600 }}>Member Score</div>
                          <div style={{
                            fontSize: 13.5,
                            fontWeight: 800,
                            color: selectedDoer.score === 0 ? '#059669' : '#dc2626',
                            background: selectedDoer.score === 0 ? '#ecfdf5' : '#fef2f2',
                            border: `1px solid ${selectedDoer.score === 0 ? '#a7f3d0' : '#fecaca'}`,
                            padding: '2px 8px',
                            borderRadius: 6,
                            display: 'inline-block',
                            marginTop: 2
                          }}>
                            {selectedDoer.scoreString}
                          </div>
                        </div>
                      </div>

                      {/* ── MEMBER-WISE DETAIL METRICS ── */}
                      <div style={{ display: 'flex', flexDirection: 'column', gap: 9, fontSize: 13 }}>
                        <div style={{ fontSize: 11, fontWeight: 700, color: '#64748b', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
                          Member Task Breakdown
                        </div>
                        <div style={{ display: 'flex', justifyContent: 'space-between', paddingBottom: 6, borderBottom: '1px solid #f1f5f9' }}>
                          <span style={{ color: '#64748b' }}>Assigned Tasks:</span>
                          <strong style={{ color: '#0f172a' }}>{selectedDoer.totalTask}</strong>
                        </div>
                        <div style={{ display: 'flex', justifyContent: 'space-between', paddingBottom: 6, borderBottom: '1px solid #f1f5f9' }}>
                          <span style={{ color: '#64748b' }}>Completed Tasks:</span>
                          <strong style={{ color: '#0f172a' }}>{selectedDoer.totalDone}</strong>
                        </div>
                        <div style={{ display: 'flex', justifyContent: 'space-between', paddingBottom: 6, borderBottom: '1px solid #f1f5f9' }}>
                          <span style={{ color: '#64748b' }}>On-Time Tasks:</span>
                          <strong style={{ color: '#059669' }}>{selectedDoer.onTime}</strong>
                        </div>
                        <div style={{ display: 'flex', justifyContent: 'space-between', paddingBottom: 6, borderBottom: '1px solid #f1f5f9' }}>
                          <span style={{ color: '#64748b' }}>Delayed Tasks:</span>
                          <strong style={{ color: '#d97706' }}>{selectedDoer.delayed}</strong>
                        </div>
                        <div style={{ display: 'flex', justifyContent: 'space-between', paddingBottom: 6, borderBottom: '1px solid #f1f5f9' }}>
                          <span style={{ color: '#64748b', display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                            <RotateCcw size={12} color="#b45309" /> Revised Tasks:
                          </span>
                          <strong style={{ color: '#b45309' }}>{selectedDoer.revised || 0}</strong>
                        </div>
                        <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                          <span style={{ color: '#64748b' }}>Pending Deficit:</span>
                          <strong style={{ color: '#dc2626' }}>{selectedDoer.pending} tasks</strong>
                        </div>

                      </div>
                    </div>
                  </div>
                </>
              )}
            </div>
          )}

          {/* ══════════════════════════════════════════════════════════════
              VIEW MODE 2: DEPARTMENT SCORECARD (DEPARTMENT-WISE SCORING)
             ══════════════════════════════════════════════════════════════ */}
          {viewMode === 'department' && (
            <div style={{
              flex: 1,
              padding: isPhone ? '14px' : '24px',
              overflowY: 'auto',
              background: '#f8fafc'
            }}>
              {/* Header Summary */}
              <div style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                marginBottom: 18,
                flexWrap: 'wrap',
                gap: 10
              }}>
                <div>
                  <h2 style={{ fontSize: 18, fontWeight: 800, color: '#0f172a', margin: 0 }}>
                    Department-Wise Performance Scorecard
                  </h2>
                  <p style={{ fontSize: 12.5, color: '#64748b', margin: '4px 0 0 0' }}>
                    Aggregated performance scores across all department members.
                  </p>
                </div>

              </div>

              {/* Department Cards Grid */}
              <div style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fill, minmax(320px, 1fr))',
                gap: 16
              }}>
                {departmentData.length === 0 ? (
                  <div style={{
                    gridColumn: '1 / -1',
                    background: '#ffffff',
                    borderRadius: 12,
                    border: '1.5px dashed #cbd5e1',
                    padding: '48px 24px',
                    textAlign: 'center',
                    color: '#64748b'
                  }}>
                    <Building2 size={40} color="#94a3b8" style={{ marginBottom: 12, display: 'inline-block' }} />
                    <h3 style={{ fontSize: 16, fontWeight: 700, color: '#1e293b', marginBottom: 6 }}>No Company Departments Found</h3>
                    <p style={{ fontSize: 13, color: '#64748b', maxWidth: 440, margin: '0 auto' }}>
                      Add departments for this company in Company Management to track department-wise performance scorecards here.
                    </p>
                  </div>
                ) : (
                  departmentData.map(dept => {
                  const isMet = dept.score === 0;

                  return (
                    <div
                      key={dept.name}
                      onClick={() => {
                        setSelectedDepartment(dept.name);
                        if (dept.members && dept.members.length > 0) {
                          setSelectedDoerId(dept.members[0].id);
                          setIsDrawerOpen(true);
                        }
                        setViewMode('table');
                      }}
                      style={{
                        background: '#ffffff',
                        borderRadius: 12,
                        border: '1.5px solid #e2e8f0',
                        padding: '18px 20px',
                        boxShadow: '0 2px 6px rgba(0,0,0,0.03)',
                        display: 'flex',
                        flexDirection: 'column',
                        justifyContent: 'space-between',
                        cursor: 'pointer',
                        transition: 'all 0.2s ease'
                      }}
                      onMouseEnter={e => {
                        e.currentTarget.style.borderColor = BRAND;
                        e.currentTarget.style.boxShadow = '0 6px 18px rgba(46, 111, 160, 0.12)';
                      }}
                      onMouseLeave={e => {
                        e.currentTarget.style.borderColor = '#e2e8f0';
                        e.currentTarget.style.boxShadow = '0 2px 6px rgba(0,0,0,0.03)';
                      }}
                    >
                      <div>
                        {/* Top: Dept Name & Score Badge */}
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 12 }}>
                          <div>
                            <div style={{ fontSize: 16, fontWeight: 800, color: '#0f172a' }}>
                              {dept.name}
                            </div>
                            <div style={{ fontSize: 12, color: '#64748b', marginTop: 2 }}>
                              {dept.memberCount} Staff Members
                            </div>
                          </div>

                          <span style={{
                            padding: '4px 10px',
                            borderRadius: 8,
                            fontSize: 13,
                            fontWeight: 900,
                            background: isMet ? '#ecfdf5' : '#fef2f2',
                            color: isMet ? '#059669' : '#dc2626',
                            border: `1.5px solid ${isMet ? '#a7f3d0' : '#fecaca'}`
                          }}>
                            {dept.scoreString}
                          </span>
                        </div>

                        {/* Progress Bar (On-Time + Delayed + Incomplete) */}
                        <div style={{ marginBottom: 14 }}>
                          <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 11.5, fontWeight: 700, color: '#475569', marginBottom: 5 }}>
                            <span>Performance: {dept.performanceString}</span>
                            <span>Target: 100.0%</span>
                          </div>
                          <div style={{ height: 8, background: '#f1f5f9', borderRadius: 4, overflow: 'hidden', display: 'flex' }}>
                            <div
                              style={{
                                width: `${dept.totalTask > 0 ? (dept.onTime / dept.totalTask) * 100 : 100}%`,
                                background: '#16a34a',
                                title: 'On-Time'
                              }}
                            />
                            <div
                              style={{
                                width: `${dept.totalTask > 0 ? (dept.delayed / dept.totalTask) * 100 : 0}%`,
                                background: '#f59e0b',
                                title: 'Delayed'
                              }}
                            />
                            <div
                              style={{
                                width: `${dept.totalTask > 0 ? (dept.pending / dept.totalTask) * 100 : 0}%`,
                                background: '#f43f5e',
                                title: 'Incomplete'
                              }}
                            />
                          </div>
                        </div>

                        {/* Department Stats */}
                        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 8, fontSize: 12, background: '#f8fafc', padding: 10, borderRadius: 8, border: '1px solid #e2e8f0' }}>
                          <div>
                            <span style={{ color: '#64748b' }}>Assigned:</span>
                            <div style={{ fontWeight: 800, color: '#0f172a', fontSize: 13.5 }}>{dept.totalTask}</div>
                          </div>
                          <div>
                            <span style={{ color: '#64748b' }}>Done:</span>
                            <div style={{ fontWeight: 800, color: '#0f172a', fontSize: 13.5 }}>{dept.totalDone}</div>
                          </div>
                          <div>
                            <span style={{ color: '#15803d' }}>On-Time:</span>
                            <div style={{ fontWeight: 800, color: '#15803d', fontSize: 13.5 }}>{dept.onTime}</div>
                          </div>
                          <div>
                            <span style={{ color: '#b45309' }}>Delayed:</span>
                            <div style={{ fontWeight: 800, color: '#b45309', fontSize: 13.5 }}>{dept.delayed}</div>
                          </div>
                          <div>
                            <span style={{ color: '#b45309' }}>Revised:</span>
                            <div style={{ fontWeight: 800, color: '#b45309', fontSize: 13.5 }}>{dept.revised || 0}</div>
                          </div>
                          <div>
                            <span style={{ color: '#dc2626' }}>Pending:</span>
                            <div style={{ fontWeight: 800, color: '#dc2626', fontSize: 13.5 }}>{dept.pending}</div>
                          </div>
                        </div>
                      </div>
                    </div>
                  );
                }))}
              </div>
            </div>
          )}

          {/* ══════════════════════════════════════════════════════════════
              VIEW MODE 3: COMPARE 2 DEPARTMENTS (HEAD-TO-HEAD)
             ══════════════════════════════════════════════════════════════ */}
          {viewMode === 'compare' && (
            <div style={{
              flex: 1,
              padding: isPhone ? '14px' : '24px',
              overflowY: 'auto',
              background: '#f8fafc'
            }}>
              {/* Top Selectors */}
              <div style={{
                background: '#ffffff',
                border: '1.5px solid #e2e8f0',
                borderRadius: 12,
                padding: '16px 20px',
                marginBottom: 20,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                flexWrap: 'wrap',
                gap: 14
              }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  <GitCompare size={20} color={BRAND} />
                  <div>
                    <h2 style={{ fontSize: 16, fontWeight: 800, color: '#0f172a', margin: 0 }}>
                      Head-to-Head Department Comparison
                    </h2>
                    <span style={{ fontSize: 12, color: '#64748b' }}>
                      Select any two departments to evaluate SLA scores, deficit, on-time rates, and reliability.
                    </span>
                  </div>
                </div>

                {/* Department Selectors */}
                <div style={{ display: 'flex', alignItems: 'center', gap: 12, flexWrap: 'wrap' }}>
                  {/* Dept A */}
                  <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                    <span style={{ fontSize: 12, fontWeight: 700, color: '#0369a1' }}>Dept 1:</span>
                    <select
                      value={compareDeptA}
                      onChange={e => setCompareDeptA(e.target.value)}
                      style={{
                        padding: '6px 10px',
                        borderRadius: 6,
                        border: '1.5px solid #0284c7',
                        background: '#ffffff',
                        fontSize: 12.5,
                        fontWeight: 700,
                        color: '#0369a1',
                        outline: 'none',
                        cursor: 'pointer'
                      }}
                    >
                      {departmentData.map(d => (
                        <option key={d.name} value={d.name}>{d.name}</option>
                      ))}
                    </select>
                  </div>

                  <span style={{ fontWeight: 900, color: '#94a3b8', fontSize: 13 }}>VS</span>

                  {/* Dept B */}
                  <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                    <span style={{ fontSize: 12, fontWeight: 700, color: '#7c3aed' }}>Dept 2:</span>
                    <select
                      value={compareDeptB}
                      onChange={e => setCompareDeptB(e.target.value)}
                      style={{
                        padding: '6px 12px',
                        borderRadius: 6,
                        border: '1.5px solid #ddd6fe',
                        background: '#f5f3ff',
                        fontSize: 12.5,
                        fontWeight: 700,
                        color: '#6d28d9',
                        outline: 'none',
                        cursor: 'pointer'
                      }}
                    >
                      {departmentData.map(d => (
                        <option key={d.name} value={d.name}>{d.name}</option>
                      ))}
                    </select>
                  </div>
                </div>
              </div>

              {/* Side-by-Side Comparison Display */}
              {deptAData && deptBData ? (
                <div>
                  {/* Comparative Winner Highlight Card */}
                  {deptAData.score !== deptBData.score && (
                    <div style={{
                      background: '#ecfdf5',
                      border: '1.5px solid #a7f3d0',
                      borderRadius: 10,
                      padding: '12px 18px',
                      marginBottom: 20,
                      display: 'flex',
                      alignItems: 'center',
                      gap: 10
                    }}>
                      <Award size={20} color="#059669" />
                      <span style={{ fontSize: 13, color: '#065f46' }}>
                        <strong>{deptAData.score > deptBData.score ? deptAData.name : deptBData.name}</strong> leads with a lower deficit score of{' '}
                        <strong>{deptAData.score > deptBData.score ? deptAData.scoreString : deptBData.scoreString}</strong> ({deptAData.score > deptBData.score ? deptAData.performanceString : deptBData.performanceString} performance rate).
                      </span>
                    </div>
                  )}

                  {/* Dual Column Cards */}
                  <div style={{
                    display: 'grid',
                    gridTemplateColumns: isSmallScreen ? '1fr' : '1fr 1fr',
                    gap: 16,
                    marginBottom: 24
                  }}>
                    {/* Dept A Card */}
                    <div style={{
                      background: '#ffffff',
                      border: '2px solid #bae6fd',
                      borderRadius: 12,
                      padding: 20,
                      boxShadow: '0 2px 8px rgba(2, 132, 199, 0.05)'
                    }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 }}>
                        <div>
                          <span style={{ fontSize: 11, fontWeight: 700, color: '#0284c7', textTransform: 'uppercase' }}>Department 1</span>
                          <h3 style={{ fontSize: 18, fontWeight: 800, color: '#0f172a', margin: '2px 0 0 0' }}>{deptAData.name}</h3>
                        </div>
                        <span style={{
                          padding: '4px 12px',
                          borderRadius: 8,
                          fontSize: 14,
                          fontWeight: 900,
                          background: deptAData.score === 0 ? '#ecfdf5' : '#fef2f2',
                          color: deptAData.score === 0 ? '#059669' : '#dc2626',
                          border: `1.5px solid ${deptAData.score === 0 ? '#a7f3d0' : '#fecaca'}`
                        }}>
                          {deptAData.scoreString}
                        </span>
                      </div>

                      <div style={{ display: 'flex', flexDirection: 'column', gap: 10, fontSize: 13 }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', paddingBottom: 6, borderBottom: '1px solid #f1f5f9' }}>
                          <span style={{ color: '#64748b' }}>Staff Members:</span>
                          <strong>{deptAData.memberCount}</strong>
                        </div>
                        <div style={{ display: 'flex', justifyContent: 'space-between', paddingBottom: 6, borderBottom: '1px solid #f1f5f9' }}>
                          <span style={{ color: '#64748b' }}>Assigned Tasks:</span>
                          <strong>{deptAData.totalTask}</strong>
                        </div>
                        <div style={{ display: 'flex', justifyContent: 'space-between', paddingBottom: 6, borderBottom: '1px solid #f1f5f9' }}>
                          <span style={{ color: '#15803d' }}>On-Time Tasks:</span>
                          <strong style={{ color: '#15803d' }}>{deptAData.onTime}</strong>
                        </div>
                        <div style={{ display: 'flex', justifyContent: 'space-between', paddingBottom: 6, borderBottom: '1px solid #f1f5f9' }}>
                          <span style={{ color: '#b45309' }}>Delayed Tasks:</span>
                          <strong style={{ color: '#b45309' }}>{deptAData.delayed}</strong>
                        </div>
                        <div style={{ display: 'flex', justifyContent: 'space-between', paddingBottom: 6, borderBottom: '1px solid #f1f5f9' }}>
                          <span style={{ color: '#dc2626' }}>Incomplete:</span>
                          <strong style={{ color: '#dc2626' }}>{deptAData.pending}</strong>
                        </div>
                        <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                          <span style={{ color: '#64748b' }}>Performance Rate:</span>
                          <strong style={{ color: '#0284c7' }}>{deptAData.performanceString}</strong>
                        </div>
                      </div>
                    </div>

                    {/* Dept B Card */}
                    <div style={{
                      background: '#ffffff',
                      border: '2px solid #ddd6fe',
                      borderRadius: 12,
                      padding: 20,
                      boxShadow: '0 2px 8px rgba(109, 40, 217, 0.05)'
                    }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 }}>
                        <div>
                          <span style={{ fontSize: 11, fontWeight: 700, color: '#7c3aed', textTransform: 'uppercase' }}>Department 2</span>
                          <h3 style={{ fontSize: 18, fontWeight: 800, color: '#0f172a', margin: '2px 0 0 0' }}>{deptBData.name}</h3>
                        </div>
                        <span style={{
                          padding: '4px 12px',
                          borderRadius: 8,
                          fontSize: 14,
                          fontWeight: 900,
                          background: deptBData.score === 0 ? '#ecfdf5' : '#fef2f2',
                          color: deptBData.score === 0 ? '#059669' : '#dc2626',
                          border: `1.5px solid ${deptBData.score === 0 ? '#a7f3d0' : '#fecaca'}`
                        }}>
                          {deptBData.scoreString}
                        </span>
                      </div>

                      <div style={{ display: 'flex', flexDirection: 'column', gap: 10, fontSize: 13 }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', paddingBottom: 6, borderBottom: '1px solid #f1f5f9' }}>
                          <span style={{ color: '#64748b' }}>Staff Members:</span>
                          <strong>{deptBData.memberCount}</strong>
                        </div>
                        <div style={{ display: 'flex', justifyContent: 'space-between', paddingBottom: 6, borderBottom: '1px solid #f1f5f9' }}>
                          <span style={{ color: '#64748b' }}>Assigned Tasks:</span>
                          <strong>{deptBData.totalTask}</strong>
                        </div>
                        <div style={{ display: 'flex', justifyContent: 'space-between', paddingBottom: 6, borderBottom: '1px solid #f1f5f9' }}>
                          <span style={{ color: '#15803d' }}>On-Time Tasks:</span>
                          <strong style={{ color: '#15803d' }}>{deptBData.onTime}</strong>
                        </div>
                        <div style={{ display: 'flex', justifyContent: 'space-between', paddingBottom: 6, borderBottom: '1px solid #f1f5f9' }}>
                          <span style={{ color: '#b45309' }}>Delayed Tasks:</span>
                          <strong style={{ color: '#b45309' }}>{deptBData.delayed}</strong>
                        </div>
                        <div style={{ display: 'flex', justifyContent: 'space-between', paddingBottom: 6, borderBottom: '1px solid #f1f5f9' }}>
                          <span style={{ color: '#dc2626' }}>Incomplete:</span>
                          <strong style={{ color: '#dc2626' }}>{deptBData.pending}</strong>
                        </div>
                        <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                          <span style={{ color: '#64748b' }}>Performance Rate:</span>
                          <strong style={{ color: '#7c3aed' }}>{deptBData.performanceString}</strong>
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Visual Comparison Breakdown Bars */}
                  <div style={{
                    background: '#ffffff',
                    border: '1.5px solid #e2e8f0',
                    borderRadius: 12,
                    padding: 20
                  }}>
                    <h3 style={{ fontSize: 15, fontWeight: 800, color: '#0f172a', marginBottom: 14 }}>
                      Direct Metric Comparison
                    </h3>

                    {/* Metric 1: On-Time Tasks Comparison */}
                    <div style={{ marginBottom: 14 }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12, fontWeight: 700, marginBottom: 5 }}>
                        <span style={{ color: '#0369a1' }}>{deptAData.name}: {deptAData.onTime} On-Time</span>
                        <span style={{ color: '#6d28d9' }}>{deptBData.name}: {deptBData.onTime} On-Time</span>
                      </div>
                      <div style={{ height: 10, background: '#f1f5f9', borderRadius: 5, overflow: 'hidden', display: 'flex' }}>
                        <div style={{
                          width: `${(deptAData.onTime + deptBData.onTime) > 0 ? (deptAData.onTime / (deptAData.onTime + deptBData.onTime)) * 100 : 50}%`,
                          background: '#0284c7'
                        }} />
                        <div style={{
                          width: `${(deptAData.onTime + deptBData.onTime) > 0 ? (deptBData.onTime / (deptAData.onTime + deptBData.onTime)) * 100 : 50}%`,
                          background: '#7c3aed'
                        }} />
                      </div>
                    </div>

                    {/* Metric 2: Delayed Tasks Comparison */}
                    <div style={{ marginBottom: 14 }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12, fontWeight: 700, marginBottom: 5 }}>
                        <span style={{ color: '#0369a1' }}>{deptAData.name}: {deptAData.delayed} Delayed</span>
                        <span style={{ color: '#6d28d9' }}>{deptBData.name}: {deptBData.delayed} Delayed</span>
                      </div>
                      <div style={{ height: 10, background: '#f1f5f9', borderRadius: 5, overflow: 'hidden', display: 'flex' }}>
                        <div style={{
                          width: `${(deptAData.delayed + deptBData.delayed) > 0 ? (deptAData.delayed / (deptAData.delayed + deptBData.delayed)) * 100 : 50}%`,
                          background: '#f59e0b'
                        }} />
                        <div style={{
                          width: `${(deptAData.delayed + deptBData.delayed) > 0 ? (deptBData.delayed / (deptAData.delayed + deptBData.delayed)) * 100 : 50}%`,
                          background: '#c084fc'
                        }} />
                      </div>
                    </div>

                    {/* Metric 3: Overall Performance Score */}
                    <div>
                      <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12, fontWeight: 700, marginBottom: 5 }}>
                        <span style={{ color: '#0369a1' }}>{deptAData.name}: {deptAData.performanceString}</span>
                        <span style={{ color: '#6d28d9' }}>{deptBData.name}: {deptBData.performanceString}</span>
                      </div>
                      <div style={{ height: 10, background: '#f1f5f9', borderRadius: 5, overflow: 'hidden', display: 'flex' }}>
                        <div style={{
                          width: `${deptAData.performanceRate}%`,
                          background: deptAData.score === 0 ? '#16a34a' : '#0284c7'
                        }} />
                      </div>
                    </div>
                  </div>
                </div>
              ) : (
                <div style={{ padding: 40, textAlign: 'center', color: '#94a3b8' }}>
                  Please select two departments to compare.
                </div>
              )}
            </div>
          )}

          {/* ══════════════════════════════════════════════════════════════
              VIEW MODE 4: VISUAL PIE / DONUT CHART VIEW
             ══════════════════════════════════════════════════════════════ */}
          {viewMode === 'chart' && (
            <div style={{
              flex: 1,
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              justifyContent: 'center',
              padding: isPhone ? '24px 14px' : '36px 24px',
              background: '#ffffff',
              overflowX: 'hidden'
            }}>
              {/* Doer Picker Pills */}
              <div style={{
                display: 'flex',
                flexWrap: 'wrap',
                gap: 8,
                justifyContent: 'center',
                marginBottom: 24,
                maxWidth: 860,
                width: '100%'
              }}>
                {filteredDoers.map(d => (
                  <button
                    key={d.id}
                    onClick={() => setSelectedDoerId(d.id)}
                    style={{
                      padding: '6px 14px',
                      borderRadius: 20,
                      fontSize: 12,
                      fontWeight: 700,
                      border: selectedDoerId === d.id ? `2px solid ${BRAND}` : '1px solid #e2e8f0',
                      background: selectedDoerId === d.id ? '#e0f2fe' : '#ffffff',
                      color: selectedDoerId === d.id ? BRAND : '#475569',
                      cursor: 'pointer',
                      transition: 'all 0.15s ease',
                      display: 'flex',
                      alignItems: 'center',
                      gap: 6
                    }}
                  >
                    <span>{d.name}</span>
                    <span style={{
                      fontSize: 11,
                      padding: '1px 6px',
                      borderRadius: 10,
                      background: d.score === 0 ? '#dcfce7' : '#fee2e2',
                      color: d.score === 0 ? '#15803d' : '#b91c1c'
                    }}>
                      {d.scoreString}
                    </span>
                  </button>
                ))}
              </div>

              {/* Large Circular Donut Chart */}
              <div style={{
                position: 'relative',
                width: 'min(320px, calc(100vw - 48px))',
                height: 'min(320px, calc(100vw - 48px))',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                margin: '0 auto'
              }}>
                <svg
                  width="100%"
                  height="100%"
                  viewBox="0 0 100 100"
                  style={{ transform: 'rotate(-90deg)', borderRadius: '50%' }}
                >
                  <circle cx="50" cy="50" r="46" fill="#16a34a" />
                  <circle
                    cx="50" cy="50" r="23"
                    fill="transparent"
                    stroke="#f59e0b"
                    strokeWidth="46"
                    strokeDasharray={`${(delayedPct * 1.445).toFixed(1)} 145`}
                    strokeDashoffset={`-${(onTimePct * 1.445).toFixed(1)}`}
                  />
                  <circle
                    cx="50" cy="50" r="23"
                    fill="transparent"
                    stroke="#f43f5e"
                    strokeWidth="46"
                    strokeDasharray={`${(pendingPct * 1.445).toFixed(1)} 145`}
                    strokeDashoffset={`-${((onTimePct + delayedPct) * 1.445).toFixed(1)}`}
                  />
                </svg>

                {/* Central Score Display */}
                <div style={{
                  position: 'absolute',
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'center',
                  justifyContent: 'center',
                  pointerEvents: 'none',
                  textAlign: 'center',
                  padding: '0 12px'
                }}>
                  <span style={{ fontSize: isPhone ? 30 : 38, fontWeight: 900, color: '#ffffff', textShadow: '0 2px 4px rgba(0,0,0,0.3)' }}>
                    {selectedDoer?.scoreString ?? '0.00%'}
                  </span>
                  <span style={{ fontSize: isPhone ? 11.5 : 12.5, fontWeight: 700, color: '#f0f9ff', opacity: 0.95 }}>
                    {selectedDoer?.totalTask ?? 0} Total Tasks
                  </span>
                  <span style={{
                    marginTop: 4,
                    fontSize: 10.5,
                    fontWeight: 800,
                    background: 'rgba(255,255,255,0.25)',
                    padding: '2px 8px',
                    borderRadius: 10,
                    color: '#ffffff'
                  }}>
                    Performance: {selectedDoer?.performanceString ?? '100%'}
                  </span>
                </div>
              </div>

              {/* Stats Below Chart */}
              <div style={{
                marginTop: 24,
                display: 'flex',
                gap: 10,
                flexWrap: 'wrap',
                justifyContent: 'center',
                width: '100%',
                maxWidth: 680,
                padding: '0 12px'
              }}>
                <div style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: 8,
                  fontSize: 12.5,
                  color: '#334155',
                  background: '#f8fafc',
                  padding: '8px 14px',
                  borderRadius: 8,
                  border: '1px solid #e2e8f0'
                }}>
                  <span style={{ width: 12, height: 12, borderRadius: 3, background: '#16a34a' }}></span>
                  <span><strong>On-time:</strong> {selectedDoer?.onTime ?? 0}</span>
                </div>
                <div style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: 8,
                  fontSize: 12.5,
                  color: '#334155',
                  background: '#f8fafc',
                  padding: '8px 14px',
                  borderRadius: 8,
                  border: '1px solid #e2e8f0'
                }}>
                  <span style={{ width: 12, height: 12, borderRadius: 3, background: '#f59e0b' }}></span>
                  <span><strong>Delayed:</strong> {selectedDoer?.delayed ?? 0}</span>
                </div>
                <div style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: 8,
                  fontSize: 12.5,
                  color: '#334155',
                  background: '#f8fafc',
                  padding: '8px 14px',
                  borderRadius: 8,
                  border: '1px solid #e2e8f0'
                }}>
                  <span style={{ width: 12, height: 12, borderRadius: 3, background: '#f43f5e' }}></span>
                  <span><strong>Incomplete:</strong> {selectedDoer?.pending ?? 0}</span>
                </div>
                <div style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: 8,
                  fontSize: 12.5,
                  color: '#dc2626',
                  fontWeight: 800,
                  background: '#fef2f2',
                  padding: '8px 14px',
                  borderRadius: 8,
                  border: '1px solid #fecaca'
                }}>
                  <ArrowDownRight size={15} />
                  <span>Deficit: {selectedDoer?.scoreString ?? '0.00%'}</span>
                </div>
              </div>

              <button
                onClick={() => setViewMode('table')}
                style={{
                  marginTop: 20,
                  background: '#f1f5f9',
                  border: '1px solid #cbd5e1',
                  padding: '8px 16px',
                  borderRadius: 8,
                  fontSize: 12,
                  fontWeight: 700,
                  color: '#0f172a',
                  cursor: 'pointer'
                }}
              >
                Switch to Detailed Table &amp; Score Drawer &rarr;
              </button>
            </div>
          )}
        </>
      )}

    </div>
  );
};
