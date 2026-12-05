const express = require('express');
const router = express.Router();
const {
  createOrUpdateTarget,
  getTargets,
  getTargetById,
  updateTarget,
  deleteTarget,
  getTargetPerformance,
} = require('../../controllers/crm/salesTargetController');
const { authenticate } = require('../../middlewares/authMiddleware');

router.use(authenticate);

// Performance analytics
router.get('/performance', getTargetPerformance);

router
  .route('/')
  .get(getTargets)
  .post(createOrUpdateTarget);

router
  .route('/:id')
  .get(getTargetById)
  .put(updateTarget)
  .delete(deleteTarget);

module.exports = router;
