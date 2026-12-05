import React from 'react';
import {
  FileText, Clock, CheckCircle2, Send, CheckCheck,
  XCircle, AlertTriangle, Ban
} from 'lucide-react';

const STATUS_CONFIG = {
  DRAFT: {
    label: 'Draft',
    bg: '#f1f5f9',
    color: '#475569',
    border: '#cbd5e1',
    icon: FileText
  },
  PENDING_APPROVAL: {
    label: 'Pending Approval',
    bg: '#fffbeb',
    color: '#d97706',
    border: '#fde68a',
    icon: Clock
  },
  APPROVED: {
    label: 'Approved',
    bg: '#f0f9ff',
    color: '#0284c7',
    border: '#bae6fd',
    icon: CheckCircle2
  },
  SENT: {
    label: 'Sent',
    bg: '#eef2ff',
    color: '#4f46e5',
    border: '#c7d2fe',
    icon: Send
  },
  ACCEPTED: {
    label: 'Accepted',
    bg: '#ecfdf5',
    color: '#059669',
    border: '#a7f3d0',
    icon: CheckCheck
  },
  REJECTED: {
    label: 'Rejected',
    bg: '#fef2f2',
    color: '#dc2626',
    border: '#fecaca',
    icon: XCircle
  },
  EXPIRED: {
    label: 'Expired',
    bg: '#fff7ed',
    color: '#ea580c',
    border: '#fed7aa',
    icon: AlertTriangle
  },
  CANCELLED: {
    label: 'Cancelled',
    bg: '#f8fafc',
    color: '#94a3b8',
    border: '#e2e8f0',
    icon: Ban
  }
};

export const QuotationStatusBadge = ({ status, size = 'normal' }) => {
  const normalizedKey = (status || 'DRAFT')
    .toUpperCase()
    .trim()
    .replace(/\s+/g, '_');

  const config = STATUS_CONFIG[normalizedKey] || STATUS_CONFIG.DRAFT;
  const Icon = config.icon;

  const isSmall = size === 'small';

  return (
    <span
      style={{
        display: 'inline-flex',
        alignItems: 'center',
        gap: isSmall ? 4 : 5,
        padding: isSmall ? '2px 7px' : '3px 10px',
        borderRadius: 20,
        backgroundColor: config.bg,
        color: config.color,
        border: `1px solid ${config.border}`,
        fontSize: isSmall ? 10.5 : 11.5,
        fontWeight: 700,
        letterSpacing: '0.01em',
        whiteSpace: 'nowrap',
        userSelect: 'none'
      }}
    >
      <Icon size={isSmall ? 11 : 12} strokeWidth={2.4} />
      <span>{config.label}</span>
    </span>
  );
};

export default QuotationStatusBadge;
