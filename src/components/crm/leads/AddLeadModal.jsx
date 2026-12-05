import React, { useState, useEffect, useCallback, useMemo, useRef } from 'react';
import { CrmModal } from '../common/CrmModal.jsx';
import { useCrm } from '../../../context/CrmContext.jsx';
import {
  Building2, Phone, Mail, MapPin, UserCheck,
  Check, RefreshCw, ChevronDown, Plus, Trash2,
  Globe, Tag, Search, Edit3, CheckCircle2, AlertCircle, X
} from 'lucide-react';
import { cityApi } from '../../../api/cityApi.js';

const DEFAULT_CITIES = [
  { cityName: 'Ahmedabad', state: 'Gujarat' },
  { cityName: 'Surat', state: 'Gujarat' },
  { cityName: 'Vadodara', state: 'Gujarat' },
  { cityName: 'Rajkot', state: 'Gujarat' },
  { cityName: 'Gandhinagar', state: 'Gujarat' },
  { cityName: 'Mumbai', state: 'Maharashtra' },
  { cityName: 'Pune', state: 'Maharashtra' },
  { cityName: 'Delhi', state: 'Delhi' },
  { cityName: 'Bengaluru', state: 'Karnataka' }
];

export const AddLeadModal = ({ isOpen, onClose, editLead = null }) => {
  const { areas = [], fetchAreas, addLead, updateLead, resolveAreaAssignment, addToast } = useCrm();

  const [form, setForm] = useState({
    company: '',
    city: 'Ahmedabad',
    area: '',
    productRequirement: '',
    source: 'Manual Entry',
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
  const [cities, setCities] = useState(DEFAULT_CITIES);
  const [isManualArea, setIsManualArea] = useState(false);
  const citiesFetchedRef = useRef(false);

  // Prefill form when editing an existing lead
  useEffect(() => {
    if (!isOpen) return;
    if (editLead) {
      const areaName = typeof editLead.area === 'object'
        ? (editLead.area?.area_name || editLead.area?.areaName || '')
        : (editLead.areaName || editLead.area || '');
      setForm({
        company: editLead.companyName || editLead.company || '',
        city: editLead.city || 'Ahmedabad',
        area: areaName,
        productRequirement: editLead.productRequirement || editLead.requirement || '',
        source: editLead.source || 'Manual Entry',
        sourceDetails: editLead.sourceDetails || '',
        priority: editLead.priority || 'Medium',
        latitude: String(editLead.latitude || '23.022505'),
        longitude: String(editLead.longitude || '72.571362')
      });
      if (Array.isArray(editLead.contactPersons) && editLead.contactPersons.length > 0) {
        setContactPersons(editLead.contactPersons.map((cp, idx) => ({
          name: cp.name || '',
          designation: cp.designation || 'Director / Owner',
          mobile: cp.mobile || '',
          email: cp.email || '',
          isPrimary: cp.isPrimary ?? idx === 0
        })));
      } else {
        setContactPersons([{
          name: editLead.contactPerson || editLead.contactPerson1 || '',
          designation: 'Director / Owner',
          mobile: editLead.mobile || editLead.phone || '',
          email: editLead.email || '',
          isPrimary: true
        }]);
      }
    }
  }, [isOpen, editLead]);

  // Sync latest live areas, cities from City Master on modal open
  useEffect(() => {
    if (!isOpen) return;

    fetchAreas?.();

    // Fetch from City Master once per session or background refresh
    if (!citiesFetchedRef.current) {
      cityApi.getCities({ all: 'true' })
        .then(res => {
          const data = Array.isArray(res?.data) ? res.data : (Array.isArray(res) ? res : []);
          if (data.length > 0) {
            setCities(data);
            citiesFetchedRef.current = true;
            // Default city if form.city empty
            setForm(prev => prev.city ? prev : { ...prev, city: data[0].cityName || data[0].name });
          }
        })
        .catch(() => { });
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



  // Set default area when areas list loads
  useEffect(() => {
    if (editLead) return;
    if (cityAreas.length > 0 && !isManualArea) {
      setForm(prev => {
        const areaExists = cityAreas.some(a => (a.area_name || a.areaName || a.name) === prev.area);
        if (!prev.area || !areaExists) {
          const first = cityAreas[0];
          const firstAreaName = first.area_name || first.areaName || first.name;
          return {
            ...prev,
            area: firstAreaName,
            city: first.city || prev.city
          };
        }
        return prev;
      });
    }
  }, [cityAreas, isManualArea]);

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

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.company.trim()) {
      addToast('Company / Customer Name is mandatory.', 'error');
      return;
    }

    if (!form.city.trim()) {
      addToast('City is mandatory. Please select a city from master.', 'error');
      return;
    }

    if (!form.area.trim()) {
      addToast('Territory Area is mandatory.', 'error');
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
        designation: c.designation.trim() || 'Director / Owner',
        mobile: c.mobile.trim() || primaryContact.mobile.trim(),
        email: (c.email && /^\w+([.-]?\w+)*@\w+([.-]?\w+)*(\.\w{2,3})+$/.test(c.email.trim())) ? c.email.trim().toLowerCase() : '',
        isPrimary: Boolean(c.isPrimary)
      }));

    const cleanCompany = form.company.trim();

    const payload = {
      company: cleanCompany,
      companyName: cleanCompany,
      contactPersons: cleanContacts,
      contactPerson: primaryContact.name.trim(),
      contactPerson1: primaryContact.name.trim(),
      mobile: primaryContact.mobile.trim(),
      phone: primaryContact.mobile.trim(),
      email: primaryContact.email.trim(),
      city: form.city.trim() || 'Ahmedabad',
      area: form.area.trim(),
      productRequirement: form.productRequirement.trim(),
      requirement: form.productRequirement.trim(),
      source: form.source || 'Manual Entry',
      sourceDetails: form.sourceDetails?.trim() || '',
      priority: form.priority || 'Medium',
      latitude: Number(form.latitude) || 23.022505,
      longitude: Number(form.longitude) || 72.571362
    };

    try {
      // 1. Create Lead in CRM system
      addLead({
        company: cleanCompany,
        companyName: cleanCompany,
        contactPersons: cleanContacts,
        contactPerson: primaryContact.name.trim(),
        contactPerson1: primaryContact.name.trim(),
        mobile: primaryContact.mobile.trim(),
        phone: primaryContact.mobile.trim(),
        email: primaryContact.email.trim(),
        city: form.city.trim() || 'Ahmedabad',
        area: form.area.trim(),
        productRequirement: form.productRequirement.trim(),
        requirement: form.productRequirement.trim(),
        source: form.source || 'Manual Entry',
        sourceDetails: form.sourceDetails?.trim() || '',
        priority: form.priority || 'Medium',
        latitude: Number(form.latitude) || 23.022505,
        longitude: Number(form.longitude) || 72.571362
      });
      if (editLead) {
        await updateLead(editLead._id || editLead.id, payload);
      } else {
        addLead(payload);
      }
    } catch (err) {
      console.warn('Background lead create error:', err);
      console.warn('Background lead save error:', err);
    }

    onClose();

    // Reset form
    const firstArea = areas[0];
    const defaultAreaName = firstArea?.area_name || firstArea?.areaName || firstArea?.name || '';
    setForm({
      company: '',
      city: firstArea?.city || 'Ahmedabad',
      area: defaultAreaName,
      productRequirement: '',
      source: 'Manual Entry',
      sourceDetails: '',
      priority: 'Medium',
      latitude: '23.022505',
      longitude: '72.571362'
    });
    setIsManualArea(false);
    setContactPersons([
      {
        name: '',
        designation: 'Director / Owner',
        mobile: '',
        email: '',
        isPrimary: true
      }
    ]);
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
    transition: 'border-color 0.15s ease, box-shadow 0.15s ease'
  };

  const selectStyle = {
    width: '100%',
    padding: '8px 36px 8px 12px',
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
    transition: 'border-color 0.15s ease, box-shadow 0.15s ease'
  };

  const labelStyle = {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    fontSize: 12,
    fontWeight: 700,
    color: '#334155',
    marginBottom: 4
  };

  return (
    <CrmModal isOpen={isOpen} onClose={onClose} title="" maxWidth={680}>
      <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>

        {/* ── Modal Header ──────────────────────────────────── */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, borderBottom: '1px solid #f1f5f9', paddingBottom: 10 }}>
          <div
            style={{
              width: 36,
              height: 36,
              borderRadius: 9,
              backgroundColor: '#edf5fb',
              color: '#2E6FA0',
              border: '1px solid #c0d8ec',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              flexShrink: 0
            }}
          >
            <Building2 size={19} strokeWidth={2.4} />
          </div>
          <div>
            <h2 style={{ margin: 0, fontSize: 17, fontWeight: 800, color: '#0f172a', letterSpacing: '-0.02em' }}>
              Create New Lead
              {editLead ? 'Edit Lead' : 'Create New Lead'}
            </h2>
            <p style={{ margin: '1px 0 0', fontSize: 12, color: '#64748b' }}>
              Add new lead with City Master and Territory mapping.
              {editLead ? 'Update lead details with City Master and Territory mapping.' : 'Add new lead with City Master and Territory mapping.'}
            </p>
          </div>
        </div>

        {/* ── Company / Customer Name ── */}
        <div>
          <label style={{ display: 'block', fontSize: 12, fontWeight: 700, color: '#334155', marginBottom: 4 }}>
            Company / Customer Name <span style={{ color: '#dc2626' }}>*</span>
          </label>
          <div style={{ position: 'relative' }}>
            <Building2 size={16} color="#94a3b8" style={{ position: 'absolute', left: 11, top: '50%', transform: 'translateY(-50%)' }} />
            <input
              type="text"
              required
              placeholder="e.g. Acme Precision Tools Pvt Ltd"
              value={form.company}
              onChange={e => setForm({ ...form, company: e.target.value })}
              style={{
                ...inputStyle,
                paddingLeft: 34
              }}
            />
          </div>
        </div>

        {/* ── Multiple Contact Persons Section ──────────────── */}
        <div style={{ padding: '12px 14px', backgroundColor: '#f8fafc', borderRadius: 10, border: '1px solid #e2e8f0', display: 'flex', flexDirection: 'column', gap: 10 }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 8 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 13, fontWeight: 700, color: '#0f172a' }}>
              <UserCheck size={16} color="#2E6FA0" />
              <span>Contact Persons ({contactPersons.length})</span>
            </div>

            <button
              type="button"
              onClick={handleAddContact}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: 5,
                padding: '5px 11px',
                borderRadius: 7,
                backgroundColor: '#edf5fb',
                color: '#2E6FA0',
                border: '1px solid #c0d8ec',
                fontSize: 12,
                fontWeight: 700,
                cursor: 'pointer',
                transition: 'all 0.15s ease'
              }}
              onMouseEnter={e => { e.currentTarget.style.backgroundColor = '#deeaf4'; }}
              onMouseLeave={e => { e.currentTarget.style.backgroundColor = '#edf5fb'; }}
            >
              <Plus size={13} strokeWidth={2.5} />
              <span>Add Another Contact</span>
            </button>
          </div>

          {contactPersons.map((contact, idx) => (
            <div
              key={idx}
              style={{
                padding: '10px 12px',
                backgroundColor: '#ffffff',
                borderRadius: 8,
                border: contact.isPrimary ? '1.5px solid #2E6FA0' : '1px solid #cbd5e1',
                boxShadow: contact.isPrimary ? '0 2px 6px rgba(46,111,160,0.08)' : 'none',
                display: 'flex',
                flexDirection: 'column',
                gap: 8
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 7 }}>
                  <span style={{ fontSize: 12, fontWeight: 700, color: '#334155' }}>
                    Contact #{idx + 1}
                  </span>
                  {contact.isPrimary ? (
                    <span style={{ fontSize: 11, fontWeight: 700, backgroundColor: '#ecfdf5', color: '#059669', border: '1px solid #a7f3d0', padding: '1px 8px', borderRadius: 5 }}>
                      ★ Primary Contact
                    </span>
                  ) : (
                    <button
                      type="button"
                      onClick={() => handleSetPrimary(idx)}
                      style={{
                        background: 'none',
                        border: 'none',
                        color: '#2E6FA0',
                        fontSize: 11.5,
                        fontWeight: 600,
                        cursor: 'pointer',
                        textDecoration: 'underline',
                        padding: 0
                      }}
                    >
                      Set as Primary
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
                      padding: 3,
                      display: 'flex',
                      alignItems: 'center',
                      borderRadius: 4
                    }}
                    title="Remove Contact Person"
                  >
                    <Trash2 size={14} />
                  </button>
                )}
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1.2fr 1fr', gap: 8 }}>
                <div>
                  <input
                    type="text"
                    required={idx === 0 || contact.isPrimary}
                    placeholder="Full Name *"
                    value={contact.name}
                    onChange={e => handleContactChange(idx, 'name', e.target.value)}
                    style={{ ...inputStyle, padding: '7px 10px', fontSize: 12.5 }}
                  />
                </div>
                <div>
                  <input
                    type="text"
                    placeholder="Designation (e.g. Purchase Head)"
                    value={contact.designation}
                    onChange={e => handleContactChange(idx, 'designation', e.target.value)}
                    style={{ ...inputStyle, padding: '7px 10px', fontSize: 12.5 }}
                  />
                </div>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1.2fr', gap: 8 }}>
                <div>
                  <input
                    type="tel"
                    inputMode="numeric"
                    maxLength={10}
                    pattern="\d{10}"
                    required={idx === 0 || contact.isPrimary}
                    placeholder="10-digit Mobile / WhatsApp *"
                    value={contact.mobile}
                    onChange={e => handleContactChange(idx, 'mobile', e.target.value.replace(/\D/g, '').slice(0, 10))}
                    style={{ ...inputStyle, padding: '7px 10px', fontSize: 12.5 }}
                  />
                </div>
                <div>
                  <input
                    type="email"
                    placeholder="Email Address"
                    value={contact.email}
                    onChange={e => handleContactChange(idx, 'email', e.target.value)}
                    style={{ ...inputStyle, padding: '7px 10px', fontSize: 12.5 }}
                  />
                </div>
              </div>
            </div>
          ))}
        </div>

        {/* ── City (Based on City Master) & Territory Area (City-based or Manual) ── */}
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1.2fr', gap: 10 }}>
          {/* City Selection from City Master */}
          <div>
            <label style={labelStyle}>
              <span>City (Master) <span style={{ color: '#dc2626' }}>*</span></span>
            </label>
            <div style={{ position: 'relative', display: 'flex', alignItems: 'center' }}>
              <select
                required
                value={form.city}
                onChange={e => handleCityChange(e.target.value)}
                style={selectStyle}
              >
                <option value="">-- Select City from Master --</option>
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
                <ChevronDown size={16} />
              </div>
            </div>
          </div>

          {/* Territory Area: Based on City OR Manual Entry */}
          <div>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 4 }}>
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
                {isManualArea ? '← Select from City List' : '+ Enter Manual Area'}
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
                  Custom / manual territory area enabled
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
                        setForm(prev => ({ ...prev, area: selArea }));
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
                    <ChevronDown size={16} />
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
        </div>

        {/* ── Territory Auto-Assignment Banner ──────────────── */}
        {resolvedAssignment && form.area && (
          <div
            style={{
              padding: '8px 12px',
              backgroundColor: '#f8fafc',
              borderRadius: 7,
              border: '1px solid #e2e8f0',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              fontSize: 11.5,
              flexWrap: 'wrap',
              gap: 6
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: 6, color: '#475569' }}>
              <UserCheck size={14} color="#2E6FA0" />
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

        {/* ── Product Requirement ───────────────────────────── */}
        <div>
          <label style={labelStyle}>
            <span>Product Requirement <span style={{ color: '#dc2626' }}>*</span></span>
          </label>
          <input
            type="text"
            required
            placeholder="e.g. CNC Milling Spindles & Precision Fittings"
            value={form.productRequirement}
            onChange={e => setForm({ ...form, productRequirement: e.target.value })}
            style={inputStyle}
          />
        </div>

        {/* ── Lead Source ──────────────── */}
        <div>
          <label style={labelStyle}>
            <span style={{ display: 'flex', alignItems: 'center', gap: 5 }}>
              <Globe size={13} color="#2E6FA0" />
              <span>Lead Source <span style={{ color: '#dc2626' }}>*</span></span>
            </span>
          </label>
          <div style={{ position: 'relative', display: 'flex', alignItems: 'center' }}>
            <select
              value={form.source}
              onChange={e => setForm({ ...form, source: e.target.value })}
              style={selectStyle}
            >
              <option value="Manual Entry">Manually</option>
              <option value="Website">Website</option>
              <option value="IndiaMART">IndiaMART</option>
              <option value="Referral">Referral</option>
              <option value="Cold Call">Cold Call</option>
              <option value="LinkedIn">LinkedIn</option>
              <option value="Exhibition">Trade Expo / Exhibition</option>
              <option value="WhatsApp">WhatsApp</option>
              <option value="Direct Visit">Direct Visit</option>
            </select>
            <div style={{ position: 'absolute', right: 12, pointerEvents: 'none', color: '#64748b', display: 'flex', alignItems: 'center' }}>
              <ChevronDown size={16} />
            </div>
          </div>
        </div>

        {/* ── Action Buttons Footer ─────────────────────────── */}
        <div style={{ display: 'flex', justifyContent: 'flex-end', alignItems: 'center', gap: 10, marginTop: 4, paddingTop: 10, borderTop: '1px solid #f1f5f9' }}>
          <button
            type="button"
            onClick={onClose}
            style={{
              padding: '8px 18px',
              borderRadius: 8,
              border: '1px solid #cbd5e1',
              backgroundColor: '#ffffff',
              fontSize: 13,
              fontWeight: 600,
              color: '#475569',
              cursor: 'pointer',
              transition: 'all 0.15s ease'
            }}
          >
            Cancel
          </button>

          <button
            type="submit"
            disabled={isSubmitting}
            style={{
              padding: '8px 24px',
              borderRadius: 8,
              border: 'none',
              backgroundColor: '#2E6FA0',
              color: '#ffffff',
              fontSize: 13,
              fontWeight: 700,
              cursor: isSubmitting ? 'not-allowed' : 'pointer',
              boxShadow: '0 2px 8px rgba(46,111,160,0.28)',
              display: 'inline-flex',
              alignItems: 'center',
              gap: 6,
              opacity: isSubmitting ? 0.7 : 1,
              transition: 'all 0.15s ease'
            }}
          >
            <Check size={14} strokeWidth={2.4} />
            <span>{isSubmitting ? 'Registering...' : 'Register Lead'}</span>
            <span>{isSubmitting ? (editLead ? 'Saving...' : 'Registering...') : (editLead ? 'Save Changes' : 'Register Lead')}</span>
          </button>
        </div>

      </form>
    </CrmModal>
  );
};

export default AddLeadModal;