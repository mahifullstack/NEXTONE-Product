import React from 'react';
import { CheckCircle2, Send, CheckCheck, XCircle, AlertTriangle, Calendar, UserCheck } from 'lucide-react';

export const ApprovalMetaBlock = ({ quotation }) => {
  if (!quotation) return null;

  const formatDate = (d) => {
    if (!d) return '—';
    try {
      return new Date(d).toLocaleDateString('en-IN', {
        year: 'numeric',
        month: 'short',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit'
      });
    } catch {
      return String(d);
    }
  };

  const hasApprovedMeta = Boolean(quotation.approvedBy || quotation.approvedAt);
  const hasSentMeta = Boolean(quotation.sentAt);
  const hasAcceptedMeta = Boolean(quotation.acceptedAt);
  const hasRejectionMeta = Boolean(quotation.rejectionReason || quotation.rejectedAt);

  if (!hasApprovedMeta && !hasSentMeta && !hasAcceptedMeta && !hasRejectionMeta) {
    return null;
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
      {/* Rejection Alert Callout */}
      {hasRejectionMeta && (
        <div
          style={{
            padding: '12px 14px',
            backgroundColor: '#fef2f2',
            border: '1px solid #fecaca',
            borderRadius: 8,
            display: 'flex',
            alignItems: 'flex-start',
            gap: 10
          }}
        >
          <XCircle size={18} color="#dc2626" style={{ flexShrink: 0, marginTop: 1 }} />
          <div style={{ flex: 1 }}>
            <div style={{ fontSize: 12.5, fontWeight: 700, color: '#991b1b' }}>
              Quotation Rejected {quotation.rejectedAt ? `on ${formatDate(quotation.rejectedAt)}` : ''}
            </div>
            <div style={{ fontSize: 12, color: '#7f1d1d', marginTop: 3, lineHeight: 1.4 }}>
              <b>Reason:</b> {typeof quotation.rejectionReason === 'object' ? (quotation.rejectionReason.reason || quotation.rejectionReason.message || 'Commercial or technical specifications rejected.') : String(quotation.rejectionReason || 'Commercial or technical specifications rejected.')}
            </div>
          </div>
        </div>
      )}

      {/* Approval & Milestone Badges */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
          gap: 10,
          padding: '12px 14px',
          backgroundColor: '#f8fafc',
          borderRadius: 8,
          border: '1px solid #e2e8f0'
        }}
      >
        {hasApprovedMeta && (
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <div style={{ width: 28, height: 28, borderRadius: '50%', backgroundColor: '#f0f9ff', color: '#0284c7', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <CheckCircle2 size={15} />
            </div>
            <div>
              <div style={{ fontSize: 10.5, color: '#64748b', fontWeight: 600, textTransform: 'uppercase' }}>Approved</div>
              <div style={{ fontSize: 11.5, fontWeight: 700, color: '#0f172a' }}>
                {typeof quotation.approvedBy === 'object' && quotation.approvedBy !== null
                  ? String(quotation.approvedBy.name || quotation.approvedBy.username || quotation.approvedBy.email || 'Authorized Manager')
                  : String(quotation.approvedBy || 'Authorized Manager')}
              </div>
              {quotation.approvedAt && (
                <div style={{ fontSize: 10.5, color: '#64748b' }}>{formatDate(quotation.approvedAt)}</div>
              )}
            </div>
          </div>
        )}

        {hasSentMeta && (
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <div style={{ width: 28, height: 28, borderRadius: '50%', backgroundColor: '#eef2ff', color: '#4f46e5', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <Send size={15} />
            </div>
            <div>
              <div style={{ fontSize: 10.5, color: '#64748b', fontWeight: 600, textTransform: 'uppercase' }}>Sent to Client</div>
              <div style={{ fontSize: 11.5, fontWeight: 700, color: '#0f172a' }}>Official Proposal</div>
              <div style={{ fontSize: 10.5, color: '#64748b' }}>{formatDate(quotation.sentAt)}</div>
            </div>
          </div>
        )}

        {hasAcceptedMeta && (
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <div style={{ width: 28, height: 28, borderRadius: '50%', backgroundColor: '#ecfdf5', color: '#059669', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <CheckCheck size={15} />
            </div>
            <div>
              <div style={{ fontSize: 10.5, color: '#64748b', fontWeight: 600, textTransform: 'uppercase' }}>Client Accepted</div>
              <div style={{ fontSize: 11.5, fontWeight: 700, color: '#059669' }}>PO Confirmed</div>
              <div style={{ fontSize: 10.5, color: '#64748b' }}>{formatDate(quotation.acceptedAt)}</div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default ApprovalMetaBlock;