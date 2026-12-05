import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ShoppingCart, Loader2 } from 'lucide-react';
import { CrmConfirmDialog } from '../common/CrmConfirmDialog.jsx';
import { quotationApi } from '../../../api/quotationApi.js';
import { useCrm } from '../../../context/CrmContext.jsx';

export const ConvertToOrderButton = ({ quotation, onConverted }) => {
  const navigate = useNavigate();
  const { addToast } = useCrm();
  const [showConfirm, setShowConfirm] = useState(false);
  const [isConverting, setIsConverting] = useState(false);
  const [hasConverted, setHasConverted] = useState(false);

  const statusStr = String(quotation?.status || '').toUpperCase().trim();
  const isConvertible = ['ACCEPTED', 'APPROVED', 'WON', 'CONFIRMED'].includes(statusStr);

  if (!isConvertible) {
    return null;
  }

  const handleConfirmConvert = async () => {
    if (isConverting || hasConverted) return;
    setIsConverting(true);
    try {
      const qId = quotation._id || quotation.id;
      const res = await quotationApi.convertToOrder(qId);
      setHasConverted(true);
      setShowConfirm(false);
      onConverted?.(res);
      addToast?.('Quotation converted to Customer Order successfully!', 'success');
      navigate('/crm/orders');
    } catch (err) {
      console.error('Failed to convert quotation to order:', err);
      const msg = err?.response?.data?.message || err?.message || 'Error converting quotation to Customer Order.';
      addToast?.(msg, 'error');
      setIsConverting(false);
    }
  };

  return (
    <>
      <button
        type="button"
        onClick={() => setShowConfirm(true)}
        disabled={isConverting || hasConverted}
        style={{
          display: 'inline-flex',
          alignItems: 'center',
          gap: 6,
          padding: '6px 14px',
          borderRadius: 7,
          backgroundColor: '#059669',
          color: '#ffffff',
          border: 'none',
          fontSize: 12,
          fontWeight: 700,
          cursor: isConverting || hasConverted ? 'not-allowed' : 'pointer',
          opacity: isConverting || hasConverted ? 0.6 : 1,
          boxShadow: '0 2px 8px rgba(5,150,105,0.25)',
          transition: 'all 0.15s ease'
        }}
        onMouseEnter={e => { if (!isConverting) e.currentTarget.style.backgroundColor = '#047857'; }}
        onMouseLeave={e => { e.currentTarget.style.backgroundColor = '#059669'; }}
      >
        {isConverting ? (
          <Loader2 size={13} style={{ animation: 'spin 1s linear infinite' }} />
        ) : (
          <ShoppingCart size={13} />
        )}
        <span>{isConverting ? 'Converting to Order...' : 'Convert to Customer Order'}</span>
      </button>

      <CrmConfirmDialog
        isOpen={showConfirm}
        onClose={() => !isConverting && setShowConfirm(false)}
        onConfirm={handleConfirmConvert}
        title="Convert Quotation to Customer Order"
        itemName={quotation.quotationNo || quotation.quotation_no || `QT-${quotation.id || quotation._id}`}
        message="This will create a Customer Order with these exact line items, rates, and specifications. Ready to convert?"
        confirmText="Convert to Customer Order"
        cancelText="Cancel"
        type="success"
        isLoading={isConverting}
      />
    </>
  );
};

export default ConvertToOrderButton;
