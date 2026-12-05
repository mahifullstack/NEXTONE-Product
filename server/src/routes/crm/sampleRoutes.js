const express = require('express');
const router = express.Router();
const {
  createSample,
  getSamples,
  getSampleById,
  updateSample,
  updateSampleStatus,
  deleteSample,
} = require('../../controllers/crm/sampleController');
const { authenticate } = require('../../middlewares/authMiddleware');

router.use(authenticate);

router.route('/').get(getSamples).post(createSample);
router.route('/:id').get(getSampleById).put(updateSample).delete(deleteSample);
router.patch('/:id/status', updateSampleStatus);
router.put('/:id/status', updateSampleStatus);

module.exports = router;
