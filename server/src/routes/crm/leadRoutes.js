const express = require('express');
const router = express.Router();
const {
  getLeads,
  getLeadById,
  createLead,
  updateLead,
  assignLead,
  updateLeadStatus,
  deleteLead,
  getLeadConversionStatus,
  convertLeadToCustomer,
  uploadLeadAttachment,
  deleteLeadAttachment,
} = require('../../controllers/crm/leadController');
const { getCustomerHistory } = require('../../controllers/crm/historyController');
const { deleteFollowUp } = require('../../controllers/crm/followUpController');
const { authenticate } = require('../../middlewares/authMiddleware');
const { checkCrmPermission, scopeLeadsByRole } = require('../../middlewares/crm/crmRbacMiddleware');
const { uploadFlexible } = require('../../middlewares/uploadMiddleware');

router.use(authenticate);

// Specific sub-resource routes placed before generic /:id to ensure proper resolution
router.get('/:leadId/conversion-status', checkCrmPermission('view_leads'), getLeadConversionStatus);
router.post('/:id/convert', checkCrmPermission('edit_lead'), convertLeadToCustomer);

// Lead attachments
router.post(
  '/:id/attachments',
  checkCrmPermission('edit_lead'),
  uploadFlexible(['attachment', 'file', 'document', 'image', 'proof']),
  uploadLeadAttachment
);
router.delete(
  '/:id/attachments/:attachmentId',
  checkCrmPermission('edit_lead'),
  deleteLeadAttachment
);

router
  .route('/')
  .get(checkCrmPermission('view_leads'), scopeLeadsByRole, getLeads)
  .post(checkCrmPermission('add_lead'), createLead);

router
  .route('/:id')
  .get(checkCrmPermission('view_leads'), getLeadById)
  .put(checkCrmPermission('edit_lead'), updateLead)
  .patch(checkCrmPermission('edit_lead'), updateLead)
  .delete(checkCrmPermission('delete_lead'), deleteLead);

router.put('/:id/assign', checkCrmPermission('assign_lead'), assignLead);
router.patch('/:id/status', checkCrmPermission('change_status'), updateLeadStatus);
router.get('/:id/history', checkCrmPermission('view_leads'), getCustomerHistory);
router.delete('/:leadId/followups/:id', deleteFollowUp);

module.exports = router;
