/**
 * Unit of Measurement (UOM) and Dimension Conversion Helper
 *
 * Rules:
 * Allowed Units:
 *  - 'PCS'
 *  - 'UNIT'
 *  - 'KG'
 *
 * Conversion Rules:
 *  1. PCS:
 *     - No Feet/Inches
 *     - No MM conversion
 *  2. KG:
 *     - No Feet/Inches
 *     - No MM conversion
 *  3. UNIT:
 *     - Supports Feet (FT) and Inches (IN)
 *     - Length, Width and Height can be entered in FT/IN
 *     - System automatically converts dimensions into MM:
 *       1 FT = 304.8 MM
 *       1 IN = 25.4 MM
 */

const ALLOWED_UNITS = [
  'PCS',
  'UNIT',
  'KG',
  'METER',
  'METERS',
  'MTR',
  'SQFT',
  'SQMT',
  'SQM',
  'FEET',
  'FT',
  'INCH',
  'IN',
  'BOX',
  'SET',
  'ROLL',
  'NOS',
  'LOT',
  'MM',
  'CM',
  'LTR',
  'TON',
];
const MM_PER_FT = 304.8;
const MM_PER_IN = 25.4;

const round2 = (val) => {
  if (val === undefined || val === null || isNaN(val)) return 0;
  return Number(Math.round(Number(val) + 'e2') + 'e-2');
};

/**
 * Validates and normalizes UOM / Unit
 * @param {string} rawUnit - e.g. 'pcs', 'PCS', 'kg', 'unit', 'UNIT', 'Meter', 'SqFt'
 * @returns {string} - Normalized UOM
 */
const normalizeUnit = (rawUnit) => {
  if (!rawUnit) return 'PCS';
  const clean = String(rawUnit).trim().toUpperCase();
  if (ALLOWED_UNITS.includes(clean)) {
    if (clean === 'METERS' || clean === 'MTR') return 'METER';
    if (clean === 'SQM') return 'SQMT';
    if (clean === 'FEET' || clean === 'FT') return 'FEET';
    if (clean === 'IN' || clean === 'INCHES') return 'INCH';
    if (clean === 'UNITS' || clean === 'NOS' || clean === 'NO') return 'UNIT';
    if (clean === 'KGS' || clean === 'KILOGRAM' || clean === 'KILOGRAMS') return 'KG';
    if (clean === 'PC' || clean === 'PIECE' || clean === 'PIECES') return 'PCS';
    return clean;
  }
  // Allow common aliases if necessary
  if (clean === 'PC' || clean === 'PIECE' || clean === 'PIECES') return 'PCS';
  if (clean === 'KGS' || clean === 'KILOGRAM' || clean === 'KILOGRAMS') return 'KG';
  if (clean === 'UNITS' || clean === 'NOS' || clean === 'NO') return 'UNIT';

  return clean || 'PCS';
};

/**
 * Converts FT + IN to MM
 * Formula: (FT * 304.8) + (IN * 25.4)
 */
const convertFtInToMm = (ft = 0, inches = 0) => {
  const safeFt = Number(ft) || 0;
  const safeIn = Number(inches) || 0;
  return round2(safeFt * MM_PER_FT + safeIn * MM_PER_IN);
};

/**
 * Processes line item unit and dimension conversion
 * @param {Object} rawItem - Line item from request payload
 * @returns {Object} - Clean unit, dimensions in FT/IN, converted MM, and formatted sizeMm
 */
const processItemUnitAndDimensions = (rawItem = {}) => {
  const unit = normalizeUnit(rawItem.unit || rawItem.uom || 'PCS');

  // Rule 1 & 2: PCS and KG have no Feet/Inches and no MM conversion
  if (unit === 'PCS' || unit === 'KG') {
    return {
      unit,
      uom: unit,
      lengthFt: 0,
      lengthIn: 0,
      widthFt: 0,
      widthIn: 0,
      heightFt: 0,
      heightIn: 0,
      lengthMm: 0,
      widthMm: 0,
      heightMm: 0,
      sizeMm: '',
    };
  }

  // Rule 3: UNIT supports FT and IN with automatic conversion to MM
  // Accept direct properties or nested dimensions object
  const dim = rawItem.dimensions || {};
  const lengthFt = Number(rawItem.lengthFt ?? dim.lengthFt ?? dim.length?.ft ?? 0) || 0;
  const lengthIn = Number(rawItem.lengthIn ?? dim.lengthIn ?? dim.length?.in ?? 0) || 0;

  const widthFt = Number(rawItem.widthFt ?? dim.widthFt ?? dim.width?.ft ?? 0) || 0;
  const widthIn = Number(rawItem.widthIn ?? dim.widthIn ?? dim.width?.in ?? 0) || 0;

  const heightFt = Number(rawItem.heightFt ?? dim.heightFt ?? dim.height?.ft ?? 0) || 0;
  const heightIn = Number(rawItem.heightIn ?? dim.heightIn ?? dim.height?.in ?? 0) || 0;

  const lengthMm = convertFtInToMm(lengthFt, lengthIn);
  const widthMm = convertFtInToMm(widthFt, widthIn);
  const heightMm = convertFtInToMm(heightFt, heightIn);

  // Auto-generate sizeMm representation
  let sizeMm = (rawItem.sizeMm || '').toString().trim();
  if (lengthMm > 0 && widthMm > 0 && heightMm > 0) {
    sizeMm = `${lengthMm}x${widthMm}x${heightMm} mm`;
  } else if (lengthMm > 0 && widthMm > 0) {
    sizeMm = `${lengthMm}x${widthMm} mm`;
  } else if (lengthMm > 0) {
    sizeMm = `${lengthMm} mm`;
  }

  return {
    unit,
    uom: unit,
    lengthFt,
    lengthIn,
    widthFt,
    widthIn,
    heightFt,
    heightIn,
    lengthMm,
    widthMm,
    heightMm,
    sizeMm,
  };
};

module.exports = {
  ALLOWED_UNITS,
  MM_PER_FT,
  MM_PER_IN,
  normalizeUnit,
  convertFtInToMm,
  processItemUnitAndDimensions,
};
