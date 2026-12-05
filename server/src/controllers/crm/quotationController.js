const mongoose = require('mongoose');
const { Quotation, QUOTATION_STATUSES } = require('../../models/crm/Quotation');
const Customer = require('../../models/Customer');
const { LeadCustomer } = require('../../models/crm/LeadCustomer');
const { logCustomerHistory } = require('../../services/crm/customerHistoryService');
const MaterialReceiving = require('../../models/operations/MaterialReceiving');
const { generateQuotationPdfBuffer } = require('../../services/crm/quotationPdfService');
const { resolveColourCodes } = require('../../utils/colourCodeHelper');
const { processItemUnitAndDimensions } = require('../../utils/unitConversionHelper');

/**
 * Safely rounds a number to 2 decimal places
 */
const round2 = (val) => {
  if (val === undefined || val === null || isNaN(val)) return 0;
  return Number(Math.round(Number(val) + 'e2') + 'e-2');
};

/**
 * Server-side calculation engine for quotation items and totals
 * Validates against negative rates, negative quantities, NaN, and caps/validates discounts
 */
const calculateQuotationTotals = (rawItems, customer = null) => {
  if (!Array.isArray(rawItems) || rawItems.length === 0) {
    throw new Error('At least one quotation item is required');
  }

  let subtotal = 0;
  let discountTotal = 0;
  let taxableAmount = 0;
  let taxTotal = 0;
  let grandTotal = 0;

  const formattedItems = rawItems.map((item, idx) => {
    const itemIndex = idx + 1;
    const quantity = Number(item.quantity);
    const rate = Number(item.rate !== undefined ? item.rate : item.unit_price);
    const discount = Number(item.discount || 0);
    const taxPercent = Number(
      item.taxPercent !== undefined
        ? item.taxPercent
        : item.tax_percentage !== undefined
          ? item.tax_percentage
          : item.gst_rate !== undefined
            ? item.gst_rate
            : 18
    );

    if (isNaN(quantity) || quantity <= 0) {
      throw new Error(`Item #${itemIndex}: Quantity must be a valid positive number greater than 0`);
    }

    if (isNaN(rate) || rate < 0) {
      throw new Error(`Item #${itemIndex}: Rate / unit price cannot be negative or invalid`);
    }

    if (isNaN(discount) || discount < 0 || discount > 100) {
      throw new Error(`Item #${itemIndex}: Discount percentage must be between 0 and 100`);
    }

    if (isNaN(taxPercent) || taxPercent < 0) {
      throw new Error(`Item #${itemIndex}: Tax percentage cannot be negative`);
    }

    const itemBaseAmount = round2(quantity * rate);
    const itemDiscountAmount = round2(itemBaseAmount * (discount / 100));
    const itemTaxableAmount = round2(itemBaseAmount - itemDiscountAmount);
    const itemTaxAmount = round2(itemTaxableAmount * (taxPercent / 100));
    const itemFinalAmount = round2(itemTaxableAmount + itemTaxAmount);

    subtotal = round2(subtotal + itemBaseAmount);
    discountTotal = round2(discountTotal + itemDiscountAmount);
    taxableAmount = round2(taxableAmount + itemTaxableAmount);
    taxTotal = round2(taxTotal + itemTaxAmount);
    grandTotal = round2(grandTotal + itemFinalAmount);

    const resolvedCodes = resolveColourCodes(customer, item, idx);
    const unitAndDims = processItemUnitAndDimensions(item);

    const productName = (
      item.productOrService ||
      item.productName ||
      item.product_name ||
      item.name ||
      item.product ||
      item.item ||
      item.description ||
      'Powder Coating Service'
    ).toString().trim();

    const itemDescription = (item.description || item.desc || item.details || '').toString().trim();

    return {
      productOrService: productName,
      name: productName,
      productName: productName,
      product_name: productName,
      product: productName,
      item: productName,
      productCode: item.productCode || '',
      customerColourCode: resolvedCodes.customerColourCode,
      niltoneColourCode: resolvedCodes.niltoneColourCode || resolvedCodes.colourCode,
      colourCode: resolvedCodes.colourCode,
      description: itemDescription,
      quantity,
      uom: unitAndDims.uom,
      unit: unitAndDims.unit,
      rate,
      discount,
      taxPercent,
      amount: itemFinalAmount,
      lengthFt: unitAndDims.lengthFt,
      lengthIn: unitAndDims.lengthIn,
      widthFt: unitAndDims.widthFt,
      widthIn: unitAndDims.widthIn,
      heightFt: unitAndDims.heightFt,
      heightIn: unitAndDims.heightIn,
      lengthMm: unitAndDims.lengthMm,
      widthMm: unitAndDims.widthMm,
      heightMm: unitAndDims.heightMm,
      sizeMm: unitAndDims.sizeMm,
    };
  });

  return {
    items: formattedItems,
    subtotal,
    discountTotal,
    taxableAmount,
    taxTotal,
    grandTotal,
  };
};

/**
 * Resolves customer record from Customer model or fallback LeadCustomer
 */
const resolveCustomerRecord = async (customerIdOrCode) => {
  if (!customerIdOrCode) return null;

  const rawStr = String(customerIdOrCode).trim();
  if (!rawStr) return null;

  // 1. Direct MongoDB ID lookup in Customer master
  if (mongoose.Types.ObjectId.isValid(rawStr)) {
    const customer = await Customer.findById(rawStr);
    if (customer && !customer.isDeleted) return customer;
  }

  // 2. Lookup by customerCode (e.g. C-001) or niltoneCode (e.g. NILTON1)
  const cleanUpper = rawStr.toUpperCase();
  let customer = await Customer.findOne({
    $or: [{ customerCode: cleanUpper }, { niltoneCode: cleanUpper }],
    isDeleted: false,
  });
  if (customer) return customer;

  // 3. Lookup by customerName or companyName (exact or case-insensitive regex)
  const escaped = rawStr.replace(/[-[\]{}()*+?.,\\^$|#\s]/g, '\\$&');
  customer = await Customer.findOne({
    $or: [
      { customerName: new RegExp(`^${escaped}$`, 'i') },
      { companyName: new RegExp(`^${escaped}$`, 'i') }
    ],
    isDeleted: false,
  });
  if (customer) return customer;

  // 4. Partial/contains match on companyName / customerName
  customer = await Customer.findOne({
    $or: [
      { customerName: new RegExp(escaped, 'i') },
      { companyName: new RegExp(escaped, 'i') }
    ],
    isDeleted: false,
  });
  if (customer) return customer;

  // 5. Fallback check for CRM LeadCustomer (for backward compatibility)
  if (mongoose.Types.ObjectId.isValid(rawStr)) {
    const lead = await LeadCustomer.findById(rawStr);
    if (lead) {
      // Find or create associated Customer master
      let customer = await Customer.findOne({ leadId: lead._id, isDeleted: false });
      if (!customer) {
        const customerCode = await Customer.generateNextCustomerCode();
        customer = await Customer.create({
          customerCode,
          customerName: lead.companyName || lead.contactPerson || 'Lead Customer',
          companyName: lead.companyName || lead.contactPerson || 'Lead Customer',
          billingAddress: { city: lead.city || 'Unknown' },
          leadId: lead._id,
        });
      }
      return customer;
    }
  }

  return null;
};

/**
 * @desc    Create a new Quotation
 * @route   POST /api/quotations or POST /api/crm/quotations
 * @access  Private
 */
const createQuotation = async (req, res, next) => {
  try {
    const {
      customerId,
      customer_id,
      lead_id,
      quotationDate,
      validUntil,
      items,
      paymentTerms,
      deliveryTerms,
      termsAndConditions,
      notes,
    } = req.body;

    const targetCustomerKey = customerId || customer_id || lead_id || req.body.customerName || req.body.companyName;
    if (!targetCustomerKey) {
      return res.status(400).json({
        success: false,
        message: 'Customer name or ID is required. Please select an existing customer or enter a customer name',
      });
    }

    let customer = await resolveCustomerRecord(targetCustomerKey);
    if (!customer) {
      const custName = req.body.customerName || req.body.companyName || (typeof targetCustomerKey === 'string' ? targetCustomerKey : 'New Customer');
      const customerCode = await Customer.generateNextCustomerCode();
      customer = await Customer.create({
        customerCode,
        customerName: custName,
        companyName: custName,
        billingAddress: { city: 'Surat' },
      });
    }

    if (customer.status === 'Inactive') {
      return res.status(400).json({
        success: false,
        message: `Customer '${customer.customerName}' (${customer.customerCode}) is Inactive. Quotation cannot be created for inactive customers`,
      });
    }

    // Validate dates
    const qDate = quotationDate ? new Date(quotationDate) : new Date();
    if (isNaN(qDate.getTime())) {
      return res.status(400).json({
        success: false,
        message: 'Invalid quotationDate format',
      });
    }

    // Default validUntil to 30 days if not provided
    const vDate = validUntil
      ? new Date(validUntil)
      : new Date(qDate.getTime() + 30 * 24 * 60 * 60 * 1000);

    if (isNaN(vDate.getTime())) {
      return res.status(400).json({
        success: false,
        message: 'Invalid validUntil date format',
      });
    }

    if (vDate < qDate) {
      return res.status(400).json({
        success: false,
        message: 'validUntil date cannot be before quotationDate',
      });
    }

    // Calculate totals safely
    const incomingItems = items || req.body.lineItems || req.body.products || [];
    let calculations;
    try {
      calculations = calculateQuotationTotals(incomingItems, customer);
    } catch (calcError) {
      return res.status(400).json({
        success: false,
        message: calcError.message,
      });
    }

    // Auto-generate unique sequential quotation number (QT-00001)
    const quotationNo = await Quotation.generateNextQuotationNo();

    // Prepare primary contact person snapshot
    const primaryContact =
      Array.isArray(customer.contactPersons) && customer.contactPersons.length > 0
        ? customer.contactPersons.find((c) => c.isPrimary) || customer.contactPersons[0]
        : {};

    const targetLeadId =
      req.body.leadId ||
      req.body.lead_id ||
      customer.originatingLeadId ||
      customer.leadId ||
      null;

    const quotation = new Quotation({
      quotationNo,
      quotationDate: qDate,
      validUntil: vDate,
      customerId: customer._id,
      leadId: targetLeadId,
      customerCode: customer.customerCode || '',
      customerName: customer.customerName || customer.companyName,
      companyName: customer.companyName,
      contactPerson: {
        name: primaryContact.name || '',
        mobile: primaryContact.mobile || '',
        email: primaryContact.email || '',
        designation: primaryContact.designation || '',
      },
      items: calculations.items,
      subtotal: calculations.subtotal,
      discountTotal: calculations.discountTotal,
      taxableAmount: calculations.taxableAmount,
      taxTotal: calculations.taxTotal,
      grandTotal: calculations.grandTotal,
      paymentTerms: paymentTerms || customer.paymentTerms || '50% advance',
      deliveryTerms: deliveryTerms || 'As discussed',
      termsAndConditions: termsAndConditions || undefined,
      notes: notes || '',
      status: 'DRAFT',
      createdBy: req.user._id,
      updatedBy: req.user._id,
    });

    await quotation.save();

    await quotation.populate([
      { path: 'customerId', select: 'customerCode customerName companyName billingAddress deliveryAddress gstDetails niltoneCode' },
      { path: 'createdBy', select: 'name email role' },
    ]);

    // Notify CRM Lead Service and sync convertedQuotationIds & stage
    if (targetLeadId) {
      try {
        const { notifyQuotationCreated } = require('../../services/crm/leadService');
        await notifyQuotationCreated(targetLeadId, quotation, req.user);
      } catch (leadErr) {
        console.warn('[Quotation] Lead notification warning:', leadErr.message);
      }
    }

    return res.status(201).json({
      success: true,
      message: `Quotation '${quotation.quotationNo}' created successfully in DRAFT status`,
      data: formatQuotationResponse(quotation),
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Formats and enriches a quotation document or object with complete item details and aliases
 */
const formatQuotationResponse = (quote) => {
  if (!quote) return null;
  const q = typeof quote.toObject === 'function' ? quote.toObject({ virtuals: true }) : { ...quote };

  const rawItems = Array.isArray(q.items) && q.items.length > 0 ? q.items : Array.isArray(q.products) ? q.products : [];

  const formattedItems = rawItems.map((item) => {
    const pName = (
      item.productOrService ||
      item.product ||
      item.product_name ||
      item.productName ||
      item.name ||
      item.item ||
      item.item_name ||
      item.description ||
      'Powder Coating Service'
    ).toString().trim();

    const uomVal = (item.uom || item.unit || 'PCS').toString().toUpperCase().trim();
    const unitVal = (item.unit || item.uom || 'PCS').toString().toUpperCase().trim();
    const qtyVal = Number(item.quantity !== undefined ? item.quantity : item.qty !== undefined ? item.qty : 1) || 1;
    const rateVal = Number(item.rate !== undefined ? item.rate : item.unit_price !== undefined ? item.unit_price : item.price !== undefined ? item.price : 0) || 0;
    const discountVal = Number(item.discount || 0);
    const taxVal = Number(
      item.taxPercent !== undefined
        ? item.taxPercent
        : item.tax !== undefined
          ? item.tax
          : item.tax_percentage !== undefined
            ? item.tax_percentage
            : item.gst_rate !== undefined
              ? item.gst_rate
              : 18
    );

    const amtVal = item.amount !== undefined && item.amount !== null && !isNaN(item.amount)
      ? Number(item.amount)
      : round2(qtyVal * rateVal * (1 - discountVal / 100) * (1 + taxVal / 100));

    return {
      _id: item._id,
      name: pName,
      productOrService: pName,
      product: pName,
      product_name: pName,
      productName: pName,
      item: pName,
      productCode: item.productCode || '',
      customerColourCode: item.customerColourCode || '',
      colourCode: item.colourCode || '',
      description: item.description || '',
      quantity: qtyVal,
      qty: qtyVal,
      uom: uomVal,
      unit: unitVal,
      rate: rateVal,
      unit_price: rateVal,
      price: rateVal,
      discount: discountVal,
      taxPercent: taxVal,
      tax: taxVal,
      tax_percentage: taxVal,
      gst_rate: taxVal,
      amount: amtVal,
      lengthFt: Number(item.lengthFt) || 0,
      lengthIn: Number(item.lengthIn) || 0,
      widthFt: Number(item.widthFt) || 0,
      widthIn: Number(item.widthIn) || 0,
      heightFt: Number(item.heightFt) || 0,
      heightIn: Number(item.heightIn) || 0,
      lengthMm: Number(item.lengthMm) || 0,
      widthMm: Number(item.widthMm) || 0,
      heightMm: Number(item.heightMm) || 0,
      sizeMm: item.sizeMm || '',
    };
  });

  q.items = formattedItems;
  q.products = formattedItems;
  q.lineItems = formattedItems;
  q.quoteNumber = q.quotationNo || q.quoteNumber;
  q.total_amount = q.grandTotal !== undefined ? q.grandTotal : q.total_amount;
  q.customer_id = q.customerId ? (q.customerId._id || q.customerId) : q.customer_id;

  return q;
};

/**
 * @desc    Get all quotations with search, filters and pagination
 * @route   GET /api/quotations or GET /api/crm/quotations
 * @access  Private
 */
const getQuotations = async (req, res, next) => {
  try {
    const {
      customerId,
      customer_id,
      leadId,
      lead_id,
      status,
      search,
      startDate,
      endDate,
      page = 1,
      limit = 10,
      sortBy = 'createdAt',
      sortOrder = 'desc',
    } = req.query;

    const filter = { isDeleted: false };

    const effectiveLeadId = leadId || (lead_id && !customerId && !customer_id ? lead_id : null);
    if (effectiveLeadId) {
      filter.leadId = effectiveLeadId;
    }

    const targetCustomerKey = customerId || customer_id;
    if (targetCustomerKey) {
      if (mongoose.Types.ObjectId.isValid(targetCustomerKey)) {
        filter.$or = [{ customerId: targetCustomerKey }, { 'customerId._id': targetCustomerKey }];
      } else {
        filter.customerCode = targetCustomerKey.trim().toUpperCase();
      }
    }

    if (status) {
      filter.status = status.trim().toUpperCase();
    }

    if (startDate || endDate) {
      filter.quotationDate = {};
      if (startDate) filter.quotationDate.$gte = new Date(startDate);
      if (endDate) {
        const eDate = new Date(endDate);
        eDate.setHours(23, 59, 59, 999);
        filter.quotationDate.$lte = eDate;
      }
    }

    if (search) {
      const cleanSearch = search.trim();
      filter.$or = [
        { quotationNo: { $regex: cleanSearch, $options: 'i' } },
        { customerName: { $regex: cleanSearch, $options: 'i' } },
        { companyName: { $regex: cleanSearch, $options: 'i' } },
        { customerCode: { $regex: cleanSearch, $options: 'i' } },
      ];
    }

    const pageNum = Math.max(1, parseInt(page, 10) || 1);
    const limitNum = Math.min(100, Math.max(1, parseInt(limit, 10) || 10));
    const skip = (pageNum - 1) * limitNum;

    const sortOption = {};
    sortOption[sortBy] = sortOrder === 'asc' ? 1 : -1;

    const [rawQuotations, totalCount] = await Promise.all([
      Quotation.find(filter)
        .populate('customerId', 'customerCode customerName companyName niltoneCode contactPersons billingAddress deliveryAddress')
        .populate('createdBy', 'name email role')
        .populate('approvedBy', 'name email role')
        .populate('submittedBy', 'name email role')
        .populate('parentQuotationId', 'quotationNo grandTotal status version revisionNumber')
        .populate('linked_sample_id', 'sample_no status items feedback requested_on')
        .sort(sortOption)
        .skip(skip)
        .limit(limitNum)
        .lean({ virtuals: true }),
      Quotation.countDocuments(filter),
    ]);

    const quotations = rawQuotations.map((q) => formatQuotationResponse(q));

    return res.status(200).json({
      success: true,
      totalCount,
      totalPages: Math.ceil(totalCount / limitNum),
      currentPage: pageNum,
      limit: limitNum,
      count: quotations.length,
      data: quotations,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Get single quotation by ID or quotationNo
 * @route   GET /api/quotations/:id
 * @access  Private
 */
const getQuotationById = async (req, res, next) => {
  try {
    const { id } = req.params;
    let query;

    if (mongoose.Types.ObjectId.isValid(id)) {
      query = { _id: id, isDeleted: false };
    } else {
      query = { quotationNo: id.trim().toUpperCase(), isDeleted: false };
    }

    const quotation = await Quotation.findOne(query)
      .populate('customerId', 'customerCode customerName companyName billingAddress deliveryAddress gstDetails niltoneCode contactPersons')
      .populate('createdBy', 'name email role')
      .populate('updatedBy', 'name email role')
      .populate('submittedBy', 'name email role')
      .populate('approvedBy', 'name email role')
      .populate('rejectedBy', 'name email role')
      .populate('sentBy', 'name email role')
      .populate('acceptedBy', 'name email role')
      .populate('parentQuotationId', 'quotationNo grandTotal status version revisionNumber')
      .populate('linked_sample_id', 'sample_no status items feedback requested_on')
      .lean({ virtuals: true });

    if (!quotation) {
      return res.status(404).json({
        success: false,
        message: 'Quotation not found',
      });
    }

    const formatted = formatQuotationResponse(quotation);

    return res.status(200).json({
      success: true,
      data: formatted,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Update quotation (editable only when in DRAFT status)
 * @route   PUT /api/quotations/:id
 * @access  Private
 */
const updateQuotation = async (req, res, next) => {
  try {
    const { id } = req.params;
    let query;

    if (mongoose.Types.ObjectId.isValid(id)) {
      query = { _id: id, isDeleted: false };
    } else {
      query = { quotationNo: id.trim().toUpperCase(), isDeleted: false };
    }

    const quotation = await Quotation.findOne(query);
    if (!quotation) {
      return res.status(404).json({
        success: false,
        message: 'Quotation not found',
      });
    }

    // Allow quotations in any status to be edited directly per requirement
    if (req.body.status && typeof req.body.status === 'string') {
      quotation.status = req.body.status.trim().toUpperCase();
    }

    const {
      customerId,
      validUntil,
      quotationDate,
      items,
      paymentTerms,
      deliveryTerms,
      termsAndConditions,
      notes,
    } = req.body;

    const targetCustomerKey = customerId || req.body.customer_id || req.body.customerName || req.body.companyName;

    if (targetCustomerKey) {
      const customer = await resolveCustomerRecord(targetCustomerKey);
      if (customer) {
        quotation.customerId = customer._id;
        quotation.customerCode = customer.customerCode || quotation.customerCode || '';
        quotation.customerName = customer.customerName || customer.companyName || quotation.customerName;
        quotation.companyName = customer.companyName || customer.customerName || quotation.companyName;
      } else {
        // Fallback: If editing quotation with a custom name or unchanged customer name string, update name fields directly
        const nameVal = req.body.customerName || req.body.companyName || (typeof targetCustomerKey === 'string' ? targetCustomerKey : null);
        if (nameVal) {
          quotation.customerName = nameVal;
          quotation.companyName = nameVal;
        }
      }
    }

    if (quotationDate) {
      const qDate = new Date(quotationDate);
      if (isNaN(qDate.getTime())) {
        return res.status(400).json({ success: false, message: 'Invalid quotationDate' });
      }
      quotation.quotationDate = qDate;
    }

    if (validUntil) {
      const vDate = new Date(validUntil);
      if (isNaN(vDate.getTime())) {
        return res.status(400).json({ success: false, message: 'Invalid validUntil date' });
      }
      if (vDate < quotation.quotationDate) {
        return res.status(400).json({
          success: false,
          message: 'validUntil date cannot be before quotationDate',
        });
      }
      quotation.validUntil = vDate;
    }

    const rawItems = items !== undefined ? items : (req.body.lineItems !== undefined ? req.body.lineItems : req.body.products);
    if (rawItems !== undefined) {
      try {
        const customerDoc = await Customer.findById(quotation.customerId);
        const calculations = calculateQuotationTotals(rawItems, customerDoc);
        quotation.items = calculations.items;
        quotation.subtotal = calculations.subtotal;
        quotation.discountTotal = calculations.discountTotal;
        quotation.taxableAmount = calculations.taxableAmount;
        quotation.taxTotal = calculations.taxTotal;
        quotation.grandTotal = calculations.grandTotal;
      } catch (calcError) {
        return res.status(400).json({ success: false, message: calcError.message });
      }
    }

    if (paymentTerms !== undefined) quotation.paymentTerms = paymentTerms.trim();
    if (deliveryTerms !== undefined) quotation.deliveryTerms = deliveryTerms.trim();
    if (termsAndConditions !== undefined) quotation.termsAndConditions = termsAndConditions.trim();
    if (notes !== undefined) quotation.notes = notes.trim();

    quotation.updatedBy = req.user._id;
    await quotation.save();

    // Auto-sync MaterialReceiving entries for this customer with updated quotation items
    try {
      let customerDoc = null;
      if (quotation.customerId) {
        customerDoc = await Customer.findById(quotation.customerId);
      }

      const orQuery = [];
      if (quotation.customerId) orQuery.push({ customer: quotation.customerId });
      if (customerDoc && customerDoc._id) orQuery.push({ customer: customerDoc._id });
      if (quotation.customerCode && quotation.customerCode.trim()) {
        orQuery.push({ customerCode: new RegExp(`^${quotation.customerCode.trim()}$`, 'i') });
      }
      if (customerDoc && customerDoc.customerCode && customerDoc.customerCode.trim()) {
        orQuery.push({ customerCode: new RegExp(`^${customerDoc.customerCode.trim()}$`, 'i') });
      }
      if (quotation.companyName && quotation.companyName.trim()) {
        orQuery.push({ companyName: new RegExp(`^${quotation.companyName.trim()}$`, 'i') });
        orQuery.push({ customerName: new RegExp(`^${quotation.companyName.trim()}$`, 'i') });
      }
      if (quotation.customerName && quotation.customerName.trim()) {
        orQuery.push({ companyName: new RegExp(`^${quotation.customerName.trim()}$`, 'i') });
        orQuery.push({ customerName: new RegExp(`^${quotation.customerName.trim()}$`, 'i') });
      }

      if (orQuery.length > 0 && Array.isArray(quotation.items) && quotation.items.length > 0) {
        const matchingReceivings = await MaterialReceiving.find({
          $or: orQuery,
          status: { $ne: 'CANCELLED' },
        });

        if (matchingReceivings && matchingReceivings.length > 0) {
          const syncedItems = quotation.items.map((qIt, idx) => {
            const name = (
              qIt.productOrService ||
              qIt.productName ||
              qIt.product_name ||
              qIt.name ||
              qIt.product ||
              qIt.item ||
              qIt.description ||
              'Powder Coating Service'
            ).toString().trim();

            const resolvedCodes = resolveColourCodes(customerDoc, qIt, idx);

            const custCode = (
              qIt.customerColourCode ||
              resolvedCodes.customerColourCode ||
              (String(qIt.colourCode || '').startsWith('NIC.') ? qIt.colourCode : '') ||
              `NIC.${1001 + idx}`
            ).toString().trim();

            const nilCode = (
              qIt.niltoneColourCode ||
              resolvedCodes.niltoneColourCode ||
              resolvedCodes.colourCode ||
              `NILTONE${idx + 1}`
            ).toString().trim().toUpperCase();

            let hVal = null;
            if (qIt.sizeHeight !== undefined && qIt.sizeHeight !== null && qIt.sizeHeight !== '' && !isNaN(Number(qIt.sizeHeight))) {
              hVal = Number(qIt.sizeHeight);
            } else if (qIt.heightMm !== undefined && qIt.heightMm !== null && !isNaN(Number(qIt.heightMm))) {
              hVal = Number(qIt.heightMm);
            }

            let mmVal = null;
            if (qIt.lengthMm !== undefined && qIt.lengthMm !== null && !isNaN(Number(qIt.lengthMm))) {
              mmVal = Number(qIt.lengthMm);
            } else if (qIt.sizeMm !== undefined && qIt.sizeMm !== null && !isNaN(Number(qIt.sizeMm))) {
              mmVal = Number(qIt.sizeMm);
            } else if (typeof qIt.sizeMm === 'string') {
              const match = qIt.sizeMm.match(/^([\d.]+)/);
              if (match) mmVal = Number(match[1]);
            }

            const uomVal = (qIt.uom || qIt.unit || 'PCS').toString().trim().toUpperCase();
            const qtyVal = Number(qIt.quantity || qIt.qty || 1);

            return {
              itemName: name,
              customerColourCode: custCode,
              niltoneColourCode: nilCode,
              sizeHeight: hVal,
              uom: uomVal,
              sizeMm: mmVal,
              challanQty: qtyVal,
              receivedQty: qtyVal,
              acceptedQty: qtyVal,
              rejectedQty: 0,
              colourRequirement: nilCode,
              specialInstructions: (qIt.description || '').toString().trim(),
              priority: 'NORMAL',
              itemStatus: 'ACCEPTED',
            };
          });

          await MaterialReceiving.updateMany(
            { $or: orQuery, status: { $ne: 'CANCELLED' } },
            { $set: { items: syncedItems } }
          );

          try {
            const challanService = require('../../services/operations/challanService');
            await challanService.syncMaterialReceivingToChallan();
          } catch (chErr) {
            console.warn('Challan sync on quotation update notice:', chErr.message);
          }
        }
      }
    } catch (syncErr) {
      console.warn('Auto-sync of MaterialReceiving on quotation update warning:', syncErr.message);
    }

    await quotation.populate([
      { path: 'customerId', select: 'customerCode customerName companyName billingAddress deliveryAddress gstDetails niltoneCode' },
      { path: 'updatedBy', select: 'name email role' },
    ]);

    return res.status(200).json({
      success: true,
      message: `Quotation '${quotation.quotationNo}' updated successfully`,
      data: formatQuotationResponse(quotation),
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Delete or Cancel quotation
 * @route   DELETE /api/quotations/:id
 * @access  Private
 */
const deleteQuotation = async (req, res, next) => {
  try {
    const { id } = req.params;
    let query;

    if (mongoose.Types.ObjectId.isValid(id)) {
      query = { _id: id };
    } else {
      query = { quotationNo: id.trim().toUpperCase() };
    }

    const quotation = await Quotation.findOne(query);
    if (!quotation) {
      return res.status(404).json({ success: false, message: 'Quotation not found' });
    }

    if (quotation.status === 'ACCEPTED') {
      return res.status(400).json({
        success: false,
        message: 'ACCEPTED quotations cannot be deleted or cancelled as they form binding business agreements',
      });
    }

    const userId = req.user ? req.user._id : quotation.updatedBy;

    // If DRAFT and never entered workflow, allow soft deletion or physical cleanup
    if (['DRAFT', 'Draft'].includes(quotation.status)) {
      await Quotation.updateOne(
        { _id: quotation._id },
        { $set: { isDeleted: true, status: 'CANCELLED', updatedBy: userId } }
      );

      return res.status(200).json({
        success: true,
        message: `Draft quotation '${quotation.quotationNo}' deleted successfully`,
      });
    }

    // For quotations that entered workflow, cancel safely without destroying audit trail
    await Quotation.updateOne(
      { _id: quotation._id },
      { $set: { status: 'CANCELLED', isDeleted: true, updatedBy: userId } }
    );

    return res.status(200).json({
      success: true,
      message: `Quotation '${quotation.quotationNo}' has been cancelled`,
      data: { quotationNo: quotation.quotationNo, status: 'CANCELLED' },
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Submit DRAFT quotation for approval
 * @route   POST /api/quotations/:id/submit-approval
 * @access  Private
 */
const submitQuotationForApproval = async (req, res, next) => {
  try {
    const { id } = req.params;
    const quotation = await Quotation.findOne({
      $or: [{ _id: mongoose.Types.ObjectId.isValid(id) ? id : null }, { quotationNo: id.trim().toUpperCase() }],
      isDeleted: false,
    });

    if (!quotation) {
      return res.status(404).json({ success: false, message: 'Quotation not found' });
    }

    if (quotation.status !== 'DRAFT') {
      return res.status(400).json({
        success: false,
        message: `Only DRAFT quotations can be submitted for approval. Current status is '${quotation.status}'`,
      });
    }

    if (!quotation.items || quotation.items.length === 0) {
      return res.status(400).json({
        success: false,
        message: 'Cannot submit an empty quotation. At least one item is required',
      });
    }

    quotation.status = 'PENDING_APPROVAL';
    quotation.submittedBy = req.user._id;
    quotation.submittedAt = new Date();
    quotation.updatedBy = req.user._id;

    await quotation.save();
    await quotation.populate('submittedBy', 'name email role');

    return res.status(200).json({
      success: true,
      message: `Quotation '${quotation.quotationNo}' submitted for approval successfully`,
      data: quotation,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Approve a pending quotation
 * @route   POST /api/quotations/:id/approve or PATCH /api/quotations/:id/approve
 * @access  Private (Manager / Admin)
 */
const approveQuotation = async (req, res, next) => {
  try {
    const { id } = req.params;
    const quotation = await Quotation.findOne({
      $or: [{ _id: mongoose.Types.ObjectId.isValid(id) ? id : null }, { quotationNo: id.trim().toUpperCase() }],
      isDeleted: false,
    });

    if (!quotation) {
      return res.status(404).json({ success: false, message: 'Quotation not found' });
    }

    if (!['PENDING_APPROVAL', 'DRAFT', 'Pending Approval', 'Draft', 'Pending'].includes(quotation.status)) {
      return res.status(400).json({
        success: false,
        message: `Only quotations with PENDING_APPROVAL status can be approved. Current status is '${quotation.status}'`,
      });
    }

    quotation.status = req.method === 'PATCH' ? 'Approved' : 'APPROVED';
    quotation.approvedBy = req.user._id;
    quotation.approvedAt = new Date();
    quotation.updatedBy = req.user._id;

    await quotation.save();
    await quotation.populate('approvedBy', 'name email role');

    return res.status(200).json({
      success: true,
      message: `Quotation '${quotation.quotationNo}' has been approved successfully`,
      data: quotation,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Reject quotation with required reason
 * @route   POST /api/quotations/:id/reject or PATCH /api/quotations/:id/reject
 * @access  Private
 */
const rejectQuotation = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { reason, rejected_reason } = req.body;
    const finalReason = reason || rejected_reason;

    if (!finalReason || !finalReason.trim()) {
      return res.status(400).json({
        success: false,
        message: 'Rejection reason is required',
      });
    }

    const quotation = await Quotation.findOne({
      $or: [{ _id: mongoose.Types.ObjectId.isValid(id) ? id : null }, { quotationNo: id.trim().toUpperCase() }],
      isDeleted: false,
    });

    if (!quotation) {
      return res.status(404).json({ success: false, message: 'Quotation not found' });
    }

    // Rejection is allowed from PENDING_APPROVAL, APPROVED, or SENT
    if (!['PENDING_APPROVAL', 'APPROVED', 'SENT', 'Pending Approval', 'Approved', 'Sent', 'Draft', 'DRAFT', 'Pending'].includes(quotation.status)) {
      return res.status(400).json({
        success: false,
        message: `Quotation in '${quotation.status}' status cannot be rejected`,
      });
    }

    quotation.status = req.method === 'PATCH' ? 'Rejected' : 'REJECTED';
    quotation.rejectedBy = req.user._id;
    quotation.rejectedAt = new Date();
    quotation.rejectionReason = finalReason.trim();
    quotation.updatedBy = req.user._id;

    await quotation.save();
    await quotation.populate('rejectedBy', 'name email role');

    return res.status(200).json({
      success: true,
      message: `Quotation '${quotation.quotationNo}' has been rejected`,
      data: quotation,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Mark quotation as SENT to customer
 * @route   POST /api/quotations/:id/send
 * @access  Private
 */
const sendQuotation = async (req, res, next) => {
  try {
    const { id } = req.params;
    const quotation = await Quotation.findOne({
      $or: [{ _id: mongoose.Types.ObjectId.isValid(id) ? id : null }, { quotationNo: id.trim().toUpperCase() }],
      isDeleted: false,
    });

    if (!quotation) {
      return res.status(404).json({ success: false, message: 'Quotation not found' });
    }

    if (!['APPROVED', 'Approved'].includes(quotation.status)) {
      return res.status(400).json({
        success: false,
        message: `Only APPROVED quotations can be marked as SENT to the customer. Current status is '${quotation.status}'`,
      });
    }

    quotation.status = req.method === 'PATCH' ? 'Sent' : 'SENT';
    quotation.sentBy = req.user._id;
    quotation.sentAt = new Date();
    quotation.updatedBy = req.user._id;

    await quotation.save();
    await quotation.populate('sentBy', 'name email role');

    return res.status(200).json({
      success: true,
      message: `Quotation '${quotation.quotationNo}' marked as SENT successfully`,
      data: quotation,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Mark quotation as ACCEPTED by customer
 * @route   POST /api/quotations/:id/accept
 * @access  Private
 */
const acceptQuotation = async (req, res, next) => {
  try {
    const { id } = req.params;
    const quotation = await Quotation.findOne({
      $or: [{ _id: mongoose.Types.ObjectId.isValid(id) ? id : null }, { quotationNo: id.trim().toUpperCase() }],
      isDeleted: false,
    });

    if (!quotation) {
      return res.status(404).json({ success: false, message: 'Quotation not found' });
    }

    if (!['SENT', 'Sent'].includes(quotation.status)) {
      return res.status(400).json({
        success: false,
        message: `Only SENT quotations can be ACCEPTED by customer. Current status is '${quotation.status}'`,
      });
    }

    // Verify validity date
    if (quotation.validUntil && new Date() > new Date(quotation.validUntil)) {
      quotation.status = 'EXPIRED';
      await quotation.save();
      return res.status(400).json({
        success: false,
        message: `Quotation '${quotation.quotationNo}' has expired (validity ended on ${quotation.validUntil.toISOString().split('T')[0]}). Please create a revision instead`,
      });
    }

    quotation.status = req.method === 'PATCH' ? 'Accepted' : 'ACCEPTED';
    quotation.acceptedBy = req.user._id;
    quotation.acceptedAt = new Date();
    quotation.updatedBy = req.user._id;

    await quotation.save();
    await quotation.populate('acceptedBy', 'name email role');

    return res.status(200).json({
      success: true,
      message: `Quotation '${quotation.quotationNo}' has been ACCEPTED by customer and is prepared for Sales Order conversion`,
      data: quotation,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Expire quotation whose validity date has passed
 * @route   POST /api/quotations/:id/expire
 * @access  Private
 */
const expireQuotation = async (req, res, next) => {
  try {
    const { id } = req.params;
    const quotation = await Quotation.findOne({
      $or: [{ _id: mongoose.Types.ObjectId.isValid(id) ? id : null }, { quotationNo: id.trim().toUpperCase() }],
      isDeleted: false,
    });

    if (!quotation) {
      return res.status(404).json({ success: false, message: 'Quotation not found' });
    }

    if (quotation.status === 'ACCEPTED') {
      return res.status(400).json({
        success: false,
        message: 'ACCEPTED quotations cannot be expired',
      });
    }

    if (quotation.status === 'DRAFT') {
      return res.status(400).json({
        success: false,
        message: 'DRAFT quotations cannot be expired directly',
      });
    }

    quotation.status = 'EXPIRED';
    quotation.updatedBy = req.user._id;
    await quotation.save();

    return res.status(200).json({
      success: true,
      message: `Quotation '${quotation.quotationNo}' has been marked as EXPIRED`,
      data: quotation,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Create a revision of a quotation (preserves parent history)
 * @route   POST /api/quotations/:id/revise
 * @access  Private
 */
const reviseQuotation = async (req, res, next) => {
  try {
    const { id } = req.params;
    const parent = await Quotation.findOne({
      $or: [{ _id: mongoose.Types.ObjectId.isValid(id) ? id : null }, { quotationNo: id.trim().toUpperCase() }],
      isDeleted: false,
    });

    if (!parent) {
      return res.status(404).json({ success: false, message: 'Parent quotation not found' });
    }

    // Generate revision code e.g. QT-00001-R1
    const { quotationNo: revisionQuotationNo, revisionNumber } = await Quotation.generateNextRevisionNo(
      parent.quotationNo
    );

    // Items: allow user to provide new/modified items, or clone parent's items
    const rawItems = req.body.items || parent.items.map((i) => ({
      productOrService: i.productOrService,
      productCode: i.productCode,
      description: i.description,
      quantity: i.quantity,
      uom: i.uom,
      unit: i.unit || i.uom,
      rate: i.rate,
      discount: i.discount,
      taxPercent: i.taxPercent,
      customerColourCode: i.customerColourCode,
      colourCode: i.colourCode || i.niltoneColourCode,
      lengthFt: i.lengthFt,
      lengthIn: i.lengthIn,
      widthFt: i.widthFt,
      widthIn: i.widthIn,
      heightFt: i.heightFt,
      heightIn: i.heightIn,
      sizeMm: i.sizeMm,
    }));

    let calculations;
    try {
      const parentCustomer = await Customer.findById(parent.customerId);
      calculations = calculateQuotationTotals(rawItems, parentCustomer);
    } catch (calcError) {
      return res.status(400).json({ success: false, message: calcError.message });
    }

    const vDate = req.body.validUntil ? new Date(req.body.validUntil) : new Date(Date.now() + 30 * 86400000);

    const revisedQuotation = new Quotation({
      quotationNo: revisionQuotationNo,
      quotationDate: new Date(),
      validUntil: vDate,
      customerId: parent.customerId,
      customerCode: parent.customerCode,
      customerName: parent.customerName,
      companyName: parent.companyName,
      contactPerson: parent.contactPerson,
      items: calculations.items,
      subtotal: calculations.subtotal,
      discountTotal: calculations.discountTotal,
      taxableAmount: calculations.taxableAmount,
      taxTotal: calculations.taxTotal,
      grandTotal: calculations.grandTotal,
      paymentTerms: req.body.paymentTerms || parent.paymentTerms,
      deliveryTerms: req.body.deliveryTerms || parent.deliveryTerms,
      termsAndConditions: req.body.termsAndConditions || parent.termsAndConditions,
      notes: req.body.notes || `Revised from ${parent.quotationNo}`,
      status: 'DRAFT',
      revisionNumber,
      parentQuotationId: parent._id,
      createdBy: req.user._id,
      updatedBy: req.user._id,
    });

    await revisedQuotation.save();

    await revisedQuotation.populate([
      { path: 'customerId', select: 'customerCode customerName companyName billingAddress deliveryAddress gstDetails niltoneCode' },
      { path: 'parentQuotationId', select: 'quotationNo status grandTotal revisionNumber' },
      { path: 'createdBy', select: 'name email role' },
    ]);

    return res.status(201).json({
      success: true,
      message: `New revision '${revisedQuotation.quotationNo}' created successfully in DRAFT status`,
      data: formatQuotationResponse(revisedQuotation),
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Generate and stream quotation PDF
 * @route   GET /api/quotations/:id/pdf
 * @access  Private
 */
const generateQuotationPdf = async (req, res, next) => {
  try {
    const { id } = req.params;
    const quotation = await Quotation.findOne({
      $or: [{ _id: mongoose.Types.ObjectId.isValid(id) ? id : null }, { quotationNo: id.trim().toUpperCase() }],
      isDeleted: false,
    });

    if (!quotation) {
      return res.status(404).json({ success: false, message: 'Quotation not found' });
    }

    const customer = await Customer.findById(quotation.customerId).lean();

    const pdfBuffer = await generateQuotationPdfBuffer(quotation, customer);

    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader(
      'Content-Disposition',
      `inline; filename="Quotation_${quotation.quotationNo}.pdf"`
    );
    res.setHeader('Content-Length', pdfBuffer.length);
    return res.send(pdfBuffer);
  } catch (error) {
    next(error);
  }
};

/**
 * Legacy HTML preview endpoint for backward compatibility
 */
const previewQuotation = async (req, res, next) => {
  try {
    const { id } = req.params;
    const quotation = await Quotation.findOne({
      $or: [{ _id: mongoose.Types.ObjectId.isValid(id) ? id : null }, { quotationNo: id.trim().toUpperCase() }],
    }).populate('customerId');

    if (!quotation) {
      return res.status(404).json({ success: false, message: 'Quotation not found' });
    }

    const html = `<!DOCTYPE html>
<html>
<head><title>Niltone Quotation ${quotation.quotationNo}</title></head>
<body>
  <h1>NILTONE QUOTATION - ${quotation.quotationNo}</h1>
  <p>Customer: ${quotation.customerName || quotation.companyName}</p>
  <p>Grand Total: ₹${quotation.grandTotal}</p>
</body>
</html>`;

    if (req.headers.accept && req.headers.accept.includes('application/json') && !req.headers.accept.includes('text/html')) {
      return res.status(200).json({
        success: true,
        data: {
          quotationNo: quotation.quotationNo,
          htmlPreview: html,
        },
      });
    }

    res.setHeader('Content-Type', 'text/html');
    return res.status(200).send(html);
  } catch (error) {
    next(error);
  }
};

/**
 * Legacy status update endpoint for backward compatibility
 */
const updateQuotationStatus = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { status } = req.body;
    const cleanStatus = status ? status.trim().toUpperCase() : '';

    if (!QUOTATION_STATUSES.includes(cleanStatus)) {
      return res.status(400).json({
        success: false,
        message: `Invalid status '${status}'. Allowed values: ${QUOTATION_STATUSES.join(', ')}`,
      });
    }

    const quotation = await Quotation.findOne({
      $or: [{ _id: mongoose.Types.ObjectId.isValid(id) ? id : null }, { quotationNo: id.trim().toUpperCase() }],
      isDeleted: false,
    });

    if (!quotation) {
      return res.status(404).json({ success: false, message: 'Quotation not found' });
    }

    quotation.status = cleanStatus;
    quotation.updatedBy = req.user._id;
    await quotation.save();

    return res.status(200).json({
      success: true,
      message: `Quotation status updated to ${cleanStatus}`,
      data: quotation,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * GET /api/quotations/next-colour-code
 * Auto-fetches next series-wise Customer & Niltone Colour Codes across the database
 */
const getNextColourCode = async (req, res, next) => {
  try {
    const { getSystemNextShadeCode } = require('../../utils/colourCodeHelper');
    const result = await getSystemNextShadeCode(req.query);
    return res.status(200).json(result);
  } catch (error) {
    next(error);
  }
};

module.exports = {
  createQuotation,
  getQuotations,
  getQuotationById,
  updateQuotation,
  deleteQuotation,
  submitQuotationForApproval,
  approveQuotation,
  rejectQuotation,
  sendQuotation,
  acceptQuotation,
  expireQuotation,
  reviseQuotation,
  generateQuotationPdf,
  previewQuotation,
  updateQuotationStatus,
  calculateQuotationTotals,
  getNextColourCode,
};
