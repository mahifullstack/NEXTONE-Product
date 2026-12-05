const mongoose = require('mongoose');
const { LeadCustomer } = require('../../models/crm/LeadCustomer');
const Customer = require('../../models/Customer');
const { Quotation } = require('../../models/crm/Quotation');
const { Order } = require('../../models/crm/Order');
const SalesOrder = require('../../models/crm/SalesOrder');
const { FollowUp } = require('../../models/crm/FollowUp');
const { Invoice } = require('../../models/crm/Invoice');
const { SampleRequest } = require('../../models/crm/SampleRequest');
const { Ticket } = require('../../models/crm/Ticket');
const { CustomerHistory } = require('../../models/crm/CustomerHistory');
const { Area } = require('../../models/crm/Area');
const { Communication } = require('../../models/crm/Communication');
const { CrmRolePermission } = require('../../models/crm/CrmRolePermission');
const Department = require('../../models/Department');
const Designation = require('../../models/Designation');
const Holiday = require('../../models/Holiday');
const Notification = require('../../models/Notification');
const TaskSettings = require('../../models/TaskSettings');
const User = require('../../models/User');

/**
 * Helper to safely resolve a valid User ObjectId
 */
const resolveDefaultUserId = async (userRef, reqUserId) => {
  if (reqUserId && mongoose.Types.ObjectId.isValid(reqUserId)) return reqUserId;
  if (userRef && mongoose.Types.ObjectId.isValid(userRef)) return userRef;
  const adminUser = await User.findOne({ $or: [{ role: 'admin' }, { email: /admin/i }] });
  if (adminUser) return adminUser._id;
  const anyUser = await User.findOne();
  if (anyUser) return anyUser._id;
  return new mongoose.Types.ObjectId();
};

/**
 * @desc   Migrate legacy localStorage business records into MongoDB Atlas
 * @route  POST /api/crm/migrate or POST /api/migrate
 * @access Private (Admin / Authenticated User)
 */
exports.migrateLocalStorageData = async (req, res) => {
  const payload = req.body || {};
  const defaultUserId = await resolveDefaultUserId(null, req.user?._id);

  const results = {
    leads: { migrated: 0, updated: 0, skipped: 0, errors: [] },
    quotations: { migrated: 0, updated: 0, skipped: 0, errors: [] },
    orders: { migrated: 0, updated: 0, skipped: 0, errors: [] },
    followups: { migrated: 0, updated: 0, skipped: 0, errors: [] },
    payments: { migrated: 0, updated: 0, skipped: 0, errors: [] },
    samples: { migrated: 0, updated: 0, skipped: 0, errors: [] },
    tickets: { migrated: 0, updated: 0, skipped: 0, errors: [] },
    customer_histories: { migrated: 0, updated: 0, skipped: 0, errors: [] },
    areas: { migrated: 0, updated: 0, skipped: 0, errors: [] },
    communications: { migrated: 0, updated: 0, skipped: 0, errors: [] },
    departments: { migrated: 0, updated: 0, skipped: 0, errors: [] },
    designations: { migrated: 0, updated: 0, skipped: 0, errors: [] },
    holidays: { migrated: 0, updated: 0, skipped: 0, errors: [] },
    notifications: { migrated: 0, updated: 0, skipped: 0, errors: [] },
    permissions: { migrated: 0, updated: 0, skipped: 0, errors: [] },
    settings: { migrated: 0, updated: 0, skipped: 0, errors: [] },
  };

  // 1. Migrate Areas
  if (Array.isArray(payload.areas) && payload.areas.length > 0) {
    for (const item of payload.areas) {
      try {
        const areaName = item.name || item.area_name || item.areaName;
        if (!areaName || typeof areaName !== 'string' || !areaName.trim()) continue;

        const cleanName = areaName.trim();
        const existing = await Area.findOne({ area_name: new RegExp(`^${cleanName.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}$`, 'i') });

        if (existing) {
          if (item.city && !existing.city) existing.city = item.city;
          if (item.state && !existing.state) existing.state = item.state;
          await existing.save();
          results.areas.updated += 1;
        } else {
          await Area.create({
            area_name: cleanName,
            city: item.city || 'Ahmedabad',
            state: item.state || 'Gujarat',
            pincodes: Array.isArray(item.pincodes) ? item.pincodes : (item.pincode ? [item.pincode] : []),
            description: item.description || ''
          });
          results.areas.migrated += 1;
        }
      } catch (err) {
        results.areas.errors.push(err.message);
      }
    }
  }

  // 2. Migrate Leads & Customers
  if (Array.isArray(payload.leads) && payload.leads.length > 0) {
    for (const item of payload.leads) {
      try {
        const compName = item.company || item.companyName || item.customer || item.customerName;
        if (!compName || typeof compName !== 'string' || !compName.trim()) continue;

        const cleanComp = compName.trim();
        const existing = await LeadCustomer.findOne({
          $or: [
            { companyName: new RegExp(`^${cleanComp.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}$`, 'i') },
            ...(item._id && mongoose.Types.ObjectId.isValid(item._id) ? [{ _id: item._id }] : []),
            ...(item.id && mongoose.Types.ObjectId.isValid(item.id) ? [{ _id: item.id }] : []),
          ]
        });

        const contacts = Array.isArray(item.contactPersons) && item.contactPersons.length > 0
          ? item.contactPersons
          : [{
            name: item.contactPerson || item.contactPerson1 || 'Primary Contact',
            mobile: item.mobile || item.phone || '9876543210',
            email: item.email || '',
            isPrimary: true
          }];

        if (existing) {
          if (item.productRequirement && !existing.productRequirement) existing.productRequirement = item.productRequirement;
          if (item.priority) existing.priority = item.priority;
          if (item.stage && item.stage !== 'New Lead') existing.stage = item.stage;
          await existing.save();
          results.leads.updated += 1;
        } else {
          await LeadCustomer.create({
            ...(item._id && mongoose.Types.ObjectId.isValid(item._id) ? { _id: item._id } : {}),
            companyName: cleanComp,
            customerId: item.customerId || item.customerCode || `CUST-${Math.floor(100000 + Math.random() * 900000)}`,
            contactPersons: contacts,
            mobile: item.mobile || item.phone || (contacts[0] ? contacts[0].mobile : '9876543210'),
            email: item.email || (contacts[0] ? contacts[0].email : ''),
            city: item.city || 'Ahmedabad',
            area: item.area || 'West - Gujarat Industrial Belt',
            productRequirement: item.productRequirement || item.requirement || 'Powder Coating Services',
            stage: item.stage || 'New Lead',
            priority: item.priority || 'Medium',
            source: item.source || 'Website',
            sourceDetails: item.sourceDetails || '',
            owner: defaultUserId,
            createdBy: defaultUserId,
            latitude: Number(item.latitude || 23.0225),
            longitude: Number(item.longitude || 72.5714),
            remarks: item.remarks || ''
          });
          results.leads.migrated += 1;
        }
      } catch (err) {
        results.leads.errors.push(err.message);
      }
    }
  }

  // 3. Migrate Quotations
  if (Array.isArray(payload.quotations) && payload.quotations.length > 0) {
    for (const item of payload.quotations) {
      try {
        const qNo = item.quotationNo || item.quotationNumber || item.id;
        if (!qNo) continue;

        const cleanQNo = String(qNo).trim();
        const existing = await Quotation.findOne({
          $or: [
            { quotation_no: cleanQNo },
            { quotationNumber: cleanQNo },
            ...(item._id && mongoose.Types.ObjectId.isValid(item._id) ? [{ _id: item._id }] : []),
          ]
        });

        // Resolve customer reference
        let customerDoc = null;
        if (item.customerId && mongoose.Types.ObjectId.isValid(item.customerId)) {
          customerDoc = await LeadCustomer.findById(item.customerId);
        }
        if (!customerDoc && (item.customer || item.company || item.customerName)) {
          const cName = (item.customer || item.company || item.customerName).trim();
          customerDoc = await LeadCustomer.findOne({ companyName: new RegExp(`^${cName.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}$`, 'i') });
        }

        const itemsList = Array.isArray(item.items) && item.items.length > 0
          ? item.items.map(it => ({
            productOrService: it.product || it.name || it.productOrService || 'Precision Coating Service',
            name: it.name || it.product || it.productOrService || 'Precision Coating Service',
            product: it.product || it.name || it.productOrService || 'Precision Coating Service',
            description: it.description || '',
            quantity: Math.max(0.0001, Number(it.quantity || it.qty || 1)),
            rate: Math.max(0, Number(it.rate || it.unitPrice || 0)),
            uom: (it.uom || it.unit || 'PCS').toUpperCase(),
            unit: (it.unit || it.uom || 'PCS').toUpperCase(),
            discount: Number(it.discount || 0),
            tax_percentage: Number(it.tax || it.taxPercent || 18),
            taxPercent: Number(it.tax || it.taxPercent || 18),
            amount: Number(it.amount || it.total || ((Number(it.quantity || 1)) * (Number(it.rate || 0)))),
            customerColourCode: it.customerColourCode || '',
            niltoneColourCode: it.niltoneColourCode || it.colourCode || '',
            colourCode: it.colourCode || it.niltoneColourCode || '',
            sizeMm: it.sizeMm || it.sizeMM || ''
          }))
          : [{
            productOrService: item.product || 'Precision Powder Coating Service',
            quantity: 1,
            rate: Number(item.grandTotal || item.totalAmount || 0),
            amount: Number(item.grandTotal || item.totalAmount || 0),
            uom: 'PCS'
          }];

        const subtotal = Number(item.subtotal || item.taxableAmount || itemsList.reduce((sum, i) => sum + i.amount, 0));
        const grandTotal = Number(item.grandTotal || item.finalAmount || item.totalAmount || subtotal);

        if (existing) {
          if (!existing.items || existing.items.length === 0) existing.items = itemsList;
          if (item.status && existing.status !== 'APPROVED') existing.status = item.status.toUpperCase();
          await existing.save();
          results.quotations.updated += 1;
        } else {
          await Quotation.create({
            ...(item._id && mongoose.Types.ObjectId.isValid(item._id) ? { _id: item._id } : {}),
            quotation_no: cleanQNo,
            quotationNumber: cleanQNo,
            customerId: customerDoc ? customerDoc._id : undefined,
            customer_id: customerDoc ? customerDoc._id : undefined,
            customerName: item.customer || item.company || customerDoc?.companyName || 'Customer Account',
            companyName: item.company || item.customer || customerDoc?.companyName || 'Customer Account',
            contactPerson: item.contactPerson || customerDoc?.contactPersons?.[0]?.name || '',
            phone: item.phone || item.mobile || customerDoc?.mobile || '',
            email: item.email || customerDoc?.email || '',
            items: itemsList,
            subTotal: subtotal,
            subtotal: subtotal,
            taxTotal: Number(item.tax || item.taxAmount || 0),
            taxAmount: Number(item.tax || item.taxAmount || 0),
            grandTotal,
            totalAmount: grandTotal,
            finalAmount: grandTotal,
            status: (item.status || 'DRAFT').toUpperCase(),
            revisionNumber: Number(item.version || item.revisionNumber || 1),
            termsAndConditions: item.terms || item.termsAndConditions || 'Standard 30% Advance, 70% before dispatch',
            notes: item.notes || item.remarks || '',
            createdBy: defaultUserId,
            validUntil: item.validUntil ? new Date(item.validUntil) : new Date(Date.now() + 15 * 86400000),
            quotationDate: item.date ? new Date(item.date) : new Date()
          });
          results.quotations.migrated += 1;
        }
      } catch (err) {
        results.quotations.errors.push(err.message);
      }
    }
  }

  // 4. Migrate Orders
  if (Array.isArray(payload.orders) && payload.orders.length > 0) {
    for (const item of payload.orders) {
      try {
        const ordId = item.order_id || item.orderNumber || item.id;
        if (!ordId) continue;

        const cleanOrdId = String(ordId).trim();
        const existing = await Order.findOne({
          $or: [
            { order_id: cleanOrdId },
            { orderNumber: cleanOrdId },
            ...(item._id && mongoose.Types.ObjectId.isValid(item._id) ? [{ _id: item._id }] : []),
          ]
        });

        let customerDoc = null;
        if (item.customer_id && mongoose.Types.ObjectId.isValid(item.customer_id)) {
          customerDoc = await LeadCustomer.findById(item.customer_id);
        }
        if (!customerDoc && (item.customer || item.company || item.customerName || item.companyName)) {
          const cName = (item.customer || item.company || item.customerName || item.companyName).trim();
          customerDoc = await LeadCustomer.findOne({ companyName: new RegExp(`^${cName.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}$`, 'i') });
        }

        const prodsList = Array.isArray(item.products) && item.products.length > 0
          ? item.products.map(p => ({
            product: p.product || p.name || p.productOrService || 'Powder Coating Deliverable',
            description: p.description || '',
            quantity: Math.max(0.0001, Number(p.quantity || p.qty || 1)),
            rate: Math.max(0, Number(p.rate || p.unitPrice || 0)),
            amount: Number(p.amount || ((Number(p.quantity || 1)) * (Number(p.rate || 0)))),
            uom: (p.uom || p.unit || 'PCS').toUpperCase(),
            unit: (p.unit || p.uom || 'PCS').toUpperCase(),
            customerColourCode: p.customerColourCode || '',
            niltoneColourCode: p.niltoneColourCode || p.colourCode || '',
            colourCode: p.colourCode || p.niltoneColourCode || '',
            sizeMm: p.sizeMm || p.sizeMM || ''
          }))
          : [{
            product: item.item || 'Powder Coating Service',
            quantity: 1,
            rate: Number(item.amount || item.totalAmount || 0),
            amount: Number(item.amount || item.totalAmount || 0),
            uom: 'PCS'
          }];

        const totalQty = prodsList.reduce((sum, p) => sum + (Number(p.quantity) || 1), 0);
        const orderAmount = Number(item.amount || item.totalAmount || prodsList.reduce((sum, p) => sum + p.amount, 0));

        if (existing) {
          if (!existing.products || existing.products.length === 0) existing.products = prodsList;
          if (item.status) existing.status = item.status;
          await existing.save();
          results.orders.updated += 1;
        } else {
          await Order.create({
            ...(item._id && mongoose.Types.ObjectId.isValid(item._id) ? { _id: item._id } : {}),
            order_id: cleanOrdId,
            orderNumber: cleanOrdId,
            customer_id: customerDoc ? customerDoc._id : defaultUserId,
            customer_name: item.company || item.customer || customerDoc?.companyName || 'Customer Account',
            company_name: item.company || item.customer || customerDoc?.companyName || 'Customer Account',
            products: prodsList,
            total_quantity: totalQty,
            amount: orderAmount,
            responsible_employee: defaultUserId,
            order_date: item.orderDate || item.order_date ? new Date(item.orderDate || item.order_date) : new Date(),
            expected_delivery_date: item.expectedDeliveryDate || item.expected_delivery_date ? new Date(item.expectedDeliveryDate || item.expected_delivery_date) : new Date(Date.now() + 14 * 86400000),
            payment_terms: item.paymentTerms || item.payment_terms || '30% Advance, 70% against Proforma / Dispatch',
            status: item.status || 'Draft',
            production_status: item.production_status || item.progressStatus || 'Pending',
            notes: item.notes || item.remarks || '',
            created_by: defaultUserId
          });
          results.orders.migrated += 1;
        }
      } catch (err) {
        results.orders.errors.push(err.message);
      }
    }
  }

  // 5. Migrate Follow-ups
  if (Array.isArray(payload.followups) && payload.followups.length > 0) {
    for (const item of payload.followups) {
      try {
        let customerDoc = null;
        if (item.leadId && mongoose.Types.ObjectId.isValid(item.leadId)) {
          customerDoc = await LeadCustomer.findById(item.leadId);
        }
        if (!customerDoc && item.company) {
          customerDoc = await LeadCustomer.findOne({ companyName: new RegExp(`^${item.company.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}$`, 'i') });
        }

        const scheduledDate = item.scheduledDate || item.next_follow_up_date || item.nextFollowupDate ? new Date(item.scheduledDate || item.next_follow_up_date || item.nextFollowupDate) : new Date(Date.now() + 86400000);

        const existing = await FollowUp.findOne({
          customer_id: customerDoc ? customerDoc._id : defaultUserId,
          follow_up_type: item.type || item.follow_up_type || 'Call',
          next_follow_up_date: scheduledDate
        });

        if (existing) {
          results.followups.skipped += 1;
        } else {
          await FollowUp.create({
            customer_id: customerDoc ? customerDoc._id : defaultUserId,
            follow_up_type: item.type || item.follow_up_type || 'Call',
            remarks: item.remarks || item.notes || 'Routine follow-up',
            outcome: item.outcome || (item.status === 'Completed' ? 'Completed' : ''),
            next_follow_up_date: scheduledDate,
            scheduled_time: item.scheduledTime || '11:00',
            status: item.status || 'Scheduled',
            created_by: defaultUserId,
            latitude: Number(item.latitude || 23.0225),
            longitude: Number(item.longitude || 72.5714)
          });
          results.followups.migrated += 1;
        }
      } catch (err) {
        results.followups.errors.push(err.message);
      }
    }
  }

  // 6. Migrate Payments / Invoices
  if (Array.isArray(payload.payments) && payload.payments.length > 0) {
    for (const item of payload.payments) {
      try {
        const invNo = item.invoiceId || item.invoiceNo || item.id;
        if (!invNo) continue;

        const cleanInv = String(invNo).trim();
        const existing = await Invoice.findOne({ invoice_no: cleanInv });

        let customerDoc = null;
        if (item.company || item.customer) {
          const cName = (item.company || item.customer).trim();
          customerDoc = await LeadCustomer.findOne({ companyName: new RegExp(`^${cName.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}$`, 'i') });
        }

        const total = Number(item.totalAmount || item.amount || 0);
        const paid = Number(item.paidAmount || 0);

        if (existing) {
          existing.paid_amount = paid;
          existing.status = (total - paid <= 0) ? 'PAID' : (paid > 0 ? 'PARTIALLY_PAID' : 'ISSUED');
          await existing.save();
          results.payments.updated += 1;
        } else {
          await Invoice.create({
            invoice_no: cleanInv,
            customer_id: customerDoc ? customerDoc._id : defaultUserId,
            total_amount: total,
            taxable_amount: Math.round(total / 1.18),
            tax_amount: total - Math.round(total / 1.18),
            paid_amount: paid,
            status: (total - paid <= 0) ? 'PAID' : (paid > 0 ? 'PARTIALLY_PAID' : 'ISSUED'),
            due_date: item.dueDate ? new Date(item.dueDate) : new Date(Date.now() + 30 * 86400000),
            issued_by: defaultUserId
          });
          results.payments.migrated += 1;
        }
      } catch (err) {
        results.payments.errors.push(err.message);
      }
    }
  }

  // 7. Migrate Sample Requests
  if (Array.isArray(payload.samples) && payload.samples.length > 0) {
    for (const item of payload.samples) {
      try {
        const sNo = item.sample_no || item.id;
        let customerDoc = null;
        if (item.leadId && mongoose.Types.ObjectId.isValid(item.leadId)) {
          customerDoc = await LeadCustomer.findById(item.leadId);
        }
        if (!customerDoc && (item.customer || item.company)) {
          customerDoc = await LeadCustomer.findOne({ companyName: new RegExp(`^${(item.customer || item.company).trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}$`, 'i') });
        }

        const existing = await SampleRequest.findOne({ $or: [{ sample_no: sNo }, { product: item.product || item.item }] });
        if (existing) {
          if (item.status) existing.status = item.status;
          await existing.save();
          results.samples.updated += 1;
        } else {
          await SampleRequest.create({
            sample_no: sNo || `SMP-${Math.floor(1000 + Math.random() * 9000)}`,
            customer_id: customerDoc ? customerDoc._id : defaultUserId,
            product: item.product || item.item || 'Sample Component',
            quantity: Number(item.quantity || item.qty || 1),
            specification: item.specification || '',
            status: item.status || 'Requested',
            notes: item.notes || item.remarks || '',
            created_by: defaultUserId
          });
          results.samples.migrated += 1;
        }
      } catch (err) {
        results.samples.errors.push(err.message);
      }
    }
  }

  // 8. Migrate Customer Service Tickets
  if (Array.isArray(payload.tickets) && payload.tickets.length > 0) {
    for (const item of payload.tickets) {
      try {
        const tId = item.ticket_id || item.id;
        let customerDoc = null;
        if (item.customer || item.company) {
          customerDoc = await LeadCustomer.findOne({ companyName: new RegExp(`^${(item.customer || item.company).trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}$`, 'i') });
        }

        const existing = await Ticket.findOne({ $or: [{ ticket_id: tId }, { title: item.issue || item.complaint || item.title }] });
        if (existing) {
          if (item.status) existing.status = item.status;
          await existing.save();
          results.tickets.updated += 1;
        } else {
          await Ticket.create({
            ticket_id: tId || `TKT-${Math.floor(1000 + Math.random() * 9000)}`,
            customer_id: customerDoc ? customerDoc._id : defaultUserId,
            customer_name: item.customer || item.company || customerDoc?.companyName || 'Valued Client',
            contact_person: item.contactPerson || '',
            phone: item.phone || '',
            title: item.issue || item.complaint || item.title || 'Customer Service Request',
            description: item.description || item.notes || 'Service ticket details',
            priority: item.priority || 'Medium',
            status: item.status || 'Open',
            assigned_to: defaultUserId,
            created_by: defaultUserId
          });
          results.tickets.migrated += 1;
        }
      } catch (err) {
        results.tickets.errors.push(err.message);
      }
    }
  }

  // 9. Migrate Customer Histories
  if (Array.isArray(payload.customer_histories) && payload.customer_histories.length > 0) {
    for (const item of payload.customer_histories) {
      try {
        let customerDoc = null;
        if (item.customerId && mongoose.Types.ObjectId.isValid(item.customerId)) {
          customerDoc = await LeadCustomer.findById(item.customerId);
        }
        if (!customerDoc && (item.customerId || item.company)) {
          const nameStr = String(item.customerId || item.company).trim();
          customerDoc = await LeadCustomer.findOne({ companyName: new RegExp(`^${nameStr.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}$`, 'i') });
        }

        await CustomerHistory.create({
          customer_id: customerDoc ? customerDoc._id : defaultUserId,
          action_type: item.event || 'LOG_ENTRY',
          title: item.event || 'Customer Event',
          description: item.details || item.remark || 'Interaction logged',
          performed_by: defaultUserId,
          timestamp: item.timestamp ? new Date(item.timestamp) : new Date()
        });
        results.customer_histories.migrated += 1;
      } catch (err) {
        results.customer_histories.errors.push(err.message);
      }
    }
  }

  // 10. Migrate Communications
  if (Array.isArray(payload.communications) && payload.communications.length > 0) {
    for (const item of payload.communications) {
      try {
        const existing = await Communication.findOne({
          company: item.company || item.customer,
          subject: item.subject,
          timestamp: item.timestamp ? new Date(item.timestamp) : undefined
        });

        if (existing) {
          results.communications.skipped += 1;
        } else {
          await Communication.create({
            company: item.company || item.customer || 'Customer Account',
            contact_person: item.contactPerson || item.contact_person || '',
            phone: item.phone || '',
            email: item.email || '',
            channel: item.channel || 'Call',
            direction: item.direction || 'Outbound',
            status: item.status || 'Connected',
            subject: item.subject || 'Client Discussion',
            content: item.content || item.notes || 'Discussion notes',
            timestamp: item.timestamp ? new Date(item.timestamp) : new Date(),
            logged_by: defaultUserId,
            logged_by_name: item.logged_by_name || 'Sales Rep'
          });
          results.communications.migrated += 1;
        }
      } catch (err) {
        results.communications.errors.push(err.message);
      }
    }
  }

  // 11. Migrate Departments
  if (Array.isArray(payload.departments) && payload.departments.length > 0) {
    for (const item of payload.departments) {
      try {
        const dName = item.name || item.departmentName;
        if (!dName || typeof dName !== 'string') continue;

        const existing = await Department.findOne({ name: new RegExp(`^${dName.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}$`, 'i') });
        if (existing) {
          results.departments.skipped += 1;
        } else {
          await Department.create({
            name: dName.trim(),
            description: item.description || '',
            status: item.status || 'active'
          });
          results.departments.migrated += 1;
        }
      } catch (err) {
        results.departments.errors.push(err.message);
      }
    }
  }

  // 12. Migrate Designations
  if (Array.isArray(payload.designations) && payload.designations.length > 0) {
    for (const item of payload.designations) {
      try {
        const dName = item.name || item.designationName;
        if (!dName || typeof dName !== 'string') continue;

        const existing = await Designation.findOne({ name: new RegExp(`^${dName.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}$`, 'i') });
        if (existing) {
          results.designations.skipped += 1;
        } else {
          await Designation.create({
            name: dName.trim(),
            description: item.description || '',
            status: item.status || 'active'
          });
          results.designations.migrated += 1;
        }
      } catch (err) {
        results.designations.errors.push(err.message);
      }
    }
  }

  // 13. Migrate Holidays
  if (Array.isArray(payload.holidays) && payload.holidays.length > 0) {
    for (const item of payload.holidays) {
      try {
        const hName = item.name || item.holidayName || item.title;
        const hDate = item.date ? new Date(item.date) : null;
        if (!hName || !hDate) continue;

        const existing = await Holiday.findOne({ name: hName.trim(), date: hDate });
        if (existing) {
          results.holidays.skipped += 1;
        } else {
          await Holiday.create({
            name: hName.trim(),
            date: hDate,
            type: item.type || 'public',
            description: item.description || ''
          });
          results.holidays.migrated += 1;
        }
      } catch (err) {
        results.holidays.errors.push(err.message);
      }
    }
  }

  // 14. Migrate Role Permissions
  if (payload.permissions && typeof payload.permissions === 'object') {
    for (const [roleName, modulePerms] of Object.entries(payload.permissions)) {
      try {
        if (!modulePerms || typeof modulePerms !== 'object') continue;
        for (const [moduleName, actions] of Object.entries(modulePerms)) {
          if (!actions || typeof actions !== 'object') continue;

          await CrmRolePermission.findOneAndUpdate(
            { role: roleName.toLowerCase(), module: moduleName.toLowerCase() },
            {
              role: roleName.toLowerCase(),
              module: moduleName.toLowerCase(),
              actions: {
                view: Boolean(actions.view),
                create: Boolean(actions.create || actions.add),
                edit: Boolean(actions.edit || actions.manage),
                delete: Boolean(actions.delete),
                export: Boolean(actions.export || actions.download),
                approve: Boolean(actions.approve),
                reject: Boolean(actions.reject),
                assign: Boolean(actions.assign)
              },
              updated_by: defaultUserId
            },
            { upsert: true, new: true }
          );
          results.permissions.migrated += 1;
        }
      } catch (err) {
        results.permissions.errors.push(err.message);
      }
    }
  }

  // 15. Migrate System Settings
  if (payload.settings && typeof payload.settings === 'object') {
    try {
      await TaskSettings.findOneAndUpdate(
        {},
        { $set: payload.settings },
        { upsert: true, new: true }
      );
      results.settings.migrated += 1;
    } catch (err) {
      results.settings.errors.push(err.message);
    }
  }

  const totalMigrated = Object.values(results).reduce((sum, r) => sum + r.migrated + r.updated, 0);

  return res.status(200).json({
    success: true,
    message: `Migration completed successfully. ${totalMigrated} business records processed and saved into MongoDB Atlas.`,
    data: results,
    timestamp: new Date().toISOString()
  });
};

/**
 * @desc   Get counts of collections in MongoDB Atlas to verify migration status
 * @route  GET /api/crm/migrate/status
 * @access Public / Authenticated
 */
exports.getMigrationStatus = async (req, res) => {
  try {
    const [
      leadsCount,
      quotationsCount,
      ordersCount,
      followupsCount,
      invoicesCount,
      samplesCount,
      ticketsCount,
      customerHistoriesCount,
      areasCount,
      communicationsCount,
      departmentsCount,
      designationsCount,
      holidaysCount,
      permissionsCount,
    ] = await Promise.all([
      LeadCustomer.countDocuments().catch(() => 0),
      Quotation.countDocuments().catch(() => 0),
      Order.countDocuments().catch(() => 0),
      FollowUp.countDocuments().catch(() => 0),
      Invoice.countDocuments().catch(() => 0),
      SampleRequest.countDocuments().catch(() => 0),
      Ticket.countDocuments().catch(() => 0),
      CustomerHistory.countDocuments().catch(() => 0),
      Area.countDocuments().catch(() => 0),
      Communication.countDocuments().catch(() => 0),
      Department.countDocuments().catch(() => 0),
      Designation.countDocuments().catch(() => 0),
      Holiday.countDocuments().catch(() => 0),
      CrmRolePermission.countDocuments().catch(() => 0),
    ]);

    return res.status(200).json({
      success: true,
      counts: {
        leads: leadsCount,
        quotations: quotationsCount,
        orders: ordersCount,
        followups: followupsCount,
        invoices: invoicesCount,
        samples: samplesCount,
        tickets: ticketsCount,
        customerHistories: customerHistoriesCount,
        areas: areasCount,
        communications: communicationsCount,
        departments: departmentsCount,
        designations: designationsCount,
        holidays: holidaysCount,
        permissions: permissionsCount,
      },
      timestamp: new Date().toISOString()
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: 'Failed to retrieve migration status',
      error: error.message
    });
  }
};

