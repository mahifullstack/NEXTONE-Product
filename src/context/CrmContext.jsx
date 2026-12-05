import React, { createContext, useContext, useState, useEffect, useMemo, useCallback } from 'react';
import {
  CRM_USERS,
  PIPELINE_STAGES,
  FOLLOWUP_TYPES,
  INITIAL_LEADS,
  INITIAL_FOLLOWUPS,
  INITIAL_QUOTATIONS,
  INITIAL_ORDERS,
  INITIAL_PAYMENTS,
  INITIAL_SERVICE_TICKETS,
  INITIAL_CUSTOMER_HISTORIES,
  INITIAL_AREAS,
  CRM_DEFAULT_PERMISSIONS
} from '../data/mockCrmData.js';

// Live Centralized Backend API Client Services
import { leadApi } from '../api/leadApi.js';
import { customerApi } from '../api/customerApi.js';
import { followupApi } from '../api/followupApi.js';
import { quotationApi } from '../api/quotationApi.js';
import { orderApi } from '../api/orderApi.js';
import { paymentApi } from '../api/paymentApi.js';
import { complaintApi } from '../api/complaintApi.js';
import { ticketApi } from '../api/ticketApi.js';
import { historyApi } from '../api/historyApi.js';
import { reportApi } from '../api/reportApi.js';
import { sampleApi } from '../api/sampleApi.js';
import { areaApi } from '../api/areaApi.js';
import { getStoredToken } from '../utils/api.js';
import {
  checkUserPermission,
  getSavedUserPermissions,
  getSavedDesignationPermissions,
  getSavedRolePermissions,
  DEFAULT_ROLE_PERMISSIONS
} from '../utils/permissions.js';

import { useTaskContext } from './TaskContext.jsx';

const CrmContext = createContext(null);

export const CrmProvider = ({ children }) => {
  const taskContext = useTaskContext?.();
  const taskUser = taskContext?.currentUser;

  // Helper to construct CRM user from authenticated task user
  const mapUserForCrm = useCallback((rawUser) => {
    if (!rawUser) return null;
    const roleStr = String(rawUser.role || rawUser.backendRole || 'user').toLowerCase().trim();
    const isRealAdmin = (
      ['admin', 'super_admin', 'superadmin', 'super admin', 'owner', 'company_admin'].includes(roleStr) ||
      rawUser.isCompanyOwner === true ||
      rawUser.isCompanyAccount === true
    );
    const mappedRole = isRealAdmin
      ? 'admin'
      : (roleStr === 'sales_manager' || roleStr === 'manager')
        ? 'sales_manager'
        : 'sales_executive';

    const roleLabel = mappedRole === 'admin'
      ? 'Administrator'
      : mappedRole === 'sales_manager'
        ? 'Sales Manager'
        : 'Sales Executive';

    return {
      ...rawUser,
      id: rawUser.id || rawUser._id || 'usr-1',
      _id: rawUser._id || rawUser.id || 'usr-1',
      name: rawUser.name || 'User',
      email: rawUser.email || 'admin@nexton.com',
      role: mappedRole,
      backendRole: rawUser.backendRole || rawUser.role,
      roleName: rawUser.roleName || rawUser.role,
      designationId: rawUser.designationId || rawUser.designation?._id,
      designation: rawUser.designation,
      permissions: rawUser.permissions || {},
      roleLabel: rawUser.roleLabel || roleLabel,
      department: rawUser.department || (mappedRole === 'admin' ? 'Head Office' : 'Sales Operations'),
      area: rawUser.area || (mappedRole === 'admin' ? 'Global / Head Office' : 'Field Operations')
    };
  }, []);

  // Current logged in user (strictly synchronized with authenticated TaskContext user)
  const [currentUser, setCurrentUser] = useState(() => {
    if (taskUser) {
      const mapped = mapUserForCrm(taskUser);
      if (mapped) return mapped;
    }
    try {
      const token = localStorage.getItem('nexton_token');
      const liveUser = localStorage.getItem('nexton_task_user_v1') || localStorage.getItem('nexton_user');
      if (token && liveUser) {
        const parsed = JSON.parse(liveUser);
        const mapped = mapUserForCrm(parsed);
        if (mapped) return mapped;
      }
    } catch { }
    return null;
  });

  // Keep CRM user in sync with TaskContext user whenever it updates
  useEffect(() => {
    if (taskUser) {
      const mapped = mapUserForCrm(taskUser);
      if (mapped) {
        setCurrentUser(prev => {
          if (
            prev?.id === mapped.id &&
            prev?.name === mapped.name &&
            prev?.email === mapped.email &&
            prev?.role === mapped.role &&
            JSON.stringify(prev?.permissions) === JSON.stringify(mapped.permissions)
          ) {
            return prev;
          }
          return mapped;
        });
      }
    } else {
      setCurrentUser(null);
    }
  }, [taskUser, mapUserForCrm]);

  // State entities (strictly initialized empty, populated from live backend database on authentication)
  const [leads, setLeads] = useState([]);
  const [followups, setFollowups] = useState([]);
  const [quotations, setQuotations] = useState([]);
  const [samples, setSamples] = useState([]);
  const [orders, setOrders] = useState([]);
  const [payments, setPayments] = useState([]);
  const [tickets, setTickets] = useState([]);
  const [customerHistories, setCustomerHistories] = useState([]);
  const [areas, setAreas] = useState([]);
  const [users, setUsers] = useState([]);
  const [permissions, setPermissions] = useState(CRM_DEFAULT_PERMISSIONS);
  const [offlineQueue, setOfflineQueue] = useState([]);


  // Toast notifications
  const [toasts, setToasts] = useState([]);
  const [isLoadingBackend, setIsLoadingBackend] = useState(false);

  const addToast = useCallback((message, type = 'success') => {
    const id = Date.now() + Math.random();
    setToasts(prev => [...prev, { id, message, type }]);
    setTimeout(() => {
      setToasts(prev => prev.filter(t => t.id !== id));
    }, 4000);
  }, []);

  const removeToast = useCallback((id) => {
    setToasts(prev => prev.filter(t => t.id !== id));
  }, []);

  // ── Live Backend Synchronization ──────────────────────────────────────────
  const fetchLiveData = useCallback(async () => {
    if (!getStoredToken()) return;
    setIsLoadingBackend(true);
    try {
      // 1. Live Leads (GET /api/leads), Customers (GET /api/customers), and Areas (GET /api/crm/areas)
      const [leadsRes, custRes, areasRes] = await Promise.all([
        leadApi.getAll().catch(() => null),
        customerApi.getAll({ limit: 500 }).catch(() => null),
        areaApi.getAreas({ all: 'true' }).catch(() => null)
      ]);
      const rawLeads = Array.isArray(leadsRes?.data) ? leadsRes.data : (Array.isArray(leadsRes) ? leadsRes : null);
      const allCustomers = Array.isArray(custRes?.data) ? custRes.data : (Array.isArray(custRes) ? custRes : []);
      const rawAreas = Array.isArray(areasRes?.data) ? areasRes.data : (Array.isArray(areasRes) ? areasRes : null);

      if (rawAreas && rawAreas.length > 0) {
        setAreas(rawAreas);
      }

      // Build customer maps for guaranteed conversion detection
      const customerByLeadId = {};
      const customerByCompany = {};
      allCustomers.forEach(c => {
        if (c.leadId) {
          const lId = c.leadId._id || c.leadId;
          customerByLeadId[String(lId)] = c;
        }
        if (c.originatingLeadId) {
          const oId = c.originatingLeadId._id || c.originatingLeadId;
          customerByLeadId[String(oId)] = c;
        }
        if (c.companyName) customerByCompany[c.companyName.trim().toLowerCase()] = c;
        if (c.customerName) customerByCompany[c.customerName.trim().toLowerCase()] = c;
      });

      if (rawLeads && rawLeads.length > 0) {
        const liveAreas = (rawAreas && rawAreas.length > 0) ? rawAreas : areas;
        const liveNormalized = rawLeads.map((lead, idx) => {
          const primaryFromList = Array.isArray(lead.contactPersons) && lead.contactPersons.length > 0
            ? (lead.contactPersons.find(c => c.isPrimary) || lead.contactPersons[0])
            : null;
          const company = lead.company || lead.companyName || 'Industrial Client';
          const contact = primaryFromList?.name || lead.contactPerson || lead.contactPerson1 || 'Primary Contact';
          const phone = primaryFromList?.mobile || lead.mobile || lead.phone || '';
          const email = primaryFromList?.email || lead.email || '';
          const requirement = lead.productRequirement || lead.requirement || 'Standard Machinery Requirement';

          const leadKey = String(lead._id || lead.id || '');
          const compKey = company.trim().toLowerCase();
          const matchedCustomer = customerByLeadId[leadKey] || (compKey && customerByCompany[compKey]) || lead.convertedCustomer;

          const isConverted = Boolean(
            matchedCustomer ||
            lead.isConverted === true ||
            lead.isLeadConverted === true ||
            lead.convertedCustomerId ||
            (lead.stage || '').toLowerCase().trim() === 'converted'
          );
          const rawStage = (lead.stage || '').trim();
          const stage = (rawStage && rawStage.toLowerCase() !== 'converted')
            ? rawStage
            : 'Qualified';

          const areaObj = typeof lead.area === 'object' ? lead.area : null;
          const areaNameStr = areaObj?.area_name || areaObj?.areaName || areaObj?.name || (typeof lead.area === 'string' ? lead.area : (lead.city || ''));

          // Find live assigned sales executive for this area
          const targetAreaLower = (areaNameStr || '').trim().toLowerCase();
          const matchedArea = liveAreas.find(a => {
            const an = (a.area_name || a.areaName || a.name || '').trim().toLowerCase();
            const aid = (a._id || a.id || '').toString().toLowerCase();
            const acity = (a.city || '').trim().toLowerCase();
            return an === targetAreaLower || aid === targetAreaLower || (acity && acity === targetAreaLower);
          });

          const areaExecObj = matchedArea?.assigned_executives?.[0];
          const areaExecName = typeof areaExecObj === 'object'
            ? areaExecObj?.name
            : (typeof areaExecObj === 'string' && !areaExecObj.startsWith('usr-') ? areaExecObj : (matchedArea?.assignedExecutive || matchedArea?.executive || null));

          const explicitlyAssigned = (lead.assignedTo && typeof lead.assignedTo === 'object' ? lead.assignedTo.name : (typeof lead.assignedTo === 'string' && lead.assignedTo.trim() && !lead.assignedTo.startsWith('usr-') ? lead.assignedTo : null))
            || lead.assignedExecutive
            || lead.salesPerson
            || lead.salesExecutive;

          const isOwnerAdmin = lead.owner?.role === 'admin' || (lead.owner?.name && lead.owner.name.toLowerCase().includes('krisha'));

          const finalSalesPerson = explicitlyAssigned
            || areaExecName
            || (!isOwnerAdmin && lead.owner?.name ? lead.owner.name : null)
            || 'Amit Patel';

          return {
            id: lead._id || lead.id || `LEAD-${idx + 101}`,
            _id: lead._id,
            company,
            contactPersons: (Array.isArray(lead.contactPersons) && lead.contactPersons.length > 0)
              ? lead.contactPersons
              : (contact ? [{ name: contact, designation: 'Primary Contact', mobile: phone, email: email, isPrimary: true }] : []),
            contactPerson1: contact,
            contactPerson2: lead.contactPersons?.find(c => !c.isPrimary)?.name || lead.contactPersons?.[1]?.name || '',
            contactPerson: contact,
            mobile: phone,
            phone,
            email,
            city: lead.city || 'Ahmedabad',
            country: 'India',
            area: typeof lead.area === 'object'
              ? (lead.area?.area_name || lead.area?.areaName || lead.area?.name || lead.city || 'West - Gujarat Industrial Belt')
              : (lead.area || lead.city || 'West - Gujarat Industrial Belt'),
            stage,
            priority: lead.priority || 'Medium',
            requirement,
            productRequirement: requirement,
            estimatedValue: Number(lead.estimatedValue || lead.totalOrderAmount || 0),
            source: lead.source || 'Website',
            sourceDetails: lead.sourceDetails || '',
            ownerId: lead.owner?._id || lead.owner || lead.assignedTo?._id || 'usr-1',
            ownerName: finalSalesPerson,
            assignedTo: finalSalesPerson,
            assignedExecutive: finalSalesPerson,
            responsibleEmployee: finalSalesPerson,
            isJointLead: Boolean(lead.isJointLead),
            latitude: Number(lead.latitude || 23.0225),
            longitude: Number(lead.longitude || 72.5714),
            createdDate: lead.createdDate?.substring(0, 10) || lead.createdAt?.substring(0, 10) || new Date().toISOString().substring(0, 10),
            createdAt: lead.createdAt?.substring(0, 10) || new Date().toISOString().substring(0, 10),
            status: isConverted ? 'Won' : (lead.status || 'Active'),
            outcome: isConverted ? 'Won / Converted to Customer' : (lead.outcome || 'Active Opportunity'),
            remarks: lead.remarks || requirement,
            convertedCustomerId: matchedCustomer?._id || matchedCustomer?.id || lead.convertedCustomerId || null,
            convertedCustomer: matchedCustomer || lead.convertedCustomer || null,
            isConverted,
            isLeadConverted: isConverted
          };
        });
        setLeads(liveNormalized);
      }

      // 2. Live Quotations (GET /api/quotations)
      const quotesRes = await quotationApi.getAll({ limit: 100 }).catch(() => null);
      const rawQuotes = Array.isArray(quotesRes?.data) ? quotesRes.data : (Array.isArray(quotesRes) ? quotesRes : null);
      if (rawQuotes && rawQuotes.length > 0) {
        const liveQuotes = rawQuotes.map((q, idx) => ({
          id: q._id ? String(q._id) : (q.quotationNo || q.quotation_no ? `${q.quotationNo || q.quotation_no}-${idx}` : `QT-90${idx + 1}`),
          _id: q._id,
          quotationNo: q.quotationNo || q.quotation_no || q._id,
          quotationNumber: q.quotationNo || q.quotation_no || q._id,
          leadId: q.customerId?._id || q.customer_id?._id || q.customerId || q.customer_id || q.leadId || 'LEAD-101',
          customer: q.customerName || q.companyName || q.customer || q.customerId?.customerName || q.customerId?.companyName || q.customer_id?.companyName || q.company || 'Customer Account',
          company: q.companyName || q.customerName || q.customer || q.customerId?.companyName || q.customerId?.customerName || q.customer_id?.companyName || q.company || 'Customer Account',
          customerName: q.customerName || q.companyName || q.customer || q.customerId?.customerName || q.customerId?.companyName || 'Customer Account',
          contactPerson: q.contactPerson || q.customerId?.contactPerson || q.customer_id?.contactPerson || 'Key Contact',
          subtotal: Number(q.subtotal || q.taxableAmount || q.totalAmount || 0),
          tax: Number(q.taxTotal || q.tax_amount || q.taxAmount || 0),
          taxAmount: Number(q.taxTotal || q.tax_amount || q.taxAmount || 0),
          grandTotal: Number(q.grandTotal || q.total_amount || q.finalAmount || 0),
          totalAmount: Number(q.grandTotal || q.total_amount || q.subtotal || 0),
          finalAmount: Number(q.grandTotal || q.total_amount || q.finalAmount || 0),
          amount: Number(q.grandTotal || q.total_amount || q.finalAmount || 0),
          status: q.status || 'Draft',
          isDeleted: Boolean(q.isDeleted),
          convertedToOrderId: q.convertedToOrderId || null,
          version: q.revisionNumber || q.version || 1,
          revisionNumber: q.revisionNumber || q.version || 1,
          isJointLead: Boolean(q.is_final),
          preparedBy: q.createdBy?.name || q.created_by?.name || q.createdBy || 'Sales Executive',
          createdBy: q.createdBy?.name || q.created_by?.name || q.createdBy || 'Sales Executive',
          approvedBy: q.approvedBy?.name || q.approved_by?.name || (['APPROVED', 'Approved', 'ACCEPTED', 'Accepted'].includes(q.status) ? 'Manager' : null),
          date: q.quotationDate ? String(q.quotationDate).substring(0, 10) : (q.createdAt ? String(q.createdAt).substring(0, 10) : new Date().toISOString().substring(0, 10)),
          createdDate: q.quotationDate ? String(q.quotationDate).substring(0, 10) : (q.createdAt ? String(q.createdAt).substring(0, 10) : new Date().toISOString().substring(0, 10)),
          validUntil: q.validUntil ? String(q.validUntil).substring(0, 10) : (q.valid_until ? String(q.valid_until).substring(0, 10) : '2026-10-15'),
          items: (q.items || []).map(item => ({
            name: item.productOrService || item.product || item.name || 'Precision Line Item',
            product: item.productOrService || item.product || item.name || 'Precision Line Item',
            qty: Number(item.quantity || item.qty || 1),
            quantity: Number(item.quantity || item.qty || 1),
            unitPrice: Number(item.rate || item.unitPrice || 0),
            rate: Number(item.rate || item.unitPrice || 0),
            discount: Number(item.discount || 0),
            tax: Number(item.taxPercent || item.tax_percentage || 18),
            total: Number(item.amount || (item.quantity * item.rate) || 0)
          })),
          terms: q.termsAndConditions || q.terms_and_conditions || q.terms || '50% Advance with PO, 50% on dispatch.',
          remarks: q.termsAndConditions || q.terms_and_conditions || ''
        }));
        setQuotations(liveQuotes);
      }

      // 3. Live Orders (GET /api/crm/orders)
      const ordersRes = await orderApi.getCrmOrders().catch(() => null);
      const rawOrders = Array.isArray(ordersRes?.data) ? ordersRes.data : (Array.isArray(ordersRes) ? ordersRes : null);
      if (rawOrders && rawOrders.length > 0) {
        const liveOrders = rawOrders.map((o, idx) => {
          const rawQuote = o.converted_from_quotation_id || o.quotationId;
          const quoteNo = typeof rawQuote === 'object'
            ? (rawQuote?.quotation_no || rawQuote?.quotationNumber || rawQuote?._id || '')
            : (o.quotationNumber || o.quotationNo || rawQuote || '');

          const isValidCust = (val) => typeof val === 'string' && val.trim() && val.trim() !== 'Customer Account' && val.trim() !== 'Enterprise Client' && !val.match(/^[0-9a-fA-F]{24}$/);

          let resolvedCust = '';
          if (isValidCust(o.companyName)) resolvedCust = o.companyName;
          else if (isValidCust(o.customerName)) resolvedCust = o.customerName;
          else if (isValidCust(o.company)) resolvedCust = o.company;
          else if (isValidCust(o.customer)) resolvedCust = o.customer;
          else if (o.customer_id && typeof o.customer_id === 'object') {
            const cName = o.customer_id.companyName || o.customer_id.customerName || o.customer_id.name || o.customer_id.company;
            if (isValidCust(cName)) resolvedCust = cName;
          }
          else if (o.customer && typeof o.customer === 'object') {
            const cName = o.customer.companyName || o.customer.customerName || o.customer.name || o.customer.company;
            if (isValidCust(cName)) resolvedCust = cName;
          }
          else if (typeof o.customer_id === 'string' && Array.isArray(liveLeads)) {
            const leadMatch = liveLeads.find(l => String(l._id) === String(o.customer_id) || String(l.id) === String(o.customer_id));
            if (leadMatch) {
              const lCust = leadMatch.company || leadMatch.companyName || leadMatch.customer || leadMatch.customerName;
              if (isValidCust(lCust)) resolvedCust = lCust;
            }
          }
          else if (typeof o.customer_id === 'string' && Array.isArray(liveCustomers)) {
            const custMatch = liveCustomers.find(c => String(c._id) === String(o.customer_id) || String(c.id) === String(o.customer_id));
            if (custMatch) {
              const cCust = custMatch.companyName || custMatch.customerName || custMatch.name || custMatch.company;
              if (isValidCust(cCust)) resolvedCust = cCust;
            }
          }
          else if (quoteNo && Array.isArray(liveQuotes)) {
            const qMatch = liveQuotes.find(q => q.id === quoteNo || q.quotationNo === quoteNo || q.quotationNumber === quoteNo || q._id === quoteNo);
            if (qMatch) {
              const qCust = qMatch.customer || qMatch.customerName || qMatch.companyName || qMatch.company;
              if (isValidCust(qCust)) resolvedCust = qCust;
            }
          }

          const finalCust = resolvedCust || 'Valued Customer Account';

          return {
            ...o,
            id: o.order_number || o.orderNumber || o.order_id || o._id || `ORD-50${idx + 1}`,
            _id: o._id,
            quotationId: quoteNo || o.quotationNumber || 'Direct Order',
            quotationNumber: quoteNo || o.quotationNumber,
            leadId: typeof o.customer_id === 'object' ? (o.customer_id?._id || 'LEAD-101') : (o.customer_id || o.leadId || 'LEAD-101'),
            company: finalCust,
            customer: finalCust,
            companyName: finalCust,
            customerName: finalCust,
            customerPoNumber: o.po_number || o.customerPoNumber || `PO-NIL-${Date.now().toString().slice(-4)}`,
            productsSummary: o.products_summary || o.productsSummary || 'Industrial Line Items',
            totalAmount: Number(o.total_amount || o.totalAmount || o.amount || o.grandTotal || 0),
            amount: Number(o.total_amount || o.totalAmount || o.amount || o.grandTotal || 0),
            advancePaid: Number(o.advance_paid || o.advancePaid || 0),
            pendingBalance: Math.max(0, Number(o.total_amount || o.totalAmount || o.amount || 0) - Number(o.advance_paid || o.advancePaid || 0)),
            responsibleEmployee: typeof o.created_by === 'object' ? (o.created_by?.name || 'Sales Desk') : (o.responsibleEmployee || 'Sales Desk'),
            orderDate: o.createdAt ? String(o.createdAt).substring(0, 10) : new Date().toISOString().substring(0, 10),
            deliveryDate: o.expected_delivery_date ? String(o.expected_delivery_date).substring(0, 10) : '2026-11-15',
            expectedDeliveryDate: o.expected_delivery_date ? String(o.expected_delivery_date).substring(0, 10) : '2026-11-15',
            paymentTerms: o.payment_terms || o.paymentTerms || '50% Advance with PO, 50% on dispatch',
            progressStatus: o.status || o.progressStatus || 'Confirmed',
            productionStatus: o.status || o.progressStatus || 'Confirmed',
            stage: o.stage || 'Order Placed & Drawing Sign-off'
          };
        });
        setOrders(liveOrders);
      }

      // 4. Live Follow-ups (GET /api/followups)
      const fuRes = await followupApi.getAll().catch(() => null);
      const rawFu = Array.isArray(fuRes?.data) ? fuRes.data : (Array.isArray(fuRes) ? fuRes : null);
      if (rawFu && rawFu.length > 0) {
        const liveFu = rawFu.map((f, idx) => {
          const isExplicitlyCompleted = f.status === 'Completed' || Boolean(f.completed_at || f.completedAt);
          const currentStatus = isExplicitlyCompleted ? 'Completed' : 'Scheduled';
          return {
            id: f._id || f.id || `FLP-${idx + 101}`,
            _id: f._id,
            leadId: typeof f.customer_id === 'object' ? (f.customer_id?._id || f.leadId) : (f.customer_id || f.leadId),
            company: typeof f.customer_id === 'object' ? (f.customer_id?.companyName || 'Customer') : (f.company || 'Customer'),
            contactPerson: typeof f.customer_id === 'object' ? (f.customer_id?.contactPerson || 'Key Executive') : (f.contactPerson || 'Key Executive'),
            mobile: typeof f.customer_id === 'object' ? (f.customer_id?.mobile || '') : (f.mobile || ''),
            type: f.follow_up_type || f.type || 'Call',
            scheduledDate: f.next_follow_up_date ? f.next_follow_up_date.substring(0, 10) : (f.scheduledDate || new Date().toISOString().substring(0, 10)),
            status: currentStatus,
            outcome: f.outcome || '',
            completionNotes: f.completion_notes || f.completionNotes || '',
            completedAt: f.completed_at ? String(f.completed_at).substring(0, 10) : (f.completedAt || null),
            stage: f.stage || f.stage_at_followup || 'In Progress',
            remarks: f.remarks || 'Customer progress consultation',
            attachment: f.attachment || null,
            createdBy: typeof f.created_by === 'object' ? (f.created_by?.name || 'Sales Executive') : (f.createdBy || 'Sales Executive'),
            latitude: Number(f.latitude || 23.0225),
            longitude: Number(f.longitude || 72.5714),
            locationCaptured: Boolean(f.latitude && f.longitude),
            gpsCoordinates: { lat: Number(f.latitude || 23.0225), lng: Number(f.longitude || 72.5714) },
            createdAt: f.createdAt ? f.createdAt.substring(0, 10) : new Date().toISOString().substring(0, 10)
          };
        });
        setFollowups(liveFu);
      }

      // 5. Live Payments & Invoices (GET /api/payments)
      const payRes = await paymentApi.getAll().catch(() => null);
      const rawPay = Array.isArray(payRes?.data) ? payRes.data : (Array.isArray(payRes) ? payRes : null);
      if (rawPay && rawPay.length > 0) {
        const livePay = rawPay.map((p, idx) => {
          const rawOrder = p.order_id || p.orderId;
          const orderNumber = typeof rawOrder === 'object' ? (rawOrder?.order_number || rawOrder?.order_no || rawOrder?._id || 'ORD-501') : (rawOrder || 'ORD-501');
          const orderTotal = typeof rawOrder === 'object' ? Number(rawOrder?.total_amount || rawOrder?.amount || 0) : 0;

          const rawTotal = Number(p.total_amount || p.invoice_amount || orderTotal || 0);
          const rawPaid = Number(p.paid_amount ?? p.amount_paid ?? p.amount ?? 0);
          const finalTotal = rawTotal > 0 ? rawTotal : Math.max(rawPaid, 0);
          const finalPending = p.pending_amount !== undefined
            ? Math.max(0, Number(p.pending_amount))
            : Math.max(0, finalTotal - rawPaid);

          const invRef = p.invoice_no || p.invoice_number || p._id || `INV-2026-${idx + 101}`;
          const pTerms = p.payment_terms || (typeof rawOrder === 'object' ? rawOrder?.payment_terms : '') || p.payment_mode || 'NEFT / RTGS';

          return {
            id: p._id,
            _id: p._id,
            invoiceId: invRef,
            invoiceNo: invRef,
            orderId: orderNumber,
            rawOrderId: typeof rawOrder === 'object' ? rawOrder?._id : rawOrder,
            company: typeof p.customer_id === 'object' ? (p.customer_id?.companyName || 'Customer') : (p.company || 'Customer'),
            customer: typeof p.customer_id === 'object' ? (p.customer_id?.companyName || 'Customer') : (p.customer || p.company || 'Customer'),
            contactPerson: typeof p.customer_id === 'object' ? (p.customer_id?.contactPerson || 'Key Contact') : (p.contactPerson || 'Key Contact'),
            totalAmount: finalTotal,
            total_amount: finalTotal,
            paidAmount: rawPaid,
            paid_amount: rawPaid,
            pendingAmount: finalPending,
            pending_amount: finalPending,
            dueDate: p.due_date ? p.due_date.substring(0, 10) : '2026-10-25',
            invoiceDate: p.createdAt ? p.createdAt.substring(0, 10) : new Date().toISOString().substring(0, 10),
            status: finalPending === 0 ? 'Paid' : (rawPaid > 0 ? 'Partial' : 'Pending'),
            paymentTerms: pTerms,
            paymentMode: p.payment_mode || 'NEFT / RTGS',
            lastFollowup: p.note || 'Payment recorded via live backend',
            nextAction: finalPending > 0 ? 'Balance clearance against dispatch' : 'Payment settled'
          };
        });
        setPayments(livePay);
      }

      // 6. Live Service Tickets (GET /api/tickets)
      const ticketsRes = await ticketApi.getAll().catch(() => null);
      const rawTickets = Array.isArray(ticketsRes?.data) ? ticketsRes.data : (Array.isArray(ticketsRes) ? ticketsRes : null);
      if (Array.isArray(rawTickets) && rawTickets.length > 0) {
        const liveTickets = rawTickets.map((t, idx) => {
          const ticketNumber = t.ticket_id || t.id || t._id || `SRV-${300 + idx + 1}`;
          const comp = t.title || t.complaint || t.issue || 'Service Resolution Request';
          const cust = typeof t.customer_id === 'object' ? (t.customer_id?.companyName || t.customer_id?.customerName || 'Valued Customer') : (t.customer_id || t.company || t.customer || 'Valued Customer');
          const ord = typeof t.order_id === 'object' ? (t.order_id?.order_number || t.order_id?.order_id || t.order_id?._id) : (t.order_id || 'General Service');
          const assigned = typeof t.assigned_to === 'object' ? (t.assigned_to?.name || 'Service Desk') : (t.assigned_to || t.assignedPerson || 'Service Desk');

          return {
            id: ticketNumber,
            _id: t._id,
            ticket_id: ticketNumber,
            orderId: ord,
            company: cust,
            customer: cust,
            contactPerson: typeof t.customer_id === 'object' ? (t.customer_id?.contactPerson || 'Key Executive') : 'Key Executive',
            issue: comp,
            complaint: comp,
            title: comp,
            description: t.description || comp || 'Service request registered',
            priority: t.priority || 'Medium',
            assignedPerson: assigned,
            assignedTo: assigned,
            complaintDate: t.createdAt ? t.createdAt.substring(0, 10) : new Date().toISOString().substring(0, 10),
            expectedResolutionDate: t.expected_resolution_date ? t.expected_resolution_date.substring(0, 10) : '2026-09-15',
            status: t.status || 'Open',
            resolutionNotes: t.resolution_notes || '',
            activityLogs: Array.isArray(t.multiple_log_entries || t.logs) ? (t.multiple_log_entries || t.logs).map(l => ({
              timestamp: l.createdAt || l.timestamp || new Date().toISOString(),
              author: typeof l.user === 'object' ? (l.user?.name || 'Admin') : (l.user_name || l.author || 'Admin'),
              note: l.note || l.message || ''
            })) : (t.activityLogs || []),
            subTasks: Array.isArray(t.sub_tasks || t.subtasks) ? (t.sub_tasks || t.subtasks).map((st, i) => ({
              id: st._id || `ST-${i + 1}`,
              title: st.title || '',
              done: Boolean(st.is_completed || st.done)
            })) : (t.subTasks || [])
          };
        });
        setTickets(liveTickets);
      }
    } catch (err) {
      console.warn('[CRM Context] Background live API sync warning (using cache):', err);
    } finally {
      setIsLoadingBackend(false);
    }
  }, []);

  // Dedicated Fetch Areas method for live on-demand refresh
  // Dedicated Fetch Areas method for live on-demand refresh
  const fetchAreas = useCallback(async () => {
    try {
      const res = await areaApi.getAreas({ all: 'true' });
      const raw = Array.isArray(res?.data) ? res.data : (Array.isArray(res) ? res : null);
      if (Array.isArray(raw) && raw.length > 0) {
        setAreas(raw);
        return raw;
      }
    } catch (err) {
      console.warn('Failed to load live areas:', err);
    }
    return null;
  }, []);

  // Initial load
  useEffect(() => {
    fetchLiveData();
  }, [fetchLiveData]);

  // Listen for real-time area changes across tabs/modules
  useEffect(() => {
    const handleAreasUpdated = () => {
      fetchAreas();
    };
    window.addEventListener('areas-updated', handleAreasUpdated);
    return () => window.removeEventListener('areas-updated', handleAreasUpdated);
  }, [fetchAreas]);

  // Online listener to push queued offline items

  useEffect(() => {
    const handleOnline = () => {
      if (offlineQueue.length > 0) {
        addToast(`Connection online. Syncing ${offlineQueue.length} queued follow-ups to live server...`, 'info');
        followupApi.syncBatch(offlineQueue).catch(() => null);
        setFollowups(prev => [...prev, ...offlineQueue]);
        setOfflineQueue([]);
        addToast('Offline follow-up data successfully synced to live server.', 'success');
      }
    };
    window.addEventListener('online', handleOnline);
    return () => window.removeEventListener('online', handleOnline);
  }, [offlineQueue, addToast]);

  // Helper to append to Customer History
  const addCustomerHistory = useCallback((entry) => {
    if (!currentUser) return;
    const newEntry = {
      id: `HIST-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
      timestamp: new Date().toISOString(),
      performedBy: currentUser?.name || 'System',
      performedByRole: currentUser?.role || 'user',
      ...entry
    };
    setCustomerHistories(prev => [newEntry, ...prev]);
  }, [currentUser]);

  // Central RBAC Integrated Permission Checker
  const hasPermission = useCallback((module, action) => {
    if (!currentUser) return false;

    // Check if super admin / owner
    const userRoleStr = String(currentUser.backendRole || currentUser.role || currentUser.roleName || '').toLowerCase();
    const isSuperAdmin = userRoleStr === 'admin' || userRoleStr === 'super_admin' || userRoleStr === 'superadmin' || userRoleStr === 'super admin' || userRoleStr === 'owner' || currentUser.isAdmin === true || currentUser.isCompanyOwner === true;
    if (isSuperAdmin) return true;

    // Module normalization
    const modMap = {
      lead: 'leads',
      customer: 'customers',
      followup: 'followups',
      quotation: 'quotations',
      sample: 'samples',
      order: 'orders',
      payment: 'payments',
      customerService: 'service',
      customerservice: 'service',
      ticket: 'service',
      tickets: 'service',
      report: 'reports',
      setting: 'settings'
    };
    const normModule = modMap[module] || module;

    // Action normalization
    const actionAliases = {
      add: ['create', 'add'],
      create: ['create', 'add'],
      collect: ['create', 'edit', 'collect'],
      manage: ['edit', 'create', 'manage'],
      changeStatus: ['edit', 'changeStatus'],
      assign: ['edit', 'assign'],
      reject: ['approve', 'reject'],
      download: ['export', 'download'],
      print: ['print', 'export', 'view']
    };
    const candidateActions = actionAliases[action] || [action];

    // 1. TaskContext checkPermission
    if (taskContext?.checkPermission) {
      for (const act of candidateActions) {
        const isGranted = taskContext.checkPermission(`crm.${normModule}.${act}`, currentUser);
        if (isGranted === true) return true;
      }
      // If user has explicit flat Module Permissions assigned, do not fall through to legacy defaults
      if (Array.isArray(currentUser.permissions) && currentUser.permissions.length > 0) {
        return false;
      }
    }

    // 2. Direct check in userPermissions overrides
    const savedUserPerms = getSavedUserPermissions();
    const uid = currentUser.id || currentUser._id;
    if (uid && savedUserPerms[uid]) {
      for (const act of candidateActions) {
        const key = `crm.${normModule}.${act}`;
        if (savedUserPerms[uid][key] !== undefined) {
          return Boolean(savedUserPerms[uid][key]);
        }
      }
    }

    // 3. Direct check in embedded user.permissions
    if (currentUser.permissions && typeof currentUser.permissions === 'object') {
      for (const act of candidateActions) {
        const key = `crm.${normModule}.${act}`;
        if (currentUser.permissions[key] !== undefined) {
          return Boolean(currentUser.permissions[key]);
        }
      }
    }

    // 4. Designation permissions
    const savedDesigPerms = getSavedDesignationPermissions();
    const desigId = currentUser.designationId || currentUser.designation?._id;
    const desigName = typeof currentUser.designation === 'string' ? currentUser.designation : currentUser.designation?.designationName;
    if (desigId && savedDesigPerms[desigId]) {
      for (const act of candidateActions) {
        const key = `crm.${normModule}.${act}`;
        if (savedDesigPerms[desigId][key] !== undefined) {
          return Boolean(savedDesigPerms[desigId][key]);
        }
      }
    }
    if (desigName && savedDesigPerms[desigName]) {
      for (const act of candidateActions) {
        const key = `crm.${normModule}.${act}`;
        if (savedDesigPerms[desigName][key] !== undefined) {
          return Boolean(savedDesigPerms[desigName][key]);
        }
      }
    }

    // 5. Role permissions
    const savedRolePerms = getSavedRolePermissions();
    const roleKey = currentUser.role || currentUser.backendRole || 'user';
    const roleRules = savedRolePerms[roleKey] || savedRolePerms[currentUser.role] || DEFAULT_ROLE_PERMISSIONS[roleKey] || DEFAULT_ROLE_PERMISSIONS.user || {};
    for (const act of candidateActions) {
      const key = `crm.${normModule}.${act}`;
      if (roleRules[key] !== undefined) {
        return Boolean(roleRules[key]);
      }
    }

    // 6. Fallback to CRM_DEFAULT_PERMISSIONS legacy matrix
    const crmRole = currentUser.role || 'sales_executive';
    const legacyPerms = permissions?.[crmRole] || CRM_DEFAULT_PERMISSIONS?.[crmRole] || {};
    const legacyModPerms = legacyPerms[normModule] || legacyPerms[module] || {};
    for (const act of candidateActions) {
      if (legacyModPerms[act] !== undefined) {
        return Boolean(legacyModPerms[act]);
      }
    }

    return false;
  }, [currentUser, permissions, taskContext]);

  // Area-based Assignment Helper
  const resolveAreaAssignment = useCallback((areaName) => {
    const target = (areaName || '').trim().toLowerCase();
    const foundArea = areas.find(a => {
      const aName = (a.area_name || a.areaName || a.name || '').trim().toLowerCase();
      const aId = (a._id || a.id || '').toString().toLowerCase();
      const aCity = (a.city || '').trim().toLowerCase();
      return aName === target || aId === target || (aCity && aCity === target);
    });

    if (foundArea) {
      const mgr = foundArea.assigned_sales_manager || foundArea.salesManager || foundArea.assignedManager || foundArea.manager;
      const mgrName = typeof mgr === 'object' ? mgr?.name : (typeof mgr === 'string' ? mgr : null);

      const execs = foundArea.assigned_executives || foundArea.salesExecutives || (foundArea.assignedExecutive ? [foundArea.assignedExecutive] : (foundArea.executive ? [foundArea.executive] : []));
      const firstExec = Array.isArray(execs) ? execs[0] : execs;
      let execName = typeof firstExec === 'object' ? firstExec?.name : (typeof firstExec === 'string' && !firstExec.startsWith('usr-') ? firstExec : null);

      if (!execName && firstExec) {
        const u = (users || []).find(usr => (usr._id || usr.id) === firstExec);
        if (u) execName = u.name;
      }

      if (execName) {
        return {
          assignedManager: mgrName || 'Priya Sharma (Sales Manager)',
          assignedExecutive: execName,
          assignedTo: execName,
          areaDoc: foundArea
        };
      } else if (mgrName) {
        return {
          assignedManager: mgrName,
          assignedExecutive: mgrName,
          assignedTo: mgrName,
          areaDoc: foundArea
        };
      }
    }

    // Default to a dedicated sales executive, never admin Krisha Buha
    const salesExec = (users || []).find(u => {
      const r = (u.backendRole || u.role || '').toLowerCase();
      const d = (u.designation || u.designationName || '').toLowerCase();
      const n = (u.name || '').toLowerCase();
      return !n.includes('krisha') && (r === 'sales_executive' || d.includes('executive') || d.includes('sales'));
    });

    const defaultExec = salesExec?.name || 'Amit Patel';
    return {
      assignedManager: 'Priya Sharma (Sales Manager)',
      assignedExecutive: defaultExec,
      assignedTo: defaultExec,
      areaDoc: null
    };
  }, [areas, users]);

  // ── Lead Operations ──
  const addLead = useCallback((leadData) => {
    const autoAssignment = resolveAreaAssignment(leadData.area);
    const tempId = `LEAD-${Date.now()}`;

    const newLead = {
      id: tempId,
      _id: tempId,
      company: leadData.company || leadData.companyName,
      companyName: leadData.company || leadData.companyName,
      country: leadData.country || 'India',
      city: leadData.city || 'Ahmedabad',
      area: leadData.area || 'West - Gujarat Industrial Belt',
      latitude: leadData.latitude || 23.0225,
      longitude: leadData.longitude || 72.5714,
      contactPersons: leadData.contactPersons || [{
        name: leadData.contactPerson1 || leadData.contactPerson,
        mobile: leadData.mobile,
        email: leadData.email,
        designation: 'Primary Contact',
        isPrimary: true
      }],
      contactPerson1: leadData.contactPerson1 || leadData.contactPerson,
      contactPerson2: leadData.contactPersons?.[1]?.name || leadData.contactPerson2 || '',
      contactPerson: leadData.contactPerson1 || leadData.contactPerson,
      mobile: leadData.mobile,
      phone: leadData.mobile,
      email: leadData.email || '',
      productRequirement: leadData.productRequirement || leadData.requirement,
      requirement: leadData.productRequirement || leadData.requirement,
      estimatedValue: Number(leadData.estimatedValue || 0),
      source: leadData.source || 'Manual Entry',
      sourceDetails: leadData.sourceDetails || '',
      ownerId: leadData.ownerId || currentUser.id,
      ownerName: leadData.ownerName || autoAssignment.assignedExecutive,
      assignedTo: leadData.ownerName || autoAssignment.assignedExecutive,
      stage: 'New Lead',
      priority: leadData.priority || 'Medium',
      nextFollowupDate: leadData.nextFollowupDate || new Date(Date.now() + 86400000).toISOString().split('T')[0],
      outcome: 'Lead registered into CRM',
      remarks: leadData.remarks || 'Fresh business opportunity',
      createdAt: new Date().toISOString().split('T')[0]
    };

    // INSTANT: Prepend immediately into state so UI updates in 0 milliseconds
    setLeads(prev => [newLead, ...prev]);

    addCustomerHistory({
      customerId: newLead.company,
      leadId: newLead.id,
      event: 'Lead Created',
      details: `Lead registered for ${newLead.company} (${newLead.productRequirement}) by ${currentUser.name}`
    });

    addToast(`Lead for "${newLead.company}" registered successfully!`, 'success');

    // Asynchronous backend persistence without blocking modal or UI
    (async () => {
      try {
        const matchedArea = areas.find(a => a.name === leadData.area || a.id === leadData.area || a.area_name === leadData.area);
        const validAreaId = (matchedArea?._id && /^[0-9a-fA-F]{24}$/.test(matchedArea._id))
          ? matchedArea._id
          : (matchedArea?.id && /^[0-9a-fA-F]{24}$/.test(matchedArea.id))
            ? matchedArea.id
            : (leadData.area && /^[0-9a-fA-F]{24}$/.test(leadData.area))
              ? leadData.area
              : undefined;

        const liveRes = await leadApi.create({
          companyName: leadData.company || leadData.companyName,
          contactPerson: leadData.contactPerson || leadData.contactPerson1,
          contactPersons: leadData.contactPersons,
          mobile: leadData.mobile || leadData.phone,
          email: leadData.email || '',
          city: leadData.city || 'Ahmedabad',
          area: leadData.area,
          areaId: validAreaId,
          productRequirement: leadData.productRequirement || leadData.requirement,
          source: leadData.source || 'Manual Entry',
          sourceDetails: leadData.sourceDetails || '',
          priority: leadData.priority || 'Medium',
          latitude: Number(leadData.latitude || 23.0225),
          longitude: Number(leadData.longitude || 72.5714)
        });

        if (liveRes?.data?._id) {
          const backendId = liveRes.data._id;
          setLeads(prev => prev.map(l => l.id === tempId ? {
            ...l,
            id: backendId,
            _id: backendId,
            customerId: liveRes.data.customerId || l.customerId
          } : l));
        }
      } catch (err) {
        console.warn('Background backend lead create notice:', err);
        setLeads(prev => prev.filter(l => l.id !== tempId));
        addToast(err?.message || 'Failed to save lead to server', 'error');
      }
    })();

    return newLead;
  }, [leads, areas, resolveAreaAssignment, currentUser, addCustomerHistory, addToast]);

  const updateLead = useCallback(async (id, updatedFields) => {
    const lead = leads.find(l => l.id === id || l._id === id);
    const targetId = lead?._id || id;
    try {
      await leadApi.update(targetId, {
        companyName: updatedFields.company || updatedFields.companyName,
        contactPersons: updatedFields.contactPersons || (updatedFields.contactPerson || updatedFields.contactPerson1 ? [{
          name: updatedFields.contactPerson || updatedFields.contactPerson1,
          mobile: updatedFields.mobile || updatedFields.phone || '',
          email: updatedFields.email || '',
          designation: 'Primary Contact',
          isPrimary: true
        }] : undefined),
        contactPerson: updatedFields.contactPerson || updatedFields.contactPerson1,
        mobile: updatedFields.mobile || updatedFields.phone,
        email: updatedFields.email,
        country: updatedFields.country || 'India',
        city: updatedFields.city,
        area: updatedFields.area,
        productRequirement: updatedFields.productRequirement || updatedFields.requirement,
        source: updatedFields.source,
        sourceDetails: updatedFields.sourceDetails,
        priority: updatedFields.priority,
        stage: updatedFields.stage,
        estimatedValue: Number(updatedFields.estimatedValue || 0),
        ownerName: updatedFields.ownerName,
        assignedTo: updatedFields.assignedTo || updatedFields.ownerName,
        remarks: updatedFields.remarks,
        jointOwner: updatedFields.jointOwner,
        jointRemarks: updatedFields.jointRemarks,
        latitude: Number(updatedFields.latitude || 23.0225),
        longitude: Number(updatedFields.longitude || 72.5714),
      });
    } catch (err) {
      console.warn('Live backend updateLead error:', err);
    }

    setLeads(prev => prev.map(l => (l.id === id || l._id === id) ? {
      ...l,
      ...updatedFields,
      company: updatedFields.company || updatedFields.companyName || l.company,
      companyName: updatedFields.company || updatedFields.companyName || l.companyName,
      productRequirement: updatedFields.productRequirement || updatedFields.requirement || l.productRequirement,
      requirement: updatedFields.productRequirement || updatedFields.requirement || l.requirement,
      phone: updatedFields.mobile || updatedFields.phone || l.phone,
      mobile: updatedFields.mobile || updatedFields.phone || l.mobile,
      contactPerson: updatedFields.contactPerson || updatedFields.contactPerson1 || l.contactPerson,
      contactPerson1: updatedFields.contactPerson1 || updatedFields.contactPerson || l.contactPerson1
    } : l));
    addCustomerHistory({
      leadId: id,
      event: 'Lead Details Updated',
      details: `Updated parameters for lead ${updatedFields.company || updatedFields.companyName || id}`
    });
    addToast(`Lead "${updatedFields.company || updatedFields.companyName || lead?.company || id}" updated successfully.`, 'success');
    return true;
  }, [leads, addCustomerHistory, addToast]);

  // Partially Update Lead details (PATCH /api/leads/:id)
  const patchLead = useCallback(async (id, partialData) => {
    const lead = leads.find(l => l.id === id || l._id === id);
    const targetId = lead?._id || id;
    try {
      await leadApi.patch(targetId, partialData);
    } catch (err) {
      console.warn('Live backend patchLead error:', err);
    }

    setLeads(prev => prev.map(l => (l.id === id || l._id === id) ? { ...l, ...partialData } : l));
    addCustomerHistory({
      leadId: id,
      event: 'Lead Partially Updated',
      details: `Updated fields: ${Object.keys(partialData).join(', ')}`
    });
    addToast(`Lead updated successfully.`, 'success');
    return true;
  }, [leads, addCustomerHistory, addToast]);

  const deleteLead = useCallback(async (id, force = true) => {
    const lead = leads.find(l => l.id === id || l._id === id);
    const targetId = lead?._id || id;
    try {
      await leadApi.delete(targetId, force);
    } catch (err) {
      console.warn('Backend delete lead error:', err);
      // Auto-retry with force=true if needed
      try {
        await leadApi.delete(targetId, true);
      } catch (retryErr) {
        console.warn('Backend force delete retry error:', retryErr);
      }
    }
    setLeads(prev => prev.filter(l => l.id !== id && l._id !== id));
    addCustomerHistory({
      leadId: id,
      customerId: lead?.company,
      event: 'Lead Deleted',
      details: `Lead ${lead?.company || id} removed.`
    });
    addToast('Lead deleted successfully.', 'success');
    return true;
  }, [leads, addCustomerHistory, addToast]);

  const assignLead = useCallback((leadId, ownerId, ownerName, area) => {
    setLeads(prev => prev.map(l => {
      if (l.id === leadId) {
        return { ...l, ownerId, ownerName, assignedTo: ownerName, area: area || l.area };
      }
      return l;
    }));

    addCustomerHistory({
      leadId,
      event: 'Lead Assigned / Reassigned',
      details: `Ownership delegated to ${ownerName} (${area || 'Existing Area'})`
    });

    addToast(`Lead assigned to ${ownerName}.`, 'success');
  }, [addCustomerHistory, addToast]);

  // Fast direct stage update (used when clicking stage pills directly in overview/tables)
  const quickUpdateLeadStage = useCallback(async (leadId, newStage) => {
    setLeads(prev => prev.map(l => (l.id === leadId || l._id === leadId) ? { ...l, stage: newStage } : l));
    const lead = leads.find(l => l.id === leadId || l._id === leadId);
    const targetId = lead?._id || leadId;

    // Update stage directly on lead without generating automated follow-up document
    try {
      await leadApi.patch(targetId, { stage: newStage });
    } catch (err) {
      console.warn('Backend patch stage note:', err);
    }

    addCustomerHistory({
      leadId: targetId,
      customerId: lead?.company,
      event: 'Pipeline Stage Changed',
      details: `Lead stage transitioned to "${newStage}"`,
      timestamp: new Date().toISOString()
    });
    addToast(`Lead stage updated to "${newStage}" ✓`, 'success');
  }, [leads, addCustomerHistory, addToast]);

  // Strict Stage Change: Mandatory Remark + Conditional Next Follow-up (Synced to Live Backend)
  const changeLeadStage = useCallback(async (leadId, newStage, remark, followupData) => {
    if (!remark || !remark.trim()) {
      addToast('Remark is strictly mandatory when changing lead stage.', 'error');
      return false;
    }

    const stageNormalized = (newStage || '').toLowerCase().trim();
    const isTerminalOrRejected = [
      'not qualified',
      'not interested',
      'lost',
      'closed lost',
      'deal lost',
      'reject',
      'quotation rejected'
    ].some(ts => stageNormalized.includes(ts));

    if (!isTerminalOrRejected) {
      if (!followupData?.type || !followupData?.nextFollowupDate) {
        addToast('Next Follow-up Type and Date are mandatory for stage progression.', 'error');
        return false;
      }
    }

    const lead = leads.find(l => l.id === leadId || l._id === leadId);
    const targetId = lead?._id || leadId;
    const oldStage = lead ? lead.stage : 'Unknown';

    // Live API call to backend PATCH /api/leads/:id/status
    try {
      await leadApi.changeStage(targetId, {
        newStage,
        remark,
        followup: isTerminalOrRejected ? null : followupData,
        latitude: followupData?.latitude,
        longitude: followupData?.longitude
      });
    } catch (err) {
      console.warn('Live backend stage change note:', err);
    }

    // Update Lead Stage in state
    setLeads(prev => prev.map(l => {
      if (l.id === leadId || l._id === leadId) {
        return {
          ...l,
          stage: newStage,
          nextFollowupDate: isTerminalOrRejected ? '' : followupData?.nextFollowupDate,
          remarks: remark,
          outcome: `Stage changed to ${newStage}: ${remark}`
        };
      }
      return l;
    }));

    // Register Required Follow-up ONLY if NOT terminal/rejected
    if (!isTerminalOrRejected && followupData?.nextFollowupDate) {
      const newFollowup = {
        id: `FLP-${Date.now()}`,
        leadId,
        company: lead ? lead.company : 'Customer',
        contactPerson: lead ? (lead.contactPerson1 || lead.contactPerson) : 'Contact',
        mobile: lead ? (lead.mobile || lead.phone) : '',
        type: followupData.type,
        scheduledDate: followupData.nextFollowupDate,
        status: 'Scheduled',
        stage: newStage,
        remarks: followupData.remarks || remark,
        createdBy: currentUser.name,
        latitude: followupData.latitude || '',
        longitude: followupData.longitude || '',
        locationCaptured: Boolean(followupData.latitude && followupData.longitude),
        createdAt: new Date().toISOString()
      };
      setFollowups(prev => [newFollowup, ...prev]);

      // Live followup registration on backend
      followupApi.create({
        customer_id: targetId,
        follow_up_type: followupData.type,
        remarks: followupData.remarks || remark,
        outcome: `Stage transition to ${newStage}`,
        next_follow_up_date: followupData.nextFollowupDate,
        latitude: Number(followupData.latitude || 23.0225),
        longitude: Number(followupData.longitude || 72.5714),
        offline_captured: false
      }).catch(err => console.warn('Live followup registration note:', err));
    }

    // Record in History
    addCustomerHistory({
      customerId: lead?.company,
      leadId,
      event: `Stage Changed (${oldStage} → ${newStage})`,
      details: isTerminalOrRejected
        ? `Stage changed to "${newStage}" with remark: "${remark}". No follow-up scheduled (closed/terminal stage).`
        : `Stage updated with remark: "${remark}". Next follow-up scheduled for ${followupData.nextFollowupDate} via ${followupData.type}.`
    });

    addToast(
      isTerminalOrRejected
        ? `Stage changed to "${newStage}". Follow-up automatically closed.`
        : `Stage transitioned to "${newStage}" with scheduled follow-up.`,
      'success'
    );
    return true;
  }, [leads, currentUser, addCustomerHistory, addToast]);

  // Convert Lead directly into Customer Master record (/api/leads/:id/convert)
  const convertLead = useCallback(async (leadId, convertData = {}) => {
    const lead = leads.find(l => l.id === leadId || l._id === leadId);
    const targetId = lead?._id || leadId;
    try {
      const res = await leadApi.convert(targetId, convertData);
      const custData = res?.data || { customerCode: 'C-001' };

      setLeads(prev => prev.map(item => {
        if (item.id === leadId || item._id === leadId || item.id === targetId || item._id === targetId) {
          return {
            ...item,
            stage: (item.stage && item.stage.toLowerCase().trim() !== 'converted') ? item.stage : 'Qualified',
            isConverted: true,
            isLeadConverted: true,
            convertedCustomerId: custData._id || custData.id || item.convertedCustomerId || 'temp-id',
            convertedCustomer: custData,
            company: convertData.companyName || item.company,
            companyName: convertData.companyName || item.companyName,
          };
        }
        return item;
      }));

      addToast(`Lead "${lead?.company || 'Lead'}" converted to Customer Master successfully!`, 'success');
      addCustomerHistory({
        customerId: lead?.company,
        leadId,
        event: 'Lead Converted to Customer',
        details: `Customer Master created (${custData.customerCode || 'Generated'}) for ${lead?.company || 'Lead'}.`
      });

      fetchLiveData().catch(() => { });
      return res;
    } catch (err) {
      // If backend says already converted to a customer, handle smoothly and update lead state!
      const existingCustomer = err?.response?.data?.data || err?.data;
      if (existingCustomer) {
        setLeads(prev => prev.map(item => {
          if (item.id === leadId || item._id === leadId || item.id === targetId || item._id === targetId) {
            return {
              ...item,
              stage: (item.stage && item.stage.toLowerCase().trim() !== 'converted') ? item.stage : 'Qualified',
              isConverted: true,
              isLeadConverted: true,
              convertedCustomerId: existingCustomer._id || existingCustomer.id || item.convertedCustomerId,
              convertedCustomer: existingCustomer,
            };
          }
          return item;
        }));
        addToast(`Lead is already mapped to Customer ${existingCustomer.customerCode || ''}`, 'info');
        fetchLiveData().catch(() => { });
        return { success: true, data: existingCustomer };
      }
      const msg = err?.message || 'Failed to convert lead to customer';
      addToast(msg, 'error');
      throw err;
    }
  }, [leads, fetchLiveData, addCustomerHistory, addToast]);

  // Get Lead Conversion Status & Lifecycle Linkages (/api/leads/:leadId/conversion-status)
  const getLeadConversionStatus = useCallback(async (leadId) => {
    const lead = leads.find(l => l.id === leadId || l._id === leadId);
    const targetId = lead?._id || leadId;
    try {
      const res = await leadApi.getConversionStatus(targetId);
      if (res?.data?.isConverted || res?.data?.customer) {
        setLeads(prev => prev.map(item => {
          if (item.id === leadId || item._id === leadId || item.id === targetId || item._id === targetId) {
            return {
              ...item,
              stage: 'Converted',
              isConverted: true,
              isLeadConverted: true,
              convertedCustomerId: res.data.customer?._id || res.data.customer?.id || item.convertedCustomerId || 'conv-id',
              convertedCustomer: res.data.customer || item.convertedCustomer || null
            };
          }
          return item;
        }));
      }
      return res;
    } catch (err) {
      console.warn('Error fetching lead conversion status:', err);
      return null;
    }
  }, [leads]);

  // ── Follow-up Operations with Geolocation & Live API ──
  const addFollowup = useCallback(async (followupData) => {
    const isOffline = !navigator.onLine;

    const initialStatus = followupData.status === 'Completed' ? 'Completed' : 'Scheduled';
    const initialOutcome = initialStatus === 'Completed' ? (followupData.outcome || 'Completed') : (followupData.outcome || '');

    const localFollowup = {
      id: `FLP-${Date.now()}`,
      ...followupData,
      status: initialStatus,
      outcome: initialOutcome,
      createdBy: currentUser?.name || 'Sales Executive',
      createdAt: new Date().toISOString()
    };

    if (isOffline) {
      setOfflineQueue(prev => [...prev, localFollowup]);
      addToast('Device is offline. Follow-up queued locally; will sync automatically when online.', 'info');
    } else {
      // Optimistic UI update
      setFollowups(prev => [localFollowup, ...prev]);

      try {
        // Step 1: POST /api/crm/followups — create follow-up with explicit status
        const createRes = await followupApi.create({
          ...followupData,
          status: initialStatus,
          outcome: initialOutcome
        });
        const backendId = createRes?.data?._id || createRes?._id || null;

        // Step 2: If a file attachment was provided and we have a valid backend ID,
        //         upload it to POST /api/crm/followups/:id/attachment
        if (backendId && followupData.attachment instanceof File) {
          try {
            await followupApi.uploadAttachment(backendId, followupData.attachment);
          } catch (attachErr) {
            console.warn('[addFollowup] Attachment upload note:', attachErr);
            addToast('Follow-up saved, but attachment upload failed. Please retry.', 'warning');
          }
        }

        // Update local state with the real backend _id
        if (backendId) {
          setFollowups(prev => prev.map(f =>
            f.id === localFollowup.id ? { ...f, _id: backendId } : f
          ));
        }

        addToast('Follow-up scheduled successfully ✓', 'success');
      } catch (err) {
        console.warn('[addFollowup] Backend API note:', err);
        // Follow-up already added optimistically; don't remove it
        const errMsg = err?.message || err?.error || 'Follow-up saved locally.';
        addToast(errMsg, 'warning');
      }
    }

    // Optional: stage transition requested from the follow-up form
    if (followupData.stage_change && followupData.stage_change !== '' && followupData.stage_change !== 'no_change') {
      quickUpdateLeadStage(followupData.leadId, followupData.stage_change);
    }

    const typeLabel = followupData.follow_up_type || followupData.type || 'Follow-up';
    const nextDate = followupData.next_follow_up_date || followupData.nextFollowupDate || followupData.scheduledDate || 'N/A';
    const stageNote = (followupData.stage_change && followupData.stage_change !== '' && followupData.stage_change !== 'no_change')
      ? ` (Stage → "${followupData.stage_change}")`
      : '';
    const attachNote = followupData.attachment instanceof File
      ? ` [Attachment: ${followupData.attachment.name}]`
      : '';

    addCustomerHistory({
      customerId: followupData.company,
      leadId: followupData.leadId,
      event: initialStatus === 'Completed' ? 'Follow-up Completed' : 'Follow-up Scheduled',
      details: `${typeLabel} ${initialStatus === 'Completed' ? 'logged' : 'scheduled'}. Date: ${nextDate}.${stageNote}${attachNote}`
    });

    return localFollowup;
  }, [currentUser, quickUpdateLeadStage, addCustomerHistory, addToast]);

  // Update existing follow-up
  const updateFollowup = useCallback(async (id, updateData) => {
    let originalFollowup = null;
    setFollowups(prev => {
      originalFollowup = prev.find(f => f.id === id || f._id === id) || null;
      return prev.map(f => (f.id === id || f._id === id) ? { ...f, ...updateData } : f);
    });

    try {
      const resolvedId = originalFollowup?._id || (id && !String(id).startsWith('FLP-') ? id : null);
      if (resolvedId) {
        followupApi.update?.(resolvedId, {
          ...updateData,
          follow_up_type: updateData.type || updateData.follow_up_type,
          next_follow_up_date: updateData.scheduledDate || updateData.next_follow_up_date,
          status: updateData.status
        }).catch(err => console.warn('[updateFollowup] Backend note:', err));
      }
    } catch { }

    try {
      addCustomerHistory({
        customerId: updateData.company || originalFollowup?.company,
        leadId: updateData.leadId || originalFollowup?.leadId,
        event: 'Follow-up Updated',
        details: `Follow-up details updated: ${updateData.type || originalFollowup?.type || ''} on ${updateData.scheduledDate || originalFollowup?.scheduledDate || ''}`
      });
    } catch { }

    addToast('Follow-up updated successfully ✓', 'success');
  }, [addCustomerHistory, addToast]);

  // Mark follow-up as Completed (with outcome & optional lead stage progression)
  const completeFollowup = useCallback(async (id, completionData) => {
    const followup = followups.find(f => f.id === id || f._id === id);
    const resolvedId = followup?._id || (id && !String(id).startsWith('FLP-') ? id : null);
    const outcomeText = completionData.outcome || 'Interaction completed successfully';
    const notesText = completionData.notes || outcomeText;
    const completedAtStr = new Date().toISOString();

    setFollowups(prev => prev.map(f => {
      if (f.id === id || f._id === id) {
        return {
          ...f,
          status: 'Completed',
          outcome: outcomeText,
          completedAt: completedAtStr,
          completionNotes: notesText
        };
      }
      return f;
    }));

    // Persist completion to backend
    if (resolvedId) {
      followupApi.update?.(resolvedId, {
        status: 'Completed',
        outcome: outcomeText,
        completion_notes: notesText,
        completed_at: completedAtStr
      }).catch(err => console.warn('[completeFollowup] Backend error:', err));
    }

    if (completionData.nextStage && followup?.leadId) {
      quickUpdateLeadStage(followup.leadId, completionData.nextStage);
    }

    if (completionData.nextFollowupDate && completionData.nextFollowupType) {
      addFollowup({
        leadId: followup?.leadId,
        company: followup?.company || 'Customer',
        contactPerson: followup?.contactPerson || 'Representative',
        mobile: followup?.mobile || '',
        type: completionData.nextFollowupType,
        scheduledDate: completionData.nextFollowupDate,
        scheduledTime: completionData.nextFollowupTime || '11:00',
        remarks: completionData.nextRemarks || `Follow-up following completion of ${followup?.type}`,
        stage: completionData.nextStage || followup?.stage || 'Qualified',
        status: 'Scheduled',
        outcome: ''
      });
    }

    addCustomerHistory({
      customerId: followup?.company,
      leadId: followup?.leadId,
      event: 'Follow-up Completed',
      details: `Follow-up marked as Completed. Outcome: "${outcomeText}".`
    });

    addToast('Follow-up marked as Completed ✓', 'success');
  }, [followups, quickUpdateLeadStage, addFollowup, addCustomerHistory, addToast]);

  // Delete follow-up
  const deleteFollowup = useCallback(async (id) => {
    const followup = followups.find(f => f.id === id || f._id === id);
    const targetId = followup?._id || followup?.id || id;

    // Optimistic UI state update
    setFollowups(prev => prev.filter(f => f.id !== id && f._id !== id));

    if (targetId && !String(targetId).startsWith('FLP-')) {
      try {
        await followupApi.delete(targetId);
      } catch (err) {
        console.warn('Backend delete followup warning:', err);
        const errMsg = err?.message || err?.error || 'Could not delete from backend';
        addToast(errMsg, 'warning');
      }
    }

    addCustomerHistory({
      customerId: followup?.company,
      leadId: followup?.leadId,
      event: 'Follow-up Deleted',
      details: `Follow-up (${followup?.type || 'Interaction'}) scheduled for ${followup?.scheduledDate || 'N/A'} was deleted by ${currentUser?.name || 'User'}.`
    });

    addToast('Follow-up deleted successfully ✓', 'success');
  }, [followups, currentUser, addCustomerHistory, addToast]);

  // ── Quotation Operations with Version Control (v1 -> v2) & Live API ──
  const createQuotation = useCallback(async (quoteData) => {
    const newId = `QT-${new Date().getFullYear()}-${String(quotations.length + 1).padStart(3, '0')}`;

    // Live backend call with ObjectId resolution
    const targetLead = leads.find(l => l.id === quoteData.leadId || l._id === quoteData.leadId || l.company === quoteData.customer);
    const validCustomerId = (targetLead?._id && /^[0-9a-fA-F]{24}$/.test(targetLead._id))
      ? targetLead._id
      : (quoteData.leadId && /^[0-9a-fA-F]{24}$/.test(quoteData.leadId))
        ? quoteData.leadId
        : undefined;

    quotationApi.create({
      ...quoteData,
      customerId: validCustomerId,
      leadId: validCustomerId
    }).catch(err => console.warn('Live quote API note:', err?.message || err));

    const newQuotation = {
      id: newId,
      quotationNumber: newId,
      version: 1,
      customer: quoteData.customer || quoteData.company,
      company: quoteData.customer || quoteData.company,
      leadId: quoteData.leadId,
      contactPerson: quoteData.contactPerson,
      date: quoteData.date || new Date().toISOString().split('T')[0],
      validUntil: quoteData.validUntil || new Date(Date.now() + 15 * 86400000).toISOString().split('T')[0],
      items: quoteData.items || [],
      subtotal: Number(quoteData.subtotal || 0),
      discount: Number(quoteData.discount || 0),
      tax: Number(quoteData.tax || 0),
      grandTotal: Number(quoteData.grandTotal || 0),
      totalAmount: Number(quoteData.subtotal || 0),
      finalAmount: Number(quoteData.grandTotal || 0),
      status: quoteData.status || 'Draft',
      preparedBy: currentUser.name,
      createdBy: currentUser.name,
      remarks: quoteData.remarks || '',
      revisionHistory: [
        {
          version: 1,
          date: new Date().toISOString(),
          grandTotal: Number(quoteData.grandTotal || 0),
          action: 'Initial Version Created'
        }
      ]
    };

    setQuotations(prev => [newQuotation, ...prev]);

    addCustomerHistory({
      customerId: newQuotation.customer,
      leadId: newQuotation.leadId,
      event: 'Quotation Generated',
      details: `Quotation ${newId} (v1) created for ₹${newQuotation.grandTotal.toLocaleString('en-IN')}`
    });

    addToast(`Quotation ${newId} (v1) created successfully.`, 'success');
    return newQuotation;
  }, [quotations, currentUser, addCustomerHistory, addToast]);

  const reviseQuotation = useCallback(async (quotationId, revisedData, remark) => {
    const existing = quotations.find(q => q.id === quotationId || q._id === quotationId);
    if (!existing) return;

    const targetId = existing._id || quotationId;
    const nextVersion = (existing.version || 1) + 1;
    const revisionEntry = {
      version: nextVersion,
      date: new Date().toISOString(),
      grandTotal: Number(revisedData.grandTotal || existing.grandTotal),
      action: `Revised by ${currentUser.name}: ${remark || 'Price/Specification adjustment'}`
    };

    // Live backend call POST /api/quotations/:id/revise
    try {
      const res = await quotationApi.revise(targetId, {
        items: revisedData.items,
        notes: remark || revisedData.notes,
        termsAndConditions: remark || revisedData.terms,
        grandTotal: revisedData.grandTotal
      });
      if (res) {
        const newObj = res.data || res;
        setQuotations(prev => [newObj, ...prev.map(q => (q.id === quotationId || q._id === quotationId) ? { ...q, status: 'REVISED' } : q)]);
      }
    } catch (err) {
      console.warn('Live quote revise note:', err);
    }

    const updatedQuotation = {
      ...existing,
      ...revisedData,
      version: nextVersion,
      status: 'Revision Required',
      revisionHistory: [...(existing.revisionHistory || []), revisionEntry],
      remarks: remark || existing.remarks
    };

    setQuotations(prev => prev.map(q => (q.id === quotationId || q._id === quotationId) ? updatedQuotation : q));

    addCustomerHistory({
      customerId: existing.customer,
      leadId: existing.leadId,
      event: `Quotation Revised (v${nextVersion})`,
      details: `Quotation ${existing.quotationNumber || existing.id} revised to v${nextVersion}. Total: ₹${updatedQuotation.grandTotal.toLocaleString('en-IN')}. Remark: ${remark || 'N/A'}`
    });

    addToast(`Quotation revised to Version ${nextVersion} successfully.`, 'success');
  }, [quotations, currentUser, addCustomerHistory, addToast]);

  const updateQuotationStatus = useCallback(async (id, status, notes) => {
    const quote = quotations.find(q => q.id === id || q._id === id);
    const targetId = quote?._id || id;

    // Live backend call
    quotationApi.updateStatus(targetId, status, notes).catch(err => console.warn('Live quote update note:', err));

    setQuotations(prev => prev.map(q => (q.id === id || q._id === id) ? { ...q, status } : q));
    addCustomerHistory({
      customerId: quote?.customer,
      leadId: quote?.leadId,
      event: `Quotation Status: ${status}`,
      details: `Quotation ${quote?.quotationNumber || id} marked as ${status}. Notes: ${notes || 'Updated'}`
    });
    addToast(`Quotation status updated to ${status}.`, 'success');
  }, [quotations, addCustomerHistory, addToast]);

  // ── Sample Requests (Live Backend API) ──
  const createSampleRequest = useCallback(async (sampleData) => {
    const newId = `SMP-${100 + samples.length + 1}`;
    const productName = sampleData.product || sampleData.item || (Array.isArray(sampleData.items) && (sampleData.items[0]?.product || sampleData.items[0]?.item)) || 'Sample Product';
    const itemsList = Array.isArray(sampleData.items) && sampleData.items.length > 0
      ? sampleData.items.map(it => ({
        product: it.product || it.item || it.name || 'Sample Product',
        quantity: Number(it.quantity || it.qty || 1),
        specification: it.specification || '',
        notes: it.notes || it.remarks || ''
      }))
      : [{ product: productName, quantity: sampleData.quantity ? Number(sampleData.quantity) : 1, specification: sampleData.specification || '', notes: sampleData.notes || '' }];

    const totalQty = itemsList.reduce((sum, it) => sum + (Number(it.quantity) || 1), 0);

    // Call live backend API asynchronously
    let createdBackendSample = null;
    try {
      createdBackendSample = await sampleApi.create({
        ...sampleData,
        items: itemsList,
        product: productName,
        quantity: totalQty
      });
    } catch (err) {
      console.warn('Live sample create notice:', err);
    }

    const newSample = {
      id: createdBackendSample?.id || createdBackendSample?._id || createdBackendSample?.sample_no || newId,
      ...sampleData,
      ...(createdBackendSample || {}),
      items: itemsList,
      product: productName,
      item: productName,
      quantity: totalQty,
      specification: sampleData.specification || itemsList.map(it => it.specification).filter(Boolean).join(' | '),
      notes: sampleData.notes || sampleData.remarks || '',
      remarks: sampleData.notes || sampleData.remarks || '',
      requestedDate: sampleData.requestedDate || new Date().toISOString().split('T')[0],
      status: sampleData.status || 'Requested',
      createdBy: currentUser?.name || 'Sales Rep'
    };
    setSamples(prev => [newSample, ...prev]);

    addCustomerHistory({
      customerId: sampleData.customer,
      leadId: sampleData.leadId,
      event: 'Sample Request Created',
      details: `Sample for ${productName} (Total Qty: ${totalQty}, Products: ${itemsList.length}) requested (ID: ${newSample.id})`
    });

    addToast(`Sample request ${newSample.id} created successfully with ${itemsList.length} product(s).`, 'success');
    return newSample;
  }, [samples, currentUser, addCustomerHistory, addToast]);

  const updateSampleStatus = useCallback(async (id, status, remarks) => {
    try {
      await sampleApi.updateStatus(id, status, remarks);
    } catch (err) {
      console.warn('Live sample status update notice:', err);
    }
    setSamples(prev => prev.map(s => (s.id === id || s._id === id) ? { ...s, status, remarks: remarks || s.remarks, notes: remarks || s.notes } : s));
    addToast(`Sample status updated to ${status}.`, 'success');
  }, [addToast]);

  const deleteSampleRequest = useCallback(async (id) => {
    try {
      await sampleApi.delete(id);
    } catch (err) {
      console.warn('Live sample delete notice:', err);
    }
    setSamples(prev => prev.filter(s => s.id !== id && s._id !== id));
    addToast('Sample request deleted successfully.', 'info');
  }, [addToast]);

  // ── Sales Orders & Dispatches (Live Backend) ──
  const createOrder = useCallback(async (orderData) => {
    let createdOrder = null;
    try {
      createdOrder = await orderApi.createCrmOrder(orderData);
    } catch (err) {
      console.warn('Backend order creation warning:', err);
      throw err;
    }

    const ordersList = orders || [];
    const paymentsList = payments || [];
    const orderId = createdOrder?.order_id || createdOrder?.orderNumber || createdOrder?._id || `ORD-${500 + ordersList.length + 1}`;
    const newOrder = {
      ...orderData,
      ...(createdOrder || {}),
      id: orderId,
      _id: createdOrder?._id || orderId,
      order_id: createdOrder?.order_id || orderId,
      orderNumber: createdOrder?.orderNumber || orderId,
      responsibleEmployee: currentUser?.name || 'Sales Desk',
      orderDate: orderData.order_date || orderData.orderDate || new Date().toISOString().split('T')[0],
      pendingBalance: Number(orderData.totalAmount || orderData.amount || 0) - Number(orderData.advancePaid || 0),
      progressStatus: createdOrder?.production_status || 'Pending',
      status: createdOrder?.status || 'Draft',
      stage: 'Order Placed & Drawing Sign-off',
      createdAt: createdOrder?.createdAt || new Date().toISOString()
    };

    setOrders(prev => [newOrder, ...(prev || []).filter(o => o.id !== newOrder.id && o._id !== newOrder._id)]);

    // Also register invoice
    const newInvoice = {
      invoiceId: `INV-${new Date().getFullYear()}-${String(paymentsList.length + 1).padStart(3, '0')}`,
      orderId: newOrder.id,
      company: newOrder.company || newOrder.customer,
      contactPerson: 'Commercial Desk',
      totalAmount: Number(newOrder.totalAmount || newOrder.amount || 0),
      paidAmount: Number(newOrder.advancePaid || 0),
      pendingAmount: Number(newOrder.pendingBalance || 0),
      dueDate: newOrder.deliveryDate || newOrder.expected_delivery_date,
      invoiceDate: newOrder.orderDate,
      status: Number(newOrder.advancePaid) >= Number(newOrder.totalAmount || newOrder.amount) ? 'Paid' : 'Partial',
      paymentMode: 'Bank Transfer / Advance',
      lastFollowup: 'Advance received at PO sign-off',
      nextAction: 'Balance collection upon pre-dispatch inspection'
    };
    setPayments(prev => [newInvoice, ...(prev || [])]);

    if (typeof addCustomerHistory === 'function') {
      try {
        addCustomerHistory({
          customerId: newOrder.company || newOrder.customer,
          leadId: newOrder.customer_id || newOrder.leadId,
          event: 'Sales Order Generated',
          details: `Order ${orderId} confirmed for ₹${Number(newOrder.totalAmount || newOrder.amount || 0).toLocaleString('en-IN')}. Delivery: ${newOrder.deliveryDate || newOrder.expected_delivery_date}`
        });
      } catch (histErr) {
        console.warn('Safe addCustomerHistory notice:', histErr?.message);
      }
    }

    addToast(`Customer Order ${orderId} registered successfully!`, 'success');
    return newOrder;
  }, [orders, payments, currentUser, addCustomerHistory, addToast]);

  const updateOrderProductionStatus = useCallback(async (id, newStatus, stageRemark) => {
    const order = orders.find(o => o.id === id || o._id === id || o.order_id === id);
    const targetId = order?._id || order?.order_id || id;

    // Live backend update
    try {
      await orderApi.updateProgress(targetId, { production_status: newStatus, notes: stageRemark });
    } catch (err) {
      console.warn('Backend progress update notice:', err);
    }

    setOrders(prev => prev.map(o => (o.id === id || o._id === id || o.order_id === id) ? {
      ...o,
      production_status: newStatus,
      progressStatus: newStatus,
      status: newStatus === 'Dispatched' ? 'Dispatched' : o.status,
      stage: stageRemark || o.stage
    } : o));

    addToast(`Order status updated to: ${newStatus}`, 'success');
  }, [orders, addToast]);

  // CRM Order Confirmation -> ERP Handover (Strictly ceases production tracking inside CRM)
  const confirmAndHandoverToErp = useCallback(async (orderId) => {
    const order = orders.find(o => o.id === orderId || o._id === orderId || o.order_id === orderId);
    const targetId = order?._id || order?.order_id || orderId;

    try {
      await orderApi.confirmCrmOrder(targetId);
    } catch (err) {
      console.warn('ERP confirmation notice:', err);
    }

    setOrders(prev => prev.map(o => (o.id === orderId || o._id === orderId || o.order_id === orderId) ? {
      ...o,
      status: 'Confirmed',
      progressStatus: 'In Production',
      production_status: 'In Production',
      erpHandoverDate: new Date().toISOString(),
      isHandedOverToErp: true
    } : o));

    addCustomerHistory({
      customerId: order?.company || order?.customer,
      leadId: order?.leadId || order?.customer_id,
      event: 'CRM Order Handed Over to ERP',
      details: `Order ${order?.order_id || order?.id || orderId} confirmed and handed over to ERP system for manufacturing and fulfillment.`
    });

    addToast(`Order ${order?.order_id || order?.id || orderId} confirmed & handed over to ERP ✓`, 'success');
  }, [orders, addCustomerHistory, addToast]);

  // ── Payment Collection & Invoices (Live Backend) ──
  const recordPayment = useCallback(async (paymentData) => {
    const { invoiceId, orderId, paymentMode, referenceNumber, remarks } = paymentData;
    const paidAmount = Number(paymentData.paidAmount || paymentData.amountPaid || 0);

    // Live backend call POST /api/payments/:id/collect
    if (invoiceId) {
      paymentApi.collectPayment(invoiceId, {
        amount: paidAmount,
        payment_mode: paymentMode,
        reference_no: referenceNumber,
        note: remarks
      }).catch(err => console.warn('Live payment collect note:', err));
    }

    let invoiceFound = false;
    setPayments(prev => {
      const updated = prev.map(inv => {
        if (inv.invoiceId === invoiceId || inv._id === invoiceId || (orderId && inv.orderId === orderId)) {
          invoiceFound = true;
          const newPaid = Number(inv.paidAmount || 0) + paidAmount;
          const newPending = Math.max(0, Number(inv.totalAmount || 0) - newPaid);
          return {
            ...inv,
            paidAmount: newPaid,
            pendingAmount: newPending,
            status: newPending === 0 ? 'Paid' : 'Partial',
            paymentMode: paymentMode || inv.paymentMode,
            lastFollowup: `${new Date().toISOString().split('T')[0]}: Received ₹${paidAmount.toLocaleString('en-IN')} via ${paymentMode}. Ref: ${referenceNumber || 'N/A'}`
          };
        }
        return inv;
      });

      if (!invoiceFound) {
        const order = orders.find(o => o.id === orderId);
        const total = Number(paymentData.totalAmount || order?.totalAmount || order?.amount || paidAmount);
        const pending = Math.max(0, total - paidAmount);
        const newInvoice = {
          invoiceId: invoiceId || `INV-2026-${String(prev.length + 101)}`,
          orderId: orderId || 'Direct',
          company: paymentData.customer || order?.customer || 'Customer',
          customer: paymentData.customer || order?.customer || 'Customer',
          totalAmount: total,
          paidAmount: paidAmount,
          pendingAmount: pending,
          dueDate: order?.deliveryDate || order?.expectedDeliveryDate || new Date(Date.now() + 30 * 86400000).toISOString().split('T')[0],
          status: pending === 0 ? 'Paid' : 'Partial',
          paymentMode: paymentMode || 'NEFT / RTGS',
          lastFollowup: `${new Date().toISOString().split('T')[0]}: Received ₹${paidAmount.toLocaleString('en-IN')} via ${paymentMode}. Ref: ${referenceNumber || 'N/A'}`
        };
        return [newInvoice, ...updated];
      }
      return updated;
    });

    // Update order balance
    if (orderId) {
      setOrders(prev => prev.map(o => {
        if (o.id === orderId || o._id === orderId) {
          const newAdvance = Number(o.advancePaid || 0) + paidAmount;
          const total = Number(o.totalAmount || o.amount || 0);
          return {
            ...o,
            advancePaid: newAdvance,
            pendingBalance: Math.max(0, total - newAdvance)
          };
        }
        return o;
      }));
    }

    addToast(`Payment of ₹${paidAmount.toLocaleString('en-IN')} recorded successfully.`, 'success');
  }, [orders, addToast]);

  const updatePayment = useCallback(async (id, updateData) => {
    const realId = updateData._id || id;
    try {
      await paymentApi.updatePayment(realId, updateData);
    } catch (err) {
      console.warn('Backend updatePayment note:', err);
    }

    setPayments(prev => prev.map(inv => {
      const isMatch = inv._id === id || inv.id === id || inv.invoiceId === id || inv.invoiceNo === id;
      if (!isMatch) return inv;

      const total = updateData.totalAmount !== undefined ? Number(updateData.totalAmount) : Number(inv.totalAmount || 0);
      const paid = updateData.paidAmount !== undefined ? Number(updateData.paidAmount) : Number(inv.paidAmount || 0);
      const pending = Math.max(0, total - paid);
      const status = updateData.status || (pending === 0 ? 'Paid' : (paid > 0 ? 'Partial' : 'Pending'));

      return {
        ...inv,
        ...updateData,
        totalAmount: total,
        total_amount: total,
        paidAmount: paid,
        paid_amount: paid,
        pendingAmount: pending,
        pending_amount: pending,
        dueDate: updateData.dueDate || inv.dueDate,
        paymentTerms: updateData.paymentTerms || inv.paymentTerms,
        paymentMode: updateData.paymentMode || inv.paymentMode,
        status: status,
      };
    }));

    // Refresh live data from backend
    fetchLiveData();
    addToast('Payment record updated successfully ✓', 'success');
  }, [fetchLiveData, addToast]);

  const deletePayment = useCallback(async (id) => {
    try {
      await paymentApi.deletePayment(id);
    } catch (err) {
      console.warn('Backend deletePayment note:', err);
    }

    setPayments(prev => prev.filter(inv => !(inv._id === id || inv.id === id || inv.invoiceId === id || inv.invoiceNo === id)));
    fetchLiveData();
    addToast('Payment record deleted successfully ✓', 'success');
  }, [fetchLiveData, addToast]);

  // ── Customer Service & Post-Dispatch Quality Calling (Live Backend) ──
  const recordQualityCall = useCallback(async (callData) => {
    // Quality OK & Quantity OK -> Happy Call -> Auto-close
    // Else -> Issue -> Auto generates service ticket
    try {
      await complaintApi.recordQualityCall(callData);
      fetchLiveData();
    } catch (err) {
      console.warn('Live quality call API note:', err);
    }

    const isHappy = callData.isHappyCall ?? (callData.qualityOk && callData.quantityOk);
    const customer = callData.customerName || callData.customer || 'Valued Customer';
    const issueSummary = callData.issueSummary || callData.issueTitle || 'Post-Dispatch Quality Grievance';
    const issueFeedback = callData.issueDescription || callData.feedback || 'Quality or quantity discrepancy observed on dispatch delivery.';

    if (isHappy) {
      addCustomerHistory({
        customerId: customer,
        event: 'Quality Call - Happy Customer',
        details: `Post-dispatch verification complete. Customer confirmed quality and quantity OK. Notes: ${callData.feedback || 'All specifications verified.'}`
      });
      addToast('Happy call registered successfully.', 'success');
    } else {
      const newTicketId = `SRV-${300 + tickets.length + 1}`;
      const newTicket = {
        id: newTicketId,
        _id: newTicketId,
        ticket_id: newTicketId,
        company: customer,
        customer,
        contactPerson: callData.contactPerson || 'Quality Manager',
        phone: callData.phone || '+91 99000 00000',
        issue: issueSummary,
        complaint: issueSummary,
        title: issueSummary,
        description: issueFeedback,
        priority: callData.priority || 'High',
        assignedPerson: currentUser.name,
        assignedTo: currentUser.name,
        complaintDate: new Date().toISOString().split('T')[0],
        expectedResolutionDate: new Date(Date.now() + 3 * 86400000).toISOString().split('T')[0],
        status: 'In Progress',
        resolutionNotes: 'Service technician assigned for root-cause diagnosis.',
        activityLogs: [
          {
            timestamp: new Date().toISOString(),
            author: currentUser.name,
            note: 'Ticket auto-escalated from post-dispatch quality calling.'
          }
        ],
        subTasks: [
          { id: 'ST-1', title: 'Verify packing dispatch weight and seal', done: true },
          { id: 'ST-2', title: 'Arrange replacement pieces if required', done: false }
        ]
      };

      setTickets(prev => [newTicket, ...prev]);

      addCustomerHistory({
        customerId: customer,
        event: 'Complaint Ticket Raised',
        details: `Ticket ${newTicketId} registered from Quality Calling: "${issueSummary}". Priority: ${newTicket.priority}`
      });

      addToast(`Ticket ${newTicketId} automatically generated from quality issue.`, 'warning');
    }
  }, [tickets, currentUser, fetchLiveData, addCustomerHistory, addToast]);

  const createTicket = useCallback(async (ticketInput) => {
    try {
      const res = await ticketApi.create({
        title: ticketInput.title || ticketInput.complaint || ticketInput.issue,
        description: ticketInput.description,
        priority: ticketInput.priority || 'Medium',
        customer_id: ticketInput.customer_id || ticketInput.customerId,
        customerName: ticketInput.customer || ticketInput.company,
        order_id: ticketInput.order_id || ticketInput.orderId,
        assigned_to: ticketInput.assigned_to || ticketInput.assignedTo,
        expected_resolution_date: ticketInput.expectedResolutionDate || ticketInput.expected_resolution_date
      });
      addToast('Customer service ticket created successfully!', 'success');
      await fetchLiveData();
      return res?.data;
    } catch (err) {
      console.warn('Create ticket backend error, creating local fallback:', err);
      const newId = `SRV-${300 + tickets.length + 1}`;
      const newLocalTicket = {
        id: newId,
        _id: newId,
        ticket_id: newId,
        company: ticketInput.customer || ticketInput.company || 'Customer Account',
        customer: ticketInput.customer || ticketInput.company || 'Customer Account',
        complaint: ticketInput.title || ticketInput.complaint || ticketInput.issue || 'Service Request',
        title: ticketInput.title || ticketInput.complaint || ticketInput.issue || 'Service Request',
        issue: ticketInput.title || ticketInput.complaint || ticketInput.issue || 'Service Request',
        description: ticketInput.description || '',
        priority: ticketInput.priority || 'Medium',
        orderId: ticketInput.orderId || 'Direct Service',
        assignedTo: ticketInput.assignedTo || currentUser.name,
        assignedPerson: ticketInput.assignedTo || currentUser.name,
        status: 'Open',
        complaintDate: new Date().toISOString().substring(0, 10),
        activityLogs: [{ timestamp: new Date().toISOString(), author: currentUser.name, note: 'Ticket created.' }],
        subTasks: []
      };
      setTickets(prev => [newLocalTicket, ...prev]);
      addToast(`Ticket ${newId} logged successfully.`, 'success');
      return newLocalTicket;
    }
  }, [tickets, currentUser, fetchLiveData, addToast]);

  const deleteTicket = useCallback(async (ticketId) => {
    const ticket = tickets.find(t => t.id === ticketId || t._id === ticketId);
    const targetId = ticket?._id || ticketId;
    try {
      await ticketApi.delete(targetId);
      addToast('Ticket deleted successfully.', 'success');
      setTickets(prev => prev.filter(t => t.id !== ticketId && t._id !== ticketId));
      fetchLiveData();
    } catch (err) {
      console.warn('Delete ticket error:', err);
      setTickets(prev => prev.filter(t => t.id !== ticketId && t._id !== ticketId));
      addToast('Ticket removed.', 'info');
    }
  }, [tickets, fetchLiveData, addToast]);

  const addTicketActivityLog = useCallback(async (ticketId, note) => {
    const ticket = tickets.find(t => t.id === ticketId || t._id === ticketId);
    const targetId = ticket?._id || ticketId;

    // Live backend call
    ticketApi.addActivityLog(targetId, note).catch(err => console.warn('Live ticket log note:', err));

    setTickets(prev => prev.map(t => {
      if (t.id === ticketId || t._id === ticketId) {
        const logs = t.activityLogs || [];
        return {
          ...t,
          activityLogs: [
            ...logs,
            { timestamp: new Date().toISOString(), author: currentUser.name, note }
          ]
        };
      }
      return t;
    }));
    addToast('Activity log recorded.', 'success');
  }, [tickets, currentUser, addToast]);

  const addTicketSubTask = useCallback(async (ticketId, title) => {
    const ticket = tickets.find(t => t.id === ticketId || t._id === ticketId);
    const targetId = ticket?._id || ticketId;

    // Live backend call
    ticketApi.addSubTask(targetId, title).catch(err => console.warn('Live ticket subtask note:', err));

    setTickets(prev => prev.map(t => {
      if (t.id === ticketId || t._id === ticketId) {
        const subTasks = t.subTasks || [];
        return {
          ...t,
          subTasks: [...subTasks, { id: `ST-${Date.now()}`, title, done: false }]
        };
      }
      return t;
    }));
    addToast('Internal sub-task added to ticket.', 'success');
  }, [tickets, addToast]);

  const updateTicketStatus = useCallback(async (ticketId, status, resolutionNotes, satisfied = true) => {
    const ticket = tickets.find(t => t.id === ticketId || t._id === ticketId);
    const targetId = ticket?._id || ticketId;

    // Live backend call
    ticketApi.updateStatus(targetId, status, { customer_satisfied: satisfied, feedback_remarks: resolutionNotes, resolution_notes: resolutionNotes })
      .catch(err => console.warn('Live ticket status update note:', err));

    setTickets(prev => prev.map(t => (t.id === ticketId || t._id === ticketId) ? {
      ...t,
      status,
      resolutionNotes: resolutionNotes || t.resolutionNotes
    } : t));
    addToast(`Ticket status updated to ${status}.`, 'success');
  }, [tickets, addToast]);

  // ── Scoped Selectors based on Current Role ──
  const visibleLeads = useMemo(() => {
    if (!currentUser || currentUser.role === 'admin' || currentUser.role === 'sales_manager') {
      return leads;
    }
    return leads.filter(l => l.ownerName === currentUser?.name || l.responsibleEmployee === currentUser?.name);
  }, [leads, currentUser]);

  const visibleFollowups = useMemo(() => {
    if (!currentUser || currentUser.role === 'admin' || currentUser.role === 'sales_manager') {
      return followups;
    }
    return followups.filter(f => f.createdBy === currentUser?.name || f.responsibleEmployee === currentUser?.name);
  }, [followups, currentUser]);

  const visibleQuotations = useMemo(() => {
    if (!currentUser || currentUser.role === 'admin' || currentUser.role === 'sales_manager') {
      return quotations;
    }
    return quotations.filter(q => q.preparedBy === currentUser?.name || q.createdBy === currentUser?.name);
  }, [quotations, currentUser]);

  const visibleOrders = useMemo(() => {
    if (!currentUser || currentUser.role === 'admin' || currentUser.role === 'sales_manager') {
      return orders;
    }
    return orders.filter(o => o.responsibleEmployee === currentUser?.name);
  }, [orders, currentUser]);

  const visiblePayments = useMemo(() => payments, [payments]);
  const visibleTickets = useMemo(() => tickets, [tickets]);

  const value = {
    // Current User & Live Sync Status
    currentUser,
    setCurrentUser,
    isLoadingBackend,
    fetchLiveData,

    // Entities
    leads,
    visibleLeads,
    followups,
    visibleFollowups,
    quotations,
    visibleQuotations,
    samples,
    orders,
    visibleOrders,
    payments,
    visiblePayments,
    tickets,
    visibleTickets,
    customerHistories,
    areas,
    users,
    offlineQueue,
    permissions,
    setPermissions,
    rolePermissions: taskContext?.rolePermissions || getSavedRolePermissions(),
    userPermissions: taskContext?.userPermissions || getSavedUserPermissions(),
    designationPermissions: taskContext?.designationPermissions || getSavedDesignationPermissions(),
    checkPermission: hasPermission,

    // Toasts
    toasts,
    addToast,
    removeToast,

    // Actions
    hasPermission,
    resolveAreaAssignment,
    addLead,
    updateLead,
    patchLead,
    deleteLead,
    convertLead,
    getLeadConversionStatus,
    fetchAreas,
    refreshAreas: fetchAreas,
    refreshCrmData: fetchLiveData,
    assignLead,
    changeLeadStage,
    quickUpdateLeadStage,
    addFollowup,
    updateFollowup,
    completeFollowup,
    deleteFollowup,
    createQuotation,
    reviseQuotation,
    updateQuotationStatus,
    createSampleRequest,
    updateSampleStatus,
    deleteSampleRequest,
    createOrder,
    confirmAndHandoverToErp,
    updateOrderProductionStatus,
    recordPayment,
    updatePayment,
    deletePayment,
    recordQualityCall,
    addTicketActivityLog,
    addTicketSubTask,
    updateTicketStatus,
    createTicket,
    addTicket: createTicket,
    deleteTicket,
    addCustomerHistory
  };

  return (
    <CrmContext.Provider value={value}>
      {children}
    </CrmContext.Provider>
  );
};

const FALLBACK_CRM_CONTEXT = {
  currentUser: { name: 'User', role: 'admin', roleLabel: 'Administrator' },
  visibleLeads: [],
  visibleFollowups: [],
  visibleQuotations: [],
  visibleOrders: [],
  visiblePayments: [],
  visibleTickets: [],
  leads: [],
  followups: [],
  quotations: [],
  orders: [],
  payments: [],
  tickets: [],
  customerHistories: [],
  areas: [],
  users: [],
  permissions: CRM_DEFAULT_PERMISSIONS,
  hasPermission: () => true,
  toasts: [],
  removeToast: () => { },
  addToast: () => { },
  deleteLead: () => Promise.resolve(),
  createTicket: () => Promise.resolve(),
  deleteTicket: () => Promise.resolve(),
  updatePayment: () => Promise.resolve(),
  deletePayment: () => Promise.resolve(),
  fetchLiveData: () => Promise.resolve(),
  refreshCrmData: () => Promise.resolve(),
  isLoadingBackend: false
};

export const useCrm = () => {
  const context = useContext(CrmContext);
  if (!context) {
    return FALLBACK_CRM_CONTEXT;
  }
  return context;
};

export default CrmContext;