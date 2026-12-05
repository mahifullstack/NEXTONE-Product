const { Invoice, INVOICE_STATUSES } = require('../../models/crm/Invoice');
const { Order } = require('../../models/crm/Order');
const { LeadCustomer } = require('../../models/crm/LeadCustomer');
const { logCustomerHistory } = require('../../services/crm/customerHistoryService');

/**
 * @desc    Generate an Invoice for an Order (Allowed ONLY after Material Dispatch)
 * @route   POST /api/crm/invoices or /api/invoices or /api/payments
 * @access  Private
 */
const generateInvoice = async (req, res, next) => {
  try {
    const {
      order_id,
      due_date,
      total_amount,
    } = req.body;

    if (!order_id) {
      return res.status(400).json({
        success: false,
        message: 'Order ID is required to generate invoice',
      });
    }

    const order = await Order.findById(order_id);
    if (!order) {
      return res.status(404).json({
        success: false,
        message: 'Order not found',
      });
    }

    // Spec rule: Invoice is generated ONLY AFTER Material Dispatch
    if (order.status !== 'Dispatched' && order.production_status !== 'Dispatched') {
      return res.status(400).json({
        success: false,
        message: `Business Rule Violation: Invoice can be generated ONLY after Material Dispatch. Current Order status is '${order.status}' and production status is '${order.production_status}'`,
      });
    }

    // Auto-fetch payment terms from the Order
    const paymentTerms = order.payment_terms || 'Net 30 Days';

    // Calculate due date if not provided (default 30 days from dispatch)
    let calculatedDueDate = due_date;
    if (!calculatedDueDate) {
      calculatedDueDate = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000);
    }

    const invoiceTotal = total_amount !== undefined ? Number(total_amount) : order.amount;

    const invoice = new Invoice({
      order_id: order._id,
      customer_id: order.customer_id,
      total_amount: invoiceTotal,
      paid_amount: 0,
      pending_amount: invoiceTotal,
      due_date: new Date(calculatedDueDate),
      payment_terms: paymentTerms, // Auto-fetched from Order per Section 7
      status: 'Pending',
      created_by: req.user._id,
    });

    await invoice.save();

    // Mark invoice_generated on Order
    order.invoice_generated = true;
    await order.save();

    // Advance customer stage to Payment Collection
    const customer = await LeadCustomer.findById(order.customer_id);
    if (customer) {
      try {
        customer.stage = 'Payment Collection';
        if (!Array.isArray(customer.statusHistory)) {
          customer.statusHistory = [];
        }
        customer.statusHistory.push({
          stage: 'Payment Collection',
          changedBy: req.user._id,
          timestamp: new Date(),
          remark: `Invoice ${invoice.invoice_no} generated. Payment Collection initiated.`,
        });
        await customer.save();
      } catch (custErr) {
        console.warn('invoicePayment customer statusHistory warning:', custErr?.message);
      }
    }

    await logCustomerHistory({
      customer_id: order.customer_id,
      order_id: order._id,
      action_type: 'INVOICE_GENERATED',
      title: `Invoice Generated (${invoice.invoice_no})`,
      description: `Invoice generated for ₹${invoiceTotal}. Due: ${new Date(calculatedDueDate).toLocaleDateString()}. Terms: ${paymentTerms}`,
      entity_type: 'Invoice',
      entity_id: invoice._id,
      performed_by: req.user._id,
    });

    return res.status(201).json({
      success: true,
      message: 'Invoice generated successfully post-dispatch',
      data: invoice,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Get all invoices
 * @route   GET /api/crm/invoices or /api/invoices
 */
const getInvoices = async (req, res, next) => {
  try {
    const { customer_id, order_id, status } = req.query;
    const filter = {};

    if (customer_id) filter.customer_id = customer_id;
    if (order_id) filter.order_id = order_id;
    if (status) filter.status = status;

    const invoices = await Invoice.find(filter)
      .populate('customer_id', 'companyName mobile customerId city')
      .populate('order_id', 'order_id amount payment_terms status')
      .populate('created_by', 'name email')
      .sort({ createdAt: -1 });

    return res.status(200).json({
      success: true,
      count: invoices.length,
      data: invoices,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Get single invoice by ID
 * @route   GET /api/crm/invoices/:id or /api/invoices/:id
 */
const getInvoiceById = async (req, res, next) => {
  try {
    const invoice = await Invoice.findById(req.params.id)
      .populate('customer_id')
      .populate('order_id')
      .populate('created_by', 'name email');

    if (!invoice) {
      return res.status(404).json({
        success: false,
        message: 'Invoice not found',
      });
    }

    return res.status(200).json({
      success: true,
      data: invoice,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Record Payment Collection Transaction
 * @route   POST /api/crm/payments/:id/collect or /api/payments/:id/transactions or /api/payments/:id/collect
 * @access  Private (view_payments / collect)
 */
const collectPayment = async (req, res, next) => {
  try {
    const { id } = req.params;
    const {
      amount,
      amount_received,
      payment_date,
      payment_mode = 'Bank Transfer',
      reference_no = '',
      note = '',
      remarks = '',
    } = req.body;

    const actualAmount = amount !== undefined ? amount : amount_received;
    const actualNote = note || remarks || '';

    if (!actualAmount || Number(actualAmount) <= 0) {
      return res.status(400).json({
        success: false,
        message: 'Valid positive payment amount is required',
      });
    }

    const invoice = await Invoice.findById(id);
    if (!invoice) {
      return res.status(404).json({
        success: false,
        message: 'Invoice / Payment record not found',
      });
    }

    const paymentAmount = Number(actualAmount);
    const transaction_id = `TXN-${Date.now().toString().slice(-6)}-${Math.floor(1000 + Math.random() * 9000)}`;

    invoice.transactions.push({
      transaction_id,
      amount: paymentAmount,
      payment_date: payment_date ? new Date(payment_date) : new Date(),
      payment_mode,
      reference_no,
      note: actualNote,
      received_by: req.user._id,
    });

    invoice.paid_amount += paymentAmount;
    invoice.pending_amount = Math.max(0, invoice.total_amount - invoice.paid_amount);

    if (invoice.paid_amount >= invoice.total_amount) {
      invoice.status = 'Paid';
    } else {
      invoice.status = 'Partially Paid';
    }

    await invoice.save();

    await logCustomerHistory({
      customer_id: invoice.customer_id,
      order_id: invoice.order_id,
      action_type: 'PAYMENT_COLLECTED',
      title: `Payment Collected (₹${paymentAmount})`,
      description: `Payment received via ${payment_mode}. Ref: ${reference_no || 'None'}. Pending balance: ₹${invoice.pending_amount}`,
      entity_type: 'Payment',
      entity_id: invoice._id,
      performed_by: req.user._id,
    });

    return res.status(200).json({
      success: true,
      message: `Payment of ₹${paymentAmount} collected successfully. Status: ${invoice.status}`,
      data: invoice,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Payment Collection Screen summary (Select customer -> Auto-display payment terms)
 * @route   GET /api/crm/payments or /api/payments
 */
const getPaymentCollectionScreen = async (req, res, next) => {
  try {
    const { customer_id } = req.query;
    const filter = {};
    if (customer_id) filter.customer_id = customer_id;

    const invoices = await Invoice.find(filter)
      .populate('customer_id', 'companyName mobile customerId stage')
      .populate('order_id', 'order_id amount payment_terms expected_delivery_date')
      .sort({ createdAt: -1 });

    const totalInvoiced = invoices.reduce((sum, inv) => sum + inv.total_amount, 0);
    const totalCollected = invoices.reduce((sum, inv) => sum + inv.paid_amount, 0);
    const totalPending = invoices.reduce((sum, inv) => sum + inv.pending_amount, 0);

    return res.status(200).json({
      success: true,
      summary: {
        totalInvoiced,
        totalCollected,
        totalPending,
        count: invoices.length,
      },
      data: invoices,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Update Payment / Invoice record
 * @route   PUT /api/crm/payments/:id or /api/payments/:id or /api/crm/invoices/:id
 * @access  Private
 */
const updateInvoicePayment = async (req, res, next) => {
  try {
    const { id } = req.params;
    const {
      total_amount,
      totalAmount,
      paid_amount,
      paidAmount,
      due_date,
      dueDate,
      payment_terms,
      paymentTerms,
      status,
      remarks,
      notes,
      payment_mode,
      paymentMode,
      reference_no,
      referenceNumber,
    } = req.body;

    let invoice = await Invoice.findById(id);
    if (!invoice) {
      invoice = await Invoice.findOne({ $or: [{ invoice_no: id }, { invoiceNumber: id }] });
    }

    if (!invoice) {
      return res.status(404).json({
        success: false,
        message: 'Payment invoice record not found',
      });
    }

    if (total_amount !== undefined || totalAmount !== undefined) {
      invoice.total_amount = Number(total_amount !== undefined ? total_amount : totalAmount);
    }

    if (paid_amount !== undefined || paidAmount !== undefined) {
      invoice.paid_amount = Number(paid_amount !== undefined ? paid_amount : paidAmount);
    }

    if (due_date || dueDate) {
      invoice.due_date = new Date(due_date || dueDate);
    }

    if (payment_terms || paymentTerms) {
      invoice.payment_terms = payment_terms || paymentTerms;
    }

    // Recalculate pending amount
    invoice.pending_amount = Math.max(0, invoice.total_amount - invoice.paid_amount);

    if (status) {
      invoice.status = status;
    } else {
      if (invoice.paid_amount >= invoice.total_amount && invoice.total_amount > 0) {
        invoice.status = 'Paid';
      } else if (invoice.paid_amount > 0) {
        invoice.status = 'Partially Paid';
      } else if (invoice.due_date && new Date(invoice.due_date) < new Date()) {
        invoice.status = 'Overdue';
      } else {
        invoice.status = 'Pending';
      }
    }

    // Add optional transaction entry if requested
    if (req.body.recordTransaction && (paid_amount || paidAmount)) {
      invoice.transactions.push({
        transaction_id: `TXN-${Date.now().toString().slice(-6)}-${Math.floor(1000 + Math.random() * 9000)}`,
        amount: Number(paid_amount || paidAmount),
        payment_date: req.body.payment_date ? new Date(req.body.payment_date) : new Date(),
        payment_mode: payment_mode || paymentMode || 'Bank Transfer',
        reference_no: reference_no || referenceNumber || '',
        note: remarks || notes || 'Payment updated',
        received_by: req.user?._id || invoice.created_by,
      });
    }

    await invoice.save();

    // Populate for clean response
    const populated = await Invoice.findById(invoice._id)
      .populate('customer_id', 'companyName mobile customerId city')
      .populate('order_id', 'order_id amount payment_terms status');

    // Sync order advance / pending if order exists
    if (invoice.order_id) {
      try {
        const order = await Order.findById(invoice.order_id);
        if (order) {
          order.advancePaid = invoice.paid_amount;
          order.pendingBalance = invoice.pending_amount;
          await order.save();
        }
      } catch (ordErr) {
        console.warn('Syncing order balance failed:', ordErr);
      }
    }

    await logCustomerHistory({
      customer_id: invoice.customer_id,
      order_id: invoice.order_id,
      action_type: 'PAYMENT_UPDATED',
      title: `Payment Record Updated (${invoice.invoice_no})`,
      description: `Updated total: ₹${invoice.total_amount}, paid: ₹${invoice.paid_amount}, pending: ₹${invoice.pending_amount}. Status: ${invoice.status}`,
      entity_type: 'Invoice',
      entity_id: invoice._id,
      performed_by: req.user?._id,
    });

    return res.status(200).json({
      success: true,
      message: 'Payment record updated successfully',
      data: populated || invoice,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Delete Payment / Invoice record
 * @route   DELETE /api/crm/payments/:id or /api/payments/:id or /api/crm/invoices/:id
 * @access  Private
 */
const deleteInvoicePayment = async (req, res, next) => {
  try {
    const { id } = req.params;

    let invoice = await Invoice.findById(id);
    if (!invoice) {
      invoice = await Invoice.findOne({ $or: [{ invoice_no: id }, { invoiceNumber: id }] });
    }

    if (!invoice) {
      return res.status(404).json({
        success: false,
        message: 'Payment invoice record not found',
      });
    }

    const orderId = invoice.order_id;
    const customerId = invoice.customer_id;
    const invoiceNo = invoice.invoice_no || invoice._id;

    await Invoice.findByIdAndDelete(invoice._id);

    // If order is linked, check if any remaining invoices exist
    if (orderId) {
      try {
        const remainingInvoices = await Invoice.countDocuments({ order_id: orderId });
        if (remainingInvoices === 0) {
          const order = await Order.findById(orderId);
          if (order) {
            order.invoice_generated = false;
            await order.save();
          }
        }
      } catch (ordErr) {
        console.warn('Resetting order invoice_generated flag failed:', ordErr);
      }
    }

    await logCustomerHistory({
      customer_id: customerId,
      order_id: orderId,
      action_type: 'PAYMENT_DELETED',
      title: `Payment Record Deleted (${invoiceNo})`,
      description: `Invoice / Payment record ${invoiceNo} was deleted.`,
      entity_type: 'Invoice',
      entity_id: invoice._id,
      performed_by: req.user?._id,
    });

    return res.status(200).json({
      success: true,
      message: 'Payment record deleted successfully',
      deletedId: id,
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  generateInvoice,
  getInvoices,
  getInvoiceById,
  collectPayment,
  getPaymentCollectionScreen,
  updateInvoicePayment,
  deleteInvoicePayment,
};
