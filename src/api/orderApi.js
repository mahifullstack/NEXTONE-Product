import crmApiClient from './axios.js';

// Helper to normalize ERP Sales Order document
export const normalizeSalesOrder = (so) => {
  const stageRaw = String(so.productionStatus || so.production_status || '').toUpperCase();
  let prodStage = 'In Production';
  if (stageRaw.includes('PROGRESS') || stageRaw === 'IN_PRODUCTION' || stageRaw === 'IN PRODUCTION') prodStage = 'In Production';
  else if (stageRaw.includes('QC') || stageRaw === 'QUALITY CHECK') prodStage = 'Quality Check';
  else if (stageRaw.includes('READY')) prodStage = 'Ready for Dispatch';
  else if (stageRaw.includes('COMPLETED') || stageRaw === 'DISPATCHED') prodStage = 'Dispatched';
  else if (stageRaw === 'NOT_STARTED' || stageRaw === 'PENDING') prodStage = 'Pending';
  else prodStage = so.productionStatus || 'In Production';

  const stRaw = String(so.status || '').toUpperCase();
  let displayStatus = 'Confirmed';
  if (stRaw === 'CONFIRMED' || stRaw === 'APPROVED' || stRaw === 'RELEASED') displayStatus = 'Confirmed';
  else if (stRaw === 'MATERIAL_RECEIVED') displayStatus = 'Material Received';
  else if (stRaw === 'IN_PRODUCTION') displayStatus = 'In Production';
  else if (stRaw === 'READY_FOR_RECEIVING') displayStatus = 'Ready for Receiving';
  else if (stRaw === 'BILLED') displayStatus = 'Billed';
  else if (stRaw === 'CLOSED') displayStatus = 'Closed';
  else if (stRaw === 'DISPATCHED' || stRaw === 'DELIVERED') displayStatus = 'Dispatched';
  else if (stRaw === 'CANCELLED' || stRaw === 'REJECTED') displayStatus = 'Cancelled';
  else if (stRaw === 'DRAFT') displayStatus = 'Draft';
  else if (stRaw === 'PENDING_APPROVAL') displayStatus = 'Pending Approval';
  else displayStatus = so.status || 'Confirmed';

  const resolveItemColours = (it, fallbackIdx = 0) => {
    let cust = (it.customerColourCode || it.customerColorCode || '').trim();
    let nil = (it.niltoneColourCode || it.niltoneColorCode || '').trim();
    const rawCc = (it.colourCode || it.colorCode || '').trim();

    if (!cust && rawCc) {
      if (rawCc.toUpperCase().startsWith('NIC.') || /^\d+$/.test(rawCc)) {
        cust = rawCc.startsWith('NIC.') ? rawCc : `NIC.${rawCc}`;
      } else if (!nil) {
        nil = rawCc;
      }
    }

    if (nil && nil.toUpperCase().startsWith('NIC.')) {
      if (!cust) cust = nil;
      nil = '';
    }

    const matchCust = (cust || '').match(/NIC\.?(\d+)/i);
    if (matchCust && matchCust[1]) {
      const parsed = parseInt(matchCust[1], 10);
      const num = parsed >= 1000 ? parsed - 1000 : parsed;
      if (!cust.startsWith('NIC.')) cust = `NIC.${1000 + num}`;
      if (!nil) nil = `NILTONE${num}`;
    }

    const matchNil = (nil || '').match(/NILTONE?(\d+)/i);
    if (matchNil && matchNil[1] && !cust) {
      const num = parseInt(matchNil[1], 10);
      cust = `NIC.${1000 + num}`;
    }

    return { customerColourCode: cust, niltoneColourCode: nil };
  };

  const prodItems = Array.isArray(so.items) && so.items.length > 0
    ? so.items.map((it, idx) => {
        const colours = resolveItemColours(it, idx);
        return {
          product: it.product || it.productOrService || so.item || 'Powder Coating Service',
          productOrService: it.product || it.productOrService || so.item || 'Powder Coating Service',
          quantity: Number(it.quantity || it.qty || so.qty || 1),
          rate: Number(it.rate || so.rate || 0),
          amount: Number(it.amount || it.total || so.totalOrderValue || so.grandTotal || 0),
          uom: it.uom || it.unit || so.uom || 'PCS',
          unit: it.unit || it.uom || so.uom || 'PCS',
          customerColourCode: colours.customerColourCode,
          niltoneColourCode: colours.niltoneColourCode,
          colourCode: colours.niltoneColourCode || colours.customerColourCode || '',
          sizeMm: it.sizeMm || it.sizeMM || so.sizeMM || ''
        };
      })
    : (() => {
        const colours = resolveItemColours(so, 0);
        return [{
          product: so.item || 'Powder Coating Service',
          productOrService: so.item || 'Powder Coating Service',
          quantity: Number(so.qty || 1),
          rate: Number(so.rate || 0),
          amount: Number(so.totalOrderValue || so.grandTotal || 0),
          uom: so.uom || 'PCS',
          unit: so.uom || 'PCS',
          customerColourCode: colours.customerColourCode,
          niltoneColourCode: colours.niltoneColourCode,
          colourCode: colours.niltoneColourCode || colours.customerColourCode || '',
          sizeMm: so.sizeMM || ''
        }];
      })();

  const finalAmount = Number(so.grandTotal || so.totalOrderValue || so.amount || (prodItems[0]?.amount) || 0);

  const isValidCustName = (str) => typeof str === 'string' && str.trim() && str.trim() !== 'Customer Account';

  let foundCustomerName = '';
  if (isValidCustName(so.company_name)) foundCustomerName = so.company_name;
  else if (isValidCustName(so.customer_name)) foundCustomerName = so.customer_name;
  else if (isValidCustName(so.companyName)) foundCustomerName = so.companyName;
  else if (isValidCustName(so.customerName)) foundCustomerName = so.customerName;
  else if (so.customer && typeof so.customer === 'object') {
    const cName = so.customer.companyName || so.customer.customerName || so.customer.name || so.customer.company || so.customer.company_name;
    if (isValidCustName(cName)) foundCustomerName = cName;
  }
  else if (so.customer_id && typeof so.customer_id === 'object') {
    const cName = so.customer_id.companyName || so.customer_id.customerName || so.customer_id.name || so.customer_id.company || so.customer_id.company_name;
    if (isValidCustName(cName)) foundCustomerName = cName;
  }
  else if (isValidCustName(so.company)) foundCustomerName = so.company;
  else if (isValidCustName(so.customer) && !so.customer.match(/^[0-9a-fA-F]{24}$/)) foundCustomerName = so.customer;
  else if (so.quotation && typeof so.quotation === 'object') {
    const qName = so.quotation.customerName || so.quotation.companyName || so.quotation.company_name || so.quotation.customer || so.quotation.company;
    if (isValidCustName(qName)) foundCustomerName = qName;
  }

  const finalCustomerName = foundCustomerName || 'Customer Account';

  return {
    _id: so._id,
    id: so._id,
    crmOrderId: so.crmOrderId || null,
    crmOrderNumber: so.crmOrderNumber || null,
    order_id: so.orderNumber || so.crmOrderNumber || (so._id ? `SO-${String(so._id).slice(-5).toUpperCase()}` : 'SO'),
    orderNumber: so.orderNumber || so.order_id,
    customer_id: so.customer || so.customerCode || so.leadId,
    customerName: finalCustomerName,
    companyName: finalCustomerName,
    company: finalCustomerName,
    customer: finalCustomerName,
    amount: finalAmount,
    totalAmount: finalAmount,
    status: displayStatus,
    rawStatus: so.status,
    production_stage: prodStage,
    production_status: prodStage,
    productionStatus: prodStage,
    priority: so.priority === 'HIGH' ? 'High' : (so.priority === 'URGENT' ? 'Urgent / Critical' : (so.priority === 'LOW' ? 'Low' : 'Normal')),
    order_date: so.orderDate || so.createdAt,
    expected_delivery_date: so.expectedDeliveryDate,
    payment_terms: so.paymentTerms || 'Standard Terms',
    advancePaid: Number(so.advanceAmount || 0),
    advanceRequired: Boolean(so.advanceRequired),
    advancePercentage: Number(so.advancePercent || 0),
    quotationNumber: so.quotationNumber,
    converted_from_quotation_id: so.quotation?._id || so.quotation || null,
    products: prodItems,
    items: prodItems,
    materialCategory: so.materialCategory || 'WITH_PRETREATMENT',
    notes: so.customerRequirements || so.specialInstructions || '',
    technicalParams: so.technicalParams || null,
    qcParams: so.qcParams || null,
    isSpecsConfirmed: Boolean(so.isSpecsConfirmed || so.is_specs_confirmed),
    customerPoNumber: so.customerPoNumber || so.poNumber || '',
    customerPoDate: so.customerPoDate || so.poDate || null,
    customerRequirements: so.customerRequirements || '',
    specialInstructions: so.specialInstructions || '',
    isHandedOverToErp: true,
    erp_synced: true,
  };
};

export const orderApi = {
  /**
   * 1. GET /api/sales-orders (ERP Sales Management only)
   */
  getSalesOrders: async (params = {}) => {
    try {
      const res = await crmApiClient.get('/sales-orders', { params });
      const rawList = Array.isArray(res?.data?.data)
        ? res.data.data
        : Array.isArray(res?.data)
          ? res.data
          : Array.isArray(res?.salesOrders)
            ? res.salesOrders
            : [];

      const normalized = rawList.map(normalizeSalesOrder);
      return {
        success: true,
        data: normalized,
        count: normalized.length,
        total: normalized.length
      };
    } catch (err) {
      throw err.response?.data || err;
    }
  },

  /**
   * 1b. GET /api/crm/orders (CRM Customer Orders only)
   */
  getCrmOrders: async (params = {}) => {
    try {
      const res = await crmApiClient.get('/crm/orders', { params });
      const rawList = Array.isArray(res?.data?.data)
        ? res.data.data
        : Array.isArray(res?.data)
          ? res.data
          : Array.isArray(res?.orders)
            ? res.orders
            : [];

      const normalized = rawList.map(normalizeSalesOrder);
      return {
        success: true,
        data: normalized,
        count: normalized.length,
        total: normalized.length
      };
    } catch (err) {
      throw err.response?.data || err;
    }
  },

  /**
   * Legacy alias: defaults to ERP Sales Orders
   */
  getAll: async (params = {}) => {
    return orderApi.getSalesOrders(params);
  },

  /**
   * 2a. GET /api/sales-orders/{id} (ERP Sales Order by ID)
   */
  getSalesOrderById: async (id) => {
    try {
      if (!id) return null;
      const res = await crmApiClient.get(`/sales-orders/${id}`);
      return res.data?.data || res.data;
    } catch (err) {
      throw err.response?.data || err;
    }
  },

  /**
   * 2b. GET /api/crm/orders/{id} (CRM Customer Order by ID)
   */
  getCrmOrderById: async (id) => {
    try {
      if (!id) return null;
      const res = await crmApiClient.get(`/crm/orders/${id}`);
      return res.data?.data || res.data?.order || res.data;
    } catch (err) {
      throw err.response?.data || err;
    }
  },

  /**
   * 2c. GET /api/crm/orders/{id} or /api/sales-orders/{id}
   */
  getById: async (id) => {
    try {
      if (!id) return null;
      const isSalesOrderPattern = typeof id === 'string' && (id.startsWith('SO-') || id.includes('SO-BILL'));

      const endpoints = isSalesOrderPattern
        ? [
            `/sales-orders/${id}`,
            `/crm/orders/${id}`,
            `/crm/sales-orders/${id}`,
            `/orders/${id}`,
          ]
        : [
            `/crm/orders/${id}`,
            `/sales-orders/${id}`,
            `/crm/sales-orders/${id}`,
            `/orders/${id}`,
          ];

      for (const ep of endpoints) {
        try {
          const res = await crmApiClient.get(ep);
          if (res.data?.success !== false && (res.data?.data || res.data?.order || res.data)) {
            return res.data?.data || res.data?.order || res.data;
          }
        } catch (e) {
          if (e.response?.status === 404 || e.response?.status === 405) continue;
          throw e;
        }
      }
      return null;
    } catch (err) {
      throw err.response?.data || err;
    }
  },

  /**
   * 3a. POST /api/crm/orders (Create CRM Order)
   */
  createCrmOrder: async (orderData) => {
    try {
      const rawQuoteId = orderData.converted_from_quotation_id || orderData.quotationId || orderData.quotation_id;
      const rawCustomerId = orderData.customer_id || orderData.customerId || orderData.lead_id || orderData.leadId;
      const rawItems = orderData.products || orderData.items || orderData.lineItems || [];
      const normalizedProducts = rawItems.map((item, idx) => ({
        product: (item.product || item.productOrService || item.name || `Product ${idx + 1}`).toString().trim(),
        description: item.description || '',
        quantity: Math.max(0.0001, Number(item.quantity || item.qty || 1)),
        rate: Math.max(0, Number(item.rate || item.unitPrice || item.price || 0)),
        amount: Number(item.amount || ((item.quantity || 1) * (item.rate || 0))),
        uom: (item.uom || item.unit || 'PCS').toString().toUpperCase().trim(),
        unit: (item.unit || item.uom || 'PCS').toString().toUpperCase().trim(),
        customerColourCode: item.customerColourCode || '',
        niltoneColourCode: item.niltoneColourCode || item.colourCode || '',
        colourCode: item.niltoneColourCode || item.colourCode || '',
        sizeMm: String(item.sizeMm || item.sizeMM || '')
      }));

      const finalAmount = orderData.amount !== undefined && orderData.amount !== null && !isNaN(orderData.amount)
        ? Number(orderData.amount)
        : normalizedProducts.reduce((sum, it) => sum + (Number(it.amount) || 0), 0);

      const payload = {
        customer_id: rawCustomerId,
        customer_name: orderData.customer || orderData.company || orderData.customerName || '',
        ...(rawQuoteId ? { converted_from_quotation_id: rawQuoteId } : {}),
        products: normalizedProducts,
        items: normalizedProducts,
        amount: finalAmount,
        totalAmount: finalAmount,
        expected_delivery_date: orderData.expected_delivery_date || orderData.expectedDeliveryDate || orderData.deliveryDate,
        payment_terms: (orderData.payment_terms || orderData.paymentTerms || 'Standard Terms').trim(),
        priority: orderData.priority || 'Medium',
        advance_required: Boolean(orderData.advanceRequired ?? orderData.advance_required),
        advance_percentage: Number(orderData.advancePercentage ?? orderData.advance_percentage ?? 0),
        advance_paid: Number(orderData.advancePaid ?? orderData.advance_paid ?? 0),
        responsible_employee: orderData.responsible_employee || orderData.responsibleEmployeeId || undefined,
        notes: (orderData.notes || orderData.remarks || '').trim(),
        status: orderData.status || 'Draft',
        production_status: orderData.production_status || 'Pending'
      };

      const res = await crmApiClient.post('/crm/orders', payload);
      return res.data?.data || res.data;
    } catch (err) {
      throw err.response?.data || err;
    }
  },

  /**
   * 3b. POST /api/sales-orders (Create ERP Sales Order)
   */
  createSalesOrder: async (orderData) => {
    try {
      const rawQuoteId = orderData.quotationId || orderData.converted_from_quotation_id || orderData.quotation_id;
      const isValidCustId = (id) => typeof id === 'string' && /^[0-9a-fA-F]{24}$/.test(id.trim());
      const rawCustomerId = [orderData.customerId, orderData.customer_id, orderData.customer].find(isValidCustId);
      const custName = orderData.customerName || orderData.companyName || orderData.customer_name || (typeof orderData.customer === 'string' && !isValidCustId(orderData.customer) ? orderData.customer : '') || '';
      const rawItems = orderData.products || orderData.items || [];
      const normalizedProducts = rawItems.map((item, idx) => ({
        product: (item.product || item.productOrService || item.name || `Item ${idx + 1}`).toString().trim(),
        description: item.description || '',
        quantity: Math.max(0.0001, Number(item.quantity || item.qty || 1)),
        rate: Math.max(0, Number(item.rate || item.unitPrice || item.price || 0)),
        amount: Number(item.amount || ((item.quantity || 1) * (item.rate || 0))),
        uom: (item.uom || item.unit || 'PCS').toString().toUpperCase().trim(),
        customerColourCode: item.customerColourCode || '',
        niltoneColourCode: item.niltoneColourCode || item.colourCode || '',
        colourCode: item.niltoneColourCode || item.colourCode || '',
        sizeMm: String(item.sizeMm || item.sizeMM || '')
      }));

      const finalAmount = Number(orderData.totalOrderValue || orderData.grandTotal || orderData.amount || 0);
      const soPayload = {
        quotationId: rawQuoteId,
        quotation: rawQuoteId,
        customer: rawCustomerId || undefined,
        customerId: rawCustomerId || undefined,
        customerName: custName,
        companyName: custName,
        customerContactMobile: orderData.customerContactMobile || undefined,
        customerCity: orderData.customerCity || undefined,
        expectedDeliveryDate: orderData.expectedDeliveryDate || orderData.deliveryDate || orderData.expected_delivery_date,
        priority: orderData.priority ? String(orderData.priority).toUpperCase() : 'NORMAL',
        materialCategory: orderData.materialCategory || 'WITH_PRETREATMENT',
        customerPoNumber: orderData.customerPoNumber || '',
        customerPoDate: orderData.customerPoDate || null,
        paymentTerms: orderData.paymentTerms || orderData.payment_terms || 'Standard Terms',
        advanceRequired: Boolean(orderData.advanceRequired),
        advancePercent: Number(orderData.advancePercentage ?? orderData.advancePercent ?? 0),
        advancePercentage: Number(orderData.advancePercentage ?? orderData.advancePercent ?? 0),
        advancePaid: Number(orderData.advancePaid ?? 0),
        customerRequirements: orderData.customerRequirements || '',
        specialInstructions: orderData.specialInstructions || '',
        notes: orderData.notes || '',
        technicalParams: orderData.technicalParams || {},
        qcParams: orderData.qcParams || {},
        isSpecsConfirmed: Boolean(orderData.isSpecsConfirmed),
        items: normalizedProducts,
        products: normalizedProducts,
        item: normalizedProducts[0]?.product || 'Powder Coating Service',
        qty: normalizedProducts.reduce((sum, it) => sum + (Number(it.quantity) || 1), 0),
        rate: normalizedProducts[0]?.rate || 0,
        totalOrderValue: finalAmount,
        grandTotal: finalAmount,
        status: orderData.status || 'CONFIRMED'
      };

      const res = await crmApiClient.post('/sales-orders', soPayload);
      return res.data?.data || res.data;
    } catch (err) {
      throw err.response?.data || err;
    }
  },

  /**
   * 3. Router Create Order
   */
  create: async (orderData) => {
    try {
      const isErpCall = Boolean(orderData.technicalParams || orderData.isSpecsConfirmed || (orderData.quotationId && !orderData.converted_from_quotation_id && !orderData.isCrmOrder));
      if (isErpCall) {
        return await orderApi.createSalesOrder(orderData);
      }
      return await orderApi.createCrmOrder(orderData);
    } catch (err) {
      throw err.response?.data || err;
    }
  },

  /**
   * 4a. PUT /api/crm/orders/{id} (Update CRM Order)
   */
  updateCrmOrder: async (id, orderData) => {
    try {
      if (!id) throw new Error('Order ID is required');

      const rawItems = orderData.products || orderData.items || [];
      const normalizedProducts = rawItems.length > 0
        ? rawItems.map((item, idx) => {
            const prodName = (
              item.product ||
              item.productOrService ||
              item.productName ||
              item.product_name ||
              item.name ||
              item.item ||
              item.description ||
              `Product ${idx + 1}`
            ).toString().trim();

            const qty = Math.max(0.0001, Number(item.quantity || item.qty || 1));
            const rate = Math.max(0, Number(item.rate || item.unitPrice || item.price || 0));
            const amount = item.amount !== undefined && item.amount !== null && !isNaN(item.amount)
              ? Number(item.amount)
              : Math.round(qty * rate * 100) / 100;

            return {
              product: prodName || 'Powder Coating Service',
              description: item.description || '',
              quantity: qty,
              rate: rate,
              amount: amount,
              uom: (item.uom || item.unit || 'PCS').toString().toUpperCase().trim(),
              unit: (item.unit || item.uom || 'PCS').toString().toUpperCase().trim(),
              customerColourCode: item.customerColourCode || '',
              niltoneColourCode: item.niltoneColourCode || item.colourCode || '',
              colourCode: item.niltoneColourCode || item.colourCode || '',
              sizeMm: String(item.sizeMm || item.sizeMM || '')
            };
          })
        : undefined;

      const payload = {
        customer_name: orderData.customer || orderData.company || orderData.customerName,
        customer: orderData.customer || orderData.company || orderData.customerName,
        expected_delivery_date: orderData.expectedDeliveryDate || orderData.deliveryDate || orderData.expected_delivery_date,
        expectedDeliveryDate: orderData.expectedDeliveryDate || orderData.deliveryDate || orderData.expected_delivery_date,
        payment_terms: orderData.paymentTerms || orderData.payment_terms || 'Standard Terms',
        paymentTerms: orderData.paymentTerms || orderData.payment_terms || 'Standard Terms',
        priority: orderData.priority || 'Medium',
        advance_required: Boolean(orderData.advanceRequired ?? orderData.advance_required),
        advanceRequired: Boolean(orderData.advanceRequired ?? orderData.advance_required),
        advance_percentage: Number(orderData.advancePercentage ?? orderData.advance_percentage ?? 0),
        advancePercentage: Number(orderData.advancePercentage ?? orderData.advance_percentage ?? 0),
        advance_paid: Number(orderData.advancePaid ?? orderData.advance_paid ?? 0),
        advancePaid: Number(orderData.advancePaid ?? orderData.advance_paid ?? 0),
        amount: orderData.amount !== undefined ? Number(orderData.amount) : undefined,
        totalAmount: orderData.amount !== undefined ? Number(orderData.amount) : undefined,
        status: orderData.status,
        production_status: orderData.production_status || orderData.productionStatus,
        responsible_employee: orderData.responsible_employee || orderData.responsibleEmployeeId || undefined,
        notes: orderData.notes !== undefined ? orderData.notes : orderData.remarks,
        isSpecsConfirmed: orderData.isSpecsConfirmed,
        technicalParams: orderData.technicalParams,
        qcParams: orderData.qcParams,
        ...(normalizedProducts ? { products: normalizedProducts, items: normalizedProducts } : {})
      };

      try {
        const response = await crmApiClient.put(`/crm/orders/${id}`, payload);
        return response.data?.data || response.data;
      } catch (err) {
        if (err.response?.status === 404 || err.response?.status === 405) {
          const patchRes = await crmApiClient.patch(`/crm/orders/${id}`, payload);
          return patchRes.data?.data || patchRes.data;
        }
        throw err;
      }
    } catch (err) {
      throw err.response?.data || err;
    }
  },

  /**
   * 4b. PUT /api/sales-orders/{id} (Update ERP Sales Order)
   */
  updateSalesOrder: async (id, orderData) => {
    try {
      if (!id) throw new Error('Sales Order ID is required');

      const rawItems = orderData.products || orderData.items || [];
      const normalizedProducts = rawItems.map((item, idx) => {
        const prodName = (
          item.product ||
          item.productOrService ||
          item.productName ||
          item.name ||
          item.item ||
          `Product ${idx + 1}`
        ).toString().trim();

        const qty = Math.max(0.0001, Number(item.quantity || item.qty || 1));
        const rate = Math.max(0, Number(item.rate || item.unitPrice || item.price || 0));
        const amount = item.amount !== undefined && item.amount !== null && !isNaN(item.amount)
          ? Number(item.amount)
          : Math.round(qty * rate * 100) / 100;

        return {
          product: prodName || 'Powder Coating Service',
          description: item.description || '',
          quantity: qty,
          rate: rate,
          amount: amount,
          uom: (item.uom || item.unit || 'PCS').toString().toUpperCase().trim(),
          unit: (item.unit || item.uom || 'PCS').toString().toUpperCase().trim(),
          customerColourCode: item.customerColourCode || '',
          niltoneColourCode: item.niltoneColourCode || item.colourCode || '',
          colourCode: item.niltoneColourCode || item.colourCode || '',
          sizeMm: String(item.sizeMm || item.sizeMM || '')
        };
      });

      const totalAmt = normalizedProducts.reduce((sum, it) => sum + (Number(it.amount) || 0), 0);
      const finalAmount = orderData.amount !== undefined && orderData.amount !== null && !isNaN(orderData.amount)
        ? Number(orderData.amount)
        : totalAmt;

      const soPayload = {
        expectedDeliveryDate: orderData.expectedDeliveryDate || orderData.deliveryDate || orderData.expected_delivery_date,
        priority: orderData.priority ? String(orderData.priority).toUpperCase() : 'NORMAL',
        materialCategory: orderData.materialCategory || 'WITH_PRETREATMENT',
        customerPoNumber: orderData.customerPoNumber || '',
        customerPoDate: orderData.customerPoDate || null,
        paymentTerms: orderData.paymentTerms || orderData.payment_terms || 'Standard Terms',
        advanceRequired: Boolean(orderData.advanceRequired),
        advancePercent: Number(orderData.advancePercentage ?? orderData.advancePercent ?? 0),
        advancePercentage: Number(orderData.advancePercentage ?? orderData.advancePercent ?? 0),
        advancePaid: Number(orderData.advancePaid ?? 0),
        customerRequirements: orderData.customerRequirements || '',
        specialInstructions: orderData.specialInstructions || '',
        notes: orderData.notes || '',
        technicalParams: orderData.technicalParams || {},
        qcParams: orderData.qcParams || {},
        isSpecsConfirmed: orderData.isSpecsConfirmed !== undefined ? Boolean(orderData.isSpecsConfirmed) : true,
        items: normalizedProducts,
        products: normalizedProducts,
        totalOrderValue: finalAmount,
        grandTotal: finalAmount,
        status: orderData.status || 'CONFIRMED',
        productionStatus: orderData.productionStatus || orderData.production_status || 'IN_PRODUCTION'
      };

      const response = await crmApiClient.put(`/sales-orders/${id}`, soPayload);
      return response.data?.data || response.data;
    } catch (err) {
      throw err.response?.data || err;
    }
  },

  /**
   * 4. Router Update Order
   */
  update: async (id, orderData) => {
    const isSalesOrderPattern = typeof id === 'string' && (id.startsWith('SO-') || id.includes('SO-BILL'));
    if (isSalesOrderPattern) {
      return await orderApi.updateSalesOrder(id, orderData);
    }
    return await orderApi.updateCrmOrder(id, orderData);
  },

  /**
   * 5a. DELETE /api/crm/orders/{id}
   */
  deleteCrmOrder: async (id, reason = 'Order deleted by user') => {
    try {
      if (!id) return { success: true };
      const res = await crmApiClient.delete(`/crm/orders/${id}`, { data: { reason } });
      return res.data;
    } catch (err) {
      throw err.response?.data || err;
    }
  },

  /**
   * 5b. DELETE /api/sales-orders/{id}
   */
  deleteSalesOrder: async (id, reason = 'Order deleted by user') => {
    try {
      if (!id) return { success: true };
      const res = await crmApiClient.delete(`/sales-orders/${id}`, { data: { reason } });
      return res.data;
    } catch (err) {
      throw err.response?.data || err;
    }
  },

  /**
   * 5. Router Delete Order
   */
  delete: async (id, reason = 'Order deleted by user') => {
    try {
      if (!id) return { success: true };
      const isSalesOrderPattern = typeof id === 'string' && (id.startsWith('SO-') || id.includes('SO-BILL'));
      if (isSalesOrderPattern) {
        return await orderApi.deleteSalesOrder(id, reason);
      }
      try {
        return await orderApi.deleteCrmOrder(id, reason);
      } catch (err) {
        if (err.response?.status === 404 || err.response?.status === 400) {
          return await orderApi.deleteSalesOrder(id, reason);
        }
        throw err;
      }
    } catch (err) {
      throw err.response?.data || err;
    }
  },

  /**
   * 6a. POST /api/crm/orders/{id}/confirm (CRM Order Confirmation & Handover)
   */
  confirmCrmOrder: async (id, payloadOrRemark) => {
    try {
      if (!id) throw new Error('Order ID is required');
      const data = typeof payloadOrRemark === 'object' && payloadOrRemark !== null
        ? { remark: 'Order confirmed and handed over to ERP Production', ...payloadOrRemark }
        : { remark: String(payloadOrRemark || 'Order confirmed and handed over to ERP Production') };
      const res = await crmApiClient.post(`/crm/orders/${id}/confirm`, data);
      return res.data?.data || res.data;
    } catch (err) {
      throw err.response?.data || err;
    }
  },

  /**
   * 6b. POST /api/sales-orders/{id}/confirm (ERP Sales Order Confirmation)
   */
  confirmSalesOrder: async (id, payloadOrRemark) => {
    try {
      if (!id) throw new Error('Sales Order ID is required');
      const data = typeof payloadOrRemark === 'object' && payloadOrRemark !== null
        ? payloadOrRemark
        : { remark: String(payloadOrRemark || 'Order confirmed with technical & QC parameters') };
      try {
        const res = await crmApiClient.post(`/sales-orders/${id}/confirm`, data);
        return res.data?.data || res.data;
      } catch (postErr) {
        const approveRes = await crmApiClient.patch(`/sales-orders/${id}/approve`, data);
        return approveRes.data?.data || approveRes.data;
      }
    } catch (err) {
      throw err.response?.data || err;
    }
  },

  /**
   * 6. Router Confirm Order
   */
  confirm: async (id, payloadOrRemark = 'Order confirmed') => {
    try {
      if (!id) throw new Error('Order ID is required');
      const isSalesOrderPattern = typeof id === 'string' && (id.startsWith('SO-') || id.includes('SO-BILL'));
      if (isSalesOrderPattern) {
        return await orderApi.confirmSalesOrder(id, payloadOrRemark);
      }
      try {
        return await orderApi.confirmCrmOrder(id, payloadOrRemark);
      } catch (err) {
        if (err.response?.status === 404) {
          return await orderApi.confirmSalesOrder(id, payloadOrRemark);
        }
        throw err;
      }
    } catch (err) {
      throw err.response?.data || err;
    }
  },

  /**
   * 7. PATCH /api/crm/orders/{id}/progress (Update Production Progress)
   * production_status: 'Pending' | 'In Production' | 'Quality Check' | 'Ready for Dispatch' | 'Dispatched'
   */
  updateProgress: async (id, { production_status, notes } = {}) => {
    try {
      if (!id) throw new Error('Order ID is required');
      const payload = {
        production_status,
        productionStatus: production_status,
        productionStage: production_status,
        notes: notes || ''
      };

      const isSalesOrderPattern = typeof id === 'string' && (id.startsWith('SO-') || id.includes('SO-BILL'));

      const endpoints = isSalesOrderPattern
        ? [
            { method: 'put', url: `/crm/sales-orders/${id}` },
            { method: 'patch', url: `/crm/sales-orders/${id}` },
            { method: 'patch', url: `/crm/orders/${id}/progress` },
            { method: 'patch', url: `/orders/${id}/progress` },
          ]
        : [
            { method: 'patch', url: `/crm/orders/${id}/progress` },
            { method: 'patch', url: `/orders/${id}/progress` },
            { method: 'put', url: `/crm/sales-orders/${id}` },
            { method: 'patch', url: `/crm/sales-orders/${id}` },
          ];

      let lastError = null;
      for (const ep of endpoints) {
        try {
          const res = ep.method === 'put'
            ? await crmApiClient.put(ep.url, payload)
            : await crmApiClient.patch(ep.url, payload);
          if (res.data?.success !== false) {
            return res.data?.data || res.data;
          }
        } catch (err) {
          lastError = err;
          if (err.response?.status === 404 || err.response?.status === 405) continue;
          throw err;
        }
      }
      if (lastError) throw lastError.response?.data || lastError;
      return { success: true };
    } catch (err) {
      throw err.response?.data || err;
    }
  },

  /**
   * 8. PATCH /api/orders/{id}/dispatch (Mark Material Dispatched - Unlocks Invoicing)
   */
  dispatch: async (id, dispatchData = {}) => {
    try {
      if (!id) throw new Error('Order ID is required');

      const isSalesOrderPattern = typeof id === 'string' && (id.startsWith('SO-') || id.includes('SO-BILL'));
      const soPayload = {
        status: 'DISPATCHED',
        productionStatus: 'DISPATCHED',
        productionStage: 'DISPATCHED',
        ...dispatchData
      };

      const endpoints = isSalesOrderPattern
        ? [
            { method: 'put', url: `/crm/sales-orders/${id}`, data: soPayload },
            { method: 'patch', url: `/crm/sales-orders/${id}`, data: soPayload },
            { method: 'patch', url: `/orders/${id}/dispatch`, data: dispatchData },
            { method: 'patch', url: `/crm/orders/${id}/dispatch`, data: dispatchData },
          ]
        : [
            { method: 'patch', url: `/orders/${id}/dispatch`, data: dispatchData },
            { method: 'patch', url: `/crm/orders/${id}/dispatch`, data: dispatchData },
            { method: 'put', url: `/crm/sales-orders/${id}`, data: soPayload },
          ];

      let lastError = null;
      for (const ep of endpoints) {
        try {
          const res = ep.method === 'put'
            ? await crmApiClient.put(ep.url, ep.data)
            : await crmApiClient.patch(ep.url, ep.data);
          if (res.data?.success !== false) return res.data?.data || res.data;
        } catch (err) {
          lastError = err;
          if (err.response?.status === 404 || err.response?.status === 405) continue;
          throw err;
        }
      }
      if (lastError) throw lastError.response?.data || lastError;
      return { success: true };
    } catch (err) {
      throw err.response?.data || err;
    }
  },

  /**
   * 9. Alias helper for production status updates
   */
  updateProductionStatus: async (id, status, notes) => {
    return orderApi.updateProgress(id, { production_status: status, notes });
  },

  /**
   * 10. GET /api/sales-orders/summary (Sales Target vs Achieved Summary & Metrics)
   */
  getSummary: async () => {
    try {
      const response = await crmApiClient.get('/sales-orders/summary');
      return response.data?.data || response.data;
    } catch (err) {
      throw err.response?.data || err;
    }
  },

  /**
   * 11. GET /api/sales-orders/pending-for-receiving (Pending for Material Receiving Feed - Module 10)
   */
  getPendingForReceiving: async (params = {}) => {
    try {
      const response = await crmApiClient.get('/sales-orders/pending-for-receiving', { params });
      return response.data?.data || response.data;
    } catch (err) {
      throw err.response?.data || err;
    }
  },

  /**
   * 12. GET /api/sales-orders/export (Export Sales Orders to CSV)
   */
  exportCsv: async (params = {}) => {
    try {
      const response = await crmApiClient.get('/sales-orders/export', {
        params,
        responseType: 'blob',
      });
      return response.data;
    } catch (err) {
      throw err.response?.data || err;
    }
  },

  /**
   * 13. PATCH /api/sales-orders/{id}/approve (Internal Manager Approval & Auto-Release)
   */
  approve: async (id, remark = '') => {
    try {
      const response = await crmApiClient.patch(`/sales-orders/${id}/approve`, { remark });
      return response.data?.data || response.data;
    } catch (err) {
      throw err.response?.data || err;
    }
  },

  /**
   * 14. PATCH /api/sales-orders/{id}/amend (Raise Formal Amendment)
   */
  amend: async (id, payload = {}) => {
    try {
      const response = await crmApiClient.patch(`/sales-orders/${id}/amend`, payload);
      return response.data?.data || response.data;
    } catch (err) {
      throw err.response?.data || err;
    }
  },

  /**
   * 15. PATCH /api/sales-orders/{id}/reject (Reject or Cancel Sales Order)
   */
  reject: async (id, reason = '') => {
    try {
      const response = await crmApiClient.patch(`/sales-orders/${id}/reject`, { reason });
      return response.data?.data || response.data;
    } catch (err) {
      throw err.response?.data || err;
    }
  },

  /**
   * 16. GET /api/sales-orders/{id}/history (Get Chronological Order History)
   */
  getHistory: async (id) => {
    try {
      const response = await crmApiClient.get(`/sales-orders/${id}/history`);
      return response.data?.data || response.data;
    } catch (err) {
      throw err.response?.data || err;
    }
  },

  /**
   * 17. GET /api/sales-orders/{id}/payment-status (Check Advance Payment Status)
   */
  getPaymentStatus: async (id) => {
    try {
      const response = await crmApiClient.get(`/sales-orders/${id}/payment-status`);
      return response.data?.data || response.data;
    } catch (err) {
      throw err.response?.data || err;
    }
  },
};

export default orderApi;
