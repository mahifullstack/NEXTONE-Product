import React, { useState, useEffect } from 'react';
import { CrmModal } from '../common/CrmModal.jsx';
import { useCrm } from '../../../context/CrmContext.jsx';
import { Plus, Trash2, Building2, Layers, FileText, Send, Info } from 'lucide-react';
import { NiltoneColourSelect } from '../../common/NiltoneColourSelect.jsx';

export const CreateQuotationModal = ({ isOpen, onClose, defaultLead = null }) => {
  const { leads = [], createQuotation, addToast } = useCrm();

  const [customer, setCustomer] = useState('');
  const [leadId, setLeadId] = useState('');
  const [contactPerson, setContactPerson] = useState('');
  const [validUntil, setValidUntil] = useState(() => {
    const d = new Date();
    d.setDate(d.getDate() + 30);
    return d.toISOString().substring(0, 10);
  });

  const [paymentTerms, setPaymentTerms] = useState('50% Advance with PO, 50% against LR before dispatch.');
  const [deliveryTerms, setDeliveryTerms] = useState('Ex-factory Surat, within 7-10 working days from approval.');
  const [termsAndConditions, setTermsAndConditions] = useState(
    '1. Prices quoted are valid for 30 days.\n2. Taxes as applicable at the time of invoicing (GST 18%).\n3. Loading & transportation extra as per actuals.\n4. Any changes in specification will affect commercial proposals.'
  );
  const [notes, setNotes] = useState('');

  // Helper for live FT/IN to MM conversion
  const calcMm = (ft, inches) => {
    const safeFt = Number(ft) || 0;
    const safeIn = Number(inches) || 0;
    if (!safeFt && !safeIn) return 0;
    return Math.round(((safeFt * 304.8) + (safeIn * 25.4)) * 10) / 10;
  };

  // Line Items matching Image 2 schema
  const [items, setItems] = useState([
    {
      id: 1,
      name: '',
      description: '',
      customerColourCode: 'NIC.1010',
      niltoneColourCode: '',
      unit: 'UNIT',
      quantity: 1,
      rate: 0,
      discount: 0,
      taxPercent: 18,
      amount: 0,
      lengthFt: 6,
      lengthIn: 7,
      widthFt: 50,
      widthIn: 11,
      heightFt: 1,
      heightIn: 7
    }
  ]);

  // Sync state with defaultLead whenever modal opens
  useEffect(() => {
    if (isOpen) {
      const targetLead = defaultLead || (Array.isArray(leads) && leads.length > 0 ? leads[0] : null);
      const custName = targetLead?.company || targetLead?.companyName || targetLead?.customerName || '';
      const contact = targetLead?.contactPerson1 || targetLead?.contactPerson || (Array.isArray(targetLead?.contactPersons) && targetLead.contactPersons[0]?.name) || '';
      const req = targetLead?.productRequirement || targetLead?.requirement || '';
      const val = Number(targetLead?.dealValue || targetLead?.estimatedValue || targetLead?.leadValue || 0);

      setCustomer(custName);
      setLeadId(targetLead?.id || targetLead?._id || '');
      setContactPerson(contact);
      
      const d = new Date();
      d.setDate(d.getDate() + 30);
      setValidUntil(d.toISOString().substring(0, 10));

      setPaymentTerms('50% Advance with PO, 50% against LR before dispatch.');
      setDeliveryTerms('Ex-factory Surat, within 7-10 working days from approval.');
      setTermsAndConditions(
        '1. Prices quoted are valid for 30 days.\n2. Taxes as applicable at the time of invoicing (GST 18%).\n3. Loading & transportation extra as per actuals.\n4. Any changes in specification will affect commercial proposals.'
      );
      setNotes('');

      setItems([
        {
          id: Date.now(),
          name: req || 'Powder Coating Service',
          description: req || 'Powder Coating Service',
          customerColourCode: 'NIC.1004',
          niltoneColourCode: 'NILTON4',
          unit: 'UNIT',
          quantity: 1,
          rate: val || 100,
          discount: 0,
          taxPercent: 18,
          amount: val || 100,
          lengthFt: 6,
          lengthIn: 7,
          widthFt: 50,
          widthIn: 11,
          heightFt: 1,
          heightIn: 7
        }
      ]);
    }
  }, [isOpen, defaultLead, leads]);

  const handleItemChange = (id, field, value) => {
    setItems(prev => prev.map(item => {
      if (item.id === id) {
        const updated = { ...item, [field]: value };
        if (field === 'name') updated.description = value;
        if (field === 'quantity' || field === 'rate' || field === 'discount') {
          const q = Number(field === 'quantity' ? value : item.quantity) || 0;
          const r = Number(field === 'rate' ? value : item.rate) || 0;
          const d = Number(field === 'discount' ? value : item.discount) || 0;
          updated.amount = Math.max(0, (q * r) - d);
        }
        return updated;
      }
      return item;
    }));
  };

  const handleAddItem = () => {
    const nextNum = 1000 + items.length + 1;
    setItems(prev => [
      ...prev,
      {
        id: Date.now(),
        name: '',
        description: '',
        customerColourCode: `NIC.${nextNum}`,
        niltoneColourCode: '',
        unit: 'UNIT',
        quantity: 1,
        rate: 0,
        discount: 0,
        taxPercent: 18,
        amount: 0,
        lengthFt: '',
        lengthIn: '',
        widthFt: '',
        widthIn: '',
        heightFt: '',
        heightIn: ''
      }
    ]);
  };

  const handleRemoveItem = (id) => {
    if (items.length === 1) {
      addToast('At least one product line item is required.', 'warning');
      return;
    }
    setItems(prev => prev.filter(item => item.id !== id));
  };

  // Live Calculations
  const subtotal = items.reduce((acc, curr) => acc + (Number(curr.quantity || 0) * Number(curr.rate || 0)), 0);
  const totalDiscount = items.reduce((acc, curr) => acc + (Number(curr.discount || 0)), 0);
  const taxableAmount = Math.max(0, subtotal - totalDiscount);
  const estGst = Math.round(items.reduce((acc, curr) => {
    const itemNet = Math.max(0, (Number(curr.quantity || 0) * Number(curr.rate || 0)) - Number(curr.discount || 0));
    return acc + (itemNet * (Number(curr.taxPercent ?? 18) / 100));
  }, 0));
  const grandTotal = taxableAmount + estGst;

  const handleSubmit = (e, status = 'Draft') => {
    if (e) e.preventDefault();
    if (!customer.trim()) {
      addToast('Customer Name is required.', 'error');
      return;
    }
    if (items.some(i => !(i.name || i.description || '').trim())) {
      addToast('Please provide a product description for all item rows.', 'error');
      return;
    }

    createQuotation({
      customer,
      leadId,
      contactPerson,
      validUntil,
      paymentTerms,
      deliveryTerms,
      termsAndConditions,
      notes,
      items: items.map(i => {
        const lMm = calcMm(i.lengthFt, i.lengthIn);
        const wMm = calcMm(i.widthFt, i.widthIn);
        const hMm = calcMm(i.heightFt, i.heightIn);
        return {
          product: i.name || i.description,
          name: i.name || i.description,
          customerColourCode: i.customerColourCode,
          niltoneColourCode: i.niltoneColourCode,
          unit: i.unit,
          uom: i.unit,
          quantity: i.quantity,
          rate: i.rate,
          discount: i.discount,
          taxPercent: i.taxPercent ?? 18,
          tax_percentage: i.taxPercent ?? 18,
          amount: i.amount,
          lengthFt: i.lengthFt !== '' ? Number(i.lengthFt) : 0,
          lengthIn: i.lengthIn !== '' ? Number(i.lengthIn) : 0,
          widthFt: i.widthFt !== '' ? Number(i.widthFt) : 0,
          widthIn: i.widthIn !== '' ? Number(i.widthIn) : 0,
          heightFt: i.heightFt !== '' ? Number(i.heightFt) : 0,
          heightIn: i.heightIn !== '' ? Number(i.heightIn) : 0,
          lengthMm: lMm,
          widthMm: wMm,
          heightMm: hMm,
          sizeMm: lMm || wMm || hMm ? `${lMm || 0}x${wMm || 0}${hMm ? 'x' + hMm : ''} mm` : ''
        };
      }),
      subtotal,
      discount: totalDiscount,
      tax: estGst,
      grandTotal,
      status
    });

    onClose();
  };

  const inputStyle = {
    padding: '7px 10px',
    borderRadius: 6,
    border: '1px solid #cbd5e1',
    backgroundColor: '#ffffff',
    fontSize: 12.5,
    color: '#0f172a',
    outline: 'none',
    boxSizing: 'border-box'
  };

  return (
    <CrmModal isOpen={isOpen} onClose={onClose} title="Create New Quotation" maxWidth={980}>
      <form onSubmit={(e) => handleSubmit(e, 'Draft')} style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
        
        {/* Subtitle */}
        <p style={{ fontSize: 12, color: '#64748b', margin: '-10px 0 0' }}>
          Initial quotation will be saved in DRAFT status with auto-generated QT-XXXXX sequence.
        </p>

        {/* ── SECTION 1: CUSTOMER SNAPSHOT ── */}
        <div style={{ backgroundColor: '#ffffff', borderRadius: 8, border: '1px solid #e2e8f0', padding: '14px 16px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 11, fontWeight: 700, color: '#2E6FA0', textTransform: 'uppercase', letterSpacing: '0.04em', marginBottom: 12 }}>
            <Building2 size={13} />
            <span>Customer Snapshot</span>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1.2fr 1fr 1fr', gap: 12 }}>
            <div>
              <label style={{ display: 'block', fontSize: 11, fontWeight: 700, color: '#475569', marginBottom: 4 }}>
                Customer / Company Name <span style={{ color: '#dc2626' }}>*</span>
              </label>
              <input
                type="text"
                required
                placeholder="Type or select customer..."
                value={customer}
                onChange={e => setCustomer(e.target.value)}
                style={{ ...inputStyle, width: '100%' }}
              />
            </div>

            <div>
              <label style={{ display: 'block', fontSize: 11, fontWeight: 700, color: '#475569', marginBottom: 4 }}>
                Contact Person
              </label>
              <input
                type="text"
                placeholder="e.g. Purchase Manager"
                value={contactPerson}
                onChange={e => setContactPerson(e.target.value)}
                style={{ ...inputStyle, width: '100%' }}
              />
            </div>

            <div>
              <label style={{ display: 'block', fontSize: 11, fontWeight: 700, color: '#475569', marginBottom: 4 }}>
                Valid Until Date <span style={{ color: '#dc2626' }}>*</span>
              </label>
              <input
                type="date"
                required
                value={validUntil}
                onChange={e => setValidUntil(e.target.value)}
                style={{ ...inputStyle, width: '100%' }}
              />
            </div>
          </div>
        </div>

        {/* ── SECTION 2: QUOTATION LINE ITEMS ── */}
        <div style={{ backgroundColor: '#ffffff', borderRadius: 8, border: '1px solid #e2e8f0', overflow: 'hidden' }}>
          <div style={{ padding: '10px 14px', backgroundColor: '#f8fafc', borderBottom: '1px solid #e2e8f0', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 11, fontWeight: 700, color: '#334155', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
              <Layers size={13} color="#2E6FA0" />
              <span>Quotation Line Items ({items.length})</span>
            </div>
            <button
              type="button"
              onClick={handleAddItem}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: 5,
                padding: '4px 10px',
                borderRadius: 6,
                backgroundColor: '#edf5fb',
                color: '#2E6FA0',
                border: '1px solid #c0d8ec',
                fontSize: 11.5,
                fontWeight: 700,
                cursor: 'pointer'
              }}
            >
              <Plus size={13} />
              <span>Add Item</span>
            </button>
          </div>

          <div style={{ overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 12 }}>
              <thead>
                <tr style={{ backgroundColor: '#f1f5f9', borderBottom: '1px solid #e2e8f0', textAlign: 'left', color: '#64748b' }}>
                  <th style={{ padding: '8px 10px', width: '25%' }}>Item Description <span style={{ color: '#dc2626' }}>*</span></th>
                  <th style={{ padding: '8px 8px', width: '13%' }}>Customer Color Code</th>
                  <th style={{ padding: '8px 8px', width: '13%' }}>Niltone Color Code</th>
                  <th style={{ padding: '8px 8px', width: '9%' }}>Unit</th>
                  <th style={{ padding: '8px 8px', width: '7%' }}>Qty <span style={{ color: '#dc2626' }}>*</span></th>
                  <th style={{ padding: '8px 8px', width: '10%' }}>Rate (₹) <span style={{ color: '#dc2626' }}>*</span></th>
                  <th style={{ padding: '8px 8px', width: '8%' }}>Disc (₹)</th>
                  <th style={{ padding: '8px 8px', width: '9%' }}>GST / Tax (%)</th>
                  <th style={{ padding: '8px 10px', width: '11%', textAlign: 'right' }}>Amount (Est)</th>
                  <th style={{ padding: '8px 4px', width: '3%' }}></th>
                </tr>
              </thead>
              <tbody>
                {items.map((item, idx) => {
                  const lMm = calcMm(item.lengthFt, item.lengthIn);
                  const wMm = calcMm(item.widthFt, item.widthIn);
                  const hMm = calcMm(item.heightFt, item.heightIn);
                  const isDimUnit = ['UNIT', 'FT-IN', 'FEET'].includes(String(item.unit || '').toUpperCase());

                  return (
                    <React.Fragment key={item.id}>
                      <tr style={{ borderBottom: isDimUnit ? 'none' : '1px solid #f1f5f9' }}>
                        <td style={{ padding: '8px 10px' }}>
                          <input
                            type="text"
                            required
                            placeholder="e.g. Powder Coating Service"
                            value={item.name}
                            onChange={e => handleItemChange(item.id, 'name', e.target.value)}
                            style={{ ...inputStyle, width: '100%' }}
                          />
                        </td>
                        <td style={{ padding: '8px 8px' }}>
                          <input
                            type="text"
                            placeholder="e.g. NIC.1004"
                            value={item.customerColourCode}
                            onChange={e => handleItemChange(item.id, 'customerColourCode', e.target.value)}
                            style={{ ...inputStyle, width: '100%' }}
                          />
                        </td>
                        <td style={{ padding: '8px 8px', minWidth: 150 }}>
                          <NiltoneColourSelect
                            placeholder="-- Select Shade --"
                            value={item.niltoneColourCode || ''}
                            onChange={e => handleItemChange(item.id, 'niltoneColourCode', typeof e === 'string' ? e : e.target.value)}
                            style={{ ...inputStyle, width: '100%', borderColor: '#10b981', color: '#065f46' }}
                          />
                        </td>
                        <td style={{ padding: '8px 8px' }}>
                          <select
                            value={item.unit || 'PCS'}
                            onChange={e => handleItemChange(item.id, 'unit', e.target.value)}
                            style={{ ...inputStyle, width: '100%', padding: '7px 4px', fontWeight: 700 }}
                          >
                            <option value="PCS">PCS</option>
                            <option value="KG">KG</option>
                            <option value="UNIT">UNIT</option>
                          </select>
                        </td>
                        <td style={{ padding: '8px 8px' }}>
                          <input
                            type="number"
                            min={1}
                            placeholder="1"
                            value={item.quantity !== undefined && item.quantity !== null ? item.quantity : 1}
                            onFocus={e => e.target.select()}
                            onChange={e => {
                              let v = e.target.value;
                              if (v.length > 1 && v.startsWith('0')) {
                                v = v.replace(/^0+/, '') || '1';
                              }
                              handleItemChange(item.id, 'quantity', v);
                            }}
                            onBlur={() => {
                              if (item.quantity === '' || isNaN(Number(item.quantity)) || Number(item.quantity) < 1) {
                                handleItemChange(item.id, 'quantity', 1);
                              } else {
                                handleItemChange(item.id, 'quantity', Math.max(1, parseInt(item.quantity, 10) || 1));
                              }
                            }}
                            style={{ ...inputStyle, width: '100%' }}
                          />
                        </td>
                        <td style={{ padding: '8px 8px' }}>
                          <input
                            type="number"
                            min={0}
                            step="0.01"
                            placeholder="0"
                            value={item.rate !== undefined && item.rate !== null ? item.rate : 0}
                            onFocus={e => e.target.select()}
                            onChange={e => {
                              let v = e.target.value;
                              if (v.length > 1 && v.startsWith('0') && !v.startsWith('0.')) {
                                v = v.replace(/^0+/, '') || '0';
                              }
                              handleItemChange(item.id, 'rate', v);
                            }}
                            onBlur={() => {
                              if (item.rate === '' || isNaN(Number(item.rate))) {
                                handleItemChange(item.id, 'rate', 0);
                              } else {
                                handleItemChange(item.id, 'rate', Number(item.rate));
                              }
                            }}
                            style={{ ...inputStyle, width: '100%' }}
                          />
                        </td>
                        <td style={{ padding: '8px 8px' }}>
                          <input
                            type="number"
                            min={0}
                            step="0.01"
                            placeholder="0"
                            value={item.discount !== undefined && item.discount !== null ? item.discount : 0}
                            onFocus={e => e.target.select()}
                            onChange={e => {
                              let v = e.target.value;
                              if (v.length > 1 && v.startsWith('0') && !v.startsWith('0.')) {
                                v = v.replace(/^0+/, '') || '0';
                              }
                              handleItemChange(item.id, 'discount', v);
                            }}
                            onBlur={() => {
                              if (item.discount === '' || isNaN(Number(item.discount))) {
                                handleItemChange(item.id, 'discount', 0);
                              } else {
                                handleItemChange(item.id, 'discount', Number(item.discount));
                              }
                            }}
                            style={{ ...inputStyle, width: '100%' }}
                          />
                        </td>
                        <td style={{ padding: '8px 8px' }}>
                          <select
                            value={item.taxPercent ?? 18}
                            onChange={e => handleItemChange(item.id, 'taxPercent', Number(e.target.value))}
                            style={{ ...inputStyle, width: '100%', padding: '7px 4px', fontWeight: 600 }}
                          >
                            <option value={18}>18% GST</option>
                            <option value={12}>12% GST</option>
                            <option value={5}>5% GST</option>
                            <option value={28}>28% GST</option>
                            <option value={0}>0% GST</option>
                          </select>
                        </td>
                        <td style={{ padding: '8px 10px', textAlign: 'right', fontWeight: 700, color: '#0f172a' }}>
                          ₹{item.amount.toLocaleString('en-IN')}
                        </td>
                        <td style={{ padding: '8px 4px', textAlign: 'center' }}>
                          <button
                            type="button"
                            onClick={() => handleRemoveItem(item.id)}
                            style={{ background: 'none', border: 'none', color: '#ef4444', cursor: 'pointer', padding: 2 }}
                            title="Remove row"
                          >
                            <Trash2 size={13} />
                          </button>
                        </td>
                      </tr>

                      {/* Dimension sub-row matching Image 2 with Live MM Conversion Display */}
                      {isDimUnit && (
                        <tr style={{ borderBottom: '1px solid #e2e8f0', backgroundColor: '#f8fafc' }}>
                          <td colSpan={9} style={{ padding: '8px 12px' }}>
                            <div
                              style={{
                                backgroundColor: '#ffffff',
                                border: '1px dashed #cbd5e1',
                                borderRadius: 6,
                                padding: '8px 12px',
                                display: 'flex',
                                alignItems: 'center',
                                gap: 14,
                                flexWrap: 'wrap'
                              }}
                            >
                              <span style={{ fontSize: 11, fontWeight: 700, color: '#2E6FA0' }}>
                                Dimensions (Feet & Inches):
                              </span>

                              {/* LENGTH */}
                              <div style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
                                <span style={{ fontSize: 10, fontWeight: 700, color: '#64748b' }}>LENGTH</span>
                                <input
                                  type="number"
                                  min={0}
                                  placeholder="0"
                                  value={item.lengthFt ?? ''}
                                  onChange={e => handleItemChange(item.id, 'lengthFt', e.target.value)}
                                  style={{ ...inputStyle, width: 42, padding: '4px 6px', textAlign: 'center' }}
                                />
                                <span style={{ fontSize: 11, color: '#64748b' }}>ft</span>
                                <input
                                  type="number"
                                  min={0}
                                  max={11}
                                  placeholder="0"
                                  value={item.lengthIn ?? ''}
                                  onChange={e => handleItemChange(item.id, 'lengthIn', e.target.value)}
                                  style={{ ...inputStyle, width: 42, padding: '4px 6px', textAlign: 'center' }}
                                />
                                <span style={{ fontSize: 11, color: '#64748b' }}>in</span>
                                {lMm > 0 && (
                                  <span style={{ fontSize: 10.5, fontWeight: 700, color: '#047857', backgroundColor: '#dcfce7', padding: '2px 5px', borderRadius: 4 }}>
                                    {lMm} mm
                                  </span>
                                )}
                              </div>

                              {/* WIDTH */}
                              <div style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
                                <span style={{ fontSize: 10, fontWeight: 700, color: '#64748b' }}>WIDTH</span>
                                <input
                                  type="number"
                                  min={0}
                                  placeholder="0"
                                  value={item.widthFt ?? ''}
                                  onChange={e => handleItemChange(item.id, 'widthFt', e.target.value)}
                                  style={{ ...inputStyle, width: 42, padding: '4px 6px', textAlign: 'center' }}
                                />
                                <span style={{ fontSize: 11, color: '#64748b' }}>ft</span>
                                <input
                                  type="number"
                                  min={0}
                                  max={11}
                                  placeholder="0"
                                  value={item.widthIn ?? ''}
                                  onChange={e => handleItemChange(item.id, 'widthIn', e.target.value)}
                                  style={{ ...inputStyle, width: 42, padding: '4px 6px', textAlign: 'center' }}
                                />
                                <span style={{ fontSize: 11, color: '#64748b' }}>in</span>
                                {wMm > 0 && (
                                  <span style={{ fontSize: 10.5, fontWeight: 700, color: '#047857', backgroundColor: '#dcfce7', padding: '2px 5px', borderRadius: 4 }}>
                                    {wMm} mm
                                  </span>
                                )}
                              </div>

                              {/* HEIGHT */}
                              <div style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
                                <span style={{ fontSize: 10, fontWeight: 700, color: '#64748b' }}>HEIGHT</span>
                                <input
                                  type="number"
                                  min={0}
                                  placeholder="0"
                                  value={item.heightFt ?? ''}
                                  onChange={e => handleItemChange(item.id, 'heightFt', e.target.value)}
                                  style={{ ...inputStyle, width: 42, padding: '4px 6px', textAlign: 'center' }}
                                />
                                <span style={{ fontSize: 11, color: '#64748b' }}>ft</span>
                                <input
                                  type="number"
                                  min={0}
                                  max={11}
                                  placeholder="0"
                                  value={item.heightIn ?? ''}
                                  onChange={e => handleItemChange(item.id, 'heightIn', e.target.value)}
                                  style={{ ...inputStyle, width: 42, padding: '4px 6px', textAlign: 'center' }}
                                />
                                <span style={{ fontSize: 11, color: '#64748b' }}>in</span>
                                {hMm > 0 && (
                                  <span style={{ fontSize: 10.5, fontWeight: 700, color: '#047857', backgroundColor: '#dcfce7', padding: '2px 5px', borderRadius: 4 }}>
                                    {hMm} mm
                                  </span>
                                )}
                              </div>

                              {/* Live Converted Total MM Summary */}
                              {(lMm > 0 || wMm > 0 || hMm > 0) && (
                                <div style={{ marginLeft: 'auto', fontSize: 11, fontWeight: 700, color: '#15803d', backgroundColor: '#f0fdf4', border: '1px solid #bbf7d0', padding: '3px 8px', borderRadius: 6, display: 'flex', alignItems: 'center', gap: 4 }}>
                                  <Info size={12} />
                                  <span>Live Converted MM: {lMm || 0} x {wMm || 0} {hMm ? `x ${hMm}` : ''} mm</span>
                                </div>
                              )}
                            </div>
                          </td>
                        </tr>
                      )}
                    </React.Fragment>
                  );
                })}
              </tbody>
            </table>
          </div>

          {/* Live Provisional Preview Banner */}
          <div
            style={{
              padding: '9px 14px',
              backgroundColor: '#f0fdf4',
              borderTop: '1px solid #bbf7d0',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              fontSize: 12,
              color: '#166534',
              flexWrap: 'wrap',
              gap: 10
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 11.5, color: '#047857' }}>
              <Info size={13} />
              <span>Live Provisional Preview: Final figures are calculated and audited strictly server-side upon saving.</span>
            </div>

            <div style={{ display: 'flex', alignItems: 'center', gap: 14, fontWeight: 600 }}>
              <span>Subtotal: <strong style={{ color: '#0f172a' }}>₹{subtotal.toLocaleString('en-IN')}</strong></span>
              <span>Discount: <strong style={{ color: '#dc2626' }}>-₹{totalDiscount.toLocaleString('en-IN')}</strong></span>
              <span>Est. GST: <strong style={{ color: '#0f172a' }}>₹{estGst.toLocaleString('en-IN')}</strong></span>
              <span style={{ fontSize: 13, fontWeight: 800, color: '#047857' }}>
                Grand Total: ₹{grandTotal.toLocaleString('en-IN')}
              </span>
            </div>
          </div>
        </div>

        {/* ── SECTION 3: COMMERCIAL TERMS & NOTES ── */}
        <div style={{ backgroundColor: '#ffffff', borderRadius: 8, border: '1px solid #e2e8f0', padding: '14px 16px', display: 'flex', flexDirection: 'column', gap: 12 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 11, fontWeight: 700, color: '#2E6FA0', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
            <FileText size={13} />
            <span>Commercial Terms & Notes</span>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
            <div>
              <label style={{ display: 'block', fontSize: 11, fontWeight: 700, color: '#475569', marginBottom: 4 }}>
                Payment Terms
              </label>
              <input
                type="text"
                value={paymentTerms}
                onChange={e => setPaymentTerms(e.target.value)}
                style={{ ...inputStyle, width: '100%' }}
              />
            </div>

            <div>
              <label style={{ display: 'block', fontSize: 11, fontWeight: 700, color: '#475569', marginBottom: 4 }}>
                Delivery Terms
              </label>
              <input
                type="text"
                value={deliveryTerms}
                onChange={e => setDeliveryTerms(e.target.value)}
                style={{ ...inputStyle, width: '100%' }}
              />
            </div>
          </div>

          <div>
            <label style={{ display: 'block', fontSize: 11, fontWeight: 700, color: '#475569', marginBottom: 4 }}>
              Terms & Conditions
            </label>
            <textarea
              rows={3}
              value={termsAndConditions}
              onChange={e => setTermsAndConditions(e.target.value)}
              style={{ ...inputStyle, width: '100%', resize: 'vertical' }}
            />
          </div>

          <div>
            <label style={{ display: 'block', fontSize: 11, fontWeight: 700, color: '#475569', marginBottom: 4 }}>
              Internal Notes (Optional)
            </label>
            <textarea
              rows={2}
              placeholder="Internal sales remarks or client negotiation context..."
              value={notes}
              onChange={e => setNotes(e.target.value)}
              style={{ ...inputStyle, width: '100%', resize: 'vertical' }}
            />
          </div>
        </div>

        {/* ── ACTION BUTTONS ── */}
        <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10, marginTop: 4 }}>
          <button
            type="button"
            onClick={onClose}
            style={{
              padding: '8px 16px',
              borderRadius: 8,
              border: '1px solid #cbd5e1',
              backgroundColor: '#ffffff',
              fontSize: 13,
              fontWeight: 600,
              color: '#475569',
              cursor: 'pointer'
            }}
          >
            Cancel
          </button>

          <button
            type="button"
            onClick={(e) => handleSubmit(e, 'Draft')}
            style={{
              padding: '8px 16px',
              borderRadius: 8,
              border: '1px solid #cbd5e1',
              backgroundColor: '#f8fafc',
              color: '#334155',
              fontSize: 13,
              fontWeight: 600,
              cursor: 'pointer'
            }}
          >
            Save as Draft
          </button>

          <button
            type="button"
            onClick={(e) => handleSubmit(e, 'Sent')}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: 6,
              padding: '8px 20px',
              borderRadius: 8,
              border: 'none',
              backgroundColor: '#2E6FA0',
              color: '#ffffff',
              fontSize: 13,
              fontWeight: 700,
              cursor: 'pointer',
              boxShadow: '0 2px 8px rgba(46,111,160,0.25)'
            }}
          >
            <Send size={13} />
            <span>Send Quotation</span>
          </button>
        </div>
      </form>
    </CrmModal>
  );
};

export default CreateQuotationModal;
