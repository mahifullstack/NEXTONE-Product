const express = require('express');
const router = express.Router();
const reportController = require('../../controllers/reports/reportController');
const legacyReportController = require('../../controllers/reportController');
const { authenticate } = require('../../middlewares/authMiddleware');
const { authorize, scopeTasksByRole } = require('../../middlewares/roleMiddleware');

// All report endpoints require an authenticated user
router.use(authenticate);

/**
 * Legacy Task Management Reports
 * Preserves 100% backward compatibility for existing client dashboards and test suites.
 */
router.get('/user-performance', scopeTasksByRole, legacyReportController.getUserPerformanceReport);
router.get('/task-list', scopeTasksByRole, legacyReportController.getTaskListReport);
router.get('/pending', scopeTasksByRole, legacyReportController.getPendingReport);
router.get('/completed', scopeTasksByRole, legacyReportController.getCompletedReport);
router.get('/delayed', scopeTasksByRole, legacyReportController.getDelayedReport);
router.get('/doer-score', scopeTasksByRole, legacyReportController.getDoerScoreReport);

/**
 * Module 32: Enterprise Reporting Engine Routes
 */

// 1. Report Catalog & Async Job Status
router.get('/', reportController.getReportList);
router.get('/export-jobs/:id', reportController.getExportJobStatus);

// 2. Admin Configuration Updates
router.patch('/admin/definitions/:reportKey', authorize('admin', 'management'), reportController.updateReportDefinition);
router.patch('/admin/columns/:reportKey/:columnKey', authorize('admin', 'management'), reportController.updateReportColumn);

// 3. Dynamic Column Master per report
router.get('/:reportKey/columns', reportController.getReportColumns);

// 4. Saved Report Templates
router.get('/:reportKey/templates', reportController.getTemplates);
router.post('/:reportKey/templates', reportController.createTemplate);
router.delete('/:reportKey/templates/:id', reportController.deleteTemplate);

// 5. Excel (CSV) and Landscape PDF Exports (Sync or Async)
router.post('/:reportKey/export', reportController.exportReport);

// 6. Live Paginated & Projected Report Data
router.get('/:reportKey', reportController.getReportData);

module.exports = router;
