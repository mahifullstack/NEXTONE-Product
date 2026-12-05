import React from 'react';
import { Building2, UserCheck, Calendar, Clock, Lock, ArrowLeft } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { QuotationStatusBadge } from './QuotationStatusBadge.jsx';
import { RevisionLinkBadge } from './RevisionLinkBadge.jsx';

const safeExtractString = (val, fallback = '') => {
  if (val === null || val === undefined) return fallback;
  if (typeof val === 'string') return val;
  if (typeof val === 'number' || typeof val === 'boolean') return String(val);
  if (Array.isArray(val)) {
    for (const item of val) {
      const extracted = safeExtractString(item);
      if (extracted) return extracted;
    }
    return fallback;
  }
  if (typeof val === 'object') {
    const candidate =
      (typeof val.name === 'string' && val.name) ||
      (typeof val.companyName === 'string' && val.companyName) ||
      (typeof val.company === 'string' && val.company) ||
      (typeof val.customerName === 'string' && val.customerName) ||
      (typeof val.contactPerson === 'string' && val.contactPerson) ||
      (typeof val.contactPerson1 === 'string' && val.contactPerson1) ||
      (typeof val.fullName === 'string' && val.fullName) ||
      (typeof val.leadNo === 'string' && val.leadNo) ||
      (typeof val.quotationNo === 'string' && val.quotationNo) ||
      (typeof val.email === 'string' && val.email) ||
      (typeof val.mobile === 'string' && val.mobile) ||
      (typeof val.phone === 'string' && val.phone) ||
      (typeof val.designation === 'string' && val.designation);

    if (candidate) return candidate;
    if (val.name && typeof val.name === 'object') return safeExtractString(val.name, fallback);
    if (val.contactPerson && typeof val.contactPerson === 'object') return safeExtractString(val.contactPerson, fallback);
    if (val.company && typeof val.company === 'object') return safeExtractString(val.company, fallback);
    return fallback;
  }
  return String(val);
};

const formatContactPerson = (cp) => {
  if (!cp) return 'Key Representative';
  if (Array.isArray(cp)) {
    if (cp.length === 0) return 'Key Representative';
    return formatContactPerson(cp[0]);
  }
  if (typeof cp === 'object') {
    const rawName = typeof cp.name === 'object' ? safeExtractString(cp.name) : (cp.name || cp.contactPerson || cp.contactPerson1 || cp.fullName || '');
    const name = safeExtractString(rawName);
    const designation = typeof cp.designation === 'string' && cp.designation ? ` (${cp.designation})` : '';
    const rawMobile = typeof cp.mobile === 'string' ? cp.mobile : (typeof cp.phone === 'string' ? cp.phone : '');
    const mobile = rawMobile ? ` • ${rawMobile}` : '';
    if (name) return `${name}${designation}${mobile}`;
    if (typeof cp.email === 'string' && cp.email) return `${cp.email}${mobile}`;
    if (rawMobile) return rawMobile;
    return 'Key Representative';
  }
  return typeof cp === 'string' ? cp : safeExtractString(cp, 'Key Representative');
};

const formatCompany = (c) => {
  if (!c) return 'Customer';
  if (typeof c === 'string') return c;
  if (typeof c === 'object') {
    return safeExtractString(c.companyName || c.company || c.customerName || c.name, 'Customer');
  }
  return String(c);
};

const formatCustomerCode = (code) => {
  if (!code) return '';
  if (typeof code === 'string') return code;
  if (typeof code === 'object') {
    return safeExtractString(code.code || code.customerCode || code.id || code._id, '');
  }
  return String(code);
};

const formatLeadRef = (lead) => {
  if (!lead) return '';
  if (typeof lead === 'string') {
    if (/^[0-9a-fA-F]{24}$/.test(lead)) return 'Lead';
    return lead;
  }
  if (typeof lead === 'object') {
    return safeExtractString(lead.company || lead.companyName || lead.leadNo || lead.name, 'Lead');
  }
  return String(lead);
};

export const QuotationDetailHeader = ({ quotation }) => {
  const navigate = useNavigate();
  if (!quotation) return null;

  const formatDate = (d) => {
    if (!d) return '—';
    try {
      return new Date(d).toLocaleDateString('en-IN', {
        year: 'numeric',
        month: 'short',
        day: 'numeric'
      });
    } catch {
      return String(d);
    }
  };

  const companyDisplay = formatCompany(quotation.companyName || quotation.customerName || quotation.customer);
  const codeDisplay = formatCustomerCode(quotation.customerCode);
  const contactDisplay = formatContactPerson(quotation.contactPerson);
  const leadDisplay = formatLeadRef(quotation.leadId);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
      {/* Top back navigation and primary title */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 10 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          <button
            type="button"
            onClick={() => navigate('/crm/quotations')}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: 5,
              padding: '6px 10px',
              borderRadius: 6,
              border: '1px solid #e2e8f0',
              backgroundColor: '#ffffff',
              color: '#64748b',
              fontSize: 12,
              fontWeight: 600,
              cursor: 'pointer',
              transition: 'all 0.15s ease'
            }}
            onMouseEnter={e => { e.currentTarget.style.backgroundColor = '#f8fafc'; }}
            onMouseLeave={e => { e.currentTarget.style.backgroundColor = '#ffffff'; }}
          >
            <ArrowLeft size={13} />
            <span>Quotations</span>
          </button>

          <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
            <h1 style={{ margin: 0, fontSize: 22, fontWeight: 800, color: '#0f172a', letterSpacing: '-0.02em' }}>
              {quotation.quotationNo || `QT-${quotation._id || quotation.id}`}
            </h1>
            <QuotationStatusBadge status={quotation.status} />
            <RevisionLinkBadge
              quotationNo={quotation.quotationNo}
              parentQuotationId={quotation.parentQuotationId}
              parentQuotationNo={quotation.parentQuotationNo}
            />
          </div>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 12, fontSize: 12, color: '#64748b' }}>
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
            <Clock size={13} color="#94a3b8" />
            <span>Created: {formatDate(quotation.createdAt || quotation.date)}</span>
          </span>
          <span>•</span>
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
            <Calendar size={13} color="#2E6FA0" />
            <span>Valid Until: <b style={{ color: '#0f172a' }}>{formatDate(quotation.validUntil)}</b></span>
          </span>
        </div>
      </div>

      {/* Customer Snapshot Box (Historical lock) */}
      <div
        style={{
          backgroundColor: '#f8fafc',
          borderRadius: 8,
          border: '1px solid #e2e8f0',
          padding: '12px 16px',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          flexWrap: 'wrap',
          gap: 12
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          <div
            style={{
              width: 38,
              height: 38,
              borderRadius: 8,
              backgroundColor: '#edf5fb',
              color: '#2E6FA0',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center'
            }}
          >
            <Building2 size={18} />
          </div>

          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
              <span style={{ fontSize: 14, fontWeight: 800, color: '#0f172a' }}>
                {companyDisplay}
              </span>
              {codeDisplay && (
                <span style={{ fontSize: 11, fontWeight: 700, color: '#64748b', backgroundColor: '#ffffff', padding: '1px 6px', borderRadius: 4, border: '1px solid #e2e8f0' }}>
                  {codeDisplay}
                </span>
              )}
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginTop: 2, fontSize: 12, color: '#64748b' }}>
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                <UserCheck size={12} color="#94a3b8" />
                <span>Contact: <b>{contactDisplay}</b></span>
              </span>
              {leadDisplay && (
                <>
                  <span>•</span>
                  <span>Lead Ref: <b>{leadDisplay}</b></span>
                </>
              )}
            </div>
          </div>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 5, fontSize: 11, color: '#94a3b8', fontStyle: 'italic' }}>
          <Lock size={12} color="#94a3b8" />
          <span>Customer snapshot as of quotation date (Immutable)</span>
        </div>
      </div>
    </div>
  );
};

export default QuotationDetailHeader;
