import React from 'react';
import { Plus, Trash2, Layers, AlertCircle } from 'lucide-react';
import { DimensionInput } from './DimensionInput.jsx';
import { NiltoneColourSelect } from '../../common/NiltoneColourSelect.jsx';

export const LineItemEditor = ({
  items,
  onChange,
  disabled = false
}) => {
  const getNextSeriesCode = (existingItems = []) => {
    let max = 0;
    existingItems.forEach((it) => {
      const mCust = String(it.customerColourCode || '').match(/NIC\.?(\d+)/i);
      if (mCust && mCust[1]) {
        const n = parseInt(mCust[1], 10);
        const val = n >= 1000 ? n - 1000 : n;
        if (val > max) max = val;
      }
    });
    const nextNum = Math.max(1, max + 1);
    return {
      customerColourCode: `NIC.${1000 + nextNum}`
    };
  };

  const handleItemChange = (index, field, value) => {
    const updated = [...items];
    const item = { ...updated[index], [field]: value };

    if (field === 'niltoneColourCode') {
      item.colourCode = value;
    }

    updated[index] = item;
    onChange(updated);
  };

  const handleAddItem = () => {
    const nextCode = getNextSeriesCode(items);
    onChange([
      ...items,
      {
        name: '',
        description: '',
        productCode: '',
        customerColourCode: nextCode.customerColourCode,
        niltoneColourCode: '',
        colourCode: '',
        unit: 'PCS',
        quantity: 1,
        rate: 0,
        discount: 0,
        taxPercent: 18,
        lengthFt: '',
        lengthIn: '',
        widthFt: '',
        widthIn: '',
        heightFt: '',
        heightIn: ''
      }
    ]);
  };

  const handleRemoveItem = (index) => {
    if (items.length <= 1) return;
    const updated = items.filter((_, idx) => idx !== index);
    onChange(updated);
  };

  // Preview amount computation for visual feedback (including tax)
  const getItemPreviewAmount = (item) => {
    const qty = Number(item.quantity) || 0;
    const rate = Number(item.rate) || 0;
    const disc = Number(item.discount) || 0;
    const tax = Number(item.taxPercent ?? 18) || 0;
    const net = Math.max(0, (qty * rate) - disc);
    const taxAmt = (net * tax) / 100;
    return Math.round((net + taxAmt) * 100) / 100;
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
          <Layers size={14} color="#2E6FA0" />
          <span style={{ fontSize: 12, fontWeight: 700, color: '#334155', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
            Quotation Line Items ({items.length})
          </span>
        </div>

        {!disabled && (
          <button
            type="button"
            onClick={handleAddItem}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: 5,
              padding: '5px 11px',
              borderRadius: 6,
              backgroundColor: '#edf5fb',
              color: '#2E6FA0',
              border: '1px solid #c0d8ec',
              fontSize: 11.5,
              fontWeight: 700,
              cursor: 'pointer',
              transition: 'all 0.15s ease'
            }}
            onMouseEnter={e => { e.currentTarget.style.backgroundColor = '#deeaf4'; }}
            onMouseLeave={e => { e.currentTarget.style.backgroundColor = '#edf5fb'; }}
          >
            <Plus size={13} strokeWidth={2.4} />
            <span>Add Item</span>
          </button>
        )}
      </div>

      {/* Items Container */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
        {items.map((item, idx) => {
          const previewAmt = getItemPreviewAmount(item);
          const isUnitType = ['UNIT', 'FT-IN', 'FEET'].includes(String(item.unit || '').toUpperCase());
          const calcMm = (ft, inches) => {
            const safeFt = Number(ft) || 0;
            const safeIn = Number(inches) || 0;
            if (!safeFt && !safeIn) return 0;
            return Math.round(((safeFt * 304.8) + (safeIn * 25.4)) * 10) / 10;
          };
          const lMm = calcMm(item.lengthFt, item.lengthIn);
          const wMm = calcMm(item.widthFt, item.widthIn);
          const hMm = calcMm(item.heightFt, item.heightIn);

          return (
            <div
              key={idx}
              style={{
                backgroundColor: '#ffffff',
                border: '1px solid #e2e8f0',
                borderRadius: 8,
                padding: '10px 12px',
                display: 'flex',
                flexDirection: 'column',
                gap: 8,
                boxShadow: '0 1px 2px rgba(0,0,0,0.02)',
                overflowX: 'auto'
              }}
            >
              {/* Row 1: Item specs */}
              <div style={{ display: 'grid', gridTemplateColumns: 'minmax(110px, 1.1fr) minmax(130px, 1.3fr) 95px 95px 65px 55px 75px 65px 65px 85px 28px', gap: 6, alignItems: 'center', minWidth: 870 }}>
                {/* Item Name */}
                <div>
                  <label style={{ display: 'block', fontSize: 10.5, fontWeight: 700, color: '#64748b', marginBottom: 2, whiteSpace: 'nowrap' }}>
                    Item <span style={{ color: '#dc2626' }}>*</span>
                  </label>
                  <input
                    type="text"
                    required
                    disabled={disabled}
                    placeholder="e.g. Aluminium Profile"
                    value={item.name || ''}
                    onChange={e => handleItemChange(idx, 'name', e.target.value)}
                    style={{
                      width: '100%',
                      padding: '5px 7px',
                      borderRadius: 6,
                      border: '1px solid #cbd5e1',
                      fontSize: 11.5,
                      fontWeight: 600,
                      color: '#0f172a',
                      outline: 'none',
                      boxSizing: 'border-box'
                    }}
                  />
                </div>

                {/* Item Description */}
                <div>
                  <label style={{ display: 'block', fontSize: 10.5, fontWeight: 700, color: '#64748b', marginBottom: 2, whiteSpace: 'nowrap' }}>
                    Item Description
                  </label>
                  <input
                    type="text"
                    disabled={disabled}
                    placeholder="e.g. Texture Black Powder"
                    value={item.description || ''}
                    onChange={e => handleItemChange(idx, 'description', e.target.value)}
                    style={{
                      width: '100%',
                      padding: '5px 7px',
                      borderRadius: 6,
                      border: '1px solid #cbd5e1',
                      fontSize: 11.5,
                      fontWeight: 600,
                      color: '#0f172a',
                      outline: 'none',
                      boxSizing: 'border-box'
                    }}
                  />
                </div>

                {/* Customer Color Code */}
                <div>
                  <label style={{ display: 'block', fontSize: 10.5, fontWeight: 700, color: '#64748b', marginBottom: 2, whiteSpace: 'nowrap' }} title="Customer Color Code">
                    Cust. Color
                  </label>
                  <input
                    type="text"
                    disabled={disabled}
                    placeholder="NIC.1001"
                    value={item.customerColourCode || ''}
                    onChange={e => handleItemChange(idx, 'customerColourCode', e.target.value)}
                    style={{
                      width: '100%',
                      padding: '5px 6px',
                      borderRadius: 6,
                      border: '1px solid #cbd5e1',
                      fontSize: 11.5,
                      fontWeight: 600,
                      color: '#1e293b',
                      backgroundColor: '#f8fafc',
                      outline: 'none',
                      boxSizing: 'border-box'
                    }}
                    title="Customer Color Code (e.g. NIC.1001)"
                  />
                </div>

                {/* Niltone Color Code */}
                <div>
                  <label style={{ display: 'block', fontSize: 10.5, fontWeight: 700, color: '#475569', marginBottom: 2, whiteSpace: 'nowrap' }} title="Niltone Color Code">
                    Niltone Color
                  </label>
                  <NiltoneColourSelect
                    disabled={disabled}
                    placeholder="-- Select Shade --"
                    value={item.niltoneColourCode || item.colourCode || ''}
                    onChange={e => handleItemChange(idx, 'niltoneColourCode', typeof e === 'string' ? e.toUpperCase() : e.target.value.toUpperCase())}
                    style={{
                      width: '100%',
                      padding: '5px 6px',
                      borderRadius: 6,
                      border: '1px solid #10b981',
                      fontSize: 11.5,
                      fontWeight: 600,
                      color: '#065f46',
                      backgroundColor: '#ffffff',
                      outline: 'none',
                      boxSizing: 'border-box'
                    }}
                    title="Niltone Color Code (From Colour Inventory)"
                  />
                </div>

                {/* UOM selector */}
                <div>
                  <label style={{ display: 'block', fontSize: 10.5, fontWeight: 700, color: '#64748b', marginBottom: 2, whiteSpace: 'nowrap' }}>
                    UOM
                  </label>
                  <select
                    disabled={disabled}
                    value={item.unit || 'PCS'}
                    onChange={e => handleItemChange(idx, 'unit', e.target.value)}
                    style={{
                      width: '100%',
                      padding: '5px 4px',
                      borderRadius: 6,
                      border: '1px solid #cbd5e1',
                      fontSize: 11.5,
                      fontWeight: 600,
                      color: '#0f172a',
                      backgroundColor: '#ffffff',
                      outline: 'none',
                      boxSizing: 'border-box'
                    }}
                  >
                    <option value="PCS">PCS</option>
                    <option value="KG">KG</option>
                    <option value="UNIT">UNIT</option>
                  </select>
                </div>

                {/* Quantity */}
                <div>
                  <label style={{ display: 'block', fontSize: 10.5, fontWeight: 700, color: '#64748b', marginBottom: 2, whiteSpace: 'nowrap' }}>
                    Qty <span style={{ color: '#dc2626' }}>*</span>
                  </label>
                  <input
                    type="number"
                    min="1"
                    required
                    disabled={disabled}
                    placeholder="1"
                    value={item.quantity !== undefined && item.quantity !== null ? item.quantity : 1}
                    onFocus={e => e.target.select()}
                    onChange={e => {
                      let v = e.target.value;
                      if (v.length > 1 && v.startsWith('0')) {
                        v = v.replace(/^0+/, '') || '1';
                      }
                      handleItemChange(idx, 'quantity', v);
                    }}
                    onBlur={() => {
                      if (item.quantity === '' || isNaN(Number(item.quantity)) || Number(item.quantity) < 1) {
                        handleItemChange(idx, 'quantity', 1);
                      } else {
                        handleItemChange(idx, 'quantity', Math.max(1, parseInt(item.quantity, 10) || 1));
                      }
                    }}
                    style={{
                      width: '100%',
                      padding: '5px 6px',
                      borderRadius: 6,
                      border: '1px solid #cbd5e1',
                      fontSize: 11.5,
                      fontWeight: 600,
                      color: '#0f172a',
                      outline: 'none',
                      textAlign: 'right',
                      boxSizing: 'border-box'
                    }}
                  />
                </div>

                {/* Rate */}
                <div>
                  <label style={{ display: 'block', fontSize: 10.5, fontWeight: 700, color: '#64748b', marginBottom: 2, whiteSpace: 'nowrap' }}>
                    Rate (₹) <span style={{ color: '#dc2626' }}>*</span>
                  </label>
                  <input
                    type="number"
                    min="0"
                    step="0.01"
                    required
                    disabled={disabled}
                    placeholder="0"
                    value={item.rate !== undefined && item.rate !== null ? item.rate : 0}
                    onFocus={e => e.target.select()}
                    onChange={e => {
                      let v = e.target.value;
                      if (v.length > 1 && v.startsWith('0') && !v.startsWith('0.')) {
                        v = v.replace(/^0+/, '') || '0';
                      }
                      handleItemChange(idx, 'rate', v);
                    }}
                    onBlur={() => {
                      if (item.rate === '' || isNaN(Number(item.rate))) {
                        handleItemChange(idx, 'rate', 0);
                      } else {
                        handleItemChange(idx, 'rate', Number(item.rate));
                      }
                    }}
                    style={{
                      width: '100%',
                      padding: '5px 6px',
                      borderRadius: 6,
                      border: '1px solid #cbd5e1',
                      fontSize: 11.5,
                      fontWeight: 700,
                      color: '#0f172a',
                      outline: 'none',
                      textAlign: 'right',
                      boxSizing: 'border-box'
                    }}
                  />
                </div>

                {/* Discount */}
                <div>
                  <label style={{ display: 'block', fontSize: 10.5, fontWeight: 700, color: '#64748b', marginBottom: 2, whiteSpace: 'nowrap' }}>
                    Disc (₹)
                  </label>
                  <input
                    type="number"
                    min="0"
                    step="0.01"
                    disabled={disabled}
                    placeholder="0"
                    value={item.discount !== undefined && item.discount !== null ? item.discount : 0}
                    onFocus={e => e.target.select()}
                    onChange={e => {
                      let v = e.target.value;
                      if (v.length > 1 && v.startsWith('0') && !v.startsWith('0.')) {
                        v = v.replace(/^0+/, '') || '0';
                      }
                      handleItemChange(idx, 'discount', v);
                    }}
                    onBlur={() => {
                      if (item.discount === '' || isNaN(Number(item.discount))) {
                        handleItemChange(idx, 'discount', 0);
                      } else {
                        handleItemChange(idx, 'discount', Number(item.discount));
                      }
                    }}
                    style={{
                      width: '100%',
                      padding: '5px 6px',
                      borderRadius: 6,
                      border: '1px solid #cbd5e1',
                      fontSize: 11.5,
                      color: '#0f172a',
                      outline: 'none',
                      textAlign: 'right',
                      boxSizing: 'border-box'
                    }}
                  />
                </div>

                {/* GST (%) */}
                <div>
                  <label style={{ display: 'block', fontSize: 10.5, fontWeight: 700, color: '#64748b', marginBottom: 2, whiteSpace: 'nowrap' }}>
                    GST (%)
                  </label>
                  <select
                    disabled={disabled}
                    value={item.taxPercent ?? 18}
                    onChange={e => handleItemChange(idx, 'taxPercent', Number(e.target.value))}
                    style={{
                      width: '100%',
                      padding: '5px 3px',
                      borderRadius: 6,
                      border: '1px solid #cbd5e1',
                      fontSize: 11.5,
                      fontWeight: 600,
                      color: '#0f172a',
                      backgroundColor: '#ffffff',
                      outline: 'none',
                      boxSizing: 'border-box'
                    }}
                  >
                    <option value={18}>18%</option>
                    <option value={12}>12%</option>
                    <option value={5}>5%</option>
                    <option value={0}>0%</option>
                  </select>
                </div>

                {/* Preview Amount */}
                <div>
                  <label style={{ display: 'block', fontSize: 10.5, fontWeight: 700, color: '#64748b', marginBottom: 2, whiteSpace: 'nowrap' }}>
                    Amount (Est)
                  </label>
                  <div
                    style={{
                      padding: '5px 6px',
                      borderRadius: 6,
                      backgroundColor: '#f8fafc',
                      border: '1px solid #e2e8f0',
                      fontSize: 11.5,
                      fontWeight: 700,
                      color: '#2E6FA0',
                      textAlign: 'right',
                      whiteSpace: 'nowrap',
                      overflow: 'hidden',
                      textOverflow: 'ellipsis'
                    }}
                    title="Live preview: (Qty * Rate - Disc) + GST"
                  >
                    ₹{previewAmt.toLocaleString('en-IN')}
                  </div>
                </div>

                {/* Delete button */}
                <div style={{ paddingTop: 14 }}>
                  <button
                    type="button"
                    onClick={() => handleRemoveItem(idx)}
                    disabled={disabled || items.length <= 1}
                    style={{
                      background: 'none',
                      border: 'none',
                      color: items.length <= 1 ? '#cbd5e1' : '#ef4444',
                      cursor: items.length <= 1 ? 'not-allowed' : 'pointer',
                      padding: 4,
                      borderRadius: 4,
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center'
                    }}
                    title="Delete item"
                  >
                    <Trash2 size={15} />
                  </button>
                </div>
              </div>

              {/* Row 2 (Conditional): Dimension sub-form for UNIT type */}
              {isUnitType && (
                <div
                  style={{
                    backgroundColor: '#f8fafc',
                    border: '1px dashed #cbd5e1',
                    borderRadius: 7,
                    padding: '8px 12px',
                    display: 'flex',
                    alignItems: 'center',
                    gap: 16,
                    flexWrap: 'wrap'
                  }}
                >
                  <div style={{ fontSize: 11, fontWeight: 700, color: '#2E6FA0', display: 'flex', alignItems: 'center', gap: 4 }}>
                    <span>Dimensions (Feet & Inches):</span>
                  </div>

                  <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                    <DimensionInput
                      label="Length"
                      disabled={disabled}
                      feetValue={item.lengthFt}
                      inchesValue={item.lengthIn}
                      onFeetChange={v => handleItemChange(idx, 'lengthFt', v)}
                      onInchesChange={v => handleItemChange(idx, 'lengthIn', v)}
                    />
                    {lMm > 0 && (
                      <span style={{ fontSize: 10.5, fontWeight: 700, color: '#047857', backgroundColor: '#dcfce7', padding: '2px 5px', borderRadius: 4 }}>
                        {lMm} mm
                      </span>
                    )}
                  </div>

                  <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                    <DimensionInput
                      label="Width"
                      disabled={disabled}
                      feetValue={item.widthFt}
                      inchesValue={item.widthIn}
                      onFeetChange={v => handleItemChange(idx, 'widthFt', v)}
                      onInchesChange={v => handleItemChange(idx, 'widthIn', v)}
                    />
                    {wMm > 0 && (
                      <span style={{ fontSize: 10.5, fontWeight: 700, color: '#047857', backgroundColor: '#dcfce7', padding: '2px 5px', borderRadius: 4 }}>
                        {wMm} mm
                      </span>
                    )}
                  </div>

                  <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                    <DimensionInput
                      label="Height"
                      disabled={disabled}
                      feetValue={item.heightFt}
                      inchesValue={item.heightIn}
                      onFeetChange={v => handleItemChange(idx, 'heightFt', v)}
                      onInchesChange={v => handleItemChange(idx, 'heightIn', v)}
                    />
                    {hMm > 0 && (
                      <span style={{ fontSize: 10.5, fontWeight: 700, color: '#047857', backgroundColor: '#dcfce7', padding: '2px 5px', borderRadius: 4 }}>
                        {hMm} mm
                      </span>
                    )}
                  </div>

                  {(lMm > 0 || wMm > 0 || hMm > 0) && (
                    <div style={{ marginLeft: 'auto', fontSize: 11, fontWeight: 700, color: '#15803d', backgroundColor: '#f0fdf4', border: '1px solid #bbf7d0', padding: '3px 8px', borderRadius: 6, display: 'flex', alignItems: 'center', gap: 4 }}>
                      <AlertCircle size={12} color="#059669" />
                      <span>Live Converted MM: {lMm || 0} x {wMm || 0} {hMm ? `x ${hMm}` : ''} mm</span>
                    </div>
                  )}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
};

export default LineItemEditor;
