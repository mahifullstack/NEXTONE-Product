import React from 'react';

export const DimensionInput = ({
  label,
  feetValue,
  inchesValue,
  onFeetChange,
  onInchesChange,
  disabled = false
}) => {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 3 }}>
      <span style={{ fontSize: 11, fontWeight: 700, color: '#475569', textTransform: 'uppercase', letterSpacing: '0.03em' }}>
        {label}
      </span>
      <div style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
        {/* Feet input */}
        <div style={{ position: 'relative', display: 'flex', alignItems: 'center' }}>
          <input
            type="number"
            min="0"
            step="1"
            placeholder="0"
            disabled={disabled}
            value={feetValue ?? ''}
            onFocus={e => e.target.select()}
            onChange={(e) => {
              let v = e.target.value;
              if (v.length > 1 && v.startsWith('0')) {
                v = v.replace(/^0+/, '') || '0';
              }
              onFeetChange(v);
            }}
            onBlur={() => {
              if (feetValue !== '' && !isNaN(Number(feetValue))) {
                onFeetChange(Math.max(0, parseInt(feetValue, 10) || 0));
              }
            }}
            style={{
              width: 58,
              padding: '5px 20px 5px 8px',
              borderRadius: 6,
              border: '1px solid #cbd5e1',
              backgroundColor: disabled ? '#f8fafc' : '#ffffff',
              fontSize: 12,
              fontWeight: 600,
              color: '#0f172a',
              outline: 'none',
              textAlign: 'right'
            }}
          />
          <span style={{ position: 'absolute', right: 6, fontSize: 10, fontWeight: 700, color: '#94a3b8', pointerEvents: 'none' }}>
            ft
          </span>
        </div>

        {/* Inches input */}
        <div style={{ position: 'relative', display: 'flex', alignItems: 'center' }}>
          <input
            type="number"
            min="0"
            max="11"
            step="0.5"
            placeholder="0"
            disabled={disabled}
            value={inchesValue ?? ''}
            onFocus={e => e.target.select()}
            onChange={(e) => {
              let v = e.target.value;
              if (v.length > 1 && v.startsWith('0') && !v.startsWith('0.')) {
                v = v.replace(/^0+/, '') || '0';
              }
              onInchesChange(v);
            }}
            onBlur={() => {
              if (inchesValue !== '' && !isNaN(Number(inchesValue))) {
                onInchesChange(Math.max(0, parseFloat(inchesValue) || 0));
              }
            }}
            style={{
              width: 58,
              padding: '5px 20px 5px 8px',
              borderRadius: 6,
              border: '1px solid #cbd5e1',
              backgroundColor: disabled ? '#f8fafc' : '#ffffff',
              fontSize: 12,
              fontWeight: 600,
              color: '#0f172a',
              outline: 'none',
              textAlign: 'right'
            }}
          />
          <span style={{ position: 'absolute', right: 6, fontSize: 10, fontWeight: 700, color: '#94a3b8', pointerEvents: 'none' }}>
            in
          </span>
        </div>
      </div>
    </div>
  );
};

export default DimensionInput;
