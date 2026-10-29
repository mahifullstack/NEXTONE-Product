import React, { useState, useEffect, useMemo, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { Search, Building, X, ExternalLink, Check, Users, Sparkles, ArrowRight, ShieldCheck, RefreshCw } from 'lucide-react';
import { useTaskContext } from '../../context/TaskContext.jsx';
import { companyApi } from '../../utils/api.js';

const BRAND = '#2E6FA0';

export const CompanySearchModal = ({ isOpen, onClose }) => {
  const navigate = useNavigate();
  const {
    activeCompanyContext,
    selectCompanyContext,
    clearCompanyContext,
    addToast
  } = useTaskContext();

  const [searchQuery, setSearchQuery] = useState('');
  const [companies, setCompanies] = useState([]);
  const [loading, setLoading] = useState(false);
  const inputRef = useRef(null);

  // Fetch companies when modal opens
  useEffect(() => {
    if (isOpen) {
      setSearchQuery('');
      setLoading(true);
      companyApi.getCompanies({ limit: 100 })
        .then(res => {
          if (res?.success && Array.isArray(res.data)) {
            setCompanies(res.data);
          }
        })
        .catch(err => console.warn('Could not load companies:', err))
        .finally(() => setLoading(false));

      // Auto focus input after short delay
      setTimeout(() => inputRef.current?.focus(), 50);
    }
  }, [isOpen]);

  // Handle ESC key to close
  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  const filteredCompanies = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return companies;
    return companies.filter(c =>
      (c.name || '').toLowerCase().includes(q) ||
      (c.code || '').toLowerCase().includes(q) ||
      (c.email || '').toLowerCase().includes(q) ||
      (c.city || '').toLowerCase().includes(q)
    );
  }, [companies, searchQuery]);

  if (!isOpen) return null;

  const handleSelect = async (comp) => {
    try {
      await selectCompanyContext(comp);
      onClose();
      navigate('/tasks/dashboard');
      if (addToast) {
        addToast(`Switched workspace to ${comp.name}`, 'success');
      }
    } catch (err) {
      console.error('Failed to switch company context:', err);
    }
  };

  const handleExitCurrent = async () => {
    try {
      await clearCompanyContext();
      onClose();
      navigate('/tasks/companies');
      if (addToast) {
        addToast('Exited to Platform Company Management', 'info');
      }
    } catch (err) {
      console.error('Failed to clear company context:', err);
    }
  };

  return (
    <div
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 999999,
        backgroundColor: 'rgba(15, 23, 42, 0.65)',
        backdropFilter: 'blur(6px)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '16px',
        animation: 'fadeIn 0.15s ease-out'
      }}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        style={{
          width: '100%',
          maxWidth: 620,
          backgroundColor: '#ffffff',
          borderRadius: 16,
          boxShadow: '0 25px 60px -15px rgba(15, 23, 42, 0.35), 0 0 0 1px rgba(226, 232, 240, 0.8)',
          display: 'flex',
          flexDirection: 'column',
          overflow: 'hidden',
          animation: 'modalSlideUp 0.18s cubic-bezier(0.16, 1, 0.3, 1)'
        }}
        onClick={(e) => e.stopPropagation()}
      >
        {/* ── Modal Header ── */}
        <div style={{
          padding: '18px 22px 14px',
          borderBottom: '1px solid #e2e8f0',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          background: 'linear-gradient(to bottom, #fcfdfd, #ffffff)'
        }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            <div style={{
              width: 38,
              height: 38,
              borderRadius: 10,
              backgroundColor: '#eef5fa',
              color: BRAND,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              border: '1px solid #dbeafe'
            }}>
              <Building size={20} strokeWidth={2.2} />
            </div>
            <div>
              <h2 style={{ margin: 0, fontSize: 16.5, fontWeight: 800, color: '#0f172a', letterSpacing: '-0.01em' }}>
                Search & Select Company Workspace
              </h2>
              <p style={{ margin: '2px 0 0', fontSize: 11.5, color: '#64748b' }}>
                Select a company to view and manage its scoped Tasks, Dashboard & Users
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            title="Close (Esc)"
            style={{
              width: 32,
              height: 32,
              borderRadius: 8,
              border: '1px solid #e2e8f0',
              background: '#f8fafc',
              color: '#64748b',
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              transition: 'all 0.15s ease'
            }}
            onMouseEnter={e => { e.currentTarget.style.backgroundColor = '#fee2e2'; e.currentTarget.style.color = '#dc2626'; }}
            onMouseLeave={e => { e.currentTarget.style.backgroundColor = '#f8fafc'; e.currentTarget.style.color = '#64748b'; }}
          >
            <X size={16} strokeWidth={2.2} />
          </button>
        </div>

        {/* ── Center Search Input Box ── */}
        <div style={{ padding: '16px 22px 12px', backgroundColor: '#ffffff', borderBottom: '1px solid #f1f5f9' }}>
          <div style={{
            position: 'relative',
            display: 'flex',
            alignItems: 'center',
            backgroundColor: '#f8fafc',
            border: `2px solid ${BRAND}`,
            borderRadius: 10,
            boxShadow: '0 0 0 3px rgba(46, 111, 160, 0.12)'
          }}>
            <Search size={18} color={BRAND} style={{ position: 'absolute', left: 14 }} />
            <input
              ref={inputRef}
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search company by name, code, email, or city..."
              style={{
                width: '100%',
                height: 46,
                padding: '0 40px 0 44px',
                border: 'none',
                outline: 'none',
                background: 'transparent',
                fontSize: 14,
                fontWeight: 600,
                color: '#0f172a',
                fontFamily: 'inherit'
              }}
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                style={{
                  position: 'absolute',
                  right: 12,
                  border: 'none',
                  background: '#e2e8f0',
                  color: '#475569',
                  borderRadius: '50%',
                  width: 20,
                  height: 20,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  cursor: 'pointer'
                }}
              >
                <X size={12} strokeWidth={2.5} />
              </button>
            )}
          </div>

          {/* Currently Active Status strip */}
          {activeCompanyContext && (
            <div style={{
              marginTop: 10,
              padding: '8px 12px',
              borderRadius: 8,
              backgroundColor: '#eff6ff',
              border: '1px solid #bfdbfe',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              fontSize: 12
            }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 6, color: '#1e40af' }}>
                <span style={{ fontWeight: 700 }}>Currently Active:</span>
                <span style={{ fontWeight: 800, color: '#1d4ed8' }}>{activeCompanyContext.name}</span>
                {activeCompanyContext.code && (
                  <span style={{ fontSize: 10, padding: '1px 5px', borderRadius: 4, background: '#dbeafe', color: '#1e40af' }}>
                    {activeCompanyContext.code}
                  </span>
                )}
              </div>
              <button
                type="button"
                onClick={handleExitCurrent}
                style={{
                  border: '1px solid #fca5a5',
                  background: '#fee2e2',
                  color: '#b91c1c',
                  padding: '3px 8px',
                  borderRadius: 6,
                  fontSize: 11,
                  fontWeight: 700,
                  cursor: 'pointer'
                }}
              >
                Exit Workspace
              </button>
            </div>
          )}
        </div>

        {/* ── Company Results List (Center Screen) ── */}
        <div style={{
          maxHeight: 330,
          overflowY: 'auto',
          padding: '12px 22px',
          display: 'flex',
          flexDirection: 'column',
          gap: 8,
          backgroundColor: '#f8fafc'
        }}>
          {loading ? (
            <div style={{ padding: '36px', textAlign: 'center', color: '#64748b', fontSize: 13, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 10 }}>
              <div style={{ width: 28, height: 28, border: `3px solid ${BRAND}`, borderTopColor: 'transparent', borderRadius: '50%', animation: 'spin 0.8s linear infinite' }} />
              <span>Loading companies...</span>
            </div>
          ) : filteredCompanies.length === 0 ? (
            <div style={{ padding: '36px 16px', textAlign: 'center', color: '#94a3b8', fontSize: 13 }}>
              <Building size={32} color="#cbd5e1" style={{ margin: '0 auto 8px' }} />
              <div style={{ fontWeight: 700, color: '#475569' }}>No companies matching "{searchQuery}"</div>
              <div style={{ fontSize: 11.5, marginTop: 4 }}>Verify spelling or register the enterprise in Company Management.</div>
            </div>
          ) : (
            filteredCompanies.map(comp => {
              const compId = comp._id || comp.id;
              const isCurrent = (activeCompanyContext?._id || activeCompanyContext?.id) === compId;

              return (
                <div
                  key={compId}
                  onClick={() => handleSelect(comp)}
                  style={{
                    padding: '12px 14px',
                    borderRadius: 10,
                    backgroundColor: isCurrent ? '#eff6ff' : '#ffffff',
                    border: isCurrent ? '1.5px solid #3b82f6' : '1px solid #e2e8f0',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: 12,
                    cursor: 'pointer',
                    boxShadow: isCurrent ? '0 2px 8px rgba(59, 130, 246, 0.12)' : '0 1px 3px rgba(0,0,0,0.03)',
                    transition: 'all 0.15s ease'
                  }}
                  onMouseEnter={e => {
                    if (!isCurrent) {
                      e.currentTarget.style.backgroundColor = '#f1f5f9';
                      e.currentTarget.style.borderColor = '#cbd5e1';
                    }
                  }}
                  onMouseLeave={e => {
                    if (!isCurrent) {
                      e.currentTarget.style.backgroundColor = '#ffffff';
                      e.currentTarget.style.borderColor = '#e2e8f0';
                    }
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: 12, minWidth: 0 }}>
                    <div style={{
                      width: 40,
                      height: 40,
                      borderRadius: 10,
                      backgroundColor: isCurrent ? '#2563eb' : '#eef5fa',
                      color: isCurrent ? '#ffffff' : BRAND,
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      fontSize: 15,
                      fontWeight: 800,
                      flexShrink: 0
                    }}>
                      {comp.name ? comp.name[0].toUpperCase() : 'C'}
                    </div>

                    <div style={{ minWidth: 0 }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 7, flexWrap: 'wrap' }}>
                        <span style={{
                          fontSize: 13.5,
                          fontWeight: 750,
                          color: isCurrent ? '#1d4ed8' : '#0f172a',
                          whiteSpace: 'nowrap',
                          overflow: 'hidden',
                          textOverflow: 'ellipsis'
                        }}>
                          {comp.name}
                        </span>
                        {comp.code && (
                          <span style={{
                            fontSize: 10,
                            fontWeight: 750,
                            padding: '1px 6px',
                            borderRadius: 4,
                            backgroundColor: '#f1f5f9',
                            color: '#475569',
                            border: '1px solid #e2e8f0'
                          }}>
                            {comp.code}
                          </span>
                        )}
                        <span style={{
                          fontSize: 10,
                          fontWeight: 700,
                          padding: '1px 6px',
                          borderRadius: 4,
                          backgroundColor: comp.status === 'active' || !comp.status ? '#ecfdf5' : '#fee2e2',
                          color: comp.status === 'active' || !comp.status ? '#059669' : '#dc2626'
                        }}>
                          {comp.status || 'Active'}
                        </span>
                      </div>

                      <div style={{ fontSize: 11, color: '#64748b', marginTop: 2, display: 'flex', alignItems: 'center', gap: 8 }}>
                        {comp.email && <span>{comp.email}</span>}
                        {comp.city && <span>• {comp.city}</span>}
                        {typeof comp.userCount === 'number' && <span>• {comp.userCount} users</span>}
                      </div>
                    </div>
                  </div>

                  <div style={{ flexShrink: 0 }}>
                    {isCurrent ? (
                      <span style={{
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: 5,
                        padding: '6px 12px',
                        borderRadius: 8,
                        backgroundColor: '#2563eb',
                        color: '#ffffff',
                        fontSize: 11.5,
                        fontWeight: 750
                      }}>
                        <Check size={13} strokeWidth={2.5} />
                        Active
                      </span>
                    ) : (
                      <button
                        type="button"
                        style={{
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: 5,
                          padding: '6px 12px',
                          borderRadius: 8,
                          backgroundColor: '#ffffff',
                          border: `1.5px solid ${BRAND}`,
                          color: BRAND,
                          fontSize: 11.5,
                          fontWeight: 750,
                          cursor: 'pointer',
                          transition: 'all 0.15s ease'
                        }}
                        onMouseEnter={e => {
                          e.currentTarget.style.backgroundColor = BRAND;
                          e.currentTarget.style.color = '#ffffff';
                        }}
                        onMouseLeave={e => {
                          e.currentTarget.style.backgroundColor = '#ffffff';
                          e.currentTarget.style.color = BRAND;
                        }}
                      >
                        <span>View Tasks</span>
                        <ArrowRight size={13} strokeWidth={2.5} />
                      </button>
                    )}
                  </div>
                </div>
              );
            })
          )}
        </div>

        {/* ── Modal Footer ── */}
        <div style={{
          padding: '12px 22px',
          backgroundColor: '#ffffff',
          borderTop: '1px solid #e2e8f0',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          fontSize: 11.5,
          color: '#64748b'
        }}>
          <div>
            Press <kbd style={{ padding: '2px 5px', borderRadius: 4, background: '#f1f5f9', border: '1px solid #cbd5e1', fontSize: 10, fontWeight: 700 }}>ESC</kbd> to exit
          </div>
          <button
            type="button"
            onClick={onClose}
            style={{
              padding: '5px 14px',
              borderRadius: 7,
              border: '1px solid #cbd5e1',
              backgroundColor: '#f8fafc',
              color: '#334155',
              fontWeight: 700,
              fontSize: 12,
              cursor: 'pointer'
            }}
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
};
