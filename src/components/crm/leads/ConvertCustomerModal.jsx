import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { CrmModal } from '../common/CrmModal.jsx';
import { useCrm } from '../../../context/CrmContext.jsx';
import {
  Building2, Users, MapPin, Tag, Sliders,
  CheckCircle2, Plus, Trash2, ArrowRight,
  ExternalLink, Loader2
} from 'lucide-react';

const CATEGORIES = [
  'Corporate',
  'OEM',
  'Dealer',
  'Distributor',
  'Direct SME',
  'Retail',
  'Wholesale',
  'Government',
  'Other'
];

const PAYMENT_TERMS = [
  'Net 30',
  'Net 15',
  'Advance',
  'Immediate',
  'Net 45',
  'Net 60'
];

export const ConvertCustomerModal = ({ isOpen, onClose, lead }) => {
  const navigate = useNavigate();
  const { convertLead, addToast } = useCrm();

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [convertedResult, setConvertedResult] = useState(null);

  const [form, setForm] = useState({
    companyName: '',
    customerName: '',
    niltoneCode: '',
    category: 'Corporate',
    paymentTerms: 'Net 30',
    status: 'Active',
    contactPersons: [
      { name: '', mobile: '', email: '', designation: '', isPrimary: true }
    ],
    billingAddress: {
      addressLine1: '',
      addressLine2: '',
      city: 'Ahmedabad',
      state: 'Gujarat',
      country: 'India',
      pincode: ''
    },
    deliveryAddress: {
      sameAsBilling: true,
      addressLine1: '',
      city: 'Ahmedabad',
      state: 'Gujarat',
      country: 'India',
      pincode: ''
    },
    gstDetails: {
      gstNumber: '',
      panNumber: ''
    },
    technicalRequirements: '',
    qcRequirements: '',
    customerRequirements: '',
    specialInstructions: ''
  });

  useEffect(() => {
    if (isOpen && lead) {
      setConvertedResult(null);

      // Pre-fill Contact Persons (Multi-contact support)
      let initialContacts = [];
      if (Array.isArray(lead.contactPersons) && lead.contactPersons.length > 0) {
        initialContacts = lead.contactPersons.map((c, idx) => ({
          name: c.name || c.contactPerson || c.contact_person || '',
          mobile: c.mobile || c.phone || c.mobile_number || '',
          email: c.email || '',
          designation: c.designation || (idx === 0 ? 'Primary Contact' : 'Key Contact'),
          isPrimary: Boolean(c.isPrimary !== undefined ? c.isPrimary : idx === 0)
        }));
      } else {
        const pName = lead.contactPerson1 || lead.contactPerson || lead.contact_person || lead.name || '';
        const pMobile = lead.mobile || lead.phone || lead.mobile_number || '';
        const pEmail = lead.email || '';
        const pDesignation = lead.designation || 'Primary Contact';

        initialContacts.push({
          name: pName,
          mobile: pMobile,
          email: pEmail,
          designation: pDesignation,
          isPrimary: true
        });

        if (lead.contactPerson2 || lead.mobile2 || lead.email2) {
          initialContacts.push({
            name: lead.contactPerson2 || '',
            mobile: lead.mobile2 || '',
            email: lead.email2 || '',
            designation: lead.designation2 || 'Technical / Commercial Contact',
            isPrimary: false
          });
        }
      }

      if (initialContacts.length === 0) {
        initialContacts = [{ name: '', mobile: '', email: '', designation: '', isPrimary: true }];
      }

      const compName = lead.company || lead.companyName || '';
      const cName = lead.tradeName || lead.customerName || compName;
      const addr = lead.addressLine1 || lead.address || (typeof lead.area === 'object' ? (lead.area?.area_name || lead.area?.name) : lead.area) || lead.areaName || '';
      const cty = lead.city || 'Ahmedabad';
      const st = lead.state || 'Gujarat';
      const cntry = lead.country || 'India';
      const pin = lead.pincode || '';
      const gst = (lead.gstNumber || lead.gstDetails?.gstNumber || '').toUpperCase().trim();
      const pan = (lead.panNumber || lead.gstDetails?.panNumber || (gst.length >= 12 ? gst.substring(2, 12) : '')).toUpperCase().trim();
      const reqs = lead.productRequirement || lead.requirement || lead.remarks || '';

      setForm({
        companyName: compName,
        customerName: cName,
        niltoneCode: lead.niltoneCode || '',
        category: lead.category || 'Corporate',
        paymentTerms: lead.paymentTerms || 'Net 30',
        status: 'Active',
        contactPersons: initialContacts,
        billingAddress: {
          addressLine1: addr,
          addressLine2: lead.addressLine2 || '',
          city: cty,
          state: st,
          country: cntry,
          pincode: pin
        },
        deliveryAddress: {
          sameAsBilling: true,
          addressLine1: addr,
          city: cty,
          state: st,
          country: cntry,
          pincode: pin
        },
        gstDetails: {
          gstNumber: gst,
          panNumber: pan
        },
        technicalRequirements: lead.technicalRequirements || '',
        qcRequirements: lead.qcRequirements || '',
        customerRequirements: reqs,
        specialInstructions: lead.specialInstructions || ''
      });
    }
  }, [isOpen, lead]);

  if (!isOpen || !lead) return null;

  const handleContactChange = (index, field, value) => {
    setForm(prev => {
      const updated = [...prev.contactPersons];
      if (field === 'isPrimary' && value === true) {
        return {
          ...prev,
          contactPersons: updated.map((c, i) => ({ ...c, isPrimary: i === index }))
        };
      }
      updated[index] = { ...updated[index], [field]: value };
      return { ...prev, contactPersons: updated };
    });
  };

  const handleAddContact = () => {
    setForm(prev => ({
      ...prev,
      contactPersons: [
        ...prev.contactPersons,
        { name: '', mobile: '', email: '', designation: '', isPrimary: false }
      ]
    }));
  };

  const handleRemoveContact = (index) => {
    if (form.contactPersons.length <= 1) return;
    setForm(prev => {
      const filtered = prev.contactPersons.filter((_, i) => i !== index);
      if (!filtered.some(c => c.isPrimary) && filtered.length > 0) {
        filtered[0].isPrimary = true;
      }
      return { ...prev, contactPersons: filtered };
    });
  };

  const handleGstChange = (val) => {
    const clean = val.toUpperCase().trim();
    setForm(prev => {
      let pan = prev.gstDetails.panNumber;
      if (!pan && clean.length === 15) {
        pan = clean.substring(2, 12);
      }
      return {
        ...prev,
        gstDetails: {
          ...prev.gstDetails,
          gstNumber: clean,
          panNumber: pan
        }
      };
    });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!form.companyName.trim()) {
      addToast('Company Name is required', 'warning');
      return;
    }

    if (!form.billingAddress.city.trim()) {
      addToast('Billing City is required', 'warning');
      return;
    }

    // Validate Contact Persons
    const validContacts = form.contactPersons.filter(c => c.name.trim() || c.mobile.trim());
    if (validContacts.length === 0) {
      addToast('Please provide at least one Contact Person (Name and Mobile)', 'warning');
      return;
    }

    for (let i = 0; i < validContacts.length; i++) {
      const c = validContacts[i];
      if (!c.name.trim()) {
        addToast(`Contact #${i + 1} requires a valid Name`, 'warning');
        return;
      }
      if (!c.mobile.trim()) {
        addToast(`Contact "${c.name}" requires a valid Mobile number`, 'warning');
        return;
      }
    }

    // Validate GST format if provided (15 alphanumeric characters)
    const cleanGst = form.gstDetails.gstNumber.trim().toUpperCase();
    if (cleanGst) {
      if (cleanGst.length !== 15) {
        addToast(`GST Number must be exactly 15 characters long (currently ${cleanGst.length} digits).`, 'error');
        return;
      }
      if (!/^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z]{1}[1-9A-Z]{1}Z[0-9A-Z]{1}$/.test(cleanGst)) {
        addToast(`Invalid GST Number format: '${cleanGst}'. Standard 15-character Indian format required (e.g. 24AAAAA0000A1Z5)`, 'error');
        return;
      }
    }

    let pan = form.gstDetails.panNumber.trim().toUpperCase();
    if (!pan && cleanGst.length === 15) {
      pan = cleanGst.substring(2, 12);
    }

    setIsSubmitting(true);
    try {
      const payload = {
        companyName: form.companyName.trim(),
        customerName: (form.customerName || form.companyName).trim(),
        category: form.category,
        paymentTerms: form.paymentTerms,
        status: form.status,
        contactPersons: validContacts.map((c, idx) => ({
          name: c.name.trim(),
          mobile: c.mobile.trim(),
          email: c.email ? c.email.trim().toLowerCase() : '',
          designation: c.designation ? c.designation.trim() : (idx === 0 ? 'Primary Contact' : 'Key Contact'),
          isPrimary: idx === 0 ? true : Boolean(c.isPrimary)
        })),
        billingAddress: {
          addressLine1: form.billingAddress.addressLine1.trim(),
          addressLine2: form.billingAddress.addressLine2.trim(),
          city: form.billingAddress.city.trim(),
          state: form.billingAddress.state.trim() || 'Gujarat',
          country: form.billingAddress.country.trim() || 'India',
          pincode: form.billingAddress.pincode.trim()
        },
        deliveryAddress: {
          sameAsBilling: Boolean(form.deliveryAddress.sameAsBilling),
          addressLine1: form.deliveryAddress.sameAsBilling ? form.billingAddress.addressLine1.trim() : form.deliveryAddress.addressLine1.trim(),
          addressLine2: form.deliveryAddress.sameAsBilling ? form.billingAddress.addressLine2.trim() : form.deliveryAddress.addressLine2.trim(),
          city: form.deliveryAddress.sameAsBilling ? form.billingAddress.city.trim() : form.deliveryAddress.city.trim(),
          state: form.deliveryAddress.sameAsBilling ? (form.billingAddress.state.trim() || 'Gujarat') : (form.deliveryAddress.state.trim() || 'Gujarat'),
          country: 'India',
          pincode: form.deliveryAddress.sameAsBilling ? form.billingAddress.pincode.trim() : form.deliveryAddress.pincode.trim()
        },
        gstDetails: {
          gstNumber: cleanGst,
          panNumber: pan,
          legalName: form.companyName.trim(),
          tradeName: (form.customerName || form.companyName).trim(),
          gstStatus: cleanGst ? 'Active' : 'Unregistered',
          registeredState: form.billingAddress.state.trim() || 'Gujarat'
        },
        technicalRequirements: form.technicalRequirements.trim(),
        qcRequirements: form.qcRequirements.trim(),
        customerRequirements: form.customerRequirements.trim(),
        specialInstructions: form.specialInstructions.trim()
      };

      if (form.niltoneCode.trim()) {
        payload.niltoneCode = form.niltoneCode.trim().toUpperCase();
      }

      const res = await convertLead(lead._id || lead.id, payload);

      if (res?.success || res?.data) {
        setConvertedResult(res.data || { customerCode: 'CUST-GENERATED', companyName: form.companyName });
      }
    } catch (err) {
      console.error('Convert lead error:', err);
    } finally {
      setIsSubmitting(false);
    }
  };

  const inputStyle = {
    width: '100%',
    padding: '7px 11px',
    borderRadius: 7,
    border: '1.5px solid #cbd5e1',
    fontSize: 12.5,
    color: '#0f172a',
    outline: 'none',
    boxSizing: 'border-box',
    backgroundColor: '#ffffff'
  };

  const labelStyle = {
    display: 'block',
    fontSize: 11.5,
    fontWeight: 700,
    color: '#475569',
    marginBottom: 4
  };

  const sectionHeaderStyle = {
    display: 'flex',
    alignItems: 'center',
    gap: 6,
    fontSize: 12,
    fontWeight: 800,
    color: '#1e293b',
    textTransform: 'uppercase',
    letterSpacing: '0.04em',
    marginBottom: 8,
    borderBottom: '1px solid #f1f5f9',
    paddingBottom: 4
  };

  return (
    <CrmModal
      isOpen={isOpen}
      onClose={onClose}
      title={`Convert Lead to Customer Master (${lead.company || lead.companyName})`}
      maxWidth={780}
    >
      {/* SUCCESS SCREEN AFTER CONVERSION */}
      {convertedResult ? (
        <div style={{ padding: '24px 12px', display: 'flex', flexDirection: 'column', alignItems: 'center', textAlign: 'center', gap: 16 }}>
          <div style={{
            width: 58,
            height: 58,
            borderRadius: '50%',
            backgroundColor: '#dcfce7',
            color: '#16a34a',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            boxShadow: '0 4px 12px rgba(22, 163, 74, 0.2)'
          }}>
            <CheckCircle2 size={34} />
          </div>

          <div>
            <h3 style={{ margin: 0, fontSize: 18, fontWeight: 800, color: '#0f172a' }}>
              Lead Successfully Converted!
            </h3>
            <p style={{ margin: '6px 0 0', fontSize: 13, color: '#64748b' }}>
              <strong>{form.companyName}</strong> has been officially registered into Customer Master.
            </p>
          </div>

          <div style={{
            display: 'flex',
            alignItems: 'center',
            gap: 12,
            backgroundColor: '#f8fafc',
            border: '1px solid #e2e8f0',
            borderRadius: 10,
            padding: '12px 20px',
            marginTop: 4
          }}>
            <div>
              <div style={{ fontSize: 11, color: '#64748b', fontWeight: 600, textTransform: 'uppercase' }}>Assigned Customer Code</div>
              <div style={{ fontSize: 18, fontWeight: 800, color: '#2E6FA0', fontFamily: 'monospace' }}>
                {convertedResult.customerCode || 'CUST-REGISTERED'}
              </div>
            </div>
            {convertedResult.niltoneCode && (
              <div style={{ borderLeft: '1px solid #cbd5e1', paddingLeft: 12 }}>
                <div style={{ fontSize: 11, color: '#64748b', fontWeight: 600, textTransform: 'uppercase' }}>ERP Niltone Code</div>
                <div style={{ fontSize: 18, fontWeight: 800, color: '#059669', fontFamily: 'monospace' }}>
                  {convertedResult.niltoneCode}
                </div>
              </div>
            )}
          </div>

          <div style={{ display: 'flex', gap: 10, marginTop: 12 }}>
            <button
              type="button"
              onClick={() => {
                onClose();
                navigate('/crm/customers');
              }}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: 6,
                padding: '9px 18px',
                borderRadius: 7,
                backgroundColor: '#2E6FA0',
                color: '#ffffff',
                border: 'none',
                fontWeight: 700,
                fontSize: 13,
                cursor: 'pointer'
              }}
            >
              <span>Go to Customer Master</span>
              <ArrowRight size={14} />
            </button>
            <button
              type="button"
              onClick={onClose}
              style={{
                padding: '9px 18px',
                borderRadius: 7,
                backgroundColor: '#ffffff',
                color: '#475569',
                border: '1px solid #cbd5e1',
                fontWeight: 600,
                fontSize: 13,
                cursor: 'pointer'
              }}
            >
              Close
            </button>
          </div>
        </div>
      ) : (
        <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          {/* 1. Basic Company Information */}
          <div style={{ backgroundColor: '#ffffff', borderRadius: 8, border: '1px solid #e2e8f0', padding: '12px 14px' }}>
            <div style={sectionHeaderStyle}>
              <Building2 size={14} color="#2E6FA0" />
              <span>Company Identification</span>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
              <div>
                <label style={labelStyle}>Company Name <span style={{ color: '#dc2626' }}>*</span></label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Apex Industries Pvt Ltd"
                  value={form.companyName}
                  onChange={e => setForm(f => ({ ...f, companyName: e.target.value }))}
                  style={inputStyle}
                />
              </div>
              <div>
                <label style={labelStyle}>Customer Name / Trade Brand</label>
                <input
                  type="text"
                  placeholder="e.g. Apex"
                  value={form.customerName}
                  onChange={e => setForm(f => ({ ...f, customerName: e.target.value }))}
                  style={inputStyle}
                />
              </div>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10, marginTop: 10 }}>
              <div>
                <label style={labelStyle}>Category</label>
                <select
                  value={form.category}
                  onChange={e => setForm(f => ({ ...f, category: e.target.value }))}
                  style={inputStyle}
                >
                  {CATEGORIES.map(c => (
                    <option key={c} value={c}>{c}</option>
                  ))}
                </select>
              </div>
              <div>
                <label style={labelStyle}>Account Status</label>
                <select
                  value={form.status}
                  onChange={e => setForm(f => ({ ...f, status: e.target.value }))}
                  style={inputStyle}
                >
                  <option value="Active">Active</option>
                  <option value="Inactive">Inactive</option>
                </select>
              </div>
            </div>
          </div>

          {/* 2. Contact Persons (Multi-contact support) */}
          <div style={{ backgroundColor: '#ffffff', borderRadius: 8, border: '1px solid #e2e8f0', padding: '12px 14px' }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 8, borderBottom: '1px solid #f1f5f9', paddingBottom: 4 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 12, fontWeight: 800, color: '#1e293b', textTransform: 'uppercase' }}>
                <Users size={14} color="#059669" />
                <span>Contact Persons ({form.contactPersons.length})</span>
              </div>
              <button
                type="button"
                onClick={handleAddContact}
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 4,
                  padding: '4px 8px',
                  borderRadius: 6,
                  backgroundColor: '#edf5fb',
                  color: '#2E6FA0',
                  border: '1px solid #c0d8ec',
                  fontSize: 11.5,
                  fontWeight: 700,
                  cursor: 'pointer'
                }}
              >
                <Plus size={12} />
                <span>Add Contact Person</span>
              </button>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              {form.contactPersons.map((cp, idx) => (
                <div
                  key={idx}
                  style={{
                    padding: '10px 12px',
                    borderRadius: 7,
                    backgroundColor: '#f8fafc',
                    border: '1px solid #e2e8f0',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: 8
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                    <label style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 11.5, fontWeight: 700, color: '#334155', cursor: 'pointer' }}>
                      <input
                        type="radio"
                        name="primaryContactRadioModal"
                        checked={Boolean(cp.isPrimary)}
                        onChange={() => handleContactChange(idx, 'isPrimary', true)}
                      />
                      <span>Primary Contact</span>
                    </label>
                    {form.contactPersons.length > 1 && (
                      <button
                        type="button"
                        onClick={() => handleRemoveContact(idx)}
                        style={{
                          background: 'none',
                          border: 'none',
                          color: '#ef4444',
                          cursor: 'pointer',
                          padding: 2
                        }}
                        title="Remove contact"
                      >
                        <Trash2 size={13} />
                      </button>
                    )}
                  </div>

                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 8 }}>
                    <div>
                      <label style={{ ...labelStyle, fontSize: 11 }}>Name <span style={{ color: '#dc2626' }}>*</span></label>
                      <input
                        type="text"
                        required
                        placeholder="e.g. Rajesh Shah"
                        value={cp.name}
                        onChange={e => handleContactChange(idx, 'name', e.target.value)}
                        style={{ ...inputStyle, padding: '6px 9px', fontSize: 12 }}
                      />
                    </div>
                    <div>
                      <label style={{ ...labelStyle, fontSize: 11 }}>Mobile <span style={{ color: '#dc2626' }}>*</span></label>
                      <input
                        type="tel"
                        inputMode="numeric"
                        maxLength={10}
                        pattern="\d{10}"
                        required
                        placeholder="e.g. 9876543210"
                        value={cp.mobile}
                        onChange={e => handleContactChange(idx, 'mobile', e.target.value.replace(/\D/g, '').slice(0, 10))}
                        style={{ ...inputStyle, padding: '6px 9px', fontSize: 12 }}
                      />
                    </div>
                    <div>
                      <label style={{ ...labelStyle, fontSize: 11 }}>Email</label>
                      <input
                        type="email"
                        placeholder="rajesh@company.com"
                        value={cp.email}
                        onChange={e => handleContactChange(idx, 'email', e.target.value)}
                        style={{ ...inputStyle, padding: '6px 9px', fontSize: 12 }}
                      />
                    </div>
                    <div>
                      <label style={{ ...labelStyle, fontSize: 11 }}>Designation</label>
                      <input
                        type="text"
                        placeholder="Purchase Head"
                        value={cp.designation}
                        onChange={e => handleContactChange(idx, 'designation', e.target.value)}
                        style={{ ...inputStyle, padding: '6px 9px', fontSize: 12 }}
                      />
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* 3. Billing & Delivery Address */}
          <div style={{ backgroundColor: '#ffffff', borderRadius: 8, border: '1px solid #e2e8f0', padding: '12px 14px' }}>
            <div style={sectionHeaderStyle}>
              <MapPin size={14} color="#0284c7" />
              <span>Addresses & Logistics</span>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr', gap: 10 }}>
              <div>
                <label style={labelStyle}>Billing Address Line 1</label>
                <input
                  type="text"
                  placeholder="Plot 42, GIDC Estate"
                  value={form.billingAddress.addressLine1}
                  onChange={e => setForm(f => ({ ...f, billingAddress: { ...f.billingAddress, addressLine1: e.target.value } }))}
                  style={inputStyle}
                />
              </div>
              <div>
                <label style={labelStyle}>Pincode</label>
                <input
                  type="text"
                  placeholder="380015"
                  value={form.billingAddress.pincode}
                  onChange={e => setForm(f => ({ ...f, billingAddress: { ...f.billingAddress, pincode: e.target.value } }))}
                  style={inputStyle}
                />
              </div>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 10, marginTop: 8 }}>
              <div>
                <label style={labelStyle}>City <span style={{ color: '#dc2626' }}>*</span></label>
                <input
                  type="text"
                  required
                  placeholder="Ahmedabad"
                  value={form.billingAddress.city}
                  onChange={e => setForm(f => ({ ...f, billingAddress: { ...f.billingAddress, city: e.target.value } }))}
                  style={inputStyle}
                />
              </div>
              <div>
                <label style={labelStyle}>State</label>
                <input
                  type="text"
                  placeholder="Gujarat"
                  value={form.billingAddress.state}
                  onChange={e => setForm(f => ({ ...f, billingAddress: { ...f.billingAddress, state: e.target.value } }))}
                  style={inputStyle}
                />
              </div>
              <div>
                <label style={labelStyle}>Country</label>
                <input
                  type="text"
                  placeholder="India"
                  value={form.billingAddress.country}
                  onChange={e => setForm(f => ({ ...f, billingAddress: { ...f.billingAddress, country: e.target.value } }))}
                  style={inputStyle}
                />
              </div>
            </div>

            {/* Delivery Address Toggle */}
            <div style={{ marginTop: 10, paddingTop: 8, borderTop: '1px solid #f1f5f9' }}>
              <label style={{ display: 'inline-flex', alignItems: 'center', gap: 6, fontSize: 12, fontWeight: 700, color: '#334155', cursor: 'pointer' }}>
                <input
                  type="checkbox"
                  checked={Boolean(form.deliveryAddress.sameAsBilling)}
                  onChange={e => setForm(f => ({ ...f, deliveryAddress: { ...f.deliveryAddress, sameAsBilling: e.target.checked } }))}
                />
                <span>Delivery address is identical to Billing address</span>
              </label>

              {!form.deliveryAddress.sameAsBilling && (
                <div style={{ marginTop: 8, padding: '10px 12px', borderRadius: 6, backgroundColor: '#f8fafc', border: '1px solid #e2e8f0', display: 'flex', flexDirection: 'column', gap: 8 }}>
                  <div style={{ fontSize: 11, fontWeight: 700, color: '#059669', textTransform: 'uppercase' }}>Separate Delivery Plant Address</div>
                  <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr', gap: 8 }}>
                    <input
                      type="text"
                      placeholder="Delivery Plant Address Line"
                      value={form.deliveryAddress.addressLine1}
                      onChange={e => setForm(f => ({ ...f, deliveryAddress: { ...f.deliveryAddress, addressLine1: e.target.value } }))}
                      style={{ ...inputStyle, padding: '6px 9px', fontSize: 12 }}
                    />
                    <input
                      type="text"
                      placeholder="Delivery Pincode"
                      value={form.deliveryAddress.pincode}
                      onChange={e => setForm(f => ({ ...f, deliveryAddress: { ...f.deliveryAddress, pincode: e.target.value } }))}
                      style={{ ...inputStyle, padding: '6px 9px', fontSize: 12 }}
                    />
                  </div>
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
                    <input
                      type="text"
                      placeholder="Delivery City"
                      value={form.deliveryAddress.city}
                      onChange={e => setForm(f => ({ ...f, deliveryAddress: { ...f.deliveryAddress, city: e.target.value } }))}
                      style={{ ...inputStyle, padding: '6px 9px', fontSize: 12 }}
                    />
                    <input
                      type="text"
                      placeholder="Delivery State"
                      value={form.deliveryAddress.state}
                      onChange={e => setForm(f => ({ ...f, deliveryAddress: { ...f.deliveryAddress, state: e.target.value } }))}
                      style={{ ...inputStyle, padding: '6px 9px', fontSize: 12 }}
                    />
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* 4. GST & Statutory Info */}
          <div style={{ backgroundColor: '#ffffff', borderRadius: 8, border: '1px solid #e2e8f0', padding: '12px 14px' }}>
            <div style={sectionHeaderStyle}>
              <Tag size={14} color="#d97706" />
              <span>GST & Tax Compliance</span>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: 10 }}>
              <div>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 4 }}>
                  <label style={labelStyle}>GST Number (15 digits)</label>
                  <span style={{ fontSize: 11, fontWeight: 700, color: form.gstDetails.gstNumber.length === 15 ? '#059669' : '#64748b' }}>
                    {form.gstDetails.gstNumber.length}/15
                  </span>
                </div>
                <input
                  type="text"
                  maxLength={15}
                  placeholder="24AAAAA0000A1Z5"
                  value={form.gstDetails.gstNumber}
                  onChange={e => handleGstChange(e.target.value)}
                  style={{ ...inputStyle, fontFamily: 'monospace' }}
                />
              </div>
              <div>
                <label style={labelStyle}>PAN Number (10 digits)</label>
                <input
                  type="text"
                  maxLength={10}
                  placeholder="AAAAA0000A"
                  value={form.gstDetails.panNumber}
                  onChange={e => setForm(f => ({ ...f, gstDetails: { ...f.gstDetails, panNumber: e.target.value.toUpperCase().trim() } }))}
                  style={{ ...inputStyle, fontFamily: 'monospace' }}
                />
              </div>
            </div>
          </div>

          {/* 5. Technical & QC Parameters (Direct Backend Support) */}
          <div style={{ backgroundColor: '#ffffff', borderRadius: 8, border: '1.5px solid #c0d8ec', padding: '12px 14px' }}>
            <div style={{ ...sectionHeaderStyle, color: '#2E6FA0' }}>
              <Sliders size={14} color="#2E6FA0" />
              <span>Technical & QC Specifications (Manufacturing Standards)</span>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: 10 }}>
              <div>
                <label style={labelStyle}>
                  Technical Requirements (Substrate / Powder / Speeds)
                </label>
                <textarea
                  rows={3}
                  placeholder="e.g. Aluminium 6063-T6, Pure Polyester powder, 1.8 m/min line speed, 200°C x 10 min curing tolerance..."
                  value={form.technicalRequirements}
                  onChange={e => setForm(f => ({ ...f, technicalRequirements: e.target.value }))}
                  style={{ ...inputStyle, resize: 'vertical' }}
                />
              </div>

              <div>
                <label style={labelStyle}>
                  QC Parameters (DFT Microns / MEK / Gloss / Shade)
                </label>
                <textarea
                  rows={3}
                  placeholder="e.g. Target DFT 65-80 microns, MEK test Pass 50 double rubs, 60° Gloss 75-85 GU, Shade match Delta E < 0.5..."
                  value={form.qcRequirements}
                  onChange={e => setForm(f => ({ ...f, qcRequirements: e.target.value }))}
                  style={{ ...inputStyle, resize: 'vertical' }}
                />
              </div>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: 10, marginTop: 8 }}>
              <div>
                <label style={labelStyle}>Special Instructions (Masking & Packing)</label>
                <textarea
                  rows={2}
                  placeholder="e.g. High-temp silicone plug masking on inner threads, foam wrap packing for transit..."
                  value={form.specialInstructions}
                  onChange={e => setForm(f => ({ ...f, specialInstructions: e.target.value }))}
                  style={{ ...inputStyle, resize: 'vertical' }}
                />
              </div>

              <div>
                <label style={labelStyle}>General Product / Client Requirements</label>
                <textarea
                  rows={2}
                  placeholder="e.g. Regular monthly volume 5 tons, dispatch against LR..."
                  value={form.customerRequirements}
                  onChange={e => setForm(f => ({ ...f, customerRequirements: e.target.value }))}
                  style={{ ...inputStyle, resize: 'vertical' }}
                />
              </div>
            </div>
          </div>

          {/* Form Actions */}
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'flex-end', gap: 10, marginTop: 6, paddingTop: 10, borderTop: '1px solid #f1f5f9' }}>
            <button
              type="button"
              onClick={onClose}
              style={{
                padding: '8px 16px',
                borderRadius: 7,
                border: '1px solid #cbd5e1',
                backgroundColor: '#ffffff',
                color: '#475569',
                fontSize: 12.5,
                fontWeight: 600,
                cursor: 'pointer'
              }}
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: 6,
                padding: '8px 22px',
                borderRadius: 7,
                backgroundColor: '#2E6FA0',
                color: '#ffffff',
                border: 'none',
                fontSize: 13,
                fontWeight: 700,
                cursor: isSubmitting ? 'not-allowed' : 'pointer',
                opacity: isSubmitting ? 0.7 : 1,
                boxShadow: '0 2px 6px rgba(46,111,160,0.25)'
              }}
            >
              {isSubmitting ? (
                <Loader2 size={14} style={{ animation: 'spin 1s linear infinite' }} />
              ) : null}
              <span>{isSubmitting ? 'Converting & Registering...' : 'Convert & Register as Customer'}</span>
            </button>
          </div>
        </form>
      )}
    </CrmModal>
  );
};
