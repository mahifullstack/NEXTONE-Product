const express = require('express');
const router = express.Router();
const {
  getCommunications,
  getCommunicationMetrics,
  getCommunicationById,
  createCommunication,
  updateCommunication,
  deleteCommunication,
} = require('../../controllers/crm/communicationController');
const { authenticate } = require('../../middlewares/authMiddleware');

// All communication endpoints require authenticated user
router.use(authenticate);

// Metrics endpoint
router.get('/metrics', getCommunicationMetrics);

// Main collection endpoints
router
  .route('/')
  .get(getCommunications)
  .post(createCommunication);

// Single item endpoints
router
  .route('/:id')
  .get(getCommunicationById)
  .put(updateCommunication)
  .delete(deleteCommunication);

module.exports = router;
