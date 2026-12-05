import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { CrmModal } from '../common/CrmModal.jsx';
import { useCrm } from '../../../context/CrmContext.jsx';
import { quotationApi } from '../../../api/quotationApi.js';
import {
  RotateCcw, ArrowRight, Loader2, AlertCircle,
  FileText, CheckCircle2, ShieldCheck, Sparkles, Edit3
} from 'lucide-react';

const REVISION_PRESETS = [
  'Applied volume discount after client negotiation',
  'Updated item specifications and powder coating shade',
  'Adjusted quantities based on site measurements',
  'Updated delivery timeline and payment terms'
];

export const QuotationReviseModal = ({ isOpen, onClose, quotation, onSuccess }) => {
  const navigate = useNavigate();
  const { addToast } = useCrm();

  const [remark, setRemark] = useState('');
  const [commercialNotes, setCommercialNotes] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [actionType, setActionType] = useState('draft'); // 'draft' | 'edit'
  const [errorMessage, setErrorMessage] = useState('');

  // Reset form when opened with a new quotation
  useEffect(() => {
    if (isOpen && quotation) {
      setRemark('');
      setCommercialNotes(quotation.notes || '');
      setErrorMessage('');
      setIsSubmitting(false);
    }
  }, [isOpen, quotation]);

  if (!isOpen || !quotation) return null;

  const currentNo = quotation.quotationNo || quotation.quotation_no || `QT-${quotation._id || quotation.id}`;
  const baseNo = currentNo.replace(/-R\d+$/i, '');
  const currentMatch = currentNo.match(/-R(\d+)$/i);
  const currentRev = currentMatch ? parseInt(currentMatch[1], 10) : 0;
  const nextRev = currentRev + 1;
  const nextQuotationNo = `${baseNo}-R${nextRev}`;

  const currentTotal = Number(quotation.grandTotal ?? quotation.finalAmount ?? 0);
  const customerName = typeof quotation.companyName === 'string' && quotation.companyName
    ? quotation.companyName
    : (typeof quotation.customerName === 'string' && quotation.customerName
      ? quotation.customerName
      : (typeof quotation.customer === 'object' && quotation.customer?.name
        ? quotation.customer.name
        : (quotation.customer || 'Valued Customer')));

  const itemsCount = (quotation.lineItems || quotation.items || []).length;

  const handlePresetClick = (presetText) => {
    if (!remark.trim()) {
      setRemark(presetText);
    } else if (!remark.includes(presetText)) {
      setRemark(`${remark.trim()}. ${presetText}`);
    }
  };

  const handleSubmit = async (e, shouldOpenEditor = false) => {
    if (e && e.preventDefault) e.preventDefault();

    if (!remark.trim()) {
      setErrorMessage('Please provide a reason or negotiation remark for this revision.');
      return;
    }

    setIsSubmitting(true);
    setActionType(shouldOpenEditor ? 'edit' : 'draft');
    setErrorMessage('');

    try {
      const qId = quotation._id || quotation.id;
      const payload = {
        notes: remark.trim(),
        ...(commercialNotes.trim() ? { termsAndConditions: commercialNotes.trim() } : {})
      };

      const res = await quotationApi.revise(qId, payload);
      const newQuote = res?.data || res;
      const createdNo = newQuote?.quotationNo || nextQuotationNo;

      addToast?.(`Revision ${createdNo} created successfully in DRAFT status!`, 'success');

      if (onSuccess) {
        await onSuccess(newQuote, shouldOpenEditor);
      }

      onClose();

      if (shouldOpenEditor) {
        const targetId = newQuote?._id || newQuote?.id || createdNo;
        navigate(`/crm/quotations/${targetId}/edit`);
      }
    } catch (err) {
      console.error('Failed to create revision:', err);
      const msg = err?.message || err?.error || 'Failed to create revision. Please try again.';
      setErrorMessage(msg);
    } finally {
      setIsSubmitting(false);
    }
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
    boxSizing: 'border-box',
    fontFamily: 'inherit',
    transition: 'border-color 0.15s ease'
  };

  return (
    <CrmModal
      isOpen={isOpen}
      onClose={onClose}
      title={`Revise Quotation: ${currentNo}`}
      maxWidth={620}
    >
      <form onSubmit={(e) => handleSubmit(e, false)} style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
        
        {/* Revision Evolution Comparison Card */}
        <div
          style={{
            padding: '14px 16px',
            backgroundColor: '#f8fafc',
            borderRadius: 10,
            border: '1px solid #e2e8f0',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: 12
          }}
        >
          {/* Current Quotation Info */}
          <div style={{ flex: 1 }}>
            <div style={{ fontSize: 10.5, color: '#64748b', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.04em' }}>
              CURRENT QUOTATION
            </div>
            <div style={{ fontSize: 15, fontWeight: 800, color: '#0f172a', marginTop: 2 }}>
              {currentNo}
            </div>
            <div style={{ fontSize: 12, color: '#475569', marginTop: 1 }}>
              ₹{currentTotal.toLocaleString('en-IN')} • {itemsCount} {itemsCount === 1 ? 'item' : 'items'}
            </div>
            <div style={{ fontSize: 11, color: '#64748b', marginTop: 2, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', maxWidth: 180 }}>
              {customerName}
            </div>
          </div>

          {/* Evolution Arrow */}
          <div
            style={{
              width: 36,
              height: 36,
              borderRadius: '50%',
              backgroundColor: '#edf5fb',
              border: '1px solid #c0d8ec',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              flexShrink: 0
            }}
          >
            <ArrowRight size={18} color="#2E6FA0" />
          </div>

          {/* New Revision Branch */}
          <div style={{ flex: 1, textAlign: 'right' }}>
            <div style={{ fontSize: 10.5, color: '#7c3aed', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.04em' }}>
              NEW REVISION BRANCH
            </div>
            <div style={{ fontSize: 15, fontWeight: 800, color: '#7c3aed', marginTop: 2 }}>
              {nextQuotationNo}
            </div>
            <div style={{ fontSize: 12, fontWeight: 600, color: '#059669', marginTop: 1 }}>
              Status: DRAFT
            </div>
            <div style={{ fontSize: 11, color: '#64748b', marginTop: 2 }}>
              Clones all items & specs
            </div>
          </div>
        </div>

        {/* Error Banner */}
        {errorMessage && (
          <div
            style={{
              padding: '10px 14px',
              backgroundColor: '#fef2f2',
              borderRadius: 8,
              border: '1px solid #fecaca',
              display: 'flex',
              alignItems: 'center',
              gap: 8,
              color: '#dc2626',
              fontSize: 12.5
            }}
          >
            <AlertCircle size={15} style={{ flexShrink: 0 }} />
            <span>{errorMessage}</span>
          </div>
        )}

        {/* Reason for Revision / Negotiation Remark */}
        <div>
          <label style={{ display: 'block', fontSize: 11.5, fontWeight: 700, color: '#334155', marginBottom: 4, textTransform: 'uppercase', letterSpacing: '0.03em' }}>
            Revision Reason / Negotiation Note <span style={{ color: '#dc2626' }}>*</span>
          </label>
          <textarea
            required
            rows={3}
            placeholder="e.g. Applied 5% volume discount as requested by client purchase committee during commercial discussion..."
            value={remark}
            onChange={(e) => {
              setRemark(e.target.value);
              if (errorMessage) setErrorMessage('');
            }}
            style={{ ...inputStyle, resize: 'vertical' }}
          />

          {/* Quick preset chips */}
          <div style={{ marginTop: 6, display: 'flex', flexWrap: 'wrap', gap: 6, alignItems: 'center' }}>
            <span style={{ fontSize: 11, color: '#94a3b8', display: 'inline-flex', alignItems: 'center', gap: 3 }}>
              <Sparkles size={11} /> Quick fill:
            </span>
            {REVISION_PRESETS.map((preset, idx) => (
              <button
                key={idx}
                type="button"
                onClick={() => handlePresetClick(preset)}
                style={{
                  padding: '3px 8px',
                  borderRadius: 12,
                  border: '1px solid #e2e8f0',
                  backgroundColor: '#f8fafc',
                  fontSize: 11,
                  color: '#475569',
                  cursor: 'pointer',
                  transition: 'all 0.12s ease'
                }}
                onMouseEnter={(e) => {
                  e.currentTarget.style.backgroundColor = '#edf5fb';
                  e.currentTarget.style.borderColor = '#93c5fd';
                  e.currentTarget.style.color = '#1e40af';
                }}
                onMouseLeave={(e) => {
                  e.currentTarget.style.backgroundColor = '#f8fafc';
                  e.currentTarget.style.borderColor = '#e2e8f0';
                  e.currentTarget.style.color = '#475569';
                }}
              >
                {preset}
              </button>
            ))}
          </div>
        </div>

        {/* Additional Commercial Notes / Terms update */}
        <div>
          <label style={{ display: 'block', fontSize: 11.5, fontWeight: 700, color: '#334155', marginBottom: 4, textTransform: 'uppercase', letterSpacing: '0.03em' }}>
            Commercial Notes / Terms (Optional)
          </label>
          <input
            type="text"
            placeholder="Optional additional notes or revised payment/delivery terms..."
            value={commercialNotes}
            onChange={(e) => setCommercialNotes(e.target.value)}
            style={inputStyle}
          />
        </div>

        {/* Informational Notice */}
        <div
          style={{
            padding: '10px 12px',
            backgroundColor: '#f1f5f9',
            borderRadius: 8,
            border: '1px solid #e2e8f0',
            fontSize: 11.5,
            color: '#475569',
            display: 'flex',
            alignItems: 'center',
            gap: 8
          }}
        >
          <ShieldCheck size={16} color="#2E6FA0" style={{ flexShrink: 0 }} />
          <span>
            The original quotation <strong>{currentNo}</strong> will remain preserved in the audit log. The new revision <strong>{nextQuotationNo}</strong> will be created in <strong>DRAFT</strong> status so you can review or modify items before sending.
          </span>
        </div>

        {/* Footer Actions */}
        <div style={{ display: 'flex', justifyContent: 'flex-end', alignItems: 'center', gap: 10, marginTop: 4 }}>
          <button
            type="button"
            onClick={onClose}
            disabled={isSubmitting}
            style={{
              padding: '8px 16px',
              borderRadius: 8,
              border: '1px solid #cbd5e1',
              backgroundColor: '#ffffff',
              fontSize: 13,
              fontWeight: 600,
              color: '#475569',
              cursor: isSubmitting ? 'not-allowed' : 'pointer'
            }}
          >
            Cancel
          </button>

          {/* Option 1: Create Revision in Draft (stays on quotations list or current page) */}
          <button
            type="submit"
            disabled={isSubmitting}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: 6,
              padding: '8px 16px',
              borderRadius: 8,
              border: '1px solid #c0d8ec',
              backgroundColor: '#edf5fb',
              color: '#2E6FA0',
              fontSize: 13,
              fontWeight: 700,
              cursor: isSubmitting ? 'not-allowed' : 'pointer',
              transition: 'background-color 0.15s ease'
            }}
          >
            {isSubmitting && actionType === 'draft' ? (
              <Loader2 size={14} style={{ animation: 'spin 1s linear infinite' }} />
            ) : (
              <RotateCcw size={14} />
            )}
            <span>Create Revision</span>
          </button>

          {/* Option 2: Revise & Immediately Open in Editor */}
          <button
            type="button"
            disabled={isSubmitting}
            onClick={(e) => handleSubmit(e, true)}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: 6,
              padding: '8px 18px',
              borderRadius: 8,
              border: 'none',
              backgroundColor: '#2E6FA0',
              color: '#ffffff',
              fontSize: 13,
              fontWeight: 700,
              cursor: isSubmitting ? 'not-allowed' : 'pointer',
              boxShadow: '0 2px 8px rgba(46,111,160,0.25)',
              transition: 'background-color 0.15s ease'
            }}
          >
            {isSubmitting && actionType === 'edit' ? (
              <Loader2 size={14} style={{ animation: 'spin 1s linear infinite' }} />
            ) : (
              <Edit3 size={14} />
            )}
            <span>Revise & Edit Details</span>
          </button>
        </div>
      </form>
    </CrmModal>
  );
};

export default QuotationReviseModal;
