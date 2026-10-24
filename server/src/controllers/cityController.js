const mongoose = require('mongoose');
const SystemConfig = require('../models/production/SystemConfig');
const Area = require('../models/crm/Area');

const CONFIG_KEY = 'CITY_MASTER';

// Default initial cities for industrial & sales operations
const DEFAULT_CITIES = [
  { cityName: 'Ahmedabad', cityCode: 'AMD', state: 'Gujarat', country: 'India', pincode: '380001', tier: 'Tier-1' },
  { cityName: 'Surat', cityCode: 'SUR', state: 'Gujarat', country: 'India', pincode: '395001', tier: 'Tier-1' },
  { cityName: 'Vadodara', cityCode: 'BRD', state: 'Gujarat', country: 'India', pincode: '390001', tier: 'Tier-2' },
  { cityName: 'Rajkot', cityCode: 'RAJ', state: 'Gujarat', country: 'India', pincode: '360001', tier: 'Tier-2' },
  { cityName: 'Gandhinagar', cityCode: 'GNR', state: 'Gujarat', country: 'India', pincode: '382010', tier: 'Tier-2' },
  { cityName: 'Bhavnagar', cityCode: 'BHV', state: 'Gujarat', country: 'India', pincode: '364001', tier: 'Tier-3' },
  { cityName: 'Jamnagar', cityCode: 'JAM', state: 'Gujarat', country: 'India', pincode: '361001', tier: 'Tier-3' },
  { cityName: 'Mumbai', cityCode: 'BOM', state: 'Maharashtra', country: 'India', pincode: '400001', tier: 'Tier-1' },
  { cityName: 'Pune', cityCode: 'PUN', state: 'Maharashtra', country: 'India', pincode: '411001', tier: 'Tier-1' },
  { cityName: 'Delhi', cityCode: 'DEL', state: 'Delhi', country: 'India', pincode: '110001', tier: 'Tier-1' },
  { cityName: 'Bengaluru', cityCode: 'BLR', state: 'Karnataka', country: 'India', pincode: '560001', tier: 'Tier-1' },
  { cityName: 'Gurgaon', cityCode: 'GGN', state: 'Haryana', country: 'India', pincode: '122001', tier: 'Tier-2' },
];

/**
 * Helper to ensure CITY_MASTER document exists in existing SystemConfig collection
 */
const getOrCreateCityMasterDoc = async () => {
  let doc = await SystemConfig.findOne({ key: CONFIG_KEY });
  if (!doc) {
    const initialCities = DEFAULT_CITIES.map(c => ({
      ...c,
      _id: new mongoose.Types.ObjectId().toString(),
      isActive: true,
      createdAt: new Date(),
      updatedAt: new Date()
    }));
    doc = await SystemConfig.create({
      key: CONFIG_KEY,
      extraSettings: { cities: initialCities }
    });
  } else if (!doc.extraSettings || !Array.isArray(doc.extraSettings.cities)) {
    doc.extraSettings = {
      ...(doc.extraSettings || {}),
      cities: DEFAULT_CITIES.map(c => ({
        ...c,
        _id: new mongoose.Types.ObjectId().toString(),
        isActive: true,
        createdAt: new Date(),
        updatedAt: new Date()
      }))
    };
    doc.markModified('extraSettings');
    await doc.save();
  }
  return doc;
};

/**
 * @desc    Get all Cities
 * @route   GET /api/cities or /api/city-master
 * @access  Private
 */
const getCities = async (req, res, next) => {
  try {
    const { search, state, isActive, tier, all } = req.query;
    const doc = await getOrCreateCityMasterDoc();
    let cities = doc.extraSettings?.cities || [];

    // Filter by Active status
    if (isActive !== undefined && all !== 'true') {
      const activeBool = isActive === 'true';
      cities = cities.filter(c => (c.isActive !== false) === activeBool);
    } else if (all !== 'true') {
      cities = cities.filter(c => c.isActive !== false);
    }

    // Filter by State
    if (state && state !== 'all') {
      const stateRegex = new RegExp(`^${state.trim()}$`, 'i');
      cities = cities.filter(c => stateRegex.test(c.state || ''));
    }

    // Filter by Tier
    if (tier && tier !== 'all') {
      cities = cities.filter(c => c.tier === tier);
    }

    // Filter by Search Query
    if (search && search.trim()) {
      const q = search.trim().toLowerCase();
      cities = cities.filter(c =>
        (c.cityName || '').toLowerCase().includes(q) ||
        (c.cityCode || '').toLowerCase().includes(q) ||
        (c.state || '').toLowerCase().includes(q) ||
        (c.pincode || '').toLowerCase().includes(q)
      );
    }

    // Fetch area counts from existing Area collection
    let areaCountMap = {};
    try {
      const areaCounts = await Area.aggregate([
        { $match: { is_active: true } },
        { $group: { _id: { $toLower: '$city' }, count: { $sum: 1 } } }
      ]);
      areaCounts.forEach(a => {
        if (a._id) areaCountMap[a._id] = a.count;
      });
    } catch (areaErr) {
      console.warn('Could not aggregate area counts:', areaErr.message);
    }

    const data = cities.map(c => {
      const lowerName = (c.cityName || '').toLowerCase();
      return {
        ...c,
        areaCount: areaCountMap[lowerName] || 0
      };
    });

    // Sort alphabetically by cityName
    data.sort((a, b) => (a.cityName || '').localeCompare(b.cityName || ''));

    return res.status(200).json({
      success: true,
      count: data.length,
      data,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Get single City by ID
 * @route   GET /api/cities/:id
 * @access  Private
 */
const getCityById = async (req, res, next) => {
  try {
    const { id } = req.params;
    const doc = await getOrCreateCityMasterDoc();
    const cities = doc.extraSettings?.cities || [];
    const city = cities.find(c => String(c._id) === String(id));

    if (!city) {
      return res.status(404).json({
        success: false,
        message: 'City not found',
      });
    }

    let areaCount = 0;
    try {
      areaCount = await Area.countDocuments({
        city: { $regex: new RegExp(`^${(city.cityName || '').trim()}$`, 'i') },
        is_active: true,
      });
    } catch (e) { }

    return res.status(200).json({
      success: true,
      data: {
        ...city,
        areaCount
      },
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Create a new City
 * @route   POST /api/cities
 * @access  Private (Admin / Manager)
 */
const createCity = async (req, res, next) => {
  try {
    const { cityName, cityCode, state, country, pincode, tier, isActive } = req.body;

    if (!cityName || !cityName.trim()) {
      return res.status(400).json({
        success: false,
        message: 'City name is required',
      });
    }

    const cleanName = cityName.trim();
    const doc = await getOrCreateCityMasterDoc();
    const cities = doc.extraSettings?.cities || [];

    // Check duplicate
    const existing = cities.find(c => (c.cityName || '').toLowerCase() === cleanName.toLowerCase());
    if (existing) {
      return res.status(400).json({
        success: false,
        message: `City '${cleanName}' already exists`,
      });
    }

    const newCity = {
      _id: new mongoose.Types.ObjectId().toString(),
      cityName: cleanName,
      cityCode: cityCode ? cityCode.trim().toUpperCase() : cleanName.substring(0, 3).toUpperCase(),
      state: state ? state.trim() : 'Gujarat',
      country: country ? country.trim() : 'India',
      pincode: pincode ? pincode.trim() : '',
      tier: tier || 'Tier-2',
      isActive: isActive !== undefined ? Boolean(isActive) : true,
      createdBy: req.user ? req.user._id : null,
      updatedBy: req.user ? req.user._id : null,
      createdAt: new Date(),
      updatedAt: new Date()
    };

    cities.push(newCity);
    doc.extraSettings = { ...doc.extraSettings, cities };
    doc.markModified('extraSettings');
    await doc.save();

    return res.status(201).json({
      success: true,
      message: 'City created successfully',
      data: newCity,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Update an existing City
 * @route   PUT /api/cities/:id
 * @access  Private (Admin / Manager)
 */
const updateCity = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { cityName, cityCode, state, country, pincode, tier, isActive } = req.body;

    const doc = await getOrCreateCityMasterDoc();
    const cities = doc.extraSettings?.cities || [];
    const index = cities.findIndex(c => String(c._id) === String(id));

    if (index === -1) {
      return res.status(404).json({
        success: false,
        message: 'City not found',
      });
    }

    const city = cities[index];

    if (cityName && cityName.trim()) {
      const cleanName = cityName.trim();
      if (cleanName.toLowerCase() !== (city.cityName || '').toLowerCase()) {
        const duplicate = cities.find(c => String(c._id) !== String(id) && (c.cityName || '').toLowerCase() === cleanName.toLowerCase());
        if (duplicate) {
          return res.status(400).json({
            success: false,
            message: `City '${cleanName}' already exists`,
          });
        }
      }
      city.cityName = cleanName;
    }

    if (cityCode !== undefined) city.cityCode = cityCode.trim().toUpperCase();
    if (state !== undefined) city.state = state.trim();
    if (country !== undefined) city.country = country.trim();
    if (pincode !== undefined) city.pincode = pincode.trim();
    if (tier !== undefined) city.tier = tier;
    if (isActive !== undefined) city.isActive = Boolean(isActive);

    city.updatedBy = req.user ? req.user._id : null;
    city.updatedAt = new Date();

    cities[index] = city;
    doc.extraSettings = { ...doc.extraSettings, cities };
    doc.markModified('extraSettings');
    await doc.save();

    return res.status(200).json({
      success: true,
      message: 'City updated successfully',
      data: city,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Toggle City Active Status
 * @route   PATCH /api/cities/:id/toggle
 * @access  Private (Admin / Manager)
 */
const toggleCityStatus = async (req, res, next) => {
  try {
    const { id } = req.params;
    const doc = await getOrCreateCityMasterDoc();
    const cities = doc.extraSettings?.cities || [];
    const index = cities.findIndex(c => String(c._id) === String(id));

    if (index === -1) {
      return res.status(404).json({
        success: false,
        message: 'City not found',
      });
    }

    cities[index].isActive = !cities[index].isActive;
    cities[index].updatedBy = req.user ? req.user._id : null;
    cities[index].updatedAt = new Date();

    doc.extraSettings = { ...doc.extraSettings, cities };
    doc.markModified('extraSettings');
    await doc.save();

    return res.status(200).json({
      success: true,
      message: `City '${cities[index].cityName}' is now ${cities[index].isActive ? 'Active' : 'Inactive'}`,
      data: cities[index],
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Delete City (or block delete if areas are linked)
 * @route   DELETE /api/cities/:id
 * @access  Private (Admin)
 */
const deleteCity = async (req, res, next) => {
  try {
    const { id } = req.params;
    const doc = await getOrCreateCityMasterDoc();
    const cities = doc.extraSettings?.cities || [];
    const city = cities.find(c => String(c._id) === String(id));

    if (!city) {
      return res.status(404).json({
        success: false,
        message: 'City not found',
      });
    }

    // Check if any areas exist in this city
    let linkedAreaCount = 0;
    try {
      linkedAreaCount = await Area.countDocuments({
        city: { $regex: new RegExp(`^${(city.cityName || '').trim()}$`, 'i') },
      });
    } catch (e) { }

    if (linkedAreaCount > 0) {
      return res.status(400).json({
        success: false,
        message: `Cannot permanently delete '${city.cityName}' as ${linkedAreaCount} Area(s) are linked to it. Please deactivate the city instead.`,
      });
    }

    const updatedCities = cities.filter(c => String(c._id) !== String(id));
    doc.extraSettings = { ...doc.extraSettings, cities: updatedCities };
    doc.markModified('extraSettings');
    await doc.save();

    return res.status(200).json({
      success: true,
      message: `City '${city.cityName}' deleted successfully`,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Seed Default Cities
 * @route   POST /api/cities/seed
 * @access  Private (Admin)
 */
const seedCities = async (req, res, next) => {
  try {
    const doc = await getOrCreateCityMasterDoc();
    let cities = doc.extraSettings?.cities || [];
    let seeded = 0;

    for (const c of DEFAULT_CITIES) {
      const exists = cities.find(x => (x.cityName || '').toLowerCase() === c.cityName.toLowerCase());
      if (!exists) {
        cities.push({
          ...c,
          _id: new mongoose.Types.ObjectId().toString(),
          isActive: true,
          createdBy: req.user ? req.user._id : null,
          createdAt: new Date(),
          updatedAt: new Date()
        });
        seeded++;
      }
    }

    doc.extraSettings = { ...doc.extraSettings, cities };
    doc.markModified('extraSettings');
    await doc.save();

    return res.status(200).json({
      success: true,
      message: `Seeding complete. Added ${seeded} new cities.`,
      count: cities.length,
      data: cities,
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getCities,
  getCityById,
  createCity,
  updateCity,
  toggleCityStatus,
  deleteCity,
  seedCities,
};
