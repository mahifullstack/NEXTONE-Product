const express = require('express');
const router = express.Router();
const {
  recordQualityCall,
  getQualityCalls,
  recordMaterialRejection,
  getMaterialRejections,
  createComplaint,
  getComplaints,
  getComplaintById,
  closeComplaint,
  getTickets,
  getTicketById,
  createTicket,
  updateTicketStatus,
  deleteTicket,
  addTicketLog,
  addTicketSubtask,
  closeTicket,
  getServiceMetrics,
} = require('../../controllers/crm/qualityServiceTicketController');
const { authenticate } = require('../../middlewares/authMiddleware');

// Service & Ticket Metrics
router.get('/service/metrics', authenticate, getServiceMetrics);
router.get('/tickets/metrics', authenticate, getServiceMetrics);

// Post-Dispatch Quality Calls
router.route('/quality-calls').get(authenticate, getQualityCalls).post(authenticate, recordQualityCall);

// Material Rejections Audit Log
router.route('/material-rejections').get(authenticate, getMaterialRejections).post(authenticate, recordMaterialRejection);

// Complaints / Service Requests
router.route('/complaints').get(authenticate, getComplaints).post(authenticate, createComplaint);
router.route('/complaints/:id').get(authenticate, getComplaintById);
router.patch('/complaints/:id/close', authenticate, closeComplaint);
router.patch('/complaints/:id/status', authenticate, closeComplaint);

// Service alias routes for compatibility
router.route('/service').get(authenticate, getComplaints).post(authenticate, createComplaint);
router.route('/service/:id').get(authenticate, getComplaintById);
router.patch('/service/:id/status', authenticate, closeComplaint);

// Tickets & Subtasks (Full CRUD & Status Transitions)
router.route('/tickets').get(authenticate, getTickets).post(authenticate, createTicket);
router.route('/tickets/:id').get(authenticate, getTicketById).delete(authenticate, deleteTicket);
router.patch('/tickets/:id/status', authenticate, updateTicketStatus);
router.post('/tickets/:id/log', authenticate, addTicketLog);
router.post('/tickets/:id/subtasks', authenticate, addTicketSubtask);
router.patch('/tickets/:id/close', authenticate, closeTicket);

module.exports = router;
