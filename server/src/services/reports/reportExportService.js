const PDFDocument = require('pdfkit');
const { executeReportQuery } = require('./reportQueryResolvers');

// In-Memory Async Job Registry (with TTL cleanup)
const exportJobs = new Map();

/**
 * Generate CSV formatted export buffer/string
 */
const generateCsvExport = async ({
  reportKey,
  startDate,
  endDate,
  filters,
  columns,
  sort,
}) => {
  const result = await executeReportQuery({
    reportKey,
    startDate,
    endDate,
    filters,
    columns,
    sort,
    unpaginated: true,
  });

  if (!result.available) {
    throw new Error(result.message || 'Report is not available for export');
  }

  const activeCols = result.columns || [];
  const headers = activeCols.map((c) => `"${c.label.replace(/"/g, '""')}"`).join(',');

  const csvRows = result.data.map((row) => {
    return activeCols
      .map((col) => {
        let val = row[col.columnKey];
        if (val === null || val === undefined) return '""';
        if (col.dataType === 'DATE') {
          val = new Date(val).toISOString().slice(0, 10);
        }
        return `"${String(val).replace(/"/g, '""')}"`;
      })
      .join(',');
  });

  const csvContent = [headers, ...csvRows].join('\n');
  const fileName = `${reportKey}_${startDate.slice(0, 10)}_to_${endDate.slice(0, 10)}.csv`;

  return {
    csvContent,
    fileName,
    rowCount: result.data.length,
    label: result.label,
  };
};

/**
 * Generate PDF formatted export buffer using PDFKit
 */
const generatePdfExport = async ({
  reportKey,
  startDate,
  endDate,
  filters,
  columns,
  sort,
}) => {
  const result = await executeReportQuery({
    reportKey,
    startDate,
    endDate,
    filters,
    columns,
    sort,
    unpaginated: true,
  });

  if (!result.available) {
    throw new Error(result.message || 'Report is not available for export');
  }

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
        const fileName = `${reportKey}_${startDate.slice(0, 10)}_to_${endDate.slice(0, 10)}.pdf`;
        resolve({
          pdfBuffer,
          fileName,
          rowCount: result.data.length,
          label: result.label,
        });
      });

      // Header Branding & Title
      doc.fontSize(16).fillColor('#1e3a8a').text('NILTONE OPERATIONS AUTOMATION SYSTEM', { align: 'center' });
      doc.moveDown(0.3);
      doc.fontSize(14).fillColor('#0f172a').text(result.label.toUpperCase(), { align: 'center' });
      doc.moveDown(0.2);

      // Metadata Bar
      doc.fontSize(9).fillColor('#64748b').text(
        `Date Range: ${startDate.slice(0, 10)} to ${endDate.slice(0, 10)}  |  Generated: ${new Date().toISOString()}  |  Records: ${result.data.length}`,
        { align: 'center' }
      );
      doc.moveDown(0.8);

      // Tabular Data
      const activeCols = result.columns || [];
      const tableWidth = 780; // A4 landscape printable width
      const colWidth = Math.max(60, Math.floor(tableWidth / activeCols.length));

      // Table Header Row
      let startX = 30;
      let startY = doc.y;

      doc.rect(startX, startY, tableWidth, 20).fill('#e2e8f0');
      doc.fillColor('#1e293b').fontSize(8);

      activeCols.forEach((col, idx) => {
        const x = startX + idx * colWidth;
        doc.text(col.label, x + 4, startY + 5, {
          width: colWidth - 8,
          ellipsis: true,
        });
      });

      startY += 22;
      doc.moveTo(startX, startY).lineTo(startX + tableWidth, startY).stroke('#cbd5e1');

      // Table Rows
      result.data.forEach((row, rowIdx) => {
        // Page overflow check
        if (startY > 540) {
          doc.addPage();
          startY = 40;
        }

        const bgColor = rowIdx % 2 === 0 ? '#ffffff' : '#f8fafc';
        doc.rect(startX, startY, tableWidth, 18).fill(bgColor);
        doc.fillColor('#334155').fontSize(7.5);

        activeCols.forEach((col, idx) => {
          let val = row[col.columnKey];
          if (val === null || val === undefined) val = '-';
          if (col.dataType === 'DATE' && val !== '-') {
            val = new Date(val).toISOString().slice(0, 10);
          }
          const x = startX + idx * colWidth;
          doc.text(String(val), x + 4, startY + 4, {
            width: colWidth - 8,
            ellipsis: true,
          });
        });

        startY += 19;
      });

      // Footer
      doc.fontSize(7).fillColor('#94a3b8').text('Confidential - Internal Niltone Operations Report', 30, 560, {
        align: 'center',
        width: tableWidth,
      });

      doc.end();
    } catch (err) {
      reject(err);
    }
  });
};

/**
 * Create asynchronous report export job (for large result sets or async exports)
 */
const createExportJob = async ({
  reportKey,
  requestedBy,
  format = 'EXCEL',
  filtersUsed = {},
}) => {
  const jobId = `job_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`;
  const job = {
    id: jobId,
    reportKey,
    requestedBy: requestedBy?.name || requestedBy?.email || 'User',
    format: format.toUpperCase(),
    filtersUsed,
    status: 'PENDING',
    fileRef: null,
    errorMessage: null,
    createdAt: new Date(),
    completedAt: null,
  };

  exportJobs.set(jobId, job);

  // Background asynchronous execution
  setImmediate(async () => {
    try {
      job.status = 'PROCESSING';
      let exportRes;
      if (job.format === 'PDF') {
        exportRes = await generatePdfExport({
          reportKey,
          startDate: filtersUsed.startDate,
          endDate: filtersUsed.endDate,
          filters: filtersUsed.filters,
          columns: filtersUsed.columns,
          sort: filtersUsed.sort,
        });
      } else {
        exportRes = await generateCsvExport({
          reportKey,
          startDate: filtersUsed.startDate,
          endDate: filtersUsed.endDate,
          filters: filtersUsed.filters,
          columns: filtersUsed.columns,
          sort: filtersUsed.sort,
        });
      }

      job.status = 'COMPLETED';
      job.completedAt = new Date();
      job.fileRef = {
        fileName: exportRes.fileName,
        rowCount: exportRes.rowCount,
        ready: true,
      };
    } catch (err) {
      job.status = 'FAILED';
      job.errorMessage = err.message;
      job.completedAt = new Date();
    }
  });

  return job;
};

/**
 * Retrieve export job status
 */
const getExportJob = (jobId) => {
  return exportJobs.get(jobId) || null;
};

module.exports = {
  generateCsvExport,
  generatePdfExport,
  createExportJob,
  getExportJob,
};
