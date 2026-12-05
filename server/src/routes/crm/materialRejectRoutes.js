const express = require('express');
const router = express.Router();
const {
  logMaterialRejection,
  approveMaterialRejection,
  getMaterialRejections,
} = require('../../controllers/crm/materialRejectController');
const { authenticate } = require('../../middlewares/authMiddleware');
const { checkCrmPermission } = require('../../middlewares/crm/crmRbacMiddleware');

router.use(authenticate);

router.route('/').get(getMaterialRejections).post(logMaterialRejection);
router.patch('/:id/approve', checkCrmPermission('approve_material_rejection'), approveMaterialRejection);

module.exports = router;
