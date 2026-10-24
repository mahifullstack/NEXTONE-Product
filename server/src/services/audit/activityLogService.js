const mongoose = require('mongoose');
const ActivityLogEntry = require('../../models/ActivityLogEntry');
const User = require('../../models/User');
const PDFDocument = require('pdfkit');

/**
 * Sensitive field regexes for automatic redaction
 */
const SENSITIVE_KEY_REGEX = /password|hash|token|secret|pin|authorization/i;
const PAYMENT_REF_REGEX = /chequeNumber|chequeNo|transactionId|txnId|utrNumber|utrNo|bankRef|referenceNumber|refNumber/i;

/**
 * Mask payment reference strings to '****' + last 4 characters
 */
const maskPaymentReference = (val) => {
  if (!val) return val;
  const str = String(val).trim();
  if (str.length <= 4) return '****';
  return `****${str.slice(-4)}`;
};

const sanitizeAndRedact = (data, fullDiffException = false) => {
  if (fullDiffException) {
    // Full diff exception (Coating parameter deviation approval, StickerQR regenerate, Permission changes)
    return data;
  }

  if (data === null || data === undefined) return data;

  // Safely serialize Mongoose documents, getters, and prototype references
  let plain;
  try {
    plain = JSON.parse(JSON.stringify(data));
  } catch (_) {
    plain = data;
  }

  const redactHelper = (obj, seen = new WeakSet()) => {
    if (obj === null || obj === undefined) return obj;
    if (typeof obj !== 'object') return obj;
    if (seen.has(obj)) return '[Circular]';
    seen.add(obj);

    if (Array.isArray(obj)) {
      return obj.map((item) => redactHelper(item, seen));
    }

    const cleaned = {};
    for (const [key, value] of Object.entries(obj)) {
      // 1. Never log passwords or secrets
      if (SENSITIVE_KEY_REGEX.test(key)) {
        continue;
      }

      // 2. Mask payment references
      if (PAYMENT_REF_REGEX.test(key) && (typeof value === 'string' || typeof value === 'number')) {
        cleaned[key] = maskPaymentReference(value);
      } else if (typeof value === 'object' && value !== null) {
        cleaned[key] = redactHelper(value, seen);
      } else {
        cleaned[key] = value;
      }
    }
    return cleaned;
  };

  return redactHelper(plain);
};

/**
 * Passive, non-blocking Activity Log record function.
 * NEVER throws an error back to the caller under any circumstances.
 */
const record = async ({
  user,
  userNameSnapshot,
  moduleKey,
  actionType,
  entityType = null,
  entityId = null,
  entityLabel = null,
  changeSummary = null,
  fullDiffException = false,
  ipAddress = null,
  userAgent = null,
}) => {
  try {
    if (!user || !moduleKey || !actionType) {
      console.warn('[ActivityLogService] Skipped log entry: missing user, moduleKey, or actionType');
      return null;
    }

    // 1. Resolve userId and userNameSnapshot
    let userId = user;
    let resolvedUserName = userNameSnapshot;

    if (typeof user === 'object' && user !== null) {
      userId = user._id || user.id;
      if (!resolvedUserName) {
        resolvedUserName = user.name || user.fullName || user.email || 'User';
      }
    }

    if (!resolvedUserName && mongoose.Types.ObjectId.isValid(userId)) {
      try {
        const foundUser = await User.findById(userId).select('name email').lean();
        resolvedUserName = foundUser?.name || foundUser?.email || 'User';
      } catch (_) {
        resolvedUserName = 'User';
      }
    }

    if (!resolvedUserName) {
      resolvedUserName = 'System / Unknown';
    }

    // 2. Determine fullDiffException flag
    const isFullDiff =
      Boolean(fullDiffException) ||
      (moduleKey === 'COATING_RUN' && actionType === 'APPROVE') ||
      (moduleKey === 'STICKER_QR' && actionType === 'REGENERATE') ||
      actionType === 'PERMISSION_CHANGE';

    // 3. Apply redaction
    const sanitizedSummary = sanitizeAndRedact(changeSummary, isFullDiff);

    // 4. Safely write ActivityLogEntry
    const logDoc = await ActivityLogEntry.create({
      user: userId,
      userNameSnapshot: resolvedUserName,
      moduleKey: String(moduleKey).toUpperCase(),
      actionType: String(actionType).toUpperCase(),
      entityType: entityType ? String(entityType) : null,
      entityId: entityId && mongoose.Types.ObjectId.isValid(entityId) ? entityId : null,
      entityLabel: entityLabel ? String(entityLabel) : null,
      changeSummary: sanitizedSummary,
      fullDiffException: isFullDiff,
      ipAddress: ipAddress ? String(ipAddress) : null,
      userAgent: userAgent ? String(userAgent) : null,
      status: 'SUCCESS',
    });

    return logDoc;
  } catch (err) {
    // Non-blocking guarantee: silently log internally, never throw to caller
    console.error('[ActivityLogService] Failed to record log entry:', err.message);
    return null;
  }
};

/**
 * Query Activity Logs with pagination and filters
 */
const queryLogs = async ({
  userId,
  moduleKey,
  actionType,
  entityType,
  entityId,
  from,
  to,
  fullDiffException,
  page = 1,
  limit = 50,
  sort = -1,
}) => {
  const query = { key: /^AUDIT_LOG_/ };

  if (userId && mongoose.Types.ObjectId.isValid(userId)) {
    query.user = userId;
  }

  if (moduleKey) {
    query.moduleKey = String(moduleKey).toUpperCase();
  }

  if (actionType) {
    query.actionType = String(actionType).toUpperCase();
  }

  if (entityType) {
    query.entityType = String(entityType);
  }

  if (entityId && mongoose.Types.ObjectId.isValid(entityId)) {
    query.entityId = entityId;
  }

  if (fullDiffException !== undefined) {
    query.fullDiffException = fullDiffException === true || fullDiffException === 'true';
  }

  if (from || to) {
    query.createdAt = {};
    if (from) {
      const fromDate = new Date(from);
      if (!isNaN(fromDate.getTime())) query.createdAt.$gte = fromDate;
    }
    if (to) {
      const toDate = new Date(to);
      if (!isNaN(toDate.getTime())) {
        if (to.length <= 10) toDate.setHours(23, 59, 59, 999);
        query.createdAt.$lte = toDate;
      }
    }
  }

  const pageNum = Math.max(1, parseInt(page, 10) || 1);
  const limitNum = Math.min(200, Math.max(1, parseInt(limit, 10) || 50));
  const skip = (pageNum - 1) * limitNum;
  const sortDirection = sort === 1 || sort === 'asc' ? 1 : -1;

  const [total, data] = await Promise.all([
    ActivityLogEntry.countDocuments(query),
    ActivityLogEntry.find(query)
      .populate('user', 'name email role')
      .sort({ createdAt: sortDirection })
      .skip(skip)
      .limit(limitNum)
      .lean(),
  ]);

  return {
    success: true,
    total,
    page: pageNum,
    limit: limitNum,
    totalPages: Math.ceil(total / limitNum) || 1,
    data,
  };
};

/**
 * Get single log entry by ID
 */
const getLogById = async (id) => {
  if (!mongoose.Types.ObjectId.isValid(id)) {
    const err = new Error('Invalid log ID format');
    err.statusCode = 400;
    throw err;
  }

  const entry = await ActivityLogEntry.findById(id).populate('user', 'name email role').lean();
  if (!entry) {
    const err = new Error('Activity log entry not found');
    err.statusCode = 404;
    throw err;
  }

  return { success: true, data: entry };
};

/**
 * Get chronological lifecycle history for a specific entity
 */
const getEntityTimeline = async (entityType, entityId) => {
  if (!entityType || !entityId) {
    const err = new Error('entityType and entityId are required');
    err.statusCode = 400;
    throw err;
  }

  const query = {
    key: /^AUDIT_LOG_/,
    entityType: String(entityType),
    entityId: mongoose.Types.ObjectId.isValid(entityId) ? entityId : null,
  };

  const timeline = await ActivityLogEntry.find(query)
    .populate('user', 'name email role')
    .sort({ createdAt: 1 }) // chronological lifecycle order
    .lean();

  return {
    success: true,
    entityType,
    entityId,
    count: timeline.length,
    timeline,
  };
};

/**
 * Get cross-module activity history for a specific user
 */
const getUserTimeline = async (userId, limit = 100) => {
  if (!mongoose.Types.ObjectId.isValid(userId)) {
    const err = new Error('Invalid userId format');
    err.statusCode = 400;
    throw err;
  }

  const limitNum = Math.min(500, Math.max(1, parseInt(limit, 10) || 100));

  const history = await ActivityLogEntry.find({ key: /^AUDIT_LOG_/, user: userId })
    .sort({ createdAt: -1 })
    .limit(limitNum)
    .lean();

  return {
    success: true,
    userId,
    count: history.length,
    history,
  };
};

/**
 * Get sensitive changes (fullDiffException = true) review view
 */
const getSensitiveChanges = async ({ from, to, page = 1, limit = 50 }) => {
  return queryLogs({
    from,
    to,
    fullDiffException: true,
    page,
    limit,
    sort: -1,
  });
};

/**
 * Export Activity Logs (CSV or Landscape PDF)
 */
const exportLogs = async ({ filters = {}, format = 'CSV' }) => {
  const { data } = await queryLogs({
    ...filters,
    page: 1,
    limit: 5000,
    sort: -1,
  });

  const upperFormat = String(format).toUpperCase();

  if (upperFormat === 'PDF') {
    return generatePdfExport(data, filters);
  }

  return generateCsvExport(data);
};

/**
 * CSV Generation for Activity Logs
 */
const generateCsvExport = (rows) => {
  const headers = [
    'Timestamp',
    'User Name',
    'Module',
    'Action Type',
    'Entity Type',
    'Entity ID',
    'Entity Label',
    'IP Address',
    'Full Diff Exception',
    'Status',
  ];

  const csvRows = rows.map((r) => {
    return [
      `"${new Date(r.createdAt).toISOString()}"`,
      `"${(r.userNameSnapshot || '').replace(/"/g, '""')}"`,
      `"${(r.moduleKey || '').replace(/"/g, '""')}"`,
      `"${(r.actionType || '').replace(/"/g, '""')}"`,
      `"${(r.entityType || '').replace(/"/g, '""')}"`,
      `"${r.entityId ? String(r.entityId) : ''}"`,
      `"${(r.entityLabel || '').replace(/"/g, '""')}"`,
      `"${(r.ipAddress || '').replace(/"/g, '""')}"`,
      `"${r.fullDiffException ? 'YES' : 'NO'}"`,
      `"${(r.status || 'SUCCESS')}"`,
    ].join(',');
  });

  const csvContent = [headers.join(','), ...csvRows].join('\n');
  const fileName = `AUDIT_LOG_${new Date().toISOString().slice(0, 10)}.csv`;

  return {
    format: 'CSV',
    contentType: 'text/csv',
    fileName,
    content: csvContent,
    rowCount: rows.length,
  };
};

/**
 * Landscape PDF Generation for Activity Logs
 */
const generatePdfExport = (rows, filters = {}) => {
  return new Promise((resolve, reject) => {
    try {
      const doc = new PDFDocument({
        layout: 'landscape',
        size: 'A4',
        margin: 30,
      });

      const buffers = [];
      doc.on('data', (chunk) => buffers.push(chunk));
      doc.on('end', () => {
        const pdfBuffer = Buffer.concat(buffers);
        const fileName = `AUDIT_LOG_${new Date().toISOString().slice(0, 10)}.pdf`;
        resolve({
          format: 'PDF',
          contentType: 'application/pdf',
          fileName,
          content: pdfBuffer,
          rowCount: rows.length,
        });
      });

      // Header Banner
      doc.rect(30, 30, 782, 45).fill('#0f172a');
      doc.fillColor('#ffffff').fontSize(16).font('Helvetica-Bold');
      doc.text('NILTONE BUSINESS MANAGEMENT - AUDIT LOG REPORT', 45, 42);

      doc.fillColor('#94a3b8').fontSize(9).font('Helvetica');
      doc.text(`Generated: ${new Date().toISOString()} | Total Records: ${rows.length}`, 45, 60);

      let y = 90;

      // Column widths for landscape A4 (table width: 782 pt)
      const colWidths = [110, 110, 80, 75, 85, 120, 102, 100];
      const colHeaders = ['Timestamp', 'User', 'Module', 'Action', 'Entity', 'Label', 'IP Address', 'Full Diff'];

      // Header row
      doc.rect(30, y, 782, 20).fill('#1e293b');
      doc.fillColor('#ffffff').fontSize(8).font('Helvetica-Bold');

      let x = 35;
      colHeaders.forEach((h, i) => {
        doc.text(h, x, y + 5, { width: colWidths[i] - 5, truncate: true });
        x += colWidths[i];
      });

      y += 20;

      // Table Rows
      doc.font('Helvetica').fontSize(7.5);
      rows.slice(0, 100).forEach((row, idx) => {
        if (y > 530) {
          doc.addPage({ layout: 'landscape', size: 'A4', margin: 30 });
          y = 40;
          doc.rect(30, y, 782, 20).fill('#1e293b');
          doc.fillColor('#ffffff').fontSize(8).font('Helvetica-Bold');
          let rx = 35;
          colHeaders.forEach((h, i) => {
            doc.text(h, rx, y + 5, { width: colWidths[i] - 5, truncate: true });
            rx += colWidths[i];
          });
          y += 20;
          doc.font('Helvetica').fontSize(7.5);
        }

        const bg = idx % 2 === 0 ? '#ffffff' : '#f8fafc';
        doc.rect(30, y, 782, 18).fill(bg);
        doc.fillColor('#334155');

        const values = [
          new Date(row.createdAt).toISOString().slice(0, 19).replace('T', ' '),
          row.userNameSnapshot || 'Unknown',
          row.moduleKey,
          row.actionType,
          row.entityType || '-',
          row.entityLabel || (row.entityId ? String(row.entityId).slice(-6) : '-'),
          row.ipAddress || '-',
          row.fullDiffException ? 'EXEMPT (UNREDACTED)' : 'STANDARD',
        ];

        let vx = 35;
        values.forEach((v, i) => {
          doc.text(String(v), vx, y + 5, { width: colWidths[i] - 5, truncate: true });
          vx += colWidths[i];
        });

        y += 18;
      });

      doc.end();
    } catch (err) {
      reject(err);
    }
  });
};

module.exports = {
  record,
  sanitizeAndRedact,
  maskPaymentReference,
  queryLogs,
  getLogById,
  getEntityTimeline,
  getUserTimeline,
  getSensitiveChanges,
  exportLogs,
};
module.exports.activityLogService = module.exports;