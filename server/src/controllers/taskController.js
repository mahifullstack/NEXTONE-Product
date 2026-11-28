const path = require('path');
const fs = require('fs');
const Task = require('../models/Task');
const User = require('../models/User');
const rbacService = require('../services/rbacService');
const { computeUserScore } = require('./doerScoreController');
const {
  uploadToCloudinary,
  uploadBase64ToCloudinary,
  isCloudinaryConfigured,
  deleteFromCloudinary,
} = require('../config/cloudinary');
const {
  notifyTaskCreated,
  notifyTaskCompleted,
  notifyTaskStatusChanged,
  notifyTaskCancelled,
  notifyTaskRemarkAdded,
  notifyTaskAttachmentAdded,
} = require('../utils/notificationService');
const { syncTaskToMasterDb } = require('../config/tenantManager');

/**
 * Process a single file object or buffer to Cloudinary (with local fallback)
 */
const uploadSingleFileToCloudinary = async (fileObj, folder = 'nexton/task-proof', extraMeta = {}) => {
  if (!fileObj) return null;

  try {
    const isCamera =
      extraMeta.sourceType === 'camera' ||
      (fileObj.fieldname && fileObj.fieldname.toLowerCase().includes('camera'));

    const targetFolder = isCamera
      ? (folder.endsWith('/camera') ? folder : `${folder}/camera`)
      : folder;

    const result = await uploadToCloudinary(fileObj, targetFolder);
    return {
      fileUrl: result.secure_url || result.url,
      url: result.secure_url || result.url,
      secure_url: result.secure_url || result.url,
      publicId: result.public_id,
      originalName: fileObj.originalname || result.original_filename || (isCamera ? 'camera_photo.jpg' : 'document'),
      fileType: result.format || path.extname(fileObj.originalname || '').replace('.', '') || 'jpg',
      fileSize: result.bytes || fileObj.size || null,
      sourceType: isCamera ? 'camera' : (extraMeta.sourceType || 'file'),
      capturedAt: extraMeta.capturedAt || (isCamera ? new Date() : null),
      location: extraMeta.location || { latitude: null, longitude: null, address: null },
      deviceInfo: extraMeta.deviceInfo || null,
      uploadedAt: new Date(),
    };
  } catch (err) {
    console.error('[Cloudinary] Upload error:', err.message);
    throw new Error(`Cloudinary file upload failed: ${err.message}`);
  }
};

/**
 * Universal file & camera upload processor for Cloudinary (supports Multer file, Base64 data URI, raw Base64, and URLs)
 */
const handleUploadedFile = async (req, folder = 'nexton/task-proof') => {
  // 1. Detect if camera source or explicit camera flag
  const isCameraExplicit =
    req.body.sourceType === 'camera' ||
    req.body.isCamera === true ||
    req.body.isCamera === 'true' ||
    req.body.captureType === 'camera' ||
    (req.baseUrl && req.baseUrl.includes('camera')) ||
    (req.path && req.path.includes('camera'));

  let location = null;
  if (req.body.location) {
    try {
      location = typeof req.body.location === 'string' ? JSON.parse(req.body.location) : req.body.location;
    } catch (e) {
      location = null;
    }
  } else if (req.body.latitude || req.body.longitude) {
    location = {
      latitude: req.body.latitude ? parseFloat(req.body.latitude) : null,
      longitude: req.body.longitude ? parseFloat(req.body.longitude) : null,
      address: req.body.address || null,
    };
  }

  const capturedAt = req.body.capturedAt ? new Date(req.body.capturedAt) : (isCameraExplicit ? new Date() : null);
  const deviceInfo = req.body.deviceInfo || req.headers['user-agent'] || null;

  // 2. Check req.file or first file from req.files
  const file = req.file || (req.files && Array.isArray(req.files) && req.files.length > 0 ? req.files[0] : null);
  if (file) {
    const isCameraField = file.fieldname && file.fieldname.toLowerCase().includes('camera');
    const sourceType = isCameraExplicit || isCameraField ? 'camera' : (req.body.sourceType || 'file');
    return await uploadSingleFileToCloudinary(file, folder, {
      sourceType,
      capturedAt: capturedAt || (sourceType === 'camera' ? new Date() : null),
      location,
      deviceInfo,
    });
  }

  // 3. Check camera fields and direct URL / Base64 in request body
  const cameraField =
    req.body.cameraPhoto ||
    req.body.cameraImage ||
    req.body.capturedImage ||
    req.body.capturedPhoto ||
    req.body.cameraProof ||
    req.body.photo;

  const directUrl =
    cameraField ||
    req.body.proofFile ||
    req.body.fileUrl ||
    req.body.file ||
    req.body.attachment ||
    req.body.proof;

  if (directUrl && typeof directUrl === 'string') {
    const isCamera = isCameraExplicit || Boolean(cameraField);
    const sourceType = isCamera ? 'camera' : (req.body.sourceType || 'file');
    const targetFolder = isCamera
      ? (folder.endsWith('/camera') ? folder : `${folder}/camera`)
      : folder;

    // Check if Base64 string (Data URI or raw base64)
    const isDataUri = directUrl.startsWith('data:');
    const isRawBase64 = !directUrl.startsWith('http://') && !directUrl.startsWith('https://') && !directUrl.startsWith('/') && directUrl.length > 100;

    if (isDataUri || isRawBase64) {
      try {
        const uploadResult = await uploadBase64ToCloudinary(
          directUrl,
          targetFolder,
          isCamera ? 'camera_photo' : 'task_proof'
        );

        return {
          fileUrl: uploadResult.secure_url || uploadResult.url,
          url: uploadResult.secure_url || uploadResult.url,
          secure_url: uploadResult.secure_url || uploadResult.url,
          publicId: uploadResult.public_id,
          originalName: uploadResult.original_filename || (isCamera ? 'camera_photo.jpg' : 'upload_proof.jpg'),
          fileType: uploadResult.format || 'jpg',
          fileSize: uploadResult.bytes || null,
          sourceType,
          capturedAt: capturedAt || new Date(),
          location,
          deviceInfo,
          uploadedAt: new Date(),
        };
      } catch (err) {
        console.error('[Cloudinary] Base64 upload to Cloudinary error:', err.message);
        throw new Error(`Cloudinary upload failed: ${err.message}`);
      }
    }

    // Direct HTTP/HTTPS URL
    return {
      fileUrl: directUrl,
      url: directUrl,
      secure_url: directUrl,
      publicId: null,
      originalName: path.basename(directUrl),
      fileType: path.extname(directUrl).replace('.', '') || 'jpg',
      fileSize: null,
      sourceType,
      capturedAt: capturedAt || (sourceType === 'camera' ? new Date() : null),
      location,
      deviceInfo,
      uploadedAt: new Date(),
    };
  }

  return null;
};

/**
 * Collect all uploaded files (supports single, multiple, camera fields, and req.body.attachments)
 */
const handleAllUploadedFiles = async (req, folder = 'nexton/task-proof') => {
  const attachments = [];

  // Metadata
  const isCameraExplicit =
    req.body.sourceType === 'camera' ||
    req.body.isCamera === true ||
    req.body.isCamera === 'true' ||
    req.body.captureType === 'camera';

  let location = null;
  if (req.body.location) {
    try {
      location = typeof req.body.location === 'string' ? JSON.parse(req.body.location) : req.body.location;
    } catch (e) {
      location = null;
    }
  } else if (req.body.latitude || req.body.longitude) {
    location = {
      latitude: req.body.latitude ? parseFloat(req.body.latitude) : null,
      longitude: req.body.longitude ? parseFloat(req.body.longitude) : null,
      address: req.body.address || null,
    };
  }
  const capturedAt = req.body.capturedAt ? new Date(req.body.capturedAt) : (isCameraExplicit ? new Date() : null);
  const deviceInfo = req.body.deviceInfo || req.headers['user-agent'] || null;

  // 1. If multiple files uploaded through multipart form
  if (req.files && Array.isArray(req.files) && req.files.length > 0) {
    for (const f of req.files) {
      const isCameraField = f.fieldname && f.fieldname.toLowerCase().includes('camera');
      const sourceType = isCameraExplicit || isCameraField ? 'camera' : (req.body.sourceType || 'file');
      const uploaded = await uploadSingleFileToCloudinary(f, folder, {
        sourceType,
        capturedAt: capturedAt || (sourceType === 'camera' ? new Date() : null),
        location,
        deviceInfo,
      });
      if (uploaded) attachments.push(uploaded);
    }
  } else if (req.file) {
    const isCameraField = req.file.fieldname && req.file.fieldname.toLowerCase().includes('camera');
    const sourceType = isCameraExplicit || isCameraField ? 'camera' : (req.body.sourceType || 'file');
    const uploaded = await uploadSingleFileToCloudinary(req.file, folder, {
      sourceType,
      capturedAt: capturedAt || (sourceType === 'camera' ? new Date() : null),
      location,
      deviceInfo,
    });
    if (uploaded) attachments.push(uploaded);
  }

  // 2. Check camera specific fields in body (Base64 / URL)
  const cameraField =
    req.body.cameraPhoto ||
    req.body.cameraImage ||
    req.body.capturedImage ||
    req.body.capturedPhoto ||
    req.body.cameraProof ||
    req.body.photo;

  if (cameraField && typeof cameraField === 'string') {
    const isDataUri = cameraField.startsWith('data:');
    const isRawBase64 = !cameraField.startsWith('http://') && !cameraField.startsWith('https://') && !cameraField.startsWith('/') && cameraField.length > 100;

    if (isDataUri || isRawBase64) {
      try {
        const targetFolder = folder.endsWith('/camera') ? folder : `${folder}/camera`;
        const uploadResult = await uploadBase64ToCloudinary(cameraField, targetFolder, 'camera_photo');
        attachments.push({
          fileUrl: uploadResult.secure_url || uploadResult.url,
          url: uploadResult.secure_url || uploadResult.url,
          secure_url: uploadResult.secure_url || uploadResult.url,
          publicId: uploadResult.public_id,
          originalName: uploadResult.original_filename || 'camera_photo.jpg',
          fileType: uploadResult.format || 'jpg',
          fileSize: uploadResult.bytes || null,
          sourceType: 'camera',
          capturedAt: capturedAt || new Date(),
          location,
          deviceInfo,
          uploadedAt: new Date(),
        });
      } catch (err) {
        console.error('[Cloudinary] Camera Base64 upload failed:', err.message);
        throw new Error(`Cloudinary camera upload failed: ${err.message}`);
      }
    } else {
      attachments.push({
        fileUrl: cameraField,
        url: cameraField,
        secure_url: cameraField,
        publicId: null,
        originalName: path.basename(cameraField),
        fileType: path.extname(cameraField).replace('.', '') || 'jpg',
        fileSize: null,
        sourceType: 'camera',
        capturedAt: capturedAt || new Date(),
        location,
        deviceInfo,
        uploadedAt: new Date(),
      });
    }
  }

  // 3. Check if attachments array passed in body (e.g. JSON array or stringified)
  let bodyAttachments = req.body.attachments;
  if (typeof bodyAttachments === 'string') {
    try {
      bodyAttachments = JSON.parse(bodyAttachments);
    } catch (e) {
      bodyAttachments = null;
    }
  }

  if (Array.isArray(bodyAttachments)) {
    for (const item of bodyAttachments) {
      if (typeof item === 'string') {
        const isDataUri = item.startsWith('data:');
        const isRawBase64 = !item.startsWith('http://') && !item.startsWith('https://') && !item.startsWith('/') && item.length > 100;
        if (isDataUri || isRawBase64) {
          const uploadResult = await uploadBase64ToCloudinary(item, folder, 'attachment');
          attachments.push({
            fileUrl: uploadResult.secure_url || uploadResult.url,
            url: uploadResult.secure_url || uploadResult.url,
            secure_url: uploadResult.secure_url || uploadResult.url,
            publicId: uploadResult.public_id,
            originalName: uploadResult.original_filename || 'attachment.jpg',
            fileType: uploadResult.format || 'jpg',
            fileSize: uploadResult.bytes || null,
            sourceType: isCameraExplicit ? 'camera' : 'file',
            capturedAt: capturedAt || null,
            location,
            deviceInfo,
            uploadedAt: new Date(),
          });
        } else {
          attachments.push({
            fileUrl: item,
            url: item,
            secure_url: item,
            publicId: null,
            originalName: path.basename(item),
            fileType: path.extname(item).replace('.', '') || 'jpg',
            fileSize: null,
            sourceType: isCameraExplicit ? 'camera' : 'file',
            capturedAt: capturedAt || null,
            location,
            deviceInfo,
            uploadedAt: new Date(),
          });
        }
      } else if (item && typeof item === 'object' && (item.fileUrl || item.url || item.base64 || item.data)) {
        const rawContent = item.base64 || item.data || item.fileUrl || item.url;
        const isDataUri = rawContent && (rawContent.startsWith('data:') || (!rawContent.startsWith('http') && rawContent.length > 100));

        if (isDataUri) {
          const itemSource = item.sourceType || (isCameraExplicit ? 'camera' : 'file');
          const targetFolder = itemSource === 'camera' ? `${folder}/camera` : folder;
          const uploadResult = await uploadBase64ToCloudinary(rawContent, targetFolder, itemSource === 'camera' ? 'camera_photo' : 'attachment');
          attachments.push({
            fileUrl: uploadResult.secure_url || uploadResult.url,
            url: uploadResult.secure_url || uploadResult.url,
            secure_url: uploadResult.secure_url || uploadResult.url,
            publicId: uploadResult.public_id,
            originalName: item.originalName || uploadResult.original_filename || 'attachment.jpg',
            fileType: uploadResult.format || 'jpg',
            fileSize: uploadResult.bytes || null,
            sourceType: itemSource,
            capturedAt: item.capturedAt || capturedAt || (itemSource === 'camera' ? new Date() : null),
            location: item.location || location,
            deviceInfo: item.deviceInfo || deviceInfo,
            uploadedAt: new Date(),
          });
        } else {
          const url = item.fileUrl || item.url;
          attachments.push({
            fileUrl: url,
            url: url,
            secure_url: url,
            publicId: item.publicId || null,
            originalName: item.originalName || path.basename(url),
            fileType: item.fileType || path.extname(url).replace('.', '') || 'bin',
            fileSize: item.fileSize || null,
            sourceType: item.sourceType || (isCameraExplicit ? 'camera' : 'file'),
            capturedAt: item.capturedAt || (item.sourceType === 'camera' ? new Date() : null),
            location: item.location || location,
            deviceInfo: item.deviceInfo || deviceInfo,
            uploadedAt: item.uploadedAt || new Date(),
          });
        }
      }
    }
  }

  // 4. If standard proofFile / fileUrl was passed as direct string
  const directUrl = req.body.proofFile || req.body.fileUrl || req.body.file || req.body.proof;
  if (directUrl && typeof directUrl === 'string' && attachments.length === 0) {
    const single = await handleUploadedFile(req, folder);
    if (single) attachments.push(single);
  }

  return attachments;
};

/**
 * Helper to check if a user has access to a specific task using central RBAC rules
 */
const hasTaskAccess = async (user, task) => {
  return rbacService.canAccessTask(user, task);
};

/**
 * @desc    Create a new task
 * @route   POST /api/tasks
 * @access  Private (Admin, Sales Manager)
 */
const createTask = async (req, res, next) => {
  try {
    const {
      title,
      description,
      assignedTo,
      dueDate,
      priority,
      frequency,
      frequencyConfig,
      attachmentRule,
      remarks,
    } = req.body;

    // Strict RBAC Permission Check: Non-admins with configured permissions must have 'create_task'
    const userRole = (req.user.role || '').toLowerCase();
    const isAdmin = userRole === 'super_admin' || userRole === 'admin' || userRole === 'owner' || req.user.isCompanyOwner === true || req.user.isCompanyAccount === true;
    if (!isAdmin) {
      const perms = Array.isArray(req.user.permissions) ? req.user.permissions : [];
      if (perms.length > 0 && !perms.includes('create_task')) {
        return res.status(403).json({
          success: false,
          message: 'Access Denied: You do not have permission to create tasks. Please contact your administrator.',
        });
      }
    }

    const mongoose = require('mongoose');
    let targetAssigneeId = assignedTo;

    // Sales Manager can only assign to self or team members who report to them
    if (req.user.role === 'sales_manager') {
      if (!targetAssigneeId) {
        targetAssigneeId = req.user._id;
      } else if (targetAssigneeId.toString() !== req.user._id.toString()) {
        const member = mongoose.Types.ObjectId.isValid(targetAssigneeId) ? await User.findById(targetAssigneeId) : null;
        if (!member || !member.reportingManager || member.reportingManager.toString() !== req.user._id.toString()) {
          return res.status(403).json({
            success: false,
            message: 'Sales Managers can only assign tasks to team members who report to them',
          });
        }
      }
    }

    // Safely resolve targetAssigneeId if not a valid ObjectId
    let assignee = null;
    if (targetAssigneeId && mongoose.Types.ObjectId.isValid(targetAssigneeId)) {
      assignee = await User.findById(targetAssigneeId);
    }
    if (!assignee && targetAssigneeId) {
      // Lookup by email or name if mock ID or string passed
      assignee = await User.findOne({
        $or: [
          { email: String(targetAssigneeId).toLowerCase() },
          { name: String(targetAssigneeId) },
        ],
      });
    }
    if (!assignee) {
      // Try company user or fall back to creator
      const compId = req.companyId || req.user?.company;
      if (compId && mongoose.Types.ObjectId.isValid(compId)) {
        assignee = await User.findOne({ company: compId });
      }
      if (!assignee) {
        assignee = await User.findById(req.user._id);
      }
    }

    if (!assignee) {
      return res.status(404).json({
        success: false,
        message: 'Assigned user does not exist',
      });
    }

    targetAssigneeId = assignee._id;

    // 1. Strict Cross-company assignment prevention
    const userCompanyId = (req.companyId || req.user.company?._id || req.user.company)?.toString();
    const assigneeCompanyId = (assignee.company?._id || assignee.company || assignee.companyId)?.toString();

    if (req.user.role !== 'super_admin' && userCompanyId && assigneeCompanyId && assigneeCompanyId !== userCompanyId) {
      return res.status(400).json({
        success: false,
        message: 'Cross-company assignment forbidden: Assignee must belong to the same company',
      });
    }

    // 2. Department-based assignment validation:
    // If the person is in the same department, they can assign tasks to other doers in the same department!
    if (req.user.role !== 'super_admin' && !req.user.isCompanyOwner && req.user.role !== 'admin' && req.user.role !== 'owner') {
      const isAssigningToSelf = assignee._id.toString() === req.user._id.toString();
      if (!isAssigningToSelf) {
        const userDeptIds = new Set();
        if (req.user.department) userDeptIds.add((req.user.department?._id || req.user.department).toString());
        if (Array.isArray(req.user.departmentIds)) {
          req.user.departmentIds.forEach(d => userDeptIds.add((d?._id || d).toString()));
        }

        const Department = require('../models/Department');
        const userDepts = await Department.find({
          $or: [
            { hodId: req.user._id },
            { hod: req.user._id },
            { users: req.user._id },
            { _id: { $in: Array.from(userDeptIds).filter(id => mongoose.Types.ObjectId.isValid(id)).map(id => new mongoose.Types.ObjectId(id)) } }
          ]
        }).select('_id users');
        userDepts.forEach(d => userDeptIds.add(d._id.toString()));

        let isInSameDept = false;
        const assigneeDept = (assignee.department?._id || assignee.department)?.toString();
        if (assigneeDept && userDeptIds.has(assigneeDept)) isInSameDept = true;

        if (!isInSameDept && Array.isArray(assignee.departmentIds)) {
          isInSameDept = assignee.departmentIds.some(d => userDeptIds.has((d?._id || d).toString()));
        }

        if (!isInSameDept) {
          isInSameDept = userDepts.some(d => Array.isArray(d.users) && d.users.some(u => (u?._id || u).toString() === assignee._id.toString()));
        }

        const isReporting = assignee.reportingManager && assignee.reportingManager.toString() === req.user._id.toString();

        if (!isInSameDept && !isReporting) {
          return res.status(403).json({
            success: false,
            message: 'Forbidden: You can only assign tasks to yourself or team members in your department',
          });
        }
      }
    }

    const initialRemarks = [];
    if (remarks) {
      initialRemarks.push({
        text: typeof remarks === 'string' ? remarks : remarks.text,
        addedBy: req.user._id,
        addedAt: new Date(),
      });
    }

    // Process any file uploads sent during task creation to Cloudinary
    const initialAttachments = await handleAllUploadedFiles(req);

    const priorityVal = priority ? priority.toLowerCase() : 'medium';
    const frequencyVal = frequency ? frequency.toLowerCase() : 'one_time';
    const attachmentRuleVal = attachmentRule ? attachmentRule.toLowerCase() : 'optional';

    const task = await Task.create({
      title,
      description: description || '',
      company: req.companyId || req.user?.company || req.body.companyId || null,
      assignedTo: targetAssigneeId,
      assignedBy: req.user._id,
      dueDate: new Date(dueDate),
      priority: ['low', 'medium', 'high', 'urgent'].includes(priorityVal) ? priorityVal : 'medium',
      frequency: frequencyVal,
      frequencyConfig: frequencyConfig || { offConfig: [], customRule: {} },
      attachmentRule: ['compulsory', 'optional', 'not_required'].includes(attachmentRuleVal) ? attachmentRuleVal : 'optional',
      remarks: initialRemarks,
      attachments: initialAttachments,
      status: 'pending',
    });

    await task.populate([
      { path: 'assignedTo', select: 'name email role reportingManager' },
      { path: 'assignedBy', select: 'name email role' },
    ]);

    // Send notifications to creator and assignee asynchronously
    notifyTaskCreated(task, req.user).catch((err) => {
      console.error('[createTask] notifyTaskCreated warning/error:', err.message);
    });

    // Trigger combined digest email (Assigned + Due Soon + Delayed) for this assignee (10s debounce)
    try {
      const { scheduleCombinedDigestForUser } = require('../jobs/recurringTaskJob');
      scheduleCombinedDigestForUser(targetAssigneeId, 10000);
    } catch (_) {}

    // Sync to Master DB for global & enterprise visibility
    syncTaskToMasterDb(task, task.company || req.companyId || req.user?.company).catch(() => { });

    res.status(201).json({
      success: true,
      message: 'Task created successfully',
      data: task,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Get all tasks (scoped automatically by role)
 * @route   GET /api/tasks
 * @access  Private
 */
const getTasks = async (req, res, next) => {
  try {
    const {
      status,
      assignedTo,
      priority,
      frequency,
      attachmentRule,
      dueDateFrom,
      dueDateTo,
      search,
      page = 1,
      limit = 20,
      sortBy = 'dueDate',
      order = 'asc',
    } = req.query;

    // Combine role-injected scope with query filters
    const query = { ...(req.taskScope || {}) };

    if (status) query.status = status.toLowerCase();
    if (priority) query.priority = priority.toLowerCase();
    if (frequency) query.frequency = frequency.toLowerCase();
    if (attachmentRule) query.attachmentRule = attachmentRule.toLowerCase();
    if (assignedTo) query.assignedTo = assignedTo;

    if (dueDateFrom || dueDateTo) {
      query.dueDate = {};
      if (dueDateFrom) query.dueDate.$gte = new Date(dueDateFrom);
      if (dueDateTo) query.dueDate.$lte = new Date(dueDateTo);
    }

    if (search) {
      query.$or = [
        { title: { $regex: search, $options: 'i' } },
        { description: { $regex: search, $options: 'i' } },
      ];
    }

    const pageNum = parseInt(page, 10);
    const limitNum = parseInt(limit, 10);
    const skip = (pageNum - 1) * limitNum;
    const sortOrder = order === 'desc' ? -1 : 1;

    const [tasks, total] = await Promise.all([
      Task.find(query)
        .populate('assignedTo', 'name email role reportingManager')
        .populate('assignedBy', 'name email role')
        .populate('remarks.addedBy', 'name role')
        .sort({ [sortBy]: sortOrder })
        .skip(skip)
        .limit(limitNum),
      Task.countDocuments(query),
    ]);

    res.json({
      success: true,
      count: tasks.length,
      total,
      totalPages: Math.ceil(total / limitNum),
      currentPage: pageNum,
      data: tasks,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Get logged-in user's tasks ("My Tasks")
 * @route   GET /api/tasks/my-tasks
 * @access  Private
 */
const getMyTasks = async (req, res, next) => {
  try {
    const { status, priority, page = 1, limit = 20 } = req.query;
    const query = { assignedTo: req.user._id };

    if (status) query.status = status.toLowerCase();
    if (priority) query.priority = priority.toLowerCase();

    const pageNum = parseInt(page, 10);
    const limitNum = parseInt(limit, 10);
    const skip = (pageNum - 1) * limitNum;

    const [tasks, total] = await Promise.all([
      Task.find(query)
        .populate('assignedBy', 'name email role')
        .populate('remarks.addedBy', 'name role')
        .sort({ dueDate: 1 })
        .skip(skip)
        .limit(limitNum),
      Task.countDocuments(query),
    ]);

    res.json({
      success: true,
      count: tasks.length,
      total,
      totalPages: Math.ceil(total / limitNum),
      currentPage: pageNum,
      data: tasks,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Get task by ID
 * @route   GET /api/tasks/:id
 * @access  Private
 */
const getTaskById = async (req, res, next) => {
  try {
    const task = await Task.findById(req.params.id)
      .populate('assignedTo', 'name email role reportingManager')
      .populate('assignedBy', 'name email role')
      .populate('remarks.addedBy', 'name role')
      .populate('parentTaskId', 'title frequency');

    if (!task) {
      return res.status(404).json({
        success: false,
        message: 'Task not found',
      });
    }

    const hasAccess = await hasTaskAccess(req.user, task);
    if (!hasAccess) {
      return res.status(403).json({
        success: false,
        message: 'Forbidden: You do not have permission to view this task',
      });
    }

    res.json({
      success: true,
      data: task,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Edit task details
 * @route   PUT /api/tasks/:id
 * @access  Private (Admin, Sales Manager: only tasks they created)
 */
const updateTask = async (req, res, next) => {
  try {
    const task = await Task.findById(req.params.id);
    if (!task) {
      return res.status(404).json({
        success: false,
        message: 'Task not found',
      });
    }

    const canModify = await rbacService.canModifyTask(req.user, task);
    if (!canModify) {
      const isAssignee = task.assignedTo && task.assignedTo.toString() === req.user._id.toString();
      const isRevising = req.body.isRevised !== undefined || req.body.revisions !== undefined || req.body.dueDate !== undefined;
      if (!isAssignee && !isRevising) {
        return res.status(403).json({
          success: false,
          message: 'Forbidden: You do not have permission to edit this task',
        });
      }
    }

    const allowedFields = [
      'title',
      'description',
      'assignedTo',
      'dueDate',
      'priority',
      'frequency',
      'frequencyConfig',
      'attachmentRule',
      'isRevised',
      'revisedDate',
      'latestRevisionAt',
      'revisionCount',
      'revisionReason',
      'revisions',
    ];

    if (req.body.revisions || req.body.isRevised) {
      task.markModified('revisions');
      task.latestRevisionAt = req.body.latestRevisionAt ? new Date(req.body.latestRevisionAt) : new Date();
    }
    allowedFields.forEach((field) => {
      if (req.body[field] !== undefined) {
        if (field === 'priority') {
          task[field] = req.body[field].toLowerCase();
        } else if (field === 'attachmentRule') {
          task[field] = req.body[field].toLowerCase();
        } else if (field === 'frequency') {
          task[field] = req.body[field].toLowerCase();
        } else {
          task[field] = req.body[field];
        }
      }
    });

    // Append any newly uploaded files to task attachments
    const newAttachments = await handleAllUploadedFiles(req);
    if (newAttachments && newAttachments.length > 0) {
      task.attachments.push(...newAttachments);
    }

    await task.save();
    syncTaskToMasterDb(task, task.company || req.companyId || req.user?.company).catch(() => { });
    await task.populate([
      { path: 'assignedTo', select: 'name email role' },
      { path: 'assignedBy', select: 'name email role' },
    ]);

    res.json({
      success: true,
      message: 'Task updated successfully',
      data: task,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Update task status (pending/in_progress/completed/delayed/cancelled)
 * @route   PUT /api/tasks/:id/status
 * @access  Private
 */
const updateTaskStatus = async (req, res, next) => {
  try {
    const { status, remarks } = req.body;
    const task = await Task.findById(req.params.id);

    if (!task) {
      return res.status(404).json({
        success: false,
        message: 'Task not found',
      });
    }

    const hasAccess = await hasTaskAccess(req.user, task);
    if (!hasAccess) {
      return res.status(403).json({
        success: false,
        message: 'Forbidden: You do not have permission to update status for this task',
      });
    }

    const validStatuses = ['pending', 'in_progress', 'completed', 'delayed', 'cancelled'];
    const newStatus = status ? status.toLowerCase() : '';

    if (!validStatuses.includes(newStatus)) {
      return res.status(400).json({
        success: false,
        message: `Invalid status. Must be one of: ${validStatuses.join(', ')}`,
      });
    }

    // Strict Permission Check: Check required permission based on status change
    const userRole = (req.user.role || '').toLowerCase();
    const isUnrestricted = userRole === 'super_admin' || userRole === 'owner' || req.user.isCompanyOwner === true || req.user.isCompanyAccount === true;
    if (!isUnrestricted) {
      const perms = Array.isArray(req.user.permissions) ? req.user.permissions : [];
      if (perms.length > 0) {
        if (newStatus === 'completed' && !perms.includes('complete_task')) {
          return res.status(403).json({
            success: false,
            message: 'Access Denied: You do not have permission to complete tasks. Please contact your administrator.',
          });
        }
        if (newStatus === 'in_progress' && !perms.includes('change_status')) {
          return res.status(403).json({
            success: false,
            message: 'Access Denied: You do not have permission to change task status. Please contact your administrator.',
          });
        }
        if (newStatus === 'cancelled' && !perms.includes('cancel_task') && !perms.includes('delete_task')) {
          return res.status(403).json({
            success: false,
            message: 'Access Denied: You do not have permission to cancel tasks. Please contact your administrator.',
          });
        }
      }
    }

    // Sales Executive cannot cancel tasks
    if (newStatus === 'cancelled' && req.user.role === 'sales_executive') {
      return res.status(403).json({
        success: false,
        message: 'Sales Executives are not allowed to cancel tasks',
      });
    }

    if (remarks) {
      task.remarks.push({
        text: typeof remarks === 'string' ? remarks : remarks.text,
        addedBy: req.user._id,
        addedAt: new Date(),
      });
    }

    // Capture any proof file uploaded during status update to Cloudinary
    const uploadedFiles = await handleAllUploadedFiles(req);
    if (uploadedFiles && uploadedFiles.length > 0) {
      task.attachments.push(...uploadedFiles);
    }

    if (newStatus === 'completed') {
      if (task.attachmentRule === 'compulsory' && (!task.attachments || task.attachments.length === 0)) {
        return res.status(400).json({
          success: false,
          message: 'Proof attachment is required before completing this task',
        });
      }
      task.completionDate = new Date();
      task.isOnTime = task.completionDate.getTime() <= new Date(task.dueDate).getTime();
    }

    const oldStatus = task.status;
    task.status = newStatus;
    await task.save();
    syncTaskToMasterDb(task, task.company || req.companyId || req.user?.company).catch(() => { });

    // Recalculate score asynchronously
    computeUserScore(task.assignedTo).catch(() => { });

    // Trigger notification
    notifyTaskStatusChanged(task, req.user, oldStatus, newStatus).catch(() => { });

    res.json({
      success: true,
      message: `Task status updated to '${newStatus}'`,
      data: task,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Complete task (with remarks, proof verification, and isOnTime calculation)
 * @route   PUT /api/tasks/:id/complete
 * @access  Private
 */
const completeTask = async (req, res, next) => {
  try {
    const task = await Task.findById(req.params.id);

    if (!task) {
      return res.status(404).json({
        success: false,
        message: 'Task not found',
      });
    }

    // Strict Permission Check: Non-unrestricted users must have 'complete_task' permission if configured
    const userRole = (req.user.role || '').toLowerCase();
    const isUnrestricted = userRole === 'super_admin' || userRole === 'owner' || req.user.isCompanyOwner === true || req.user.isCompanyAccount === true;
    if (!isUnrestricted) {
      const perms = Array.isArray(req.user.permissions) ? req.user.permissions : [];
      if (perms.length > 0 && !perms.includes('complete_task')) {
        return res.status(403).json({
          success: false,
          message: 'Access Denied: You do not have permission to complete tasks. Please contact your administrator.',
        });
      }
    }

    const hasAccess = await hasTaskAccess(req.user, task);
    if (!hasAccess) {
      return res.status(403).json({
        success: false,
        message: 'Forbidden: You do not have permission to complete this task',
      });
    }

    if (task.status === 'completed') {
      return res.status(400).json({
        success: false,
        message: 'Task is already marked as completed',
      });
    }

    if (task.status === 'cancelled') {
      return res.status(400).json({
        success: false,
        message: 'Cancelled tasks cannot be marked as completed',
      });
    }

    // Handle file upload if sent via multipart form, Base64, or direct URL to Cloudinary
    const filesData = await handleAllUploadedFiles(req);
    if (filesData && filesData.length > 0) {
      task.attachments.push(...filesData);
    }

    // Attachment Rule check
    if (task.attachmentRule === 'compulsory' && (!task.attachments || task.attachments.length === 0)) {
      return res.status(400).json({
        success: false,
        message: 'Proof attachment is required to complete this task',
        field: 'proofFile',
      });
    }

    const remarksText = req.body.completionRemarks || req.body.remarks || req.body.text;
    if (remarksText) {
      task.remarks.push({
        text: typeof remarksText === 'string' ? remarksText : remarksText.text,
        addedBy: req.user._id,
        addedAt: new Date(),
      });
    }

    const now = new Date();
    const isOnTime = now.getTime() <= new Date(task.dueDate).getTime();

    task.status = 'completed';
    task.completionDate = now;
    task.isOnTime = isOnTime;

    await task.save();
    syncTaskToMasterDb(task, task.company || req.companyId || req.user?.company).catch(() => { });
    await task.populate([
      { path: 'assignedTo', select: 'name email role' },
      { path: 'assignedBy', select: 'name email role' },
      { path: 'remarks.addedBy', select: 'name role' },
    ]);

    // Recalculate score asynchronously
    computeUserScore(task.assignedTo).catch(() => { });

    // Trigger notification
    notifyTaskCompleted(task, req.user).catch(() => { });

    res.json({
      success: true,
      message: `Task marked as completed (${isOnTime ? 'On Time' : 'Delayed'})`,
      data: task,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Cancel task
 * @route   PUT /api/tasks/:id/cancel
 * @access  Private (Admin, Sales Manager)
 */
const cancelTask = async (req, res, next) => {
  try {
    const task = await Task.findById(req.params.id);
    if (!task) {
      return res.status(404).json({
        success: false,
        message: 'Task not found',
      });
    }

    if (req.user.role === 'sales_executive') {
      return res.status(403).json({
        success: false,
        message: 'Sales Executives are not allowed to cancel tasks',
      });
    }

    const hasAccess = await hasTaskAccess(req.user, task);
    if (!hasAccess) {
      return res.status(403).json({
        success: false,
        message: 'Forbidden: You do not have permission to cancel this task',
      });
    }

    const remarksText = req.body.remarks || req.body.text;
    if (remarksText) {
      task.remarks.push({
        text: typeof remarksText === 'string' ? remarksText : remarksText.text,
        addedBy: req.user._id,
        addedAt: new Date(),
      });
    }

    task.status = 'cancelled';
    await task.save();
    syncTaskToMasterDb(task, task.company || req.companyId || req.user?.company).catch(() => { });

    // Trigger notification
    notifyTaskCancelled(task, req.user).catch(() => { });

    res.json({
      success: true,
      message: 'Task marked as cancelled',
      data: task,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Add remark to task
 * @route   POST /api/tasks/:id/remarks
 * @access  Private
 */
const addRemark = async (req, res, next) => {
  try {
    const { text } = req.body;
    if (!text || text.trim() === '') {
      return res.status(400).json({
        success: false,
        message: 'Remark text is required',
      });
    }

    const task = await Task.findById(req.params.id);
    if (!task) {
      return res.status(404).json({
        success: false,
        message: 'Task not found',
      });
    }

    const hasAccess = await hasTaskAccess(req.user, task);
    if (!hasAccess) {
      return res.status(403).json({
        success: false,
        message: 'Forbidden: You do not have permission to add remarks to this task',
      });
    }

    task.remarks.push({
      text: text.trim(),
      addedBy: req.user._id,
      addedAt: new Date(),
    });

    await task.save();
    await task.populate('remarks.addedBy', 'name role');

    // Trigger notification
    notifyTaskRemarkAdded(task, req.user, text.trim()).catch(() => { });

    res.status(201).json({
      success: true,
      message: 'Remark added successfully',
      data: task.remarks,
    });
  } catch (error) {
    next(error);
  }
};

/**uploadProofFile
 * @desc    Upload & add attachment to task
 * @route   POST /api/tasks/:id/attachments
 * @access  Private
 */
const addAttachment = async (req, res, next) => {
  try {
    const task = await Task.findById(req.params.id);
    if (!task) {
      return res.status(404).json({
        success: false,
        message: 'Task not found',
      });
    }

    const hasAccess = await hasTaskAccess(req.user, task);
    if (!hasAccess) {
      return res.status(403).json({
        success: false,
        message: 'Forbidden: You do not have permission to add attachments to this task',
      });
    }

    const filesData = await handleAllUploadedFiles(req);
    if (!filesData || filesData.length === 0) {
      return res.status(400).json({
        success: false,
        message: 'File or fileUrl is required',
      });
    }

    task.attachments.push(...filesData);
    await task.save();

    // Trigger notification
    notifyTaskAttachmentAdded(task, req.user).catch(() => { });

    res.status(201).json({
      success: true,
      message: filesData.some((f) => f.publicId)
        ? 'Attachment(s) uploaded to Cloudinary successfully'
        : 'Attachment(s) uploaded successfully',
      data: task.attachments,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Delete/Cancel task
 * @route   DELETE /api/tasks/:id
 * @access  Private (Admin, Sales Manager)
 */
const deleteTask = async (req, res, next) => {
  try {
    const task = await Task.findById(req.params.id);
    if (!task) {
      return res.status(404).json({
        success: false,
        message: 'Task not found',
      });
    }

    const canDel = await rbacService.canModifyTask(req.user, task);
    if (!canDel) {
      return res.status(403).json({
        success: false,
        message: 'Forbidden: You do not have permission to delete this task',
      });
    }

    await task.deleteOne();
    try {
      const mongoose = require('mongoose');
      if (mongoose.models['Task']) {
        await mongoose.models['Task'].findByIdAndDelete(task._id);
      }
    } catch (e) { }

    res.json({
      success: true,
      message: 'Task deleted successfully',
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Task Dashboard overview (auto-scoped by role)
 * @route   GET /api/tasks/dashboard
 * @access  Private
 */
const getTaskDashboard = async (req, res, next) => {
  try {
    const now = new Date();
    const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 0, 0, 0, 0);
    const endOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 23, 59, 59, 999);

    const filter = req.taskScope || {};

    const [statusCounts, todayDueTasks, overdueTasks, recentTasks] = await Promise.all([
      Task.aggregate([
        { $match: filter },
        {
          $group: {
            _id: null,
            total: { $sum: 1 },
            pending: { $sum: { $cond: [{ $eq: ['$status', 'pending'] }, 1, 0] } },
            inProgress: { $sum: { $cond: [{ $eq: ['$status', 'in_progress'] }, 1, 0] } },
            completed: { $sum: { $cond: [{ $eq: ['$status', 'completed'] }, 1, 0] } },
            delayed: { $sum: { $cond: [{ $eq: ['$status', 'delayed'] }, 1, 0] } },
            cancelled: { $sum: { $cond: [{ $eq: ['$status', 'cancelled'] }, 1, 0] } },
            onTimeCompleted: {
              $sum: { $cond: [{ $and: [{ $eq: ['$status', 'completed'] }, { $eq: ['$isOnTime', true] }] }, 1, 0] },
            },
            delayedCompleted: {
              $sum: { $cond: [{ $and: [{ $eq: ['$status', 'completed'] }, { $eq: ['$isOnTime', false] }] }, 1, 0] },
            },
          },
        },
      ]),
      Task.find({
        ...filter,
        dueDate: { $gte: startOfToday, $lte: endOfToday },
        status: { $in: ['pending', 'in_progress'] },
      })
        .populate('assignedTo', 'name email role')
        .populate('assignedBy', 'name email role')
        .sort({ dueDate: 1 })
        .limit(10),
      Task.find({
        ...filter,
        dueDate: { $lt: startOfToday },
        status: { $in: ['pending', 'in_progress', 'delayed'] },
      })
        .populate('assignedTo', 'name email role')
        .populate('assignedBy', 'name email role')
        .sort({ dueDate: 1 })
        .limit(10),
      Task.find(filter)
        .populate('assignedTo', 'name email role')
        .populate('assignedBy', 'name email role')
        .sort({ createdAt: -1 })
        .limit(10),
    ]);

    const counts = statusCounts[0] || {
      total: 0,
      pending: 0,
      inProgress: 0,
      completed: 0,
      delayed: 0,
      cancelled: 0,
      onTimeCompleted: 0,
      delayedCompleted: 0,
    };

    const completionRate = counts.total > 0 ? Math.round((counts.completed / counts.total) * 100 * 10) / 10 : 0;
    const onTimeRate = counts.completed > 0 ? Math.round((counts.onTimeCompleted / counts.completed) * 100 * 10) / 10 : 0;

    res.json({
      success: true,
      data: {
        summary: {
          ...counts,
          completionRate,
          onTimeRate,
        },
        todayDueTasks,
        overdueTasks,
        recentTasks,
      },
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Direct standalone file upload (Cloudinary / local fallback)
 * @route   POST /api/tasks/upload
 * @access  Private
 */
const uploadProofFile = async (req, res, next) => {
  try {
    const fileData = await handleUploadedFile(req);
    if (!fileData) {
      return res.status(400).json({
        success: false,
        message: 'No file uploaded or fileUrl provided',
      });
    }

    res.status(201).json({
      success: true,
      message: fileData.publicId
        ? 'File uploaded to Cloudinary successfully'
        : 'File uploaded locally successfully',
      storage: fileData.publicId ? 'cloudinary' : 'local',
      fileUrl: fileData.fileUrl,
      url: fileData.fileUrl,
      secure_url: fileData.fileUrl,
      data: fileData,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Upload Camera Photo Proof directly to Cloudinary
 * @route   POST /api/tasks/camera-upload (or /upload-camera)
 * @access  Private
 */
const uploadCameraProof = async (req, res, next) => {
  try {
    req.body.sourceType = 'camera';
    const folder = process.env.CLOUDINARY_FOLDER
      ? `${process.env.CLOUDINARY_FOLDER}/camera`
      : 'nexton/task-proof/camera';

    const fileData = await handleUploadedFile(req, folder);
    if (!fileData) {
      return res.status(400).json({
        success: false,
        message: 'No camera photo provided. Please send cameraPhoto (Base64 data URI or file), cameraImage, or capturedImage.',
      });
    }

    res.status(201).json({
      success: true,
      message: 'Camera photo uploaded to Cloudinary successfully',
      sourceType: 'camera',
      storage: fileData.publicId ? 'cloudinary' : 'local',
      fileUrl: fileData.fileUrl,
      url: fileData.fileUrl,
      secure_url: fileData.fileUrl,
      data: fileData,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Attach Camera Photo Proof directly to a Task in Cloudinary
 * @route   POST /api/tasks/:id/camera-proof
 * @access  Private
 */
const addCameraProofToTask = async (req, res, next) => {
  try {
    const task = await Task.findById(req.params.id);
    if (!task) {
      return res.status(404).json({
        success: false,
        message: 'Task not found',
      });
    }

    const hasAccess = await hasTaskAccess(req.user, task);
    if (!hasAccess) {
      return res.status(403).json({
        success: false,
        message: 'Forbidden: You do not have permission to attach proof to this task',
      });
    }

    req.body.sourceType = 'camera';
    const folder = process.env.CLOUDINARY_FOLDER
      ? `${process.env.CLOUDINARY_FOLDER}/camera`
      : 'nexton/task-proof/camera';

    const fileData = await handleUploadedFile(req, folder);
    if (!fileData) {
      return res.status(400).json({
        success: false,
        message: 'No camera photo provided. Please send cameraPhoto (Base64 data URI or file), cameraImage, or capturedImage.',
      });
    }

    task.attachments.push(fileData);

    const remarkText = req.body.remark || req.body.remarks || req.body.text;
    if (remarkText) {
      task.remarks.push({
        text: typeof remarkText === 'string' ? remarkText.trim() : remarkText.text,
        addedBy: req.user._id,
        addedAt: new Date(),
      });
    }

    await task.save();

    // Trigger notification
    notifyTaskAttachmentAdded(task, req.user).catch(() => { });

    res.status(201).json({
      success: true,
      message: 'Camera photo proof attached to task and stored in Cloudinary successfully',
      sourceType: 'camera',
      data: {
        attachment: fileData,
        attachments: task.attachments,
        taskId: task._id,
      },
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Manually trigger 24-hour reminder email scanner (Admin only)
 * @route   POST /api/tasks/alerts/trigger-24h-reminders
 * @access  Private (Admin)
 */
const trigger24hRemindersNow = async (req, res, next) => {
  try {
    const { sendCombinedUserDigests } = require('../jobs/recurringTaskJob');
    const sentEmails = await sendCombinedUserDigests(true);
    return res.status(200).json({
      success: true,
      message: `Combined task summary digest executed successfully. Dispatched ${sentEmails} combined email(s).`,
      processedCount: sentEmails,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Send instant email alert for a specific task (24h reminder or overdue)
 * @route   POST /api/tasks/:id/send-email-alert
 * @access  Private (Admin, Sales Manager)
 */
const sendTaskEmailAlertNow = async (req, res, next) => {
  try {
    const { type } = req.body; // '24h_reminder' or 'overdue'
    const task = await Task.findById(req.params.id)
      .populate('assignedTo', 'name email')
      .populate('assignedBy', 'name email');

    if (!task) {
      return res.status(404).json({ success: false, message: 'Task not found' });
    }

    const {
      sendTask24hReminderEmail,
      sendTaskOverdueEmail,
    } = require('../utils/taskEmailService');

    let result;
    if (type === 'overdue') {
      result = await sendTaskOverdueEmail(task, task.assignedTo, task.assignedBy);
    } else {
      result = await sendTask24hReminderEmail(task, task.assignedTo, task.assignedBy);
    }

    return res.status(200).json({
      success: true,
      message: `Email alert dispatched successfully to ${task.assignedTo?.email}`,
      data: {
        taskTitle: task.title,
        recipient: task.assignedTo?.email,
        result,
      },
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Bulk import tasks from Excel / JSON rows
 * @route   POST /api/tasks/import
 * @access  Private (Admin / Permitted Users)
 */
const importTasks = async (req, res, next) => {
  try {
    const userRole = (req.user.role || '').toLowerCase();
    const isAdmin =
      userRole === 'super_admin' ||
      userRole === 'admin' ||
      userRole === 'owner' ||
      req.user.isCompanyOwner === true ||
      req.user.isCompanyAccount === true;

    if (!isAdmin) {
      const perms = Array.isArray(req.user.permissions) ? req.user.permissions : [];
      if (perms.length > 0 && !perms.includes('create_task')) {
        return res.status(403).json({
          success: false,
          message: 'Access Denied: You do not have permission to import or create tasks. Please contact your administrator.',
        });
      }
    }

    const rawTasks = Array.isArray(req.body?.tasks) ? req.body.tasks : [];
    if (rawTasks.length === 0) {
      return res.status(400).json({
        success: false,
        message: 'No tasks provided for import.',
      });
    }

    const mongoose = require('mongoose');
    const { parseDueDateToEndOfDay } = require('../utils/dateHelper');

    const companyId =
      req.companyId ||
      req.user?.company?._id ||
      req.user?.company ||
      req.body?.companyId ||
      req.body?.company ||
      null;

    // Preload company users for fast email / ID lookup
    const userFilter = companyId && mongoose.Types.ObjectId.isValid(companyId)
      ? { company: companyId, isActive: { $ne: false } }
      : { isActive: { $ne: false } };
    const companyUsers = await User.find(userFilter).select('_id name email role company department departmentIds reportingManager');

    const userById = new Map();
    const userByEmail = new Map();
    companyUsers.forEach((u) => {
      userById.set(u._id.toString(), u);
      if (u.email) userByEmail.set(u.email.toLowerCase().trim(), u);
    });

    const allowedPriorities = ['low', 'medium', 'high', 'urgent'];
    const allowedFrequencies = [
      'one_time',
      'daily',
      'weekly',
      'fortnight',
      'fortnightly',
      'monthly',
      'quarterly',
      'yearly',
      'fourth_quarterly',
      'custom',
    ];
    const allowedAttachmentRules = ['compulsory', 'optional', 'not_required'];

    const importedTasks = [];
    const errors = [];
    const groupedByAssignee = new Map();

    for (let i = 0; i < rawTasks.length; i++) {
      const row = rawTasks[i] || {};
      const rowNum = row._rowNumber || i + 2;
      const title = String(row.title || '').trim();
      const description = String(row.description || '').trim();
      const rawEmail = String(row.assignedToEmail || row.email || '').trim().toLowerCase();
      const rawAssigneeId = row.assignedTo ? String(row.assignedTo).trim() : '';

      if (!title) {
        errors.push({ row: rowNum, title: '(Empty)', reason: 'Task title is required' });
        continue;
      }

      // Resolve assignee strictly within company
      let assignee = null;
      if (rawAssigneeId && mongoose.Types.ObjectId.isValid(rawAssigneeId)) {
        assignee = userById.get(rawAssigneeId) || (await User.findById(rawAssigneeId));
      }
      if (!assignee && rawEmail) {
        assignee = userByEmail.get(rawEmail);
      }

      if (!assignee) {
        errors.push({
          row: rowNum,
          title,
          reason: rawEmail
            ? `User not found in company for email "${rawEmail}"`
            : 'Assigned To (Email) is required',
        });
        continue;
      }

      // Cross-company check
      const assigneeCompanyId = (assignee.company?._id || assignee.company)?.toString();
      if (req.user.role !== 'super_admin' && companyId && assigneeCompanyId && assigneeCompanyId !== companyId.toString()) {
        errors.push({
          row: rowNum,
          title,
          reason: `User "${assignee.email}" belongs to another company`,
        });
        continue;
      }

      // Sales Manager scope check
      if (req.user.role === 'sales_manager' && assignee._id.toString() !== req.user._id.toString()) {
        const isDirectReport = assignee.reportingManager && assignee.reportingManager.toString() === req.user._id.toString();
        if (!isDirectReport) {
          errors.push({
            row: rowNum,
            title,
            reason: `You can only assign tasks to team members who report to you (${assignee.email})`,
          });
          continue;
        }
      }

      // Parse due date + optional dueTime (HH:MM)
      let parsedDue = parseDueDateToEndOfDay(row.dueDate);
      if (!parsedDue && row.dueDate) {
        const d = new Date(row.dueDate);
        if (!isNaN(d.getTime())) parsedDue = d;
      }
      if (!parsedDue) {
        errors.push({
          row: rowNum,
          title,
          reason: `Invalid due date "${row.dueDate || ''}" (use YYYY-MM-DD)`,
        });
        continue;
      }

      const rawTime = String(row.dueTime || '').trim();
      if (/^\d{1,2}:\d{2}$/.test(rawTime)) {
        const [hh, mm] = rawTime.split(':').map(Number);
        if (hh >= 0 && hh <= 23 && mm >= 0 && mm <= 59) {
          parsedDue = new Date(parsedDue);
          parsedDue.setHours(hh, mm, 0, 0);
        }
      }

      const pVal = String(row.priority || 'medium').toLowerCase().trim();
      const fVal = String(row.frequency || 'one_time').toLowerCase().trim().replace(/\s+/g, '_');
      const aVal = String(row.attachmentRule || 'optional').toLowerCase().trim().replace(/\s+/g, '_');

      const created = await Task.create({
        title,
        description,
        company: companyId || assignee.company || null,
        assignedTo: assignee._id,
        assignedBy: req.user._id,
        dueDate: parsedDue,
        priority: allowedPriorities.includes(pVal) ? pVal : 'medium',
        frequency: allowedFrequencies.includes(fVal) ? fVal : 'one_time',
        frequencyConfig: { offConfig: [], customRule: {} },
        attachmentRule: allowedAttachmentRules.includes(aVal) ? aVal : 'optional',
        status: 'pending',
        isAssignmentEmailSent: true,
      });

      await created.populate([
        { path: 'assignedTo', select: 'name email role reportingManager' },
        { path: 'assignedBy', select: 'name email role' },
      ]);

      importedTasks.push(created);

      // Sync to Master DB asynchronously
      syncTaskToMasterDb(created, created.company || companyId).catch(() => { });

      // Create in-app bell notification for assignee (email is sent grouped below)
      try {
        const Notification = require('../models/Notification');
        await Notification.create({
          recipient: assignee._id,
          sender: req.user._id,
          taskId: created._id,
          type: 'task_assigned',
          typeKey: 'TASK_ASSIGNED',
          title: 'New Task Assigned',
          message: `${req.user?.name || 'Admin'} assigned you a new task: "${created.title}".`,
          renderedMessage: `${req.user?.name || 'Admin'} assigned you a new task: "${created.title}".`,
          channel: 'IN_APP',
          status: 'SENT',
          meta: { priority: created.priority, dueDate: created.dueDate, company: created.company },
        });
      } catch (_) {}

      const uid = assignee._id.toString();
      if (!groupedByAssignee.has(uid)) {
        groupedByAssignee.set(uid, { user: assignee, tasks: [] });
      }
      groupedByAssignee.get(uid).tasks.push(created);
    }

    // Send 1 grouped digest email per user (non-blocking)
    if (groupedByAssignee.size > 0) {
      try {
        const { sendGroupedTaskDigestEmail } = require('../services/emailService');
        if (typeof sendGroupedTaskDigestEmail === 'function') {
          Promise.allSettled(
            Array.from(groupedByAssignee.values()).map(({ user, tasks: userTasks }) =>
              sendGroupedTaskDigestEmail({
                user,
                tasks: userTasks,
                mode: 'assigned',
                assignedBy: req.user,
              })
            )
          ).catch(() => { });
        }
      } catch (_) { }
    }

    return res.status(201).json({
      success: true,
      message: `Imported ${importedTasks.length} task(s)${errors.length > 0 ? `, ${errors.length} failed` : ''}`,
      data: {
        total: rawTasks.length,
        importedCount: importedTasks.length,
        failedCount: errors.length,
        importedTasks,
        errors,
      },
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  createTask,
  importTasks,
  getTasks,
  getMyTasks,
  getTaskById,
  updateTask,
  updateTaskStatus,
  completeTask,
  cancelTask,
  addRemark,
  addAttachment,
  uploadProofFile,
  uploadCameraProof,
  addCameraProofToTask,
  deleteTask,
  getTaskDashboard,
  trigger24hRemindersNow,
  sendTaskEmailAlertNow,
};
