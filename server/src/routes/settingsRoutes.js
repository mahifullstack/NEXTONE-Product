const express = require('express');
const { getSettings, updateSettings } = require('../controllers/settingsController');
const { authenticate } = require('../middlewares/authMiddleware');
const { authorize } = require('../middlewares/roleMiddleware');

const router = express.Router();

router.use(authenticate);

router
  .route('/')
  .get(getSettings)
  .put(authorize('admin'), updateSettings);

module.exports = router;
