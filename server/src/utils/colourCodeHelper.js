/**
 * Utility to auto-generate and resolve Customer Colour Code (e.g. NIC.1004)
 * and Niltone Colour Code (e.g. NILTON4) for Quotation and Sales Order items.
 */

/**
 * Resolves or auto-generates Customer Colour Code and Niltone Colour Code
 * 
 * Rules:
 * 1. If item payload provides customerColourCode / customerColorCode, use it.
 *    Otherwise, auto-generate as NIC.${1000 + customerNumber} (e.g. NIC.1004).
 * 2. If item payload provides niltoneColourCode / colourCode, use it.
 *    Otherwise, auto-generate as NILTON${customerNumber} (e.g. NILTON4).
 * 
 * @param {Object} customer - Customer document or snapshot
 * @param {Object} item - Line item payload
 * @param {number} fallbackIndex - Item sequence fallback if customer has no numeric code
 * @returns {{ customerColourCode: string, niltoneColourCode: string, colourCode: string }}
 */
const resolveColourCodes = (customer, item = {}, fallbackIndex = 0) => {
  // 1. Determine customerColourCode for this specific item
  let custCode = (item.customerColourCode || item.customerColorCode || '').toString().trim();

  // 2. Extract series number from this specific item's customerColourCode
  let num = fallbackIndex + 1;
  const matchCust = custCode.match(/NIC\.?(\d+)/i);
  if (matchCust && matchCust[1]) {
    const parsed = parseInt(matchCust[1], 10);
    num = parsed >= 1000 ? parsed - 1000 : parsed;
  } else if (/^\d+$/.test(custCode)) {
    const parsed = parseInt(custCode, 10);
    num = parsed >= 1000 ? parsed - 1000 : parsed;
    custCode = `NIC.${1000 + num}`;
  } else if (!custCode) {
    custCode = `NIC.${1000 + num}`;
  }

  // 3. Determine niltoneColourCode for this specific item
  let nilCode = (item.niltoneColourCode || item.niltoneColorCode || '').toString().trim();
  if (!nilCode && item.colourCode && !String(item.colourCode).trim().toUpperCase().startsWith('NIC.')) {
    nilCode = item.colourCode.toString().trim();
  }

  if (nilCode && !nilCode.toUpperCase().startsWith('NIC.') && nilCode !== 'DEFAULT') {
    nilCode = nilCode.toUpperCase().replace(/^NILTON(\d+)$/, 'NILTONE$1');
  } else {
    // Falls back to THIS ITEM'S series number, never a customer-wide override!
    nilCode = `NILTONE${num}`;
  }

  return {
    customerColourCode: custCode,
    niltoneColourCode: nilCode,
    colourCode: nilCode,
  };
};

/**
 * Scans all collections (Quotation, SalesOrder, MaterialReceiving, Challan)
 * to find the highest series number already used across the system.
 * Returns the exact next available series codes (e.g. NIC.1007 and NILTONE7).
 */
const getSystemNextShadeCode = async ({ count = 1 } = {}) => {
  const mongoose = require('mongoose');
  const Quotation = mongoose.models.Quotation || require('../models/crm/Quotation');
  const { SalesOrder } = require('../models/crm/SalesOrder');
  const MaterialReceiving = mongoose.models.MaterialReceiving || require('../models/operations/MaterialReceiving');
  const Challan = mongoose.models.Challan || require('../models/operations/Challan');

  const [quotes, orders, mrs, challans] = await Promise.all([
    Quotation.find({ isDeleted: { $ne: true } }, { 'items.customerColourCode': 1, 'items.niltoneColourCode': 1, 'items.colourCode': 1 }).lean(),
    SalesOrder.find({ isDeleted: { $ne: true } }, { 'items.customerColourCode': 1, 'items.niltoneColourCode': 1, 'items.colourCode': 1, niltoneColourCode: 1, colourCode: 1 }).lean(),
    MaterialReceiving.find({ isDeleted: { $ne: true } }, { 'items.customerColourCode': 1, 'items.niltoneColourCode': 1 }).lean(),
    Challan.find({ isDeleted: { $ne: true } }, { customerColourCode: 1, niltoneColourCode: 1 }).lean(),
  ]);

  let maxFound = 0;
  const inspectCode = (code) => {
    if (!code) return;
    const s = String(code).trim();
    const mCust = s.match(/NIC\.?(\d+)/i);
    if (mCust && mCust[1]) {
      const n = parseInt(mCust[1], 10);
      const val = n >= 1000 ? n - 1000 : n;
      if (val > maxFound) maxFound = val;
    }
    const mNil = s.match(/NILTONE?(\d+)/i);
    if (mNil && mNil[1]) {
      const val = parseInt(mNil[1], 10);
      if (val > maxFound) maxFound = val;
    }
  };

  quotes.forEach(q => (q.items || []).forEach(it => { inspectCode(it.customerColourCode); inspectCode(it.niltoneColourCode); inspectCode(it.colourCode); }));
  orders.forEach(o => {
    inspectCode(o.niltoneColourCode);
    inspectCode(o.colourCode);
    (o.items || []).forEach(it => { inspectCode(it.customerColourCode); inspectCode(it.niltoneColourCode); inspectCode(it.colourCode); });
  });
  mrs.forEach(mr => (mr.items || []).forEach(it => { inspectCode(it.customerColourCode); inspectCode(it.niltoneColourCode); }));
  challans.forEach(ch => { inspectCode(ch.customerColourCode); inspectCode(ch.niltoneColourCode); });

  const startNum = maxFound + 1;
  const requestedCount = Math.max(1, parseInt(count, 10) || 1);
  const codes = [];
  for (let i = 0; i < requestedCount; i++) {
    const currentNum = startNum + i;
    codes.push({
      seriesIndex: currentNum,
      customerColourCode: `NIC.${1000 + currentNum}`,
      niltoneColourCode: `NILTONE${currentNum}`,
      colourCode: `NILTONE${currentNum}`,
    });
  }

  return {
    success: true,
    data: codes[0],
    codes,
    nextSeriesNum: startNum,
  };
};

module.exports = {
  resolveColourCodes,
  getSystemNextShadeCode,
};
