import React, { useState } from 'react';
import { CrmModal } from '../common/CrmModal.jsx';
import { useCrm } from '../../../context/CrmContext.jsx';
import { Smile, Frown, CheckCircle, AlertTriangle } from 'lucide-react';

const cleanCustomerName = (val, fallback = 'Valued Customer') => {
  if (!val) return fallback;
  if (typeof val === 'object') {
    const name = val.companyName || val.customerName || val.company || val.name;
    if (name && typeof name === 'string' && !name.match(/^[0-9a-fA-F]{24}$/)) return name;
  }
  if (typeof val === 'string') {
    const trimmed = val.trim();
    if (!trimmed || trimmed === 'Customer Account' || trimmed === 'Enterprise Client' || trimmed.match(/^[0-9a-fA-F]{24}$/)) return fallback;
    return trimmed;
  }
  return fallback;
};

export const QualityCallModal = ({ isOpen, onClose, defaultOrder = null }) => {
  const { orders, recordQualityCall, addToast } = useCrm();

  const dispatchedOrders = orders.filter(o => o.dispatchStatus === 'Dispatched' || o.productionStatus === 'Dispatched' || o.productionStatus === 'Delivered' || true);

  const [orderId, setOrderId] = useState(defaultOrder ? defaultOrder.id : dispatchedOrders[0]?.id || '');
  const [qualityOk, setQualityOk] = useState(true);
  const [quantityOk, setQuantityOk] = useState(true);
  const [feedback, setFeedback] = useState('');
  const [issueTitle, setIssueTitle] = useState('');
  const [issueDescription, setIssueDescription] = useState('');

  const selectedOrder = orders.find(o => o.id === orderId) || defaultOrder;
  const isHappyCall = qualityOk && quantityOk;

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!isHappyCall && !issueTitle.trim()) {
      addToast('Issue Title is mandatory when quality or quantity has discrepancy.', 'error');
      return;
    }

    const happy = qualityOk && quantityOk;
    recordQualityCall({
      orderId,
      customer: cleanCustomerName(selectedOrder?.customer || selectedOrder?.company),
      customerName: cleanCustomerName(selectedOrder?.customer || selectedOrder?.company),
      qualityOk,
      quantityOk,
      isHappyCall: happy,
      feedback,
      issueTitle,
      issueSummary: issueTitle,
      issueDescription
    });

    onClose();
  };

  const inputStyle = {
    width: '100%',
    padding: '8px 12px',
    borderRadius: 8,
    border: '1px solid #cbd5e1',
    backgroundColor: '#ffffff',
    fontSize: 13,
    color: '#0f172a',
    outline: 'none',
    boxSizing: 'border-box'
  };

  const labelStyle = {
    display: 'block',
    fontSize: 11.5,
    fontWeight: 700,
    color: '#475569',
    marginBottom: 5,
    textTransform: 'uppercase',
    letterSpacing: '0.03em'
  };

  return (
    <CrmModal isOpen={isOpen} onClose={onClose} title="Mandatory Post-Dispatch Quality Call" maxWidth={560}>
      <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
        
        {/* Order Selector */}
        <div>
          <label style={labelStyle}>Select Dispatched Order *</label>
          <select
            value={orderId}
            onChange={e => setOrderId(e.target.value)}
            style={{ ...inputStyle, cursor: 'pointer', fontWeight: 600 }}
          >
            {orders.map(o => {
              const custName = cleanCustomerName(o.customer || o.company, 'Valued Customer');
              return (
                <option key={o.id} value={o.id}>
                  {o.id} — {custName} ({o.dispatchStatus || 'Dispatched'})
                </option>
              );
            })}
          </select>
        </div>

        {/* Quality & Quantity Radio Group */}
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 14 }}>
          {/* Quality OK? */}
          <div style={{ padding: '12px 14px', backgroundColor: '#f8fafc', borderRadius: 8, border: '1px solid #e2e8f0' }}>
            <label style={labelStyle}>Material Quality OK? *</label>
            <div style={{ display: 'flex', gap: 16, marginTop: 8 }}>
              <label style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 13, fontWeight: 700, cursor: 'pointer', color: qualityOk ? '#059669' : '#475569' }}>
                <input
                  type="radio"
                  name="qualityOk"
                  checked={qualityOk === true}
                  onChange={() => setQualityOk(true)}
                />
                Yes (Approved)
              </label>
              <label style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 13, fontWeight: 700, cursor: 'pointer', color: !qualityOk ? '#dc2626' : '#475569' }}>
                <input
                  type="radio"
                  name="qualityOk"
                  checked={qualityOk === false}
                  onChange={() => setQualityOk(false)}
                />
                No (Defect)
              </label>
            </div>
          </div>

          {/* Quantity OK? */}
          <div style={{ padding: '12px 14px', backgroundColor: '#f8fafc', borderRadius: 8, border: '1px solid #e2e8f0' }}>
            <label style={labelStyle}>Pack Quantity OK? *</label>
            <div style={{ display: 'flex', gap: 16, marginTop: 8 }}>
              <label style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 13, fontWeight: 700, cursor: 'pointer', color: quantityOk ? '#059669' : '#475569' }}>
                <input
                  type="radio"
                  name="quantityOk"
                  checked={quantityOk === true}
                  onChange={() => setQuantityOk(true)}
                />
                Yes (Count Verified)
              </label>
              <label style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 13, fontWeight: 700, cursor: 'pointer', color: !quantityOk ? '#dc2626' : '#475569' }}>
                <input
                  type="radio"
                  name="quantityOk"
                  checked={quantityOk === false}
                  onChange={() => setQuantityOk(false)}
                />
                No (Shortage)
              </label>
            </div>
          </div>
        </div>

        {/* Dynamic Branch Banner */}
        <div
          style={{
            padding: '12px 16px',
            borderRadius: 8,
            backgroundColor: isHappyCall ? '#ecfdf5' : '#fef2f2',
            border: `1.5px solid ${isHappyCall ? '#a7f3d0' : '#fca5a5'}`,
            display: 'flex',
            alignItems: 'center',
            gap: 10
          }}
        >
          {isHappyCall ? (
            <>
              <Smile size={22} color="#059669" />
              <div>
                <div style={{ fontSize: 13, fontWeight: 800, color: '#047857' }}>
                  Branch: Happy Call (Auto-Closed)
                </div>
                <div style={{ fontSize: 11.5, color: '#065f46' }}>
                  Delivery confirmed flawless. Recording positive feedback and closing dispatch SLA.
                </div>
              </div>
            </>
          ) : (
            <>
              <Frown size={22} color="#dc2626" />
              <div>
                <div style={{ fontSize: 13, fontWeight: 800, color: '#b91c1c' }}>
                  Branch: Discrepancy Detected → Auto Ticket
                </div>
                <div style={{ fontSize: 11.5, color: '#991b1b' }}>
                  System will automatically open a High Priority Customer Service Ticket.
                </div>
              </div>
            </>
          )}
        </div>

        {/* Happy Call Feedback Form */}
        {isHappyCall ? (
          <div>
            <label style={labelStyle}>Customer Satisfaction Feedback</label>
            <textarea
              rows={3}
              placeholder="e.g. Client verified spindle vibration tolerance and expressed high satisfaction with on-time delivery..."
              value={feedback}
              onChange={e => setFeedback(e.target.value)}
              style={{ ...inputStyle, resize: 'vertical' }}
            />
          </div>
        ) : (
          /* Issue Form -> Auto Ticket */
          <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            <div>
              <label style={labelStyle}>Issue Summary / Discrepancy Title *</label>
              <input
                type="text"
                required
                placeholder="e.g. Missing 2 units of flange connectors in batch pack"
                value={issueTitle}
                onChange={e => setIssueTitle(e.target.value)}
                style={inputStyle}
              />
            </div>
            <div>
              <label style={labelStyle}>Detailed Description & Technical Notes</label>
              <textarea
                rows={3}
                placeholder="Explain the damage, count deficit, or technical mismatch..."
                value={issueDescription}
                onChange={e => setIssueDescription(e.target.value)}
                style={{ ...inputStyle, resize: 'vertical' }}
              />
            </div>
          </div>
        )}

        {/* Actions */}
        <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10 }}>
          <button
            type="button"
            onClick={onClose}
            style={{
              padding: '8px 16px',
              borderRadius: 8,
              border: '1px solid #cbd5e1',
              backgroundColor: '#ffffff',
              fontSize: 13,
              fontWeight: 600,
              color: '#475569',
              cursor: 'pointer'
            }}
          >
            Cancel
          </button>
          <button
            type="submit"
            style={{
              padding: '8px 20px',
              borderRadius: 8,
              border: 'none',
              backgroundColor: isHappyCall ? '#059669' : '#dc2626',
              color: '#ffffff',
              fontSize: 13,
              fontWeight: 700,
              cursor: 'pointer',
              boxShadow: '0 2px 8px rgba(0,0,0,0.15)'
            }}
          >
            {isHappyCall ? 'Complete Happy Call' : 'Raise Service Ticket'}
          </button>
        </div>
      </form>
    </CrmModal>
  );
};

export default QualityCallModal;
