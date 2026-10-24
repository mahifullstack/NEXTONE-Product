const express = require('express');
const router = express.Router();
const {
  getCities,
  getCityById,
  createCity,
  updateCity,
  toggleCityStatus,
  deleteCity,
  seedCities,
} = require('../controllers/cityController');
const { authenticate } = require('../middlewares/authMiddleware');
const { authorize } = require('../middlewares/roleMiddleware');

// Seed default cities
router.post('/seed', authenticate, authorize('admin'), seedCities);

// Collection root
router.route('/')
  .get(authenticate, getCities)
  .post(authenticate, authorize('admin', 'sales_manager'), createCity);

// Single city operations
router.route('/:id')
  .get(authenticate, getCityById)
  .put(authenticate, authorize('admin', 'sales_manager'), updateCity)
  .delete(authenticate, authorize('admin'), deleteCity);

// Toggle active status
router.patch('/:id/toggle', authenticate, authorize('admin', 'sales_manager'), toggleCityStatus);

module.exports = router;
