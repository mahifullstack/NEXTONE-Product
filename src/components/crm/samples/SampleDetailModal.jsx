import React from 'react';
import { CrmModal } from '../common/CrmModal.jsx';
import { CrmStatusBadge } from '../common/CrmStatusBadge.jsx';
import {
  Package, Calendar, Building2, User, Phone, MapPin,
  Truck, CheckCircle2, XCircle, Clock, FileText, ArrowRight, ExternalLink, Edit3, PackageCheck
} from 'lucide-react';

export const SampleDetailModal = ({
  isOpen,
  onClose,
  sample,
  onDispatch,
  onMarkDelivered,
  onDone,
  onReject,
  onEdit
}) => {
  if (!isOpen || !sample) return null;

  const sampleNo = sample.sample_no || sample.sampleNo || sample.id || (sample._id ? `SMP-${String(sample._id).slice(-4).toUpperCase()}` : 'SMP');
  const status = String(sample.status || 'Requested').trim();
  const statusLower = status.toLowerCase();

  const customerName =
    sample.customer_name ||
    sample.company_name ||
    (sample.customer_id && typeof sample.customer_id === 'object'
      ? (sample.customer_id.companyName || sample.customer_id.company || sample.customer_id.customerName || sample.customer_id.name)
      : '') ||
    (sample.customerId && typeof sample.customerId === 'object'
      ? (sample.customerId.companyName || sample.customerId.company || sample.customerId.customerName || sample.customerId.name)
      : '') ||
    sample.customerName ||
    sample.companyName ||
    sample.company ||
    (typeof sample.customer === 'string' && sample.customer.trim().toLowerCase() !== 'account' ? sample.customer : '') ||
    'Customer Account';

  const contactPerson =
    sample.contact_person ||
    sample.contactPerson ||
    (sample.customer_id && typeof sample.customer_id === 'object'
      ? (Array.isArray(sample.customer_id.contactPersons) && sample.customer_id.contactPersons[0]?.name ? sample.customer_id.contactPersons[0].name : (sample.customer_id.contactPerson || sample.customer_id.name))
      : '') ||
    sample.contact ||
    sample.contactPerson1 ||
    '';

  const phone =
    sample.mobile ||
    (sample.customer_id && typeof sample.customer_id === 'object' ? sample.customer_id.mobile : '') ||
    sample.phone ||
    '';
  const email =
    sample.email ||
    (sample.customer_id && typeof sample.customer_id === 'object' ? sample.customer_id.email : '') ||
    '';
  const area =
    sample.area ||
    (sample.customer_id && typeof sample.customer_id === 'object' ? (sample.customer_id.areaName || sample.customer_id.city) : '') ||
    sample.city ||
    '';

  const dateStr = sample.requestedDate || sample.createdAt || sample.date;
  const formattedDate = dateStr
    ? new Date(dateStr).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })
    : 'N/A';

  const items = Array.isArray(sample.items) && sample.items.length > 0
    ? sample.items
    : [{
        product: sample.product || sample.item || sample.name || 'Sample Product',
        quantity: sample.quantity ?? sample.qty ?? 1,
        specification: sample.specification || '',
        notes: sample.notes || ''
      }];

  const totalQuantity = items.reduce((sum, it) => sum + (Number(it.quantity) || 1), 0);

  // Extract courier details from both legacy and new structures
  const courierPartner = sample.dispatch_details?.courier_name || sample.courierDetails || sample.courierPartner || '';
  const trackingNo = sample.dispatch_details?.tracking_no || sample.trackingNumber || sample.trackingNo || '';
  const dispatchDate = sample.dispatch_details?.dispatched_at || sample.dispatchDate || null;

  return (
    <CrmModal isOpen={isOpen} onClose={onClose} title={`Sample Request Details — ${sampleNo}`} maxWidth={680}>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>

        {/* Top Header Card */}
        <div
          style={{
            backgroundColor: '#f8fafc',
            border: '1px solid #e2e8f0',
            borderRadius: 10,
            padding: '14px 16px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            flexWrap: 'wrap',
            gap: 12
          }}
        >
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <span
                style={{
                  fontFamily: 'ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace',
                  fontSize: 14,
                  fontWeight: 800,
                  color: '#1e3a8a',
                  backgroundColor: '#eff6ff',
                  border: '1px solid #bfdbfe',
                  padding: '2px 8px',
                  borderRadius: 6
                }}
              >
                {sampleNo}
              </span>
              <CrmStatusBadge status={status} />
            </div>
            <div style={{ fontSize: 12, color: '#64748b', display: 'flex', alignItems: 'center', gap: 5, marginTop: 6 }}>
              <Clock size={12} color="#94a3b8" />
              <span>Requested on: <b>{formattedDate}</b></span>
            </div>
          </div>

          {/* Lifecycle Milestone Flow matching exact user requirements */}
          <div style={{ display: 'flex', alignItems: 'center', gap: 5, flexWrap: 'wrap' }}>
            <span
              style={{
                fontSize: 11,
                fontWeight: 700,
                padding: '3px 7px',
                borderRadius: 5,
                backgroundColor: statusLower === 'requested' ? '#eff6ff' : '#f8fafc',
                color: statusLower === 'requested' ? '#1d4ed8' : '#64748b',
                border: `1px solid ${statusLower === 'requested' ? '#bfdbfe' : '#e2e8f0'}`
              }}
            >
              1. Requested
            </span>
            <ArrowRight size={10} color="#94a3b8" />
            <span
              style={{
                fontSize: 11,
                fontWeight: 700,
                padding: '3px 7px',
                borderRadius: 5,
                backgroundColor: statusLower === 'dispatched' ? '#f5f3ff' : '#f8fafc',
                color: statusLower === 'dispatched' ? '#6d28d9' : '#64748b',
                border: `1px solid ${statusLower === 'dispatched' ? '#ddd6fe' : '#e2e8f0'}`
              }}
            >
              2. Dispatched
            </span>
            <ArrowRight size={10} color="#94a3b8" />
            <span
              style={{
                fontSize: 11,
                fontWeight: 700,
                padding: '3px 7px',
                borderRadius: 5,
                backgroundColor: statusLower === 'delivered' ? '#ecfeff' : '#f8fafc',
                color: statusLower === 'delivered' ? '#0e7490' : '#64748b',
                border: `1px solid ${statusLower === 'delivered' ? '#a5f3fc' : '#e2e8f0'}`
              }}
            >
              3. Delivered
            </span>
            <ArrowRight size={10} color="#94a3b8" />
            <span
              style={{
                fontSize: 11,
                fontWeight: 700,
                padding: '3px 7px',
                borderRadius: 5,
                backgroundColor: statusLower === 'done' || statusLower === 'approved' ? '#ecfdf5' : (statusLower === 'rejected' ? '#fef2f2' : '#f8fafc'),
                color: statusLower === 'done' || statusLower === 'approved' ? '#047857' : (statusLower === 'rejected' ? '#dc2626' : '#94a3b8'),
                border: `1px solid ${statusLower === 'done' || statusLower === 'approved' ? '#a7f3d0' : (statusLower === 'rejected' ? '#fecaca' : '#e2e8f0')}`
              }}
            >
              4. {statusLower === 'rejected' ? 'Rejected' : 'Done'}
            </span>
          </div>
        </div>

        {/* Customer Information Section */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
          <div style={{ fontSize: 11.5, fontWeight: 800, color: '#475569', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
            Customer / Lead Account
          </div>
          <div
            style={{
              backgroundColor: '#ffffff',
              border: '1px solid #e2e8f0',
              borderRadius: 8,
              padding: '12px 14px',
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
              gap: 12
            }}
          >
            <div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontWeight: 700, color: '#0f172a', fontSize: 13.5 }}>
                <Building2 size={14} color="#2E6FA0" />
                <span>{customerName}</span>
              </div>
              {area && (
                <div style={{ fontSize: 11.5, color: '#64748b', display: 'flex', alignItems: 'center', gap: 4, marginTop: 4 }}>
                  <MapPin size={12} color="#94a3b8" />
                  <span>{area}</span>
                </div>
              )}
            </div>

            {(contactPerson || phone || email) && (
              <div>
                {contactPerson && (
                  <div style={{ fontSize: 12, color: '#334155', display: 'flex', alignItems: 'center', gap: 5, fontWeight: 600 }}>
                    <User size={12} color="#64748b" />
                    <span>{contactPerson}</span>
                  </div>
                )}
                {phone && (
                  <div style={{ fontSize: 11.5, color: '#64748b', display: 'flex', alignItems: 'center', gap: 5, marginTop: 3 }}>
                    <Phone size={12} color="#94a3b8" />
                    <span>{phone}</span>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>

        {/* Requested Sample Products Table */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
            <span style={{ fontSize: 11.5, fontWeight: 800, color: '#475569', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
              Sample Products ({items.length} items • {totalQuantity} pcs total)
            </span>
          </div>

          <div
            style={{
              border: '1px solid #e2e8f0',
              borderRadius: 8,
              overflow: 'hidden',
              backgroundColor: '#ffffff'
            }}
          >
            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 12.5, textAlign: 'left' }}>
              <thead>
                <tr style={{ backgroundColor: '#f8fafc', borderBottom: '1px solid #e2e8f0' }}>
                  <th style={{ padding: '9px 12px', fontWeight: 700, color: '#475569', width: '38%' }}>Product Name</th>
                  <th style={{ padding: '9px 12px', fontWeight: 700, color: '#475569', width: '14%', textAlign: 'center' }}>Quantity</th>
                  <th style={{ padding: '9px 12px', fontWeight: 700, color: '#475569', width: '48%' }}>Specification / Trial Specs</th>
                </tr>
              </thead>
              <tbody>
                {items.map((it, idx) => (
                  <tr key={idx} style={{ borderBottom: idx < items.length - 1 ? '1px solid #f1f5f9' : 'none' }}>
                    <td style={{ padding: '10px 12px' }}>
                      <div style={{ fontWeight: 700, color: '#0f172a' }}>{it.product || it.name || it.item || 'Sample Product'}</div>
                      {it.notes && (
                        <div style={{ fontSize: 11, color: '#64748b', marginTop: 2 }}>
                          Note: {it.notes}
                        </div>
                      )}
                    </td>
                    <td style={{ padding: '10px 12px', textAlign: 'center' }}>
                      <span
                        style={{
                          fontSize: 11.5,
                          fontWeight: 700,
                          backgroundColor: '#eff6ff',
                          color: '#2563eb',
                          padding: '2px 8px',
                          borderRadius: 4,
                          border: '1px solid #bfdbfe'
                        }}
                      >
                        {it.quantity ?? 1} pcs
                      </span>
                    </td>
                    <td style={{ padding: '10px 12px', color: '#475569', fontSize: 12 }}>
                      {it.specification ? (
                        <span>{it.specification}</span>
                      ) : (
                        <span style={{ color: '#94a3b8', fontStyle: 'italic' }}>Standard factory specifications</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* Courier & Dispatch Tracking Information (if dispatched or later) */}
        {(statusLower === 'dispatched' || statusLower === 'delivered' || statusLower === 'done' || statusLower === 'approved' || statusLower === 'rejected' || courierPartner || trackingNo) && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
            <div style={{ fontSize: 11.5, fontWeight: 800, color: '#475569', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
              Dispatch & Logistics Tracking
            </div>
            <div
              style={{
                backgroundColor: '#f5f3ff',
                border: '1px solid #ddd6fe',
                borderRadius: 8,
                padding: '12px 14px',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                flexWrap: 'wrap',
                gap: 12
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                <div style={{ width: 34, height: 34, borderRadius: 8, backgroundColor: '#ede9fe', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#6d28d9' }}>
                  <Truck size={18} />
                </div>
                <div>
                  <div style={{ fontSize: 12.5, fontWeight: 700, color: '#4c1d95' }}>
                    {courierPartner || 'Dispatched via Courier'}
                  </div>
                  <div style={{ fontSize: 11.5, color: '#6d28d9', marginTop: 1 }}>
                    AWB / Tracking Number: <b>{trackingNo || 'Generated on Dispatch'}</b>
                  </div>
                </div>
              </div>

              {dispatchDate && (
                <div style={{ fontSize: 11.5, color: '#7c3aed', fontWeight: 600 }}>
                  Dispatched on: {new Date(dispatchDate).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}
                </div>
              )}
            </div>
          </div>
        )}

        {/* Customer Testing Feedback / Trial Results (if any) */}
        {(sample.feedback || statusLower === 'done' || statusLower === 'approved' || statusLower === 'rejected') && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
            <div style={{ fontSize: 11.5, fontWeight: 800, color: statusLower === 'rejected' ? '#991b1b' : '#065f46', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
              Customer Test Evaluation & Trial Result
            </div>
            <div
              style={{
                backgroundColor: statusLower === 'rejected' ? '#fef2f2' : '#ecfdf5',
                border: `1px solid ${statusLower === 'rejected' ? '#fecaca' : '#a7f3d0'}`,
                borderRadius: 8,
                padding: '10px 14px',
                fontSize: 12.5,
                color: statusLower === 'rejected' ? '#b91c1c' : '#047857',
                lineHeight: 1.4,
                fontWeight: 600
              }}
            >
              {sample.feedback || (statusLower === 'rejected' ? 'Sample failed customer testing specifications.' : 'Sample successfully tested and approved by customer.')}
            </div>
          </div>
        )}

        {/* Notes / Remarks */}
        {(sample.notes || sample.remarks) && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
            <div style={{ fontSize: 11.5, fontWeight: 800, color: '#475569', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
              Notes & Special Instructions
            </div>
            <div
              style={{
                backgroundColor: '#f8fafc',
                border: '1px solid #e2e8f0',
                borderRadius: 8,
                padding: '10px 12px',
                fontSize: 12.5,
                color: '#334155',
                lineHeight: 1.4
              }}
            >
              {sample.notes || sample.remarks}
            </div>
          </div>
        )}

        {/* Footer Actions */}
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', borderTop: '1px solid #e2e8f0', paddingTop: 14, marginTop: 4 }}>
          <button
            type="button"
            onClick={onClose}
            style={{
              padding: '8px 16px',
              borderRadius: 7,
              border: '1px solid #cbd5e1',
              backgroundColor: '#ffffff',
              fontSize: 12.5,
              fontWeight: 600,
              color: '#64748b',
              cursor: 'pointer'
            }}
          >
            Close
          </button>

          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            {onEdit && (
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onEdit(sample);
                }}
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 6,
                  padding: '8px 15px',
                  borderRadius: 7,
                  border: '1px solid #cbd5e1',
                  backgroundColor: '#ffffff',
                  color: '#0f172a',
                  fontSize: 12.5,
                  fontWeight: 700,
                  cursor: 'pointer',
                  transition: 'all 0.15s ease'
                }}
                onMouseEnter={e => { e.currentTarget.style.backgroundColor = '#f1f5f9'; }}
                onMouseLeave={e => { e.currentTarget.style.backgroundColor = '#ffffff'; }}
              >
                <Edit3 size={13} color="#2E6FA0" />
                <span>Edit Sample</span>
              </button>
            )}

            {/* If Requested: Dispatch Action */}
            {statusLower === 'requested' && onDispatch && (
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onDispatch(sample);
                }}
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 6,
                  padding: '8px 16px',
                  borderRadius: 7,
                  backgroundColor: '#2E6FA0',
                  color: '#ffffff',
                  border: 'none',
                  fontSize: 12.5,
                  fontWeight: 700,
                  cursor: 'pointer',
                  boxShadow: '0 2px 6px rgba(46,111,160,0.25)'
                }}
              >
                <Truck size={14} />
                <span>Dispatch Sample</span>
              </button>
            )}

            {/* If Dispatched: Mark Delivered Action */}
            {statusLower === 'dispatched' && onMarkDelivered && (
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onMarkDelivered(sample);
                }}
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 6,
                  padding: '8px 16px',
                  borderRadius: 7,
                  backgroundColor: '#0891b2',
                  color: '#ffffff',
                  border: 'none',
                  fontSize: 12.5,
                  fontWeight: 700,
                  cursor: 'pointer',
                  boxShadow: '0 2px 6px rgba(8,145,178,0.25)'
                }}
              >
                <PackageCheck size={14} />
                <span>Mark Delivered (Customer Received)</span>
              </button>
            )}

            {/* If Delivered: Customer Tests Sample -> SUCCESS (Done) or FAIL (Rejected) */}
            {statusLower === 'delivered' && (
              <>
                {onReject && (
                  <button
                    type="button"
                    onClick={() => {
                      onClose();
                      onReject(sample);
                    }}
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: 6,
                      padding: '8px 16px',
                      borderRadius: 7,
                      backgroundColor: '#dc2626',
                      color: '#ffffff',
                      border: 'none',
                      fontSize: 12.5,
                      fontWeight: 700,
                      cursor: 'pointer',
                      boxShadow: '0 2px 6px rgba(220,38,38,0.25)'
                    }}
                  >
                    <XCircle size={14} />
                    <span>Reject (Fail)</span>
                  </button>
                )}

                {onDone && (
                  <button
                    type="button"
                    onClick={() => {
                      onClose();
                      onDone(sample);
                    }}
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: 6,
                      padding: '8px 16px',
                      borderRadius: 7,
                      backgroundColor: '#059669',
                      color: '#ffffff',
                      border: 'none',
                      fontSize: 12.5,
                      fontWeight: 700,
                      cursor: 'pointer',
                      boxShadow: '0 2px 6px rgba(5,150,105,0.25)'
                    }}
                  >
                    <CheckCircle2 size={14} />
                    <span>Done (Success)</span>
                  </button>
                )}
              </>
            )}
          </div>
        </div>

      </div>
    </CrmModal>
  );
};

export default SampleDetailModal;
