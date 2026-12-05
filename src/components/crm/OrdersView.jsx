import React, { useState } from 'react';
import {
  ShoppingBag,
  CheckCircle2,
  Truck,
  PackageCheck,
  Clock,
  Building2,
  FileText,
  Plus,
  X,
  CreditCard
} from 'lucide-react';
import { CRM_USERS } from '../../data/mockCrmData.js';

export const OrdersView = ({
  orders = [],
  leads = [],
  quotations = [],
  currentUser,
  onOpenLeadDetail,
  onUpdateOrderStatus,
  onCreateOrder,
  onNavigateToPayment
}) => {
  const [filterProgress, setFilterProgress] = useState('All');
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);

  // New Order Form state
  const [formQuoteId, setFormQuoteId] = useState('');
  const [customerPoNumber, setCustomerPoNumber] = useState('');
  const [responsibleEmp, setResponsibleEmp] = useState(currentUser?.name || 'Amit Patel');
  const [deliveryDate, setDeliveryDate] = useState(new Date(Date.now() + 45 * 86400000).toISOString().slice(0, 10));

  const formatINR = (val) => {
    return new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: 'INR',
      maximumFractionDigits: 0,
    }).format(val || 0);
  };

  const filteredOrders = orders.filter((o) => {
    if (filterProgress !== 'All' && o.progressStatus !== filterProgress) return false;
    return true;
  });

  const approvedQuotes = quotations.filter((q) => {
    if (q.isDeleted) return false;
    const st = String(q.status || '').toUpperCase();
    return ['APPROVED', 'ACCEPTED', 'CONFIRMED', 'WON'].includes(st);
  });

  const handleCreateOrderSubmit = (e) => {
    e.preventDefault();
    const targetQuote = quotations.find((q) => q.id === formQuoteId) || approvedQuotes[0];
    if (!targetQuote) {
      alert('Please select an approved quotation.');
      return;
    }

    const newOrder = {
      id: `ORD-${Math.floor(510 + Math.random() * 80)}`,
      quotationId: targetQuote.id,
      leadId: targetQuote.leadId,
      company: targetQuote.company,
      customerPoNumber: customerPoNumber || `PO-DIR-${Date.now().toString().slice(-4)}`,
      productsSummary: targetQuote.items?.map((it) => `${it.qty}x ${it.name}`).join(', ') || 'Custom Machine Assembly',
      totalAmount: targetQuote.finalAmount,
      advancePaid: Math.round(targetQuote.finalAmount * 0.4),
      pendingBalance: Math.round(targetQuote.finalAmount * 0.6),
      responsibleEmployee: responsibleEmp,
      orderDate: new Date().toISOString().slice(0, 10),
      deliveryDate: deliveryDate,
      progressStatus: 'Confirmed',
      stage: 'Order Confirmed, Advance Received'
    };

    onCreateOrder(newOrder);
    setIsCreateModalOpen(false);
    setCustomerPoNumber('');
  };

  const getProgressIcon = (status) => {
    switch (status) {
      case 'Confirmed': return <Clock size={15} />;
      case 'In Production': return <PackageCheck size={15} />;
      case 'Dispatched': return <Truck size={15} />;
      case 'Delivered': return <CheckCircle2 size={15} />;
      default: return <Clock size={15} />;
    }
  };

  return (
    <div className="orders-view-container">
      {/* Header */}
      <div className="view-header-row">
        <div>
          <h2 className="view-page-title">Confirmed Orders &amp; Fulfillment</h2>
          <p className="view-page-subtitle">
            Manage confirmed orders converted from approved quotations through production, dispatch, and final delivery
          </p>
        </div>

        <div className="view-header-buttons">
          <button
            type="button"
            className="btn-create-lead-primary"
            onClick={() => {
              if (approvedQuotes.length > 0) {
                setFormQuoteId(approvedQuotes[0].id);
              }
              setIsCreateModalOpen(true);
            }}
          >
            <Plus size={16} /> New Order Entry
          </button>
        </div>
      </div>

      {/* Progress Filter Pills */}
      <div className="order-filter-pills">
        <button
          type="button"
          className={`tab-pill ${filterProgress === 'All' ? 'active' : ''}`}
          onClick={() => setFilterProgress('All')}
        >
          All Orders ({orders.length})
        </button>
        <button
          type="button"
          className={`tab-pill ${filterProgress === 'Confirmed' ? 'active' : ''}`}
          onClick={() => setFilterProgress('Confirmed')}
        >
          Confirmed ({orders.filter((o) => o.progressStatus === 'Confirmed').length})
        </button>
        <button
          type="button"
          className={`tab-pill ${filterProgress === 'In Production' ? 'active' : ''}`}
          onClick={() => setFilterProgress('In Production')}
        >
          In Production ({orders.filter((o) => o.progressStatus === 'In Production').length})
        </button>
        <button
          type="button"
          className={`tab-pill ${filterProgress === 'Dispatched' ? 'active' : ''}`}
          onClick={() => setFilterProgress('Dispatched')}
        >
          Dispatched ({orders.filter((o) => o.progressStatus === 'Dispatched').length})
        </button>
        <button
          type="button"
          className={`tab-pill success ${filterProgress === 'Delivered' ? 'active' : ''}`}
          onClick={() => setFilterProgress('Delivered')}
        >
          Delivered ({orders.filter((o) => o.progressStatus === 'Delivered').length})
        </button>
      </div>

      {/* Orders Table */}
      <div className="leads-table-wrapper">
        <table className="landify-table orders-table">
          <thead>
            <tr>
              <th>Order ID &amp; PO</th>
              <th>Customer / Company</th>
              <th>Quotation Ref</th>
              <th>Products / Deliverables</th>
              <th>Total Order Value</th>
              <th>Responsible Rep</th>
              <th>Order Date / SLA</th>
              <th>Order Progress</th>
              <th className="text-right">Actions</th>
            </tr>
          </thead>
          <tbody>
            {filteredOrders.length === 0 ? (
              <tr>
                <td colSpan={9} className="text-center py-8 text-slate-500">
                  No orders found in this category.
                </td>
              </tr>
            ) : (
              filteredOrders.map((ord) => {
                const linkedLead = leads.find((l) => l.id === ord.leadId);
                return (
                  <tr key={ord.id} className="order-table-row">
                    <td>
                      <div className="font-mono font-bold text-slate-900 text-xs">{ord.id}</div>
                      <div className="text-xs text-blue-600 font-medium">{ord.customerPoNumber}</div>
                    </td>

                    <td>
                      <button
                        type="button"
                        className="company-link-btn"
                        onClick={() => linkedLead && onOpenLeadDetail(linkedLead)}
                      >
                        {ord.company}
                      </button>
                    </td>

                    <td>
                      <span className="quote-ref-badge">{ord.quotationId}</span>
                    </td>

                    <td className="max-w-xs text-xs text-slate-700">
                      <div className="truncate-two-lines" title={ord.productsSummary}>
                        {ord.productsSummary}
                      </div>
                    </td>

                    <td>
                      <div className="font-bold text-slate-900">{formatINR(ord.totalAmount)}</div>
                      <div className="text-xs text-emerald-600">Advance: {formatINR(ord.advancePaid)}</div>
                    </td>

                    <td>
                      <span className="owner-badge">{ord.responsibleEmployee}</span>
                    </td>

                    <td>
                      <div className="text-xs text-slate-800">Placed: {ord.orderDate}</div>
                      <div className="text-xs text-indigo-600 font-medium">Due: {ord.deliveryDate}</div>
                    </td>

                    <td>
                      <select
                        className={`order-progress-select ${ord.progressStatus.toLowerCase().replace(/\s+/g, '-')}`}
                        value={ord.progressStatus}
                        onChange={(e) => onUpdateOrderStatus(ord.id, e.target.value)}
                      >
                        <option value="Confirmed">Confirmed</option>
                        <option value="In Production">In Production</option>
                        <option value="Dispatched">Dispatched</option>
                        <option value="Delivered">Delivered</option>
                      </select>
                    </td>

                    <td>
                      <div className="table-actions-group">
                        <button
                          type="button"
                          className="btn-action-icon green"
                          title="View Payment / Invoices"
                          onClick={() => onNavigateToPayment && onNavigateToPayment(ord)}
                        >
                          <CreditCard size={15} />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>

      {/* CREATE ORDER MODAL */}
      {isCreateModalOpen && (
        <div className="modal-backdrop-blur">
          <div className="modal-card-medium">
            <div className="modal-header-clean">
              <div className="flex items-center gap-2">
                <div className="modal-icon-badge green">
                  <ShoppingBag size={20} />
                </div>
                <div>
                  <h3 className="modal-title-text">Convert / Register Confirmed Order</h3>
                  <p className="modal-subtitle-text">Link to approved quotation and track delivery progress</p>
                </div>
              </div>
              <button type="button" className="btn-modal-close" onClick={() => setIsCreateModalOpen(false)}>
                <X size={20} />
              </button>
            </div>

            <form onSubmit={handleCreateOrderSubmit} className="modal-form-body">
              <div className="form-group">
                <label className="form-label">Select Approved Quotation *</label>
                <select
                  required
                  className="form-input"
                  value={formQuoteId}
                  onChange={(e) => setFormQuoteId(e.target.value)}
                >
                  {approvedQuotes.length === 0 ? (
                    <option value="">No approved quotations available</option>
                  ) : (
                    approvedQuotes.map((q) => (
                      <option key={q.id} value={q.id}>
                        {q.id} — {q.company} ({formatINR(q.finalAmount)})
                      </option>
                    ))
                  )}
                </select>
              </div>

              <div className="form-grid-two">
                <div className="form-group">
                  <label className="form-label">Customer Purchase Order (PO) # *</label>
                  <input
                    type="text"
                    required
                    className="form-input"
                    placeholder="e.g. PO-2026-9901"
                    value={customerPoNumber}
                    onChange={(e) => setCustomerPoNumber(e.target.value)}
                  />
                </div>

                <div className="form-group">
                  <label className="form-label">Target Delivery Date *</label>
                  <input
                    type="date"
                    required
                    className="form-input"
                    value={deliveryDate}
                    onChange={(e) => setDeliveryDate(e.target.value)}
                  />
                </div>
              </div>

              <div className="form-group">
                <label className="form-label">Responsible Sales Executive / Manager</label>
                <select
                  className="form-input"
                  value={responsibleEmp}
                  onChange={(e) => setResponsibleEmp(e.target.value)}
                >
                  {CRM_USERS.map((u) => (
                    <option key={u.id} value={u.name}>{u.name} ({u.roleLabel})</option>
                  ))}
                </select>
              </div>

              <div className="modal-footer-row mt-4">
                <button type="button" className="btn-secondary" onClick={() => setIsCreateModalOpen(false)}>
                  Cancel
                </button>
                <button type="submit" className="btn-primary-emerald">
                  Confirm Order &amp; Generate Invoice Record
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};