import React, { useState, useEffect, useMemo, useRef } from 'react';
import { CrmModal } from '../common/CrmModal.jsx';
import { useCrm } from '../../../context/CrmContext.jsx';
import {
  Building2, Phone, Mail, MapPin, UserCheck,
  RefreshCw, Save, ChevronDown, Plus, Trash2,
  Briefcase, Star, Layers, Globe, TrendingUp, CheckCircle2
} from 'lucide-react';
import { cityApi } from '../../../api/cityApi.js';

export const EditLeadModal = ({ isOpen, onClose, lead }) => {
  const { areas = [], users = [], fetchAreas, updateLead, resolveAreaAssignment, addToast } = useCrm();

  const [form, setForm] = useState({
    company: '',
    city: '',
    area: '',
    assignedExecutive: '',
    productRequirement: '',
    source: 'Website',
    sourceDetails: '',
    priority: 'Medium',
    latitude: '23.022505',
    longitude: '72.571362'
  });

  // Multiple Contact Persons state
  const [contactPersons, setContactPersons] = useState([
    {
      name: '',
      designation: 'Director / Owner',
      mobile: '',
      email: '',
      isPrimary: true
    }
  ]);

  const [resolvedAssignment, setResolvedAssignment] = useState(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // City Master & Manual Area States
  const [cities, setCities] = useState([]);
  const [isLoadingCities, setIsLoadingCities] = useState(false);
  const [isManualArea, setIsManualArea] = useState(false);

  // Sync latest live areas, cities from City Master, and customer master on modal open
  useEffect(() => {
    if (isOpen) {
      fetchAreas?.();

      // Fetch from City Master
      setIsLoadingCities(true);
      cityApi.getCities({ all: 'true' })
        .then(res => {
          const data = Array.isArray(res?.data) ? res.data : (Array.isArray(res) ? res : []);
          if (data.length > 0) {
            setCities(data);
          } else {
            setCities([
              { cityName: 'Ahmedabad', state: 'Gujarat' },
              { cityName: 'Surat', state: 'Gujarat' },
              { cityName: 'Vadodara', state: 'Gujarat' },
              { cityName: 'Rajkot', state: 'Gujarat' },
              { cityName: 'Gandhinagar', state: 'Gujarat' },
              { cityName: 'Mumbai', state: 'Maharashtra' },
              { cityName: 'Pune', state: 'Maharashtra' },
              { cityName: 'Delhi', state: 'Delhi' },
              { cityName: 'Bengaluru', state: 'Karnataka' }
            ]);
          }
        })
        .catch(() => {
          setCities([
            { cityName: 'Ahmedabad', state: 'Gujarat' },
            { cityName: 'Surat', state: 'Gujarat' },
            { cityName: 'Vadodara', state: 'Gujarat' },
            { cityName: 'Rajkot', state: 'Gujarat' },
            { cityName: 'Gandhinagar', state: 'Gujarat' },
            { cityName: 'Mumbai', state: 'Maharashtra' },
            { cityName: 'Pune', state: 'Maharashtra' },
            { cityName: 'Delhi', state: 'Delhi' },
            { cityName: 'Bengaluru', state: 'Karnataka' }
          ]);
        })
        .finally(() => setIsLoadingCities(false));
    }
  }, [isOpen]);

  // Filter areas based on selected city (from Area Master)
  const cityAreas = useMemo(() => {
    if (!form.city) return areas;
    const cleanCity = form.city.trim().toLowerCase();
    const matched = (areas || []).filter(a => {
      const aCity = (a.city || '').trim().toLowerCase();
      return aCity === cleanCity || cleanCity.includes(aCity) || aCity.includes(cleanCity);
    });
    return matched;
  }, [areas, form.city]);

  // Handle City Change
  const handleCityChange = (newCity) => {
    const cleanNew = newCity.trim().toLowerCase();
    const matchingAreas = (areas || []).filter(a => (a.city || '').trim().toLowerCase() === cleanNew);

    setForm(prev => {
      let nextArea = prev.area;
      if (!isManualArea) {
        if (matchingAreas.length > 0) {
          const exists = matchingAreas.some(a => (a.area_name || a.areaName || a.name) === prev.area);
          nextArea = exists ? prev.area : (matchingAreas[0].area_name || matchingAreas[0].areaName || matchingAreas[0].name);
        } else {
          nextArea = '';
        }
      }
      return {
        ...prev,
        city: newCity,
        area: nextArea
      };
    });
  };
  // Populate data when modal opens or lead changes
  useEffect(() => {
    if (isOpen && lead) {
      const areaVal = typeof lead.area === 'object'
        ? (lead.area?.area_name || lead.area?.areaName || lead.area?.name || '')
        : (lead.area || '');
      const leadCity = lead.city || 'Ahmedabad';

      // Check if area is manual (not in areas master for this city)
      const cleanCity = leadCity.trim().toLowerCase();
      const matchedCityAreas = (areas || []).filter(a => (a.city || '').trim().toLowerCase() === cleanCity);
      const isKnown = matchedCityAreas.some(a => (a.area_name || a.areaName || a.name) === areaVal);

      if (areaVal && !isKnown) {
        setIsManualArea(true);
      } else {
        setIsManualArea(false);
      }


      const initialExec = lead.assignedSalesPerson
        || lead.assignedExecutive
        || lead.salesExecutive
        || lead.salesPerson
        || (lead.assignedTo && typeof lead.assignedTo === 'string' && !lead.assignedTo.toLowerCase().includes('krisha') ? lead.assignedTo : '')
        || (lead.ownerName && !lead.ownerName.toLowerCase().includes('krisha') ? lead.ownerName : '');

      setForm({
        company: lead.company || lead.companyName || '',
        city: leadCity,
        area: areaVal,
        assignedExecutive: initialExec,
        productRequirement: lead.productRequirement || lead.requirement || '',
        source: lead.source || 'Website',
        sourceDetails: lead.sourceDetails || '',
        priority: lead.priority || 'Medium',
        latitude: String(lead.latitude || '23.022505'),
        longitude: String(lead.longitude || '72.571362')
      });

      // Populate multiple contact persons
      if (Array.isArray(lead.contactPersons) && lead.contactPersons.length > 0) {
        setContactPersons(lead.contactPersons.map((c, idx) => ({
          name: c.name || c.contactPerson || c.contact_person || '',
          designation: c.designation || c.role || (idx === 0 ? 'Primary Contact' : 'Key Contact'),
          mobile: c.mobile || c.phone || c.mobile_number || '',
          email: c.email || '',
          isPrimary: Boolean(c.isPrimary !== undefined ? c.isPrimary : idx === 0)
        })));
      } else {
        const initialContacts = [];
        const pName = lead.contactPerson1 || lead.contactPerson || lead.contact_person || lead.name || '';
        const pMobile = lead.mobile || lead.phone || lead.mobile_number || '';
        const pEmail = lead.email || '';
        const pDesignation = lead.designation || 'Primary Contact';

        initialContacts.push({
          name: pName,
          designation: pDesignation,
          mobile: pMobile,
          email: pEmail,
          isPrimary: true
        });

        if (lead.contactPerson2 || lead.mobile2 || lead.email2) {
          initialContacts.push({
            name: lead.contactPerson2 || '',
            designation: lead.designation2 || 'Technical / Commercial Contact',
            mobile: lead.mobile2 || '',
            email: lead.email2 || '',
            isPrimary: false
          });
        }
        setContactPersons(initialContacts);
      }
    }
  }, [isOpen, lead]);

  // Auto-resolve territory assignment when area changes
  useEffect(() => {
    if (form.area && resolveAreaAssignment) {
      const assignment = resolveAreaAssignment(form.area);
      setResolvedAssignment(assignment);
    }
  }, [form.area, resolveAreaAssignment]);

  // Multiple Contact Persons Handlers
  const handleAddContact = () => {
    setContactPersons(prev => [
      ...prev,
      {
        name: '',
        designation: '',
        mobile: '',
        email: '',
        isPrimary: false
      }
    ]);
  };

  const handleRemoveContact = (index) => {
    if (contactPersons.length <= 1) {
      addToast('At least one contact person is required.', 'info');
      return;
    }
    setContactPersons(prev => {
      const updated = prev.filter((_, i) => i !== index);
      if (!updated.some(c => c.isPrimary) && updated.length > 0) {
        updated[0].isPrimary = true;
      }
      return updated;
    });
  };

  const handleContactChange = (index, field, value) => {
    setContactPersons(prev => prev.map((c, i) => i === index ? { ...c, [field]: value } : c));
  };

  const handleSetPrimary = (index) => {
    setContactPersons(prev => prev.map((c, i) => ({ ...c, isPrimary: i === index })));
  };

  if (!lead) return null;

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.company.trim()) {
      addToast('Company Name is mandatory.', 'error');
      return;
    }

    const primaryContact = contactPersons.find(c => c.isPrimary) || contactPersons[0];
    if (!primaryContact?.name?.trim()) {
      addToast('Primary contact person name is mandatory.', 'error');
      return;
    }
    if (!primaryContact?.mobile?.trim()) {
      addToast('Primary contact person mobile number is mandatory.', 'error');
      return;
    }

    if (!form.productRequirement.trim()) {
      addToast('Product Requirement is mandatory.', 'error');
      return;
    }

    const cleanContacts = contactPersons
      .filter(c => c.name.trim())
      .map(c => ({
        name: c.name.trim(),
        designation: c.designation.trim() || 'Key Contact',
        mobile: c.mobile.trim() || primaryContact.mobile.trim(),
        email: c.email.trim(),
        isPrimary: Boolean(c.isPrimary)
      }));

    const finalAssignedSalesPerson = form.assignedExecutive
      || resolvedAssignment?.assignedExecutive
      || resolvedAssignment?.assignedTo
      || lead.assignedSalesPerson
      || lead.assignedExecutive
      || 'Jatin Ranpariya';

    try {
      setIsSubmitting(true);
      await updateLead(lead.id || lead._id, {
        company: form.company.trim(),
        companyName: form.company.trim(),
        contactPersons: cleanContacts,
        contactPerson1: primaryContact.name.trim(),
        contactPerson: primaryContact.name.trim(),
        contactPerson2: cleanContacts.find(c => !c.isPrimary)?.name || '',
        mobile: primaryContact.mobile.trim(),
        phone: primaryContact.mobile.trim(),
        email: primaryContact.email.trim(),
        city: form.city.trim() || 'Ahmedabad',
        area: form.area,
        assignedTo: finalAssignedSalesPerson,
        assignedExecutive: finalAssignedSalesPerson,
        salesPerson: finalAssignedSalesPerson,
        ownerName: finalAssignedSalesPerson,
        productRequirement: form.productRequirement.trim(),
        requirement: form.productRequirement.trim(),
        source: form.source || 'Website',
        sourceDetails: form.sourceDetails?.trim() || '',
        priority: form.priority || 'Medium',
        stage: lead.stage || 'Qualified',
        estimatedValue: Number(lead.estimatedValue) || 0,
        remarks: lead.remarks || '',
        latitude: Number(form.latitude) || 23.022505,
        longitude: Number(form.longitude) || 72.571362
      });

      onClose();
    } catch (err) {
      console.warn('Lead update error:', err);
    } finally {
      setIsSubmitting(false);
    }
  };

  const inputStyle = {
    width: '100%',
    padding: '8px 12px',
    borderRadius: 8,
    border: '1.5px solid #cbd5e1',
    backgroundColor: '#ffffff',
    fontSize: 13,
    color: '#0f172a',
    outline: 'none',
    boxSizing: 'border-box',
    transition: 'all 0.15s ease'
  };

  const selectStyle = {
    width: '100%',
    padding: '8px 34px 8px 12px',
    borderRadius: 8,
    border: '1.5px solid #cbd5e1',
    backgroundColor: '#ffffff',
    fontSize: 13,
    fontWeight: 500,
    color: '#0f172a',
    outline: 'none',
    boxSizing: 'border-box',
    appearance: 'none',
    WebkitAppearance: 'none',
    cursor: 'pointer',
    transition: 'all 0.15s ease'
  };

  const fieldLabelStyle = {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    fontSize: 12,
    fontWeight: 700,
    color: '#334155',
    marginBottom: 5
  };

  // Supported lead sources
  const SOURCE_OPTIONS = [
    { value: 'Manual Entry', label: 'Manually' },
    { value: 'Website', label: 'Website' },
    { value: 'IndiaMART', label: 'IndiaMART' },
    { value: 'Referral', label: 'Referral' },
    { value: 'Cold Call', label: 'Cold Call' },
    { value: 'LinkedIn', label: 'LinkedIn' },
    { value: 'Exhibition', label: 'Trade Expo / Exhibition' },
    { value: 'WhatsApp', label: 'WhatsApp' },
    { value: 'Direct Visit', label: 'Direct Visit' }
  ];

  return (
    <CrmModal
      isOpen={isOpen}
      onClose={onClose}
      title=""
      maxWidth={760}
    >
      <form
        onSubmit={handleSubmit}
        style={{
          display: 'flex',
          flexDirection: 'column',
          gap: 16
        }}
      >
        {/* ── Top Header ────────────────────────────────────── */}
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', borderBottom: '1px solid #f1f5f9', paddingBottom: 12 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <div
              style={{
                width: 42,
                height: 42,
                borderRadius: 10,
                backgroundColor: '#edf5fb',
                color: '#2E6FA0',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                flexShrink: 0,
                boxShadow: '0 2px 6px rgba(46,111,160,0.12)'
              }}
            >
              <Building2 size={22} strokeWidth={2.4} />
            </div>
            <div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <h2 style={{ margin: 0, fontSize: 18, fontWeight: 800, color: '#0f172a', letterSpacing: '-0.02em' }}>
                  Edit Lead Information
                </h2>
                {(lead.id || lead._id) && (
                  <span style={{ fontSize: 11, fontWeight: 700, padding: '2px 8px', borderRadius: 99, backgroundColor: '#eff6ff', color: '#1d4ed8', border: '1px solid #bfdbfe' }}>
                    {lead.id || lead._id}
                  </span>
                )}
              </div>
              <p style={{ margin: '2px 0 0', fontSize: 12, color: '#64748b' }}>
                Update company profile, contact persons, requirement, and territory area.
              </p>
            </div>
          </div>
        </div>

        {/* ── SECTION 1: Company Profile & Requirements ──── */}
        <div style={{ backgroundColor: '#ffffff', borderRadius: 10, border: '1px solid #e2e8f0', padding: '14px 16px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 12.5, fontWeight: 800, color: '#0f172a', textTransform: 'uppercase', letterSpacing: '0.04em', marginBottom: 12 }}>
            <Briefcase size={14} color="#2E6FA0" />
            <span>1. Company & Requirement Details</span>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1.2fr 1fr', gap: 12 }}>
            {/* Company / Customer Name */}
            <div>
              <label style={{ display: 'block', fontSize: 12, fontWeight: 700, color: '#334155', marginBottom: 5 }}>
                Company Name <span style={{ color: '#dc2626' }}>*</span>
              </label>
              <div style={{ position: 'relative' }}>
                <input
                  type="text"
                  required
                  value={form.company}
                  onChange={e => setForm({ ...form, company: e.target.value })}
                  style={{
                    ...inputStyle,
                    paddingLeft: 34
                  }}
                  placeholder="e.g. Acme Precision Tools Pvt Ltd"
                />
                <Building2 size={15} color="#94a3b8" style={{ position: 'absolute', left: 11, top: '50%', transform: 'translateY(-50%)' }} />
              </div>
            </div>

            {/* Lead Source */}
            <div>
              <label style={fieldLabelStyle}>
                <span>Lead Source</span>
              </label>
              <div style={{ position: 'relative', display: 'flex', alignItems: 'center' }}>
                <select
                  value={form.source}
                  onChange={e => setForm({ ...form, source: e.target.value })}
                  style={selectStyle}
                >
                  {SOURCE_OPTIONS.map(opt => (
                    <option key={opt.value} value={opt.value}>{opt.label}</option>
                  ))}
                  {form.source && !SOURCE_OPTIONS.some(o => o.value === form.source) && (
                    <option value={form.source}>{form.source}</option>
                  )}
                </select>
                <div style={{ position: 'absolute', right: 12, pointerEvents: 'none', color: '#64748b', display: 'flex', alignItems: 'center' }}>
                  <ChevronDown size={15} />
                </div>
              </div>
            </div>
          </div>

          {/* Product Requirement */}
          <div style={{ marginTop: 12 }}>
            <label style={fieldLabelStyle}>
              <span>Product / Treatment Requirement <span style={{ color: '#dc2626' }}>*</span></span>
            </label>
            <textarea
              rows={2}
              required
              value={form.productRequirement}
              onChange={e => setForm({ ...form, productRequirement: e.target.value })}
              style={{ ...inputStyle, resize: 'vertical', minHeight: 52 }}
              placeholder="e.g. Zinc-Nickel Plating, Heavy Machined Fasteners, CNC Precision Parts"
              onFocus={e => { e.currentTarget.style.borderColor = '#2E6FA0'; e.currentTarget.style.boxShadow = '0 0 0 3px rgba(46,111,160,0.12)'; }}
              onBlur={e => { e.currentTarget.style.borderColor = '#cbd5e1'; e.currentTarget.style.boxShadow = 'none'; }}
            />
          </div>

          {/* Source Details & Priority */}
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12, marginTop: 12 }}>
            {/* Source Details */}
            <div>
              <label style={fieldLabelStyle}>
                <span>Source Details / Campaign / Referral</span>
              </label>
              <input
                type="text"
                placeholder="e.g. Inbound Website Lead, Google Ad, Expo 2026"
                value={form.sourceDetails}
                onChange={e => setForm({ ...form, sourceDetails: e.target.value })}
                style={inputStyle}
              />
            </div>

            {/* Priority Selector */}
            <div>
              <label style={fieldLabelStyle}>
                <span>Lead Priority</span>
                <span style={{ fontSize: 11, color: '#64748b', fontWeight: 500 }}>Urgency</span>
              </label>
              <div style={{ display: 'flex', gap: 8, height: 38 }}>
                {[
                  { value: 'Low', color: '#16a34a', bg: '#f0fdf4', border: '#bbf7d0', dotColor: '#4ade80' },
                  { value: 'Medium', color: '#d97706', bg: '#fffbeb', border: '#fde68a', dotColor: '#fbbf24' },
                  { value: 'High', color: '#dc2626', bg: '#fef2f2', border: '#fecaca', dotColor: '#f87171' }
                ].map(p => (
                  <button
                    key={p.value}
                    type="button"
                    onClick={() => setForm({ ...form, priority: p.value })}
                    style={{
                      flex: 1,
                      display: 'inline-flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      gap: 6,
                      borderRadius: 8,
                      border: form.priority === p.value ? `2px solid ${p.color}` : `1.5px solid ${p.border}`,
                      backgroundColor: form.priority === p.value ? p.bg : '#ffffff',
                      color: p.color,
                      fontSize: 12.5,
                      fontWeight: 700,
                      cursor: 'pointer',
                      transition: 'all 0.15s ease'
                    }}
                  >
                    <span style={{
                      width: 8,
                      height: 8,
                      borderRadius: '50%',
                      backgroundColor: p.dotColor,
                      display: 'inline-block'
                    }} />
                    {p.value}
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>

        {/* ── SECTION 2: Multiple Contact Persons ─────────── */}
        <div style={{ backgroundColor: '#ffffff', borderRadius: 10, border: '1px solid #e2e8f0', padding: '14px 16px' }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 12, flexWrap: 'wrap', gap: 8 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 12.5, fontWeight: 800, color: '#0f172a', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
              <UserCheck size={14} color="#2E6FA0" />
              <span>2. Contact Persons ({contactPersons.length})</span>
              <span style={{ fontSize: 11, fontWeight: 500, color: '#64748b', textTransform: 'none' }}>
                (Key decision makers & coordinators)
              </span>
            </div>

            <button
              type="button"
              onClick={handleAddContact}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: 5,
                padding: '5px 12px',
                borderRadius: 7,
                backgroundColor: '#edf5fb',
                color: '#2E6FA0',
                border: '1px solid #c0d8ec',
                fontSize: 12,
                fontWeight: 700,
                cursor: 'pointer',
                transition: 'all 0.15s ease'
              }}
              onMouseEnter={e => { e.currentTarget.style.backgroundColor = '#dbeaf7'; }}
              onMouseLeave={e => { e.currentTarget.style.backgroundColor = '#edf5fb'; }}
            >
              <Plus size={13} strokeWidth={2.5} />
              <span>Add Another Contact Person</span>
            </button>
          </div>

          {/* List of Contact Person Cards */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            {contactPersons.map((contact, idx) => (
              <div
                key={idx}
                style={{
                  padding: '12px 14px',
                  borderRadius: 9,
                  backgroundColor: contact.isPrimary ? '#fafcff' : '#f8fafc',
                  border: contact.isPrimary ? '1.5px solid #2E6FA0' : '1px solid #cbd5e1',
                  boxShadow: contact.isPrimary ? '0 2px 6px rgba(46,111,160,0.08)' : 'none',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: 10,
                  transition: 'all 0.15s ease'
                }}
              >
                {/* Card Header */}
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                    <span style={{ fontSize: 12.5, fontWeight: 800, color: '#334155' }}>
                      Contact Person #{idx + 1}
                    </span>
                    {contact.isPrimary ? (
                      <span style={{ fontSize: 11, fontWeight: 700, backgroundColor: '#ecfdf5', color: '#059669', border: '1px solid #a7f3d0', padding: '2px 8px', borderRadius: 99, display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                        <Star size={11} fill="#059669" /> Primary Decision Maker
                      </span>
                    ) : (
                      <button
                        type="button"
                        onClick={() => handleSetPrimary(idx)}
                        style={{
                          background: '#ffffff',
                          border: '1px solid #cbd5e1',
                          borderRadius: 6,
                          padding: '2px 8px',
                          color: '#475569',
                          fontSize: 11,
                          fontWeight: 600,
                          cursor: 'pointer'
                        }}
                        onMouseEnter={e => { e.currentTarget.style.borderColor = '#2E6FA0'; e.currentTarget.style.color = '#2E6FA0'; }}
                        onMouseLeave={e => { e.currentTarget.style.borderColor = '#cbd5e1'; e.currentTarget.style.color = '#475569'; }}
                      >
                        Make Primary
                      </button>
                    )}
                  </div>

                  {contactPersons.length > 1 && (
                    <button
                      type="button"
                      onClick={() => handleRemoveContact(idx)}
                      style={{
                        background: 'none',
                        border: 'none',
                        color: '#ef4444',
                        cursor: 'pointer',
                        padding: '3px 6px',
                        display: 'flex',
                        alignItems: 'center',
                        gap: 4,
                        fontSize: 11.5,
                        fontWeight: 600,
                        borderRadius: 4
                      }}
                      title="Remove Contact Person"
                    >
                      <Trash2 size={13} />
                      <span>Remove</span>
                    </button>
                  )}
                </div>

                {/* 2x2 Grid for Fields */}
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
                  {/* Full Name */}
                  <div>
                    <label style={fieldLabelStyle}>
                      <span>Full Name {contact.isPrimary && <span style={{ color: '#dc2626' }}>*</span>}</span>
                    </label>
                    <input
                      type="text"
                      required={contact.isPrimary}
                      placeholder="e.g. Manish Trivedi"
                      value={contact.name}
                      onChange={e => handleContactChange(idx, 'name', e.target.value)}
                      style={inputStyle}
                    />
                  </div>

                  {/* Designation */}
                  <div>
                    <label style={fieldLabelStyle}>
                      <span>Designation / Role</span>
                    </label>
                    <input
                      type="text"
                      placeholder="e.g. Purchase Head / Plant GM"
                      value={contact.designation}
                      onChange={e => handleContactChange(idx, 'designation', e.target.value)}
                      style={inputStyle}
                    />
                  </div>

                  {/* Mobile Number */}
                  <div>
                    <label style={fieldLabelStyle}>
                      <span>Mobile / WhatsApp {contact.isPrimary && <span style={{ color: '#dc2626' }}>*</span>}</span>
                    </label>
                    <div style={{ position: 'relative' }}>
                      <input
                        type="tel"
                        inputMode="numeric"
                        maxLength={10}
                        pattern="\d{10}"
                        required={contact.isPrimary}
                        placeholder="e.g. 9825012345"
                        value={contact.mobile}
                        onChange={e => handleContactChange(idx, 'mobile', e.target.value.replace(/\D/g, '').slice(0, 10))}
                        style={{ ...inputStyle, paddingLeft: 32 }}
                      />
                      <Phone size={13} color="#94a3b8" style={{ position: 'absolute', left: 10, top: 11 }} />
                    </div>
                  </div>

                  {/* Email Address */}
                  <div>
                    <label style={fieldLabelStyle}>
                      <span>Email Address</span>
                    </label>
                    <div style={{ position: 'relative' }}>
                      <input
                        type="email"
                        placeholder="e.g. manish@company.com"
                        value={contact.email}
                        onChange={e => handleContactChange(idx, 'email', e.target.value)}
                        style={{ ...inputStyle, paddingLeft: 32 }}
                      />
                      <Mail size={13} color="#94a3b8" style={{ position: 'absolute', left: 10, top: 11 }} />
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* ── SECTION 3: Territory & Territory Auto-Assignment */}
        <div style={{ backgroundColor: '#ffffff', borderRadius: 10, border: '1px solid #e2e8f0', padding: '14px 16px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 12.5, fontWeight: 800, color: '#0f172a', textTransform: 'uppercase', letterSpacing: '0.04em', marginBottom: 12 }}>
            <Layers size={14} color="#2E6FA0" />
            <span>3. Location & Territory Mapping</span>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 12 }}>
            {/* City (Based on City Master) */}
            <div>
              <label style={fieldLabelStyle}>
                <span>City (Master) <span style={{ color: '#dc2626' }}>*</span></span>
              </label>
              <div style={{ position: 'relative', display: 'flex', alignItems: 'center' }}>
                <select
                  required
                  value={form.city}
                  onChange={e => handleCityChange(e.target.value)}
                  style={selectStyle}
                >
                  <option value="">-- Select City --</option>
                  {cities.map(c => {
                    const cName = c.cityName || c.name || c;
                    return (
                      <option key={c._id || c.id || cName} value={cName}>
                        {cName} {c.state ? `(${c.state})` : ''}
                      </option>
                    );
                  })}
                  {form.city && !cities.some(c => (c.cityName || c.name || c) === form.city) && (
                    <option value={form.city}>{form.city}</option>
                  )}
                </select>
                <div style={{ position: 'absolute', right: 12, pointerEvents: 'none', color: '#64748b', display: 'flex', alignItems: 'center' }}>
                  <ChevronDown size={15} />
                </div>
              </div>
            </div>

            {/* Territory Area (City-based OR Manual) */}
            <div>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 5 }}>
                <label style={{ fontSize: 12, fontWeight: 700, color: '#334155', margin: 0 }}>
                  <span>Territory Area <span style={{ color: '#dc2626' }}>*</span></span>
                </label>
                <button
                  type="button"
                  onClick={() => setIsManualArea(!isManualArea)}
                  style={{
                    background: 'none',
                    border: 'none',
                    color: '#2E6FA0',
                    fontSize: 11.5,
                    fontWeight: 700,
                    cursor: 'pointer',
                    padding: '0 4px',
                    textDecoration: 'underline'
                  }}
                  title={isManualArea ? "Switch to city areas list" : "Type custom area manually"}
                >
                  {isManualArea ? '← Select List' : '+ Enter Manual'}
                </button>
              </div>

              {isManualArea ? (
                <div>
                  <input
                    type="text"
                    required
                    placeholder="Type manual area name..."
                    value={form.area}
                    onChange={e => setForm({ ...form, area: e.target.value })}
                    style={inputStyle}
                  />
                  <div style={{ fontSize: 11, color: '#64748b', marginTop: 3 }}>
                    Custom / manual area enabled
                  </div>
                </div>
              ) : (
                <div>
                  <div style={{ position: 'relative', display: 'flex', alignItems: 'center' }}>
                    <select
                      required
                      value={form.area}
                      onChange={e => {
                        const selArea = e.target.value;
                        if (selArea === '__MANUAL__') {
                          setIsManualArea(true);
                          setForm(prev => ({ ...prev, area: '' }));
                        } else {
                          const autoAss = resolveAreaAssignment ? resolveAreaAssignment(selArea) : null;
                          setForm(prev => ({
                            ...prev,
                            area: selArea,
                            assignedExecutive: autoAss?.assignedExecutive || prev.assignedExecutive
                          }));
                        }
                      }}
                      style={selectStyle}
                    >
                      <option value="">-- Select Area for {form.city || 'City'} --</option>
                      {cityAreas.length > 0 ? (
                        cityAreas.map(a => {
                          const areaVal = a.area_name || a.areaName || a.name;
                          return (
                            <option key={a._id || a.id || areaVal} value={areaVal}>
                              {areaVal}
                            </option>
                          );
                        })
                      ) : (
                        <option value="" disabled>No predefined areas for {form.city || 'this city'}</option>
                      )}
                      <option value="__MANUAL__">+ Enter Manual Area...</option>
                    </select>
                    <div style={{ position: 'absolute', right: 12, pointerEvents: 'none', color: '#64748b', display: 'flex', alignItems: 'center' }}>
                      <ChevronDown size={15} />
                    </div>
                  </div>
                  {cityAreas.length === 0 && form.city && (
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', fontSize: 11, color: '#d97706', marginTop: 3 }}>
                      <span>No areas in master for {form.city}</span>
                      <button
                        type="button"
                        onClick={() => setIsManualArea(true)}
                        style={{ background: 'none', border: 'none', color: '#2E6FA0', fontSize: 11, fontWeight: 700, cursor: 'pointer', padding: 0, textDecoration: 'underline' }}
                      >
                        Enter Manual Area
                      </button>
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* Assigned Sales Executive */}
            <div>
              <label style={fieldLabelStyle}>
                <span>Assigned Sales Person</span>
              </label>
              <div style={{ position: 'relative', display: 'flex', alignItems: 'center' }}>
                <select
                  value={form.assignedExecutive || resolvedAssignment?.assignedExecutive || ''}
                  onChange={e => setForm({ ...form, assignedExecutive: e.target.value })}
                  style={selectStyle}
                >
                  <option value="">-- Auto-Assign by Area --</option>
                  {(users || [])
                    .filter(u => !u.name?.toLowerCase().includes('krisha'))
                    .map(u => (
                      <option key={u.id || u._id || u.name} value={u.name}>
                        {u.name} ({u.role?.replace('_', ' ') || 'Sales Executive'})
                      </option>
                    ))}
                  {!users.some(u => u.name === 'Amit Patel') && <option value="Amit Patel">Amit Patel (Sales Executive)</option>}
                  {!users.some(u => u.name === 'Vikram Singh') && <option value="Vikram Singh">Vikram Singh (Sales Executive)</option>}
                  {!users.some(u => u.name === 'Suhag Mistry') && <option value="Suhag Mistry">Suhag Mistry (Sales Manager)</option>}
                  {!users.some(u => u.name === 'Jatin Ranpariya') && <option value="Jatin Ranpariya">Jatin Ranpariya (Sales Manager)</option>}
                </select>
                <div style={{ position: 'absolute', right: 12, pointerEvents: 'none', color: '#64748b', display: 'flex', alignItems: 'center' }}>
                  <ChevronDown size={15} />
                </div>
              </div>
            </div>
          </div>

          {/* Territory Auto-Assignment Banner */}
          {resolvedAssignment && form.area && (
            <div
              style={{
                marginTop: 10,
                padding: '9px 12px',
                backgroundColor: '#f0f7ff',
                borderRadius: 8,
                border: '1px solid #bfdbfe',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                fontSize: 12,
                flexWrap: 'wrap',
                gap: 6
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: 6, color: '#1e40af' }}>
                <UserCheck size={14} color="#2563eb" />
                <span>Auto-Assigned Territory: <b style={{ color: '#0f172a' }}>{form.area}</b></span>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <span style={{ color: '#059669', fontWeight: 700 }}>
                  Sales Executive: {resolvedAssignment.assignedExecutive}
                </span>
                {resolvedAssignment.assignedManager && resolvedAssignment.assignedManager !== 'None' && (
                  <span style={{ color: '#64748b', fontWeight: 600 }}>
                    • Supervising Mgr: {resolvedAssignment.assignedManager}
                  </span>
                )}
              </div>
            </div>
          )}
        </div>

        {/* ── Sticky Action Buttons Footer ──────────────────── */}
        <div
          style={{
            position: 'sticky',
            bottom: -18,
            backgroundColor: '#ffffff',
            padding: '12px 0 4px',
            borderTop: '1px solid #e2e8f0',
            display: 'flex',
            justifyContent: 'flex-end',
            alignItems: 'center',
            gap: 12,
            zIndex: 10
          }}
        >
          <button
            type="button"
            onClick={onClose}
            style={{
              padding: '9px 20px',
              borderRadius: 8,
              border: '1.5px solid #cbd5e1',
              backgroundColor: '#ffffff',
              fontSize: 13,
              fontWeight: 600,
              color: '#475569',
              cursor: 'pointer',
              transition: 'all 0.15s ease'
            }}
            onMouseEnter={e => { e.currentTarget.style.backgroundColor = '#f8fafc'; e.currentTarget.style.borderColor = '#94a3b8'; }}
            onMouseLeave={e => { e.currentTarget.style.backgroundColor = '#ffffff'; e.currentTarget.style.borderColor = '#cbd5e1'; }}
          >
            Cancel
          </button>

          <button
            type="submit"
            disabled={isSubmitting}
            style={{
              padding: '9px 26px',
              borderRadius: 8,
              border: 'none',
              backgroundColor: '#2E6FA0',
              color: '#ffffff',
              fontSize: 13,
              fontWeight: 700,
              cursor: isSubmitting ? 'not-allowed' : 'pointer',
              boxShadow: '0 2px 8px rgba(46,111,160,0.30)',
              display: 'inline-flex',
              alignItems: 'center',
              gap: 7,
              opacity: isSubmitting ? 0.7 : 1,
              transition: 'all 0.15s ease'
            }}
            onMouseEnter={e => { if (!isSubmitting) e.currentTarget.style.backgroundColor = '#235982'; }}
            onMouseLeave={e => { if (!isSubmitting) e.currentTarget.style.backgroundColor = '#2E6FA0'; }}
          >
            {isSubmitting ? (
              <RefreshCw size={14} className="spin-anim" />
            ) : (
              <Save size={15} />
            )}
            <span>{isSubmitting ? 'Saving Changes...' : 'Save Changes'}</span>
          </button>
        </div>

      </form>
    </CrmModal>
  );
};

export default EditLeadModal;
