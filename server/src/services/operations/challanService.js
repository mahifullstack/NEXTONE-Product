const Challan = require('../../models/operations/Challan');
const Customer = require('../../models/Customer');
const { SalesOrder } = require('../../models/crm/SalesOrder');
const MaterialReceiving = require('../../models/operations/MaterialReceiving');
const mongoose = require('mongoose');

/**
 * Module 10: Inbound Challan Read & Atomic Reservation Service
 * Sole owner of physical material receipt records.
 * Provides concurrency-safe atomic conditional reservations for Module 6.
 */

/**
 * Fetch a single Challan by ID with populated Customer and SalesOrder references
 */
const getById = async (challanId) => {
  if (!mongoose.Types.ObjectId.isValid(challanId)) return null;
  return Challan.findOne({ _id: challanId, isDeleted: false })
    .populate('customer', 'customerCode customerName companyName billingAddress deliveryAddress')
    .populate('salesOrder', 'orderNumber quotationNumber technicalParams qcParams materialCategory item customerColourCode niltoneColourCode');
};

/**
 * Auto-sync unsynced MaterialReceiving entries to Challan collection.
 * Ensures any material received at the gate or verified is immediately available to Production Planning.
 */
const syncMaterialReceivingToChallan = async (specificEntry = null) => {
  try {
    const MaterialReceiving = mongoose.models.MaterialReceiving || require('../../models/operations/MaterialReceiving');
    const { resolveColourCodes } = require('../../utils/colourCodeHelper');

    const query = specificEntry
      ? { _id: specificEntry._id || specificEntry, isDeleted: false }
      : { isDeleted: false, status: { $in: ['ACCEPTED', 'PARTIALLY_ACCEPTED', 'VERIFIED'] } };

    const entries = await MaterialReceiving.find(query)
      .populate('customer', 'customerCode customerName companyName')
      .populate('salesOrder');

    for (const entry of entries) {
      if (!Array.isArray(entry.items) || entry.items.length === 0) continue;

      for (let idx = 0; idx < entry.items.length; idx++) {
        const item = entry.items[idx];
        const challanDocNumber = entry.items.length > 1
          ? `${entry.challanNo}-${idx + 1}`
          : entry.challanNo;

        let resolved = { customerColourCode: '', niltoneColourCode: '', colourCode: '' };
        try {
          resolved = resolveColourCodes(entry.customer, item, idx);
        } catch (e) { }

        let resolvedNil = (item.niltoneColourCode && item.niltoneColourCode !== 'DEFAULT')
          ? item.niltoneColourCode.trim().toUpperCase().replace(/^NILTON(\d+)$/, 'NILTONE$1')
          : (resolved.niltoneColourCode || resolved.colourCode || 'NILTONE1').toUpperCase().replace(/^NILTON(\d+)$/, 'NILTONE$1');

        let resolvedCust = item.customerColourCode || resolved.customerColourCode || '';

        const qtyAvailable = Number(item.acceptedQty || 0) > 0
          ? Number(item.acceptedQty)
          : Number(item.challanQty || item.receivedQty || 1);

        const custId = entry.customer?._id || entry.customer;
        if (!custId) continue;

        let challanDoc = await Challan.findOne({
          challanNo: challanDocNumber,
          isDeleted: false,
        });

        const rawMm = item.sizeMm !== null && item.sizeMm !== undefined && item.sizeMm !== '' ? item.sizeMm : null;
        const rawHt = item.sizeHeight !== null && item.sizeHeight !== undefined && item.sizeHeight !== '' ? item.sizeHeight : null;

        if (!challanDoc) {
          challanDoc = new Challan({
            challanNo: challanDocNumber,
            niltoneChallanNo: entry.receivingNo || '',
            niltoneChallanNoTemp: entry.niltoneChallanNoTemp || '',
            salesOrder: entry.salesOrder ? entry.salesOrder._id : null,
            materialReceiving: entry._id,
            customer: custId,
            customerCode: entry.customerCode || entry.customer?.customerCode || '',
            customerName: entry.customerName || entry.customer?.customerName || '',
            companyName: entry.companyName || entry.customer?.companyName || '',
            item: item.itemName,
            items: [{
              item: item.itemName,
              niltoneColourCode: resolvedNil,
              customerColourCode: resolvedCust,
              receivedQty: Number(item.receivedQty !== null && item.receivedQty !== undefined ? item.receivedQty : item.challanQty || qtyAvailable),
              acceptedQty: qtyAvailable,
              rejectedQty: Number(item.rejectedQty || 0),
              reservedQty: 0,
              uom: (item.uom || 'PCS').toUpperCase(),
              sizeHeight: rawHt,
              sizeMm: rawMm,
              thickness: (item.thickness !== undefined && item.thickness !== null && item.thickness !== '') ? Number(item.thickness) : null,
              price: (item.price !== undefined && item.price !== null && item.price !== '' && !isNaN(Number(item.price))) ? Number(item.price) : ((item.rate !== undefined && item.rate !== null && item.rate !== '') ? Number(item.rate) : null),
              rate: (item.rate !== undefined && item.rate !== null && item.rate !== '' && !isNaN(Number(item.rate))) ? Number(item.rate) : ((item.price !== undefined && item.price !== null && item.price !== '') ? Number(item.price) : null),
              priority: item.priority || entry.priority || 'LOW',
              materialCategory: item.materialCategory || item.processType || entry.materialCategory || 'WITH_PRETREATMENT',
              processType: item.processType || item.materialCategory || entry.materialCategory || 'WITH_PRETREATMENT',
            }],
            niltoneColourCode: resolvedNil,
            customerColourCode: resolvedCust,
            materialCategory: item.materialCategory || item.processType || entry.materialCategory || 'WITH_PRETREATMENT',
            receivedQty: Number(item.receivedQty !== null && item.receivedQty !== undefined ? item.receivedQty : item.challanQty || qtyAvailable),
            acceptedQty: qtyAvailable,
            rejectedQty: Number(item.rejectedQty || 0),
            reservedQty: 0,
            uom: (item.uom || 'PCS').toUpperCase(),
            sizeHeight: rawHt,
            sizeMm: rawMm,
            receivedBy: entry.receiverName || '',
            notes: entry.challanNotes || entry.remarks || '',
            receivedDate: entry.receivingDatetime || new Date(),
            expectedDeliveryDate: entry.expectedDeliveryDate || null,
            priority: item.priority || entry.priority || 'LOW',
            status: 'ACCEPTED',
          });
          await challanDoc.save();
        } else {
          // Keep all fields (item, colour codes, quantities, receiving ref, size) synced
          const targetNil = (item.niltoneColourCode && item.niltoneColourCode !== 'DEFAULT')
            ? item.niltoneColourCode.trim().toUpperCase().replace(/^NILTON(\d+)$/, 'NILTONE$1')
            : resolvedNil;
          const targetCust = item.customerColourCode || resolvedCust;

          challanDoc.materialReceiving = entry._id;
          challanDoc.customer = custId;
          challanDoc.customerCode = entry.customerCode || entry.customer?.customerCode || challanDoc.customerCode;
          challanDoc.customerName = entry.customerName || entry.customer?.customerName || challanDoc.customerName;
          challanDoc.companyName = entry.companyName || entry.customer?.companyName || challanDoc.companyName;
          challanDoc.item = item.itemName;
          challanDoc.niltoneColourCode = targetNil;
          challanDoc.customerColourCode = targetCust;
          challanDoc.uom = (item.uom || 'PCS').toUpperCase();
          if (rawHt !== null) challanDoc.sizeHeight = rawHt;
          if (rawMm !== null) challanDoc.sizeMm = rawMm;
          challanDoc.items = [{
            item: item.itemName,
            niltoneColourCode: targetNil,
            customerColourCode: targetCust,
            receivedQty: Number(item.receivedQty !== null && item.receivedQty !== undefined ? item.receivedQty : item.challanQty || qtyAvailable),
            acceptedQty: qtyAvailable,
            rejectedQty: Number(item.rejectedQty || 0),
            reservedQty: challanDoc.reservedQty || 0,
            uom: (item.uom || 'PCS').toUpperCase(),
            sizeHeight: rawHt ?? challanDoc.sizeHeight ?? null,
            sizeMm: rawMm ?? challanDoc.sizeMm ?? null,
            thickness: (item.thickness !== undefined && item.thickness !== null && item.thickness !== '') ? Number(item.thickness) : null,
            price: (item.price !== undefined && item.price !== null && item.price !== '' && !isNaN(Number(item.price))) ? Number(item.price) : ((item.rate !== undefined && item.rate !== null && item.rate !== '') ? Number(item.rate) : null),
            rate: (item.rate !== undefined && item.rate !== null && item.rate !== '' && !isNaN(Number(item.rate))) ? Number(item.rate) : ((item.price !== undefined && item.price !== null && item.price !== '') ? Number(item.price) : null),
            priority: item.priority || entry.priority || challanDoc.priority || 'LOW',
            materialCategory: item.materialCategory || item.processType || entry.materialCategory || 'WITH_PRETREATMENT',
            processType: item.processType || item.materialCategory || entry.materialCategory || 'WITH_PRETREATMENT',
          }];
          challanDoc.receivedQty = Number(item.receivedQty !== null && item.receivedQty !== undefined ? item.receivedQty : item.challanQty || qtyAvailable);
          challanDoc.acceptedQty = qtyAvailable;
          challanDoc.rejectedQty = Number(item.rejectedQty || 0);
          challanDoc.materialCategory = item.materialCategory || item.processType || entry.materialCategory || challanDoc.materialCategory || 'WITH_PRETREATMENT';
          challanDoc.expectedDeliveryDate = entry.expectedDeliveryDate || challanDoc.expectedDeliveryDate || null;
          challanDoc.expectedCompletionDate = entry.expectedDeliveryDate || challanDoc.expectedCompletionDate || null;
          challanDoc.priority = item.priority || entry.priority || challanDoc.priority || 'LOW';
          challanDoc.status = 'ACCEPTED';
          challanDoc.isDeleted = false;

          await challanDoc.save();
        }
      }

      // Soft-delete any orphan challans for this MR (e.g. from previous naming bugs like -NILTONE9)
      const validChallanNos = entry.items.map((_, i) => entry.items.length > 1 ? `${entry.challanNo}-${i + 1}` : entry.challanNo);
      await Challan.updateMany(
        {
          materialReceiving: entry._id,
          challanNo: { $nin: validChallanNos },
          isDeleted: false,
        },
        { $set: { isDeleted: true } }
      );
    }
  } catch (err) {
    console.error('syncMaterialReceivingToChallan notice:', err.message);
  }
};

/**
 * Auto-sync Confirmed Sales Orders & Accepted Quotations into Challan collection.
 * Cleans up any dummy test data, and ensures real quotation/order items with full Technical & QC parameters
 * are immediately available to Production Planning.
 */
const syncOrdersAndQuotationsToChallan = async () => {
  try {
    const { SalesOrder } = require('../../models/crm/SalesOrder');
    const { Quotation } = require('../../models/crm/Quotation');
    const Customer = require('../../models/Customer');

    // 1. Purge dummy test records that have no valid linked salesOrder, quotation or MR
    await Challan.deleteMany({
      $or: [
        { challanNo: { $in: ['CH-2026-0891', 'CH-2026-0892'] } },
        { customerName: { $in: ['Acme Textiles', 'Modern Techno Extrusions'] }, salesOrder: null, quotation: null, materialReceiving: null }
      ]
    });

    // 2. Fetch all confirmed / active Sales Orders
    const salesOrders = await SalesOrder.find({
      isDeleted: false,
      status: { $in: ['CONFIRMED', 'RELEASED', 'READY_FOR_RECEIVING', 'MATERIAL_RECEIVED', 'IN_PRODUCTION', 'PENDING'] }
    }).populate('customer');

    for (const so of salesOrders) {
      if (!Array.isArray(so.items) || so.items.length === 0) continue;

      let linkedQuote = null;
      if (so.quotation && mongoose.Types.ObjectId.isValid(so.quotation)) {
        linkedQuote = await Quotation.findById(so.quotation);
      } else if (so.quotationNumber) {
        linkedQuote = await Quotation.findOne({ quotationNo: so.quotationNumber });
      }

      let custDoc = so.customer;
      if (!custDoc || !custDoc._id) {
        if (so.customer && String(so.customer).match(/^[0-9a-fA-F]{24}$/)) {
          custDoc = await Customer.findById(so.customer);
        } else if (so.customerCode) {
          custDoc = await Customer.findOne({ customerCode: so.customerCode, isDeleted: false });
        } else if (so.customerName) {
          custDoc = await Customer.findOne({ customerName: so.customerName, isDeleted: false });
        }
      }

      if (!custDoc) {
        const name = so.customerName || so.companyName || 'Customer';
        custDoc = await Customer.findOne({ customerName: name });
        if (!custDoc) {
          const nextCode = await Customer.generateNextCustomerCode().catch(() => 'C-TEMP');
          custDoc = await Customer.create({
            customerCode: so.customerCode || nextCode,
            customerName: name,
            companyName: so.companyName || name,
            status: 'Active',
            isActive: true,
          });
        }
      }

      const custId = custDoc._id;

      for (let idx = 0; idx < so.items.length; idx++) {
        const item = so.items[idx];
        const challanDocNumber = so.items.length > 1
          ? `CH-${so.orderNumber}-${idx + 1}`
          : `CH-${so.orderNumber}`;

        let rawNil = item.niltoneColourCode || item.colourCode || so.niltoneColourCode || '';
        if (!rawNil && linkedQuote?.items?.[idx]?.colourCode) {
          rawNil = linkedQuote.items[idx].colourCode;
        }
        let resolvedNil = rawNil.trim().toUpperCase().replace(/^NILTON(\d+)$/, 'NILTONE$1');

        let rawCust = item.customerColourCode || so.customerColourCode || '';
        if (!rawCust && linkedQuote?.items?.[idx]?.customerColourCode) {
          rawCust = linkedQuote.items[idx].customerColourCode;
        }

        const qty = Number(item.quantity || so.qty || 1);
        const itemName = item.itemName || item.product || item.productOrService || so.item || 'Item';

        const techParams = {
          totalPowderNeeded: so.technicalParams?.totalPowderNeeded ?? linkedQuote?.technicalParams?.totalPowderNeeded ?? null,
          airSpeed: so.technicalParams?.airSpeed ?? linkedQuote?.technicalParams?.airSpeed ?? null,
          gunSpeed: so.technicalParams?.gunSpeed ?? linkedQuote?.technicalParams?.gunSpeed ?? null,
          gunSpeedUp: so.technicalParams?.gunSpeedUp ?? linkedQuote?.technicalParams?.gunSpeedUp ?? null,
          gunSpeedDown: so.technicalParams?.gunSpeedDown ?? linkedQuote?.technicalParams?.gunSpeedDown ?? null,
          materialThickness: so.technicalParams?.materialThickness ?? linkedQuote?.technicalParams?.materialThickness ?? (item.thickness !== undefined && item.thickness !== null ? Number(item.thickness) : null),
          powderSpeed: so.technicalParams?.powderSpeed ?? linkedQuote?.technicalParams?.powderSpeed ?? null,
          conveyorSpeed: so.technicalParams?.conveyorSpeed ?? linkedQuote?.technicalParams?.conveyorSpeed ?? null,
          temperature: so.technicalParams?.temperature ?? linkedQuote?.technicalParams?.temperature ?? null,
          holdTime: so.technicalParams?.holdTime ?? linkedQuote?.technicalParams?.holdTime ?? null,
          totalGuns: so.technicalParams?.totalGuns ?? linkedQuote?.technicalParams?.totalGuns ?? null,
          gunsHeightMin: so.technicalParams?.gunsHeightMin ?? linkedQuote?.technicalParams?.gunsHeightMin ?? null,
          gunsHeightMax: so.technicalParams?.gunsHeightMax ?? linkedQuote?.technicalParams?.gunsHeightMax ?? null,
        };

        const qcParams = {
          thickness: so.qcParams?.thickness ?? linkedQuote?.qcParams?.thickness ?? null,
          mek: so.qcParams?.mek ?? linkedQuote?.qcParams?.mek ?? null,
          gloss: so.qcParams?.gloss ?? linkedQuote?.qcParams?.gloss ?? null,
          micron: so.qcParams?.micron ?? linkedQuote?.qcParams?.micron ?? null,
        };

        const rawMm = item.sizeMm || item.sizeMM || so.sizeMM || (item.lengthMm ? `${item.lengthMm}` : null) || linkedQuote?.items?.[idx]?.sizeMm || linkedQuote?.items?.[idx]?.sizeMM || null;
        const rawHt = item.sizeHeight || linkedQuote?.items?.[idx]?.sizeHeight || null;

        let challanDoc = await Challan.findOne({
          challanNo: challanDocNumber,
          isDeleted: false,
        });

        if (!challanDoc) {
          challanDoc = new Challan({
            challanNo: challanDocNumber,
            niltoneChallanNo: so.orderNumber,
            salesOrder: so._id,
            quotation: linkedQuote ? linkedQuote._id : null,
            quotationNo: so.quotationNumber || (linkedQuote ? linkedQuote.quotationNo : ''),
            customer: custId,
            customerCode: custDoc.customerCode || so.customerCode || '',
            customerName: custDoc.customerName || so.customerName || '',
            companyName: custDoc.companyName || so.companyName || '',
            item: itemName,
            items: [{
              item: itemName,
              niltoneColourCode: resolvedNil,
              customerColourCode: rawCust,
              receivedQty: qty,
              acceptedQty: qty,
              rejectedQty: 0,
              reservedQty: 0,
              uom: (item.uom || item.unit || so.uom || 'PCS').toUpperCase(),
              sizeHeight: rawHt,
              sizeMm: rawMm,
            }],
            niltoneColourCode: resolvedNil,
            customerColourCode: rawCust,
            materialCategory: so.materialCategory || 'WITH_PRETREATMENT',
            receivedQty: qty,
            acceptedQty: qty,
            rejectedQty: 0,
            reservedQty: 0,
            uom: (item.uom || item.unit || so.uom || 'PCS').toUpperCase(),
            sizeHeight: rawHt,
            sizeMm: rawMm,
            receivedBy: 'System Auto-Sync',
            notes: so.specialInstructions || so.customerRequirements || '',
            receivedDate: so.orderDate || new Date(),
            expectedDeliveryDate: so.deliveryDate || so.expectedDeliveryDate || (linkedQuote ? (linkedQuote.deliveryDate || linkedQuote.expectedDeliveryDate) : null) || so.orderDate || new Date(),
            expectedCompletionDate: so.deliveryDate || so.expectedDeliveryDate || (linkedQuote ? (linkedQuote.deliveryDate || linkedQuote.expectedDeliveryDate) : null) || so.orderDate || new Date(),
            technicalParams: techParams,
            qcParams: qcParams,
            status: 'ACCEPTED',
          });
          await challanDoc.save();
        } else {
          challanDoc.salesOrder = so._id;
          challanDoc.quotation = linkedQuote ? linkedQuote._id : challanDoc.quotation;
          challanDoc.quotationNo = so.quotationNumber || (linkedQuote ? linkedQuote.quotationNo : challanDoc.quotationNo);
          challanDoc.customer = custId;
          challanDoc.customerCode = custDoc.customerCode || challanDoc.customerCode;
          challanDoc.customerName = custDoc.customerName || challanDoc.customerName;
          challanDoc.companyName = custDoc.companyName || challanDoc.companyName;
          challanDoc.item = itemName;
          if (resolvedNil) challanDoc.niltoneColourCode = resolvedNil;
          if (rawCust) challanDoc.customerColourCode = rawCust;
          if (rawMm !== null) challanDoc.sizeMm = rawMm;
          if (rawHt !== null) challanDoc.sizeHeight = rawHt;
          challanDoc.items = [{
            item: itemName,
            niltoneColourCode: resolvedNil || challanDoc.niltoneColourCode,
            customerColourCode: rawCust || challanDoc.customerColourCode,
            receivedQty: qty,
            acceptedQty: qty,
            rejectedQty: 0,
            reservedQty: challanDoc.reservedQty || 0,
            uom: (item.uom || item.unit || so.uom || 'PCS').toUpperCase(),
            sizeHeight: rawHt ?? challanDoc.sizeHeight ?? null,
            sizeMm: rawMm ?? challanDoc.sizeMm ?? null,
          }];
          challanDoc.receivedQty = qty;
          challanDoc.acceptedQty = qty;
          challanDoc.technicalParams = techParams;
          challanDoc.qcParams = qcParams;
          challanDoc.materialCategory = so.materialCategory || challanDoc.materialCategory;
          const soExp = so.deliveryDate || so.expectedDeliveryDate || (linkedQuote ? (linkedQuote.deliveryDate || linkedQuote.expectedDeliveryDate) : null) || so.orderDate;
          if (soExp) {
            challanDoc.expectedDeliveryDate = soExp;
            challanDoc.expectedCompletionDate = soExp;
          }
          challanDoc.status = 'ACCEPTED';
          challanDoc.isDeleted = false;
          await challanDoc.save();
        }
      }
    }

    // 3. Also check approved / accepted quotations that don't already have a sales order challan
    const standaloneQuotes = await Quotation.find({
      isDeleted: false,
      status: { $in: ['ACCEPTED', 'APPROVED', 'SENT', 'CONFIRMED'] }
    }).populate('customerId');

    for (const q of standaloneQuotes) {
      if (!Array.isArray(q.items) || q.items.length === 0) continue;
      const existingSo = await SalesOrder.findOne({
        $or: [{ quotation: q._id }, { quotationNumber: q.quotationNo }],
        isDeleted: false
      });
      if (existingSo) continue;

      const custDoc = q.customerId;
      if (!custDoc) continue;

      for (let idx = 0; idx < q.items.length; idx++) {
        const item = q.items[idx];
        const challanDocNumber = q.items.length > 1
          ? `CH-${q.quotationNo}-${idx + 1}`
          : `CH-${q.quotationNo}`;

        const rawNil = item.colourCode || '';
        const resolvedNil = rawNil.trim().toUpperCase().replace(/^NILTON(\d+)$/, 'NILTONE$1');
        const rawCust = item.customerColourCode || '';
        const qty = Number(item.quantity || 1);
        const itemName = item.productOrService || item.name || item.product || 'Item';
        const qExp = q.deliveryDate || q.expectedDeliveryDate || q.validUntil || q.quotationDate || new Date();

        const rawMm = item.sizeMm || item.sizeMM || (item.lengthMm ? `${item.lengthMm}` : null) || null;
        const rawHt = item.sizeHeight || item.heightMm || null;

        let challanDoc = await Challan.findOne({ challanNo: challanDocNumber, isDeleted: false });
        if (!challanDoc) {
          challanDoc = new Challan({
            challanNo: challanDocNumber,
            niltoneChallanNo: q.quotationNo,
            quotation: q._id,
            quotationNo: q.quotationNo,
            customer: custDoc._id,
            customerCode: custDoc.customerCode || q.customerCode || '',
            customerName: custDoc.customerName || q.customerName || '',
            companyName: custDoc.companyName || q.companyName || '',
            item: itemName,
            items: [{
              item: itemName,
              niltoneColourCode: resolvedNil,
              customerColourCode: rawCust,
              receivedQty: qty,
              acceptedQty: qty,
              rejectedQty: 0,
              reservedQty: 0,
              uom: (item.uom || item.unit || 'PCS').toUpperCase(),
              sizeHeight: rawHt,
              sizeMm: rawMm,
            }],
            niltoneColourCode: resolvedNil,
            customerColourCode: rawCust,
            materialCategory: 'WITH_PRETREATMENT',
            receivedQty: qty,
            acceptedQty: qty,
            rejectedQty: 0,
            reservedQty: 0,
            uom: (item.uom || item.unit || 'PCS').toUpperCase(),
            sizeHeight: rawHt,
            sizeMm: rawMm,
            receivedBy: 'System Auto-Sync',
            receivedDate: q.quotationDate || new Date(),
            expectedDeliveryDate: qExp,
            expectedCompletionDate: qExp,
            technicalParams: q.technicalParams || {},
            qcParams: q.qcParams || {},
            status: 'ACCEPTED',
          });
          await challanDoc.save();
        } else {
          challanDoc.expectedDeliveryDate = challanDoc.expectedDeliveryDate || qExp;
          challanDoc.expectedCompletionDate = challanDoc.expectedCompletionDate || qExp;
          if (rawMm !== null) challanDoc.sizeMm = rawMm;
          if (rawHt !== null) challanDoc.sizeHeight = rawHt;
          challanDoc.items = [{
            item: itemName,
            niltoneColourCode: resolvedNil || challanDoc.niltoneColourCode,
            customerColourCode: rawCust || challanDoc.customerColourCode,
            receivedQty: qty,
            acceptedQty: qty,
            rejectedQty: 0,
            reservedQty: challanDoc.reservedQty || 0,
            uom: (item.uom || item.unit || 'PCS').toUpperCase(),
            sizeHeight: rawHt ?? challanDoc.sizeHeight ?? null,
            sizeMm: rawMm ?? challanDoc.sizeMm ?? null,
          }];
          challanDoc.status = 'ACCEPTED';
          challanDoc.isDeleted = false;
          await challanDoc.save();
        }
      }
    }
  } catch (err) {
    console.error('syncOrdersAndQuotationsToChallan notice:', err.message);
  }
};

/**
 * Reconciles Challan reservedQty with live active ProductionPlanRow reservations.
 * Frees up quantity from deleted or cancelled plans.
 */
const reconcileReservedQty = async () => {
  try {
    const ProductionPlanRow = mongoose.models.ProductionPlanRow || require('../../models/production/ProductionPlanRow');
    const ProductionPlan = mongoose.models.ProductionPlan || require('../../models/production/ProductionPlan');

    // Only count active non-deleted plans
    const activePlans = await ProductionPlan.find({ isDeleted: false }, { _id: 1 });
    const activePlanIds = activePlans.map(p => p._id);

    // Only active rows in non-deleted plans and non-rejected status
    const activeRows = await ProductionPlanRow.find(
      {
        plan: { $in: activePlanIds },
        isDeleted: false,
        approvalStatus: { $ne: 'REJECTED' },
      },
      { challanId: 1, reservedQty: 1, plannedQty: 1, approvalStatus: 1 }
    );

    const reservedMap = {};
    activeRows.forEach(r => {
      const cid = String(r.challanId);
      // Safe check: if reservedQty is explicitly 0, don't fall back to plannedQty
      const qty = Number(r.reservedQty !== undefined && r.reservedQty !== null ? r.reservedQty : (r.plannedQty || 0));
      reservedMap[cid] = (reservedMap[cid] || 0) + qty;
    });

    const challans = await Challan.find({ isDeleted: false });
    for (const ch of challans) {
      const activeReserved = reservedMap[String(ch._id)] || 0;
      if (ch.reservedQty !== activeReserved) {
        ch.reservedQty = activeReserved;
        await ch.save();
      }
    }
  } catch (e) {
    console.warn('reconcileReservedQty notice:', e.message);
  }
};

let lastSyncTimestamp = 0;
const SYNC_THROTTLE_MS = 30000; // 30 seconds throttle to avoid blocking queries

const runAutoSyncsIfNeeded = async (force = false) => {
  const now = Date.now();
  if (force || now - lastSyncTimestamp > SYNC_THROTTLE_MS) {
    lastSyncTimestamp = now;
    await syncMaterialReceivingToChallan();
    await syncOrdersAndQuotationsToChallan();
    await reconcileReservedQty();
  }
};

/**
 * Fast, dedicated endpoint to get list of available colours with current quantities.
 * Sub-10ms response time without heavy full-table joins or blocking syncs.
 */
const getAvailableColours = async () => {
  // Fire background sync if needed without blocking
  runAutoSyncsIfNeeded().catch((e) => console.warn('Background sync warning:', e.message));

  const challans = await Challan.find({
    isDeleted: false,
    status: { $in: ['ACCEPTED', 'VERIFIED'] },
  })
    .select('niltoneColourCode customerColourCode acceptedQty reservedQty customerName companyName')
    .lean();

  const colourMap = {};
  challans.forEach((ch) => {
    const code = (ch.niltoneColourCode || ch.customerColourCode || '').trim();
    if (!code || code === 'DEFAULT') return;

    const avail = Math.max(0, Number(ch.acceptedQty || 0) - Number(ch.reservedQty || 0));
    const cust = (ch.companyName || ch.customerName || '').trim();

    if (!colourMap[code]) {
      colourMap[code] = {
        colourCode: code,
        availableQty: 0,
        itemCount: 0,
        customerCode: ch.customerColourCode && ch.customerColourCode !== code ? ch.customerColourCode : '',
        customers: new Set(),
      };
    }
    colourMap[code].availableQty += avail;
    colourMap[code].itemCount += 1;
    if (cust) colourMap[code].customers.add(cust);
    if (ch.customerColourCode && ch.customerColourCode !== code && !colourMap[code].customerCode) {
      colourMap[code].customerCode = ch.customerColourCode;
    }
  });

  return Object.values(colourMap)
    .map((c) => ({
      ...c,
      customers: Array.from(c.customers).slice(0, 2).join(', '),
    }))
    .sort((a, b) => b.availableQty - a.availableQty);
};

/**
 * Fast endpoint to fetch verified Inward Challans that have items available for planning.
 * Returns challan summary with grouped line items, available quantities, sizes, and specs.
 * Unifies all line items of each physical Challan into a single clean selectable entry.
 */
const getChallansForPlanning = async () => {
  await runAutoSyncsIfNeeded();

  // 1. Soft-delete orphan challans whose MaterialReceiving was deleted or cancelled
  try {
    const MaterialReceiving = mongoose.models.MaterialReceiving || require('../../models/operations/MaterialReceiving');
    const deletedMRs = await MaterialReceiving.find({
      $or: [{ isDeleted: true }, { status: 'CANCELLED' }]
    }).select('_id').lean();
    if (deletedMRs.length > 0) {
      await Challan.updateMany(
        { materialReceiving: { $in: deletedMRs.map(m => m._id) }, isDeleted: false },
        { $set: { isDeleted: true } }
      );
    }
  } catch (e) {
    console.warn('Error soft-deleting orphan challans:', e.message);
  }

  // 2. Fetch all active Challans in the system eligible for planning
  const challanDocs = await Challan.find({
    isDeleted: false,
    status: { $in: ['ACCEPTED', 'VERIFIED', 'PENDING_VERIFICATION'] },
    challanNo: { $nin: ['CH-2026-0891', 'CH-2026-0892'] },
  })
    .populate('customer', 'customerCode customerName companyName')
    .populate('materialReceiving', 'isDeleted status challanNo customerChallanNo receivingNo expectedDeliveryDate challanDate priority materialCategory items')
    .populate('salesOrder', 'orderNumber deliveryDate expectedDeliveryDate')
    .sort({ receivedDate: -1, createdAt: -1 })
    .lean();

  const groups = new Map();

  for (const ch of challanDocs) {
    const mr = ch.materialReceiving;
    if (mr && (mr.isDeleted || mr.status === 'CANCELLED')) {
      continue;
    }

    const accepted = Number(ch.acceptedQty || 0);
    const reserved = Number(ch.reservedQty || 0);
    const available = Math.max(0, accepted - reserved);
    if (available <= 0) continue; // Only items with available quantity to plan

    // Determine the clean unified base challan number
    let baseNo = '';
    let groupKey = '';

    if (mr) {
      baseNo = (mr.customerChallanNo || mr.challanNo || ch.challanNo || '').trim();
      groupKey = `MR_${mr._id}`;
    } else if (ch.salesOrder) {
      baseNo = `CH-${ch.salesOrder.orderNumber || ''}`.trim();
      groupKey = `SO_${ch.salesOrder._id}`;
    } else {
      baseNo = (ch.challanNo || '').replace(/-\d+$/, '').trim();
      groupKey = `CH_${baseNo}`;
    }

    if (!baseNo) continue;
    baseNo = baseNo.toUpperCase();

    const lineItem = {
      _id: String(ch._id),
      challanId: ch._id, // Target for row-level atomic reservation in createPlanWithRows
      challanItemId: ch.items?.[0]?._id || ch._id,
      challanNo: baseNo,
      customerName: ch.customer?.companyName || ch.customer?.customerName || ch.companyName || ch.customerName || 'Customer',
      customerCode: ch.customer?.customerCode || ch.customerCode || '',
      itemName: ch.item || ch.items?.[0]?.item || 'Item',
      item: ch.item || ch.items?.[0]?.item || 'Item',
      niltoneColourCode: ch.niltoneColourCode || ch.items?.[0]?.niltoneColourCode || '',
      customerColourCode: ch.customerColourCode || ch.items?.[0]?.customerColourCode || '',
      colourCode: ch.niltoneColourCode || ch.customerColourCode || ch.items?.[0]?.niltoneColourCode || '',
      acceptedQty: accepted,
      reservedQty: reserved,
      availableQty: available,
      plannedQty: available,
      uom: (ch.uom || ch.items?.[0]?.uom || 'PCS').toUpperCase(),
      sizeMm: ch.sizeMm ?? ch.items?.[0]?.sizeMm ?? null,
      sizeHeight: ch.sizeHeight ?? ch.items?.[0]?.sizeHeight ?? null,
      technicalParams: ch.technicalParams || {},
      qcParams: ch.qcParams || {},
      expectedCompletionDate: ch.expectedCompletionDate || ch.expectedDeliveryDate || mr?.expectedDeliveryDate || ch.salesOrder?.expectedDeliveryDate || '',
      priority: ch.priority || mr?.priority || 'NORMAL',
      materialCategory: ch.materialCategory || mr?.materialCategory || 'WITH_PRETREATMENT',
    };

    if (!groups.has(groupKey)) {
      groups.set(groupKey, {
        _id: ch._id,
        challanId: ch._id,
        challanNo: baseNo,
        niltoneChallanNo: mr?.receivingNo || ch.salesOrder?.orderNumber || ch.niltoneChallanNo || '',
        quotationNo: ch.quotationNo || '',
        customer: ch.customer,
        customerName: ch.customer?.companyName || ch.customer?.customerName || ch.companyName || ch.customerName || 'Customer',
        customerCode: ch.customer?.customerCode || ch.customerCode || '',
        receivedDate: ch.receivedDate || mr?.challanDate || ch.salesOrder?.orderDate || ch.createdAt,
        expectedDeliveryDate: ch.expectedDeliveryDate || mr?.expectedDeliveryDate || ch.salesOrder?.expectedDeliveryDate || null,
        expectedCompletionDate: ch.expectedCompletionDate || mr?.expectedDeliveryDate || ch.salesOrder?.expectedDeliveryDate || null,
        totalAcceptedQty: 0,
        totalReservedQty: 0,
        totalAvailableQty: 0,
        itemCount: 0,
        items: [],
        materialCategory: ch.materialCategory || mr?.materialCategory || 'WITH_PRETREATMENT',
        priority: ch.priority || mr?.priority || 'NORMAL',
        notes: ch.notes || '',
      });
    }

    const grp = groups.get(groupKey);
    grp.items.push(lineItem);
    grp.totalAcceptedQty += accepted;
    grp.totalReservedQty += reserved;
    grp.totalAvailableQty += available;
    grp.itemCount += 1;
  }

  // Return all challans that have available items to plan, sorted latest first
  const result = Array.from(groups.values())
    .filter(g => g.totalAvailableQty > 0)
    .sort((a, b) => new Date(b.receivedDate || 0) - new Date(a.receivedDate || 0));

  return result;
};

/**
 * Query Challans live for Production Planning "Fetch Items"
 * Returns verified/accepted items matching color / filters where availableQty > 0.
 * Supports flexible multi-format colour codes (e.g. NILTON6, NILTONE6, NIC.1006, 6).
 */
const queryByColour = async ({ targetColour, planningBy = 'COLOUR', customerId, itemId, search, challanNo, forceSync = false }) => {
  // 1. Sync pending Material Receiving entries, Confirmed Orders/Quotations & reconcile reserved quantities (throttled)
  await runAutoSyncsIfNeeded(forceSync);

  const filter = {
    status: { $in: ['ACCEPTED', 'PENDING_VERIFICATION', 'VERIFIED'] },
    isDeleted: false,
    challanNo: { $nin: ['CH-2026-0891', 'CH-2026-0892'] },
  };

  // Direct Challan Number filter takes precedence (supports base challan e.g. SYYU23 matching SYYU23-1, SYYU23-2)
  if (challanNo && challanNo.trim()) {
    const rawNo = challanNo.trim();
    const escaped = rawNo.replace(/[-[\]{}()*+?.,\\^$|#\s]/g, '\\$&');
    filter.challanNo = new RegExp(`^${escaped}(-\\d+)?$`, 'i');
  } else if (planningBy === 'CHALLAN' && search && search.trim()) {
    const raw = search.trim();
    const reg = new RegExp(raw.replace(/[-[\]{}()*+?.,\\^$|#\s]/g, '\\$&'), 'i');
    filter.$or = [
      { challanNo: reg },
      { niltoneChallanNo: reg },
      { quotationNo: reg },
      { customerName: reg },
      { companyName: reg },
    ];
  } else if (targetColour && targetColour.trim()) {
    const raw = targetColour.trim();
    const upper = raw.toUpperCase();
    const nilMatch = upper.match(/^NILTONE?(\d+)$/i);
    const nicMatch = upper.match(/^NIC\.?(\d+)$/i);

    if (nilMatch) {
      const num = parseInt(nilMatch[1], 10);
      const patterns = [`^NILTONE?${num}$`, `^${num}$`];
      const regexes = patterns.map(p => new RegExp(p, 'i'));
      filter.$or = [
        { niltoneColourCode: { $in: regexes } },
        { customerColourCode: new RegExp(`^NILTONE?${num}$`, 'i') },
      ];
    } else if (nicMatch) {
      const num = parseInt(nicMatch[1], 10);
      const patterns = [`^NIC\\.?${num}$`];
      const regexes = patterns.map(p => new RegExp(p, 'i'));
      filter.$or = [
        { customerColourCode: { $in: regexes } },
        { niltoneColourCode: { $in: regexes } },
      ];
    } else {
      const escaped = raw.replace(/[-[\]{}()*+?.,\\^$|#\s]/g, '\\$&');
      filter.$or = [
        { niltoneColourCode: new RegExp(`^${escaped}$`, 'i') },
        { customerColourCode: new RegExp(`^${escaped}$`, 'i') },
      ];
    }
  } else if (search && search.trim()) {
    const raw = search.trim();
    if (planningBy === 'ITEM') {
      filter.item = new RegExp(raw.replace(/[-[\]{}()*+?.,\\^$|#\s]/g, '\\$&'), 'i');
    } else if (planningBy === 'CUSTOMER') {
      const reg = new RegExp(raw.replace(/[-[\]{}()*+?.,\\^$|#\s]/g, '\\$&'), 'i');
      filter.$or = [
        { customerName: reg },
        { companyName: reg },
        { customerCode: reg },
      ];
    } else {
      const reg = new RegExp(raw.replace(/[-[\]{}()*+?.,\\^$|#\s]/g, '\\$&'), 'i');
      filter.$or = [
        { niltoneColourCode: reg },
        { customerColourCode: reg },
        { item: reg },
        { challanNo: reg },
        { quotationNo: reg },
        { customerName: reg },
        { companyName: reg },
      ];
    }
  }

  // If both targetColour and search exist, combine with $and
  if (targetColour && targetColour.trim() && search && search.trim()) {
    const sReg = new RegExp(search.trim().replace(/[-[\]{}()*+?.,\\^$|#\s]/g, '\\$&'), 'i');
    const searchClause = {
      $or: [
        { item: sReg },
        { challanNo: sReg },
        { quotationNo: sReg },
        { customerName: sReg },
        { companyName: sReg },
      ],
    };
    if (filter.$or) {
      filter.$and = [{ $or: filter.$or }, searchClause];
      delete filter.$or;
    }
  }

  if (customerId && mongoose.Types.ObjectId.isValid(customerId)) {
    filter.customer = customerId;
  }

  if (itemId && typeof itemId === 'string') {
    filter.item = new RegExp(itemId.trim(), 'i');
  }

  // Fetch candidate challans
  const challans = await Challan.find(filter)
    .populate('customer', 'customerCode customerName companyName')
    .populate('salesOrder', 'orderNumber quotationNumber deliveryDate expectedDeliveryDate technicalParams qcParams items sizeMM sizeMm priority priorityLevel')
    .populate('materialReceiving', 'expectedDeliveryDate challanDate items sizeMm sizeHeight receivingNo priority')
    .sort({ receivedDate: 1, createdAt: 1 });

  // Live compute availableQty
  const mapped = challans.map((ch) => {
    const accepted = Number(ch.acceptedQty || 0);
    const reserved = Number(ch.reservedQty || 0);
    const availableQty = Math.max(0, accepted - reserved);
    const expDate = ch.expectedCompletionDate || ch.expectedDeliveryDate || ch.materialReceiving?.expectedDeliveryDate || ch.salesOrder?.expectedDeliveryDate || ch.salesOrder?.deliveryDate || null;

    const resolvedMm = ch.sizeMm ?? ch.items?.[0]?.sizeMm ?? ch.materialReceiving?.sizeMm ?? (ch.materialReceiving?.items?.find(it => it.itemName === ch.item || it.item === ch.item)?.sizeMm) ?? ch.salesOrder?.sizeMM ?? (ch.salesOrder?.items?.find(it => it.product === ch.item || it.itemName === ch.item)?.sizeMm) ?? null;
    const resolvedHt = ch.sizeHeight ?? ch.items?.[0]?.sizeHeight ?? ch.materialReceiving?.sizeHeight ?? (ch.materialReceiving?.items?.find(it => it.itemName === ch.item || it.item === ch.item)?.sizeHeight) ?? null;

    // Resolve priority directly from Item in Challan / Material Receiving / Sales Order
    const mrMatchingItem = ch.materialReceiving?.items?.find(it => it.itemName === ch.item || it.item === ch.item);
    const soMatchingItem = ch.salesOrder?.items?.find(it => it.product === ch.item || it.itemName === ch.item);
    const rawPriority = ch.items?.[0]?.priority || mrMatchingItem?.priority || ch.priority || ch.materialReceiving?.priority || soMatchingItem?.priority || ch.salesOrder?.priority || 'NORMAL';
    const normalizedPriority = String(rawPriority).toUpperCase();

    return {
      challanId: ch._id,
      challanNo: ch.challanNo,
      quotationNo: ch.quotationNo || (ch.salesOrder ? ch.salesOrder.quotationNumber : ''),
      salesOrderId: ch.salesOrder ? ch.salesOrder._id : null,
      salesOrderNumber: ch.salesOrder ? ch.salesOrder.orderNumber : '',
      customer: ch.customer,
      customerCode: ch.customerCode || ch.customer?.customerCode || '',
      customerName: (ch.customer && (ch.customer.customerName || ch.customer.companyName)) || ch.customerName || ch.companyName || '',
      companyName: (ch.customer && (ch.customer.companyName || ch.customer.customerName)) || ch.companyName || ch.customerName || '',
      item: ch.item,
      sizeMm: resolvedMm,
      sizeHeight: resolvedHt,
      items: ch.items || [],
      niltoneColourCode: ch.niltoneColourCode,
      customerColourCode: ch.customerColourCode,
      materialCategory: ch.materialCategory,
      pretreatmentReq: ch.materialCategory === 'WITH_PRETREATMENT' || ch.materialCategory === 'ONLY_PRETREATMENT',
      uom: ch.uom || 'PCS',
      priority: normalizedPriority,
      priorityLevel: normalizedPriority,
      technicalParams: ch.technicalParams || ch.salesOrder?.technicalParams || null,
      qcParams: ch.qcParams || ch.salesOrder?.qcParams || null,
      acceptedQty: accepted,
      reservedQty: reserved,
      availableQty,
      receivedDate: ch.receivedDate,
      expectedCompletionDate: expDate,
      expectedDeliveryDate: expDate,
    };
  });

  const availableItems = mapped.filter((item) => item.availableQty > 0);

  // Collect fully-planned items matching this filter
  const fullyPlanned = mapped.filter((item) => item.acceptedQty > 0 && item.availableQty === 0 && item.reservedQty > 0);

  // Link fully planned items with their active plan information
  const fullyPlannedItems = [];
  if (fullyPlanned.length > 0) {
    try {
      const ProductionPlanRow = mongoose.models.ProductionPlanRow || require('../../models/production/ProductionPlanRow');
      const fChallanIds = fullyPlanned.map(f => f.challanId);
      const rows = await ProductionPlanRow.find({
        challanId: { $in: fChallanIds },
        isDeleted: false,
        approvalStatus: { $ne: 'REJECTED' },
      }).populate('plan', 'targetColour planDate remarks status');

      const rowMap = {};
      rows.forEach(r => {
        rowMap[String(r.challanId)] = r;
      });

      fullyPlanned.forEach(f => {
        const matchedRow = rowMap[String(f.challanId)];
        fullyPlannedItems.push({
          ...f,
          planId: matchedRow?.plan?._id || matchedRow?.plan,
          planDate: matchedRow?.plan?.planDate,
          targetColour: matchedRow?.plan?.targetColour,
          rowApprovalStatus: matchedRow?.approvalStatus,
        });
      });
    } catch (e) {
      console.warn('Error populating fullyPlanned items:', e.message);
    }
  }

  // Also query distinct available colours across ALL active challans in warehouse
  let availableColours = [];
  let allColours = [];
  try {
    const allActiveChallans = await Challan.find({ isDeleted: false, status: { $in: ['ACCEPTED', 'VERIFIED'] } })
      .select('niltoneColourCode customerColourCode acceptedQty reservedQty item');

    const colourMap = {};
    allActiveChallans.forEach(ch => {
      const avail = Math.max(0, Number(ch.acceptedQty || 0) - Number(ch.reservedQty || 0));
      const code = (ch.niltoneColourCode || ch.customerColourCode || 'DEFAULT').trim();
      if (!colourMap[code]) {
        colourMap[code] = { colourCode: code, availableQty: 0, totalAcceptedQty: 0, itemCount: 0, availableItemCount: 0 };
      }
      colourMap[code].totalAcceptedQty += Number(ch.acceptedQty || 0);
      colourMap[code].availableQty += avail;
      colourMap[code].itemCount += 1;
      if (avail > 0) {
        colourMap[code].availableItemCount += 1;
      }
    });

    allColours = Object.values(colourMap);
    availableColours = allColours.filter(c => c.availableQty > 0);
  } catch (e) {
    console.warn('Error computing availableColours:', e.message);
  }

  // Check unverified Material Receiving entries matching query
  const pendingVerificationItems = [];
  try {
    const MaterialReceiving = mongoose.models.MaterialReceiving || require('../../models/operations/MaterialReceiving');
    const unverifiedMRs = await MaterialReceiving.find({
      isDeleted: false,
      status: { $in: ['DRAFT', 'PENDING_VERIFICATION'] },
    }).select('receivingNo challanNo status items customerName companyName');

    unverifiedMRs.forEach(mr => {
      (mr.items || []).forEach(it => {
        pendingVerificationItems.push({
          receivingNo: mr.receivingNo,
          challanNo: mr.challanNo,
          status: mr.status,
          customerName: mr.customerName || mr.companyName || '',
          itemName: it.itemName,
          niltoneColourCode: it.niltoneColourCode,
          customerColourCode: it.customerColourCode,
          challanQty: it.challanQty,
        });
      });
    });
  } catch (e) {
    console.warn('Error fetching unverified MRs:', e.message);
  }

  // Attach metadata arrays to returned array
  availableItems.availableColours = availableColours;
  availableItems.allColours = allColours;
  availableItems.fullyPlannedItems = fullyPlannedItems;
  availableItems.pendingVerificationItems = pendingVerificationItems;

  return availableItems;
};

/**
 * Atomic reservation via conditional update (Section 8, Step 3):
 * Condition: { $expr: { $lte: [{ $add: ['$reservedQty', plannedQty] }, '$acceptedQty'] } }
 * Returns updated Challan if reservation succeeded, or null if insufficient capacity.
 */
const reserveQty = async (challanId, plannedQty) => {
  if (!plannedQty || plannedQty <= 0) return null;

  const updatedChallan = await Challan.findOneAndUpdate(
    {
      _id: challanId,
      status: { $in: ['ACCEPTED', 'VERIFIED', 'PENDING_VERIFICATION'] },
      isDeleted: false,
      $expr: {
        $lte: [{ $add: ['$reservedQty', Number(plannedQty)] }, '$acceptedQty'],
      },
    },
    { $inc: { reservedQty: Number(plannedQty) } },
    { new: true }
  );

  return updatedChallan;
};

/**
 * Atomic release of reserved quantity (Section 8, Step 4):
 * Called on plan row rejection, cancellation, or downward quantity adjustment.
 */
const releaseQty = async (challanId, releasedQty) => {
  const qty = Number(releasedQty);
  if (!qty || qty <= 0) return null;

  return Challan.findOneAndUpdate(
    { _id: challanId },
    { $inc: { reservedQty: -qty } },
    { new: true }
  );
};

/**
 * Atomic adjustment when row plannedQty changes:
 * delta = newQty - oldQty
 */
const adjustQty = async (challanId, oldQty, newQty) => {
  const delta = Number(newQty) - Number(oldQty);
  if (delta === 0) return true;

  if (delta < 0) {
    // Releasing excess reservation
    await releaseQty(challanId, Math.abs(delta));
    return true;
  }

  // Reserving additional quantity atomically
  const reserved = await reserveQty(challanId, delta);
  return !!reserved;
};

module.exports = {
  getById,
  queryByColour,
  getAvailableColours,
  getChallansForPlanning,
  reserveQty,
  releaseQty,
  adjustQty,
  syncMaterialReceivingToChallan,
  syncOrdersAndQuotationsToChallan,
  reconcileReservedQty,
};
