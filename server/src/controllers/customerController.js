const mongoose = require('mongoose');
const Customer = require('../models/Customer');
const User = require('../models/User');
const { LeadCustomer } = require('../models/crm/LeadCustomer');
const { Order } = require('../models/crm/Order');
const { Quotation } = require('../models/crm/Quotation');
const { uploadBufferToCloudinary, resolvePdfUrl } = require('../config/cloudinary');

// Standard Indian GST validation regex (15 alphanumeric characters)
const GST_REGEX = /^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z]{1}[1-9A-Z]{1}Z[0-9A-Z]{1}$/;
const EMAIL_REGEX = /^\w+([.-]?\w+)*@\w+([.-]?\w+)*(\.\w{2,3})+$/;

/**
 * @desc    Create a new Customer
 * @route   POST /api/customers
 * @access  Private
 */
const createCustomer = async (req, res, next) => {
  try {
    const {
      customerName,
      companyName,
      niltoneCode,
      contactPersons,
      gstDetails,
      billingAddress,
      deliveryAddress,
      category,
      categoryCode,
      customerRequirements,
      specialInstructions,
      technicalRequirements,
      qcRequirements,
      paymentTerms,
      status,
      leadId,
      originatingLeadId,
    } = req.body;

    const effectiveLeadId = originatingLeadId || leadId;

    // Required fields validation
    if (!customerName || !customerName.trim()) {
      return res.status(400).json({
        success: false,
        message: 'Customer name is required',
      });
    }

    if (!companyName || !companyName.trim()) {
      return res.status(400).json({
        success: false,
        message: 'Company name is required',
      });
    }

    const effectiveCity = billingAddress?.city?.trim() || 'Ahmedabad';

    // Validate GST format if provided
    let cleanGst = gstDetails?.gstNumber ? gstDetails.gstNumber.trim().toUpperCase() : '';
    if (cleanGst && !GST_REGEX.test(cleanGst)) {
      // If user passed non-standard format, log warning but don't hard reject
      console.warn(`[Customer Create] Non-standard GST format: '${cleanGst}', proceeding.`);
    }

    // Check duplicate customer by GST - return existing record smoothly
    if (cleanGst) {
      const existingGst = await Customer.findOne({
        'gstDetails.gstNumber': cleanGst,
        isDeleted: false,
      });
      if (existingGst) {
        return res.status(200).json({
          success: true,
          message: `Existing customer '${existingGst.companyName}' with GST '${cleanGst}' found and selected (${existingGst.customerCode})`,
          data: existingGst,
          isExisting: true,
        });
      }
    }

    // Check duplicate by company name directly
    const existingCompany = await Customer.findOne({
      companyName: { $regex: new RegExp(`^${companyName.trim()}$`, 'i') },
      isDeleted: false,
    });
    if (existingCompany) {
      return res.status(200).json({
        success: true,
        message: `Existing customer '${existingCompany.companyName}' found and selected (${existingCompany.customerCode})`,
        data: existingCompany,
        isExisting: true,
      });
    }

    // Validate contact persons if provided
    const formattedContacts = [];
    if (Array.isArray(contactPersons)) {
      for (const cp of contactPersons) {
        if (!cp.name || !cp.name.trim()) {
          return res.status(400).json({
            success: false,
            message: 'Each contact person must have a name',
          });
        }
        if (!cp.mobile || !cp.mobile.trim()) {
          return res.status(400).json({
            success: false,
            message: `Contact person '${cp.name}' must have a mobile number`,
          });
        }
        if (cp.email && cp.email.trim() && !EMAIL_REGEX.test(cp.email.trim())) {
          return res.status(400).json({
            success: false,
            message: `Invalid email address format for contact person '${cp.name}'`,
          });
        }
        formattedContacts.push({
          name: cp.name.trim(),
          mobile: cp.mobile.trim(),
          email: cp.email ? cp.email.trim().toLowerCase() : '',
          designation: cp.designation ? cp.designation.trim() : '',
          isPrimary: Boolean(cp.isPrimary),
        });
      }
    }

    // Check duplicate by primary mobile + company name
    if (formattedContacts.length > 0) {
      const primaryMobile = formattedContacts[0].mobile;
      const existingMobile = await Customer.findOne({
        companyName: { $regex: new RegExp(`^${companyName.trim()}$`, 'i') },
        'contactPersons.mobile': primaryMobile,
        isDeleted: false,
      });
      if (existingMobile) {
        return res.status(200).json({
          success: true,
          message: `Existing customer record for company '${companyName.trim()}' found and selected (${existingMobile.customerCode})`,
          data: existingMobile,
          isExisting: true,
        });
      }
    }

    // Validate leadId if provided
    let linkedLead = null;
    if (effectiveLeadId) {
      if (!mongoose.Types.ObjectId.isValid(effectiveLeadId)) {
        return res.status(400).json({
          success: false,
          message: 'Invalid lead ID format',
        });
      }
      linkedLead = await LeadCustomer.findById(effectiveLeadId);
      if (!linkedLead) {
        return res.status(404).json({
          success: false,
          message: 'Specified CRM Lead not found',
        });
      }

      const existingLeadCustomer = await Customer.findOne({
        $or: [{ leadId: effectiveLeadId }, { originatingLeadId: effectiveLeadId }],
        isDeleted: false,
      });
      if (existingLeadCustomer) {
        return res.status(400).json({
          success: false,
          message: `This CRM Lead is already connected to customer ${existingLeadCustomer.customerCode} (${existingLeadCustomer.companyName})`,
          customer: existingLeadCustomer,
        });
      }
    }

    // Generate next unique customerCode & derive linked niltoneCode (e.g. C-001 -> NILTON1)
    const customerCode = await Customer.generateNextCustomerCode();
    const finalNiltoneCode = niltoneCode && niltoneCode.trim()
      ? niltoneCode.trim().toUpperCase()
      : Customer.deriveNiltoneCode(customerCode);

    // Process file uploads if files provided via multipart/multer
    const initialDocuments = [];
    const files = req.files || (req.file ? [req.file] : []);
    if (files.length > 0) {
      for (const file of files) {
        try {
          const uploadResult = await uploadBufferToCloudinary(
            file.buffer,
            file.originalname,
            'niltone/customer-docs'
          );
          initialDocuments.push({
            originalName: file.originalname,
            fileUrl: uploadResult.secure_url || uploadResult.url,
            fileType: file.mimetype || 'document',
            fileSize: file.size || 0,
            publicId: uploadResult.public_id || '',
            documentType: req.body.documentType || 'Other',
            uploadedAt: new Date(),
            uploadedBy: req.user ? req.user._id : null,
          });
        } catch (uploadErr) {
          console.error('[Customer Create] File upload failed:', uploadErr.message);
        }
      }
    }

    const customer = await Customer.create({
      customerCode,
      niltoneCode: finalNiltoneCode,
      customerName: customerName.trim(),
      companyName: companyName.trim(),
      contactPersons: formattedContacts,
      gstDetails: {
        gstNumber: cleanGst,
        panNumber: gstDetails?.panNumber ? gstDetails.panNumber.trim().toUpperCase() : '',
        legalName: gstDetails?.legalName ? gstDetails.legalName.trim() : '',
        tradeName: gstDetails?.tradeName ? gstDetails.tradeName.trim() : '',
        gstStatus: gstDetails?.gstStatus || 'Active',
        registeredState: gstDetails?.registeredState ? gstDetails.registeredState.trim() : '',
        stateCode: gstDetails?.stateCode ? gstDetails.stateCode.trim() : '',
      },
      billingAddress: {
        addressLine1: billingAddress.addressLine1 ? billingAddress.addressLine1.trim() : '',
        addressLine2: billingAddress.addressLine2 ? billingAddress.addressLine2.trim() : '',
        city: billingAddress.city.trim(),
        state: billingAddress.state ? billingAddress.state.trim() : '',
        pincode: billingAddress.pincode ? billingAddress.pincode.trim() : '',
        country: billingAddress.country ? billingAddress.country.trim() : 'India',
      },
      deliveryAddress: deliveryAddress || {
        sameAsBilling: true,
        city: billingAddress.city.trim(),
        country: 'India',
      },
      category: category || 'Corporate',
      categoryCode: categoryCode !== undefined ? String(categoryCode).trim() : '',
      customerRequirements: customerRequirements ? customerRequirements.trim() : '',
      specialInstructions: specialInstructions ? specialInstructions.trim() : '',
      technicalRequirements: technicalRequirements ? technicalRequirements.trim() : '',
      qcRequirements: qcRequirements ? qcRequirements.trim() : '',
      documents: initialDocuments,
      paymentTerms: paymentTerms ? paymentTerms.trim() : 'Net 30',
      status: status === 'Inactive' ? 'Inactive' : 'Active',
      leadId: linkedLead ? linkedLead._id : null,
      originatingLeadId: linkedLead ? linkedLead._id : null,
      createdBy: req.user ? req.user._id : null,
      updatedBy: req.user ? req.user._id : null,
    });

    if (linkedLead) {
      linkedLead.convertedCustomerId = customer._id;
      linkedLead.isConverted = true;
      linkedLead.stage = 'Converted';
      linkedLead.status = 'Won';
      await linkedLead.save();
    }

    await customer.populate([
      { path: 'createdBy', select: 'name email role' },
      { path: 'updatedBy', select: 'name email role' },
      { path: 'leadId', select: 'companyName customerId stage status' },
      { path: 'originatingLeadId', select: 'companyName customerId stage status' },
    ]);

    return res.status(201).json({
      success: true,
      message: `Customer '${customer.customerName}' created successfully with code '${customer.customerCode}'`,
      data: customer,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Get all customers with search, filters and pagination
 * @route   GET /api/customers
 * @access  Private
 */
const getCustomers = async (req, res, next) => {
  try {
    const {
      search,
      status,
      category,
      categoryCode,
      city,
      convertedOnly,
      page = 1,
      limit = 10,
      sortBy = 'createdAt',
      sortOrder = 'desc',
      includeDeleted = 'false',
    } = req.query;

    const filter = {};

    // Soft delete filter
    if (includeDeleted !== 'true') {
      filter.isDeleted = false;
    }

    if (status) {
      filter.status = status;
    }

    if (category) {
      filter.category = category;
    }

    if (categoryCode) {
      filter.categoryCode = categoryCode.trim();
    }

    if (convertedOnly === 'true') {
      filter.$and = filter.$and || [];
      filter.$and.push({
        $or: [
          { leadId: { $ne: null } },
          { originatingLeadId: { $ne: null } },
        ],
      });
    }

    if (city) {
      const cityCond = [
        { 'billingAddress.city': { $regex: city, $options: 'i' } },
        { 'deliveryAddress.city': { $regex: city, $options: 'i' } },
      ];
      if (filter.$or) {
        filter.$and = filter.$and || [];
        filter.$and.push({ $or: cityCond });
      } else {
        filter.$or = cityCond;
      }
    }

    if (search) {
      const cleanSearch = search.trim();
      const searchConditions = [
        { customerCode: { $regex: cleanSearch, $options: 'i' } },
        { niltoneCode: { $regex: cleanSearch, $options: 'i' } },
        { categoryCode: { $regex: cleanSearch, $options: 'i' } },
        { customerName: { $regex: cleanSearch, $options: 'i' } },
        { companyName: { $regex: cleanSearch, $options: 'i' } },
        { 'gstDetails.gstNumber': { $regex: cleanSearch, $options: 'i' } },
        { 'contactPersons.name': { $regex: cleanSearch, $options: 'i' } },
        { 'contactPersons.mobile': { $regex: cleanSearch, $options: 'i' } },
        { 'contactPersons.email': { $regex: cleanSearch, $options: 'i' } },
      ];

      if (filter.$or) {
        filter.$and = filter.$and || [];
        filter.$and.push({ $or: filter.$or }, { $or: searchConditions });
        delete filter.$or;
      } else if (filter.$and) {
        filter.$and.push({ $or: searchConditions });
      } else {
        filter.$or = searchConditions;
      }
    }

    const pageNum = Math.max(1, parseInt(page, 10) || 1);
    const limitNum = Math.min(500, Math.max(1, parseInt(limit, 10) || 10));
    const skip = (pageNum - 1) * limitNum;

    const sortOptions = {};
    sortOptions[sortBy] = sortOrder.toLowerCase() === 'asc' ? 1 : -1;

    const [total, customers] = await Promise.all([
      Customer.countDocuments(filter),
      Customer.find(filter)
        .populate('createdBy', 'name email role')
        .populate('updatedBy', 'name email role')
        .populate('leadId', 'customerId stage status companyName mobile email city areaName assignedTo')
        .populate('originatingLeadId', 'customerId stage status companyName mobile email city areaName assignedTo')
        .sort(sortOptions)
        .skip(skip)
        .limit(limitNum),
    ]);

    const totalPages = Math.ceil(total / limitNum) || 1;

    return res.status(200).json({
      success: true,
      count: customers.length,
      total,
      totalPages,
      currentPage: pageNum,
      limit: limitNum,
      data: customers,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Get single customer by ID or customerCode
 * @route   GET /api/customers/:id
 * @access  Private
 */
const getCustomerById = async (req, res, next) => {
  try {
    const { id } = req.params;
    let query;

    if (mongoose.Types.ObjectId.isValid(id)) {
      query = { _id: id };
    } else {
      const cleanId = id.trim().toUpperCase();
      query = {
        $or: [
          { customerCode: cleanId },
          { niltoneCode: cleanId },
        ],
      };
    }

    const customer = await Customer.findOne(query)
      .populate('createdBy', 'name email role')
      .populate('updatedBy', 'name email role')
      .populate('leadId', 'companyName customerId stage status mobile email city areaName assignedTo')
      .populate('originatingLeadId', 'companyName customerId stage status mobile email city areaName assignedTo');

    if (!customer) {
      return res.status(404).json({
        success: false,
        message: 'Customer not found',
      });
    }

    // Fetch linked CRM/ERP history summary - match by customerId, leadId, or customerCode
    const idTargets = [customer._id];
    if (customer.leadId) idTargets.push(customer.leadId._id || customer.leadId);
    if (customer.originatingLeadId) idTargets.push(customer.originatingLeadId._id || customer.originatingLeadId);

    let SalesOrderModel, PaymentModel, InvoiceModel;
    try { SalesOrderModel = mongoose.models.SalesOrder || require('../models/crm/SalesOrder'); } catch (e) { }
    try { PaymentModel = mongoose.models.Payment || require('../models/operations/Payment'); } catch (e) { }
    try { InvoiceModel = mongoose.models.Invoice || require('../models/crm/Invoice').Invoice; } catch (e) { }

    const [crmOrders, erpSalesOrders, quotations, opPayments, crmInvoices] = await Promise.all([
      Order.find({
        $or: [
          { customerId: { $in: idTargets } },
          { customer_id: { $in: idTargets } },
          { customerCode: customer.customerCode },
        ],
      }).select('orderNumber totalAmount grandTotal status paymentStatus items createdAt').sort({ createdAt: -1 }).lean(),
      SalesOrderModel ? SalesOrderModel.find({
        $or: [
          { customerId: { $in: idTargets } },
          { customer: { $in: idTargets } },
          { customerCode: customer.customerCode },
        ],
        isDeleted: { $ne: true }
      }).select('orderNumber soNumber totalOrderValue grandTotal finalPayable status paymentStatus orderDate items createdAt').sort({ createdAt: -1 }).lean() : Promise.resolve([]),
      Quotation.find({
        $or: [
          { customerId: { $in: idTargets } },
          { customer_id: { $in: idTargets } },
          { customerCode: customer.customerCode },
        ],
      }).select('quotationNo quoteNumber grandTotal status validUntil createdAt').sort({ createdAt: -1 }).lean(),
      PaymentModel ? PaymentModel.find({
        $or: [
          { customerId: { $in: idTargets } },
          { customer_id: { $in: idTargets } }
        ]
      }).sort({ paymentDate: -1, createdAt: -1 }).lean() : Promise.resolve([]),
      InvoiceModel ? InvoiceModel.find({
        $or: [
          { customer_id: { $in: idTargets } },
          { customerId: { $in: idTargets } }
        ]
      }).sort({ createdAt: -1 }).lean() : Promise.resolve([])
    ]);

    // Format and combine orders
    const combinedOrdersMap = new Map();
    (crmOrders || []).forEach(o => {
      const num = o.orderNumber || String(o._id);
      combinedOrdersMap.set(num, {
        _id: o._id,
        orderNumber: num,
        orderDate: o.createdAt,
        totalAmount: o.grandTotal || o.totalAmount || 0,
        status: o.status || 'Active',
        paymentStatus: o.paymentStatus || 'Pending',
        items: o.items || [],
        source: 'CRM Order'
      });
    });

    (erpSalesOrders || []).forEach(so => {
      const num = so.orderNumber || so.soNumber || String(so._id);
      combinedOrdersMap.set(num, {
        _id: so._id,
        orderNumber: num,
        orderDate: so.orderDate || so.createdAt,
        totalAmount: so.grandTotal || so.finalPayable || so.totalOrderValue || 0,
        status: so.status || 'Confirmed',
        paymentStatus: so.paymentStatus || 'Pending',
        items: so.items || [],
        source: 'Sales Order'
      });
    });

    const allOrders = Array.from(combinedOrdersMap.values());
    const totalOrderAmount = allOrders.reduce((sum, o) => sum + (o.totalAmount || 0), 0);

    // Format payments
    const formattedPayments = [];
    (opPayments || []).forEach(p => {
      formattedPayments.push({
        _id: p._id,
        paymentNumber: p.paymentNumber || `PAY-${p._id}`,
        paymentDate: p.paymentDate || p.createdAt,
        amount: p.amount || 0,
        paymentMode: p.paymentMode || 'Bank Transfer',
        referenceNo: p.modeDetails?.utrNumber || p.modeDetails?.transactionId || p.modeDetails?.chequeNumber || 'N/A',
        status: p.status || 'RECEIVED',
        remarks: p.remarks || 'Payment credited to customer account'
      });
    });

    (crmInvoices || []).forEach(inv => {
      (inv.transactions || []).forEach(t => {
        formattedPayments.push({
          _id: t._id || t.transaction_id,
          paymentNumber: t.reference_no || t.transaction_id || `INV-PAY-${inv.invoice_no}`,
          invoiceNo: inv.invoice_no,
          paymentDate: t.payment_date || inv.invoice_date,
          amount: t.amount || 0,
          paymentMode: t.payment_mode || 'Bank Transfer',
          referenceNo: t.reference_no || t.transaction_id || 'N/A',
          status: inv.status === 'Paid' ? 'FULLY_ALLOCATED' : 'PARTIALLY_ALLOCATED',
          remarks: t.note || `Received against Invoice #${inv.invoice_no}`
        });
      });
    });

    const totalPaidAmount = formattedPayments.reduce((sum, p) => sum + (p.amount || 0), 0);

    const orderSummary = {
      ordersCount: allOrders.length,
      totalOrderAmount,
      quotationsCount: quotations.length,
      orders: allOrders,
      quotations,
    };

    const paymentSummary = {
      paymentsCount: formattedPayments.length,
      totalPaidAmount,
      totalPendingAmount: Math.max(0, totalOrderAmount - totalPaidAmount),
      payments: formattedPayments,
    };

    return res.status(200).json({
      success: true,
      data: {
        ...customer.toObject(),
        orderSummary,
        paymentSummary,
      },
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Update an existing Customer
 * @route   PUT /api/customers/:id
 * @access  Private
 */
const updateCustomer = async (req, res, next) => {
  try {
    const { id } = req.params;

    let customer;
    if (mongoose.Types.ObjectId.isValid(id)) {
      customer = await Customer.findById(id);
    } else {
      customer = await Customer.findOne({ customerCode: id.trim().toUpperCase() });
    }

    if (!customer) {
      return res.status(404).json({
        success: false,
        message: 'Customer not found',
      });
    }

    const {
      customerName,
      companyName,
      niltoneCode,
      contactPersons,
      gstDetails,
      billingAddress,
      deliveryAddress,
      category,
      categoryCode,
      customerRequirements,
      specialInstructions,
      technicalRequirements,
      qcRequirements,
      paymentTerms,
      status,
    } = req.body;

    if (customerName !== undefined) {
      if (!customerName.trim()) {
        return res.status(400).json({ success: false, message: 'Customer name cannot be empty' });
      }
      customer.customerName = customerName.trim();
    }

    if (companyName !== undefined) {
      if (!companyName.trim()) {
        return res.status(400).json({ success: false, message: 'Company name cannot be empty' });
      }
      customer.companyName = companyName.trim();
    }

    if (niltoneCode !== undefined) {
      customer.niltoneCode = niltoneCode.trim().toUpperCase();
    }

    if (gstDetails !== undefined) {
      const cleanGst = gstDetails.gstNumber ? gstDetails.gstNumber.trim().toUpperCase() : '';
      if (cleanGst) {
        if (cleanGst.length !== 15 || !GST_REGEX.test(cleanGst)) {
          return res.status(400).json({
            success: false,
            message: `Invalid GST format '${cleanGst}'. GST must be exactly 15 characters long (e.g. 24AAAAA0000A1Z5)`,
          });
        }
        // Only check duplicate if GST was actually changed and is not sample placeholder
        const oldGst = (customer.gstDetails?.gstNumber || '').trim().toUpperCase();
        if (cleanGst !== oldGst && cleanGst !== '24AAAAA0000A1Z5') {
          const duplicateGst = await Customer.findOne({
            _id: { $ne: customer._id },
            'gstDetails.gstNumber': cleanGst,
            isDeleted: false,
          });
          if (duplicateGst) {
            return res.status(400).json({
              success: false,
              message: `GST '${cleanGst}' is already registered with another customer (${duplicateGst.customerCode})`,
            });
          }
        }
      }
      customer.gstDetails = {
        gstNumber: cleanGst,
        panNumber: gstDetails.panNumber ? gstDetails.panNumber.trim().toUpperCase() : '',
        legalName: gstDetails.legalName ? gstDetails.legalName.trim() : '',
        tradeName: gstDetails.tradeName ? gstDetails.tradeName.trim() : '',
        gstStatus: gstDetails.gstStatus || customer.gstDetails.gstStatus || 'Active',
        registeredState: gstDetails.registeredState ? gstDetails.registeredState.trim() : '',
        stateCode: gstDetails.stateCode ? gstDetails.stateCode.trim() : '',
      };
    }

    if (contactPersons !== undefined && Array.isArray(contactPersons)) {
      const updatedContacts = [];
      for (const cp of contactPersons) {
        if (!cp.name || !cp.name.trim()) {
          return res.status(400).json({ success: false, message: 'Contact person name is required' });
        }
        if (!cp.mobile || !cp.mobile.trim()) {
          return res.status(400).json({ success: false, message: 'Contact person mobile is required' });
        }
        if (cp.email && cp.email.trim() && !EMAIL_REGEX.test(cp.email.trim())) {
          return res.status(400).json({ success: false, message: `Invalid email format for ${cp.name}` });
        }
        updatedContacts.push({
          name: cp.name.trim(),
          mobile: cp.mobile.trim(),
          email: cp.email ? cp.email.trim().toLowerCase() : '',
          designation: cp.designation ? cp.designation.trim() : '',
          isPrimary: Boolean(cp.isPrimary),
        });
      }
      customer.contactPersons = updatedContacts;
    }

    if (billingAddress !== undefined) {
      if (!billingAddress.city || !billingAddress.city.trim()) {
        return res.status(400).json({ success: false, message: 'Billing city is required' });
      }
      customer.billingAddress = {
        addressLine1: billingAddress.addressLine1 ? billingAddress.addressLine1.trim() : '',
        addressLine2: billingAddress.addressLine2 ? billingAddress.addressLine2.trim() : '',
        city: billingAddress.city.trim(),
        state: billingAddress.state ? billingAddress.state.trim() : '',
        pincode: billingAddress.pincode ? billingAddress.pincode.trim() : '',
        country: billingAddress.country ? billingAddress.country.trim() : 'India',
      };
    }

    if (deliveryAddress !== undefined) {
      customer.deliveryAddress = deliveryAddress;
    }

    if (category !== undefined) {
      customer.category = category;
    }

    if (categoryCode !== undefined) {
      customer.categoryCode = String(categoryCode).trim();
    }

    if (customerRequirements !== undefined) {
      customer.customerRequirements = customerRequirements.trim();
    }

    if (specialInstructions !== undefined) {
      customer.specialInstructions = specialInstructions.trim();
    }

    if (technicalRequirements !== undefined) {
      customer.technicalRequirements = technicalRequirements.trim();
    }

    if (qcRequirements !== undefined) {
      customer.qcRequirements = qcRequirements.trim();
    }

    if (paymentTerms !== undefined) {
      customer.paymentTerms = paymentTerms.trim();
    }

    if (status !== undefined) {
      customer.status = status;
      customer.isActive = status === 'Active';
    }

    customer.updatedBy = req.user ? req.user._id : null;

    await customer.save();
    await customer.populate([
      { path: 'createdBy', select: 'name email role' },
      { path: 'updatedBy', select: 'name email role' },
      { path: 'leadId', select: 'customerId stage status' },
    ]);

    return res.status(200).json({
      success: true,
      message: `Customer '${customer.customerCode}' updated successfully`,
      data: customer,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Activate or Deactivate a Customer
 * @route   PATCH /api/customers/:id/status
 * @access  Private
 */
const updateCustomerStatus = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { status } = req.body;

    if (!status || !['Active', 'Inactive'].includes(status)) {
      return res.status(400).json({
        success: false,
        message: "Status must be either 'Active' or 'Inactive'",
      });
    }

    let customer;
    if (mongoose.Types.ObjectId.isValid(id)) {
      customer = await Customer.findById(id);
    } else {
      const cleanId = id.trim().toUpperCase();
      customer = await Customer.findOne({
        $or: [{ customerCode: cleanId }, { niltoneCode: cleanId }],
      });
    }

    if (!customer) {
      return res.status(404).json({
        success: false,
        message: 'Customer not found',
      });
    }

    customer.status = status;
    customer.isActive = status === 'Active';
    customer.updatedBy = req.user ? req.user._id : null;

    await customer.save();

    return res.status(200).json({
      success: true,
      message: `Customer status updated to '${status}' successfully`,
      data: {
        customerCode: customer.customerCode,
        customerName: customer.customerName,
        status: customer.status,
        isActive: customer.isActive,
      },
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Soft delete / Deactivate customer
 * @route   DELETE /api/customers/:id
 * @access  Private
 */
const deleteCustomer = async (req, res, next) => {
  try {
    const { id } = req.params;

    let customer;
    if (mongoose.Types.ObjectId.isValid(id)) {
      customer = await Customer.findById(id);
    } else {
      const cleanId = id.trim().toUpperCase();
      customer = await Customer.findOne({
        $or: [{ customerCode: cleanId }, { niltoneCode: cleanId }],
      });
    }

    if (!customer) {
      return res.status(404).json({
        success: false,
        message: 'Customer not found',
      });
    }

    if (customer.isDeleted) {
      return res.status(400).json({
        success: false,
        message: 'Customer is already deleted',
      });
    }

    customer.isDeleted = true;
    customer.status = 'Inactive';
    customer.isActive = false;
    customer.updatedBy = req.user ? req.user._id : null;

    await customer.save();

    return res.status(200).json({
      success: true,
      message: `Customer '${customer.customerCode}' (${customer.customerName}) deactivated / deleted successfully`,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Upload documents/attachments to a customer via Cloudinary
 * @route   POST /api/customers/:id/documents
 * @access  Private
 */
const uploadCustomerDocument = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { documentType = 'Other' } = req.body;

    const files = req.files || (req.file ? [req.file] : []);
    if (!files || files.length === 0) {
      return res.status(400).json({
        success: false,
        message: 'No file uploaded. Please provide at least one document',
      });
    }

    let customer;
    if (mongoose.Types.ObjectId.isValid(id)) {
      customer = await Customer.findById(id);
    } else {
      const cleanId = id.trim().toUpperCase();
      customer = await Customer.findOne({
        $or: [{ customerCode: cleanId }, { niltoneCode: cleanId }],
      });
    }

    if (!customer) {
      return res.status(404).json({
        success: false,
        message: 'Customer not found',
      });
    }

    const uploadedDocs = [];
    for (const file of files) {
      const uploadResult = await uploadBufferToCloudinary(
        file.buffer,
        file.originalname,
        'niltone/customer-docs'
      );

      const newDoc = {
        originalName: file.originalname,
        fileUrl: uploadResult.secure_url || uploadResult.url,
        fileType: file.mimetype || 'document',
        fileSize: file.size || 0,
        publicId: uploadResult.public_id || '',
        documentType,
        uploadedAt: new Date(),
        uploadedBy: req.user ? req.user._id : null,
      };

      customer.documents.push(newDoc);
      uploadedDocs.push(newDoc);
    }

    customer.updatedBy = req.user ? req.user._id : null;
    await customer.save();

    return res.status(200).json({
      success: true,
      message: `${uploadedDocs.length} document(s) uploaded successfully`,
      documentsCount: customer.documents.length,
      data: customer.documents,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Convert an existing CRM Lead into a Customer record
 * @route   POST /api/customers/from-lead/:leadId
 * @access  Private
 */
const convertLeadToCustomer = async (req, res, next) => {
  try {
    const { leadId } = req.params;

    if (!mongoose.Types.ObjectId.isValid(leadId)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid lead ID format',
      });
    }

    const lead = await LeadCustomer.findById(leadId);
    if (!lead) {
      return res.status(404).json({
        success: false,
        message: 'CRM Lead not found',
      });
    }

    // Check if customer already exists for this lead
    const existing = await Customer.findOne({ leadId, isDeleted: false });
    if (existing) {
      return res.status(200).json({
        success: true,
        message: `Customer already exists for this CRM Lead: ${existing.customerCode}`,
        data: existing,
      });
    }

    const companyName = (req.body.companyName || lead.companyName || '').trim();
    const customerName = (req.body.customerName || req.body.tradeName || companyName || lead.companyName || '').trim();

    // Primary contact person mapping
    const contactName = (req.body.contactName || (lead.contactPersons && lead.contactPersons[0]?.name) || lead.contactPerson || companyName).trim();
    const contactMobile = (req.body.contactMobile || req.body.mobile || (lead.contactPersons && lead.contactPersons[0]?.mobile) || lead.mobile || '0000000000').trim();
    const contactEmail = (req.body.contactEmail || req.body.email || (lead.contactPersons && lead.contactPersons[0]?.email) || lead.email || '').trim();
    const contactDesignation = (req.body.contactDesignation || req.body.designation || (lead.contactPersons && lead.contactPersons[0]?.designation) || 'Procurement Head').trim();

    const formattedContacts = [
      {
        name: contactName,
        mobile: contactMobile,
        email: contactEmail,
        designation: contactDesignation,
        isPrimary: true,
      }
    ];

    if (Array.isArray(lead.contactPersons) && lead.contactPersons.length > 1) {
      lead.contactPersons.slice(1).forEach((cp) => {
        formattedContacts.push({
          name: cp.name,
          mobile: cp.mobile || contactMobile,
          email: cp.email || '',
          designation: cp.designation || '',
          isPrimary: false,
        });
      });
    }

    const customerCode = await Customer.generateNextCustomerCode();
    const finalNiltoneCode = req.body.niltoneCode && req.body.niltoneCode.trim()
      ? req.body.niltoneCode.trim().toUpperCase()
      : Customer.deriveNiltoneCode(customerCode);

    // GST & PAN details
    const gstNumber = (req.body.gstNumber || req.body.gstDetails?.gstNumber || '').trim().toUpperCase();
    let panNumber = (req.body.panNumber || req.body.gstDetails?.panNumber || '').trim().toUpperCase();
    if (!panNumber && gstNumber.length === 15) {
      panNumber = gstNumber.substring(2, 12);
    }

    const state = (req.body.state || 'Gujarat').trim();
    const gstDetails = {
      gstNumber,
      panNumber,
      legalName: companyName,
      tradeName: customerName,
      gstStatus: gstNumber ? 'Active' : 'Unregistered',
      registeredState: state,
      stateCode: gstNumber ? gstNumber.substring(0, 2) : '',
    };

    const city = (req.body.city || lead.city || 'Ahmedabad').trim();
    const addressLine1 = (req.body.addressLine1 || lead.areaName || lead.area || '').trim();
    const pincode = (req.body.pincode || '').trim();
    const country = (req.body.country || lead.country || 'India').trim();
    const category = req.body.category || 'Corporate';
    const paymentTerms = req.body.paymentTerms || 'Net 30';
    const customerRequirements = req.body.customerRequirements || req.body.productRequirement || lead.productRequirement || '';

    const customer = await Customer.create({
      customerCode,
      niltoneCode: finalNiltoneCode,
      customerName,
      companyName,
      contactPersons: formattedContacts,
      gstDetails,
      billingAddress: {
        addressLine1,
        city,
        state,
        country,
        pincode,
      },
      deliveryAddress: {
        sameAsBilling: true,
        addressLine1,
        city,
        state,
        country,
        pincode,
      },
      category,
      categoryCode: req.body.categoryCode !== undefined ? String(req.body.categoryCode).trim() : '',
      customerRequirements,
      paymentTerms,
      status: 'Active',
      originatingLeadId: lead._id,
      leadId: lead._id,
      createdBy: req.user ? req.user._id : null,
      updatedBy: req.user ? req.user._id : null,
    });

    // Update lead stage to Converted and status to Won
    lead.convertedCustomerId = customer._id;
    lead.isConverted = true;
    if (!lead.stage || lead.stage.toLowerCase().trim() === 'converted') {
      lead.stage = 'Qualified';
    }
    lead.status = 'Won';
    if (companyName) lead.companyName = companyName;
    if (contactName) {
      lead.contactPersons = formattedContacts;
      lead.mobile = contactMobile;
      if (contactEmail) lead.email = contactEmail;
    }
    if (city) lead.city = city;
    if (customerRequirements) lead.productRequirement = customerRequirements;
    await lead.save();

    await customer.populate([
      { path: 'createdBy', select: 'name email role' },
      { path: 'leadId', select: 'companyName customerId stage status' },
    ]);

    return res.status(201).json({
      success: true,
      message: `Lead '${lead.companyName}' successfully converted to Customer '${customer.customerCode}'`,
      data: customer,
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  createCustomer,
  getCustomers,
  getCustomerById,
  updateCustomer,
  updateCustomerStatus,
  deleteCustomer,
  uploadCustomerDocument,
  convertLeadToCustomer,
};
