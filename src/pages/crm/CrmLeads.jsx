import React, { useState, useMemo, useRef, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useCrm } from '../../context/CrmContext.jsx';
import { CrmDataTable } from '../../components/crm/common/CrmDataTable.jsx';
import { CrmStatusBadge } from '../../components/crm/common/CrmStatusBadge.jsx';
import { AddLeadModal } from '../../components/crm/leads/AddLeadModal.jsx';
import { StatusChangeModal } from '../../components/crm/leads/StatusChangeModal.jsx';
import { AddFollowupModal } from '../../components/crm/followups/AddFollowupModal.jsx';
import { CreateQuotationModal } from '../../components/crm/quotations/CreateQuotationModal.jsx';
import { RequestSampleModal } from '../../components/crm/samples/RequestSampleModal.jsx';
import { LeadOverviewModal } from '../../components/crm/leads/LeadOverviewModal.jsx';
import { ConvertCustomerModal } from '../../components/crm/leads/ConvertCustomerModal.jsx';
import { EditLeadModal } from '../../components/crm/leads/EditLeadModal.jsx';
import { CrmConfirmDialog } from '../../components/crm/common/CrmConfirmDialog.jsx';
import {
  Plus, Eye, ArrowRightLeft, Clock, MapPin,
  UserCheck, FileText, Package, ChevronRight,
  Phone, RefreshCw, Trash2, Edit3, AlertCircle,
  ChevronDown, Check, Filter, Layers, X, MoreVertical,
  Globe, Users, PhoneCall, Award, MessageCircle, Share2, Tag, ShoppingBag, UserPlus,
  Download, Kanban, LayoutList
} from 'lucide-react';

const PRIORITY_CONFIG = {
  Low: { color: '#16a34a', bg: '#f0fdf4', border: '#bbf7d0', dot: '#4ade80' },
  Medium: { color: '#d97706', bg: '#fffbeb', border: '#fde68a', dot: '#fbbf24' },
  High: { color: '#dc2626', bg: '#fef2f2', border: '#fecaca', dot: '#f87171' },
  Critical: { color: '#7c3aed', bg: '#faf5ff', border: '#e9d5ff', dot: '#c084fc' },
};

const PriorityBadge = ({ priority }) => {
  const p = priority || 'Medium';
  const cfg = PRIORITY_CONFIG[p] || PRIORITY_CONFIG.Medium;
  return (
    <span style={{
      display: 'inline-flex', alignItems: 'center', gap: 5,
      padding: '3px 9px', borderRadius: 99,
      fontSize: 11, fontWeight: 700,
      color: cfg.color, backgroundColor: cfg.bg,
      border: `1px solid ${cfg.border}`,
      whiteSpace: 'nowrap'
    }}>
      <span style={{ width: 6, height: 6, borderRadius: '50%', backgroundColor: cfg.dot, display: 'inline-block' }} />
      {p}
    </span>
  );
};

const SOURCE_CONFIG = {
  'Manual Entry': { label: 'Manually', color: '#0284c7', bg: '#f0f9ff', border: '#bae6fd', icon: UserPlus },
  'Manual': { label: 'Manually', color: '#0284c7', bg: '#f0f9ff', border: '#bae6fd', icon: UserPlus },
  'Manually': { label: 'Manually', color: '#0284c7', bg: '#f0f9ff', border: '#bae6fd', icon: UserPlus },
  'Website': { label: 'Website', color: '#1d4ed8', bg: '#eff6ff', border: '#bfdbfe', icon: Globe },
  'Website Inquiry': { label: 'Website', color: '#1d4ed8', bg: '#eff6ff', border: '#bfdbfe', icon: Globe },
  'IndiaMART': { label: 'IndiaMART', color: '#c2410c', bg: '#fff7ed', border: '#fed7aa', icon: ShoppingBag },
  'Referral': { label: 'Referral', color: '#047857', bg: '#ecfdf5', border: '#a7f3d0', icon: Users },
  'Direct Referral': { label: 'Referral', color: '#047857', bg: '#ecfdf5', border: '#a7f3d0', icon: Users },
  'Cold Call': { label: 'Cold Call', color: '#7c3aed', bg: '#f5f3ff', border: '#ddd6fe', icon: PhoneCall },
  'Cold Outreach': { label: 'Cold Call', color: '#7c3aed', bg: '#f5f3ff', border: '#ddd6fe', icon: PhoneCall },
  'Exhibition': { label: 'Trade Expo / Exhibition', color: '#4338ca', bg: '#eef2ff', border: '#c7d2fe', icon: Award },
  'Trade Expo': { label: 'Trade Expo / Exhibition', color: '#4338ca', bg: '#eef2ff', border: '#c7d2fe', icon: Award },
  'Trade Expo / Exhibition': { label: 'Trade Expo / Exhibition', color: '#4338ca', bg: '#eef2ff', border: '#c7d2fe', icon: Award },
  'Trade Expo 2026': { label: 'Trade Expo / Exhibition', color: '#4338ca', bg: '#eef2ff', border: '#c7d2fe', icon: Award },
  'WhatsApp': { label: 'WhatsApp', color: '#15803d', bg: '#f0fdf4', border: '#bbf7d0', icon: MessageCircle },
  'LinkedIn': { label: 'LinkedIn', color: '#0369a1', bg: '#f0f9ff', border: '#bae6fd', icon: Share2 },
  'Direct Visit': { label: 'Direct Visit', color: '#0e7490', bg: '#ecfeff', border: '#a5f3fc', icon: MapPin },
  'Direct Inbound': { label: 'Direct Visit', color: '#0e7490', bg: '#ecfeff', border: '#a5f3fc', icon: MapPin },
  'Other': { label: 'Other', color: '#475569', bg: '#f8fafc', border: '#e2e8f0', icon: Tag },
};

const getSourceConfig = (source) => {
  if (!source) return { label: 'Website', color: '#1d4ed8', bg: '#eff6ff', border: '#bfdbfe', icon: Globe };
  const s = String(source).trim();
  if (SOURCE_CONFIG[s]) return SOURCE_CONFIG[s];

  const lower = s.toLowerCase();
  if (lower.includes('manual')) return { label: 'Manually', color: '#0284c7', bg: '#f0f9ff', border: '#bae6fd', icon: UserPlus };
  if (lower.includes('indiamart')) return { label: s, color: '#c2410c', bg: '#fff7ed', border: '#fed7aa', icon: ShoppingBag };
  if (lower.includes('web') || lower.includes('site') || lower.includes('online')) return { label: s, color: '#1d4ed8', bg: '#eff6ff', border: '#bfdbfe', icon: Globe };
  if (lower.includes('refer')) return { label: s, color: '#047857', bg: '#ecfdf5', border: '#a7f3d0', icon: Users };
  if (lower.includes('cold') || lower.includes('call') || lower.includes('outreach')) return { label: s, color: '#7c3aed', bg: '#f5f3ff', border: '#ddd6fe', icon: PhoneCall };
  if (lower.includes('expo') || lower.includes('exhibit') || lower.includes('fair')) return { label: s, color: '#4338ca', bg: '#eef2ff', border: '#c7d2fe', icon: Award };
  if (lower.includes('whats') || lower.includes('wa')) return { label: s, color: '#15803d', bg: '#f0fdf4', border: '#bbf7d0', icon: MessageCircle };
  if (lower.includes('link')) return { label: s, color: '#0369a1', bg: '#f0f9ff', border: '#bae6fd', icon: Share2 };
  if (lower.includes('visit') || lower.includes('direct') || lower.includes('inbound') || lower.includes('walk')) return { label: s, color: '#0e7490', bg: '#ecfeff', border: '#a5f3fc', icon: MapPin };

  return { label: s, color: '#475569', bg: '#f8fafc', border: '#e2e8f0', icon: Tag };
};

const SourceBadge = ({ source, sourceDetails }) => {
  const cfg = getSourceConfig(source);
  const Icon = cfg.icon;
  return (
    <span
      style={{
        display: 'inline-flex',
        alignItems: 'center',
        gap: 5,
        padding: '2.5px 8px',
        borderRadius: 6,
        fontSize: 11,
        fontWeight: 700,
        color: cfg.color,
        backgroundColor: cfg.bg,
        border: `1px solid ${cfg.border}`,
        whiteSpace: 'nowrap'
      }}
      title={sourceDetails ? `${cfg.label} (${sourceDetails})` : cfg.label}
    >
      <Icon size={11} strokeWidth={2.4} />
      <span>{cfg.label}</span>
    </span>
  );
};

// Custom Priority Filter Dropdown
const PriorityDropdown = ({ value, onChange }) => {
  const [isOpen, setIsOpen] = useState(false);
  const dropdownRef = useRef(null);

  useEffect(() => {
    const handleOutside = (e) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target)) {
        setIsOpen(false);
      }
    };
    const handleKey = (e) => {
      if (e.key === 'Escape') setIsOpen(false);
    };
    document.addEventListener('mousedown', handleOutside);
    window.addEventListener('keydown', handleKey);
    return () => {
      document.removeEventListener('mousedown', handleOutside);
      window.removeEventListener('keydown', handleKey);
    };
  }, []);

  const options = [
    { value: 'all', label: 'All Priorities', color: '#64748b', dot: '#94a3b8', bg: '#f8fafc', border: '#e2e8f0' },
    { value: 'Low', label: 'Low', color: '#16a34a', dot: '#22c55e', bg: '#f0fdf4', border: '#bbf7d0' },
    { value: 'Medium', label: 'Medium', color: '#d97706', dot: '#f59e0b', bg: '#fffbeb', border: '#fde68a' },
    { value: 'High', label: 'High', color: '#dc2626', dot: '#ef4444', bg: '#fef2f2', border: '#fecaca' }
  ];

  const current = options.find(o => o.value === value) || options[0];
  const isFiltered = value !== 'all';

  return (
    <div style={{ position: 'relative', display: 'inline-block' }} ref={dropdownRef}>
      <button
        type="button"
        onClick={() => setIsOpen(p => !p)}
        style={{
          display: 'inline-flex',
          alignItems: 'center',
          gap: 5,
          padding: '5px 9px',
          borderRadius: 6,
          border: isOpen ? '1.5px solid #2E6FA0' : isFiltered ? `1.5px solid ${current.border}` : '1px solid #cbd5e1',
          backgroundColor: isOpen ? '#f0f7ff' : isFiltered ? current.bg : '#ffffff',
          color: isFiltered ? current.color : '#334155',
          fontSize: 11.5,
          fontWeight: isFiltered ? 700 : 550,
          cursor: 'pointer',
          transition: 'all 0.15s ease',
          boxShadow: isOpen ? '0 0 0 3px rgba(46,111,160,0.12)' : 'none',
          whiteSpace: 'nowrap'
        }}
        onMouseEnter={e => {
          if (!isOpen && !isFiltered) {
            e.currentTarget.style.borderColor = '#94a3b8';
            e.currentTarget.style.backgroundColor = '#f8fafc';
          }
        }}
        onMouseLeave={e => {
          if (!isOpen && !isFiltered) {
            e.currentTarget.style.borderColor = '#cbd5e1';
            e.currentTarget.style.backgroundColor = '#ffffff';
          }
        }}
      >
        {isFiltered ? (
          <span style={{
            width: 7.5,
            height: 7.5,
            borderRadius: '50%',
            backgroundColor: current.dot,
            display: 'inline-block',
            boxShadow: `0 0 0 2px ${current.color}25`
          }} />
        ) : (
          <Filter size={12} color="#64748b" />
        )}
        <span>{current.label}</span>
        <ChevronDown
          size={13}
          color={isFiltered ? current.color : '#64748b'}
          style={{
            transform: isOpen ? 'rotate(180deg)' : 'none',
            transition: 'transform 0.18s ease',
            marginLeft: 2
          }}
        />
      </button>

      {isOpen && (
        <div
          style={{
            position: 'absolute',
            top: 'calc(100% + 5px)',
            left: 0,
            minWidth: 165,
            backgroundColor: '#ffffff',
            borderRadius: 10,
            border: '1px solid #e2e8f0',
            boxShadow: '0 10px 25px -4px rgba(15,23,42,0.18), 0 4px 10px -2px rgba(0,0,0,0.06)',
            padding: 4,
            zIndex: 9999
          }}
        >
          <div style={{
            padding: '5px 8px 4px',
            fontSize: 10,
            fontWeight: 750,
            color: '#94a3b8',
            textTransform: 'uppercase',
            letterSpacing: '0.04em'
          }}>
            Lead Priority
          </div>

          {options.map(opt => {
            const isSelected = value === opt.value;
            return (
              <button
                key={opt.value}
                type="button"
                onClick={() => {
                  onChange(opt.value);
                  setIsOpen(false);
                }}
                style={{
                  width: '100%',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  padding: '7px 9px',
                  borderRadius: 6,
                  border: 'none',
                  backgroundColor: isSelected ? (opt.value === 'all' ? '#f1f5f9' : opt.bg) : 'transparent',
                  color: isSelected ? opt.color : '#1e293b',
                  fontSize: 12,
                  fontWeight: isSelected ? 700 : 500,
                  cursor: 'pointer',
                  transition: 'background 0.12s ease',
                  textAlign: 'left'
                }}
                onMouseEnter={e => {
                  if (!isSelected) e.currentTarget.style.backgroundColor = '#f8fafc';
                }}
                onMouseLeave={e => {
                  if (!isSelected) e.currentTarget.style.backgroundColor = 'transparent';
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  {opt.value === 'all' ? (
                    <Layers size={13} color={isSelected ? '#2563eb' : '#94a3b8'} />
                  ) : (
                    <span style={{
                      width: 8,
                      height: 8,
                      borderRadius: '50%',
                      backgroundColor: opt.dot,
                      display: 'inline-block',
                      boxShadow: `0 0 0 2px ${opt.color}25`
                    }} />
                  )}
                  <span>{opt.label}</span>
                </div>
                {isSelected && (
                  <Check size={13} color={opt.color} strokeWidth={2.5} />
                )}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
};

// Custom Stage Filter Dropdown
const StageDropdown = ({ value, onChange, stageCounts }) => {
  const [isOpen, setIsOpen] = useState(false);
  const dropdownRef = useRef(null);

  useEffect(() => {
    const handleOutside = (e) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target)) {
        setIsOpen(false);
      }
    };
    const handleKey = (e) => {
      if (e.key === 'Escape') setIsOpen(false);
    };
    document.addEventListener('mousedown', handleOutside);
    window.addEventListener('keydown', handleKey);
    return () => {
      document.removeEventListener('mousedown', handleOutside);
      window.removeEventListener('keydown', handleKey);
    };
  }, []);

  const currentPill = STAGE_PILLS.find(st => st.key === value) || STAGE_PILLS[0];
  const isFiltered = value !== 'All';

  return (
    <div style={{ position: 'relative', display: 'inline-block' }} ref={dropdownRef}>
      <button
        type="button"
        onClick={() => setIsOpen(p => !p)}
        style={{
          display: 'inline-flex',
          alignItems: 'center',
          gap: 5,
          padding: '5px 9px',
          borderRadius: 6,
          border: isOpen ? '1.5px solid #2E6FA0' : isFiltered ? `1.5px solid ${currentPill.activeBorder}` : '1px solid #cbd5e1',
          backgroundColor: isOpen ? '#f0f7ff' : isFiltered ? currentPill.activeBg : '#ffffff',
          color: isFiltered ? currentPill.activeColor : '#334155',
          fontSize: 11.5,
          fontWeight: isFiltered ? 700 : 550,
          cursor: 'pointer',
          transition: 'all 0.15s ease',
          boxShadow: isOpen ? '0 0 0 3px rgba(46,111,160,0.12)' : 'none',
          whiteSpace: 'nowrap'
        }}
        onMouseEnter={e => {
          if (!isOpen && !isFiltered) {
            e.currentTarget.style.borderColor = '#94a3b8';
            e.currentTarget.style.backgroundColor = '#f8fafc';
          }
        }}
        onMouseLeave={e => {
          if (!isOpen && !isFiltered) {
            e.currentTarget.style.borderColor = '#cbd5e1';
            e.currentTarget.style.backgroundColor = '#ffffff';
          }
        }}
      >
        <span style={{
          width: 7.5,
          height: 7.5,
          borderRadius: '50%',
          backgroundColor: isFiltered ? currentPill.dot : '#64748b',
          display: 'inline-block'
        }} />
        <span>{isFiltered ? currentPill.label : `All Stages (${stageCounts['All'] || 0})`}</span>
        {isFiltered && (
          <span style={{
            fontSize: 10,
            fontWeight: 800,
            padding: '1px 5px',
            borderRadius: 99,
            backgroundColor: currentPill.countBg,
            color: '#ffffff',
            lineHeight: 1.5,
            minWidth: 16,
            textAlign: 'center'
          }}>
            {stageCounts[value] || 0}
          </span>
        )}
        <ChevronDown
          size={13}
          color={isFiltered ? currentPill.activeColor : '#64748b'}
          style={{
            transform: isOpen ? 'rotate(180deg)' : 'none',
            transition: 'transform 0.18s ease',
            marginLeft: 2
          }}
        />
      </button>

      {isOpen && (
        <div
          style={{
            position: 'absolute',
            top: 'calc(100% + 5px)',
            left: 0,
            minWidth: 210,
            maxHeight: 480,
            overflowY: 'auto',
            backgroundColor: '#ffffff',
            borderRadius: 10,
            border: '1px solid #e2e8f0',
            boxShadow: '0 10px 25px -4px rgba(15,23,42,0.18), 0 4px 10px -2px rgba(0,0,0,0.06)',
            padding: 4,
            zIndex: 9999
          }}
        >
          <div style={{
            padding: '5px 8px 4px',
            fontSize: 10,
            fontWeight: 750,
            color: '#94a3b8',
            textTransform: 'uppercase',
            letterSpacing: '0.04em'
          }}>
            Filter by Pipeline Stage
          </div>

          {STAGE_PILLS.map(st => {
            const isSelected = value === st.key;
            const count = stageCounts[st.key] || 0;
            return (
              <button
                key={st.key}
                type="button"
                onClick={() => {
                  onChange(st.key);
                  setIsOpen(false);
                }}
                style={{
                  width: '100%',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  padding: '7px 9px',
                  borderRadius: 6,
                  border: 'none',
                  backgroundColor: isSelected ? (st.key === 'All' ? '#f1f5f9' : st.activeBg) : 'transparent',
                  color: isSelected ? st.activeColor : '#1e293b',
                  fontSize: 12,
                  fontWeight: isSelected ? 700 : 500,
                  cursor: 'pointer',
                  transition: 'background 0.12s ease',
                  textAlign: 'left'
                }}
                onMouseEnter={e => {
                  if (!isSelected) e.currentTarget.style.backgroundColor = '#f8fafc';
                }}
                onMouseLeave={e => {
                  if (!isSelected) e.currentTarget.style.backgroundColor = 'transparent';
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  <span style={{
                    width: 8,
                    height: 8,
                    borderRadius: '50%',
                    backgroundColor: st.dot,
                    display: 'inline-block'
                  }} />
                  <span>{st.label}</span>
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                  <span style={{
                    fontSize: 10.5,
                    fontWeight: 700,
                    padding: '1px 6px',
                    borderRadius: 99,
                    backgroundColor: isSelected ? st.countBg : '#f1f5f9',
                    color: isSelected ? '#ffffff' : '#64748b'
                  }}>
                    {count}
                  </span>
                  {isSelected && <Check size={13} color={st.activeColor} strokeWidth={2.5} />}
                </div>
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
};

// Generic Custom Select Dropdown for Area and Owner
const FilterSelectDropdown = ({ value, onChange, options, label, icon: Icon, allLabel, alignRight = false }) => {
  const [isOpen, setIsOpen] = useState(false);
  const dropdownRef = useRef(null);

  useEffect(() => {
    const handleOutside = (e) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target)) {
        setIsOpen(false);
      }
    };
    const handleKey = (e) => {
      if (e.key === 'Escape') setIsOpen(false);
    };
    document.addEventListener('mousedown', handleOutside);
    window.addEventListener('keydown', handleKey);
    return () => {
      document.removeEventListener('mousedown', handleOutside);
      window.removeEventListener('keydown', handleKey);
    };
  }, []);

  const selectedOption = options.find(o => o.value === value);
  const displayLabel = value === 'all' ? allLabel : (selectedOption?.label || value);
  const isFiltered = value !== 'all';

  return (
    <div style={{ position: 'relative', display: 'inline-block' }} ref={dropdownRef}>
      <button
        type="button"
        onClick={() => setIsOpen(p => !p)}
        style={{
          display: 'inline-flex',
          alignItems: 'center',
          gap: 5,
          padding: '5px 9px',
          borderRadius: 6,
          border: isOpen ? '1.5px solid #2E6FA0' : isFiltered ? '1.5px solid #93c5fd' : '1px solid #cbd5e1',
          backgroundColor: isOpen ? '#f0f7ff' : isFiltered ? '#eff6ff' : '#ffffff',
          color: isFiltered ? '#1d4ed8' : '#334155',
          fontSize: 11.5,
          fontWeight: isFiltered ? 700 : 550,
          cursor: 'pointer',
          transition: 'all 0.15s ease',
          boxShadow: isOpen ? '0 0 0 3px rgba(46,111,160,0.12)' : 'none',
          whiteSpace: 'nowrap'
        }}
        onMouseEnter={e => {
          if (!isOpen && !isFiltered) {
            e.currentTarget.style.borderColor = '#94a3b8';
            e.currentTarget.style.backgroundColor = '#f8fafc';
          }
        }}
        onMouseLeave={e => {
          if (!isOpen && !isFiltered) {
            e.currentTarget.style.borderColor = '#cbd5e1';
            e.currentTarget.style.backgroundColor = '#ffffff';
          }
        }}
      >
        {Icon && <Icon size={12} color={isFiltered ? '#1d4ed8' : '#64748b'} />}
        <span>{displayLabel}</span>
        <ChevronDown
          size={13}
          color={isFiltered ? '#1d4ed8' : '#64748b'}
          style={{
            transform: isOpen ? 'rotate(180deg)' : 'none',
            transition: 'transform 0.18s ease',
            marginLeft: 2
          }}
        />
      </button>

      {isOpen && (
        <div
          style={{
            position: 'absolute',
            top: 'calc(100% + 5px)',
            ...(alignRight ? { right: 0 } : { left: 0 }),
            minWidth: 180,
            maxHeight: 250,
            overflowY: 'auto',
            backgroundColor: '#ffffff',
            borderRadius: 10,
            border: '1px solid #e2e8f0',
            boxShadow: '0 10px 25px -4px rgba(15,23,42,0.18), 0 4px 10px -2px rgba(0,0,0,0.06)',
            padding: 4,
            zIndex: 9999
          }}
        >
          <div style={{
            padding: '5px 8px 4px',
            fontSize: 10,
            fontWeight: 750,
            color: '#94a3b8',
            textTransform: 'uppercase',
            letterSpacing: '0.04em'
          }}>
            {label}
          </div>

          <button
            type="button"
            onClick={() => {
              onChange('all');
              setIsOpen(false);
            }}
            style={{
              width: '100%',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              padding: '7px 9px',
              borderRadius: 6,
              border: 'none',
              backgroundColor: value === 'all' ? '#eff6ff' : 'transparent',
              color: value === 'all' ? '#2563eb' : '#1e293b',
              fontSize: 12,
              fontWeight: value === 'all' ? 700 : 500,
              cursor: 'pointer',
              transition: 'background 0.12s ease',
              textAlign: 'left'
            }}
            onMouseEnter={e => {
              if (value !== 'all') e.currentTarget.style.backgroundColor = '#f8fafc';
            }}
            onMouseLeave={e => {
              if (value !== 'all') e.currentTarget.style.backgroundColor = 'transparent';
            }}
          >
            <span>{allLabel}</span>
            {value === 'all' && <Check size={13} color="#2563eb" strokeWidth={2.5} />}
          </button>

          {options.map(opt => {
            const isSelected = value === opt.value;
            return (
              <button
                key={opt.value}
                type="button"
                onClick={() => {
                  onChange(opt.value);
                  setIsOpen(false);
                }}
                style={{
                  width: '100%',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  padding: '7px 9px',
                  borderRadius: 6,
                  border: 'none',
                  backgroundColor: isSelected ? '#eff6ff' : 'transparent',
                  color: isSelected ? '#2563eb' : '#1e293b',
                  fontSize: 12,
                  fontWeight: isSelected ? 700 : 500,
                  cursor: 'pointer',
                  transition: 'background 0.12s ease',
                  textAlign: 'left'
                }}
                onMouseEnter={e => {
                  if (!isSelected) e.currentTarget.style.backgroundColor = '#f8fafc';
                }}
                onMouseLeave={e => {
                  if (!isSelected) e.currentTarget.style.backgroundColor = 'transparent';
                }}
              >
                <span>{opt.label}</span>
                {isSelected && <Check size={13} color="#2563eb" strokeWidth={2.5} />}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
};

const STAGE_PILLS = [
  { key: 'All', label: 'All', dot: '#64748b', activeBg: '#f1f5f9', activeBorder: '#94a3b8', activeColor: '#0f172a', countBg: '#0f172a' },
  { key: 'New Lead', label: 'New Lead', dot: '#2E6FA0', activeBg: '#edf5fb', activeBorder: '#2E6FA0', activeColor: '#165384', countBg: '#2E6FA0' },
  { key: 'Qualified', label: 'Qualified', dot: '#059669', activeBg: '#ecfdf5', activeBorder: '#059669', activeColor: '#065f46', countBg: '#059669' },
  { key: 'Quotation', label: 'Quotation', dot: '#7c3aed', activeBg: '#f5f3ff', activeBorder: '#7c3aed', activeColor: '#4c1d95', countBg: '#7c3aed' },
  { key: 'Sample', label: 'Sample', dot: '#0891b2', activeBg: '#ecfeff', activeBorder: '#0891b2', activeColor: '#164e63', countBg: '#0891b2' },
  { key: 'Order', label: 'Order', dot: '#16a34a', activeBg: '#f0fdf4', activeBorder: '#16a34a', activeColor: '#14532d', countBg: '#16a34a' },
  { key: 'Converted', label: 'Converted', dot: '#0d9488', activeBg: '#f0fdfa', activeBorder: '#0d9488', activeColor: '#134e4a', countBg: '#0d9488' },
  { key: 'Not Qualified', label: 'Not Qualified', dot: '#94a3b8', activeBg: '#f8fafc', activeBorder: '#94a3b8', activeColor: '#475569', countBg: '#475569' },
  { key: 'Not Interested', label: 'Not Interested', dot: '#ea580c', activeBg: '#fff7ed', activeBorder: '#ea580c', activeColor: '#9a3412', countBg: '#ea580c' },
  { key: 'Lost', label: 'Lost', dot: '#dc2626', activeBg: '#fef2f2', activeBorder: '#dc2626', activeColor: '#7f1d1d', countBg: '#dc2626' },
];

export const CrmLeads = () => {
  const navigate = useNavigate();
  const { visibleLeads, areas, users, fetchAreas, resolveAreaAssignment, hasPermission, deleteLead, refreshCrmData, isLoadingBackend } = useCrm();

  const [selectedLeadForOverview, setSelectedLeadForOverview] = useState(null);
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [selectedLeadForStage, setSelectedLeadForStage] = useState(null);
  const [selectedLeadForFollowup, setSelectedLeadForFollowup] = useState(null);
  const [selectedLeadForQuote, setSelectedLeadForQuote] = useState(null);
  const [selectedLeadForSample, setSelectedLeadForSample] = useState(null);
  const [selectedLeadForConvert, setSelectedLeadForConvert] = useState(null);
  const [selectedLeadForEdit, setSelectedLeadForEdit] = useState(null);
  const [menuPos, setMenuPos] = useState({ top: 0, right: 0, openUp: false });
  const [leadToDelete, setLeadToDelete] = useState(null);
  const [isDeleting, setIsDeleting] = useState(false);

  // Auto sync live data from backend when entering Leads page
  useEffect(() => {
    refreshCrmData();
    fetchAreas?.();
  }, [refreshCrmData, fetchAreas]);

  // Keep modal lead models in sync with live visibleLeads state
  const activeLeadForOverview = useMemo(() => {
    if (!selectedLeadForOverview) return null;
    return visibleLeads.find(l => l.id === selectedLeadForOverview.id || l._id === selectedLeadForOverview._id) || selectedLeadForOverview;
  }, [selectedLeadForOverview, visibleLeads]);

  const activeLeadForStage = useMemo(() => {
    if (!selectedLeadForStage) return null;
    return visibleLeads.find(l => l.id === selectedLeadForStage.id || l._id === selectedLeadForStage._id) || selectedLeadForStage;
  }, [selectedLeadForStage, visibleLeads]);

  // Filter States
  const [viewMode, setViewMode] = useState('table'); // 'table' | 'kanban'
  const [stageFilter, setStageFilter] = useState('All');
  const [areaFilter, setAreaFilter] = useState('all');
  const [ownerFilter, setOwnerFilter] = useState('all');
  const [priorityFilter, setPriorityFilter] = useState('all');
  const [sourceFilter, setSourceFilter] = useState('all');

  // 3-dot action menu
  const [openMenuId, setOpenMenuId] = useState(null);

  // Close menu when clicking outside
  useEffect(() => {
    if (!openMenuId) return;
    const close = () => setOpenMenuId(null);
    document.addEventListener('click', close);
    return () => document.removeEventListener('click', close);
  }, [openMenuId]);

  // Counts by stage for pills
  const stageCounts = useMemo(() => {
    const counts = { All: visibleLeads.length };
    STAGE_PILLS.forEach(stObj => {
      const st = stObj.key;
      if (st !== 'All') {
        if (st === 'Converted') {
          counts[st] = visibleLeads.filter(l => Boolean(l.convertedCustomerId || l.convertedCustomer || l.isConverted)).length;
        } else {
          counts[st] = visibleLeads.filter(l => {
            const raw = (l.stage || '').toLowerCase().trim();
            const real = (raw && raw !== 'converted') ? raw : 'qualified';
            return real === st.toLowerCase().trim();
          }).length;
        }
      }
    });
    return counts;
  }, [visibleLeads]);

  // Dynamic territory area options from live area master + leads data
  const areaOptions = useMemo(() => {
    const map = new Map();
    // 1. From live areas master
    (areas || []).forEach(a => {
      const name = a.area_name || a.areaName || a.name || a.area;
      if (name && String(name).trim()) {
        const val = String(name).trim();
        map.set(val.toLowerCase(), {
          value: val,
          label: `${val}${a.city ? ` (${a.city})` : ''}`
        });
      }
    });
    // 2. Also from visible leads
    (visibleLeads || []).forEach(l => {
      const areaStr = typeof l.area === 'object'
        ? (l.area?.area_name || l.area?.areaName || l.area?.name || l.city)
        : (l.area || l.city);
      if (areaStr && String(areaStr).trim() && areaStr !== 'All Areas' && !map.has(String(areaStr).trim().toLowerCase())) {
        const val = String(areaStr).trim();
        map.set(val.toLowerCase(), {
          value: val,
          label: val
        });
      }
    });
    return Array.from(map.values()).sort((a, b) => a.label.localeCompare(b.label));
  }, [areas, visibleLeads]);

  const filteredLeads = useMemo(() => {
    return visibleLeads.filter(lead => {
      if (stageFilter !== 'All') {
        if (stageFilter === 'Converted') {
          const isConv = Boolean(lead.convertedCustomerId || lead.convertedCustomer || lead.isConverted);
          if (!isConv) return false;
        } else {
          const raw = (lead.stage || '').toLowerCase().trim();
          const real = (raw && raw !== 'converted') ? raw : 'qualified';
          if (real !== stageFilter.toLowerCase().trim()) return false;
        }
      }
      if (areaFilter !== 'all') {
        const leadArea = typeof lead.area === 'object'
          ? (lead.area?.area_name || lead.area?.areaName || lead.area?.name || lead.city || '')
          : (lead.area || lead.city || '');
        if (leadArea.trim().toLowerCase() !== areaFilter.trim().toLowerCase()) return false;
      }
      if (ownerFilter !== 'all' && lead.ownerName !== ownerFilter) return false;
      if (priorityFilter !== 'all' && (lead.priority || 'Medium') !== priorityFilter) return false;
      if (sourceFilter !== 'all') {
        const leadSrc = (lead.source || '').toLowerCase().trim();
        const fSrc = sourceFilter.toLowerCase().trim();
        if (fSrc === 'manual entry' || fSrc === 'manual' || fSrc === 'manually') {
          if (!leadSrc.includes('manual')) return false;
        } else if (fSrc === 'website') {
          if (!leadSrc.includes('web') && !leadSrc.includes('site') && !leadSrc.includes('online')) return false;
        } else if (fSrc === 'indiamart') {
          if (!leadSrc.includes('indiamart')) return false;
        } else if (fSrc === 'referral') {
          if (!leadSrc.includes('refer')) return false;
        } else if (fSrc === 'cold call') {
          if (!leadSrc.includes('cold') && !leadSrc.includes('call') && !leadSrc.includes('outreach')) return false;
        } else if (fSrc === 'exhibition' || fSrc === 'trade expo' || fSrc.includes('expo') || fSrc.includes('exhibit')) {
          if (!leadSrc.includes('exhibit') && !leadSrc.includes('expo') && !leadSrc.includes('fair')) return false;
        } else if (fSrc === 'whatsapp') {
          if (!leadSrc.includes('whats') && !leadSrc.includes('wa')) return false;
        } else if (fSrc === 'direct visit') {
          if (!leadSrc.includes('direct') && !leadSrc.includes('visit') && !leadSrc.includes('inbound') && !leadSrc.includes('walk')) return false;
        } else if (fSrc === 'linkedin') {
          if (!leadSrc.includes('link')) return false;
        } else {
          if (!leadSrc.includes(fSrc)) return false;
        }
      }
      return true;
    });
  }, [visibleLeads, stageFilter, areaFilter, ownerFilter, priorityFilter, sourceFilter]);

  const columns = [
    {
      key: 'company',
      label: 'Company & Requirement',
      sortable: true,
      width: '22%',
      render: (row) => (
        <div>
          <div
            onClick={() => navigate(`/crm/leads/${row.id || row._id}`)}
            style={{ fontWeight: 700, color: '#0f172a', cursor: 'pointer', display: 'inline-flex', alignItems: 'center', gap: 4 }}
            onMouseEnter={e => { e.currentTarget.style.color = '#2E6FA0'; }}
            onMouseLeave={e => { e.currentTarget.style.color = '#0f172a'; }}
            title="Click to open Full Screen Lead Overview"
          >
            <span>{row.company}</span>
          </div>
          <div style={{ fontSize: 11.5, color: '#64748b', marginTop: 2, lineHeight: 1.3 }}>
            {row.productRequirement || 'General Precision Requirement'}
          </div>
        </div>
      )
    },
    {
      key: 'contactPerson1',
      label: 'Primary Contact',
      sortable: true,
      width: '15%',
      render: (row) => {
        const totalContacts = Array.isArray(row.contactPersons) ? row.contactPersons.length : (row.contactPerson2 ? 2 : 1);
        return (
          <div>
            <div style={{ fontWeight: 600, color: '#0f172a', fontSize: 12.5, display: 'flex', alignItems: 'center', gap: 6 }}>
              <span>{row.contactPerson1 || row.contactPerson || 'Key Contact'}</span>
              {totalContacts > 1 && (
                <span
                  style={{
                    fontSize: 10,
                    fontWeight: 700,
                    padding: '1px 5px',
                    borderRadius: 4,
                    backgroundColor: '#eff6ff',
                    color: '#1d4ed8',
                    border: '1px solid #bfdbfe'
                  }}
                  title={`${totalContacts} contact persons on record`}
                >
                  +{totalContacts - 1} more
                </span>
              )}
            </div>
            <a
              href={`tel:${row.mobile || row.phone}`}
              onClick={e => e.stopPropagation()}
              style={{ fontSize: 11.5, color: '#2E6FA0', display: 'inline-flex', alignItems: 'center', gap: 4, marginTop: 2, textDecoration: 'none', fontWeight: 600 }}
            >
              <Phone size={11} />
              <span>{row.mobile || row.phone || 'No phone'}</span>
            </a>
          </div>
        );
      }
    },
    {
      key: 'area',
      label: 'Area & Owner',
      sortable: true,
      width: '15%',
      render: (row) => {
        const areaStr = typeof row.area === 'object'
          ? (row.area?.area_name || row.area?.areaName || row.area?.name || row.city || 'General')
          : (row.area && row.area !== 'All Areas' ? row.area : (row.city || 'General Territory'));

        const autoAssign = resolveAreaAssignment ? resolveAreaAssignment(areaStr) : null;
        const areaExec = autoAssign?.assignedExecutive || autoAssign?.assignedTo;

        const getValidSalesPerson = (val) => {
          if (!val) return null;
          const s = typeof val === 'object' ? (val.name || val.userName || val.label) : (typeof val === 'string' ? val : null);
          if (!s) return null;
          const lower = s.toLowerCase().trim();
          if (lower.includes('krisha') || lower === 'admin' || lower === 'sales representative') return null;
          return s;
        };

        const assignedSalesPerson = getValidSalesPerson(row.assignedSalesPerson)
          || getValidSalesPerson(row.assignedExecutive)
          || getValidSalesPerson(row.salesExecutive)
          || getValidSalesPerson(row.salesPerson)
          || getValidSalesPerson(row.assignedTo)
          || getValidSalesPerson(areaExec)
          || getValidSalesPerson(row.ownerName)
          || getValidSalesPerson(autoAssign?.assignedManager)
          || (areaStr.toLowerCase().includes('varachha') || (row.city && row.city.toLowerCase().includes('surat')) ? 'Suhag Mistry' : 'Jatin Ranpariya');

        return (
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 5, fontSize: 12, fontWeight: 600, color: '#0f172a' }}>
              <UserCheck size={12} color="#059669" />
              <span>{assignedSalesPerson}</span>
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 4, fontSize: 11, color: '#64748b', marginTop: 2 }}>
              <MapPin size={11} color="#2E6FA0" />
              <span>{areaStr}</span>
            </div>
          </div>
        );
      }
    },
    {
      key: 'source',
      label: 'Source',
      sortable: true,
      width: '13%',
      render: (row) => <SourceBadge source={row.source} sourceDetails={row.sourceDetails} />
    },
    {
      key: 'priority',
      label: 'Priority',
      sortable: true,
      width: '9%',
      render: (row) => <PriorityBadge priority={row.priority} />
    },
    {
      key: 'stage',
      label: 'Stage',
      sortable: true,
      width: '12%',
      render: (row) => {
        const rawStage = (row.stage || '').trim();
        const displayStage = (rawStage && rawStage.toLowerCase() !== 'converted')
          ? rawStage
          : 'Qualified';

        return (
          <div
            onClick={(e) => {
              e.stopPropagation();
              setSelectedLeadForStage(row);
            }}
            style={{ cursor: 'pointer', display: 'inline-flex', flexDirection: 'column', gap: 3 }}
            title="Click to view & change stage"
          >
            <CrmStatusBadge status={displayStage} />
            {row.nextFollowupDate && row.nextFollowupDate !== 'None Scheduled' && (
              <span style={{ fontSize: 10.5, color: '#2E6FA0', fontWeight: 600, display: 'flex', alignItems: 'center', gap: 3 }}>
                <Clock size={10} /> Next: {row.nextFollowupDate}
              </span>
            )}
          </div>
        );
      }
    },
    {
      key: 'actions',
      label: 'Actions',
      sortable: false,
      align: 'right',
      width: '5%',
      render: (row) => {
        const isConverted = Boolean(row.convertedCustomerId || row.convertedCustomer || row.isConverted || row.isLeadConverted || (row.stage || '').toLowerCase().trim() === 'converted');
        const rowId = row.id || row._id;
        const isOpen = openMenuId === rowId;

        return (
          <div
            style={{ position: 'relative', display: 'inline-flex', justifyContent: 'flex-end' }}
            onClick={e => e.stopPropagation()}
          >
            {/* 3-dot trigger */}
            <button
              type="button"
              onClick={e => {
                e.stopPropagation();
                if (isOpen) {
                  setOpenMenuId(null);
                } else {
                  const rect = e.currentTarget.getBoundingClientRect();
                  const openUp = window.innerHeight - rect.bottom < 220;
                  setMenuPos({
                    top: openUp ? rect.top - 6 : rect.bottom + 6,
                    right: Math.max(8, window.innerWidth - rect.right),
                    openUp
                  });
                  setOpenMenuId(rowId);
                }
              }}
              title="Actions"
              style={{
                padding: '5px 7px',
                borderRadius: 7,
                border: '1px solid #e2e8f0',
                backgroundColor: isOpen ? '#f1f5f9' : '#ffffff',
                color: '#475569',
                cursor: 'pointer',
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center',
                transition: 'all 0.12s ease'
              }}
              onMouseEnter={e => { e.currentTarget.style.backgroundColor = '#f1f5f9'; e.currentTarget.style.borderColor = '#cbd5e1'; }}
              onMouseLeave={e => { if (!isOpen) { e.currentTarget.style.backgroundColor = '#ffffff'; e.currentTarget.style.borderColor = '#e2e8f0'; } }}
            >
              <MoreVertical size={15} />
            </button>

            {/* Dropdown Menu */}
            {isOpen && (
              <div
                style={{
                  position: 'fixed',
                  top: menuPos.openUp ? 'auto' : menuPos.top,
                  bottom: menuPos.openUp ? (window.innerHeight - menuPos.top) : 'auto',
                  right: menuPos.right,
                  zIndex: 9999,
                  backgroundColor: '#ffffff',
                  border: '1px solid #e2e8f0',
                  borderRadius: 10,
                  boxShadow: '0 8px 24px rgba(15,23,42,0.16)',
                  minWidth: 172,
                  overflow: 'hidden',
                  animation: 'fadeInDown 0.12s ease'
                }}
              >
                {/* Edit */}
                {hasPermission('leads', 'edit') && (
                  <button
                    type="button"
                    onClick={() => { setSelectedLeadForEdit(row); setOpenMenuId(null); }}
                    style={{
                      width: '100%', display: 'flex', alignItems: 'center', gap: 9,
                      padding: '9px 14px', background: 'none', border: 'none',
                      cursor: 'pointer', fontSize: 12.5, fontWeight: 600, color: '#334155',
                      textAlign: 'left', transition: 'background 0.1s ease'
                    }}
                    onMouseEnter={e => { e.currentTarget.style.backgroundColor = '#fff7ed'; e.currentTarget.style.color = '#ea580c'; }}
                    onMouseLeave={e => { e.currentTarget.style.backgroundColor = 'transparent'; e.currentTarget.style.color = '#334155'; }}
                  >
                    <Edit3 size={13} color="#ea580c" />
                    Edit Lead
                  </button>
                )}

                {/* Divider */}
                <div style={{ height: 1, backgroundColor: '#f1f5f9', margin: '2px 0' }} />

                {/* Convert / Converted */}
                {isConverted ? (
                  <div
                    style={{
                      width: '100%', display: 'flex', alignItems: 'center', gap: 9,
                      padding: '9px 14px', fontSize: 12.5, fontWeight: 600, color: '#059669',
                      backgroundColor: '#ecfdf5'
                    }}
                  >
                    <UserCheck size={13} color="#059669" />
                    Lead Converted
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => { setSelectedLeadForConvert(row); setOpenMenuId(null); }}
                    style={{
                      width: '100%', display: 'flex', alignItems: 'center', gap: 9,
                      padding: '9px 14px', background: 'none', border: 'none',
                      cursor: 'pointer', fontSize: 12.5, fontWeight: 600, color: '#334155',
                      textAlign: 'left', transition: 'background 0.1s ease'
                    }}
                    onMouseEnter={e => { e.currentTarget.style.backgroundColor = '#ecfdf5'; e.currentTarget.style.color = '#059669'; }}
                    onMouseLeave={e => { e.currentTarget.style.backgroundColor = 'transparent'; e.currentTarget.style.color = '#334155'; }}
                  >
                    <UserCheck size={13} color="#059669" />
                    Convert to Customer
                  </button>
                )}

                {/* Overview */}
                <button
                  type="button"
                  onClick={() => { navigate(`/crm/leads/${row.id || row._id}`); setOpenMenuId(null); }}
                  style={{
                    width: '100%', display: 'flex', alignItems: 'center', gap: 9,
                    padding: '9px 14px', background: 'none', border: 'none',
                    cursor: 'pointer', fontSize: 12.5, fontWeight: 600, color: '#334155',
                    textAlign: 'left', transition: 'background 0.1s ease'
                  }}
                  onMouseEnter={e => { e.currentTarget.style.backgroundColor = '#edf5fb'; e.currentTarget.style.color = '#2E6FA0'; }}
                  onMouseLeave={e => { e.currentTarget.style.backgroundColor = 'transparent'; e.currentTarget.style.color = '#334155'; }}
                >
                  <Eye size={13} color="#2E6FA0" />
                  Full Overview
                </button>

                {/* Delete */}
                {hasPermission('leads', 'delete') && (
                  <>
                    <div style={{ height: 1, backgroundColor: '#f1f5f9', margin: '2px 0' }} />
                    <button
                      type="button"
                      onClick={() => { setLeadToDelete(row); setOpenMenuId(null); }}
                      style={{
                        width: '100%', display: 'flex', alignItems: 'center', gap: 9,
                        padding: '9px 14px', background: 'none', border: 'none',
                        cursor: 'pointer', fontSize: 12.5, fontWeight: 600, color: '#dc2626',
                        textAlign: 'left', transition: 'background 0.1s ease'
                      }}
                      onMouseEnter={e => { e.currentTarget.style.backgroundColor = '#fef2f2'; }}
                      onMouseLeave={e => { e.currentTarget.style.backgroundColor = 'transparent'; }}
                    >
                      <Trash2 size={13} color="#dc2626" />
                      Delete Lead
                    </button>
                  </>
                )}
              </div>
            )}
          </div>
        );
      }
    }
  ];

  // Export Leads to CSV
  const handleExportCSV = () => {
    const leadsToExport = filteredLeads.length > 0 ? filteredLeads : visibleLeads;
    if (!leadsToExport || leadsToExport.length === 0) {
      alert('No leads to export');
      return;
    }

    const headers = [
      'Lead ID',
      'Company Name',
      'Requirement / Product',
      'Primary Contact',
      'Phone / Mobile',
      'Email',
      'Area',
      'Assigned Executive',
      'Source',
      'Source Details',
      'Priority',
      'Stage',
      'Next Follow-up',
      'Deal Value',
      'Created Date'
    ];

    const rows = leadsToExport.map(l => {
      const primaryContact = l.contactPerson1 || l.contactPerson || (Array.isArray(l.contactPersons) && l.contactPersons[0]?.name) || '';
      const phone = l.mobile || l.phone || (Array.isArray(l.contactPersons) && l.contactPersons[0]?.mobile) || '';
      const email = l.email || (Array.isArray(l.contactPersons) && l.contactPersons[0]?.email) || '';
      const rawStage = (l.stage || '').trim();
      const stage = (rawStage && rawStage.toLowerCase() !== 'converted') ? rawStage : (l.isConverted ? 'Converted' : 'Qualified');
      const val = l.dealValue || l.estimatedValue || l.leadValue || l.amount || '';
      const created = l.createdAt ? new Date(l.createdAt).toLocaleDateString('en-IN') : (l.createdDate || '');

      return [
        `"${(l.id || l._id || l.leadId || '').toString().replace(/"/g, '""')}"`,
        `"${(l.company || '').toString().replace(/"/g, '""')}"`,
        `"${(l.productRequirement || l.requirement || '').toString().replace(/"/g, '""')}"`,
        `"${primaryContact.toString().replace(/"/g, '""')}"`,
        `"${phone.toString().replace(/"/g, '""')}"`,
        `"${email.toString().replace(/"/g, '""')}"`,
        `"${(l.area || '').toString().replace(/"/g, '""')}"`,
        `"${(l.ownerName || '').toString().replace(/"/g, '""')}"`,
        `"${(l.source || '').toString().replace(/"/g, '""')}"`,
        `"${(l.sourceDetails || '').toString().replace(/"/g, '""')}"`,
        `"${(l.priority || 'Medium').toString().replace(/"/g, '""')}"`,
        `"${stage.toString().replace(/"/g, '""')}"`,
        `"${(l.nextFollowupDate || '').toString().replace(/"/g, '""')}"`,
        `"${val ? val.toString().replace(/"/g, '""') : ''}"`,
        `"${created.toString().replace(/"/g, '""')}"`
      ].join(',');
    });

    const csvContent = 'data:text/csv;charset=utf-8,\uFEFF' + [headers.join(','), ...rows].join('\n');
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement('a');
    link.setAttribute('href', encodedUri);
    link.setAttribute('download', `leads_export_${new Date().toISOString().slice(0, 10)}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
      <style>{`
        @media (max-width: 640px) {
          .crm-leads-header-actions {
            width: 100% !important;
            display: flex !important;
            gap: 8px !important;
          }
          .crm-leads-header-actions button {
            flex: 1 !important;
            justify-content: center !important;
            padding: 8px 10px !important;
            font-size: 12px !important;
          }
          .crm-leads-filter-pills-row {
            overflow-x: auto !important;
            -webkit-overflow-scrolling: touch !important;
            width: 100% !important;
            padding-bottom: 4px !important;
            scrollbar-width: none !important;
          }
          .crm-leads-filter-pills-row::-webkit-scrollbar {
            display: none !important;
          }
        }
      `}</style>

      {/* Header */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 12 }}>
        <div>
          <h1 style={{ fontSize: 22, fontWeight: 800, color: '#0f172a', margin: 0, letterSpacing: '-0.02em' }}>
            Lead Management & Sales Pipeline
          </h1>
          <p style={{ fontSize: 13, color: '#64748b', margin: '4px 0 0' }}>
            Browse prospects, take immediate next actions (follow-up, quote, sample), and track stage progress in one place.
          </p>
        </div>

        <div className="crm-leads-header-actions" style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          {/* View Switcher: Table vs Kanban */}
          <div style={{ display: 'inline-flex', alignItems: 'center', backgroundColor: '#f1f5f9', padding: 3, borderRadius: 8, border: '1px solid #e2e8f0' }}>
            <button
              type="button"
              onClick={() => setViewMode('table')}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: 5,
                padding: '6px 12px',
                borderRadius: 6,
                border: 'none',
                backgroundColor: viewMode === 'table' ? '#ffffff' : 'transparent',
                color: viewMode === 'table' ? '#2E6FA0' : '#64748b',
                fontSize: 12,
                fontWeight: 700,
                cursor: 'pointer',
                boxShadow: viewMode === 'table' ? '0 1px 3px rgba(0,0,0,0.08)' : 'none',
                transition: 'all 0.15s ease'
              }}
            >
              <LayoutList size={14} />
              <span>Table</span>
            </button>
            <button
              type="button"
              onClick={() => setViewMode('kanban')}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: 5,
                padding: '6px 12px',
                borderRadius: 6,
                border: 'none',
                backgroundColor: viewMode === 'kanban' ? '#ffffff' : 'transparent',
                color: viewMode === 'kanban' ? '#2E6FA0' : '#64748b',
                fontSize: 12,
                fontWeight: 700,
                cursor: 'pointer',
                boxShadow: viewMode === 'kanban' ? '0 1px 3px rgba(0,0,0,0.08)' : 'none',
                transition: 'all 0.15s ease'
              }}
            >
              <Kanban size={14} />
              <span>Kanban</span>
            </button>
          </div>

          <button
            type="button"
            onClick={handleExportCSV}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: 6,
              padding: '8px 14px',
              borderRadius: 8,
              backgroundColor: '#ffffff',
              color: '#334155',
              border: '1px solid #cbd5e1',
              fontSize: 13,
              fontWeight: 600,
              cursor: 'pointer',
              boxShadow: '0 1px 2px rgba(0,0,0,0.05)',
              transition: 'all 0.15s ease'
            }}
            onMouseEnter={e => { e.currentTarget.style.backgroundColor = '#f8fafc'; e.currentTarget.style.borderColor = '#94a3b8'; }}
            onMouseLeave={e => { e.currentTarget.style.backgroundColor = '#ffffff'; e.currentTarget.style.borderColor = '#cbd5e1'; }}
            title="Export filtered leads to CSV"
          >
            <Download size={14} />
            <span>Export CSV</span>
          </button>

          {hasPermission('leads', 'add') && (
            <button
              type="button"
              onClick={() => setIsAddModalOpen(true)}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: 6,
                padding: '8px 18px',
                borderRadius: 8,
                backgroundColor: '#2E6FA0',
                color: '#ffffff',
                border: 'none',
                fontSize: 13,
                fontWeight: 700,
                cursor: 'pointer',
                boxShadow: '0 2px 8px rgba(46,111,160,0.30)',
                transition: 'all 0.15s ease'
              }}
              onMouseEnter={e => { e.currentTarget.style.backgroundColor = '#245a84'; }}
              onMouseLeave={e => { e.currentTarget.style.backgroundColor = '#2E6FA0'; }}
            >
              <Plus size={15} strokeWidth={2.4} />
              <span>Add New Lead</span>
            </button>
          )}
        </div>
      </div>

      {/* Leads View: Table or Kanban */}
      {viewMode === 'table' ? (
        <CrmDataTable
          columns={columns}
          data={filteredLeads}
          showExport={false}
          searchPlaceholder="Search company, contact, or requirement..."
          emptyMessage="No leads matching your current stage or search filters."
          filterSlot={
            <div className="crm-leads-filter-pills-row" style={{ display: 'flex', alignItems: 'center', gap: 5, flexWrap: 'nowrap' }}>
              <StageDropdown
                value={stageFilter}
                onChange={setStageFilter}
                stageCounts={stageCounts}
              />

              <PriorityDropdown
                value={priorityFilter}
                onChange={setPriorityFilter}
              />

              <FilterSelectDropdown
                value={areaFilter}
                onChange={setAreaFilter}
                options={areaOptions}
                label="Filter by Area"
                allLabel="All Areas"
                icon={MapPin}
              />

              <FilterSelectDropdown
                value={ownerFilter}
                onChange={setOwnerFilter}
                options={users.map(u => ({ value: u.name, label: u.name }))}
                label="Filter by Executive"
                allLabel="All Executives"
                icon={UserCheck}
                alignRight
              />

              <FilterSelectDropdown
                value={sourceFilter}
                onChange={setSourceFilter}
                options={[
                  { value: 'Manual Entry', label: 'Manually' },
                  { value: 'Website', label: 'Website' },
                  { value: 'IndiaMART', label: 'IndiaMART' },
                  { value: 'Referral', label: 'Referral' },
                  { value: 'Cold Call', label: 'Cold Call' },
                  { value: 'LinkedIn', label: 'LinkedIn' },
                  { value: 'Exhibition', label: 'Trade Expo / Exhibition' },
                  { value: 'WhatsApp', label: 'WhatsApp' },
                  { value: 'Direct Visit', label: 'Direct Visit' }
                ]}
                label="Filter by Source"
                allLabel="All Sources"
                icon={Globe}
                alignRight
              />

              {(stageFilter !== 'All' || priorityFilter !== 'all' || areaFilter !== 'all' || ownerFilter !== 'all' || sourceFilter !== 'all') && (
                <button
                  type="button"
                  onClick={() => {
                    setStageFilter('All');
                    setPriorityFilter('all');
                    setAreaFilter('all');
                    setOwnerFilter('all');
                    setSourceFilter('all');
                  }}
                  style={{
                    background: 'none',
                    border: 'none',
                    color: '#e11d48',
                    fontSize: 11.5,
                    fontWeight: 600,
                    cursor: 'pointer',
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: 3,
                    padding: '4px 6px',
                    borderRadius: 5
                  }}
                  title="Reset all filters"
                >
                  <X size={11} strokeWidth={2.5} />
                  <span>Reset</span>
                </button>
              )}
            </div>
          }
          onRowClick={(row) => navigate(`/crm/leads/${row.id || row._id}`)}
        />
      ) : (
        /* ── VIEW MODE 2: KANBAN PIPELINE BOARD ── */
        <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          {/* Quick Kanban Stats & Filter Bar */}
          <div style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            flexWrap: 'wrap',
            gap: 10,
            padding: '10px 16px',
            backgroundColor: '#ffffff',
            borderRadius: 10,
            border: '1px solid #e2e8f0',
            boxShadow: '0 1px 2px rgba(0,0,0,0.03)'
          }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <span style={{ fontSize: 13, fontWeight: 800, color: '#0f172a' }}>Stage-Wise Kanban Board</span>
              <span style={{ fontSize: 11.5, fontWeight: 700, padding: '2px 8px', borderRadius: 99, backgroundColor: '#edf5fb', color: '#2E6FA0' }}>
                {filteredLeads.length} Total Leads
              </span>
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <FilterSelectDropdown
                value={priorityFilter}
                onChange={setPriorityFilter}
                options={[
                  { value: 'Critical', label: 'Critical' },
                  { value: 'High', label: 'High' },
                  { value: 'Medium', label: 'Medium' },
                  { value: 'Low', label: 'Low' }
                ]}
                label="Priority"
                allLabel="All Priorities"
                icon={Tag}
              />
              <FilterSelectDropdown
                value={areaFilter}
                onChange={setAreaFilter}
                options={areaOptions}
                label="Area"
                allLabel="All Areas"
                icon={MapPin}
              />
            </div>
          </div>

          {/* Kanban Columns with Strict Lost Leads Filter per Requirement */}
          <div style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(290px, 1fr))',
            gap: 14,
            overflowX: 'auto',
            alignItems: 'flex-start',
            paddingBottom: 20
          }}>
            {['New Lead', 'Qualified', 'Interested', 'Need Sample', 'Need Quotation', 'Quotation', 'Order', 'Lost'].map(stageName => {
              const isLostColumn = stageName === 'Lost';
              const colLeads = filteredLeads.filter(lead => {
                const raw = (lead.stage || '').toLowerCase().trim();
                const isLost = lead.status === 'Lost' || lead.isTerminalStatus ||
                  ['not qualified', 'not interested', 'quotation rejected', 'lost'].some(t => raw.includes(t));

                if (isLostColumn) return isLost;
                if (isLost) return false; // Lost leads are strictly hidden from active stages!

                return raw === stageName.toLowerCase().trim() ||
                  (stageName === 'Qualified' && (raw === '' || raw === 'converted'));
              });

              return (
                <div
                  key={stageName}
                  style={{
                    backgroundColor: isLostColumn ? '#fff5f5' : '#f8fafc',
                    borderRadius: 12,
                    border: `1.5px solid ${isLostColumn ? '#fecaca' : '#e2e8f0'}`,
                    overflow: 'hidden',
                    display: 'flex',
                    flexDirection: 'column',
                    minWidth: 290
                  }}
                >
                  {/* Column Header */}
                  <div
                    style={{
                      padding: '12px 14px',
                      backgroundColor: '#ffffff',
                      borderBottom: '1px solid #e2e8f0',
                      borderTop: `3px solid ${isLostColumn ? '#dc2626' : '#2E6FA0'}`,
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between'
                    }}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                      <span style={{ fontSize: 13, fontWeight: 800, color: isLostColumn ? '#dc2626' : '#0f172a' }}>
                        {stageName}
                      </span>
                    </div>
                    <span
                      style={{
                        fontSize: 11,
                        fontWeight: 800,
                        padding: '2px 8px',
                        borderRadius: 99,
                        backgroundColor: isLostColumn ? '#fee2e2' : '#edf5fb',
                        color: isLostColumn ? '#dc2626' : '#2E6FA0',
                        border: `1px solid ${isLostColumn ? '#fca5a5' : '#c0d8ec'}`
                      }}
                    >
                      {colLeads.length}
                    </span>
                  </div>

                  {/* Cards Stack */}
                  <div style={{ padding: 10, display: 'flex', flexDirection: 'column', gap: 10, minHeight: 120 }}>
                    {colLeads.length === 0 ? (
                      <div style={{ padding: '24px 8px', textAlign: 'center', color: '#94a3b8', fontSize: 12 }}>
                        No leads in {stageName}
                      </div>
                    ) : (
                      colLeads.map(lead => (
                        <div
                          key={lead.id || lead._id}
                          style={{
                            padding: '12px 14px',
                            backgroundColor: '#ffffff',
                            borderRadius: 10,
                            border: '1px solid #e2e8f0',
                            boxShadow: '0 1px 3px rgba(0,0,0,0.03)',
                            display: 'flex',
                            flexDirection: 'column',
                            gap: 8,
                            transition: 'all 0.15s ease'
                          }}
                        >
                          <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: 6 }}>
                            <div
                              onClick={() => navigate(`/crm/leads/${lead.id || lead._id}`)}
                              style={{
                                fontSize: 13.5,
                                fontWeight: 700,
                                color: '#0f172a',
                                cursor: 'pointer',
                                transition: 'color 0.15s ease'
                              }}
                              onMouseEnter={e => { e.currentTarget.style.color = '#2E6FA0'; }}
                              onMouseLeave={e => { e.currentTarget.style.color = '#0f172a'; }}
                            >
                              {lead.company}
                            </div>
                            <PriorityBadge priority={lead.priority} />
                          </div>

                          <div style={{ fontSize: 11.5, color: '#64748b', lineHeight: 1.35 }}>
                            {lead.productRequirement || 'Precision Powder Coating Requirement'}
                          </div>

                          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', fontSize: 11.5, color: '#475569', borderTop: '1px solid #f1f5f9', paddingTop: 6 }}>
                            <span style={{ display: 'inline-flex', alignItems: 'center', gap: 3 }}>
                              <MapPin size={11} color="#64748b" />
                              {lead.city || 'Ahmedabad'}
                            </span>
                            <span style={{ fontWeight: 600, color: '#0f172a' }}>
                              {lead.ownerName?.split(' ')[0] || 'Executive'}
                            </span>
                          </div>

                          {/* Quick Action Buttons on Card */}
                          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 6, marginTop: 2 }}>
                            <button
                              type="button"
                              onClick={() => setSelectedLeadForStage(lead)}
                              style={{
                                padding: '5px 8px',
                                fontSize: 11,
                                fontWeight: 700,
                                borderRadius: 6,
                                border: '1px solid #cbd5e1',
                                backgroundColor: '#f8fafc',
                                color: '#334155',
                                cursor: 'pointer'
                              }}
                            >
                              Stage
                            </button>
                            <button
                              type="button"
                              onClick={() => setSelectedLeadForFollowup(lead)}
                              style={{
                                padding: '5px 8px',
                                fontSize: 11,
                                fontWeight: 700,
                                borderRadius: 6,
                                border: '1px solid #c0d8ec',
                                backgroundColor: '#edf5fb',
                                color: '#2E6FA0',
                                cursor: 'pointer'
                              }}
                            >
                              + Follow-up
                            </button>
                          </div>
                        </div>
                      ))
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* ── Modals Integrated For Connected 1-Click Operations ── */}

      {/* Instant Lead Overview Modal with 8-stage interactive pipeline */}
      {activeLeadForOverview && (
        <LeadOverviewModal
          isOpen={Boolean(activeLeadForOverview)}
          onClose={() => setSelectedLeadForOverview(null)}
          lead={activeLeadForOverview}
        />
      )}

      {/* Add Lead Modal */}
      <AddLeadModal
        isOpen={isAddModalOpen}
        onClose={() => setIsAddModalOpen(false)}
      />

      {/* Mandatory Stage Change Modal */}
      {activeLeadForStage && (
        <StatusChangeModal
          isOpen={Boolean(activeLeadForStage)}
          onClose={() => setSelectedLeadForStage(null)}
          lead={activeLeadForStage}
        />
      )}

      {/* Schedule Followup Modal */}
      {selectedLeadForFollowup && (
        <AddFollowupModal
          isOpen={Boolean(selectedLeadForFollowup)}
          onClose={() => setSelectedLeadForFollowup(null)}
          defaultLead={selectedLeadForFollowup}
        />
      )}

      {/* Create Quotation Modal (prefilled) */}
      {selectedLeadForQuote && (
        <CreateQuotationModal
          isOpen={Boolean(selectedLeadForQuote)}
          onClose={() => setSelectedLeadForQuote(null)}
          defaultLead={selectedLeadForQuote}
        />
      )}

      {/* Request Sample Modal (prefilled) */}
      {selectedLeadForSample && (
        <RequestSampleModal
          isOpen={Boolean(selectedLeadForSample)}
          onClose={() => setSelectedLeadForSample(null)}
          defaultLead={selectedLeadForSample}
        />
      )}

      {/* Convert to Customer Modal */}
      {selectedLeadForConvert && (
        <ConvertCustomerModal
          isOpen={Boolean(selectedLeadForConvert)}
          onClose={() => setSelectedLeadForConvert(null)}
          lead={selectedLeadForConvert}
        />
      )}

      {/* Edit Lead Modal (Uses same form as Create Lead) */}
      {selectedLeadForEdit && (
        <AddLeadModal
          isOpen={Boolean(selectedLeadForEdit)}
          onClose={() => setSelectedLeadForEdit(null)}
          editLead={selectedLeadForEdit}
        />
      )}

      {/* Premium Delete Confirmation Dialog */}
      <CrmConfirmDialog
        isOpen={Boolean(leadToDelete)}
        onClose={() => setLeadToDelete(null)}
        onConfirm={async () => {
          if (leadToDelete) {
            setIsDeleting(true);
            try {
              await deleteLead(leadToDelete.id);
              setLeadToDelete(null);
            } finally {
              setIsDeleting(false);
            }
          }
        }}
        title="Delete Lead Record"
        itemName={leadToDelete?.company}
        message="Are you sure you want to delete this lead? This action will permanently remove the company, its timeline, and follow-ups from the live CRM backend."
        confirmText="Delete Lead"
        cancelText="Cancel"
        type="danger"
        isLoading={isDeleting}
      />

    </div>
  );
};

export default CrmLeads;
