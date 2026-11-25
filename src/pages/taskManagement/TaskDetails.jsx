import React, { useState, useEffect, useMemo } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { 
  ArrowLeft,
  ArrowRight, 
  CheckCircle2, 
  Clock, 
  Calendar, 
  User, 
  Building2, 
  FileText, 
  Paperclip, 
  AlertTriangle, 
  Layers, 
  Award,
  Download,
  ShieldCheck,
  Tag,
  Check,
  FileCheck,
  MessageSquareQuote,
  FileImage,
  Eye,
  CalendarClock,
  RotateCcw,
  Edit3,
  Trash2,
  ShieldAlert
} from 'lucide-react';
import { useTaskContext } from '../../context/TaskContext.jsx';
import { TaskStatusBadge } from '../../components/common/TaskStatusBadge.jsx';
import { PriorityBadge } from '../../components/common/PriorityBadge.jsx';
import { CompleteTaskModal } from '../../components/task/CompleteTaskModal.jsx';
import { ReviseTaskModal } from '../../components/task/ReviseTaskModal.jsx';
import { EditTaskModal } from '../../components/task/EditTaskModal.jsx';
import { DeleteConfirmationModal } from '../../components/task/DeleteConfirmationModal.jsx';
import { formatScore } from '../../utils/score.js';
import { formatTime12, backendTaskToFrontend } from '../../utils/dataMappers.js';
import { taskApi } from '../../utils/api.js';

const BRAND = '#2E6FA0';

export const TaskDetails = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const { tasks = [], currentUser, completeTask, reviseTask, updateTask, deleteTask, addToast } = useTaskContext();

  const [isCompleteModalOpen, setIsCompleteModalOpen] = useState(false);
  const [isReviseModalOpen, setIsReviseModalOpen] = useState(false);
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);

  const [liveTask, setLiveTask] = useState(null);
  const [isFetchingLive, setIsFetchingLive] = useState(false);

  const matchedTask = useMemo(() => {
    if (!id) return null;
    return tasks.find(t => 
      String(t.id) === String(id) || 
      String(t._id) === String(id) || 
      (t.code && String(t.code).toLowerCase() === String(id).toLowerCase()) ||
      (t.taskCode && String(t.taskCode).toLowerCase() === String(id).toLowerCase())
    );
  }, [tasks, id]);

  // Prioritize liveTask if it has more recent revision updates than matchedTask
  const task = (liveTask && (Number(liveTask.revisionCount || 0) >= Number(matchedTask?.revisionCount || 0) || (liveTask.latestRevisionAt && !matchedTask?.latestRevisionAt)))
    ? liveTask
    : (matchedTask || liveTask);

  useEffect(() => {
    if (!matchedTask && id) {
      setIsFetchingLive(true);
      taskApi.getTaskById(id)
        .then(res => {
          if (res?.success && res?.data) {
            setLiveTask(backendTaskToFrontend(res.data));
          }
        })
        .catch(err => {
          console.warn('Could not fetch task by ID from server:', err);
        })
        .finally(() => {
          setIsFetchingLive(false);
        });
    }
  }, [matchedTask, id]);

  if (isFetchingLive && !task) {
    return (
      <div style={{
        maxWidth: 480,
        margin: '60px auto',
        padding: '36px 24px',
        textAlign: 'center',
        background: '#ffffff',
        borderRadius: 16,
        border: '1.5px solid #e2e8f0',
        boxShadow: '0 4px 12px rgba(15,23,42,0.05)'
      }}>
        <div style={{
          width: 38,
          height: 38,
          border: '3.5px solid #e2e8f0',
          borderTopColor: BRAND,
          borderRadius: '50%',
          animation: 'spin 0.8s linear infinite',
          margin: '0 auto 14px'
        }} />
        <style>{`@keyframes spin { 0% { transform: rotate(0deg); } 100% { transform: rotate(360deg); } }`}</style>
        <h3 style={{ margin: '0 0 6px', fontSize: 16, fontWeight: 700, color: '#0f172a' }}>Loading Task Details...</h3>
        <p style={{ margin: 0, fontSize: 12, color: '#64748b' }}>Retrieving task record from server</p>
      </div>
    );
  }

  if (!task) {
    return (
      <div style={{
        maxWidth: 480,
        margin: '60px auto',
        padding: '36px 24px',
        textAlign: 'center',
        background: '#ffffff',
        borderRadius: 16,
        border: '1.5px solid #e2e8f0',
        boxShadow: '0 4px 12px rgba(15,23,42,0.05)'
      }}>
        <div style={{
          width: 48, height: 48,
          borderRadius: '50%',
          background: '#fef2f2',
          color: '#ef4444',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          margin: '0 auto 16px'
        }}>
          <AlertTriangle size={24} />
        </div>
        <h3 style={{ margin: '0 0 6px', fontSize: 18, fontWeight: 800, color: '#0f172a' }}>Task Not Found</h3>
        <p style={{ margin: '0 0 20px', fontSize: 12.5, color: '#64748b' }}>
          The requested task identifier "{id}" does not exist in the register.
        </p>
        <button
          onClick={() => navigate('/tasks/all')}
          style={{
            background: BRAND,
            color: '#ffffff',
            border: 'none',
            padding: '8px 18px',
            borderRadius: 8,
            fontSize: 12.5,
            fontWeight: 700,
            cursor: 'pointer'
          }}
        >
          Return to Task Register
        </button>
      </div>
    );
  }

  const role = currentUser?.role || currentUser?.backendRole || 'user';
  const isAdmin = role === 'admin' || role === 'super_admin' || role === 'superadmin' || currentUser?.backendRole === 'admin' || currentUser?.backendRole === 'super_admin';
  const isManager = role === 'manager' || role === 'sales_manager' || isAdmin;
  const currentUid = currentUser?.id || currentUser?._id;

  const isCompleted = task.status === 'Completed' || task.status === 'completed';
  const isCancelled = task.status === 'Cancelled' || task.status === 'cancelled';
  const isInProgress = task.status === 'In Progress' || task.status === 'in_progress';
  const isDone = isCompleted || isCancelled;

  const isMyTask = (
    task.doerId === currentUid ||
    task.assignedTo?._id === currentUid ||
    task.assignedTo === currentUid ||
    (currentUser?.email && task.assignedTo?.email && task.assignedTo.email.toLowerCase() === currentUser.email.toLowerCase())
  );

  const userPerms = Array.isArray(currentUser?.permissions)
    ? currentUser.permissions
    : (Array.isArray(currentUser?.permissionsList) ? currentUser.permissionsList : []);
  const hasCustomPerms = userPerms.length > 0;
  const isSuperAdmin = role === 'super_admin' || currentUser?.backendRole === 'super_admin';
  const isOwner = currentUser?.isCompanyOwner || currentUser?.isCompanyAccount || role === 'owner';
  const isUnrestrictedAdmin = isSuperAdmin || isOwner;

  // Strict check: If custom permissions are set, complete_task MUST be in userPerms!
  const canCompleteTask = isUnrestrictedAdmin || (hasCustomPerms ? userPerms.includes('complete_task') : (isAdmin || isManager || isMyTask));
  const canChangeStatus = isUnrestrictedAdmin || (hasCustomPerms ? (userPerms.includes('change_status') || userPerms.includes('complete_task')) : true);
  const canEditTask = isUnrestrictedAdmin || (hasCustomPerms ? userPerms.includes('edit_task') : (isAdmin || (isManager && (task.assignedBy === currentUid || task.assignedBy?._id === currentUid))));
  const canCancelTask = isUnrestrictedAdmin || (hasCustomPerms ? (userPerms.includes('cancel_task') || userPerms.includes('delete_task')) : (isAdmin || isManager));

  const canComplete = !isDone && canCompleteTask;
  const canRevise = !isDone && canEditTask;
  const canStartWorking = !isDone && !isInProgress && canChangeStatus;
  const canCancel = !isDone && canCancelTask;
  const canDelete = canCancelTask && (isAdmin || (isManager && (task.assignedBy === currentUid || task.assignedBy?._id === currentUid)));
  const canEdit = !isDone && canEditTask;
  // Extract all revision history items and remarks
  const revisionItems = useMemo(() => {
    if (!task) return [];
    const list = [];
    if (Array.isArray(task.revisions) && task.revisions.length > 0) {
      task.revisions.forEach((rev, idx) => {
        list.push({
          revisionNumber: rev.revisionNumber || (idx + 1),
          previousDate: rev.previousDate || rev.prevDueDate || '',
          newDate: rev.newDate || rev.dueDate || rev.revisedDate || '',
          previousTime: rev.previousTime || rev.prevDueTime || '',
          newTime: rev.newTime || rev.dueTime || '',
          reason: rev.reason || rev.remark || '',
          revisedBy: rev.revisedBy || 'User',
          revisedAt: rev.revisedAt || rev.createdAt || null,
        });
      });
    }

    // Also check remarks that indicate revision if not already included
    if (Array.isArray(task.remarks) && task.remarks.length > 0) {
      task.remarks.forEach((rem, idx) => {
        const text = typeof rem === 'string' ? rem : (rem.text || '');
        if (text.toLowerCase().includes('[revised') || text.toLowerCase().includes('reason:')) {
          const revMatch = text.match(/\[REVISED\s*#?(\d+)\]/i);
          const revNum = revMatch ? Number(revMatch[1]) : (idx + 1);
          const exists = list.some(r => r.revisionNumber === revNum);
          if (!exists) {
            let extractedReason = text;
            if (text.toLowerCase().includes('reason:')) {
              extractedReason = text.split(/reason:\s*/i)[1]?.trim() || text;
            }
            list.push({
              revisionNumber: revNum,
              newDate: task.dueDate || '',
              reason: extractedReason,
              revisedBy: rem.addedBy?.name || 'User',
              revisedAt: rem.addedAt || rem.createdAt || null,
            });
          }
        }
      });
    }

    // Fallback if task is marked revised but revisions array is empty
    if (list.length === 0 && (task.isRevised || task.revisionReason || task.latestRevisionReason)) {
      list.push({
        revisionNumber: task.revisionCount || 1,
        newDate: task.dueDate || '',
        newTime: task.dueTime || '',
        reason: task.revisionReason || task.latestRevisionReason || 'Schedule revised by user',
        revisedBy: task.doerName || 'User',
        revisedAt: task.revisedDate || null,
      });
    }

    return list.sort((a, b) => (Number(b.revisionNumber) || 0) - (Number(a.revisionNumber) || 0));
  }, [task]);

  const latestRevisionRemark = useMemo(() => {
    if (!task) return '';
    if (task.revisionReason) return task.revisionReason;
    if (task.latestRevisionReason) return task.latestRevisionReason;
    if (revisionItems.length > 0 && revisionItems[0].reason) return revisionItems[0].reason;
    if (Array.isArray(task.remarks)) {
      const revRem = [...task.remarks].reverse().find(r => {
        const t = typeof r === 'string' ? r : (r.text || '');
        return t.toLowerCase().includes('[revised') || t.toLowerCase().includes('reason:');
      });
      if (revRem) {
        const t = typeof revRem === 'string' ? revRem : (revRem.text || '');
        return t.toLowerCase().includes('reason:') ? (t.split(/reason:\s*/i)[1]?.trim() || t) : t;
      }
    }
    return '';
  }, [task, revisionItems]);

  const formatRevisionDateTime = (dateVal) => {
    if (!dateVal) return '';
    try {
      const d = new Date(dateVal);
      if (isNaN(d.getTime())) return String(dateVal);
      const day = String(d.getDate()).padStart(2, '0');
      const monthNames = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
      const mon = monthNames[d.getMonth()];
      const yr = d.getFullYear();
      let hours = d.getHours();
      const minutes = String(d.getMinutes()).padStart(2, '0');
      const ampm = hours >= 12 ? 'PM' : 'AM';
      hours = hours % 12;
      hours = hours ? hours : 12;
      const strHours = String(hours).padStart(2, '0');
      return `${day} ${mon} ${yr} at ${strHours}:${minutes} ${ampm}`;
    } catch {
      return String(dateVal);
    }
  };

  const latestRevision = useMemo(() => {
    // 1. Check revisions array directly - newest is latest
    if (Array.isArray(task?.revisions) && task.revisions.length > 0) {
      const sorted = [...task.revisions].sort((a, b) => {
        const timeB = new Date(b.revisedAt || b.createdAt || 0).getTime();
        const timeA = new Date(a.revisedAt || a.createdAt || 0).getTime();
        if (timeB && timeA && timeB !== timeA) return timeB - timeA;
        return (Number(b.revisionNumber) || 0) - (Number(a.revisionNumber) || 0);
      });
      const latest = sorted[0];
      if (latest) {
        return {
          revisionNumber: latest.revisionNumber || task.revisionCount || task.revisions.length,
          reason: latest.reason || latest.remark || task.latestRevisionReason || task.revisionReason || '',
          revisedAt: latest.revisedAt || task.latestRevisionAt || latest.createdAt || task.updatedAt || new Date().toISOString(),
          revisedBy: latest.revisedBy || 'User',
          newDate: latest.newDate || task.dueDate || '',
          newTime: latest.newTime || task.dueTime || ''
        };
      }
    }

    // 2. Fallback to sorted revisionItems
    if (revisionItems.length > 0) {
      const sortedItems = [...revisionItems].sort((a, b) => {
        const timeB = new Date(b.revisedAt || 0).getTime();
        const timeA = new Date(a.revisedAt || 0).getTime();
        if (timeB && timeA && timeB !== timeA) return timeB - timeA;
        return (Number(b.revisionNumber) || 0) - (Number(a.revisionNumber) || 0);
      });
      return sortedItems[0];
    }

    // 3. Fallback if task is marked revised
    if (task?.isRevised || task?.revisionReason || task?.latestRevisionReason) {
      return {
        revisionNumber: task.revisionCount || 1,
        reason: task.latestRevisionReason || task.revisionReason || 'Schedule revised by user',
        revisedAt: task.latestRevisionAt || task.updatedAt || new Date().toISOString(),
        revisedBy: task.doerName || 'User',
        newDate: task.dueDate || '',
        newTime: task.dueTime || ''
      };
    }
    return null;
  }, [task, revisionItems]);

  const latestRevisionDateFormatted = useMemo(() => {
    const rawDate = latestRevision?.revisedAt || task?.latestRevisionAt || task?.updatedAt || new Date().toISOString();
    return formatRevisionDateTime(rawDate);
  }, [latestRevision, task]);

  const handleCompleteSubmit = async (completionData) => {
    if (!canCompleteTask) {
      addToast('Access Denied: You do not have permission to complete tasks. Please contact your administrator.', 'error');
      setIsCompleteModalOpen(false);
      return;
    }
    try {
      await completeTask(completionData);
      addToast('Task successfully completed!', 'success');
      setIsCompleteModalOpen(false);
    } catch (err) {
      addToast(err?.message || 'Failed to complete task', 'error');
    }
  };

  const handleReviseSubmit = async (arg1, arg2) => {
    try {
      const revisionPayload = (arg2 && typeof arg2 === 'object') ? arg2 : (typeof arg1 === 'object' ? arg1 : {});
      const targetId = (arg2 && typeof arg2 === 'object') ? arg1 : (task?.id || task?._id || id);
      await reviseTask(targetId, revisionPayload);

      const newDate = revisionPayload?.newDueDate || revisionPayload?.dueDate;
      const newTime = revisionPayload?.newDueTime || revisionPayload?.dueTime;
      const reason = (revisionPayload?.reason || '').trim();
      const prevDate = revisionPayload?.previousDueDate || task?.dueDate || '';
      const prevTime = revisionPayload?.previousDueTime || task?.dueTime || '';
      const currentRevCount = (Number(task?.revisionCount) || (Array.isArray(task?.revisions) ? task.revisions.length : 0)) + 1;
      const nowIso = new Date().toISOString();

      const newRevRecord = {
        revisionNumber: currentRevCount,
        previousDate: prevDate,
        newDate,
        previousTime: prevTime,
        newTime: newTime || prevTime,
        reason,
        revisedBy: currentUser?.name || 'User',
        revisedAt: nowIso
      };

      const newRemarkObj = {
        text: reason ? `[REVISED #${currentRevCount}] ${reason}` : `[REVISED #${currentRevCount}] Due date changed to ${newDate}`,
        reason: reason,
        addedBy: { name: currentUser?.name || 'User' },
        addedAt: nowIso,
        createdAt: nowIso
      };

      const baseTask = liveTask || matchedTask || task || {};
      const existingRevs = Array.isArray(baseTask.revisions) ? baseTask.revisions : [];
      const existingRemarks = Array.isArray(baseTask.remarks) ? baseTask.remarks : [];
      const updatedTaskObj = {
        ...baseTask,
        dueDate: newDate || baseTask.dueDate,
        dueTime: newTime || baseTask.dueTime,
        isRevised: true,
        revisedDate: newDate || baseTask.revisedDate,
        latestRevisionAt: nowIso,
        revisionCount: currentRevCount,
        revisionReason: reason || baseTask.revisionReason,
        latestRevisionReason: reason || baseTask.latestRevisionReason,
        revisions: [...existingRevs, newRevRecord],
        remarks: [...existingRemarks, newRemarkObj]
      };

      setLiveTask(updatedTaskObj);

      setIsReviseModalOpen(false);
    } catch (err) {
      addToast(err?.message || 'Failed to revise task', 'error');
    }
  };

  const handleStartWorking = async () => {
    if (!canChangeStatus) {
      addToast('Access Denied: You do not have permission to change task status. Please contact your administrator.', 'error');
      return;
    }
    try {
      setIsProcessing(true);
      await updateTask(task.id || task._id, { status: 'In Progress' });
      if (setLiveTask) {
        setLiveTask(prev => prev ? { ...prev, status: 'In Progress' } : prev);
      }
      addToast('Task status updated to In Progress', 'success');
    } catch (err) {
      addToast(err?.message || 'Failed to update status', 'error');
    } finally {
      setIsProcessing(false);
    }
  };

  const handleCancelTask = async () => {
    if (!canCancelTask) {
      addToast('Access Denied: You do not have permission to cancel tasks. Please contact your administrator.', 'error');
      return;
    }
    if (!window.confirm('Are you sure you want to cancel this task?')) return;
    try {
      setIsProcessing(true);
      await updateTask(task.id || task._id, { status: 'Cancelled' });
      addToast('Task status updated to Cancelled', 'info');
    } catch (err) {
      addToast(err?.message || 'Failed to cancel task', 'error');
    } finally {
      setIsProcessing(false);
    }
  };

  const handleEditSubmit = async (taskId, updatedData) => {
    try {
      await updateTask(taskId, updatedData);
      addToast('Task updated successfully!', 'success');
      setIsEditModalOpen(false);
    } catch (err) {
      addToast(err?.message || 'Failed to update task', 'error');
    }
  };

  const handleDeleteSubmit = async (target) => {
    try {
      await deleteTask(target.id || target._id);
      addToast('Task deleted successfully', 'success');
      setIsDeleteModalOpen(false);
      navigate('/tasks/all');
    } catch (err) {
      addToast(err?.message || 'Failed to delete task', 'error');
    }
  };

  // Build a unified list of all attachments for display (strictly 1 unique proof document)
  const allAttachments = (() => {
    const list = Array.isArray(task.attachments) ? [...task.attachments] : [];
    // If proofFileName is set but not already in list, add it as a synthetic entry
    if (task.proofFileName && !list.some(a => (a.originalName || a.name || a.fileName) === task.proofFileName)) {
      list.push({
        name: task.proofFileName,
        originalName: task.proofFileName,
        fileName: task.proofFileName,
        url: task.proofFileUrl || null,
        fileUrl: task.proofFileUrl || null,
        size: task.proofFileSize || 0
      });
    }
    // Deduplicate so only 1 unique proof attachment is shown
    const unique = [];
    const seen = new Set();
    for (const a of list) {
      const key = (a.originalName || a.name || a.fileName || a.fileUrl || a.url || 'proof').trim().toLowerCase();
      if (!seen.has(key)) {
        seen.add(key);
        unique.push(a);
      }
    }
    return unique;
  })();

  return (
    <div className="task-details-container">
      
      {/* ── Top Navigation & Actions Bar ── */}
      <div className="task-details-top-bar">
        <button
          onClick={() => navigate(-1)}
          className="task-details-back-btn"
          onMouseEnter={e => {
            e.currentTarget.style.borderColor = BRAND;
            e.currentTarget.style.color = BRAND;
          }}
          onMouseLeave={e => {
            e.currentTarget.style.borderColor = '#cbd5e1';
            e.currentTarget.style.color = '#334155';
          }}
        >
          <ArrowLeft size={15} />
          <span>Back to Tasks</span>
        </button>

        <div className="task-details-actions">
          {/* Complete Task (Primary Action) - Visible and enabled only if user has complete_task permission */}
          {canComplete && (
            <button
              type="button"
              className="btn-complete-task"
              disabled={isProcessing}
              onClick={() => setIsCompleteModalOpen(true)}
              title="Complete Task"
              style={{
                background: '#16a34a',
                color: '#ffffff',
                border: 'none',
                borderRadius: 8,
                padding: '7px 15px',
                fontSize: 12,
                fontWeight: 700,
                cursor: 'pointer',
                display: 'inline-flex',
                alignItems: 'center',
                gap: 6,
                boxShadow: '0 2px 6px rgba(22, 163, 74, 0.25)',
                transition: 'all 0.15s ease'
              }}
              onMouseEnter={e => {
                e.currentTarget.style.background = '#15803d';
              }}
              onMouseLeave={e => {
                e.currentTarget.style.background = '#16a34a';
              }}
            >
              <CheckCircle2 size={14} />
              <span>Complete Task</span>
            </button>
          )}

          {/* Start Working */}
          {canStartWorking && (
            <button
              type="button"
              onClick={handleStartWorking}
              disabled={isProcessing}
              style={{
                background: '#f0f9ff',
                color: '#0284c7',
                border: '1.5px solid #bae6fd',
                borderRadius: 8,
                padding: '7px 13px',
                fontSize: 12,
                fontWeight: 700,
                cursor: 'pointer',
                display: 'inline-flex',
                alignItems: 'center',
                gap: 6,
                transition: 'all 0.15s ease'
              }}
              onMouseEnter={e => { e.currentTarget.style.background = '#e0f2fe'; }}
              onMouseLeave={e => { e.currentTarget.style.background = '#f0f9ff'; }}
            >
              <Clock size={14} />
              <span>Start Working</span>
            </button>
          )}

          {/* Edit Task (Unified with Create Form) */}
          {canEdit && (
            <button
              type="button"
              onClick={() => navigate(`/tasks/${task._id || task.id || id}/edit`)}
              style={{
                background: '#ffffff',
                color: '#0f172a',
                border: '1.5px solid #cbd5e1',
                borderRadius: 8,
                padding: '7px 13px',
                fontSize: 12,
                fontWeight: 700,
                cursor: 'pointer',
                display: 'inline-flex',
                alignItems: 'center',
                gap: 6,
                transition: 'all 0.15s ease'
              }}
              onMouseEnter={e => { e.currentTarget.style.background = '#f1f5f9'; }}
              onMouseLeave={e => { e.currentTarget.style.background = '#ffffff'; }}
            >
              <Edit3 size={14} color={BRAND} />
              <span>Edit Task</span>
            </button>
          )}

          {/* Revise Task */}
          {canRevise && (
            <button
              type="button"
              onClick={() => setIsReviseModalOpen(true)}
              style={{
                background: '#ffffff',
                color: '#b45309',
                border: '1.5px solid #f59e0b',
                borderRadius: 8,
                padding: '7px 13px',
                fontSize: 12,
                fontWeight: 700,
                cursor: 'pointer',
                display: 'inline-flex',
                alignItems: 'center',
                gap: 6,
                transition: 'all 0.15s ease'
              }}
              onMouseEnter={e => { e.currentTarget.style.background = '#fffbeb'; }}
              onMouseLeave={e => { e.currentTarget.style.background = '#ffffff'; }}
            >
              <CalendarClock size={14} color="#d97706" />
              <span>Revise Task</span>
            </button>
          )}

          {/* Cancel Task */}
          {canCancel && (
            <button
              type="button"
              onClick={handleCancelTask}
              disabled={isProcessing}
              style={{
                background: '#ffffff',
                color: '#64748b',
                border: '1.5px solid #cbd5e1',
                borderRadius: 8,
                padding: '7px 13px',
                fontSize: 12,
                fontWeight: 700,
                cursor: 'pointer',
                display: 'inline-flex',
                alignItems: 'center',
                gap: 6,
                transition: 'all 0.15s ease'
              }}
              onMouseEnter={e => { e.currentTarget.style.background = '#f1f5f9'; }}
              onMouseLeave={e => { e.currentTarget.style.background = '#ffffff'; }}
            >
              <ShieldAlert size={14} />
              <span>Cancel Task</span>
            </button>
          )}

          {/* Delete Task */}
          {canDelete && (
            <button
              type="button"
              onClick={() => setIsDeleteModalOpen(true)}
              style={{
                background: '#ffffff',
                color: '#dc2626',
                border: '1.5px solid #fecaca',
                borderRadius: 8,
                padding: '7px 13px',
                fontSize: 12,
                fontWeight: 700,
                cursor: 'pointer',
                display: 'inline-flex',
                alignItems: 'center',
                gap: 6,
                transition: 'all 0.15s ease'
              }}
              onMouseEnter={e => { e.currentTarget.style.background = '#fef2f2'; }}
              onMouseLeave={e => { e.currentTarget.style.background = '#ffffff'; }}
            >
              <Trash2 size={14} />
              <span>Delete Task</span>
            </button>
          )}
        </div>
      </div>

      {/* ── Main Task Card ── */}
      <div className="task-details-card">
        {/* Header line with Code, Category & Badges */}
        <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'flex-start', justifyContent: 'space-between', gap: 12 }}>
          <div style={{ minWidth: 0, flex: '1 1 200px' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 8, flexWrap: 'wrap' }}>
              <span style={{
                fontFamily: 'monospace',
                fontSize: 12,
                fontWeight: 700,
                color: BRAND,
                background: '#e0f2fe',
                padding: '3px 8px',
                borderRadius: 4,
                border: '1px solid #bae6fd'
              }}>
                {task.code || task.id}
              </span>
              <span style={{ color: '#cbd5e1' }}>•</span>
              <span style={{ fontSize: 12.5, fontWeight: 600, color: '#475569' }}>
                {task.taskType || 'General Task'}
              </span>
            </div>
            <h1 style={{ margin: 0, fontSize: 22, fontWeight: 800, color: '#0f172a', letterSpacing: '-0.02em', lineHeight: 1.3, wordBreak: 'break-word' }}>
              {task.title}
            </h1>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
            <PriorityBadge priority={task.priority} />
            <TaskStatusBadge status={task.status} />
          </div>
        </div>

        {/* Task Description */}
        {task.description && (
          <div style={{
            background: '#f8fafc',
            border: '1px solid #e2e8f0',
            borderRadius: 10,
            padding: '14px 16px',
            fontSize: 13,
            color: '#334155',
            lineHeight: 1.6,
            wordBreak: 'break-word'
          }}>
            {task.description}
          </div>
        )}

        {/* Deliverable Rule Banner with Clean Responsive Layout */}
        <div 
          className="task-deliverable-banner"
          style={{
            background: task.requiresAttachment ? '#fff1f2' : '#f8fafc',
            border: `1.5px solid ${task.requiresAttachment ? '#fecdd3' : '#e2e8f0'}`,
            borderRadius: 10,
            padding: '14px 16px',
            display: 'flex',
            alignItems: 'flex-start',
            justifyContent: 'space-between',
            flexWrap: 'wrap',
            gap: 12
          }}
        >
          <div style={{ display: 'flex', alignItems: 'flex-start', gap: 12, flex: '1 1 220px', minWidth: 0 }}>
            <div style={{
              width: 36, height: 36,
              borderRadius: 8,
              background: task.requiresAttachment ? '#ffe4e6' : '#e2e8f0',
              color: task.requiresAttachment ? '#e11d48' : '#64748b',
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              flexShrink: 0,
              marginTop: 2
            }}>
              <ShieldCheck size={20} />
            </div>
            <div style={{ minWidth: 0, flex: 1 }}>
              <div style={{ fontSize: 13, fontWeight: 700, color: task.requiresAttachment ? '#9f1239' : '#1e293b', wordBreak: 'break-word' }}>
                {task.requiresAttachment ? 'Compulsory Deliverable Rule Active' : 'Deliverable Proof Voluntary'}
              </div>
              <div style={{ fontSize: 12, color: task.requiresAttachment ? '#be123c' : '#64748b', marginTop: 3, lineHeight: 1.45, wordBreak: 'break-word' }}>
                {task.requiresAttachment 
                  ? 'Task requires mandatory upload of document/photo attachment before completion.' 
                  : 'Deliverable proof is optional for this operational workflow.'}
              </div>
            </div>
          </div>

          <span style={{
            padding: '4px 12px',
            borderRadius: 20,
            fontSize: 11,
            fontWeight: 800,
            letterSpacing: '0.04em',
            textTransform: 'uppercase',
            background: task.requiresAttachment ? '#e11d48' : '#e2e8f0',
            color: task.requiresAttachment ? '#ffffff' : '#475569',
            flexShrink: 0,
            alignSelf: 'flex-start'
          }}>
            {task.requiresAttachment ? 'Compulsory' : 'Optional'}
          </span>
        </div>
      </div>

      {/* ── Metadata Two-Column Grid ── */}
      <div className="task-details-grid">
        
        {/* Left Card: Assignment & Schedule */}
        <div className="task-details-section-card">
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 16 }}>
            <User size={16} color="#64748b" />
            <h3 style={{ margin: 0, fontSize: 12, fontWeight: 700, letterSpacing: '0.05em', textTransform: 'uppercase', color: '#64748b' }}>
              Assignment &amp; Schedule
            </h3>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: 12, fontSize: 12.5 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12, paddingBottom: 10, borderBottom: '1px solid #f1f5f9' }}>
              <span style={{ color: '#64748b', flexShrink: 0 }}>Assigned Doer:</span>
              <strong style={{ color: '#0f172a', textAlign: 'right', wordBreak: 'break-word' }}>{task.doerName || 'Unassigned'}</strong>
            </div>

            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12, paddingBottom: 10, borderBottom: '1px solid #f1f5f9' }}>
              <span style={{ color: '#64748b', flexShrink: 0 }}>Department:</span>
              <span style={{ fontWeight: 600, color: '#1e293b', textAlign: 'right', wordBreak: 'break-word' }}>{task.department || 'Operations'}</span>
            </div>

            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 12, paddingBottom: 10, borderBottom: '1px solid #f1f5f9' }}>
              <span style={{ color: '#64748b', flexShrink: 0 }}>Scheduled Due Date:</span>
              <div style={{ textAlign: 'right', wordBreak: 'break-word' }}>
                <strong style={{ color: task.isRevised ? '#d97706' : '#0284c7', display: 'block' }}>
                  {task.dueDate} {task.dueTime ? `at ${formatTime12(task.dueTime)}` : ''}
                </strong>

                {task.isRevised && (
                  <span style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: 3,
                    marginTop: 3,
                    padding: '2px 7px',
                    borderRadius: 4,
                    fontSize: 10.5,
                    fontWeight: 700,
                    background: '#fef3c7',
                    color: '#92400e',
                    border: '1px solid #fde68a'
                  }}>
                    <CalendarClock size={11} /> Revised #{task.revisionCount || 1}
                  </span>
                )}
              </div>
            </div>

            {/* Revision Remark in Assignment Card */}
            {(task.isRevised || latestRevisionRemark) && (
              <div style={{
                background: '#fffbeb',
                border: '1px solid #fde68a',
                borderRadius: 8,
                padding: '9px 12px',
                marginTop: 2,
                marginBottom: 2
              }}>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 5, marginBottom: 4 }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 5, fontSize: 11, fontWeight: 700, color: '#b45309' }}>
                    <RotateCcw size={12} />
                    <span>Revision #{task.revisionCount || 1} Remark / Reason:</span>
                  </div>
                  {latestRevisionDateFormatted && (
                    <span style={{ fontSize: 10.5, fontWeight: 700, color: '#92400e', background: '#fef3c7', border: '1px solid #fde68a', padding: '1px 6px', borderRadius: 4 }}>
                      {latestRevisionDateFormatted}
                    </span>
                  )}
                </div>
                <div style={{ fontSize: 12, color: '#92400e', fontWeight: 600, lineHeight: 1.45, wordBreak: 'break-word' }}>
                  "{latestRevisionRemark || 'Schedule revised by user'}"
                </div>
                {latestRevisionDateFormatted && (
                  <div style={{ fontSize: 11, color: '#a16207', display: 'flex', alignItems: 'center', gap: 4, marginTop: 5, paddingTop: 4, borderTop: '1px dashed #fde68a' }}>
                    <CalendarClock size={12} color="#b45309" />
                    <span>Revision Date &amp; Time: <strong>{latestRevisionDateFormatted}</strong></span>
                  </div>
                )}
              </div>
            )}

            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12, paddingBottom: 10, borderBottom: '1px solid #f1f5f9' }}>
              <span style={{ color: '#64748b', flexShrink: 0 }}>Recurrence Cadence:</span>
              <span style={{
                background: '#f1f5f9',
                color: '#334155',
                padding: '2px 8px',
                borderRadius: 4,
                fontWeight: 600,
                fontSize: 11.5,
                textAlign: 'right'
              }}>
                {task.frequency || 'Once'}
              </span>
            </div>

            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12 }}>
              <span style={{ color: '#64748b', flexShrink: 0 }}>SLA Resolution Window:</span>
              <span style={{ fontWeight: 600, color: '#1e293b', textAlign: 'right' }}>{task.slaHours || 24} Hours</span>
            </div>
          </div>
        </div>

        {/* Right Card: SLA Score Outcome */}
        <div className="task-details-section-card">
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 16 }}>
            <Award size={16} color="#64748b" />
            <h3 style={{ margin: 0, fontSize: 12, fontWeight: 700, letterSpacing: '0.05em', textTransform: 'uppercase', color: '#64748b' }}>
              SLA Score Outcome
            </h3>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: 12, fontSize: 12.5 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12, paddingBottom: 10, borderBottom: '1px solid #f1f5f9' }}>
              <span style={{ color: '#64748b', flexShrink: 0 }}>Current Status:</span>
              <strong style={{ color: '#0f172a', textAlign: 'right' }}>{task.status}</strong>
            </div>

            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12, paddingBottom: 10, borderBottom: '1px solid #f1f5f9' }}>
              <span style={{ color: '#64748b', flexShrink: 0 }}>Completion Date:</span>
              <span style={{ fontWeight: 600, color: '#1e293b', textAlign: 'right', wordBreak: 'break-word' }}>
                {task.completedAt || (task.status === 'Completed' ? 'Completed' : 'Pending')}
              </span>
            </div>

            {/* Clean Completion Notes Styling */}
            {task.completionNotes && (
              <div style={{ marginTop: 4 }}>
                <div style={{ fontSize: 11.5, fontWeight: 600, color: '#64748b', marginBottom: 6 }}>
                  Completion Notes:
                </div>
                <div style={{
                  background: '#f8fafc',
                  border: '1px solid #e2e8f0',
                  borderRadius: 8,
                  padding: '10px 14px',
                  fontSize: 12.5,
                  color: '#334155',
                  display: 'flex',
                  alignItems: 'flex-start',
                  gap: 8,
                  wordBreak: 'break-word'
                }}>
                  <MessageSquareQuote size={16} color="#94a3b8" style={{ flexShrink: 0, marginTop: 2 }} />
                  <span>"{task.completionNotes}"</span>
                </div>
              </div>
            )}

            {/* Revision Remarks in Outcome Card */}
            {(task.isRevised || latestRevisionRemark) && (
              <div style={{ marginTop: 4 }}>
                <div style={{ fontSize: 11.5, fontWeight: 600, color: '#b45309', marginBottom: 6, display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 5 }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 5 }}>
                    <RotateCcw size={12} color="#b45309" />
                    <span>Latest Revision Remark:</span>
                  </div>
                  {latestRevisionDateFormatted && (
                    <span style={{ fontSize: 10.5, fontWeight: 700, color: '#92400e', background: '#fef3c7', border: '1px solid #fde68a', padding: '1px 6px', borderRadius: 4 }}>
                      {latestRevisionDateFormatted}
                    </span>
                  )}
                </div>
                <div style={{
                  background: '#fffbeb',
                  border: '1px solid #fde68a',
                  borderRadius: 8,
                  padding: '10px 14px',
                  fontSize: 12.5,
                  color: '#92400e',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: 6,
                  wordBreak: 'break-word'
                }}>
                  <div style={{ display: 'flex', alignItems: 'flex-start', gap: 8 }}>
                    <MessageSquareQuote size={16} color="#d97706" style={{ flexShrink: 0, marginTop: 2 }} />
                    <span style={{ fontWeight: 600 }}>"{latestRevisionRemark || 'Schedule revised by user'}"</span>
                  </div>
                  {latestRevisionDateFormatted && (
                    <div style={{ fontSize: 11, color: '#a16207', display: 'flex', alignItems: 'center', gap: 5, borderTop: '1px dashed #fde68a', paddingTop: 6, marginTop: 2 }}>
                      <CalendarClock size={13} color="#d97706" />
                      <span>Revision Date &amp; Time: <strong>{latestRevisionDateFormatted}</strong></span>
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>
        </div>

      </div>

      {/* ── Schedule Revision Log ── */}
      {(task.isRevised || revisionItems.length > 0) && (
        <div className="task-details-section-card">
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 14 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <RotateCcw size={16} color="#b45309" />
              <h3 style={{ margin: 0, fontSize: 12, fontWeight: 700, letterSpacing: '0.05em', textTransform: 'uppercase', color: '#b45309' }}>
                Schedule Revision Log ({revisionItems.length || task.revisionCount || 1})
              </h3>
            </div>
            <span style={{ fontSize: 11.5, fontWeight: 700, color: '#92400e', background: '#fef3c7', border: '1px solid #fde68a', padding: '3px 9px', borderRadius: 6 }}>
              Total Revisions: {task.revisionCount || revisionItems.length || 1}
            </span>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            {revisionItems.map((rev, idx) => {
              const revDateFormatted = formatRevisionDateTime(rev.revisedAt || task.updatedAt || task.revisedDate);
              return (
                <div
                  key={idx}
                  style={{
                    background: '#fffbeb',
                    border: '1px solid #fde68a',
                    borderRadius: 8,
                    padding: '12px 16px',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: 8
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 8 }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 7 }}>
                      <span style={{
                        background: '#fef3c7',
                        color: '#92400e',
                        border: '1px solid #fde68a',
                        fontWeight: 700,
                        fontSize: 11.5,
                        padding: '2px 8px',
                        borderRadius: 5
                      }}>
                        Revision #{rev.revisionNumber || (revisionItems.length - idx)}
                      </span>
                      {rev.revisedBy && (
                        <span style={{ fontSize: 11.5, color: '#64748b' }}>
                          by <strong style={{ color: '#334155' }}>{rev.revisedBy}</strong>
                        </span>
                      )}
                    </div>
                    {revDateFormatted && (
                      <div style={{ display: 'flex', alignItems: 'center', gap: 4, fontSize: 11.5, fontWeight: 600, color: '#92400e', background: '#fef3c7', padding: '3px 8px', borderRadius: 5 }}>
                        <CalendarClock size={13} color="#b45309" />
                        <span>Revision Date &amp; Time: <strong>{revDateFormatted}</strong></span>
                      </div>
                    )}
                  </div>

                  <div style={{ fontSize: 12.5, color: '#78350f', fontWeight: 600, display: 'flex', alignItems: 'flex-start', gap: 7 }}>
                    <MessageSquareQuote size={15} color="#d97706" style={{ flexShrink: 0, marginTop: 2 }} />
                    <span>Reason: "{rev.reason || 'Schedule revised by user'}"</span>
                  </div>

                  {(rev.previousDate || rev.newDate) && (
                    <div style={{ fontSize: 11.5, color: '#92400e', display: 'flex', alignItems: 'center', gap: 6, paddingTop: 4, borderTop: '1px dashed #fde68a' }}>
                      <ArrowRight size={13} color="#b45309" />
                      <span>
                        Rescheduled: {rev.previousDate ? <span style={{ textDecoration: 'line-through', opacity: 0.75 }}>{rev.previousDate}</span> : null}
                        {rev.previousDate && rev.newDate ? ' ➔ ' : null}
                        <strong>{rev.newDate || task.dueDate} {rev.newTime ? `at ${formatTime12(rev.newTime)}` : ''}</strong>
                      </span>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* ── Deliverables Checklist (if applicable) ── */}
      {task.deliverables && task.deliverables.length > 0 && (
        <div className="task-details-section-card">
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 14 }}>
            <FileText size={16} color="#64748b" />
            <h3 style={{ margin: 0, fontSize: 12, fontWeight: 700, letterSpacing: '0.05em', textTransform: 'uppercase', color: '#64748b' }}>
              Compulsory Deliverable Checklist
            </h3>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 260px), 1fr))', gap: 10 }}>
            {task.deliverables.map((item, idx) => (
              <div
                key={idx}
                style={{
                  background: '#f8fafc',
                  border: '1px solid #e2e8f0',
                  borderRadius: 8,
                  padding: '10px 14px',
                  display: 'flex',
                  alignItems: 'center',
                  gap: 10,
                  fontSize: 12.5,
                  fontWeight: 600,
                  color: '#1e293b',
                  wordBreak: 'break-word'
                }}
              >
                <CheckCircle2 size={16} color={isCompleted ? '#059669' : '#94a3b8'} style={{ flexShrink: 0 }} />
                <span>{item}</span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* ── Deliverable Attachments ── */}
      <div className="task-details-section-card">
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 14 }}>
          <Paperclip size={16} color="#64748b" />
          <h3 style={{ margin: 0, fontSize: 12, fontWeight: 700, letterSpacing: '0.05em', textTransform: 'uppercase', color: '#64748b' }}>
            Deliverable Files &amp; Proof Attachments ({allAttachments.length})
          </h3>
        </div>

        {allAttachments.length > 0 ? (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            {allAttachments.map((att, idx) => {
              const fileName = att.originalName || att.name || att.fileName || att.originalname || 'Proof Document';
              const fileExt = fileName.includes('.') ? fileName.split('.').pop().toLowerCase() : (att.fileType || 'file');
              const isImage = ['jpg','jpeg','png','gif','webp','svg'].includes(fileExt);
              const isPdf   = fileExt === 'pdf';
              const rawSize = att.fileSize || att.size;
              const fileSize = rawSize ? (rawSize > 1048576 ? `${(rawSize / 1048576).toFixed(2)} MB` : `${(rawSize / 1024).toFixed(1)} KB`) : null;
              const rawUrl  = att.fileUrl || att.url || att.secure_url || att.path || null;
              const backendBase = import.meta.env.VITE_BACKEND_URL || '';
              const fileUrl = rawUrl ? (rawUrl.startsWith('http') ? rawUrl : `${backendBase}${rawUrl.startsWith('/') ? '' : '/'}${rawUrl}`) : null;
              const isCloud = att.publicId || (fileUrl && fileUrl.includes('cloudinary'));

              const handleDownload = async () => {
                if (fileUrl) {
                  try {
                    const resp = await fetch(fileUrl);
                    if (resp.ok) {
                      const blob = await resp.blob();
                      const blobUrl = URL.createObjectURL(blob);
                      const a = document.createElement('a');
                      a.href = blobUrl;
                      a.download = fileName;
                      document.body.appendChild(a);
                      a.click();
                      document.body.removeChild(a);
                      setTimeout(() => URL.revokeObjectURL(blobUrl), 10000);
                      return;
                    }
                  } catch (e) {
                    // Fall back to direct link download if fetch fails
                  }
                  const a = document.createElement('a');
                  a.href = fileUrl;
                  a.download = fileName;
                  a.target = '_blank';
                  a.rel = 'noopener noreferrer';
                  document.body.appendChild(a);
                  a.click();
                  document.body.removeChild(a);
                } else if (att.file instanceof File || att.file instanceof Blob) {
                  const blobUrl = URL.createObjectURL(att.file);
                  const a = document.createElement('a');
                  a.href = blobUrl;
                  a.download = fileName;
                  document.body.appendChild(a);
                  a.click();
                  document.body.removeChild(a);
                  setTimeout(() => URL.revokeObjectURL(blobUrl), 10000);
                } else if (task?.proofFile instanceof File || task?.proofFile instanceof Blob) {
                  const blobUrl = URL.createObjectURL(task.proofFile);
                  const a = document.createElement('a');
                  a.href = blobUrl;
                  a.download = fileName;
                  document.body.appendChild(a);
                  a.click();
                  document.body.removeChild(a);
                  setTimeout(() => URL.revokeObjectURL(blobUrl), 10000);
                } else {
                  addToast?.(`Attachment: ${fileName}`, 'info');
                }
              };

              return (
                <div
                  key={idx}
                  className="task-attachment-card"
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: 14,
                    padding: '12px 16px',
                    background: '#f0f9ff',
                    border: '1px solid #bae6fd',
                    borderRadius: 10,
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: 10, minWidth: 0, flex: '1 1 auto' }}>
                    <div style={{
                      width: 38, height: 38,
                      borderRadius: 8,
                      background: isPdf ? '#fee2e2' : isImage ? '#dcfce7' : '#e0f2fe',
                      display: 'flex', alignItems: 'center', justifyContent: 'center',
                      flexShrink: 0
                    }}>
                      {isPdf ? <FileCheck size={20} color="#dc2626" /> :
                       isImage ? <FileImage size={20} color="#16a34a" /> :
                       <FileText size={20} color="#0284c7" />}
                    </div>
                    <div style={{ minWidth: 0, flex: 1 }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
                        <div style={{ fontSize: 13.5, fontWeight: 700, color: '#0369a1', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', maxWidth: '100%' }}>
                          {fileName}
                        </div>
                        {isCloud && (
                          <span style={{
                            fontSize: 10,
                            fontWeight: 700,
                            color: '#0284c7',
                            backgroundColor: '#e0f2fe',
                            border: '1px solid #bae6fd',
                            padding: '1px 6px',
                            borderRadius: 4,
                            textTransform: 'uppercase',
                            letterSpacing: '0.04em'
                          }}>
                            Cloud
                          </span>
                        )}
                      </div>
                      <div style={{ fontSize: 11.5, color: '#64748b', marginTop: 2, display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
                        {fileSize && <span>{fileSize}</span>}
                        {fileSize && <span>•</span>}
                        <span style={{ textTransform: 'uppercase', fontWeight: 600 }}>{fileExt}</span>
                        {att.uploadedAt && (
                          <>
                            <span>•</span>
                            <span>{new Date(att.uploadedAt).toLocaleDateString('en-GB')}</span>
                          </>
                        )}
                      </div>
                    </div>
                  </div>

                  <div className="task-attachment-actions" style={{ display: 'flex', gap: 8, flexShrink: 0 }}>
                    {fileUrl && (
                      <a
                        href={fileUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        style={{
                          background: '#ffffff',
                          border: '1px solid #bae6fd',
                          borderRadius: 6,
                          padding: '6px 12px',
                          color: '#0284c7',
                          cursor: 'pointer',
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: 5,
                          fontSize: 12,
                          fontWeight: 700,
                          textDecoration: 'none',
                          transition: 'all 0.15s ease'
                        }}
                      >
                        <Eye size={13} />
                        <span>View</span>
                      </a>
                    )}
                    <button
                      type="button"
                      onClick={handleDownload}
                      style={{
                        background: fileUrl ? '#0284c7' : '#f1f5f9',
                        border: 'none',
                        borderRadius: 6,
                        padding: '6px 12px',
                        color: fileUrl ? '#ffffff' : '#64748b',
                        cursor: 'pointer',
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: 5,
                        fontSize: 12,
                        fontWeight: 700,
                        fontFamily: 'inherit',
                        transition: 'all 0.15s ease'
                      }}
                    >
                      <Download size={13} />
                      <span>Download</span>
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        ) : (
          <p style={{ margin: 0, fontSize: 12.5, color: '#94a3b8', fontStyle: 'italic' }}>
            No file attachments uploaded for this task yet.
          </p>
        )}
      </div>

      {/* Completion Modal */}
      {isCompleteModalOpen && (
        <CompleteTaskModal
          isOpen={isCompleteModalOpen}
          task={task}
          onClose={() => setIsCompleteModalOpen(false)}
          onComplete={handleCompleteSubmit}
        />
      )}

      {/* Revise Task Modal */}
      {isReviseModalOpen && (
        <ReviseTaskModal
          isOpen={isReviseModalOpen}
          onClose={() => setIsReviseModalOpen(false)}
          task={task}
          onRevise={handleReviseSubmit}
        />
      )}

      {/* Edit Task Modal */}
      {isEditModalOpen && (
        <EditTaskModal
          isOpen={isEditModalOpen}
          onClose={() => setIsEditModalOpen(false)}
          task={task}
          onSave={handleEditSubmit}
        />
      )}

      {/* Delete Confirmation Modal */}
      {isDeleteModalOpen && (
        <DeleteConfirmationModal
          isOpen={isDeleteModalOpen}
          onClose={() => setIsDeleteModalOpen(false)}
          task={task}
          onConfirm={handleDeleteSubmit}
        />
      )}
    </div>
  );
};
