const express = require('express');
const router = express.Router();
const {
  getRoles,
  getPermissions,
  getAreas,
  createArea,
  assignAreaTeam,
  updateArea,
  deleteArea,
} = require('../../controllers/crm/masterController');
const { authenticate } = require('../../middlewares/authMiddleware');
const { checkCrmPermission } = require('../../middlewares/crm/crmRbacMiddleware');

// Roles and permissions can be retrieved with authentication
router.get('/roles', authenticate, getRoles);
router.get('/permissions', authenticate, getPermissions);

// Area routes
router.get('/areas', authenticate, getAreas);
router.post('/areas', authenticate, checkCrmPermission('manage_settings'), createArea);
router.put('/areas/:id', authenticate, checkCrmPermission('manage_settings'), updateArea);
router.delete('/areas/:id', authenticate, checkCrmPermission('manage_settings'), deleteArea);
router.post('/areas/:id/assign', authenticate, checkCrmPermission('assign_lead'), assignAreaTeam);
router.put('/areas/:id/assign', authenticate, checkCrmPermission('assign_lead'), assignAreaTeam);

// City routes
const cityRoutes = require('../cityRoutes');
router.use('/cities', cityRoutes);

module.exports = router;
