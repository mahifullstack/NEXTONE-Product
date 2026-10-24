import React, { useEffect, useRef, useState } from 'react';
import { CheckCircle2, AlertTriangle, AlertCircle, Info, X } from 'lucide-react';

const BRAND = '#2E6FA0';

export const Toast = ({ message, type = 'info', onClose, duration = 4500 }) => {
  const [progress, setProgress] = useState(100);
  const startTimeRef = useRef(null);
  const intervalRef = useRef(null);

  useEffect(() => {
    startTimeRef.current = Date.now();
    intervalRef.current = setInterval(() => {
      if (!startTimeRef.current) return;
      const elapsed = Date.now() - startTimeRef.current;
      const remaining = Math.max(0, 100 - (elapsed / duration) * 100);
      setProgress(remaining);
      if (remaining <= 0) {
        clearInterval(intervalRef.current);
        intervalRef.current = null;
      }
    }, 40);

    return () => {
      if (intervalRef.current) {
        clearInterval(intervalRef.current);
        intervalRef.current = null;
      }
      startTimeRef.current = null;
    };
  }, [duration]);



  const config = {
    success: {
      icon: CheckCircle2,
      color: '#10b981',
      bg: '#ecfdf5',
      border: '#a7f3d0',
      title: 'Success'
    },
    error: {
      icon: AlertCircle,
      color: '#ef4444',
      bg: '#fef2f2',
      border: '#fecaca',
      title: 'System Alert'
    },
    danger: {
      icon: AlertCircle,
      color: '#ef4444',
      bg: '#fef2f2',
      border: '#fecaca',
      title: 'System Alert'
    },
    warning: {
      icon: AlertTriangle,
      color: '#d97706',
      bg: '#fffbeb',
      border: '#fde68a',
      title: 'Notice'
    },
    info: {
      icon: Info,
      color: BRAND,
      bg: '#eef5fa',
      border: '#deeaf4',
      title: 'Notification'
    }
  };

  const current = config[type] || config.info;
  const IconComponent = current.icon;

  return (
    <div
      style={{
        background: '#ffffff',
        borderRadius: 14,
        border: '1.5px solid #e2e8f0',
        boxShadow: '0 12px 32px -4px rgba(15, 23, 42, 0.16), 0 4px 10px -2px rgba(15, 23, 42, 0.06)',
        display: 'flex',
        flexDirection: 'column',
        overflow: 'hidden',
        pointerEvents: 'auto',
        transition: 'all 0.2s cubic-bezier(0.16, 1, 0.3, 1)',
        position: 'relative'
      }}
    >
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          gap: 12,
          padding: '12px 14px',
          minHeight: 52
        }}
      >
        {/* Left Icon Pill */}
        <div
          style={{
            width: 32,
            height: 32,
            borderRadius: 10,
            background: current.bg,
            border: `1px solid ${current.border}`,
            color: current.color,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            flexShrink: 0
          }}
        >
          <IconComponent size={17} strokeWidth={2.2} />
        </div>

        {/* Text Content */}
        <div style={{ flex: 1, minWidth: 0, paddingRight: 4 }}>
          <div
            style={{
              fontSize: 12.5,
              fontWeight: 650,
              color: '#0f172a',
              lineHeight: 1.35,
              letterSpacing: '-0.01em',
              wordBreak: 'break-word'
            }}
          >
            {message}
          </div>
        </div>

        {/* Close Button */}
        {onClose && (
          <button
            type="button"
            onClick={onClose}
            style={{
              width: 26,
              height: 26,
              borderRadius: 8,
              border: 'none',
              background: 'transparent',
              color: '#94a3b8',
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              flexShrink: 0,
              padding: 0,
              transition: 'all 0.15s'
            }}
            onMouseEnter={e => {
              e.currentTarget.style.background = '#f1f5f9';
              e.currentTarget.style.color = '#334155';
            }}
            onMouseLeave={e => {
              e.currentTarget.style.background = 'transparent';
              e.currentTarget.style.color = '#94a3b8';
            }}
            title="Dismiss"
          >
            <X size={15} />
          </button>
        )}
      </div>

      {/* Subtle Progress Bar */}
      <div
        style={{
          width: '100%',
          height: 3,
          background: '#f1f5f9',
          position: 'relative',
          overflow: 'hidden'
        }}
      >
        <div
          style={{
            width: `${progress}%`,
            height: '100%',
            background: current.color,
            transition: 'width 0.05s linear'
          }}
        />
      </div>
    </div>
  );
};
