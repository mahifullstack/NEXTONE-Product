import React from 'react';
import { useNavigate } from 'react-router-dom';
import { GitBranch, CornerDownRight } from 'lucide-react';

export const RevisionLinkBadge = ({
  quotationNo,
  parentQuotationId,
  parentQuotationNo,
  isChild = false
}) => {
  const navigate = useNavigate();

  const isRevision = quotationNo && /-R\d+/i.test(quotationNo);
  const revMatch = quotationNo ? quotationNo.match(/-R(\d+)/i) : null;
  const revNumber = revMatch ? `R${revMatch[1]}` : null;

  if (!isRevision && !parentQuotationId && !parentQuotationNo) {
    return null;
  }

  // Safely resolve the ID for routing
  let targetId = '';
  if (typeof parentQuotationId === 'object' && parentQuotationId !== null) {
    targetId = parentQuotationId._id || parentQuotationId.id || parentQuotationId.quotationNo || '';
  } else if (parentQuotationId) {
    targetId = String(parentQuotationId);
  } else if (parentQuotationNo) {
    targetId = String(parentQuotationNo);
  }

  // Safely resolve the human-readable label for display
  let displayLabel = '';
  if (parentQuotationNo) {
    displayLabel = String(parentQuotationNo);
  } else if (typeof parentQuotationId === 'object' && parentQuotationId !== null) {
    displayLabel = parentQuotationId.quotationNo || parentQuotationId.quoteNumber || 'Original';
  } else if (typeof parentQuotationId === 'string' && parentQuotationId.length === 24 && /^[0-9a-fA-F]{24}$/.test(parentQuotationId)) {
    // MongoDB hex ObjectId: display clean text instead of raw 24-hex hash
    displayLabel = 'Original Quote';
  } else if (parentQuotationId) {
    displayLabel = String(parentQuotationId);
  } else {
    displayLabel = 'Original Quote';
  }

  return (
    <div style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
      {revNumber && (
        <span
          style={{
            fontSize: 10.5,
            fontWeight: 800,
            padding: '1px 6px',
            borderRadius: 4,
            backgroundColor: '#ede9fe',
            color: '#7c3aed',
            border: '1px solid #ddd6fe',
            display: 'inline-flex',
            alignItems: 'center',
            gap: 3
          }}
          title={`Revision ${revNumber}`}
        >
          <GitBranch size={10} strokeWidth={2.6} />
          <span>Rev {revNumber}</span>
        </span>
      )}

      {targetId && (
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            navigate(`/crm/quotations/${targetId}`);
          }}
          style={{
            background: 'none',
            border: 'none',
            padding: 0,
            fontSize: 11,
            fontWeight: 600,
            color: '#2E6FA0',
            cursor: 'pointer',
            display: 'inline-flex',
            alignItems: 'center',
            gap: 3,
            textDecoration: 'underline'
          }}
          title={`View original parent quotation (${displayLabel})`}
        >
          <CornerDownRight size={10} />
          <span>Parent: {displayLabel}</span>
        </button>
      )}
    </div>
  );
};

export default RevisionLinkBadge;
