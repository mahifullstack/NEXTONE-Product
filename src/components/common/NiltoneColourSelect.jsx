import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { colourInventoryApi } from '../../api/colourInventoryApi.js';

// Module-level cache to prevent duplicate fetches across multiple line items
let cachedColours = null;
let lastFetchTime = 0;
const CACHE_TTL_MS = 15000; // 15 seconds fresh cache TTL
let fetchPromise = null;
const listeners = new Set();

export const fetchInventoryColours = async (forceRefresh = false) => {
  const isStale = (Date.now() - lastFetchTime) > CACHE_TTL_MS;
  if (cachedColours && !forceRefresh && !isStale) {
    return cachedColours;
  }
  if (fetchPromise && !forceRefresh) {
    return fetchPromise;
  }

  fetchPromise = (async () => {
    try {
      const res = await colourInventoryApi.getColours({ limit: 250 });
      const rawList = res?.data || res || [];
      const list = Array.isArray(rawList) ? rawList : (Array.isArray(rawList?.data) ? rawList.data : []);
      cachedColours = list;
      lastFetchTime = Date.now();
      listeners.forEach(fn => fn(cachedColours));
      return cachedColours;
    } catch (err) {
      console.warn('[NiltoneColourSelect] Could not fetch colours from inventory:', err.message);
      return cachedColours || [];
    } finally {
      fetchPromise = null;
    }
  })();

  return fetchPromise;
};

// Invalidate cache when colours are created/updated in Colour Inventory
export const invalidateColourCache = () => {
  cachedColours = null;
  lastFetchTime = 0;
  fetchInventoryColours(true);
};

/**
 * Custom hook to consume the colours list from Colour Inventory
 */
export const useInventoryColours = () => {
  const [colours, setColours] = useState(() => cachedColours || []);
  const [isLoading, setIsLoading] = useState(!cachedColours);

  useEffect(() => {
    let isMounted = true;
    const updateHandler = (fresh) => {
      if (isMounted) setColours(fresh || []);
    };
    listeners.add(updateHandler);

    fetchInventoryColours().then(data => {
      if (isMounted) {
        setColours(data || []);
        setIsLoading(false);
      }
    });

    return () => {
      isMounted = false;
      listeners.delete(updateHandler);
    };
  }, []);

  return { colours, isLoading, refresh: () => fetchInventoryColours(true) };
};

/**
 * Dropdown component to select Niltone Colour Code fetched directly from Colour Inventory
 */
export const NiltoneColourSelect = ({
  value = '',
  onChange,
  placeholder = '-- Select Niltone Colour --',
  style = {},
  className = '',
  disabled = false,
  required = false,
  allowCustom = true,
  onlyInStock = true,
  name,
  id
}) => {
  const { colours, isLoading } = useInventoryColours();
  const [isCustomMode, setIsCustomMode] = useState(false);

  // Normalize current value string
  const strValue = (value !== null && value !== undefined) ? String(value) : '';

  // Filter available colours that have active stock > 0
  const displayColours = useMemo(() => {
    return colours.filter(c => {
      if (c.isActive === false || c.active === false) return false;
      if (!onlyInStock) return true;
      const stock = Number(c.availableStockQty ?? c.stockSummary?.totalAvailable ?? 0);
      return stock > 0;
    });
  }, [colours, onlyInStock]);

  // Check if current value exists in the displayed colours list
  const hasMatchedColour = useMemo(() => {
    if (!strValue.trim()) return true;
    return displayColours.some(c => {
      const code = (c.colourCode || c.niltoneColourCode || '').trim().toUpperCase();
      return code === strValue.trim().toUpperCase();
    });
  }, [displayColours, strValue]);

  const handleSelectChange = (e) => {
    const selectedVal = e.target.value;
    if (selectedVal === '__CUSTOM__') {
      setIsCustomMode(true);
      return;
    }
    // Propagate change (supports both (e) and (val) handlers)
    if (onChange) {
      onChange(e);
      if (onChange.length === 1 && typeof onChange === 'function') {
        // Also support handler expecting just the string value
        try { onChange(selectedVal); } catch {}
      }
    }
  };

  const handleCustomInputChange = (e) => {
    if (onChange) {
      onChange(e);
      if (onChange.length === 1 && typeof onChange === 'function') {
        try { onChange(e.target.value); } catch {}
      }
    }
  };

  const defaultSelectStyle = {
    width: '100%',
    padding: '6px 8px',
    borderRadius: 6,
    border: '1.5px solid #a7f3d0',
    backgroundColor: '#ffffff',
    fontSize: 12,
    fontWeight: 600,
    color: '#065f46',
    cursor: disabled ? 'not-allowed' : 'pointer',
    outline: 'none',
    boxSizing: 'border-box',
    display: 'inline-block',
    appearance: 'auto',
    WebkitAppearance: 'menulist',
    MozAppearance: 'menulist',
    ...style
  };

  if (isCustomMode) {
    return (
      <div style={{ display: 'flex', alignItems: 'center', gap: 4, width: '100%' }}>
        <input
          type="text"
          name={name}
          id={id}
          value={strValue}
          onChange={handleCustomInputChange}
          placeholder="e.g. RAL 7016 / Custom"
          disabled={disabled}
          required={required}
          autoFocus
          style={{
            ...defaultSelectStyle,
            cursor: 'text',
            flex: 1,
            color: '#0f172a',
            borderColor: '#0284c7'
          }}
        />
        <button
          type="button"
          onClick={() => setIsCustomMode(false)}
          title="Switch back to Colour Inventory dropdown"
          style={{
            padding: '5px 7px',
            fontSize: 10.5,
            borderRadius: 4,
            border: '1px solid #cbd5e1',
            backgroundColor: '#f1f5f9',
            color: '#475569',
            cursor: 'pointer',
            flexShrink: 0
          }}
        >
          List
        </button>
      </div>
    );
  }

  return (
    <select
      name={name}
      id={id}
      value={strValue}
      onChange={handleSelectChange}
      disabled={disabled}
      required={required}
      className={className}
      style={defaultSelectStyle}
    >
      <option value="">{isLoading ? 'Loading inventory colours...' : placeholder}</option>

      {/* Preserve existing/legacy value if not present in the inventory list */}
      {strValue.trim() && !hasMatchedColour && (
        <option value={strValue}>
          {strValue}
        </option>
      )}

      {/* Live colours with available stock from Colour Inventory */}
      {displayColours.map((c) => {
        const code = (c.colourCode || c.niltoneColourCode || '').trim();
        if (!code) return null;
        // Clean colour name - remove any brackets/parentheses and extra spaces
        const rawName = (c.colourName || '').replace(/\s*\([^)]*\)/g, '').trim();
        const displayLabel = rawName && rawName.toUpperCase() !== code.toUpperCase()
          ? `${code} - ${rawName}`
          : code;
        return (
          <option key={c._id || c.id || code} value={code}>
            {displayLabel}
          </option>
        );
      })}

      {allowCustom && (
        <option value="__CUSTOM__">
          + Enter Custom / Other Code...
        </option>
      )}
    </select>
  );
};

export default NiltoneColourSelect;
