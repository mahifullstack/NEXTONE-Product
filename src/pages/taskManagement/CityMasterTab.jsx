import React, { useState, useEffect, useMemo } from 'react';
import {
  Building2,
  Plus,
  Search,
  RefreshCw,
  Edit2,
  Trash2,
  CheckCircle2,
  XCircle,
  MapPin,
  ArrowRight,
  Filter,
  Check,
  X,
  AlertTriangle,
  Globe,
  Tag
} from 'lucide-react';
import { cityApi } from '../../api/cityApi.js';
import { useTaskContext } from '../../context/TaskContext.jsx';

const BRAND = '#2e6fa0';

export const CityMasterTab = ({ onNavigateToAreas }) => {
  const { addToast } = useTaskContext();

  const [cities, setCities] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [stateFilter, setStateFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState('all');

  // Modals state
  const [showModal, setShowModal] = useState(false);
  const [editingCity, setEditingCity] = useState(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Delete Confirm Modal state
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [deletingCity, setDeletingCity] = useState(null);

  // Form State for Add / Edit
  const [formData, setFormData] = useState({
    cityName: '',
    cityCode: '',
    state: 'Gujarat',
    country: 'India',
    pincode: '',
    isActive: true
  });

  // Load Cities
  const loadCities = async (showRefresh = false) => {
    if (showRefresh) setIsRefreshing(true);
    else setIsLoading(true);
    try {
      const res = await cityApi.getCities({ all: 'true' });
      const list = res?.data || (Array.isArray(res) ? res : []);
      setCities(list);
    } catch (err) {
      console.error('Failed to load cities:', err);
      addToast?.(err?.message || 'Failed to load cities from master', 'error');
    } finally {
      setIsLoading(false);
      setIsRefreshing(false);
    }
  };

  useEffect(() => {
    loadCities();

    // Auto-refresh cities periodically
    const interval = setInterval(() => {
      if (!document.hidden) {
        loadCities(true);
      }
    }, 25000);

    const handleFocus = () => {
      if (!document.hidden) {
        loadCities(true);
      }
    };
    window.addEventListener('focus', handleFocus);

    return () => {
      clearInterval(interval);
      window.removeEventListener('focus', handleFocus);
    };
  }, []);

  // Unique States list for filter
  const uniqueStates = useMemo(() => {
    const set = new Set();
    cities.forEach(c => {
      if (c.state) set.add(c.state.trim());
    });
    return Array.from(set).sort();
  }, [cities]);

  // Filtered Cities
  const filteredCities = useMemo(() => {
    return cities.filter(c => {
      const q = searchQuery.toLowerCase().trim();
      const name = (c.cityName || c.name || '').toLowerCase();
      const code = (c.cityCode || '').toLowerCase();
      const st = (c.state || '').toLowerCase();
      const pin = (c.pincode || '').toLowerCase();

      const matchesSearch =
        !q ||
        name.includes(q) ||
        code.includes(q) ||
        st.includes(q) ||
        pin.includes(q);

      const matchesState = stateFilter === 'all' || (c.state || '').toLowerCase() === stateFilter.toLowerCase();
      const matchesStatus =
        statusFilter === 'all' ||
        (statusFilter === 'active' && c.isActive !== false) ||
        (statusFilter === 'inactive' && c.isActive === false);

      return matchesSearch && matchesState && matchesStatus;
    });
  }, [cities, searchQuery, stateFilter, statusFilter]);

  // Auto-generate City Code from name
  const handleCityNameChange = (val) => {
    const clean = val.replace(/[^a-zA-Z\s]/g, '');
    const code = clean
      .trim()
      .split(/\s+/)
      .map(w => w.slice(0, 3))
      .join('')
      .slice(0, 4)
      .toUpperCase();

    setFormData(prev => ({
      ...prev,
      cityName: val,
      cityCode: editingCity ? prev.cityCode : (code || prev.cityCode)
    }));
  };

  // Open Create Modal
  const handleOpenCreate = () => {
    setEditingCity(null);
    setFormData({
      cityName: '',
      cityCode: '',
      state: 'Gujarat',
      country: 'India',
      pincode: '',
      isActive: true
    });
    setShowModal(true);
  };

  // Open Edit Modal
  const handleOpenEdit = (city) => {
    setEditingCity(city);
    setFormData({
      cityName: city.cityName || city.name || '',
      cityCode: city.cityCode || '',
      state: city.state || 'Gujarat',
      country: city.country || 'India',
      pincode: city.pincode || '',
      isActive: city.isActive !== false
    });
    setShowModal(true);
  };

  // Save City (Create / Update)
  const handleSubmitCity = async (e) => {
    e.preventDefault();
    if (!formData.cityName.trim()) {
      addToast?.('City Name is required', 'error');
      return;
    }

    setIsSubmitting(true);
    try {
      const payload = {
        cityName: formData.cityName.trim(),
        cityCode: (formData.cityCode || formData.cityName.slice(0, 3)).trim().toUpperCase(),
        state: formData.state.trim() || 'Gujarat',
        country: formData.country.trim() || 'India',
        pincode: formData.pincode.trim(),
        ...(editingCity?.tier ? { tier: editingCity.tier } : {}),
        isActive: formData.isActive
      };

      if (editingCity) {
        await cityApi.updateCity(editingCity._id || editingCity.id, payload);
        addToast?.(`City '${payload.cityName}' updated successfully!`, 'success');
      } else {
        await cityApi.createCity(payload);
        addToast?.(`City '${payload.cityName}' added to City Master!`, 'success');
      }

      setShowModal(false);
      loadCities();
    } catch (err) {
      console.error('Failed to save city:', err);
      addToast?.(err?.message || 'Failed to save city', 'error');
    } finally {
      setIsSubmitting(false);
    }
  };

  // Toggle Active Status
  const handleToggleStatus = async (city) => {
    try {
      const updatedStatus = !city.isActive;
      await cityApi.updateCity(city._id || city.id, { isActive: updatedStatus });
      setCities(prev => prev.map(c => ((c._id || c.id) === (city._id || city.id) ? { ...c, isActive: updatedStatus } : c)));
      addToast?.(`City '${city.cityName}' marked as ${updatedStatus ? 'Active' : 'Inactive'}`, 'success');
    } catch (err) {
      addToast?.(err?.message || 'Failed to update status', 'error');
    }
  };

  // Delete City Confirmation
  const handleDeleteConfirm = async () => {
    if (!deletingCity) return;
    setIsSubmitting(true);
    try {
      await cityApi.deleteCity(deletingCity._id || deletingCity.id);
      addToast?.(`City '${deletingCity.cityName}' removed from master`, 'success');
      setShowDeleteModal(false);
      setDeletingCity(null);
      loadCities();
    } catch (err) {
      addToast?.(err?.message || 'Failed to delete city', 'error');
    } finally {
      setIsSubmitting(false);
    }
  };

  // KPI Calculations
  const stats = useMemo(() => {
    const total = cities.length;
    const active = cities.filter(c => c.isActive !== false).length;
    const totalAreasMapped = cities.reduce((acc, c) => acc + (Number(c.areaCount) || 0), 0);
    const statesCount = uniqueStates.length;
    return { total, active, totalAreasMapped, statesCount };
  }, [cities, uniqueStates]);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 18, padding: '16px 20px' }}>

      {/* ── KPI Metrics Cards ───────────────────────────────── */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))', gap: 14 }}>
        <div style={{ padding: '14px 18px', backgroundColor: '#ffffff', borderRadius: 10, border: '1px solid #e2e8f0', display: 'flex', alignItems: 'center', gap: 14, boxShadow: '0 1px 3px rgba(0,0,0,0.03)' }}>
          <div style={{ width: 44, height: 44, borderRadius: 10, backgroundColor: '#edf5fb', color: BRAND, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
            <Building2 size={22} />
          </div>
          <div>
            <div style={{ fontSize: 11.5, fontWeight: 700, color: '#64748b', textTransform: 'uppercase', letterSpacing: '0.04em' }}>TOTAL CITIES</div>
            <div style={{ fontSize: 22, fontWeight: 800, color: '#0f172a', marginTop: 2 }}>{isLoading ? '...' : stats.total}</div>
          </div>
        </div>

        <div style={{ padding: '14px 18px', backgroundColor: '#ffffff', borderRadius: 10, border: '1px solid #e2e8f0', display: 'flex', alignItems: 'center', gap: 14, boxShadow: '0 1px 3px rgba(0,0,0,0.03)' }}>
          <div style={{ width: 44, height: 44, borderRadius: 10, backgroundColor: '#ecfdf5', color: '#059669', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
            <CheckCircle2 size={22} />
          </div>
          <div>
            <div style={{ fontSize: 11.5, fontWeight: 700, color: '#64748b', textTransform: 'uppercase', letterSpacing: '0.04em' }}>ACTIVE CITIES</div>
            <div style={{ fontSize: 22, fontWeight: 800, color: '#0f172a', marginTop: 2 }}>{isLoading ? '...' : stats.active}</div>
          </div>
        </div>

        <div style={{ padding: '14px 18px', backgroundColor: '#ffffff', borderRadius: 10, border: '1px solid #e2e8f0', display: 'flex', alignItems: 'center', gap: 14, boxShadow: '0 1px 3px rgba(0,0,0,0.03)' }}>
          <div style={{ width: 44, height: 44, borderRadius: 10, backgroundColor: '#eff6ff', color: '#2563eb', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
            <MapPin size={22} />
          </div>
          <div>
            <div style={{ fontSize: 11.5, fontWeight: 700, color: '#64748b', textTransform: 'uppercase', letterSpacing: '0.04em' }}>MAPPED AREAS</div>
            <div style={{ fontSize: 22, fontWeight: 800, color: '#0f172a', marginTop: 2 }}>{isLoading ? '...' : stats.totalAreasMapped}</div>
          </div>
        </div>

        <div style={{ padding: '14px 18px', backgroundColor: '#ffffff', borderRadius: 10, border: '1px solid #e2e8f0', display: 'flex', alignItems: 'center', gap: 14, boxShadow: '0 1px 3px rgba(0,0,0,0.03)' }}>
          <div style={{ width: 44, height: 44, borderRadius: 10, backgroundColor: '#fef3c7', color: '#d97706', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
            <Globe size={22} />
          </div>
          <div>
            <div style={{ fontSize: 11.5, fontWeight: 700, color: '#64748b', textTransform: 'uppercase', letterSpacing: '0.04em' }}>STATES COVERED</div>
            <div style={{ fontSize: 22, fontWeight: 800, color: '#0f172a', marginTop: 2 }}>{isLoading ? '...' : stats.statesCount}</div>
          </div>
        </div>
      </div>

      {/* ── Top Header & Actions ────────────────────────────── */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 14, flexWrap: 'wrap' }}>
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <h2 style={{ margin: 0, fontSize: 18, fontWeight: 800, color: '#0f172a' }}>City Master</h2>
            <span style={{ fontSize: 11.5, fontWeight: 700, padding: '2px 8px', borderRadius: 99, backgroundColor: '#edf5fb', color: BRAND, border: '1px solid #c0d8ec' }}>
              {stats.total} Cities
            </span>
          </div>
          <div style={{ fontSize: 12, color: '#64748b', marginTop: 2 }}>
            Central operational cities directory configured for Area Master and CRM Lead territories
          </div>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          {onNavigateToAreas && (
            <button
              type="button"
              onClick={() => onNavigateToAreas()}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: 6,
                padding: '8px 14px',
                borderRadius: 8,
                backgroundColor: '#ffffff',
                color: BRAND,
                border: `1.5px solid ${BRAND}`,
                fontSize: 12.5,
                fontWeight: 700,
                cursor: 'pointer',
                transition: 'all 0.15s ease'
              }}
              title="Open Area Master"
            >
              <span>Go to Area Master</span>
              <ArrowRight size={13} />
            </button>
          )}

          <button
            type="button"
            onClick={handleOpenCreate}
            style={{
              padding: '8px 16px',
              borderRadius: 8,
              backgroundColor: BRAND,
              color: '#ffffff',
              border: 'none',
              fontSize: 13,
              fontWeight: 700,
              cursor: 'pointer',
              display: 'inline-flex',
              alignItems: 'center',
              gap: 6,
              boxShadow: '0 2px 8px rgba(46,111,160,0.25)',
              transition: 'all 0.15s ease'
            }}
          >
            <Plus size={16} strokeWidth={2.5} />
            <span>Add New City</span>
          </button>
        </div>
      </div>

      {/* ── Search & Filter Controls ────────────────────────── */}
      <div
        style={{
          backgroundColor: '#ffffff',
          borderRadius: 10,
          border: '1px solid #e2e8f0',
          padding: '12px 16px',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 12,
          flexWrap: 'wrap',
          boxShadow: '0 1px 3px rgba(0,0,0,0.03)'
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, flex: 1, minWidth: 260, flexWrap: 'wrap' }}>
          {/* Search Input */}
          <div style={{ position: 'relative', width: 260, minWidth: 200 }}>
            <Search size={14} color="#94a3b8" style={{ position: 'absolute', left: 11, top: '50%', transform: 'translateY(-50%)' }} />
            <input
              type="text"
              placeholder="Search by city, code, state..."
              value={searchQuery}
              onChange={e => setSearchQuery(e.target.value)}
              style={{
                width: '100%',
                padding: '8px 28px 8px 32px',
                borderRadius: 7,
                border: '1px solid #cbd5e1',
                fontSize: 13,
                outline: 'none',
                boxSizing: 'border-box',
                backgroundColor: '#ffffff'
              }}
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                style={{
                  position: 'absolute',
                  right: 8,
                  top: '50%',
                  transform: 'translateY(-50%)',
                  background: 'none',
                  border: 'none',
                  cursor: 'pointer',
                  color: '#94a3b8',
                  padding: 2
                }}
                title="Clear search"
              >
                <X size={14} />
              </button>
            )}
          </div>

          {/* State Filter */}
          <select
            value={stateFilter}
            onChange={e => setStateFilter(e.target.value)}
            style={{
              width: 'auto',
              minWidth: 140,
              maxWidth: 180,
              padding: '8px 12px',
              borderRadius: 7,
              border: '1px solid #cbd5e1',
              backgroundColor: '#ffffff',
              fontSize: 13,
              fontWeight: 600,
              color: '#334155',
              cursor: 'pointer',
              outline: 'none'
            }}
          >
            <option value="all">All States ({uniqueStates.length})</option>
            {uniqueStates.map(st => (
              <option key={st} value={st}>{st}</option>
            ))}
          </select>

          {/* Status Filter */}
          <select
            value={statusFilter}
            onChange={e => setStatusFilter(e.target.value)}
            style={{
              width: 'auto',
              minWidth: 120,
              maxWidth: 150,
              padding: '8px 12px',
              borderRadius: 7,
              border: '1px solid #cbd5e1',
              backgroundColor: '#ffffff',
              fontSize: 13,
              fontWeight: 600,
              color: '#334155',
              cursor: 'pointer',
              outline: 'none'
            }}
          >
            <option value="all">All Status</option>
            <option value="active">Active Only</option>
            <option value="inactive">Inactive Only</option>
          </select>

          {/* Refresh Button */}
          <button
            type="button"
            onClick={() => loadCities(true)}
            disabled={isRefreshing}
            style={{
              width: 36,
              height: 36,
              padding: 0,
              borderRadius: 7,
              border: '1px solid #cbd5e1',
              backgroundColor: '#ffffff',
              color: '#475569',
              cursor: 'pointer',
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'center',
              flexShrink: 0
            }}
            title="Refresh cities"
          >
            <RefreshCw size={14} className={isRefreshing ? 'animate-spin' : ''} />
          </button>

          {/* Reset Filters */}
          {(searchQuery || stateFilter !== 'all' || statusFilter !== 'all') && (
            <button
              type="button"
              onClick={() => {
                setSearchQuery('');
                setStateFilter('all');
                setStatusFilter('all');
              }}
              style={{
                background: 'none',
                border: 'none',
                color: '#dc2626',
                fontSize: 12,
                fontWeight: 700,
                cursor: 'pointer',
                padding: '4px 6px',
                textDecoration: 'underline'
              }}
            >
              Reset Filters
            </button>
          )}
        </div>

        {/* Filter Summary */}
        <div style={{ fontSize: 12, fontWeight: 600, color: '#64748b', whiteSpace: 'nowrap' }}>
          Showing <b style={{ color: '#0f172a' }}>{filteredCities.length}</b> of {cities.length} cities
        </div>
      </div>

      {/* ── Cities Table ────────────────────────────────────── */}
      <div style={{ backgroundColor: '#ffffff', borderRadius: 10, border: '1px solid #e2e8f0', overflow: 'hidden', boxShadow: '0 1px 3px rgba(0,0,0,0.03)' }}>
        {isLoading ? (
          <div style={{ padding: '60px 20px', textAlign: 'center', color: '#64748b' }}>
            <RefreshCw size={24} className="animate-spin" style={{ margin: '0 auto 10px', color: BRAND }} />
            <div>Loading City Master...</div>
          </div>
        ) : filteredCities.length === 0 ? (
          <div style={{ padding: '60px 20px', textAlign: 'center', color: '#64748b' }}>
            <Building2 size={36} style={{ margin: '0 auto 10px', opacity: 0.4 }} />
            <div style={{ fontSize: 15, fontWeight: 700, color: '#0f172a' }}>No cities match the filter</div>
            <div style={{ fontSize: 13, marginTop: 4 }}>Try clearing search or add a new city.</div>
          </div>
        ) : (
          <div style={{ overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left' }}>
              <thead>
                <tr style={{ backgroundColor: '#f8fafc', borderBottom: '1px solid #e2e8f0', color: '#475569', fontSize: 12, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.04em' }}>
                  <th style={{ padding: '12px 18px' }}>City Name &amp; Code</th>
                  <th style={{ padding: '12px 18px' }}>State / Country</th>
                  <th style={{ padding: '12px 18px' }}>Pincode</th>
                  <th style={{ padding: '12px 18px' }}>Mapped Areas</th>
                  <th style={{ padding: '12px 18px' }}>Status</th>
                  <th style={{ padding: '12px 18px', textAlign: 'right' }}>Actions</th>
                </tr>
              </thead>
              <tbody>
                {filteredCities.map(city => {
                  const isActive = city.isActive !== false;
                  return (
                    <tr
                      key={city._id || city.id || city.cityName}
                      style={{ borderBottom: '1px solid #f1f5f9', transition: 'background 0.1s ease' }}
                      onMouseEnter={e => { e.currentTarget.style.backgroundColor = '#f8fafc'; }}
                      onMouseLeave={e => { e.currentTarget.style.backgroundColor = 'transparent'; }}
                    >
                      {/* City Name & Code */}
                      <td style={{ padding: '13px 18px' }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                          <div style={{ width: 34, height: 34, borderRadius: 8, backgroundColor: '#edf5fb', color: BRAND, display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 800, fontSize: 13, flexShrink: 0 }}>
                            {(city.cityCode || city.cityName.slice(0, 3)).toUpperCase()}
                          </div>
                          <div>
                            <div style={{ fontSize: 13.5, fontWeight: 700, color: '#0f172a' }}>
                              {city.cityName || city.name}
                            </div>
                            <div style={{ fontSize: 11, color: '#64748b' }}>
                              Code: <b style={{ color: '#2E6FA0' }}>{city.cityCode || '—'}</b>
                            </div>
                          </div>
                        </div>
                      </td>

                      {/* State / Country */}
                      <td style={{ padding: '13px 18px' }}>
                        <div style={{ fontSize: 13, fontWeight: 600, color: '#334155' }}>{city.state || 'Gujarat'}</div>
                        <div style={{ fontSize: 11, color: '#64748b' }}>{city.country || 'India'}</div>
                      </td>

                      {/* Pincode */}
                      <td style={{ padding: '13px 18px' }}>
                        <div style={{ fontSize: 12.5, fontWeight: 600, color: '#0f172a' }}>
                          {city.pincode ? `PIN: ${city.pincode}` : '—'}
                        </div>
                      </td>

                      {/* Mapped Areas */}
                      <td style={{ padding: '13px 18px' }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                          <span style={{ fontSize: 12.5, fontWeight: 700, color: (Number(city.areaCount) > 0 ? '#059669' : '#64748b'), backgroundColor: (Number(city.areaCount) > 0 ? '#ecfdf5' : '#f8fafc'), padding: '2px 9px', borderRadius: 99, border: `1px solid ${Number(city.areaCount) > 0 ? '#a7f3d0' : '#e2e8f0'}` }}>
                            {Number(city.areaCount) || 0} Areas
                          </span>
                          {onNavigateToAreas && (
                            <button
                              type="button"
                              onClick={() => onNavigateToAreas(city.cityName)}
                              style={{ background: 'none', border: 'none', color: BRAND, fontSize: 11.5, fontWeight: 700, cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 3, textDecoration: 'underline' }}
                              title={`View areas in ${city.cityName}`}
                            >
                              <span>View Areas</span>
                              <ArrowRight size={11} />
                            </button>
                          )}
                        </div>
                      </td>

                      {/* Status */}
                      <td style={{ padding: '13px 18px' }}>
                        <button
                          type="button"
                          onClick={() => handleToggleStatus(city)}
                          style={{
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: 5,
                            padding: '3px 9px',
                            borderRadius: 99,
                            border: `1px solid ${isActive ? '#a7f3d0' : '#fecaca'}`,
                            backgroundColor: isActive ? '#ecfdf5' : '#fef2f2',
                            color: isActive ? '#059669' : '#dc2626',
                            fontSize: 11.5,
                            fontWeight: 700,
                            cursor: 'pointer'
                          }}
                          title={`Click to mark ${isActive ? 'Inactive' : 'Active'}`}
                        >
                          <span style={{ width: 6, height: 6, borderRadius: '50%', backgroundColor: isActive ? '#059669' : '#dc2626' }} />
                          <span>{isActive ? 'Active' : 'Inactive'}</span>
                        </button>
                      </td>

                      {/* Actions */}
                      <td style={{ padding: '13px 18px', textAlign: 'right' }}>
                        <div style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                          <button
                            type="button"
                            onClick={() => handleOpenEdit(city)}
                            style={{
                              padding: '5px 8px',
                              borderRadius: 6,
                              border: '1px solid #cbd5e1',
                              backgroundColor: '#ffffff',
                              color: '#334155',
                              cursor: 'pointer',
                              display: 'flex',
                              alignItems: 'center',
                              justifyContent: 'center'
                            }}
                            title="Edit City"
                          >
                            <Edit2 size={13} />
                          </button>

                          <button
                            type="button"
                            onClick={() => {
                              setDeletingCity(city);
                              setShowDeleteModal(true);
                            }}
                            style={{
                              padding: '5px 8px',
                              borderRadius: 6,
                              border: '1px solid #fecaca',
                              backgroundColor: '#fef2f2',
                              color: '#dc2626',
                              cursor: 'pointer',
                              display: 'flex',
                              alignItems: 'center',
                              justifyContent: 'center'
                            }}
                            title="Delete City"
                          >
                            <Trash2 size={13} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* ── Modal: Add / Edit City ─────────────────────────── */}
      {showModal && (
        <div style={{ position: 'fixed', inset: 0, backgroundColor: 'rgba(15,23,42,0.5)', zIndex: 100, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 16 }}>
          <div style={{ backgroundColor: '#ffffff', borderRadius: 12, maxWidth: 480, width: '100%', boxShadow: '0 20px 40px rgba(0,0,0,0.2)', overflow: 'hidden' }}>
            {/* Modal Header */}
            <div style={{ padding: '14px 18px', borderBottom: '1px solid #e2e8f0', display: 'flex', alignItems: 'center', justifyContent: 'space-between', backgroundColor: '#f8fafc' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <Building2 size={18} color={BRAND} />
                <h3 style={{ margin: 0, fontSize: 16, fontWeight: 800, color: '#0f172a' }}>
                  {editingCity ? 'Edit City Master' : 'Add New City to Master'}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setShowModal(false)}
                style={{ background: 'none', border: 'none', color: '#64748b', cursor: 'pointer', padding: 4 }}
              >
                <X size={18} />
              </button>
            </div>

            {/* Modal Body */}
            <form onSubmit={handleSubmitCity} style={{ padding: 18, display: 'flex', flexDirection: 'column', gap: 14 }}>
              <div>
                <label style={{ display: 'block', fontSize: 12, fontWeight: 700, color: '#334155', marginBottom: 4 }}>
                  City Name <span style={{ color: '#dc2626' }}>*</span>
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Ahmedabad, Surat, Mumbai"
                  value={formData.cityName}
                  onChange={e => handleCityNameChange(e.target.value)}
                  style={{
                    width: '100%',
                    padding: '8px 12px',
                    borderRadius: 7,
                    border: '1.5px solid #cbd5e1',
                    fontSize: 13,
                    boxSizing: 'border-box',
                    outline: 'none'
                  }}
                />
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
                <div>
                  <label style={{ display: 'block', fontSize: 12, fontWeight: 700, color: '#334155', marginBottom: 4 }}>
                    City Code (3-4 chars)
                  </label>
                  <input
                    type="text"
                    maxLength={5}
                    placeholder="e.g. AMD"
                    value={formData.cityCode}
                    onChange={e => setFormData({ ...formData, cityCode: e.target.value.toUpperCase() })}
                    style={{
                      width: '100%',
                      padding: '8px 12px',
                      borderRadius: 7,
                      border: '1.5px solid #cbd5e1',
                      fontSize: 13,
                      boxSizing: 'border-box',
                      outline: 'none'
                    }}
                  />
                </div>

                <div>
                  <label style={{ display: 'block', fontSize: 12, fontWeight: 700, color: '#334155', marginBottom: 4 }}>
                    Pincode
                  </label>
                  <input
                    type="text"
                    maxLength={6}
                    placeholder="e.g. 380001"
                    value={formData.pincode}
                    onChange={e => setFormData({ ...formData, pincode: e.target.value.replace(/\D/g, '') })}
                    style={{
                      width: '100%',
                      padding: '8px 12px',
                      borderRadius: 7,
                      border: '1.5px solid #cbd5e1',
                      fontSize: 13,
                      boxSizing: 'border-box',
                      outline: 'none'
                    }}
                  />
                </div>
              </div>

              <div>
                <label style={{ display: 'block', fontSize: 12, fontWeight: 700, color: '#334155', marginBottom: 4 }}>
                  State <span style={{ color: '#dc2626' }}>*</span>
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Gujarat, Maharashtra"
                  value={formData.state}
                  onChange={e => setFormData({ ...formData, state: e.target.value })}
                  style={{
                    width: '100%',
                    padding: '8px 12px',
                    borderRadius: 7,
                    border: '1.5px solid #cbd5e1',
                    fontSize: 13,
                    boxSizing: 'border-box',
                    outline: 'none'
                  }}
                />
              </div>

              {/* Status Switch */}
              <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginTop: 4 }}>
                <input
                  type="checkbox"
                  id="city_active_switch"
                  checked={formData.isActive}
                  onChange={e => setFormData({ ...formData, isActive: e.target.checked })}
                  style={{ width: 16, height: 16, cursor: 'pointer' }}
                />
                <label htmlFor="city_active_switch" style={{ fontSize: 12.5, fontWeight: 600, color: '#334155', cursor: 'pointer' }}>
                  City is Active (Available for area creation &amp; lead territory mapping)
                </label>
              </div>

              {/* Footer Buttons */}
              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10, marginTop: 8, paddingTop: 12, borderTop: '1px solid #f1f5f9' }}>
                <button
                  type="button"
                  onClick={() => setShowModal(false)}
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
                    padding: '8px 20px',
                    borderRadius: 7,
                    backgroundColor: BRAND,
                    color: '#ffffff',
                    border: 'none',
                    fontSize: 12.5,
                    fontWeight: 700,
                    cursor: isSubmitting ? 'not-allowed' : 'pointer',
                    opacity: isSubmitting ? 0.7 : 1,
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: 6
                  }}
                >
                  <Check size={14} />
                  <span>{isSubmitting ? 'Saving...' : (editingCity ? 'Save Changes' : 'Create City')}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ── Modal: Delete Confirmation ─────────────────────── */}
      {showDeleteModal && deletingCity && (
        <div style={{ position: 'fixed', inset: 0, backgroundColor: 'rgba(15,23,42,0.5)', zIndex: 100, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 16 }}>
          <div style={{ backgroundColor: '#ffffff', borderRadius: 12, maxWidth: 420, width: '100%', padding: 20, boxShadow: '0 20px 40px rgba(0,0,0,0.2)' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10, color: '#dc2626' }}>
              <AlertTriangle size={24} />
              <h3 style={{ margin: 0, fontSize: 16, fontWeight: 800 }}>Delete City</h3>
            </div>
            <p style={{ fontSize: 13, color: '#475569', margin: '12px 0 18px', lineHeight: 1.5 }}>
              Are you sure you want to delete <b>{deletingCity.cityName}</b> from City Master? Areas currently mapped to this city will remain but the city reference will be removed.
            </p>
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10 }}>
              <button
                type="button"
                onClick={() => {
                  setShowDeleteModal(false);
                  setDeletingCity(null);
                }}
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
                type="button"
                disabled={isSubmitting}
                onClick={handleDeleteConfirm}
                style={{
                  padding: '8px 18px',
                  borderRadius: 7,
                  backgroundColor: '#dc2626',
                  color: '#ffffff',
                  border: 'none',
                  fontSize: 12.5,
                  fontWeight: 700,
                  cursor: isSubmitting ? 'not-allowed' : 'pointer'
                }}
              >
                {isSubmitting ? 'Deleting...' : 'Delete'}
              </button>
            </div>
          </div>
        </div>
      )}

    </div>
  );
};

export default CityMasterTab;
