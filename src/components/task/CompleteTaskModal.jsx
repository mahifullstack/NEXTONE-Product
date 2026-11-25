import React, { useState, useRef, useEffect } from 'react';
import {
  Check, X, UploadCloud, FileText, Trash2, Calendar, AlertCircle,
  Camera, FlipHorizontal, Eye, CheckCircle2, Loader2, RefreshCw, Paperclip,
  AlertTriangle, Image as ImageIcon
} from 'lucide-react';
import { calculateScoreDelta, getScoreConfig } from '../../utils/score.js';
import { taskApi, BACKEND_URL } from '../../utils/api.js';
import { useTaskContext } from '../../context/TaskContext.jsx';

export const CompleteTaskModal = ({ isOpen, onClose, task, onComplete }) => {
  const { completeTask, currentUser, addToast } = useTaskContext?.() || {};

  // Automatic completion date (today's actual date - no manual selection allowed)
  const getTodayDateString = () => {
    const d = new Date();
    const year = d.getFullYear();
    const month = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
  };

  const completionDate = getTodayDateString();
  const [completionNotes, setCompletionNotes] = useState('');
  const [proofMethod, setProofMethod] = useState('file'); // 'file' | 'camera'
  const [proofFile, setProofFile] = useState(null);
  const [proofSource, setProofSource] = useState(null); // 'file' | 'camera'
  const [previewUrl, setPreviewUrl] = useState(null);
  const [error, setError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isDragOver, setIsDragOver] = useState(false);

  // Camera state
  const [isCameraActive, setIsCameraActive] = useState(false);
  const [cameraFacingMode, setCameraFacingMode] = useState('environment'); // 'environment' | 'user'
  const [flashEffect, setFlashEffect] = useState(false);
  const [isCameraLoading, setIsCameraLoading] = useState(false);
  const [cameraNotice, setCameraNotice] = useState(null);

  // Live Cloud Upload state
  const [uploadStatus, setUploadStatus] = useState(null); // 'uploading' | 'success' | 'error' | null
  const [uploadedData, setUploadedData] = useState(null);

  // Lightbox full image preview
  const [isPreviewModalOpen, setIsPreviewModalOpen] = useState(false);

  // Refs
  const videoRef = useRef(null);
  const canvasRef = useRef(null);
  const streamRef = useRef(null);
  const fileInputRef = useRef(null);
  const cameraFallbackInputRef = useRef(null);

  // ── Camera Control Functions ───────────────────────────────────────────────
  const stopCamera = () => {
    if (streamRef.current) {
      try {
        streamRef.current.getTracks().forEach(track => track.stop());
      } catch (e) {
        console.warn('Track stop notice:', e);
      }
      streamRef.current = null;
    }
    setIsCameraActive(false);
    setIsCameraLoading(false);
  };

  // Cleanup camera stream, blob URLs, and reset state on modal close
  useEffect(() => {
    if (!isOpen) {
      stopCamera();
      if (previewUrl && previewUrl.startsWith('blob:')) {
        URL.revokeObjectURL(previewUrl);
      }
      setProofMethod('file');
      setProofFile(null);
      setPreviewUrl(null);
      setProofSource(null);
      setUploadedData(null);
      setUploadStatus(null);
      setError('');
      setCompletionNotes('');
    }
    return () => {
      stopCamera();
      if (previewUrl && previewUrl.startsWith('blob:')) {
        URL.revokeObjectURL(previewUrl);
      }
    };
  }, [isOpen]);

  if (!isOpen || !task) return null;

  const isAttachmentCompulsory =
    task.attachmentRule === 'compulsory' ||
    task.attachmentRule === 'Compulsory' ||
    task.requiresAttachment === true ||
    (typeof task.attachmentRule === 'string' && task.attachmentRule.toLowerCase() === 'compulsory');

  const getDueDateString = (dueDateVal) => {
    if (!dueDateVal) return completionDate;
    if (typeof dueDateVal === 'string') {
      if (dueDateVal.includes('T')) return dueDateVal.split('T')[0];
      if (dueDateVal.includes(' ')) return dueDateVal.split(' ')[0];
      return dueDateVal;
    }
    try {
      const d = new Date(dueDateVal);
      if (!isNaN(d.getTime())) {
        const year = d.getFullYear();
        const month = String(d.getMonth() + 1).padStart(2, '0');
        const day = String(d.getDate()).padStart(2, '0');
        return `${year}-${month}-${day}`;
      }
    } catch {}
    return completionDate;
  };

  const dueDateStr = getDueDateString(task.dueDate);
  const compMidnight = new Date(completionDate + 'T00:00:00');
  const dueMidnight = new Date(dueDateStr + 'T00:00:00');
  const diffMs = compMidnight.getTime() - dueMidnight.getTime();
  const daysDiff = Math.floor(diffMs / 86400000);
  const status = daysDiff > 2 ? 'delayed' : daysDiff > 0 ? 'late' : 'onTime';
  const delta = calculateScoreDelta(status);
  const cfg = getScoreConfig ? getScoreConfig(status) : { label: status };
  const isOnTime = delta >= 0;

  const startCamera = async (facing = cameraFacingMode) => {
    setError('');
    setCameraNotice(null);
    setIsCameraLoading(true);

    if (streamRef.current) {
      try {
        streamRef.current.getTracks().forEach(track => track.stop());
      } catch (e) {}
      streamRef.current = null;
    }

    try {
      if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
        throw new Error('getUserMedia not supported on this device/browser');
      }

      let stream = null;
      try {
        stream = await navigator.mediaDevices.getUserMedia({
          video: facing ? { facingMode: { ideal: facing } } : true,
          audio: false
        });
      } catch (err1) {
        // Fallback to basic video constraint (e.g. for desktop/laptop webcams)
        stream = await navigator.mediaDevices.getUserMedia({ video: true, audio: false });
      }

      streamRef.current = stream;
      setIsCameraActive(true);
      setIsCameraLoading(false);

      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        videoRef.current.play().catch(e => console.warn('Video play notice:', e));
      }
    } catch (err) {
      setIsCameraLoading(false);
      setIsCameraActive(false);

      const isPermissionDenied =
        err?.name === 'NotAllowedError' ||
        err?.name === 'PermissionDeniedError' ||
        (typeof err?.message === 'string' && err.message.toLowerCase().includes('denied'));

      if (isPermissionDenied) {
        setCameraNotice('Camera access is blocked by your browser. Click the lock/tune icon in your address bar (next to localhost), change Camera to "Allow", then click Retry.');
      } else {
        setCameraNotice('Camera could not be accessed. You can upload a proof file directly.');
      }

      // On mobile devices, fallback to native camera picker
      const isMobile = /Android|iPhone|iPad|iPod/i.test(navigator.userAgent);
      if (isMobile && cameraFallbackInputRef.current) {
        cameraFallbackInputRef.current.value = '';
        cameraFallbackInputRef.current.click();
      }
    }
  };

  // Sync stream to video element whenever camera becomes active
  useEffect(() => {
    if (isCameraActive && videoRef.current && streamRef.current) {
      if (videoRef.current.srcObject !== streamRef.current) {
        videoRef.current.srcObject = streamRef.current;
        videoRef.current.play().catch(e => console.warn('Video play sync notice:', e));
      }
    }
  }, [isCameraActive]);


  const toggleCameraFacing = () => {
    const nextFacing = cameraFacingMode === 'environment' ? 'user' : 'environment';
    setCameraFacingMode(nextFacing);
    startCamera(nextFacing);
  };

  const capturePhoto = () => {
    if (!videoRef.current) return;
    const video = videoRef.current;
    const canvas = canvasRef.current || document.createElement('canvas');

    const width = video.videoWidth || 1280;
    const height = video.videoHeight || 720;
    canvas.width = width;
    canvas.height = height;

    const ctx = canvas.getContext('2d');
    if (cameraFacingMode === 'user') {
      ctx.translate(width, 0);
      ctx.scale(-1, 1);
    }
    ctx.drawImage(video, 0, 0, width, height);

    // Camera flash effect
    setFlashEffect(true);
    setTimeout(() => setFlashEffect(false), 120);

    canvas.toBlob((blob) => {
      if (!blob) return;
      const timestamp = new Date().toISOString().replace(/[-:T.]/g, '').slice(0, 14);
      const photoFile = new File([blob], `proof_camera_${timestamp}.jpg`, { type: 'image/jpeg' });

      // Clean up camera hardware
      stopCamera();

      // Revoke any previous preview blob URL
      if (previewUrl && previewUrl.startsWith('blob:')) {
        URL.revokeObjectURL(previewUrl);
      }

      const localBlobUrl = URL.createObjectURL(blob);
      setProofFile(photoFile);
      setProofSource('camera');
      setProofMethod('camera');
      setPreviewUrl(localBlobUrl);
      setError('');

      // Auto upload to live backend
      uploadFileToBackend(photoFile);
    }, 'image/jpeg', 0.92);
  };

  // ── File Management & Upload ───────────────────────────────────────────────
  const uploadFileToBackend = async (file) => {
    setUploadStatus('uploading');
    try {
      const uploadRes = await taskApi.uploadTaskFile(file);
      const uUrl =
        uploadRes?.data?.fileUrl ||
        uploadRes?.data?.url ||
        uploadRes?.data?.secure_url ||
        uploadRes?.fileUrl ||
        uploadRes?.url ||
        uploadRes?.secure_url ||
        uploadRes?.data?.path ||
        uploadRes?.path ||
        '';
      const pubId = uploadRes?.data?.publicId || uploadRes?.publicId || null;
      const fName = uploadRes?.data?.originalName || uploadRes?.data?.fileName || uploadRes?.originalName || file.name;
      const fSize = uploadRes?.data?.fileSize || uploadRes?.data?.size || uploadRes?.fileSize || file.size;
      const fType = uploadRes?.data?.fileType || uploadRes?.data?.mimetype || (file.name.includes('.') ? file.name.split('.').pop() : 'jpg');

      setUploadedData({
        fileUrl: uUrl,
        publicId: pubId,
        originalName: fName,
        fileSize: fSize,
        fileType: fType
      });
      setUploadStatus('success');
    } catch (err) {
      console.warn('Background upload note:', err?.message || err);
      setUploadStatus('error');
    }
  };

  const handleDirectFile = (file, source = 'file') => {
    if (!file) return;
    if (file.size > 10 * 1024 * 1024) {
      setError('File exceeds 10MB limit. Please upload a smaller file.');
      return;
    }

    if (previewUrl && previewUrl.startsWith('blob:')) {
      URL.revokeObjectURL(previewUrl);
    }

    setProofFile(file);
    setProofSource(source);
    setProofMethod(source);
    setError('');

    if (file.type && file.type.startsWith('image/')) {
      setPreviewUrl(URL.createObjectURL(file));
    } else {
      setPreviewUrl(null);
    }

    uploadFileToBackend(file);
  };

  const handleFileChange = (e, source = 'file') => {
    const file = e.target.files?.[0];
    if (file) {
      handleDirectFile(file, source);
    }
  };

  const handleProofMethodChange = (method) => {
    setError('');
    setCameraNotice(null);
    setProofMethod(method);

    if (method === 'camera') {
      if (proofFile && proofSource !== 'camera') {
        handleRemoveFile();
      }
      startCamera('environment');
    } else if (method === 'file') {
      stopCamera();
      if (proofFile && proofSource !== 'file') {
        handleRemoveFile();
      }
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
        fileInputRef.current.click();
      }
    } else {
      stopCamera();
      handleRemoveFile();
    }
  };

  const handleFileClick = (e) => {
    e?.preventDefault?.();
    e?.stopPropagation?.();
    stopCamera();
    setError('');
    setCameraNotice(null);
    setProofMethod('file');
    if (proofFile && proofSource !== 'file') {
      handleRemoveFile();
    }
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
      fileInputRef.current.click();
    }
  };

  const handleCameraClick = (e) => {
    e?.preventDefault?.();
    e?.stopPropagation?.();
    setError('');
    setCameraNotice(null);
    setProofMethod('camera');
    if (proofFile && proofSource !== 'camera') {
      handleRemoveFile();
    }

    // Directly open live camera viewfinder
    startCamera(cameraFacingMode || 'environment');
  };

  const handleRemoveFile = () => {
    stopCamera();
    if (previewUrl && previewUrl.startsWith('blob:')) {
      URL.revokeObjectURL(previewUrl);
    }
    setProofFile(null);
    setPreviewUrl(null);
    setProofSource(null);
    setUploadedData(null);
    setUploadStatus(null);
    if (fileInputRef.current) fileInputRef.current.value = '';
    if (cameraFallbackInputRef.current) cameraFallbackInputRef.current.value = '';
  };

  // ── Submit Handling ────────────────────────────────────────────────────────
  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    const userPerms = Array.isArray(currentUser?.permissions)
      ? currentUser.permissions
      : (Array.isArray(currentUser?.permissionsList) ? currentUser.permissionsList : []);
    const hasCustomPerms = userPerms.length > 0;
    const isSuperAdmin = currentUser?.role === 'super_admin' || currentUser?.backendRole === 'super_admin';
    const isOwner = currentUser?.isCompanyOwner || currentUser?.isCompanyAccount || currentUser?.role === 'owner';
    const isUnrestrictedAdmin = isSuperAdmin || isOwner;
    const canCompleteTask = isUnrestrictedAdmin || (hasCustomPerms ? userPerms.includes('complete_task') : true);

    if (!canCompleteTask) {
      setError('Access Denied: You do not have permission to complete tasks. Please contact your administrator.');
      if (typeof addToast === 'function') {
        addToast('Access Denied: You do not have permission to complete tasks. Please contact your administrator.', 'error');
      }
      return;
    }

    if (!completionNotes.trim()) {
      setError('Please provide completion remarks.');
      return;
    }

    if (isAttachmentCompulsory && !proofFile && (!task.attachments || task.attachments.length === 0)) {
      setError('Proof attachment is required to complete this task.');
      return;
    }

    setIsSubmitting(true);
    try {
      let payload;
      if (proofFile) {
        let uploadedUrl = uploadedData?.fileUrl || '';
        let uploadedPublicId = uploadedData?.publicId || null;
        let fileName = uploadedData?.originalName || proofFile.name;
        let fileSize = uploadedData?.fileSize || proofFile.size;
        let fileType = uploadedData?.fileType || (proofFile.name.includes('.') ? proofFile.name.split('.').pop() : 'jpg');

        // If background upload hasn't finished or had failed, upload synchronously
        if (!uploadedUrl) {
          try {
            const uploadRes = await taskApi.uploadTaskFile(proofFile);
            uploadedUrl = uploadRes?.data?.fileUrl || uploadRes?.fileUrl || uploadRes?.url || '';
            uploadedPublicId = uploadRes?.data?.publicId || uploadRes?.publicId || null;
            fileName = uploadRes?.data?.originalName || proofFile.name;
            fileSize = uploadRes?.data?.fileSize || proofFile.size;
            fileType = uploadRes?.data?.fileType || (proofFile.name.includes('.') ? proofFile.name.split('.').pop() : 'jpg');
          } catch (uploadErr) {
            console.warn('Backend upload notice on submit:', uploadErr.message);
          }
        }

        // Format full URL if relative path
        const fullFileUrl = uploadedUrl
          ? (uploadedUrl.startsWith('http') ? uploadedUrl : `${BACKEND_URL}${uploadedUrl.startsWith('/') ? '' : '/'}${uploadedUrl}`)
          : '';

        payload = {
          taskId: task.id || task._id,
          completionDate,
          completionNotes,
          remarks: completionNotes,
          completionRemarks: completionNotes,
          proofFile,
          proofFileName: fileName,
          proofFileUrl: fullFileUrl || uploadedUrl,
          fileUrl: fullFileUrl || uploadedUrl,
          publicId: uploadedPublicId,
          attachments: [{
            name: fileName,
            originalName: fileName,
            size: fileSize,
            fileSize: fileSize,
            type: fileType,
            fileType: fileType,
            fileUrl: fullFileUrl || uploadedUrl,
            url: fullFileUrl || uploadedUrl,
            publicId: uploadedPublicId
          }],
          scoreDelta: delta,
          scoreStatus: status,
          isOnTime: status === 'onTime',
          isDelayed: status === 'delayed' || status === 'late'
        };
      } else {
        payload = {
          taskId: task.id || task._id,
          completionDate,
          completionNotes,
          remarks: completionNotes,
          completionRemarks: completionNotes,
          scoreDelta: delta,
          scoreStatus: status,
          isOnTime: status === 'onTime',
          isDelayed: status === 'delayed' || status === 'late'
        };
      }

      if (typeof onComplete === 'function') {
        await onComplete(payload);
      } else if (typeof completeTask === 'function') {
        await completeTask(task.id || task._id, payload);
      }
      onClose();
    } catch (err) {
      setError(err?.message || 'Failed to complete task. Please try again.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const taskCode = task.code || task.id?.slice(-6) || 'TASK';
  const taskTitle = task.title || task.taskTitle || 'Untitled Task';
  const taskPriority = task.priority || 'Medium';

  return (
    <>
      <div
        style={{
          position: 'fixed',
          inset: 0,
          backgroundColor: 'rgba(15, 23, 42, 0.55)',
          backdropFilter: 'blur(4px)',
          zIndex: 9999,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          padding: 16
        }}
        onClick={() => {
          stopCamera();
          onClose();
        }}
      >
        <div
          style={{
            backgroundColor: '#ffffff',
            borderRadius: 16,
            width: '100%',
            maxWidth: isCameraActive ? 520 : 490,
            boxShadow: '0 25px 50px -12px rgba(15, 23, 42, 0.25), 0 0 0 1px rgba(15, 23, 42, 0.08)',
            overflow: 'hidden',
            display: 'flex',
            flexDirection: 'column',
            maxHeight: '94vh',
            transition: 'max-width 0.2s ease'
          }}
          onClick={(e) => e.stopPropagation()}
        >
          {/* Header */}
          <div
            style={{
              padding: '16px 20px',
              borderBottom: '1px solid #f1f5f9',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              background: '#ffffff'
            }}
          >
            <div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <h3 style={{ margin: 0, fontSize: 16, fontWeight: 700, color: '#0f172a' }}>
                  Complete Task
                </h3>
                <span
                  style={{
                    fontSize: 11,
                    fontWeight: 700,
                    color: '#2563eb',
                    backgroundColor: '#eff6ff',
                    border: '1px solid #bfdbfe',
                    padding: '2px 7px',
                    borderRadius: 6
                  }}
                >
                  {taskCode}
                </span>
              </div>
              <p style={{ margin: '3px 0 0', fontSize: 12, color: '#64748b' }}>
                Confirm deliverables and mark this task as completed
              </p>
            </div>

            <button
              type="button"
              onClick={() => {
                stopCamera();
                onClose();
              }}
              style={{
                background: '#f1f5f9',
                border: 'none',
                color: '#64748b',
                cursor: 'pointer',
                padding: 6,
                borderRadius: 8,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                transition: 'all 0.15s ease'
              }}
              onMouseEnter={e => { e.currentTarget.style.background = '#e2e8f0'; e.currentTarget.style.color = '#0f172a'; }}
              onMouseLeave={e => { e.currentTarget.style.background = '#f1f5f9'; e.currentTarget.style.color = '#64748b'; }}
            >
              <X size={17} />
            </button>
          </div>

          {/* Scrollable Container */}
          <div style={{ overflowY: 'auto', flex: 1 }}>
            {/* Task Summary Banner */}
            <div
              style={{
                margin: '14px 20px 0',
                padding: '12px 14px',
                backgroundColor: '#f8fafc',
                border: '1px solid #e2e8f0',
                borderRadius: 10
              }}
            >
              <div style={{ fontSize: 13.5, fontWeight: 600, color: '#1e293b', lineHeight: 1.4 }}>
                {taskTitle}
              </div>
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: 12,
                  marginTop: 6,
                  fontSize: 12,
                  color: '#64748b',
                  flexWrap: 'wrap'
                }}
              >
                <span>
                  Due: <strong style={{ color: '#334155' }}>{task.dueDate ? new Date(task.dueDate).toLocaleDateString('en-GB') : 'N/A'}</strong>
                </span>
                <span>•</span>
                <span>
                  Priority: <strong style={{ color: taskPriority.toLowerCase() === 'high' || taskPriority.toLowerCase() === 'urgent' ? '#dc2626' : '#2563eb', textTransform: 'capitalize' }}>{taskPriority}</strong>
                </span>
                <span>•</span>
                <span style={{ color: isAttachmentCompulsory ? '#dc2626' : '#64748b', fontWeight: isAttachmentCompulsory ? 700 : 500 }}>
                  {isAttachmentCompulsory ? '★ Proof Required' : 'Proof Optional'}
                </span>
              </div>
            </div>

            {/* Form Body */}
            <form id="complete-task-form" onSubmit={handleSubmit}>
              <div style={{ padding: '16px 20px', display: 'flex', flexDirection: 'column', gap: 14 }}>
                {error && (
                  <div
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: 8,
                      padding: '9px 12px',
                      backgroundColor: '#fef2f2',
                      border: '1px solid #fecaca',
                      borderRadius: 8,
                      color: '#b91c1c',
                      fontSize: 12,
                      fontWeight: 500
                    }}
                  >
                    <AlertCircle size={15} style={{ flexShrink: 0 }} />
                    <span>{error}</span>
                  </div>
                )}

                {/* Date & SLA Outcome Row */}
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
                  <div>
                    <label
                      style={{
                        display: 'block',
                        fontSize: 12,
                        fontWeight: 600,
                        color: '#334155',
                        marginBottom: 5
                      }}
                    >
                      Completion Date
                    </label>
                    <div
                      style={{
                        height: 37,
                        boxSizing: 'border-box',
                        padding: '0 12px',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        borderRadius: 8,
                        border: '1px solid #cbd5e1',
                        backgroundColor: '#f8fafc',
                        color: '#0f172a'
                      }}
                    >
                      <span style={{ fontSize: 13, fontWeight: 600, display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                        <Calendar size={14} color="#64748b" />
                        <span>
                          {new Date().toLocaleDateString('en-GB', { day: '2-digit', month: '2-digit', year: 'numeric' }).replace(/\//g, '-')}
                        </span>
                      </span>
                      <span
                        style={{
                          fontSize: 10.5,
                          fontWeight: 700,
                          color: '#2563eb',
                          backgroundColor: '#eff6ff',
                          border: '1px solid #bfdbfe',
                          padding: '2px 6px',
                          borderRadius: 4
                        }}
                      >
                        Auto (Today)
                      </span>
                    </div>
                  </div>

                  <div>
                    <label
                      style={{
                        display: 'block',
                        fontSize: 12,
                        fontWeight: 600,
                        color: '#334155',
                        marginBottom: 5
                      }}
                    >
                      SLA Status
                    </label>
                    <div
                      style={{
                        height: 37,
                        boxSizing: 'border-box',
                        padding: '0 10px',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        borderRadius: 8,
                        border: `1px solid ${isOnTime ? '#bbf7d0' : '#fed7aa'}`,
                        backgroundColor: isOnTime ? '#f0fdf4' : '#fffbeb'
                      }}
                    >
                      <span style={{ fontSize: 12, fontWeight: 600, color: isOnTime ? '#166534' : '#9a3412', display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                        {isOnTime ? (
                          <>
                            <Check size={13} strokeWidth={2.5} />
                            <span>Completed On Time</span>
                          </>
                        ) : (
                          `Overdue (${daysDiff}d)`
                        )}
                      </span>
                    </div>
                  </div>
                </div>

                {/* ══════════════════════════════════════════════════════════════
                    PROOF ATTACHMENT: DIRECT FILE & CAMERA OPTIONS
                ══════════════════════════════════════════════════════════════ */}
                <div>
                  <div
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      marginBottom: 6
                    }}
                  >
                    <label
                      style={{
                        fontSize: 12.5,
                        fontWeight: 700,
                        color: '#1e293b',
                        display: 'flex',
                        alignItems: 'center',
                        gap: 6
                      }}
                    >
                      <span>
                        Upload Proof {isAttachmentCompulsory ? <span style={{ color: '#ef4444' }}>*</span> : <span style={{ fontWeight: 400, color: '#94a3b8' }}>(Optional)</span>}
                      </span>
                    </label>
                    {isAttachmentCompulsory && (
                      <span style={{
                        fontSize: 10.5,
                        fontWeight: 700,
                        color: '#dc2626',
                        backgroundColor: '#fee2e2',
                        padding: '1.5px 7px',
                        borderRadius: 99
                      }}>
                        Mandatory
                      </span>
                    )}
                  </div>

                  {/* Hidden Native Camera Input — must render BEFORE the label that links to it */}
                  <input
                    ref={fileInputRef}
                    type="file"
                    id="file-attachment-input"
                    onChange={(e) => handleFileChange(e, 'file')}
                    style={{ display: 'none' }}
                    accept=".pdf,.png,.jpg,.jpeg,.doc,.docx,.xls,.xlsx"
                  />
                  <input
                    ref={cameraFallbackInputRef}
                    type="file"
                    id="camera-native-input"
                    onChange={(e) => {
                      // Mark as camera source before handling
                      setProofMethod('camera');
                      setError('');
                      handleFileChange(e, 'camera');
                    }}
                    style={{ display: 'none' }}
                    accept="image/*"
                    capture="environment"
                  />
                  <canvas ref={canvasRef} style={{ display: 'none' }} />

                  {/* Camera Permission / Info Notice */}
                  {cameraNotice && (
                    <div
                      style={{
                        marginBottom: 10,
                        padding: '9px 12px',
                        backgroundColor: '#fffbeb',
                        border: '1px solid #fde68a',
                        borderRadius: 8,
                        fontSize: 12,
                        color: '#92400e',
                        display: 'flex',
                        alignItems: 'flex-start',
                        justifyContent: 'space-between',
                        gap: 10
                      }}
                    >
                      <div style={{ display: 'flex', alignItems: 'flex-start', gap: 7 }}>
                        <AlertTriangle size={15} color="#d97706" style={{ flexShrink: 0, marginTop: 1 }} />
                        <span style={{ lineHeight: 1.4 }}>{cameraNotice}</span>
                      </div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexShrink: 0 }}>
                        <button
                          type="button"
                          onClick={() => startCamera(cameraFacingMode || 'environment')}
                          style={{
                            background: '#f59e0b',
                            border: 'none',
                            color: '#ffffff',
                            padding: '3px 8px',
                            borderRadius: 5,
                            fontSize: 11,
                            fontWeight: 700,
                            cursor: 'pointer'
                          }}
                        >
                          Retry
                        </button>
                        <button
                          type="button"
                          onClick={() => setCameraNotice(null)}
                          style={{
                            background: 'transparent',
                            border: 'none',
                            color: '#92400e',
                            cursor: 'pointer',
                            padding: 2
                          }}
                        >
                          <X size={14} />
                        </button>
                      </div>
                    </div>
                  )}

                  {/* Proof Method — Styled Toggle Buttons */}
                  <div style={{ marginBottom: 10, display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(130px, 1fr))', gap: 8 }}>
                    {/* File Attachment Button */}
                    <button
                      type="button"
                      id="btn-proof-file"
                      onClick={handleFileClick}
                      style={{
                        position: 'relative',
                        display: 'flex',
                        alignItems: 'center',
                        gap: 8,
                        padding: '10px 10px',
                        minWidth: 0,
                        border: `2px solid ${(proofFile ? (proofSource === 'file') : (proofMethod === 'file')) ? '#2E6FA0' : '#e2e8f0'}`,
                        borderRadius: 10,
                        backgroundColor: (proofFile ? (proofSource === 'file') : (proofMethod === 'file')) ? '#f0f6fa' : '#ffffff',
                        cursor: 'pointer',
                        transition: 'all 0.18s ease',
                        outline: 'none',
                        textAlign: 'left',
                        boxShadow: (proofFile ? (proofSource === 'file') : (proofMethod === 'file')) ? '0 0 0 3px rgba(46,111,160,0.12)' : 'none',
                        userSelect: 'none'
                      }}
                      onMouseEnter={e => {
                        if (!((proofFile ? (proofSource === 'file') : (proofMethod === 'file')))) {
                          e.currentTarget.style.borderColor = '#94a3b8';
                          e.currentTarget.style.backgroundColor = '#f8fafc';
                        }
                      }}
                      onMouseLeave={e => {
                        if (!((proofFile ? (proofSource === 'file') : (proofMethod === 'file')))) {
                          e.currentTarget.style.borderColor = '#e2e8f0';
                          e.currentTarget.style.backgroundColor = '#ffffff';
                        }
                      }}
                    >
                      <span style={{
                        width: 32, height: 32, borderRadius: 8, flexShrink: 0,
                        display: 'flex', alignItems: 'center', justifyContent: 'center',
                        backgroundColor: (proofFile ? (proofSource === 'file') : (proofMethod === 'file')) ? '#2E6FA0' : '#f1f5f9',
                        transition: 'all 0.18s ease'
                      }}>
                        <Paperclip size={16} color={(proofFile ? (proofSource === 'file') : (proofMethod === 'file')) ? '#ffffff' : '#64748b'} strokeWidth={2.2} />
                      </span>
                      <div style={{ flex: 1, minWidth: 0 }}>
                        <div style={{
                          fontSize: 12,
                          fontWeight: 700,
                          color: (proofFile ? (proofSource === 'file') : (proofMethod === 'file')) ? '#1a4566' : '#1e293b',
                          lineHeight: 1.25,
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'space-between',
                          gap: 4
                        }}>
                          <span style={{ whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>File Attachment</span>
                          {proofFile && proofSource === 'file' && (
                            <span style={{
                              fontSize: 9,
                              fontWeight: 800,
                              color: '#15803d',
                              backgroundColor: '#dcfce7',
                              padding: '1px 4px',
                              borderRadius: 4,
                              textTransform: 'uppercase',
                              flexShrink: 0
                            }}>Attached</span>
                          )}
                        </div>
                        <div style={{ fontSize: 10, color: '#64748b', marginTop: 2, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                          {proofFile && proofSource === 'file' ? proofFile.name : 'Upload document'}
                        </div>
                      </div>
                    </button>

                    {/* ── Device Camera Button ── */}
                    <button
                      type="button"
                      id="btn-proof-camera"
                      onClick={handleCameraClick}
                      style={{
                        position: 'relative',
                        display: 'flex',
                        alignItems: 'center',
                        gap: 8,
                        padding: '10px 10px',
                        minWidth: 0,
                        border: `2px solid ${(proofFile ? (proofSource === 'camera') : (proofMethod === 'camera' || isCameraActive)) ? '#059669' : '#e2e8f0'}`,
                        borderRadius: 10,
                        backgroundColor: (proofFile ? (proofSource === 'camera') : (proofMethod === 'camera' || isCameraActive)) ? '#ecfdf5' : '#ffffff',
                        cursor: 'pointer',
                        transition: 'all 0.18s ease',
                        outline: 'none',
                        textAlign: 'left',
                        boxShadow: (proofFile ? (proofSource === 'camera') : (proofMethod === 'camera' || isCameraActive)) ? '0 0 0 3px rgba(5,150,105,0.15)' : 'none',
                        userSelect: 'none'
                      }}
                      onMouseEnter={e => {
                        if (!((proofFile ? (proofSource === 'camera') : (proofMethod === 'camera' || isCameraActive)))) {
                          e.currentTarget.style.borderColor = '#10b981';
                          e.currentTarget.style.backgroundColor = '#f0fdf4';
                        }
                      }}
                      onMouseLeave={e => {
                        if (!((proofFile ? (proofSource === 'camera') : (proofMethod === 'camera' || isCameraActive)))) {
                          e.currentTarget.style.borderColor = '#e2e8f0';
                          e.currentTarget.style.backgroundColor = '#ffffff';
                        }
                      }}
                    >
                      <span style={{
                        width: 32, height: 32, borderRadius: 8, flexShrink: 0,
                        display: 'flex', alignItems: 'center', justifyContent: 'center',
                        backgroundColor: (proofFile ? (proofSource === 'camera') : (proofMethod === 'camera' || isCameraActive)) ? '#059669' : '#f1f5f9',
                        transition: 'all 0.18s ease'
                      }}>
                        {isCameraLoading ? (
                          <Loader2 size={16} className="animate-spin" color="#ffffff" />
                        ) : (
                          <Camera size={16} color={(proofFile ? (proofSource === 'camera') : (proofMethod === 'camera' || isCameraActive)) ? '#ffffff' : '#64748b'} strokeWidth={2.2} />
                        )}
                      </span>
                      <div style={{ flex: 1, minWidth: 0 }}>
                        <div style={{
                          fontSize: 12,
                          fontWeight: 700,
                          color: (proofFile ? (proofSource === 'camera') : (proofMethod === 'camera' || isCameraActive)) ? '#065f46' : '#1e293b',
                          lineHeight: 1.25,
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'space-between',
                          gap: 4
                        }}>
                          <span style={{ whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>Device Camera</span>
                          {proofFile && proofSource === 'camera' && (
                            <span style={{
                              fontSize: 9,
                              fontWeight: 800,
                              color: '#15803d',
                              backgroundColor: '#dcfce7',
                              padding: '1px 4px',
                              borderRadius: 4,
                              textTransform: 'uppercase',
                              flexShrink: 0
                            }}>Captured</span>
                          )}
                          {isCameraActive && (
                            <span style={{
                              fontSize: 9,
                              fontWeight: 800,
                              color: '#15803d',
                              backgroundColor: '#dcfce7',
                              padding: '1px 4px',
                              borderRadius: 4,
                              textTransform: 'uppercase',
                              flexShrink: 0
                            }}>Active</span>
                          )}
                        </div>
                        <div style={{ fontSize: 10, color: '#64748b', marginTop: 2, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                          {isCameraLoading
                            ? 'Starting camera...'
                            : isCameraActive
                            ? '● Viewfinder open'
                            : proofFile && proofSource === 'camera'
                            ? '📷 Photo Ready'
                            : 'Tap to open camera'}
                        </div>
                      </div>
                    </button>
                  </div>

                  {/* STATE 1: CAMERA VIEWFINDER ACTIVE */}
                  {isCameraActive ? (
                    <div
                      style={{
                        background: '#090d16',
                        borderRadius: 12,
                        padding: 12,
                        color: '#ffffff',
                        border: '1.5px solid #1e293b',
                        position: 'relative',
                        boxShadow: '0 8px 24px rgba(0,0,0,0.35)'
                      }}
                    >
                      {/* Top Viewfinder Bar */}
                      <div style={{
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        paddingBottom: 8,
                        fontSize: 12,
                        borderBottom: '1px solid rgba(255,255,255,0.1)'
                      }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                          <span style={{
                            width: 8, height: 8, borderRadius: '50%',
                            backgroundColor: '#22c55e',
                            boxShadow: '0 0 8px #22c55e',
                            display: 'inline-block'
                          }} />
                          <span style={{ fontWeight: 700, color: '#e2e8f0', letterSpacing: 0.3 }}>Live Camera</span>
                        </div>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                          <button
                            type="button"
                            onClick={toggleCameraFacing}
                            title="Flip Camera (Front / Rear)"
                            style={{
                              background: 'rgba(255,255,255,0.12)',
                              border: 'none',
                              color: '#ffffff',
                              padding: '5px 9px',
                              borderRadius: 6,
                              cursor: 'pointer',
                              display: 'flex',
                              alignItems: 'center',
                              gap: 4,
                              fontSize: 11.5,
                              fontWeight: 600
                            }}
                          >
                            <FlipHorizontal size={13} />
                            <span>Flip</span>
                          </button>
                          <button
                            type="button"
                            onClick={stopCamera}
                            style={{
                              background: 'rgba(239, 68, 68, 0.2)',
                              border: '1px solid rgba(239, 68, 68, 0.4)',
                              color: '#fca5a5',
                              padding: '5px 8px',
                              borderRadius: 6,
                              cursor: 'pointer',
                              display: 'flex',
                              alignItems: 'center',
                              fontSize: 11.5,
                              fontWeight: 600
                            }}
                          >
                            <X size={14} />
                          </button>
                        </div>
                      </div>

                      {/* Video Viewport */}
                      <div
                        style={{
                          position: 'relative',
                          width: '100%',
                          height: 250,
                          backgroundColor: '#000000',
                          borderRadius: 8,
                          overflow: 'hidden',
                          marginTop: 8,
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center'
                        }}
                      >
                        <video
                          ref={el => {
                            videoRef.current = el;
                            if (el && streamRef.current && el.srcObject !== streamRef.current) {
                              el.srcObject = streamRef.current;
                              el.play().catch(e => console.warn('Video play notice:', e));
                            }
                          }}
                          autoPlay
                          playsInline
                          muted
                          style={{
                            width: '100%',
                            height: '100%',
                            objectFit: 'cover'
                          }}
                        />

                        {/* Framing Guides Overlay */}
                        <div style={{
                          position: 'absolute',
                          inset: 20,
                          pointerEvents: 'none',
                          border: '1px dashed rgba(255,255,255,0.3)',
                          borderRadius: 8
                        }}>
                          {/* Corner brackets */}
                          <div style={{ position: 'absolute', top: -2, left: -2, width: 14, height: 14, borderTop: '2.5px solid #22c55e', borderLeft: '2.5px solid #22c55e' }} />
                          <div style={{ position: 'absolute', top: -2, right: -2, width: 14, height: 14, borderTop: '2.5px solid #22c55e', borderRight: '2.5px solid #22c55e' }} />
                          <div style={{ position: 'absolute', bottom: -2, left: -2, width: 14, height: 14, borderBottom: '2.5px solid #22c55e', borderLeft: '2.5px solid #22c55e' }} />
                          <div style={{ position: 'absolute', bottom: -2, right: -2, width: 14, height: 14, borderBottom: '2.5px solid #22c55e', borderRight: '2.5px solid #22c55e' }} />
                        </div>

                        {/* Shutter Flash Animation */}
                        {flashEffect && (
                          <div style={{
                            position: 'absolute',
                            inset: 0,
                            backgroundColor: '#ffffff',
                            opacity: 0.9,
                            zIndex: 10
                          }} />
                        )}
                      </div>

                      {/* Camera Controls Bar */}
                      <div style={{
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        paddingTop: 12,
                        paddingBottom: 4
                      }}>
                        <button
                          type="button"
                          onClick={() => {
                            stopCamera();
                            cameraFallbackInputRef.current?.click();
                          }}
                          style={{
                            background: 'transparent',
                            border: 'none',
                            color: '#94a3b8',
                            fontSize: 11.5,
                            cursor: 'pointer',
                            textDecoration: 'underline'
                          }}
                        >
                          Use Native Camera App
                        </button>

                        {/* Central Big Shutter Button */}
                        <button
                          type="button"
                          onClick={capturePhoto}
                          style={{
                            width: 54,
                            height: 54,
                            borderRadius: '50%',
                            backgroundColor: '#10b981',
                            border: '4px solid #ffffff',
                            boxShadow: '0 0 0 2px #10b981, 0 4px 12px rgba(16, 185, 129, 0.45)',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            cursor: 'pointer',
                            transition: 'all 0.12s ease',
                            color: '#ffffff'
                          }}
                          onMouseDown={e => { e.currentTarget.style.transform = 'scale(0.92)'; }}
                          onMouseUp={e => { e.currentTarget.style.transform = 'scale(1)'; }}
                          title="Capture Photo"
                        >
                          <Camera size={22} strokeWidth={2.5} />
                        </button>

                        <button
                          type="button"
                          onClick={stopCamera}
                          style={{
                            background: 'transparent',
                            border: 'none',
                            color: '#94a3b8',
                            fontSize: 11.5,
                            cursor: 'pointer'
                          }}
                        >
                          Cancel
                        </button>
                      </div>
                    </div>
                  ) : proofFile ? (
                    /* STATE 3: PHOTO OR FILE ATTACHED (PREVIEW & STATUS) */
                    <div
                      style={{
                        padding: '10px 14px',
                        backgroundColor: '#f0fdf4',
                        border: '1px solid #bbf7d0',
                        borderRadius: 10,
                        display: 'flex',
                        flexDirection: 'column',
                        gap: 10
                      }}
                    >
                      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 10 }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 10, overflow: 'hidden' }}>
                          {/* Image Thumbnail or File Icon */}
                          {previewUrl ? (
                            <div
                              onClick={() => setIsPreviewModalOpen(true)}
                              title="Click to view full photo"
                              style={{
                                width: 44,
                                height: 44,
                                borderRadius: 6,
                                overflow: 'hidden',
                                border: '1.5px solid #86efac',
                                flexShrink: 0,
                                cursor: 'pointer',
                                position: 'relative',
                                background: '#000000'
                              }}
                            >
                              <img
                                src={previewUrl}
                                alt="Proof Preview"
                                style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                              />
                              <div style={{
                                position: 'absolute', inset: 0,
                                background: 'rgba(0,0,0,0.25)',
                                display: 'flex', alignItems: 'center', justifyContent: 'center',
                                opacity: 0, transition: 'opacity 0.15s ease'
                              }}
                              onMouseEnter={e => e.currentTarget.style.opacity = '1'}
                              onMouseLeave={e => e.currentTarget.style.opacity = '0'}
                              >
                                <Eye size={16} color="#ffffff" />
                              </div>
                            </div>
                          ) : (
                            <div style={{
                              width: 44, height: 44, borderRadius: 6,
                              backgroundColor: '#dbeafe', color: '#2563eb',
                              display: 'flex', alignItems: 'center', justifyContent: 'center',
                              flexShrink: 0
                            }}>
                              <FileText size={20} />
                            </div>
                          )}

                          {/* File Details */}
                          <div style={{ overflow: 'hidden' }}>
                            <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
                              <span style={{
                                fontSize: 12.5,
                                fontWeight: 700,
                                color: '#166534',
                                whiteSpace: 'nowrap',
                                overflow: 'hidden',
                                textOverflow: 'ellipsis',
                                maxWidth: 210
                              }}>
                                {proofFile.name}
                              </span>
                              <span style={{
                                fontSize: 10,
                                fontWeight: 700,
                                padding: '1px 6px',
                                borderRadius: 4,
                                backgroundColor: proofSource === 'camera' ? '#dcfce7' : '#dbeafe',
                                color: proofSource === 'camera' ? '#15803d' : '#1e40af',
                                display: 'inline-flex',
                                alignItems: 'center',
                                gap: 3
                              }}>
                                {proofSource === 'camera' ? <><Camera size={10} /> Camera</> : <><Paperclip size={10} /> File</>}
                              </span>
                            </div>
                            <div style={{ fontSize: 11, color: '#15803d', opacity: 0.8, marginTop: 2 }}>
                              {(proofFile.size / 1024).toFixed(0)} KB
                            </div>
                          </div>
                        </div>

                        {/* Action Buttons */}
                        <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                          <button
                            type="button"
                            onClick={() => {
                              if (proofSource === 'camera') {
                                startCamera('environment');
                              } else {
                                fileInputRef.current?.click();
                              }
                            }}
                            style={{
                              padding: '5px 8px',
                              borderRadius: 6,
                              backgroundColor: '#ffffff',
                              border: '1px solid #cbd5e1',
                              color: '#475569',
                              fontSize: 11,
                              fontWeight: 600,
                              cursor: 'pointer',
                              display: 'flex',
                              alignItems: 'center',
                              gap: 4
                            }}
                            title="Retake or Replace Proof"
                          >
                            <RefreshCw size={11} />
                            <span>Replace</span>
                          </button>

                          <button
                            type="button"
                            onClick={handleRemoveFile}
                            style={{
                              padding: '5px 8px',
                              borderRadius: 6,
                              backgroundColor: '#fee2e2',
                              border: '1px solid #fecaca',
                              color: '#dc2626',
                              fontSize: 11,
                              fontWeight: 600,
                              cursor: 'pointer',
                              display: 'flex',
                              alignItems: 'center',
                              gap: 3
                            }}
                            title="Remove Proof"
                          >
                            <Trash2 size={12} />
                          </button>
                        </div>
                      </div>

                      {/* Live Cloud Upload Status Strip */}
                      <div style={{
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        paddingTop: 6,
                        borderTop: '1px dashed #bbf7d0',
                        fontSize: 11
                      }}>
                        {uploadStatus === 'uploading' ? (
                          <span style={{ color: '#2563eb', fontWeight: 600, display: 'flex', alignItems: 'center', gap: 5 }}>
                            <Loader2 size={12} className="animate-spin" /> Uploading to server...
                          </span>
                        ) : uploadStatus === 'success' ? (
                          <span style={{ color: '#15803d', fontWeight: 600, display: 'flex', alignItems: 'center', gap: 5 }}>
                            <CheckCircle2 size={12} color="#16a34a" /> Ready & synced to live backend
                          </span>
                        ) : uploadStatus === 'error' ? (
                          <span style={{ color: '#b45309', fontWeight: 500, display: 'flex', alignItems: 'center', gap: 5 }}>
                            <AlertCircle size={12} /> Stored locally, will upload on submit
                          </span>
                        ) : (
                          <span style={{ color: '#64748b' }}>Attachment ready</span>
                        )}

                        {previewUrl && (
                          <button
                            type="button"
                            onClick={() => setIsPreviewModalOpen(true)}
                            style={{
                              background: 'transparent',
                              border: 'none',
                              color: '#2563eb',
                              fontWeight: 600,
                              cursor: 'pointer',
                              display: 'flex',
                              alignItems: 'center',
                              gap: 3,
                              fontSize: 11
                            }}
                          >
                            <Eye size={12} /> View Full
                          </button>
                        )}
                      </div>
                    </div>
                  ) : null}
                </div>

                {/* Completion Remarks */}
                <div>
                  <label
                    style={{
                      display: 'block',
                      fontSize: 12,
                      fontWeight: 600,
                      color: '#334155',
                      marginBottom: 5
                    }}
                  >
                    Completion Remarks <span style={{ color: '#ef4444' }}>*</span>
                  </label>
                  <textarea
                    rows={3}
                    value={completionNotes}
                    onChange={(e) => setCompletionNotes(e.target.value)}
                    required
                    placeholder="Detail work performed, deliverable results, or client notes..."
                    style={{
                      width: '100%',
                      boxSizing: 'border-box',
                      padding: '8px 10px',
                      fontSize: 13,
                      border: '1px solid #cbd5e1',
                      borderRadius: 8,
                      outline: 'none',
                      color: '#0f172a',
                      fontFamily: 'inherit',
                      resize: 'vertical'
                    }}
                  />
                </div>
              </div>

              {/* Footer Actions */}
              <div
                style={{
                  padding: '12px 20px',
                  borderTop: '1px solid #f1f5f9',
                  backgroundColor: '#f8fafc',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between'
                }}
              >
                <div style={{ fontSize: 11.5, color: '#64748b' }}>
                  {isAttachmentCompulsory && !proofFile ? (
                    <span style={{ color: '#dc2626', fontWeight: 600 }}>
                      Attachment proof required
                    </span>
                  ) : (
                    <span>Mandatory fields marked *</span>
                  )}
                </div>

                <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  <button
                    type="button"
                    onClick={() => {
                      stopCamera();
                      onClose();
                    }}
                    disabled={isSubmitting}
                    style={{
                      padding: '7px 14px',
                      backgroundColor: '#ffffff',
                      border: '1px solid #cbd5e1',
                      borderRadius: 8,
                      fontSize: 12.5,
                      fontWeight: 600,
                      color: '#475569',
                      cursor: 'pointer'
                    }}
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={isSubmitting || (isAttachmentCompulsory && !proofFile)}
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: 6,
                      padding: '8px 18px',
                      backgroundColor: isAttachmentCompulsory && !proofFile ? '#94a3b8' : '#16a34a',
                      color: '#ffffff',
                      border: 'none',
                      borderRadius: 8,
                      fontSize: 12.5,
                      fontWeight: 700,
                      cursor: isAttachmentCompulsory && !proofFile ? 'not-allowed' : 'pointer',
                      boxShadow: isAttachmentCompulsory && !proofFile ? 'none' : '0 2px 6px rgba(22,163,74,0.3)',
                      transition: 'all 0.15s ease'
                    }}
                  >
                    {isSubmitting ? (
                      <>
                        <Loader2 size={14} className="animate-spin" />
                        <span>Submitting...</span>
                      </>
                    ) : (
                      <>
                        <Check size={14} strokeWidth={2.5} />
                        <span>Complete Task</span>
                      </>
                    )}
                  </button>
                </div>
              </div>
            </form>
          </div>
        </div>
      </div>

      {/* Lightbox / Full Photo Preview Modal */}
      {isPreviewModalOpen && previewUrl && (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            backgroundColor: 'rgba(0, 0, 0, 0.85)',
            zIndex: 100000,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: 20
          }}
          onClick={() => setIsPreviewModalOpen(false)}
        >
          <div
            style={{
              position: 'relative',
              maxWidth: '90vw',
              maxHeight: '90vh',
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center'
            }}
            onClick={(e) => e.stopPropagation()}
          >
            <div style={{
              width: '100%',
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              marginBottom: 10,
              color: '#ffffff'
            }}>
              <span style={{ fontSize: 13, fontWeight: 600 }}>{proofFile?.name || 'Proof Photo'}</span>
              <button
                type="button"
                onClick={() => setIsPreviewModalOpen(false)}
                style={{
                  background: 'rgba(255,255,255,0.2)',
                  border: 'none',
                  color: '#ffffff',
                  padding: 6,
                  borderRadius: 6,
                  cursor: 'pointer'
                }}
              >
                <X size={18} />
              </button>
            </div>
            <img
              src={previewUrl}
              alt="Proof Full Preview"
              style={{
                maxWidth: '85vw',
                maxHeight: '80vh',
                objectFit: 'contain',
                borderRadius: 8,
                border: '1px solid rgba(255,255,255,0.2)'
              }}
            />
          </div>
        </div>
      )}
    </>
  );
};

export default CompleteTaskModal;
