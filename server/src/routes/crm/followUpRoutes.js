const express = require('express');
const router = express.Router();
const {
  createFollowUp,
  getFollowUps,
  getDateWiseFollowUps,
  getStageWiseFollowUps,
  getFollowUpById,
  updateFollowUp,
  deleteFollowUp,
  uploadFollowUpAttachment,
  uploadCallRecordingFile,
  triggerFollowUpReminders,
} = require('../../controllers/crm/followUpController');
const { authenticate } = require('../../middlewares/authMiddleware');
const { uploadFlexible } = require('../../middlewares/uploadMiddleware');

router.use(authenticate);

// Automated follow-up reminders trigger
router.post('/trigger-reminders', triggerFollowUpReminders);

// Standalone upload of call/voice recording file
router.post(
  '/upload',
  uploadFlexible(['attachment', 'voice_recording', 'recording', 'audio', 'file', 'proof']),
  uploadCallRecordingFile
);

// Create follow-up (supports both JSON and multipart/form-data with attached audio file)
router
  .route('/')
  .get(getFollowUps)
  .post(
    uploadFlexible(['attachment', 'voice_recording', 'recording', 'audio', 'file', 'proof']),
    createFollowUp
  );

router.get('/today', async (req, res, next) => {
  req.query.view = 'date';
  return getDateWiseFollowUps(req, res, next);
});

router.get('/upcoming', async (req, res, next) => {
  req.query.view = 'date';
  return getDateWiseFollowUps(req, res, next);
});

router.get('/overdue', async (req, res, next) => {
  req.query.view = 'date';
  return getDateWiseFollowUps(req, res, next);
});

router.get('/by-date', getDateWiseFollowUps);
router.get('/by-stage', getStageWiseFollowUps);

router.get('/stage/:stageName', async (req, res, next) => {
  req.query.stage = req.params.stageName;
  return getStageWiseFollowUps(req, res, next);
});

// Single follow-up endpoints, delete & direct attachment upload to existing follow-up
router
  .route('/:id')
  .get(getFollowUpById)
  .put(
    uploadFlexible(['attachment', 'voice_recording', 'recording', 'audio', 'file', 'proof']),
    updateFollowUp
  )
  .delete(deleteFollowUp);

router.post(
  '/:id/attachment',
  uploadFlexible(['attachment', 'voice_recording', 'recording', 'audio', 'file', 'proof']),
  uploadFollowUpAttachment
);

module.exports = router;
