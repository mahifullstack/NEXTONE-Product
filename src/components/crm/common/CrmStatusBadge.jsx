import React from 'react';

export const CrmStatusBadge = ({ status }) => {
  const normalized = (status || '').toLowerCase().trim();

  let bg = '#f1f5f9';
  let color = '#475569';
  let border = '#e2e8f0';

  if (normalized === 'converted' || normalized.includes('converted')) {
    bg = '#dcfce7';
    color = '#15803d';
    border = '#86efac';
  } else if (normalized === 'new lead' || normalized.includes('new') || normalized === 'draft') {
    bg = '#edf5fb';
    color = '#2E6FA0';
    border = '#c0d8ec';
  } else if (normalized === 'qualified' || normalized === 'active' || normalized === 'approved' || normalized === 'done' || normalized === 'confirmed' || normalized === 'resolved' || normalized === 'closed') {
    bg = '#ecfdf5';
    color = '#047857';
    border = '#a7f3d0';
  } else if (normalized === 'delivered' || normalized.includes('deliver')) {
    bg = '#ecfeff';
    color = '#0e7490';
    border = '#a5f3fc';
  } else if (normalized === 'quotation' || normalized === 'sent') {
    bg = '#f5f3ff';
    color = '#7c3aed';
    border = '#ddd6fe';
  } else if (normalized === 'sample') {
    bg = '#ecfeff';
    color = '#0891b2';
    border = '#a5f3fc';
  } else if (normalized === 'requested' || normalized === 'pending') {
    bg = '#eff6ff';
    color = '#1d4ed8';
    border = '#bfdbfe';
  } else if (normalized === 'dispatched' || normalized === 'shipped' || normalized === 'in transit') {
    bg = '#f5f3ff';
    color = '#6d28d9';
    border = '#ddd6fe';
  } else if (normalized === 'order' || normalized.includes('order') || normalized === 'paid') {
    bg = '#f0fdf4';
    color = '#15803d';
    border = '#bbf7d0';
  } else if (normalized === 'not qualified') {
    bg = '#f1f5f9';
    color = '#475569';
    border = '#cbd5e1';
  } else if (normalized === 'not interested') {
    bg = '#fff7ed';
    color = '#c2410c';
    border = '#fed7aa';
  } else if (normalized === 'lost' || normalized.includes('lost') || normalized.includes('cancel') || normalized.includes('reject')) {
    bg = '#fef2f2';
    color = '#dc2626';
    border = '#fecaca';
  } else if (normalized.includes('scheduled') || normalized.includes('open') || normalized.includes('progress')) {
    bg = '#fffbeb';
    color = '#b45309';
    border = '#fde68a';
  }

  return (
    <span
      style={{
        display: 'inline-flex',
        alignItems: 'center',
        padding: '3px 9px',
        borderRadius: 6,
        fontSize: 11.5,
        fontWeight: 700,
        backgroundColor: bg,
        color: color,
        border: `1px solid ${border}`,
        whiteSpace: 'nowrap',
        letterSpacing: '0.01em'
      }}
    >
      {status}
    </span>
  );
};

export default CrmStatusBadge;
