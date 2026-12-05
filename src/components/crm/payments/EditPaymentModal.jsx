import React, { useState, useEffect } from 'react';
import { CrmModal } from '../common/CrmModal.jsx';
import { useCrm } from '../../../context/CrmContext.jsx';
import { CreditCard, Calculator, Save, AlertCircle } from 'lucide-react';

export const EditPaymentModal = ({ isOpen, onClose, payment = null }) => {
  const { updatePayment, addToast } = useCrm();

  const [totalAmount, setTotalAmount] = useState('');
  const [paidAmount, setPaidAmount] = useState('');
  const [dueDate, setDueDate] = useState('');
  const [paymentTerms, setPaymentTerms] = useState('NEFT / RTGS');
  const [paymentMode, setPaymentMode] = useState('Bank Transfer');
  const [status, setStatus] = useState('Pending');
  const [remarks, setRemarks] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    if (payment) {
      setTotalAmount(String(payment.totalAmount ?? payment.total_amount ?? 0));
      setPaidAmount(String(payment.paidAmount ?? payment.paid_amount ?? 0));
      setDueDate(payment.dueDate ? payment.dueDate.substring(0, 10) : (payment.due_date ? payment.due_date.substring(0, 10) : ''));
      setPaymentTerms(payment.paymentTerms || payment.payment_terms || 'NEFT / RTGS');
      setPaymentMode(payment.paymentMode || payment.payment_mode || 'Bank Transfer');
      setStatus(payment.status || 'Pending');
      setRemarks(payment.remarks || payment.lastFollowup || payment.notes || '');
    }
  }, [payment]);

  const numTotal = Number(totalAmount || 0);
  const numPaid = Number(paidAmount || 0);
  const calculatedPending = Math.max(0, numTotal - numPaid);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!payment) return;

    if (numTotal < 0 || numPaid < 0) {
      addToast('Amounts cannot be negative', 'error');
      return;
    }

    setIsSubmitting(true);
    try {
      const paymentId = payment._id || payment.id || payment.invoiceId || payment.invoiceNo;
      await updatePayment(paymentId, {
        _id: payment._id,
        id: payment.id,
        invoiceId: payment.invoiceId,
        invoiceNo: payment.invoiceNo,
        totalAmount: numTotal,
        total_amount: numTotal,
        paidAmount: numPaid,
        paid_amount: numPaid,
        pendingAmount: calculatedPending,
        pending_amount: calculatedPending,
        dueDate: dueDate,
        due_date: dueDate,
        paymentTerms: paymentTerms,
        payment_terms: paymentTerms,
        paymentMode: paymentMode,
        payment_mode: paymentMode,
        status: status,
        remarks: remarks,
        notes: remarks,
      });
      onClose();
    } catch (err) {
      console.error('Failed to update payment:', err);
      addToast(err?.message || 'Failed to update payment record.', 'error');
    } finally {
      setIsSubmitting(false);
    }
  };

  if (!payment) return null;

  const invoiceNo = typeof (payment.invoiceNo || payment.invoiceId || payment.id) === 'object'
    ? ((payment.invoiceNo || payment.invoiceId)?.invoice_number || (payment.invoiceNo || payment.invoiceId)?._id || 'INV')
    : String(payment.invoiceNo || payment.invoiceId || payment.id || 'INV');

  const customerName = payment.customer || payment.company || 'Customer';

  return (
    <CrmModal isOpen={isOpen} onClose={onClose} title="Edit Payment & Invoice Record" size="md">
      <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
        
        {/* Customer & Invoice Header Box */}
        <div style={{
          padding: '12px 14px',
          backgroundColor: '#f8fafc',
          border: '1px solid #e2e8f0',
          borderRadius: 8,
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center'
        }}>
          <div>
            <div style={{ fontSize: 11, color: '#64748b', fontWeight: 600, textTransform: 'uppercase' }}>Invoice & Account</div>
            <div style={{ fontSize: 14, fontWeight: 800, color: '#0f172a' }}>{invoiceNo}</div>
            <div style={{ fontSize: 12, color: '#475569', fontWeight: 600 }}>{customerName}</div>
          </div>
          <div style={{
            padding: '4px 10px',
            borderRadius: 6,
            backgroundColor: '#e0f2fe',
            color: '#0369a1',
            fontSize: 12,
            fontWeight: 700
          }}>
            Order: {typeof payment.orderId === 'object' ? (payment.orderId?.order_number || payment.orderId?._id) : payment.orderId || 'ORD'}
          </div>
        </div>

        {/* Amount Grid */}
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
          <div>
            <label style={{ display: 'block', fontSize: 12, fontWeight: 700, color: '#334155', marginBottom: 5 }}>
              Total Amount (₹) *
            </label>
            <input
              type="number"
              min="0"
              step="any"
              required
              value={totalAmount}
              onChange={(e) => setTotalAmount(e.target.value)}
              style={{
                width: '100%',
                padding: '8px 12px',
                borderRadius: 6,
                border: '1px solid #cbd5e1',
                fontSize: 13,
                outline: 'none',
                boxSizing: 'border-box'
              }}
            />
          </div>

          <div>
            <label style={{ display: 'block', fontSize: 12, fontWeight: 700, color: '#334155', marginBottom: 5 }}>
              Paid Amount (₹) *
            </label>
            <input
              type="number"
              min="0"
              step="any"
              required
              value={paidAmount}
              onChange={(e) => setPaidAmount(e.target.value)}
              style={{
                width: '100%',
                padding: '8px 12px',
                borderRadius: 6,
                border: '1px solid #cbd5e1',
                fontSize: 13,
                outline: 'none',
                boxSizing: 'border-box'
              }}
            />
          </div>
        </div>

        {/* Live Calculation Banner */}
        <div style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          padding: '10px 14px',
          borderRadius: 6,
          backgroundColor: calculatedPending > 0 ? '#fef2f2' : '#f0fdf4',
          border: `1px solid ${calculatedPending > 0 ? '#fecaca' : '#bbf7d0'}`
        }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <Calculator size={16} color={calculatedPending > 0 ? '#dc2626' : '#16a34a'} />
            <span style={{ fontSize: 12.5, fontWeight: 700, color: calculatedPending > 0 ? '#991b1b' : '#166534' }}>
              Pending Balance:
            </span>
          </div>
          <span style={{ fontSize: 15, fontWeight: 800, color: calculatedPending > 0 ? '#dc2626' : '#16a34a' }}>
            ₹{calculatedPending.toLocaleString('en-IN')}
          </span>
        </div>

        {/* Date and Status Grid */}
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
          <div>
            <label style={{ display: 'block', fontSize: 12, fontWeight: 700, color: '#334155', marginBottom: 5 }}>
              Due Date
            </label>
            <input
              type="date"
              value={dueDate}
              onChange={(e) => setDueDate(e.target.value)}
              style={{
                width: '100%',
                padding: '8px 12px',
                borderRadius: 6,
                border: '1px solid #cbd5e1',
                fontSize: 13,
                outline: 'none',
                boxSizing: 'border-box'
              }}
            />
          </div>

          <div>
            <label style={{ display: 'block', fontSize: 12, fontWeight: 700, color: '#334155', marginBottom: 5 }}>
              Status
            </label>
            <select
              value={status}
              onChange={(e) => setStatus(e.target.value)}
              style={{
                width: '100%',
                padding: '8px 12px',
                borderRadius: 6,
                border: '1px solid #cbd5e1',
                fontSize: 13,
                outline: 'none',
                boxSizing: 'border-box',
                backgroundColor: '#ffffff'
              }}
            >
              <option value="Pending">Pending</option>
              <option value="Partial">Partial</option>
              <option value="Partially Paid">Partially Paid</option>
              <option value="Paid">Paid</option>
              <option value="Overdue">Overdue</option>
            </select>
          </div>
        </div>

        {/* Payment Terms and Mode Grid */}
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
          <div>
            <label style={{ display: 'block', fontSize: 12, fontWeight: 700, color: '#334155', marginBottom: 5 }}>
              Payment Terms
            </label>
            <input
              type="text"
              placeholder="e.g. Net 30 Days, 50% Advance"
              value={paymentTerms}
              onChange={(e) => setPaymentTerms(e.target.value)}
              style={{
                width: '100%',
                padding: '8px 12px',
                borderRadius: 6,
                border: '1px solid #cbd5e1',
                fontSize: 13,
                outline: 'none',
                boxSizing: 'border-box'
              }}
            />
          </div>

          <div>
            <label style={{ display: 'block', fontSize: 12, fontWeight: 700, color: '#334155', marginBottom: 5 }}>
              Payment Mode
            </label>
            <select
              value={paymentMode}
              onChange={(e) => setPaymentMode(e.target.value)}
              style={{
                width: '100%',
                padding: '8px 12px',
                borderRadius: 6,
                border: '1px solid #cbd5e1',
                fontSize: 13,
                outline: 'none',
                boxSizing: 'border-box',
                backgroundColor: '#ffffff'
              }}
            >
              <option value="Bank Transfer">Bank Transfer</option>
              <option value="NEFT / RTGS">NEFT / RTGS</option>
              <option value="Cheque">Cheque</option>
              <option value="Cash">Cash</option>
              <option value="UPI">UPI</option>
              <option value="Credit Card">Credit Card</option>
            </select>
          </div>
        </div>

        {/* Remarks */}
        <div>
          <label style={{ display: 'block', fontSize: 12, fontWeight: 700, color: '#334155', marginBottom: 5 }}>
            Remarks / Follow-up Notes
          </label>
          <textarea
            rows={2}
            placeholder="Add update remarks or reference details..."
            value={remarks}
            onChange={(e) => setRemarks(e.target.value)}
            style={{
              width: '100%',
              padding: '8px 12px',
              borderRadius: 6,
              border: '1px solid #cbd5e1',
              fontSize: 13,
              outline: 'none',
              boxSizing: 'border-box',
              resize: 'vertical'
            }}
          />
        </div>

        {/* Buttons */}
        <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10, marginTop: 6 }}>
          <button
            type="button"
            onClick={onClose}
            style={{
              padding: '8px 16px',
              borderRadius: 6,
              border: '1px solid #cbd5e1',
              backgroundColor: '#f8fafc',
              color: '#475569',
              fontSize: 13,
              fontWeight: 600,
              cursor: 'pointer'
            }}
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={isSubmitting}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: 6,
              padding: '8px 20px',
              borderRadius: 6,
              border: 'none',
              backgroundColor: '#2E6FA0',
              color: '#ffffff',
              fontSize: 13,
              fontWeight: 700,
              cursor: isSubmitting ? 'not-allowed' : 'pointer',
              opacity: isSubmitting ? 0.7 : 1
            }}
          >
            <Save size={15} />
            <span>{isSubmitting ? 'Updating...' : 'Save Changes'}</span>
          </button>
        </div>

      </form>
    </CrmModal>
  );
};

export default EditPaymentModal;
