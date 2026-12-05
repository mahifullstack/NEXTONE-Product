const express = require('express');
const router = express.Router();

const leadRoutes = require('./leadRoutes');
const followUpRoutes = require('./followUpRoutes');
const quotationRoutes = require('./quotationRoutes');
const sampleRoutes = require('./sampleRoutes');
const orderRoutes = require('./orderRoutes');
const invoicePaymentRoutes = require('./invoicePaymentRoutes');
const qualityServiceTicketRoutes = require('./qualityServiceTicketRoutes');
const materialRejectRoutes = require('./materialRejectRoutes');
const salesOrderRoutes = require('./salesOrderRoutes');
const historyRoutes = require('./historyRoutes');
const masterRoutes = require('./masterRoutes');
const crmReportRoutes = require('./crmReportRoutes');
const salesTargetRoutes = require('./salesTargetRoutes');
const communicationRoutes = require('./communicationRoutes');
const migrationRoutes = require('./migrationRoutes');

// Mount under unified /api/crm
router.use('/leads', leadRoutes);
router.use('/followups', followUpRoutes);
router.use('/communications', communicationRoutes);
router.use('/quotations', quotationRoutes);
router.use('/sales-orders', salesOrderRoutes);
router.use('/samples', sampleRoutes);
router.use('/orders', orderRoutes);
router.use('/', invoicePaymentRoutes);
router.use('/', qualityServiceTicketRoutes);
router.use('/material-rejections', materialRejectRoutes);
router.use('/', historyRoutes);
router.use('/', masterRoutes);
router.use('/reports', crmReportRoutes);
router.use('/targets', salesTargetRoutes);
router.use('/', migrationRoutes);

module.exports = {
  crmRouter: router,
  leadRoutes,
  followUpRoutes,
  communicationRoutes,
  quotationRoutes,
  salesOrderRoutes,
  sampleRoutes,
  orderRoutes,
  invoicePaymentRoutes,
  qualityServiceTicketRoutes,
  materialRejectRoutes,
  historyRoutes,
  masterRoutes,
  crmReportRoutes,
  salesTargetRoutes,
  migrationRoutes,
};

