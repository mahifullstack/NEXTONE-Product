import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useCrm } from '../../../context/CrmContext.jsx';
import { CrmModal } from '../common/CrmModal.jsx';
import { CrmConfirmDialog } from '../common/CrmConfirmDialog.jsx';
import { CrmStatusBadge } from '../common/CrmStatusBadge.jsx';
import { CRM_MAIN_STAGES, CRM_TERMINAL_STAGES } from '../common/CrmPipeline.jsx';
import { AddFollowupModal } from '../followups/AddFollowupModal.jsx';
import { CreateQuotationModal } from '../quotations/CreateQuotationModal.jsx';
import { RequestSampleModal } from '../samples/RequestSampleModal.jsx';
import { CreateOrderModal } from '../orders/CreateOrderModal.jsx';
import { StatusChangeModal } from './StatusChangeModal.jsx';
import { EditLeadModal } from './EditLeadModal.jsx';
import { ConvertCustomerModal } from './ConvertCustomerModal.jsx';
import {
  Building2, Phone, Mail, MapPin, UserCheck, Calendar,
  Clock, FileText, Package, ShoppingCart,
  Check, ArrowRight, ExternalLink, Edit3, Trash2,
  Layers, MessageCircle, Briefcase, Tag, ChevronRight, Plus
} from 'lucide-react';

export const LeadOverviewModal = ({ isOpen, onClose, lead }) => {
  const navigate = useNavigate();
  const { quickUpdateLeadStage, hasPermission, deleteLead } = useCrm();

  // Child action modals
  const [isFollowupModalOpen, setIsFollowupModalOpen] = useState(false);
  const [isQuotationModalOpen, setIsQuotationModalOpen] = useState(false);
  const [isSampleModalOpen, setIsSampleModalOpen] = useState(false);
  const [isOrderModalOpen, setIsOrderModalOpen] = useState(false);
  const [isFormalStageModalOpen, setIsFormalStageModalOpen] = useState(false);
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [isConvertModalOpen, setIsConvertModalOpen] = useState(false);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);

  if (!isOpen || !lead) return null;

  const rawCurrent = (lead.stage || '').trim();
  const currentStage = (rawCurrent && rawCurrent.toLowerCase() !== 'converted') ? rawCurrent : 'Qualified';
  const isTerminal = CRM_TERMINAL_STAGES.some(
    ts => ts.toLowerCase().trim() === currentStage.toLowerCase().trim()
  );

  const getStageIndex = (stage) => {
    const s = (stage || '').toLowerCase().trim();
    if (s.includes('new')) return 0;
    if (s.includes('qualif')) return 1;
    if (s.includes('quot')) return 2;
    if (s.includes('samp')) return 3;
    if (s.includes('ord')) return 4;
    return 0;
  };

  const currentIndex = getStageIndex(currentStage);

  const handleStageClick = (stageName) => {
    if (stageName === currentStage) return;
    quickUpdateLeadStage(lead._id || lead.id, stageName);
  };

  const getCompanyInitials = (name) => {
    if (!name) return 'LD';
    const words = name.trim().split(/\s+/);
    if (words.length >= 2) {
      return (words[0][0] + words[1][0]).toUpperCase();
    }
    return name.slice(0, 2).toUpperCase();
  };

  const renderPriorityBadge = (priority) => {
    if (!priority) return null;
    const p = priority.toLowerCase();
    let bg = '#f1f5f9';
    let color = '#475569';
    let border = '#e2e8f0';

    if (p === 'hot') {
      bg = '#fef2f2';
      color = '#dc2626';
      border = '#fecaca';
    } else if (p === 'warm') {
      bg = '#fffbeb';
      color = '#d97706';
      border = '#fde68a';
    } else if (p === 'cold') {
      bg = '#f0f9ff';
      color = '#0284c7';
      border = '#bae6fd';
    }

    return (
      <span
        style={{
          fontSize: 11,
          fontWeight: 700,
          padding: '2px 8px',
          borderRadius: 20,
          backgroundColor: bg,
          color: color,
          border: `1px solid ${border}`,
          textTransform: 'capitalize'
        }}
      >
        {priority}
      </span>
    );
  };

  return (
    <>
      <CrmModal isOpen={isOpen} onClose={onClose} maxWidth={840}>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>

          {/* ── 1. Top Header: Modern Identity & Clean Actions ── */}
          <div
            style={{
              display: 'flex',
              alignItems: 'flex-start',
              justifyContent: 'space-between',
              gap: 16,
              paddingRight: 40,
              paddingBottom: 14,
              borderBottom: '1px solid #f1f5f9'
            }}
          >
            {/* Identity Info */}
            <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
              <div
                style={{
                  width: 44,
                  height: 44,
                  borderRadius: 10,
                  background: 'linear-gradient(135deg, #2E6FA0 0%, #1e4a6d 100%)',
                  color: '#ffffff',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  fontSize: 16,
                  fontWeight: 800,
                  letterSpacing: '0.02em',
                  boxShadow: '0 4px 10px rgba(46,111,160,0.25)',
                  flexShrink: 0
                }}
              >
                {getCompanyInitials(lead.company)}
              </div>

              <div>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                  <h2 style={{ margin: 0, fontSize: 18, fontWeight: 800, color: '#0f172a', letterSpacing: '-0.02em' }}>
                    {lead.company}
                  </h2>
                  <CrmStatusBadge status={currentStage} />
                  {renderPriorityBadge(lead.priority)}
                </div>

                <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginTop: 4, flexWrap: 'wrap', fontSize: 12, color: '#64748b' }}>
                  <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                    <Tag size={12} color="#94a3b8" />
                    <span>{lead.productRequirement || 'General Precision Requirement'}</span>
                  </span>
                </div>
              </div>
            </div>

            {/* Action Buttons */}
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
              {hasPermission('leads', 'edit') && (
                <button
                  type="button"
                  onClick={() => setIsEditModalOpen(true)}
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: 5,
                    padding: '6px 12px',
                    borderRadius: 7,
                    border: '1px solid #c0d8ec',
                    backgroundColor: '#edf5fb',
                    color: '#2E6FA0',
                    fontSize: 12,
                    fontWeight: 700,
                    cursor: 'pointer',
                    transition: 'all 0.15s ease'
                  }}
                  onMouseEnter={e => { e.currentTarget.style.backgroundColor = '#deeaf4'; }}
                  onMouseLeave={e => { e.currentTarget.style.backgroundColor = '#edf5fb'; }}
                  title="Edit Lead Information"
                >
                  <Edit3 size={12} />
                  <span>Edit</span>
                </button>
              )}

              {Boolean(lead.isConverted || lead.convertedCustomerId || (lead.stage || '').toLowerCase().trim() === 'converted') ? (
                <div
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: 5,
                    padding: '6px 12px',
                    borderRadius: 7,
                    border: '1px solid #10b981',
                    backgroundColor: '#ecfdf5',
                    color: '#059669',
                    fontSize: 12,
                    fontWeight: 700
                  }}
                  title="Lead is converted"
                >
                  <UserCheck size={12} />
                  <span>Converted</span>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => setIsConvertModalOpen(true)}
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: 5,
                    padding: '6px 12px',
                    borderRadius: 7,
                    border: '1px solid #a7f3d0',
                    backgroundColor: '#ecfdf5',
                    color: '#059669',
                    fontSize: 12,
                    fontWeight: 700,
                    cursor: 'pointer',
                    transition: 'all 0.15s ease'
                  }}
                  onMouseEnter={e => { e.currentTarget.style.backgroundColor = '#d1fae5'; }}
                  onMouseLeave={e => { e.currentTarget.style.backgroundColor = '#ecfdf5'; }}
                  title="Convert Lead to Customer Master"
                >
                  <UserCheck size={12} />
                  <span>Convert</span>
                </button>
              )}

              <button
                type="button"
                onClick={() => {
                  onClose();
                  navigate(`/crm/leads/${lead.id}`);
                }}
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 5,
                  padding: '6px 12px',
                  borderRadius: 7,
                  border: '1px solid #e2e8f0',
                  backgroundColor: '#ffffff',
                  color: '#334155',
                  fontSize: 12,
                  fontWeight: 600,
                  cursor: 'pointer',
                  transition: 'all 0.15s ease'
                }}
                onMouseEnter={e => { e.currentTarget.style.backgroundColor = '#f8fafc'; }}
                onMouseLeave={e => { e.currentTarget.style.backgroundColor = '#ffffff'; }}
              >
                <span>Workspace</span>
                <ExternalLink size={11} />
              </button>

              <button
                type="button"
                onClick={() => setShowDeleteConfirm(true)}
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 4,
                  padding: '6px 10px',
                  borderRadius: 7,
                  border: '1px solid #fecaca',
                  backgroundColor: '#fef2f2',
                  color: '#dc2626',
                  fontSize: 12,
                  fontWeight: 600,
                  cursor: 'pointer',
                  transition: 'all 0.15s ease'
                }}
                onMouseEnter={e => { e.currentTarget.style.backgroundColor = '#fee2e2'; }}
                onMouseLeave={e => { e.currentTarget.style.backgroundColor = '#fef2f2'; }}
                title="Delete lead record"
              >
                <Trash2 size={12} />
                <span>Delete</span>
              </button>
            </div>
          </div>

          {/* ── 2. Connected Pipeline Stepper ── */}
          <div
            style={{
              padding: '12px 14px',
              backgroundColor: '#f8fafc',
              borderRadius: 10,
              border: '1px solid #e2e8f0'
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 10 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                <Layers size={13} color="#2E6FA0" />
                <span style={{ fontSize: 11, fontWeight: 700, color: '#334155', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
                  Pipeline Progression
                </span>
              </div>
              <span style={{ fontSize: 11, color: '#64748b', fontWeight: 500 }}>
                Click any stage to update immediately
              </span>
            </div>

            {/* Stepper Steps */}
            <div style={{ display: 'flex', alignItems: 'center', gap: 6, overflowX: 'auto', paddingBottom: 2 }}>
              {CRM_MAIN_STAGES.map((stage, idx) => {
                const isCompleted = !isTerminal && idx < currentIndex;
                const isActive = !isTerminal && idx === currentIndex;

                let bg = '#ffffff';
                let border = '#e2e8f0';
                let textColor = '#475569';

                if (isActive) {
                  bg = '#2E6FA0';
                  border = '#2E6FA0';
                  textColor = '#ffffff';
                } else if (isCompleted) {
                  bg = '#edf5fb';
                  border = '#c0d8ec';
                  textColor = '#2E6FA0';
                }

                return (
                  <React.Fragment key={stage}>
                    <button
                      type="button"
                      onClick={() => handleStageClick(stage)}
                      style={{
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: 6,
                        padding: '6px 12px',
                        borderRadius: 7,
                        backgroundColor: bg,
                        border: `1.5px solid ${border}`,
                        color: textColor,
                        fontSize: 12,
                        fontWeight: isActive ? 700 : 600,
                        cursor: 'pointer',
                        whiteSpace: 'nowrap',
                        boxShadow: isActive ? '0 2px 8px rgba(46,111,160,0.25)' : 'none',
                        transition: 'all 0.15s ease'
                      }}
                    >
                      {isCompleted ? (
                        <Check size={12} strokeWidth={2.8} />
                      ) : (
                        <span
                          style={{
                            fontSize: 10,
                            fontWeight: 700,
                            width: 16,
                            height: 16,
                            borderRadius: '50%',
                            display: 'inline-flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            backgroundColor: isActive ? 'rgba(255,255,255,0.25)' : '#f1f5f9',
                            color: isActive ? '#ffffff' : '#64748b'
                          }}
                        >
                          {idx + 1}
                        </span>
                      )}
                      <span>{stage}</span>
                    </button>

                    {idx < CRM_MAIN_STAGES.length - 1 && (
                      <ChevronRight size={13} color="#cbd5e1" style={{ flexShrink: 0 }} />
                    )}
                  </React.Fragment>
                );
              })}
            </div>

            {/* Terminal Outcomes (Lost / Not Qualified / Not Interested) */}
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: 8,
                marginTop: 10,
                paddingTop: 8,
                borderTop: '1px solid #eef2f6'
              }}
            >
              <span style={{ fontSize: 11, color: '#94a3b8', fontWeight: 500 }}>
                Other Outcomes:
              </span>
              <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                {CRM_TERMINAL_STAGES.map(ts => {
                  const isMatch = (currentStage || '').toLowerCase().trim() === ts.toLowerCase().trim();
                  return (
                    <button
                      key={ts}
                      type="button"
                      onClick={() => handleStageClick(ts)}
                      style={{
                        padding: '3px 9px',
                        borderRadius: 5,
                        fontSize: 11,
                        fontWeight: 600,
                        backgroundColor: isMatch ? '#fee2e2' : '#ffffff',
                        color: isMatch ? '#dc2626' : '#64748b',
                        border: isMatch ? '1px solid #fca5a5' : '1px solid #e2e8f0',
                        cursor: 'pointer',
                        transition: 'all 0.12s ease'
                      }}
                      onMouseEnter={e => {
                        if (!isMatch) {
                          e.currentTarget.style.backgroundColor = '#f8fafc';
                          e.currentTarget.style.borderColor = '#cbd5e1';
                        }
                      }}
                      onMouseLeave={e => {
                        if (!isMatch) {
                          e.currentTarget.style.backgroundColor = '#ffffff';
                          e.currentTarget.style.borderColor = '#e2e8f0';
                        }
                      }}
                    >
                      {ts}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {/* ── 3. Quick Action Row ── */}
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 8,
              flexWrap: 'wrap',
              backgroundColor: '#f8fafc',
              padding: '8px 12px',
              borderRadius: 8,
              border: '1px solid #eef2f6'
            }}
          >
            <span style={{ fontSize: 11, fontWeight: 700, color: '#64748b', textTransform: 'uppercase', letterSpacing: '0.04em', marginRight: 4 }}>
              Actions:
            </span>

            {/* Schedule Follow-up (Only allowed for active pipeline leads, NOT for Not Qualified / Not Interested / Lost) */}
            {!['not qualified', 'unqualified', 'not interested', 'lost', 'lead lost', 'closed lost'].includes(String(lead.stage || '').toLowerCase().trim()) && (
              <button
                type="button"
                onClick={() => setIsFollowupModalOpen(true)}
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 6,
                  padding: '6px 14px',
                  borderRadius: 7,
                  backgroundColor: '#2E6FA0',
                  color: '#ffffff',
                  border: 'none',
                  fontSize: 12,
                  fontWeight: 700,
                  cursor: 'pointer',
                  boxShadow: '0 2px 6px rgba(46,111,160,0.25)',
                  transition: 'all 0.15s ease'
                }}
                onMouseEnter={e => { e.currentTarget.style.backgroundColor = '#245a84'; }}
                onMouseLeave={e => { e.currentTarget.style.backgroundColor = '#2E6FA0'; }}
              >
                <Clock size={13} strokeWidth={2.4} />
                <span>Schedule Follow-up</span>
              </button>
            )}

            {/* Quotation */}
            <button
              type="button"
              onClick={() => setIsQuotationModalOpen(true)}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: 6,
                padding: '6px 13px',
                borderRadius: 7,
                backgroundColor: '#ffffff',
                color: '#2E6FA0',
                border: '1px solid #c0d8ec',
                fontSize: 12,
                fontWeight: 600,
                cursor: 'pointer',
                transition: 'all 0.15s ease'
              }}
              onMouseEnter={e => { e.currentTarget.style.backgroundColor = '#edf5fb'; }}
              onMouseLeave={e => { e.currentTarget.style.backgroundColor = '#ffffff'; }}
            >
              <FileText size={13} />
              <span>Quotation</span>
            </button>

            {/* Sample */}
            <button
              type="button"
              onClick={() => setIsSampleModalOpen(true)}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: 6,
                padding: '6px 13px',
                borderRadius: 7,
                backgroundColor: '#ffffff',
                color: '#475569',
                border: '1px solid #cbd5e1',
                fontSize: 12,
                fontWeight: 600,
                cursor: 'pointer',
                transition: 'all 0.15s ease'
              }}
              onMouseEnter={e => { e.currentTarget.style.backgroundColor = '#f1f5f9'; }}
              onMouseLeave={e => { e.currentTarget.style.backgroundColor = '#ffffff'; }}
            >
              <Package size={13} />
              <span>Sample</span>
            </button>

            {/* Confirm Order */}
            <button
              type="button"
              onClick={() => setIsOrderModalOpen(true)}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: 6,
                padding: '6px 14px',
                borderRadius: 7,
                backgroundColor: '#ecfdf5',
                color: '#059669',
                border: '1px solid #a7f3d0',
                fontSize: 12,
                fontWeight: 700,
                cursor: 'pointer',
                transition: 'all 0.15s ease'
              }}
              onMouseEnter={e => { e.currentTarget.style.backgroundColor = '#d1fae5'; }}
              onMouseLeave={e => { e.currentTarget.style.backgroundColor = '#ecfdf5'; }}
            >
              <ShoppingCart size={13} />
              <span>Confirm Order</span>
            </button>
          </div>

          {/* ── 4. Two-Column Structured Details Grid ── */}
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 14 }}>

            {/* Left Card: Contact Information */}
            <div
              style={{
                backgroundColor: '#ffffff',
                borderRadius: 10,
                border: '1px solid #e2e8f0',
                padding: '14px 16px',
                display: 'flex',
                flexDirection: 'column',
                gap: 12
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', borderBottom: '1px solid #f1f5f9', paddingBottom: 8 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 11, fontWeight: 700, color: '#2E6FA0', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
                  <Building2 size={13} />
                  <span>Contact Information</span>
                </div>
                {Array.isArray(lead.contactPersons) && lead.contactPersons.length > 1 && (
                  <span style={{ fontSize: 10, fontWeight: 700, color: '#059669', backgroundColor: '#ecfdf5', padding: '1px 7px', borderRadius: 10, border: '1px solid #a7f3d0' }}>
                    {lead.contactPersons.length} Contacts
                  </span>
                )}
              </div>

              {Array.isArray(lead.contactPersons) && lead.contactPersons.length > 0 ? (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                  {lead.contactPersons.map((c, idx) => {
                    const cleanPhone = (c.mobile || '').replace(/\D/g, '');
                    return (
                      <div
                        key={idx}
                        style={{
                          padding: '8px 10px',
                          borderRadius: 8,
                          backgroundColor: '#f8fafc',
                          border: c.isPrimary ? '1px solid #bae6fd' : '1px solid #eef2f6'
                        }}
                      >
                        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                          <div style={{ fontSize: 13, fontWeight: 700, color: '#0f172a' }}>
                            {c.name}
                          </div>
                          {c.isPrimary && (
                            <span style={{ fontSize: 10, fontWeight: 700, color: '#0284c7', backgroundColor: '#e0f2fe', padding: '1px 6px', borderRadius: 4 }}>
                              Primary
                            </span>
                          )}
                        </div>
                        {c.designation && (
                          <div style={{ fontSize: 11, color: '#64748b', marginTop: 1 }}>{c.designation}</div>
                        )}

                        <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginTop: 6, fontSize: 12, flexWrap: 'wrap' }}>
                          {c.mobile && (
                            <div style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                              <a
                                href={`tel:${c.mobile}`}
                                style={{
                                  color: '#2E6FA0',
                                  textDecoration: 'none',
                                  fontWeight: 600,
                                  display: 'inline-flex',
                                  alignItems: 'center',
                                  gap: 4
                                }}
                              >
                                <Phone size={12} /> {c.mobile}
                              </a>
                              {cleanPhone && (
                                <a
                                  href={`https://wa.me/${cleanPhone.length === 10 ? '91' + cleanPhone : cleanPhone}`}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  title="Chat on WhatsApp"
                                  style={{
                                    display: 'inline-flex',
                                    alignItems: 'center',
                                    justifyContent: 'center',
                                    padding: '2px 4px',
                                    borderRadius: 4,
                                    backgroundColor: '#dcfce7',
                                    color: '#15803d',
                                    textDecoration: 'none',
                                    fontSize: 10,
                                    fontWeight: 700,
                                    marginLeft: 2
                                  }}
                                >
                                  <MessageCircle size={11} />
                                </a>
                              )}
                            </div>
                          )}
                          {c.email && (
                            <a
                              href={`mailto:${c.email}`}
                              style={{
                                color: '#475569',
                                textDecoration: 'none',
                                display: 'inline-flex',
                                alignItems: 'center',
                                gap: 4
                              }}
                            >
                              <Mail size={12} /> {c.email}
                            </a>
                          )}
                        </div>
                      </div>
                    );
                  })}
                  <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginTop: 2, fontSize: 11.5, color: '#64748b' }}>
                    <MapPin size={12} color="#94a3b8" />
                    <span>{lead.city || 'Gujarat'}, {lead.area || 'All Areas'}</span>
                  </div>
                </div>
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                  <div style={{ fontSize: 13.5, fontWeight: 700, color: '#0f172a' }}>
                    {lead.contactPerson1 || lead.contactPerson || 'Key Representative'}
                  </div>

                  <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 12 }}>
                    <div style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}>
                      <Phone size={12} color="#2E6FA0" />
                      <a href={`tel:${lead.mobile || lead.phone}`} style={{ color: '#2E6FA0', textDecoration: 'none', fontWeight: 600 }}>
                        {lead.mobile || lead.phone || 'No phone provided'}
                      </a>
                    </div>
                    {lead.mobile && (
                      <a
                        href={`https://wa.me/${(lead.mobile || '').replace(/\D/g, '')}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        title="Chat on WhatsApp"
                        style={{
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: 3,
                          padding: '2px 6px',
                          borderRadius: 4,
                          backgroundColor: '#dcfce7',
                          color: '#15803d',
                          textDecoration: 'none',
                          fontSize: 10.5,
                          fontWeight: 700
                        }}
                      >
                        <MessageCircle size={11} /> WhatsApp
                      </a>
                    )}
                  </div>

                  {lead.email && (
                    <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 12 }}>
                      <Mail size={12} color="#64748b" />
                      <a href={`mailto:${lead.email}`} style={{ color: '#475569', textDecoration: 'none' }}>
                        {lead.email}
                      </a>
                    </div>
                  )}

                  <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 11.5, color: '#64748b', marginTop: 2 }}>
                    <MapPin size={12} color="#94a3b8" />
                    <span>{lead.city || 'Gujarat'}, {lead.area || 'All Areas'}</span>
                  </div>
                </div>
              )}
            </div>

            {/* Right Card: Assignment & Follow-up Details */}
            <div
              style={{
                backgroundColor: '#ffffff',
                borderRadius: 10,
                border: '1px solid #e2e8f0',
                padding: '14px 16px',
                display: 'flex',
                flexDirection: 'column',
                gap: 12
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', borderBottom: '1px solid #f1f5f9', paddingBottom: 8 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 11, fontWeight: 700, color: '#2E6FA0', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
                  <Briefcase size={13} />
                  <span>Lead & Assignment</span>
                </div>
              </div>

              {/* Assignment & Source Info */}
              <div style={{ display: 'flex', flexDirection: 'column', gap: 10, fontSize: 12 }}>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                  <span style={{ color: '#64748b', display: 'flex', alignItems: 'center', gap: 5 }}>
                    <UserCheck size={13} color="#94a3b8" /> Sales Owner:
                  </span>
                  <span style={{ fontWeight: 700, color: '#0f172a' }}>
                    {lead.ownerName || lead.assignedTo || 'Sales Representative'}
                  </span>
                </div>

                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                  <span style={{ color: '#64748b', display: 'flex', alignItems: 'center', gap: 5 }}>
                    <Tag size={13} color="#94a3b8" /> Lead Source:
                  </span>
                  <span style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: 5,
                    padding: '2px 8px',
                    borderRadius: 6,
                    fontSize: 11,
                    fontWeight: 700,
                    color: '#1d4ed8',
                    backgroundColor: '#eff6ff',
                    border: '1px solid #bfdbfe'
                  }}>
                    {lead.source || 'Website'}
                  </span>
                </div>

                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                  <span style={{ color: '#64748b', display: 'flex', alignItems: 'center', gap: 5 }}>
                    <Layers size={13} color="#94a3b8" /> Current Stage:
                  </span>
                  <span style={{ color: '#2E6FA0', fontWeight: 700 }}>
                    {currentStage}
                  </span>
                </div>

                <div
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    marginTop: 4,
                    paddingTop: 10,
                    borderTop: '1px solid #f1f5f9',
                    fontSize: 12
                  }}
                >
                  <span style={{ color: '#64748b', display: 'flex', alignItems: 'center', gap: 5 }}>
                    <Calendar size={13} color="#2E6FA0" /> Next Follow-up:
                  </span>
                  {lead.nextFollowupDate ? (
                    <span style={{ fontWeight: 700, color: '#2E6FA0' }}>
                      {lead.nextFollowupDate}
                    </span>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setIsFollowupModalOpen(true)}
                      style={{
                        background: 'none',
                        border: 'none',
                        padding: 0,
                        color: '#2E6FA0',
                        fontWeight: 600,
                        fontSize: 11.5,
                        cursor: 'pointer',
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: 2
                      }}
                    >
                      <Plus size={11} /> Schedule now
                    </button>
                  )}
                </div>
              </div>

            </div>

          </div>

        </div>
      </CrmModal>

      {/* Linked Connected Modals */}
      {isFollowupModalOpen && (
        <AddFollowupModal
          isOpen={isFollowupModalOpen}
          onClose={() => setIsFollowupModalOpen(false)}
          defaultLead={lead}
        />
      )}

      {isQuotationModalOpen && (
        <CreateQuotationModal
          isOpen={isQuotationModalOpen}
          onClose={() => setIsQuotationModalOpen(false)}
          defaultLead={lead}
        />
      )}

      {isSampleModalOpen && (
        <RequestSampleModal
          isOpen={isSampleModalOpen}
          onClose={() => setIsSampleModalOpen(false)}
          defaultLead={lead}
        />
      )}

      {isOrderModalOpen && (
        <CreateOrderModal
          isOpen={isOrderModalOpen}
          onClose={() => setIsOrderModalOpen(false)}
          defaultQuotation={{
            id: `QT-${lead.id}`,
            customer: lead.company,
            company: lead.company,
            totalAmount: lead.estimatedValue || 250000
          }}
        />
      )}

      {isFormalStageModalOpen && (
        <StatusChangeModal
          isOpen={isFormalStageModalOpen}
          onClose={() => setIsFormalStageModalOpen(false)}
          lead={lead}
        />
      )}

      {/* Edit Lead Modal */}
      {isEditModalOpen && (
        <EditLeadModal
          isOpen={isEditModalOpen}
          onClose={() => setIsEditModalOpen(false)}
          lead={lead}
        />
      )}

      {/* Convert to Customer Modal */}
      {isConvertModalOpen && (
        <ConvertCustomerModal
          isOpen={isConvertModalOpen}
          onClose={() => setIsConvertModalOpen(false)}
          lead={lead}
        />
      )}

      {/* Delete Confirmation Modal */}
      <CrmConfirmDialog
        isOpen={showDeleteConfirm}
        onClose={() => setShowDeleteConfirm(false)}
        onConfirm={async () => {
          setIsDeleting(true);
          try {
            await deleteLead(lead.id);
            setShowDeleteConfirm(false);
            onClose();
          } finally {
            setIsDeleting(false);
          }
        }}
        title="Delete Lead Record"
        itemName={lead.company}
        message="Are you sure you want to delete this lead? This action will permanently remove the company, its timeline, and follow-ups from the live CRM backend."
        confirmText="Delete Lead"
        cancelText="Cancel"
        type="danger"
        isLoading={isDeleting}
      />
    </>
  );
};

export default LeadOverviewModal;
