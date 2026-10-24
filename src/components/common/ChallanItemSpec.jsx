import React from 'react';

/**
 * Parses raw challanItemDisplay string (e.g. "SO-00009 / 1 / testtttttttttt / N/A / NILTONE9")
 * into clean structured components: challanNo, lineRef, itemName, sizeMm, colourCode
 */
export const parseChallanItemDisplay = (displayStr, itemFallback = '', colorFallback = '') => {
  if (!displayStr) {
    return {
      challanNo: '',
      lineRef: '',
      itemName: itemFallback || 'Item Specification',
      sizeMm: '',
      colourCode: colorFallback || '',
    };
  }

  // Sanitize: Replace 'N/A', 'N / A', 'N/ A' before splitting
  const cleanStr = String(displayStr)
    .replace(/\bN\s*[\/|]\s*A\b/gi, '')
    .replace(/\bN\/A\b/gi, '');

  // Split by '/' or '|' and filter invalid tokens
  const rawParts = cleanStr
    .split(/[/|]/)
    .map((p) => p.trim())
    .filter((p) => p !== '' && p.toUpperCase() !== 'N/A' && p.toUpperCase() !== 'N' && p.toUpperCase() !== 'A');

  let challanNo = '';
  let lineRef = '';
  let itemName = '';
  let sizeMm = '';
  let colourCode = '';

  if (rawParts.length >= 3) {
    challanNo = rawParts[0];
    if (/^\d+$/.test(rawParts[1])) {
      lineRef = rawParts[1];
      itemName = rawParts[2];
      const rest = rawParts.slice(3);
      for (const r of rest) {
        if (/\d+\s*MM/i.test(r) || /^\d+$/.test(r)) {
          sizeMm = /\d+\s*MM/i.test(r) ? r : `${r} MM`;
        } else if (r && r.toUpperCase() !== 'N/A' && r.toUpperCase() !== 'N' && r.toUpperCase() !== 'A') {
          colourCode = r;
        }
      }
    } else {
      itemName = rawParts[1];
      const rest = rawParts.slice(2);
      for (const r of rest) {
        if (/\d+\s*MM/i.test(r) || /^\d+$/.test(r)) {
          sizeMm = /\d+\s*MM/i.test(r) ? r : `${r} MM`;
        } else if (r && r.toUpperCase() !== 'N/A' && r.toUpperCase() !== 'N' && r.toUpperCase() !== 'A') {
          colourCode = r;
        }
      }
    }
  } else if (rawParts.length === 2) {
    challanNo = rawParts[0];
    itemName = rawParts[1];
  } else if (rawParts.length === 1) {
    itemName = rawParts[0];
  }

  const isInvalidBadge = (val) => {
    if (!val) return true;
    const u = val.trim().toUpperCase();
    return u === '' || u === 'N' || u === 'A' || u === 'N/A' || u === 'NULL' || u === 'UNDEFINED';
  };

  return {
    challanNo: isInvalidBadge(challanNo) ? '' : challanNo,
    lineRef,
    itemName: itemName || itemFallback || displayStr,
    sizeMm: isInvalidBadge(sizeMm) ? '' : sizeMm,
    colourCode: isInvalidBadge(colourCode) ? (isInvalidBadge(colorFallback) ? '' : colorFallback) : colourCode,
  };
};

/**
 * Clean, well-known ERP Challan & Item Specification Component
 */
export const ChallanItemSpec = ({
  displayStr,
  customerName,
  customerCode,
  item,
  colourCode,
  sizeInMM,
  showCustomer = true,
  showDetails = false,
  customerCodeOnly = false,
}) => {
  const parsed = parseChallanItemDisplay(displayStr, item, colourCode);
  const size = parsed.sizeMm || (sizeInMM ? `${sizeInMM} MM` : '');
  const colour = parsed.colourCode || colourCode;

  const isInvalidBadge = (val) => {
    if (!val) return true;
    const u = String(val).trim().toUpperCase();
    return u === '' || u === 'N' || u === 'A' || u === 'N/A' || u === 'NULL' || u === 'UNDEFINED';
  };

  const validSize = isInvalidBadge(size) ? '' : size;
  const validColour = isInvalidBadge(colour) ? '' : colour;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 3, maxWidth: showDetails ? '100%' : 320 }}>
      {/* Top Line: Challan Badge + (Line Ref if details) + Item Name */}
      <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
        {parsed.challanNo && (
          <span
            style={{
              fontSize: 10.5,
              fontWeight: 800,
              color: '#0369a1',
              backgroundColor: '#e0f2fe',
              border: '1px solid #bae6fd',
              padding: '1px 6px',
              borderRadius: 4,
              whiteSpace: 'nowrap',
            }}
          >
            {parsed.challanNo}
          </span>
        )}

        {showDetails && parsed.lineRef && (
          <span
            style={{
              fontSize: 10,
              fontWeight: 700,
              color: '#475569',
              backgroundColor: '#f1f5f9',
              border: '1px solid #cbd5e1',
              padding: '1px 5px',
              borderRadius: 4,
            }}
          >
            #{parsed.lineRef}
          </span>
        )}

        <span
          style={{
            fontWeight: 700,
            color: '#0f172a',
            fontSize: 12,
            wordBreak: 'break-word',
            lineHeight: 1.25,
          }}
        >
          {parsed.itemName}
        </span>
      </div>

      {/* Bottom Line: Customer + (Size & Colour Code Badges if details) */}
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          gap: 6,
          flexWrap: 'wrap',
          fontSize: 11,
          color: '#64748b',
        }}
      >
        {showCustomer && (customerCodeOnly ? customerCode : customerName) && (
          <span style={{ fontWeight: customerCodeOnly ? 700 : 600, color: customerCodeOnly ? '#0369a1' : '#475569', backgroundColor: customerCodeOnly ? '#e0f2fe' : 'transparent', border: customerCodeOnly ? '1px solid #bae6fd' : 'none', padding: customerCodeOnly ? '1px 6px' : '0', borderRadius: customerCodeOnly ? 4 : 0, fontSize: customerCodeOnly ? 10.5 : 11 }}>
            {customerCodeOnly ? customerCode : `${customerName} ${customerCode ? `(${customerCode})` : ''}`}
          </span>
        )}

        {showDetails && validSize && (
          <span
            style={{
              fontWeight: 700,
              color: '#059669',
              backgroundColor: '#ecfdf5',
              border: '1px solid #a7f3d0',
              padding: '0px 5px',
              borderRadius: 4,
              fontSize: 10.5,
            }}
          >
            {validSize}
          </span>
        )}

        {showDetails && validColour && (
          <span
            style={{
              fontWeight: 800,
              color: '#6d28d9',
              backgroundColor: '#f5f3ff',
              border: '1px solid #ddd6fe',
              padding: '0px 6px',
              borderRadius: 4,
              fontSize: 10.5,
            }}
          >
            {validColour}
          </span>
        )}
      </div>
    </div>
  );
};

export default ChallanItemSpec;