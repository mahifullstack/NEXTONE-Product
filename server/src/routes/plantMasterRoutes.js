const express = require('express');
const router = express.Router();
const {
  createPlant,
  getPlants,
  getActivePlants,
  getPlantById,
  updatePlant,
  activatePlant,
  deactivatePlant,
} = require('../controllers/plantMasterController');
const { authenticate } = require('../middlewares/authMiddleware');
const { authorize } = require('../middlewares/roleMiddleware');

// All Plant Master routes require authentication
router.use(authenticate);

// 1. GET /api/plant-master/active - Dropdown list of ACTIVE plants
router.get('/active', getActivePlants);

// 2. GET /api/plant-master (List) & POST /api/plant-master (Admin only)
router
  .route('/')
  .get(getPlants)
  .post(authorize('admin'), createPlant);

// 3. GET /api/plant-master/:id & PUT /api/plant-master/:id (Admin only)
router
  .route('/:id')
  .get(getPlantById)
  .put(authorize('admin'), updatePlant);

// 4. State transitions (Soft activate / deactivate - Admin only)
// Supported via POST (Swagger spec) and PATCH
router.post('/:id/activate', authorize('admin'), activatePlant);
router.patch('/:id/activate', authorize('admin'), activatePlant);

router.post('/:id/deactivate', authorize('admin'), deactivatePlant);
router.patch('/:id/deactivate', authorize('admin'), deactivatePlant);

module.exports = router;
