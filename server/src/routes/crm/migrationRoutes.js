const express = require('express');
const router = express.Router();
const {
  migrateLocalStorageData,
  getMigrationStatus,
} = require('../../controllers/crm/migrationController');

// POST /api/crm/migrate - Bulk idempotent migration of localStorage data to MongoDB
router.post('/migrate', migrateLocalStorageData);

// GET /api/crm/migrate/status - Retrieve migration & database collection counts
router.get('/migrate/status', getMigrationStatus);

module.exports = router;
