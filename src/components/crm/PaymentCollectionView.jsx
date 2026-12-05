import React, { useState } from 'react';
import { 
  CreditCard, 
  DollarSign, 
  Plus, 
  Clock, 
  CheckCircle2, 
  AlertTriangle, 
  Building2, 
  FileText, 
  Calendar,
  X
} from 'lucide-react';

export const PaymentCollectionView = ({
  payments = [],
  orders = [],
  onOpenLeadDetail,
  onRecordPayment,
  onAddPaymentRecord
}) => {
  const [filterStatus, setFilterStatus] = useState('All');
  const [selectedInvoice, setSelectedInvoice] = useState(null);
  const [paymentAmount, setPaymentAmount] = useState('');
  const [paymentMode, setPaymentMode] = useState('RTGS / NEFT');
  const [paymentNotes, setPaymentNotes] = useState('');

  const formatINR = (val) => {
    return new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: 'INR',
      maximumFractionDigits: 0,
    }).format(val || 0);
  };

  const totalInvoiced = payments.reduce((sum, p) => sum + (Number(p.totalAmount) || 0), 0);
  const totalPaid = payments.reduce((sum, p) => sum + (Number(p.paidAmount) || 0), 0);
  const totalPending = payments.reduce((sum, p) => sum + (Number(p.pendingAmount) || 0), 0);

  const filteredPayments = payments.filter((p) => {
    if (filterStatus !== 'All' && p.status !== filterStatus) return false;
    return true;
  });

  const handlePaymentSubmit = (e) => {
    e.preventDefault();
    if (!selectedInvoice) return;

    const amountNum = Number(paymentAmount);
    if (!amountNum || amountNum <= 0) {
      alert('Please enter a valid received amount.');
      return;
    }

    onRecordPayment(selectedInvoice.invoiceId, {
      receivedAmount: amountNum,
      paymentMode,
      paymentNotes
    });

    setSelectedInvoice(null);
    setPaymentAmount('');
    setPaymentNotes('');
  };

  return (
    <div className="payments-view-container">
      {/* Header */}
      <div className="view-header-row">
        <div>
          <h2 className="view-page-title">Payment Collection &amp; Invoices</h2>
          <p className="view-page-subtitle">
            Track invoice receivables, paid advance, pending balance, and collection follow-ups
          </p>
        </div>
      </div>

      {/* Payment Summary KPI Cards */}
      <div className="payment-summary-row">
        <div className="payment-kpi-box">
          <span className="payment-kpi-label">Total Invoiced</span>
          <span className="payment-kpi-val text-slate-900">{formatINR(totalInvoiced)}</span>
        </div>
        <div className="payment-kpi-box">
          <span className="payment-kpi-label">Total Collected</span>
          <span className="payment-kpi-val text-emerald-700">{formatINR(totalPaid)}</span>
        </div>
        <div className="payment-kpi-box">
          <span className="payment-kpi-label">Outstanding Pending</span>
          <span className="payment-kpi-val text-red-600">{formatINR(totalPending)}</span>
        </div>
        <div className="payment-kpi-box">
          <span className="payment-kpi-label">Collection Rate</span>
          <span className="payment-kpi-val text-blue-700">
            {totalInvoiced ? Math.round((totalPaid / totalInvoiced) * 100) : 0}%
          </span>
        </div>
      </div>

      {/* Filter Tabs */}
      <div className="quotation-filter-tabs">
        <button
          type="button"
          className={`tab-pill ${filterStatus === 'All' ? 'active' : ''}`}
          onClick={() => setFilterStatus('All')}
        >
          All Invoices ({payments.length})
        </button>
        <button
          type="button"
          className={`tab-pill warning ${filterStatus === 'Pending' ? 'active' : ''}`}
          onClick={() => setFilterStatus('Pending')}
        >
          Pending
        </button>
        <button
          type="button"
          className={`tab-pill info ${filterStatus === 'Partial' ? 'active' : ''}`}
          onClick={() => setFilterStatus('Partial')}
        >
          Partial Paid
        </button>
        <button
          type="button"
          className={`tab-pill success ${filterStatus === 'Paid' ? 'active' : ''}`}
          onClick={() => setFilterStatus('Paid')}
        >
          Fully Paid
        </button>
      </div>

      {/* Payments Table */}
      <div className="leads-table-wrapper">
        <table className="landify-table payments-table">
          <thead>
            <tr>
              <th>Invoice #</th>
              <th>Customer / Company</th>
              <th>Order Ref</th>
              <th>Invoice Date</th>
              <th>Total Amount</th>
              <th>Paid Amount</th>
              <th>Pending Balance</th>
              <th>Due Date</th>
              <th>Status</th>
              <th className="text-right">Action</th>
            </tr>
          </thead>
          <tbody>
            {filteredPayments.length === 0 ? (
              <tr>
                <td colSpan={10} className="text-center py-8 text-slate-500">
                  No invoices found.
                </td>
              </tr>
            ) : (
              filteredPayments.map((p) => (
                <tr key={p.invoiceId} className="payment-table-row">
                  <td>
                    <div className="font-mono text-xs font-bold text-blue-700">{p.invoiceId}</div>
                    <div className="text-xs text-slate-400">{p.paymentMode}</div>
                  </td>

                  <td>
                    <div className="font-semibold text-slate-900">{p.company}</div>
                    <div className="text-xs text-slate-500">Contact: {p.contactPerson}</div>
                  </td>

                  <td>
                    <span className="quote-ref-badge">{p.orderId}</span>
                  </td>

                  <td>
                    <div className="text-xs text-slate-700">{p.invoiceDate}</div>
                  </td>

                  <td className="font-bold text-slate-900">
                    {formatINR(p.totalAmount)}
                  </td>

                  <td className="font-semibold text-emerald-700">
                    {formatINR(p.paidAmount)}
                  </td>

                  <td className="font-bold text-red-600">
                    {formatINR(p.pendingAmount)}
                  </td>

                  <td>
                    <div className="text-xs font-medium text-slate-800">{p.dueDate}</div>
                  </td>

                  <td>
                    <span className={`payment-status-pill ${p.status.toLowerCase()}`}>
                      {p.status}
                    </span>
                  </td>

                  <td>
                    <div className="table-actions-group">
                      {p.pendingAmount > 0 ? (
                        <button
                          type="button"
                          className="btn-record-payment"
                          onClick={() => {
                            setSelectedInvoice(p);
                            setPaymentAmount(p.pendingAmount.toString());
                          }}
                        >
                          <CreditCard size={13} /> Record Receipt
                        </button>
                      ) : (
                        <span className="text-xs text-emerald-600 font-semibold flex items-center gap-1">
                          <CheckCircle2 size={13} /> Settled
                        </span>
                      )}
                    </div>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {/* RECORD PAYMENT RECEIPT MODAL */}
      {selectedInvoice && (
        <div className="modal-backdrop-blur">
          <div className="modal-card-medium">
            <div className="modal-header-clean">
              <div className="flex items-center gap-2">
                <div className="modal-icon-badge green">
                  <DollarSign size={20} />
                </div>
                <div>
                  <h3 className="modal-title-text">Record Payment Receipt</h3>
                  <p className="modal-subtitle-text">Invoice #{selectedInvoice.invoiceId} • {selectedInvoice.company}</p>
                </div>
              </div>
              <button type="button" className="btn-modal-close" onClick={() => setSelectedInvoice(null)}>
                <X size={20} />
              </button>
            </div>

            <form onSubmit={handlePaymentSubmit} className="modal-form-body">
              <div className="payment-summary-box-modal mb-3">
                <div className="flex-between text-xs text-slate-600">
                  <span>Total Invoiced:</span>
                  <span className="font-bold text-slate-900">{formatINR(selectedInvoice.totalAmount)}</span>
                </div>
                <div className="flex-between text-xs text-slate-600 mt-1">
                  <span>Currently Paid:</span>
                  <span className="font-bold text-emerald-700">{formatINR(selectedInvoice.paidAmount)}</span>
                </div>
                <div className="flex-between text-xs text-red-600 font-semibold mt-1">
                  <span>Pending Balance:</span>
                  <span>{formatINR(selectedInvoice.pendingAmount)}</span>
                </div>
              </div>

              <div className="form-grid-two">
                <div className="form-group">
                  <label className="form-label">Amount Received (INR) *</label>
                  <input
                    type="number"
                    required
                    max={selectedInvoice.pendingAmount}
                    min={1}
                    className="form-input font-bold"
                    value={paymentAmount}
                    onChange={(e) => setPaymentAmount(e.target.value)}
                  />
                </div>

                <div className="form-group">
                  <label className="form-label">Payment Mode *</label>
                  <select
                    className="form-input"
                    value={paymentMode}
                    onChange={(e) => setPaymentMode(e.target.value)}
                  >
                    <option value="RTGS / NEFT">RTGS / NEFT</option>
                    <option value="Cheque / Clearing">Cheque / Clearing</option>
                    <option value="UPI / Online">UPI / Online</option>
                    <option value="Letter of Credit (LC)">Letter of Credit (LC)</option>
                  </select>
                </div>
              </div>

              <div className="form-group">
                <label className="form-label">Bank Transaction Reference / UTR Number *</label>
                <input
                  type="text"
                  required
                  className="form-input"
                  placeholder="e.g. UTR-HDFC-9920193881"
                  value={paymentNotes}
                  onChange={(e) => setPaymentNotes(e.target.value)}
                />
              </div>

              <div className="modal-footer-row mt-4">
                <button type="button" className="btn-secondary" onClick={() => setSelectedInvoice(null)}>
                  Cancel
                </button>
                <button type="submit" className="btn-primary-emerald">
                  Post Payment &amp; Update Customer History
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
