import React, { useState, useRef, useEffect } from 'react';
import { ChevronDown, Check } from 'lucide-react';

const BRAND = '#2E6FA0';
const FONT = "'Poppins', system-ui, -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif";

export const CustomSelect = ({
  id,
  value,
  onChange,
  placeholder = '-- Select --',
  options = [],
  error,
  disabled = false,
  style = {},
  menuStyle = {},
  renderOption
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const [openUpward, setOpenUpward] = useState(false);
  const containerRef = useRef(null);

  // Close when clicked outside & check placement
  useEffect(() => {
    const handleClickOutside = (e) => {
      if (containerRef.current && !containerRef.current.contains(e.target)) {
        setIsOpen(false);
      }
    };
    if (isOpen) {
      document.addEventListener('mousedown', handleClickOutside);
      document.addEventListener('touchstart', handleClickOutside);

      // Auto-detect if menu should open upward based on screen edge
      if (containerRef.current) {
        const rect = containerRef.current.getBoundingClientRect();
        const spaceBelow = window.innerHeight - rect.bottom;
        const spaceAbove = rect.top;
        if (spaceBelow < 260 && spaceAbove > 260) {
          setOpenUpward(true);
        } else {
          setOpenUpward(false);
        }
      }
    }
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('touchstart', handleClickOutside);
    };
  }, [isOpen]);

  // Selected item object
  const selectedOption = options.find((opt) => {
    const optVal = typeof opt === 'object' ? opt.value : opt;
    return String(optVal) === String(value);
  });

  const selectedLabel = selectedOption
    ? (typeof selectedOption === 'object' ? selectedOption.label : selectedOption)
    : null;

  const selectedSubLabel = selectedOption && typeof selectedOption === 'object'
    ? selectedOption.subLabel
    : null;

  const handleSelect = (val) => {
    if (disabled) return;
    onChange(val);
    setIsOpen(false);
  };

  return (
    <div
      ref={containerRef}
      style={{
        position: 'relative',
        width: '100%',
        maxWidth: '100%',
        boxSizing: 'border-box',
        fontFamily: FONT
      }}
    >
      {/* Trigger Box */}
      <button
        type="button"
        id={id}
        disabled={disabled}
        onClick={() => !disabled && setIsOpen((prev) => !prev)}
        style={{
          width: '100%',
          minHeight: selectedSubLabel ? 46 : 40,
          height: selectedSubLabel ? 'auto' : 40,
          padding: selectedSubLabel ? '5px 12px' : '0 12px',
          background: disabled ? '#f8fafc' : (error ? '#fff1f2' : '#ffffff'),
          border: `1px solid ${error ? '#ef4444' : (isOpen ? BRAND : '#d1d5db')}`,
          borderRadius: 8,
          boxShadow: isOpen ? `0 0 0 3px rgba(46, 111, 160, 0.12)` : 'none',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 8,
          cursor: disabled ? 'not-allowed' : 'pointer',
          outline: 'none',
          boxSizing: 'border-box',
          transition: 'all 0.15s ease',
          textAlign: 'left',
          ...style
        }}
      >
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: 8,
            minWidth: 0,
            flex: 1
          }}
        >
          {selectedOption && typeof selectedOption === 'object' && selectedOption.dotColor && (
            <span
              style={{
                width: 8,
                height: 8,
                borderRadius: '50%',
                backgroundColor: selectedOption.dotColor,
                flexShrink: 0
              }}
            />
          )}
          <div
            style={{
              minWidth: 0,
              display: 'flex',
              flexDirection: 'column',
              justifyContent: 'center',
              lineHeight: 1.2
            }}
          >
            <span
              style={{
                fontSize: 13,
                fontWeight: selectedLabel ? 600 : 400,
                color: selectedLabel ? '#0f172a' : '#9ca3af',
                overflow: 'hidden',
                textOverflow: 'ellipsis',
                whiteSpace: 'nowrap'
              }}
            >
              {selectedLabel || placeholder}
            </span>
            {selectedSubLabel && (
              <span
                style={{
                  fontSize: 11,
                  color: '#64748b',
                  fontWeight: 500,
                  marginTop: 2,
                  overflow: 'hidden',
                  textOverflow: 'ellipsis',
                  whiteSpace: 'nowrap'
                }}
              >
                {selectedSubLabel}
              </span>
            )}
          </div>
        </div>

        <ChevronDown
          size={14}
          style={{
            color: isOpen ? BRAND : '#6b7280',
            transform: isOpen ? 'rotate(180deg)' : 'rotate(0deg)',
            transition: 'transform 0.2s ease',
            flexShrink: 0
          }}
        />
      </button>

      {/* Dropdown Menu */}
      {isOpen && (
        <div
          style={{
            position: 'absolute',
            top: openUpward ? 'auto' : 'calc(100% + 4px)',
            bottom: openUpward ? 'calc(100% + 4px)' : 'auto',
            left: 0,
            right: 0,
            width: '100%',
            maxWidth: '100%',
            background: '#ffffff',
            border: '1.5px solid #cbd5e1',
            borderRadius: 10,
            boxShadow: '0 12px 28px -6px rgba(15, 23, 42, 0.18), 0 4px 10px -2px rgba(15, 23, 42, 0.08)',
            zIndex: 9999,
            maxHeight: 240,
            overflowY: 'auto',
            WebkitOverflowScrolling: 'touch',
            padding: '5px',
            boxSizing: 'border-box',
            animation: 'taskFadeIn 0.15s ease-out',
            ...menuStyle
          }}
        >
          {options.length === 0 ? (
            <div style={{ padding: '10px 12px', fontSize: 12, color: '#94a3b8', textAlign: 'center' }}>
              No options available
            </div>
          ) : (
            options.map((option, idx) => {
              const optVal = typeof option === 'object' ? option.value : option;
              const optLabel = typeof option === 'object' ? option.label : option;
              const optSub = typeof option === 'object' ? option.subLabel : null;
              const optDot = typeof option === 'object' ? option.dotColor : null;
              const isSelected = String(optVal) === String(value);

              return (
                <div
                  key={`${optVal}_${idx}`}
                  onClick={() => handleSelect(optVal)}
                  style={{
                    padding: '8px 10px',
                    borderRadius: 6,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: 8,
                    cursor: 'pointer',
                    background: isSelected ? '#edf5fb' : 'transparent',
                    color: isSelected ? BRAND : '#334155',
                    fontSize: 12.5,
                    fontWeight: isSelected ? 700 : 500,
                    transition: 'all 0.12s ease'
                  }}
                  onMouseEnter={(e) => {
                    if (!isSelected) {
                      e.currentTarget.style.background = '#f1f5f9';
                      e.currentTarget.style.color = BRAND;
                    }
                  }}
                  onMouseLeave={(e) => {
                    if (!isSelected) {
                      e.currentTarget.style.background = 'transparent';
                      e.currentTarget.style.color = '#334155';
                    }
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8, minWidth: 0, flex: 1 }}>
                    {optDot && (
                      <span
                        style={{
                          width: 8,
                          height: 8,
                          borderRadius: '50%',
                          backgroundColor: optDot,
                          flexShrink: 0
                        }}
                      />
                    )}
                    <div style={{ minWidth: 0, display: 'flex', flexDirection: 'column' }}>
                      <div style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                        {optLabel}
                      </div>
                      {optSub && (
                        <div style={{ fontSize: 11, color: isSelected ? BRAND : '#64748b', fontWeight: 500, marginTop: 2 }}>
                          {optSub}
                        </div>
                      )}
                    </div>
                  </div>

                  {isSelected && (
                    <Check size={14} color={BRAND} strokeWidth={2.5} style={{ flexShrink: 0 }} />
                  )}
                </div>
              );
            })
          )}
        </div>
      )}
    </div>
  );
};
