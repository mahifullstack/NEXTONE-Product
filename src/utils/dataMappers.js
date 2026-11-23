/**
 * Data mappers to translate between Nexton Live Backend API schemas
 * and the Frontend UI state models.
 */


// Helper to capitalize string
const capitalize = (str) => {
  if (!str) return '';
  return str.charAt(0).toUpperCase() + str.slice(1).toLowerCase();
};

/**
 * Converts a 24-hour time string "HH:mm" to 12-hour AM/PM format "hh:mm AM/PM"
 * e.g. '18:00' → '06:00 PM', '09:30' → '09:30 AM', '00:00' → '12:00 AM'
 * Falls back to '06:00 PM' for invalid/empty input.
 * @param {string} time24 - Time in "HH:mm" format
 * @returns {string} - Time in "hh:mm AM/PM" format
 */
export function formatTime12(time24) {
  if (!time24 || typeof time24 !== 'string') return '06:00 PM';
  const parts = time24.split(':');
  if (parts.length < 2) return '06:00 PM';
  let h = parseInt(parts[0], 10);
  const min = parts[1].padStart(2, '0');
  if (isNaN(h)) return '06:00 PM';
  const amPm = h >= 12 ? 'PM' : 'AM';
  if (h > 12) h -= 12;
  else if (h === 0) h = 12;
  return `${String(h).padStart(2, '0')}:${min} ${amPm}`;
}


/**
 * Maps a backend Task document to the frontend Task object
 * @param {object} bTask - Backend task from MongoDB/Express API
 * @returns {object} - Frontend task format
 */
export function backendTaskToFrontend(bTask) {
  if (!bTask) return null;

  const assignedUser = bTask.assignedTo && typeof bTask.assignedTo === 'object'
    ? bTask.assignedTo
    : null;

  const assignedByUser = bTask.assignedBy && typeof bTask.assignedBy === 'object'
    ? bTask.assignedBy
    : null;

  const doerId = assignedUser ? assignedUser._id : (bTask.assignedTo || '');
  const doerName = assignedUser ? assignedUser.name : 'Assigned Member';
  const assignedByName = assignedByUser ? assignedByUser.name : 'System Admin';

  // Priority mapping: 'urgent' | 'high' | 'medium' | 'low' -> 'Urgent' | 'High' | 'Medium' | 'Low'
  const priority = bTask.priority ? capitalize(bTask.priority) : 'Medium';

  // Status mapping: 'pending' | 'in_progress' | 'completed' | 'delayed' | 'cancelled'
  let status = 'Pending';
  if (bTask.status === 'in_progress') status = 'In Progress';
  else if (bTask.status === 'completed') status = 'Completed';
  else if (bTask.status === 'delayed') status = 'Delayed';
  else if (bTask.status === 'cancelled') status = 'Cancelled';
  else if (bTask.status === 'pending') status = 'Pending';
  else status = capitalize(bTask.status || 'Pending');

  // Frequency mapping: 'one_time' | 'daily' | 'weekly' | 'monthly' | 'quarterly' | 'fourth_quarterly' | 'yearly'
  let frequency = 'One-Time';
  const rawFreq = (bTask.frequency || '').toLowerCase().replace(/[\s-]/g, '_');
  if (rawFreq === 'one_time' || rawFreq === 'once') frequency = 'One-Time';
  else if (rawFreq === 'daily') frequency = 'Daily';
  else if (rawFreq === 'weekly') frequency = 'Weekly';
  else if (rawFreq === 'fortnightly' || rawFreq === 'fortnight' || rawFreq === '15_days') frequency = 'Fortnightly';
  else if (rawFreq === 'monthly') frequency = 'Monthly';
  else if (rawFreq === 'quarterly') frequency = 'Quarterly';
  else if (rawFreq === 'fourth_quarterly') frequency = 'Fourth-Quarterly';
  else if (rawFreq === 'half_yearly' || rawFreq === 'half_year' || rawFreq === 'semi_annually') frequency = 'Half-Yearly';
  else if (rawFreq === 'yearly') frequency = 'Yearly';
  else frequency = capitalize(bTask.frequency || 'One-Time');

  // Due date & time parsing
  // IMPORTANT: Use local time methods (getHours/getMinutes) NOT toISOString() which returns UTC.
  // e.g. IST 18:29 stored as UTC would give 12:59 via toISOString — wrong!
  let dueDate = '';
  let dueTime = '18:00';

  // Check if task was revised and extract latest revision details
  let latestRevisionDate = null;
  let latestRevisionTime = null;
  if (Array.isArray(bTask.revisions) && bTask.revisions.length > 0) {
    const lastRev = bTask.revisions[bTask.revisions.length - 1];
    if (lastRev?.newDate) latestRevisionDate = lastRev.newDate;
    if (lastRev?.newTime) latestRevisionTime = lastRev.newTime;
  }

  const isTaskRevised = Boolean(
    bTask.isRevised ||
    bTask.revisedDate ||
    (typeof bTask.revisionCount === 'number' && bTask.revisionCount > 0) ||
    latestRevisionDate ||
    (Array.isArray(bTask.revisions) && bTask.revisions.length > 0)
  );

  // If revised, active due date is revisedDate / latestRevisionDate, otherwise bTask.dueDate
  const rawDateVal = (isTaskRevised && (bTask.revisedDate || latestRevisionDate))
    ? (bTask.revisedDate || latestRevisionDate)
    : (bTask.dueDate || bTask.scheduledDate || bTask.taskDate || bTask.revisedDate || latestRevisionDate);

  if (rawDateVal) {
    const d = new Date(rawDateVal);
    if (!isNaN(d.getTime())) {
      // Extract local date components
      const y = d.getFullYear();
      const mo = String(d.getMonth() + 1).padStart(2, '0');
      const day = String(d.getDate()).padStart(2, '0');
      dueDate = `${y}-${mo}-${day}`;
      // Extract local time components
      const h = String(d.getHours()).padStart(2, '0');
      const min = String(d.getMinutes()).padStart(2, '0');
      const extractedTime = `${h}:${min}`;
      // Normalize bad default times (12:59 is UTC artifact of IST 18:29, 00:00 is midnight)
      if (extractedTime === '12:59' || extractedTime === '00:00' || extractedTime === '18:29') {
        dueTime = '18:00';
      } else {
        dueTime = extractedTime;
      }
    } else if (typeof rawDateVal === 'string' && /^\d{4}-\d{2}-\d{2}/.test(rawDateVal)) {
      dueDate = rawDateVal.slice(0, 10);
    }
  }

  if (bTask.dueTime) {
    dueTime = bTask.dueTime;
  }
  if (isTaskRevised && (latestRevisionTime || bTask.dueTime)) {
    dueTime = latestRevisionTime || bTask.dueTime || dueTime;
  }

  // Score status determination
  let scoreStatus = undefined;
  if (bTask.isOnTime === true) scoreStatus = 'onTime';
  else if (bTask.isOnTime === false) scoreStatus = 'delayed';

  const remarksList = Array.isArray(bTask.remarks) ? bTask.remarks : [];
  const latestRemark = remarksList.length > 0 ? remarksList[remarksList.length - 1] : null;

  return {
    id: bTask._id || bTask.id,
    // Use backend-generated sequential code (TSK-001, TSK-002, ...) if available
    // For older tasks without code, derive from _id suffix as fallback
    code: bTask.code || `TSK-${(bTask._id || '').slice(-3).toUpperCase()}`,
    title: bTask.title || 'Untitled Task',
    description: bTask.description || '',
    taskType: bTask.category || bTask.taskType || 'General Task',
    priority,
    status,
    doerId,
    doerName,
    assignedBy: assignedByName,
    assignedTo: bTask.assignedTo,
    department: assignedUser?.role === 'sales_executive' ? 'Sales Operations' : 'Management',
    frequency,
    dueDate,
    dueTime,
    slaHours: bTask.slaHours || 24,
    requiresAttachment: bTask.attachmentRule === 'compulsory',
    attachmentRule: bTask.attachmentRule || 'optional',
    attachments: (() => {
      const backendBaseUrl = import.meta.env.VITE_BACKEND_URL || '';
      const rawList = Array.isArray(bTask.attachments) ? bTask.attachments : [];
      // Deduplicate attachments so only 1 unique proof attachment is returned
      const seenNames = new Set();
      const uniqueRaw = [];
      for (let i = rawList.length - 1; i >= 0; i--) {
        const item = rawList[i];
        if (!item) continue;
        const key = (item.originalName || item.name || item.fileName || item.fileUrl || 'proof').trim().toLowerCase();
        if (!seenNames.has(key)) {
          seenNames.add(key);
          uniqueRaw.unshift(item);
        }
      }
      return uniqueRaw.map((att) => {
        const rawUrl = att.fileUrl || att.url || att.secure_url || att.path || '';
        const fullUrl = rawUrl.startsWith('http://') || rawUrl.startsWith('https://')
          ? rawUrl
          : rawUrl ? `${backendBaseUrl}${rawUrl.startsWith('/') ? '' : '/'}${rawUrl}` : '';
        const resolvedName = att.originalName || att.name || att.fileName || (rawUrl ? rawUrl.split('/').pop() : 'Proof Document');
        return {
          id: att._id || att.id,
          _id: att._id || att.id,
          name: resolvedName,
          originalName: resolvedName,
          fileName: resolvedName,
          fileUrl: fullUrl,
          url: fullUrl,
          secure_url: fullUrl,
          size: att.fileSize || att.size || 0,
          fileSize: att.fileSize || att.size || 0,
          type: att.fileType || att.type || (resolvedName.includes('.') ? resolvedName.split('.').pop() : 'file'),
          fileType: att.fileType || att.type || (resolvedName.includes('.') ? resolvedName.split('.').pop() : 'file'),
          uploadedAt: att.uploadedAt || att.createdAt || new Date().toISOString(),
          publicId: att.publicId || null,
          isCloudinary: !!(att.publicId || (fullUrl && fullUrl.includes('cloudinary')))
        };
      }).filter(Boolean);
    })(),
    proofAttached: (Array.isArray(bTask.attachments) && bTask.attachments.length > 0) || !!bTask.proofAttached || !!bTask.proofFileName,
    proofFileName: bTask.proofFileName || (Array.isArray(bTask.attachments) && bTask.attachments.length > 0 ? (bTask.attachments[bTask.attachments.length - 1].originalName || bTask.attachments[bTask.attachments.length - 1].name) : null),
    proofFileUrl: bTask.proofFileUrl || (Array.isArray(bTask.attachments) && bTask.attachments.length > 0 ? (bTask.attachments[bTask.attachments.length - 1].fileUrl || bTask.attachments[bTask.attachments.length - 1].url) : null),
    isRevised: isTaskRevised,
    revisedDate: bTask.revisedDate || latestRevisionDate || (isTaskRevised ? dueDate : null),
    revisionCount: typeof bTask.revisionCount === 'number'
      ? bTask.revisionCount
      : (Array.isArray(bTask.revisions) && bTask.revisions.length > 0
          ? bTask.revisions.length
          : (remarksList.filter(r => (typeof r === 'string' ? r : r.text || '').toLowerCase().includes('revise')).length || (bTask.isRevised ? 1 : 0))),
    revisions: Array.isArray(bTask.revisions) ? bTask.revisions : [],
    revisionReason: bTask.revisionReason || (Array.isArray(bTask.revisions) && bTask.revisions.length > 0 ? bTask.revisions[bTask.revisions.length - 1].reason : '') || '',
    latestRevisionReason: bTask.revisionReason || (Array.isArray(bTask.revisions) && bTask.revisions.length > 0 ? bTask.revisions[bTask.revisions.length - 1].reason : '') || '',
    latestRevisionAt: bTask.latestRevisionAt || (Array.isArray(bTask.revisions) && bTask.revisions.length > 0 ? bTask.revisions[bTask.revisions.length - 1].revisedAt : null) || bTask.updatedAt || null,
    remarks: remarksList,
    completionNotes: bTask.completionNotes || (bTask.status === 'completed' ? (latestRemark?.text || '') : (latestRemark && !latestRemark.text?.includes('[REVISED') ? latestRemark.text : '')),
    completedAt: bTask.completionDate ? new Date(bTask.completionDate).toISOString().slice(0, 10) : undefined,
    completionDate: bTask.completionDate,
    createdAt: bTask.createdAt ? new Date(bTask.createdAt).toISOString().slice(0, 10) : new Date().toISOString().slice(0, 10),
    createdDate: bTask.createdDate,
    isOnTime: bTask.isOnTime,
    scoreStatus,
    scoreDelta: scoreStatus === 'onTime' ? 10 : scoreStatus === 'delayed' ? -10 : 0,
    _raw: bTask
  };
}

/**
 * Maps a frontend Task object to the live backend creation payload
 * @param {object} fTask - Frontend task form data
 * @param {Array} usersList - Optional list of live backend users to resolve ID
 * @returns {object} - Backend creation payload
 */
export function frontendTaskToBackend(fTask, usersList = []) {
  // Resolve assignedTo ID (check if it's already an ObjectId or find in users)
  let assignedToId = fTask.doerId || fTask.assignedTo;
  if (usersList.length > 0 && assignedToId) {
    const matched = usersList.find(u => 
      u._id === assignedToId || 
      u.id === assignedToId ||
      (fTask.doerName && u.name === fTask.doerName) ||
      (fTask.doerEmail && u.email === fTask.doerEmail)
    );
    if (matched && (matched._id || matched.id)) {
      assignedToId = matched._id || matched.id;
    }
  }

  // If still not a valid 24-char ObjectId, find a valid user or omit it so backend assigns safely
  const isValidHexId = (id) => typeof id === 'string' && id.length === 24 && /^[0-9a-fA-F]{24}$/.test(id);
  if (!isValidHexId(assignedToId)) {
    const fallbackUser = usersList.find(u => isValidHexId(u._id) || isValidHexId(u.id));
    if (fallbackUser) {
      assignedToId = fallbackUser._id || fallbackUser.id;
    } else {
      assignedToId = undefined;
    }
  }

  // Priority mapping: 'Urgent' -> 'urgent', etc.
  const priority = (fTask.priority || 'medium').toLowerCase();

  // Frequency mapping: 'One-Time' -> 'one_time', etc.
  let frequency = 'one_time';
  const fLower = (fTask.frequency || '').toLowerCase().replace(/[\s-]/g, '_');
  if (fLower === 'once' || fLower === 'one_time') frequency = 'one_time';
  else if (fLower === 'daily') frequency = 'daily';
  else if (fLower === 'weekly') frequency = 'weekly';
  else if (fLower === 'fortnightly' || fLower === 'fortnight' || fLower === '15_days') frequency = 'fortnightly';
  else if (fLower === 'monthly') frequency = 'monthly';
  else if (fLower === 'quarterly') frequency = 'quarterly';
  else if (fLower === 'fourth_quarterly') frequency = 'fourth_quarterly';
  else if (fLower === 'half_yearly' || fLower === 'half_year' || fLower === 'semi_annually') frequency = 'half_yearly';
  else if (fLower === 'yearly') frequency = 'yearly';
  else frequency = 'one_time';

  // Attachment rule
  let attachmentRule = 'optional';
  if (fTask.requiresAttachment || fTask.attachmentRule === 'compulsory') {
    attachmentRule = 'compulsory';
  }

  // Due Date ISO string
  // IMPORTANT: Do NOT append 'Z' — that forces UTC interpretation.
  // Parse as local time so IST 18:00 stays 18:00, not shifted to UTC 12:30.
  let dueDateIso = null;
  try {
    if (fTask.dueDate) {
      if (fTask.dueDate.includes('T')) {
        const d = new Date(fTask.dueDate);
        if (!isNaN(d.getTime())) dueDateIso = d.toISOString();
      } else {
        const time = fTask.dueTime || '18:00';
        // Parse as local time (no Z suffix) so timezone offset is preserved
        const d = new Date(`${fTask.dueDate}T${time}:00`);
        if (!isNaN(d.getTime())) dueDateIso = d.toISOString();
      }
    }
  } catch (e) {}
  if (!dueDateIso) {
    dueDateIso = new Date(Date.now() + 86400000).toISOString();
  }

  // Extract initial remarks if present
  let initialRemarks = undefined;
  if (fTask.remarks) {
    if (Array.isArray(fTask.remarks) && fTask.remarks.length > 0) {
      initialRemarks = typeof fTask.remarks[0] === 'string' ? fTask.remarks[0] : fTask.remarks[0].text;
    } else if (typeof fTask.remarks === 'string') {
      initialRemarks = fTask.remarks;
    }
  }

  const payload = {
    title: fTask.title,
    description: fTask.description || '',
    category: fTask.category || fTask.taskType || 'General Task',
    assignedTo: assignedToId,
    dueDate: dueDateIso,
    priority,
    frequency,
    attachmentRule
  };

  if (initialRemarks) {
    payload.remarks = initialRemarks;
  }

  if (fTask.frequencyConfig) {
    payload.frequencyConfig = fTask.frequencyConfig;
  }

  if (Array.isArray(fTask.attachments) && fTask.attachments.length > 0) {
    payload.attachments = fTask.attachments.map((a) => ({
      fileUrl: a.fileUrl || a.url || a.secure_url || '',
      publicId: a.publicId || null,
      originalName: a.originalName || a.name || a.fileName || 'attachment',
      fileType: a.fileType || a.type || 'file',
      fileSize: a.fileSize || a.size || 0
    }));
  }

  return payload;
}

/**
 * Maps a backend Holiday document to frontend format
 * @param {object} bHol - Backend Holiday document
 * @returns {object} - Frontend holiday object
 */
export function backendHolidayToFrontend(bHol) {
  if (!bHol) return null;

  let dateStr = '';
  if (bHol.month && bHol.day) {
    const yr = bHol.year || (bHol.holidayDate ? new Date(bHol.holidayDate).getFullYear() : 2026);
    dateStr = `${yr}-${String(bHol.month).padStart(2, '0')}-${String(bHol.day).padStart(2, '0')}`;
  } else if (bHol.holidayDate) {
    const d = new Date(bHol.holidayDate);
    if (!isNaN(d.getTime())) {
      dateStr = d.toLocaleDateString('en-CA');
    }
  }

  const isFixedYearly = bHol.holidayType === 'FIXED_YEARLY';

  return {
    id: bHol._id || bHol.id,
    _id: bHol._id || bHol.id,
    date: dateStr,
    name: bHol.holidayName || 'Official Holiday',
    holidayName: bHol.holidayName || 'Official Holiday',
    holidayType: bHol.holidayType || 'ONE_TIME',
    isFixedYearly,
    scope: bHol.scope || 'organization',
    applicableUsers: Array.isArray(bHol.applicableUsers) ? bHol.applicableUsers : [],
    taskRule: bHol.taskRule || 'move_to_next_working_day',
    type: isFixedYearly ? 'Fixed Yearly' : (bHol.scope === 'organization' ? 'Corporate' : 'Regional'),
    description: bHol.description || `Rule: ${(bHol.taskRule || 'move_to_next_working_day').replace(/_/g, ' ')}`,
    _raw: bHol
  };
}

/**
 * Maps a frontend Holiday to backend payload
 * @param {object} fHol - Frontend holiday object
 * @returns {object} - Backend payload
 */
export function frontendHolidayToBackend(fHol) {
  let holidayDateIso = fHol.date || fHol.holidayDate;
  if (holidayDateIso && !holidayDateIso.includes('T')) {
    holidayDateIso = new Date(`${holidayDateIso}T00:00:00.000Z`).toISOString();
  }

  return {
    holidayName: fHol.name || fHol.holidayName || 'Official Holiday',
    holidayDate: holidayDateIso || new Date().toISOString(),
    holidayType: fHol.holidayType || (fHol.type === 'Fixed Yearly' ? 'FIXED_YEARLY' : 'ONE_TIME'),
    description: fHol.description || '',
    scope: fHol.scope || 'organization',
    applicableUsers: Array.isArray(fHol.applicableUsers) ? fHol.applicableUsers : [],
    taskRule: fHol.taskRule || 'move_to_next_working_day'
  };
}

/**
 * Maps a backend User to frontend format
 * @param {object} bUser - Backend User document
 * @returns {object} - Frontend user object
 */
export function backendUserToFrontend(bUser) {
  if (!bUser) return null;

  let roleMapped = 'employee';
  const rawRole = (bUser.role || '').toLowerCase();
  const rawCompanyRole = (bUser.companyRole || '').toLowerCase();
  if (rawRole === 'super_admin' || rawRole === 'super admin' || rawRole === 'superadmin') {
    roleMapped = 'super_admin';
  } else if (rawRole === 'owner' || rawRole === 'company_owner' || rawCompanyRole === 'owner') {
    roleMapped = 'owner';
  } else if (
    rawRole === 'admin' ||
    rawRole === 'company_admin' ||
    rawRole === 'company admin' ||
    rawCompanyRole === 'admin' ||
    rawCompanyRole === 'company_admin'
  ) {
    roleMapped = 'admin';
  } else if (rawRole === 'manager' || rawRole === 'sales_manager') {
    roleMapped = 'manager';
  } else {
    roleMapped = 'employee';
  }

  const companyObj = bUser.company && typeof bUser.company === 'object' ? bUser.company : null;
  const companyId = companyObj?._id || (typeof bUser.company === 'string' ? bUser.company : bUser.companyId || null);

  const isCompanyAccount = Boolean(bUser.isCompanyAccount || bUser._raw?.isCompanyAccount);
  const isCompanyOwner = Boolean(
    bUser.isCompanyOwner === true ||
    bUser._raw?.isCompanyOwner === true ||
    bUser.companyRole === 'owner' ||
    roleMapped === 'owner' ||
    isCompanyAccount ||
    (companyObj?.adminUser && (
      String(companyObj.adminUser) === String(bUser._id || bUser.id) ||
      String(companyObj.adminUser?._id) === String(bUser._id || bUser.id)
    )) ||
    (companyObj?.email && bUser.email && companyObj.email.toLowerCase() === bUser.email.toLowerCase())
  );

  let roleLabel = 'Employee';
  if (roleMapped === 'super_admin') roleLabel = 'Super Admin';
  else if (isCompanyOwner || roleMapped === 'owner') roleLabel = 'Company Owner';
  else if (roleMapped === 'admin') roleLabel = 'Company Admin';
  else if (roleMapped === 'manager') roleLabel = 'Sales Manager';
  else roleLabel = 'Employee';

  const deptName =
    bUser.department?.departmentName ||
    bUser.departmentName ||
    (typeof bUser.department === 'string' && !/^[0-9a-fA-F]{24}$/.test(bUser.department) ? bUser.department : '');

  const deptId =
    bUser.department?._id ||
    bUser.departmentId ||
    (typeof bUser.department === 'string' && /^[0-9a-fA-F]{24}$/.test(bUser.department) ? bUser.department : '');

  const desigName =
    bUser.designation?.designationName ||
    bUser.designationName ||
    (typeof bUser.designation === 'string' && !/^[0-9a-fA-F]{24}$/.test(bUser.designation) ? bUser.designation : '');

  const desigId =
    bUser.designation?._id ||
    bUser.designationId ||
    (typeof bUser.designation === 'string' && /^[0-9a-fA-F]{24}$/.test(bUser.designation) ? bUser.designation : '');

  const allowCompanyUserCreation = Boolean(
    companyObj?.allowCompanyUserCreation ?? 
    bUser.allowCompanyUserCreation ?? 
    bUser._raw?.company?.allowCompanyUserCreation
  );
  const allowCompanyDepartmentCreation = Boolean(
    companyObj?.allowCompanyDepartmentCreation ?? 
    bUser.allowCompanyDepartmentCreation ?? 
    bUser._raw?.company?.allowCompanyDepartmentCreation
  );

  return {
    id: bUser._id || bUser.id,
    _id: bUser._id || bUser.id,
    name: bUser.name,
    email: bUser.email,
    role: isCompanyOwner ? 'owner' : roleMapped,
    backendRole: bUser.role,
    roleLabel,
    isCompanyAccount,
    isCompanyOwner,
    companyRole: isCompanyOwner ? 'owner' : (roleMapped === 'admin' ? 'admin' : (bUser.companyRole || undefined)),
    designation: desigName,
    designationId: desigId,
    department: deptName,
    departmentId: deptId,
    departmentIds: Array.isArray(bUser.departmentIds) ? bUser.departmentIds : (bUser.department ? [bUser.department] : []),
    isHod: Boolean(bUser.isHod),
    company: companyObj || (companyId ? { _id: companyId } : null),
    companyId,
    allowCompanyUserCreation,
    allowCompanyDepartmentCreation,
    reportingManager: bUser.reportingManager,
    isActive: bUser.isActive !== false,
    permissions: Array.isArray(bUser.permissions) ? bUser.permissions : [],
    _raw: bUser
  };
}

/**
 * Returns YYYY-MM-DD string in user's local timezone
 */
export function getLocalDateStr(date = new Date()) {
  const d = date instanceof Date ? date : new Date(date);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

/**
 * Resolves the full Date/time deadline of a task.
 * If task has dueDate ('YYYY-MM-DD') and dueTime ('HH:mm' or 'hh:mm AM/PM'):
 * Combines them into a local Date.
 * If no dueTime is provided, defaults to the end of the due date (23:59:59.999).
 */
export function getTaskDeadline(task) {
  if (!task) return null;
  const rawDate = task.dueDate || task.taskDate || task.scheduledDate || task.revisedDate;
  if (!rawDate) return null;

  let year, month, day;
  if (typeof rawDate === 'string') {
    const m = rawDate.match(/^(\d{4})-(\d{2})-(\d{2})/);
    if (m) {
      year = parseInt(m[1], 10);
      month = parseInt(m[2], 10) - 1;
      day = parseInt(m[3], 10);
    } else {
      const d = new Date(rawDate);
      if (isNaN(d.getTime())) return null;
      year = d.getFullYear();
      month = d.getMonth();
      day = d.getDate();
    }
  } else if (rawDate instanceof Date) {
    if (isNaN(rawDate.getTime())) return null;
    year = rawDate.getFullYear();
    month = rawDate.getMonth();
    day = rawDate.getDate();
  } else {
    return null;
  }

  let hours = 23;
  let minutes = 59;
  let seconds = 59;
  let ms = 999;

  const timeStr = task.dueTime;
  if (timeStr && typeof timeStr === 'string') {
    const t = timeStr.trim();
    const m12 = t.match(/^(\d{1,2}):(\d{2})\s*(AM|PM)$/i);
    const m24 = t.match(/^(\d{1,2}):(\d{2})$/);
    if (m12) {
      let h = parseInt(m12[1], 10);
      const min = parseInt(m12[2], 10);
      const ampm = m12[3].toUpperCase();
      if (ampm === 'PM' && h < 12) h += 12;
      if (ampm === 'AM' && h === 12) h = 0;
      hours = h;
      minutes = min;
      seconds = 59;
    } else if (m24) {
      hours = parseInt(m24[1], 10);
      minutes = parseInt(m24[2], 10);
      seconds = 59;
    }
  }

  return new Date(year, month, day, hours, minutes, seconds, ms);
}

/**
 * Checks if a task is currently overdue.
 * Completed / Cancelled tasks are never overdue.
 * Tasks due today whose due time has not arrived are NEVER overdue.
 */
export function isTaskOverdue(task, now = new Date()) {
  if (!task) return false;
  const s = (task.status || '').toLowerCase();
  if (s === 'completed' || s === 'cancelled') return false;
  if (s === 'delayed' || s === 'overdue' || Boolean(task.isDelayed)) return true;

  const deadline = getTaskDeadline(task);
  if (!deadline) return false;

  const nowMs = now instanceof Date ? now.getTime() : new Date(now).getTime();
  return deadline.getTime() < nowMs;
}

/**
 * Returns how many days a task is overdue (1 or more).
 * Returns 0 if not overdue.
 */
export function getDaysOverdue(task, now = new Date()) {
  if (!isTaskOverdue(task, now)) return 0;
  const deadline = getTaskDeadline(task);
  if (!deadline) return 1;

  const nowMs = now instanceof Date ? now.getTime() : new Date(now).getTime();
  const diffMs = nowMs - deadline.getTime();
  const days = Math.floor(diffMs / 86400000);
  return Math.max(1, days);
}

/**
 * Formats a unit/plant identifier to user-friendly "Plant X" display label
 * e.g. 'UNIT_1' → 'Plant 1', 'UNIT_2' → 'Plant 2', 'UNIT_3' → 'Plant 3'
 * @param {string} val
 * @returns {string}
 */
export function formatPlantName(val) {
  if (!val) return 'Plant 1';
  const str = String(val).trim();
  if (/^unit[_\s]*1$/i.test(str) || /^plant[_\s]*1$/i.test(str)) return 'Plant 1';
  if (/^unit[_\s]*2$/i.test(str) || /^plant[_\s]*2$/i.test(str)) return 'Plant 2';
  if (/^unit[_\s]*3$/i.test(str) || /^plant[_\s]*3$/i.test(str)) return 'Plant 3';
  return str.replace(/UNIT_/gi, 'Plant ').replace(/UNIT\s*/gi, 'Plant ');
}

