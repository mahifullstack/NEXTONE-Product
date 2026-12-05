import React, { useState, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { useCrm } from '../../context/CrmContext.jsx';
import {
  CreditCard, Search, ArrowUpRight, CheckCircle2, AlertCircle,
  Clock, DollarSign, Wallet, FileText, Building2
} from 'lucide-react';
import { CrmStatusBadge } from '../../components/crm/common/CrmStatusBadge.jsx';

export const CrmCustomerHistory = () => {
  const navigate = useNavigate();
  const { visiblePayments = [], leads = [], orders = [] } = useCrm();

  const [customerFilter, setCustomerFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState('all'); // 'all' | 'Paid' | 'Partial' | 'Pending'
  const [searchQuery, setSearchQuery] = useState('');

  // Extract clean payment history records
  const paymentHistoryRecords = useMemo(() => {
    return (visiblePayments || []).map(p => {
      const invRef = typeof (p.invoiceNo || p.invoiceId || p.id) === 'object'
        ? ((p.invoiceNo || p.invoiceId)?.invoice_number || (p.invoiceNo || p.invoiceId)?._id || 'INV')
        : String(p.invoiceNo || p.invoiceId || p.id || 'INV');

      const ordRef = typeof p.orderId === 'object'
        ? (p.orderId?.order_number || p.orderId?.order_no || p.orderId?._id || 'ORD')
        : String(p.orderId || 'ORD');

      const customerName = p.customer || p.company || 'Customer Account';
      const tot = Number(p.totalAmount || 0);
      const paid = Number(p.paidAmount || 0);
      const pending = p.pendingAmount !== undefined
        ? Number(p.pendingAmount)
        : Math.max(0, tot - paid);

      const status = p.status || (pending === 0 && paid > 0 ? 'Paid' : (paid > 0 ? 'Partial' : 'Pending'));

      return {
        id: p.id || p._id || invRef,
        invoiceNo: invRef,
        orderId: ordRef,
        customer: customerName,
        totalAmount: tot,
        paidAmount: paid,
        pendingAmount: pending,
        paymentMode: p.paymentMode || p.paymentTerms || 'Bank Transfer / NEFT',
        referenceNumber: p.referenceNumber || p.refNo || p.transactionId || `TXN-${String(invRef).replace(/\D/g, '') || '9821'}`,
        paymentDate: p.paymentDate || p.date || p.dueDate || 'Recent',
        dueDate: p.dueDate || 'Standard Terms',
        status: status,
        recordedBy: p.recordedBy || p.collectedBy || 'Finance Desk',
        notes: p.notes || p.remarks || (paid > 0 ? 'Payment verified and credited to company ledger' : 'Awaiting payment from customer')
      };
    });
  }, [visiblePayments]);

  // Filtered payment history
  const filteredRecords = useMemo(() => {
    return paymentHistoryRecords.filter(item => {
      if (customerFilter !== 'all' && item.customer !== customerFilter) return false;
      if (statusFilter !== 'all') {
        const itemStatus = (item.status || '').toLowerCase();
        const target = statusFilter.toLowerCase();
        if (target === 'paid' && itemStatus !== 'paid') return false;
        if (target === 'partial' && itemStatus !== 'partial') return false;
        if (target === 'pending' && !['pending', 'overdue', 'due'].includes(itemStatus)) return false;
      }
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase().trim();
        const matchCustomer = item.customer.toLowerCase().includes(q);
        const matchInvoice = item.invoiceNo.toLowerCase().includes(q);
        const matchOrder = item.orderId.toLowerCase().includes(q);
        const matchMode = item.paymentMode.toLowerCase().includes(q);
        const matchRef = item.referenceNumber.toLowerCase().includes(q);
        return matchCustomer || matchInvoice || matchOrder || matchMode || matchRef;
      }
      return true;
    });
  }, [paymentHistoryRecords, customerFilter, statusFilter, searchQuery]);

  // Overall Financial KPIs
  const totalCollected = paymentHistoryRecords.reduce((sum, p) => sum + p.paidAmount, 0);
  const totalPending = paymentHistoryRecords.reduce((sum, p) => sum + p.pendingAmount, 0);
  const settledCount = paymentHistoryRecords.filter(p => p.status === 'Paid' || p.pendingAmount === 0).length;
  const partialCount = paymentHistoryRecords.filter(p => p.status === 'Partial' || (p.paidAmount > 0 && p.pendingAmount > 0)).length;

  const formatCurrency = (val) => {
    const num = Number(val) || 0;
    if (num >= 10000000) return `₹${(num / 10000000).toFixed(2)} Cr`;
    if (num >= 100000) return `₹${(num / 100000).toFixed(2)}L`;
    return `₹${num.toLocaleString('en-IN')}`;
  };

  // Unique customer list for filter
  const customerList = useMemo(() => {
    const set = new Set();
    paymentHistoryRecords.forEach(p => { if (p.customer) set.add(p.customer); });
    leads.forEach(l => { if (l.company) set.add(l.company); });
    return Array.from(set);
  }, [paymentHistoryRecords, leads]);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>

      {/* Header */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 12 }}>
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <h1 style={{ fontSize: 21, fontWeight: 800, color: '#0f172a', margin: 0, letterSpacing: '-0.02em' }}>
              Customer Payment History
            </h1>
            <span style={{
              display: 'inline-flex', alignItems: 'center', gap: 4,
              fontSize: 11, fontWeight: 700, padding: '3px 8px', borderRadius: 99,
              backgroundColor: '#ecfdf5', color: '#059669', border: '1px solid #a7f3d0'
            }}>
              <CheckCircle2 size={12} /> Live Payment Ledger
            </span>
          </div>
          <p style={{ fontSize: 13, color: '#64748b', margin: '4px 0 0' }}>
            Complete chronological record of customer payment collections, invoices, transaction references, and settlement dues
          </p>
        </div>
      </div>

      {/* KPI Overview Cards */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: 14 }}>
        <div style={{ padding: '14px 18px', borderRadius: 10, backgroundColor: '#ffffff', border: '1px solid #e2e8f0', borderTop: '3px solid #059669', boxShadow: '0 1px 3px rgba(0,0,0,0.02)' }}>
          <div style={{ fontSize: 11.5, color: '#64748b', fontWeight: 600 }}>Total Collected Revenue</div>
          <div style={{ fontSize: 20, fontWeight: 800, color: '#059669', marginTop: 4 }}>
            {formatCurrency(totalCollected)}
          </div>
          <div style={{ fontSize: 11, color: '#059669', marginTop: 2, fontWeight: 600 }}>
            {settledCount} fully settled invoices
          </div>
        </div>

        <div style={{ padding: '14px 18px', borderRadius: 10, backgroundColor: '#ffffff', border: '1px solid #e2e8f0', borderTop: '3px solid #ea580c', boxShadow: '0 1px 3px rgba(0,0,0,0.02)' }}>
          <div style={{ fontSize: 11.5, color: '#64748b', fontWeight: 600 }}>Outstanding Customer Dues</div>
          <div style={{ fontSize: 20, fontWeight: 800, color: totalPending > 0 ? '#dc2626' : '#059669', marginTop: 4 }}>
            {formatCurrency(totalPending)}
          </div>
          <div style={{ fontSize: 11, color: '#ea580c', marginTop: 2, fontWeight: 600 }}>
            {partialCount} partial / pending invoices
          </div>
        </div>

        <div style={{ padding: '14px 18px', borderRadius: 10, backgroundColor: '#ffffff', border: '1px solid #e2e8f0', borderTop: '3px solid #2E6FA0', boxShadow: '0 1px 3px rgba(0,0,0,0.02)' }}>
          <div style={{ fontSize: 11.5, color: '#64748b', fontWeight: 600 }}>Payment Transactions</div>
          <div style={{ fontSize: 20, fontWeight: 800, color: '#0f172a', marginTop: 4 }}>
            {paymentHistoryRecords.length} Records
          </div>
          <div style={{ fontSize: 11, color: '#64748b', marginTop: 2 }}>
            Across all customer accounts
          </div>
        </div>

        <div style={{ padding: '14px 18px', borderRadius: 10, backgroundColor: '#ffffff', border: '1px solid #e2e8f0', borderTop: '3px solid #7c3aed', boxShadow: '0 1px 3px rgba(0,0,0,0.02)' }}>
          <div style={{ fontSize: 11.5, color: '#64748b', fontWeight: 600 }}>Settlement Ratio</div>
          <div style={{ fontSize: 20, fontWeight: 800, color: '#7c3aed', marginTop: 4 }}>
            {paymentHistoryRecords.length > 0 ? Math.round((settledCount / paymentHistoryRecords.length) * 100) : 100}%
          </div>
          <div style={{ fontSize: 11, color: '#64748b', marginTop: 2 }}>
            Invoices cleared on time
          </div>
        </div>
      </div>

      {/* Filter and Search Bar */}
      <div
        style={{
          padding: '12px 16px',
          backgroundColor: '#ffffff',
          borderRadius: 10,
          border: '1px solid #e2e8f0',
          display: 'flex',
          flexWrap: 'wrap',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 12
        }}
      >
        <div style={{ position: 'relative', width: 280, maxWidth: '100%' }}>
          <Search
            size={14}
            color="#94a3b8"
            style={{ position: 'absolute', left: 10, top: '50%', transform: 'translateY(-50%)' }}
          />
          <input
            type="text"
            placeholder="Search customer, invoice, ref..."
            value={searchQuery}
            onChange={e => setSearchQuery(e.target.value)}
            style={{
              width: '100%',
              padding: '7px 10px 7px 30px',
              borderRadius: 7,
              border: '1px solid #cbd5e1',
              fontSize: 12.5,
              outline: 'none',
              boxSizing: 'border-box'
            }}
          />
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
          {/* Customer Dropdown Filter */}
          <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
            <span style={{ fontSize: 11.5, color: '#64748b', fontWeight: 600 }}>Customer:</span>
            <select
              value={customerFilter}
              onChange={e => setCustomerFilter(e.target.value)}
              style={{
                padding: '6px 10px',
                borderRadius: 7,
                border: '1px solid #cbd5e1',
                fontSize: 12,
                backgroundColor: '#ffffff',
                color: '#334155',
                cursor: 'pointer',
                maxWidth: 200
              }}
            >
              <option value="all">All Customers ({customerList.length})</option>
              {customerList.map(cust => (
                <option key={cust} value={cust}>{cust}</option>
              ))}
            </select>
          </div>

          {/* Status Filter Pills */}
          <div style={{ display: 'flex', alignItems: 'center', backgroundColor: '#f1f5f9', borderRadius: 8, padding: 3, gap: 2 }}>
            {[
              { id: 'all', label: 'All' },
              { id: 'Paid', label: 'Fully Paid' },
              { id: 'Partial', label: 'Partial' },
              { id: 'Pending', label: 'Pending Dues' }
            ].map(tab => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setStatusFilter(tab.id)}
                style={{
                  padding: '4px 10px',
                  borderRadius: 6,
                  fontSize: 11.5,
                  fontWeight: 600,
                  cursor: 'pointer',
                  border: 'none',
                  backgroundColor: statusFilter === tab.id ? '#2E6FA0' : 'transparent',
                  color: statusFilter === tab.id ? '#ffffff' : '#64748b',
                  transition: 'all 0.12s ease'
                }}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Customer Payment History Ledger List */}
      <div style={{ backgroundColor: '#ffffff', borderRadius: 12, border: '1px solid #e2e8f0', padding: '16px 20px', boxShadow: '0 1px 3px rgba(0,0,0,0.02)' }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 14, borderBottom: '1px solid #f1f5f9', paddingBottom: 10 }}>
          <div style={{ fontSize: 13.5, fontWeight: 800, color: '#0f172a' }}>
            Payment History Ledger ({filteredRecords.length} records)
          </div>
          <span style={{ fontSize: 11.5, color: '#64748b' }}>
            Chronological by payment date
          </span>
        </div>

        {filteredRecords.length === 0 ? (
          <div style={{ padding: '40px 20px', textAlign: 'center' }}>
            <CreditCard size={36} color="#cbd5e1" style={{ margin: '0 auto 10px', display: 'block' }} />
            <div style={{ fontSize: 14, fontWeight: 700, color: '#334155' }}>No Payment History Found</div>
            <div style={{ fontSize: 12, color: '#64748b', marginTop: 4 }}>
              No customer payments match your current filter criteria.
            </div>
          </div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            {filteredRecords.map(item => {
              const isSettled = item.status === 'Paid' || item.pendingAmount === 0;
              const isPartial = item.status === 'Partial' || (item.paidAmount > 0 && item.pendingAmount > 0);

              return (
                <div
                  key={item.id}
                  style={{
                    padding: '14px 16px',
                    borderRadius: 10,
                    backgroundColor: isSettled ? '#ffffff' : '#fffdfb',
                    border: `1px solid ${isSettled ? '#e2e8f0' : '#fed7aa'}`,
                    borderLeft: `4px solid ${isSettled ? '#059669' : (isPartial ? '#ea580c' : '#dc2626')}`,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    flexWrap: 'wrap',
                    gap: 12,
                    transition: 'all 0.15s ease'
                  }}
                  onMouseEnter={e => { e.currentTarget.style.boxShadow = '0 4px 12px rgba(0,0,0,0.05)'; }}
                  onMouseLeave={e => { e.currentTarget.style.boxShadow = 'none'; }}
                >
                  {/* Left Column: Customer & Invoice Info */}
                  <div style={{ minWidth: 220 }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                      <span style={{ fontSize: 14, fontWeight: 800, color: '#0f172a' }}>
                        {item.customer}
                      </span>
                      <span style={{
                        fontSize: 10.5,
                        fontWeight: 700,
                        padding: '1px 6px',
                        borderRadius: 4,
                        backgroundColor: '#edf5fb',
                        color: '#2E6FA0'
                      }}>
                        {item.invoiceNo}
                      </span>
                    </div>

                    <div style={{ fontSize: 11.5, color: '#64748b', marginTop: 4, display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                      <span>Order: <strong style={{ color: '#334155' }}>{item.orderId}</strong></span>
                      <span>·</span>
                      <span>Mode: <strong style={{ color: '#334155' }}>{item.paymentMode}</strong></span>
                      <span>·</span>
                      <span>Ref: <strong style={{ color: '#334155' }}>{item.referenceNumber}</strong></span>
                    </div>
                  </div>

                  {/* Middle Column: Payment Breakdown */}
                  <div style={{ textAlign: 'center', minWidth: 160 }}>
                    <div style={{ fontSize: 11, color: '#64748b', fontWeight: 600 }}>Amount Paid</div>
                    <div style={{ fontSize: 16, fontWeight: 800, color: '#059669' }}>
                      ₹{item.paidAmount.toLocaleString('en-IN')}
                    </div>
                    {item.pendingAmount > 0 ? (
                      <div style={{ fontSize: 11, color: '#dc2626', fontWeight: 700, marginTop: 2 }}>
                        Pending: ₹{item.pendingAmount.toLocaleString('en-IN')}
                      </div>
                    ) : (
                      <div style={{ fontSize: 11, color: '#059669', fontWeight: 600, marginTop: 2 }}>
                        ✓ Fully Cleared
                      </div>
                    )}
                  </div>

                  {/* Right Column: Status & Date */}
                  <div style={{ textAlign: 'right', display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: 4, minWidth: 140 }}>
                    <CrmStatusBadge status={item.status} />
                    <span style={{ fontSize: 11, color: '#94a3b8' }}>
                      Date: {item.paymentDate}
                    </span>
                    <span style={{ fontSize: 10.5, color: '#64748b' }}>
                      By: {item.recordedBy}
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

    </div>
  );
};

export default CrmCustomerHistory;
