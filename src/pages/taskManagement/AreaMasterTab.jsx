import React, { useState, useEffect, useMemo } from 'react';
import {
  MapPin,
  Plus,
  Search,
  RefreshCw,
  Edit2,
  Trash2,
  Users,
  ShieldCheck,
  CheckCircle2,
  XCircle,
  Building,
  Building2,
  UserCheck,
  ArrowRight,
  Filter,
  Info,
  Check,
  X,
  AlertTriangle,
  ChevronDown,
  ChevronUp,
  Layers,
  LayoutGrid
} from 'lucide-react';
import { areaApi } from '../../api/areaApi.js';
import { cityApi } from '../../api/cityApi.js';
import { useTaskContext } from '../../context/TaskContext.jsx';

const BRAND = '#2e6fa0';

export const AreaMasterTab = ({ initialCityFilter = 'all' }) => {
  const { users = [], addToast, currentUser } = useTaskContext();

  const [areas, setAreas] = useState([]);
  const [masterCities, setMasterCities] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [cityFilter, setCityFilter] = useState(initialCityFilter || 'all');
  const [statusFilter, setStatusFilter] = useState('all');
  const [viewMode, setViewMode] = useState('cityWise'); // 'cityWise' | 'table'

  // Modals state
  const [showModal, setShowModal] = useState(false);
  const [editingArea, setEditingArea] = useState(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isCustomCity, setIsCustomCity] = useState(false);

  // Quick Assign Modal state
  const [showAssignModal, setShowAssignModal] = useState(false);
  const [assigningArea, setAssigningArea] = useState(null);

  // Delete Confirm Modal state
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [deletingArea, setDeletingArea] = useState(null);

  // Collapsed state for city groups in cityWise mode
  const [collapsedCities, setCollapsedCities] = useState({});

  // Form State for Add / Edit
  const [formData, setFormData] = useState({
    area_name: '',
    city: '',
    state: 'Gujarat',
    country: 'India',
    pincode: '',
    assigned_sales_manager: '',
    assigned_executives: [],
    is_active: true
  });

  // Form State for Quick Team Assignment
  const [teamData, setTeamData] = useState({
    assigned_sales_manager: '',
    assigned_executives: []
  });

  // Keep cityFilter in sync if initialCityFilter changes
  useEffect(() => {
    if (initialCityFilter) {
      setCityFilter(initialCityFilter);
    }
  }, [initialCityFilter]);

  // Load Areas from API
  const loadAreas = async (showRefresh = false) => {
    if (showRefresh) setIsRefreshing(true);
    else setIsLoading(true);
    try {
      const res = await areaApi.getAreas({ all: 'true' });
      const list = res?.data || (Array.isArray(res) ? res : []);
      setAreas(list);
    } catch (err) {
      console.error('Failed to load areas:', err);
      addToast?.(err?.message || 'Failed to load areas', 'error');
    } finally {
      setIsLoading(false);
      setIsRefreshing(false);
    }
  };

  // Load Master Cities
  const loadMasterCities = async () => {
    try {
      const res = await cityApi.getCities({ all: 'true' });
      const list = res?.data || (Array.isArray(res) ? res : []);
      setMasterCities(list);
    } catch (err) {
      console.error('Failed to load master cities:', err);
    }
  };

  useEffect(() => {
    loadAreas();
    loadMasterCities();

    const handleCityUpdate = () => loadMasterCities();
    const handleAreaUpdate = () => loadAreas();

    window.addEventListener('cities-updated', handleCityUpdate);
    window.addEventListener('areas-updated', handleAreaUpdate);

    // Auto-refresh areas & cities periodically
    const interval = setInterval(() => {
      if (!document.hidden) {
        loadAreas(true);
        loadMasterCities();
      }
    }, 25000);

    const handleFocus = () => {
      if (!document.hidden) {
        loadAreas(true);
        loadMasterCities();
      }
    };
    window.addEventListener('focus', handleFocus);

    return () => {
      clearInterval(interval);
      window.removeEventListener('focus', handleFocus);
      window.removeEventListener('cities-updated', handleCityUpdate);
      window.removeEventListener('areas-updated', handleAreaUpdate);
    };
  }, []);

  // Filter available managers and executives from users list
  const salesManagers = useMemo(() => {
    return users.filter(u => {
      const role = (u.backendRole || u.role || '').toLowerCase();
      const desig = (u.designationName || u.designation?.designationName || '').toLowerCase();
      return role === 'admin' || role === 'super_admin' || role === 'sales_manager' || desig.includes('manager') || desig.includes('head');
    });
  }, [users]);

  const salesExecutives = useMemo(() => {
    return users.filter(u => {
      const role = (u.backendRole || u.role || '').toLowerCase();
      const desig = (u.designationName || u.designation?.designationName || '').toLowerCase();
      return (
        role === 'sales_executive' ||
        role === 'sales_manager' ||
        role === 'admin' ||
        role === 'super_admin' ||
        desig.includes('executive') ||
        desig.includes('sales') ||
        desig.includes('officer')
      );
    });
  }, [users]);

  // Combined master cities and area cities
  const allAvailableCities = useMemo(() => {
    const map = new Map();

    // From City Master first
    masterCities.forEach(c => {
      const name = c.cityName?.trim();
      if (name) {
        map.set(name.toLowerCase(), {
          name,
          state: c.state || '',
          country: c.country || 'India',
          pincode: c.pincode || '',
          fromMaster: true,
          isActive: c.isActive !== false
        });
      }
    });

    // From existing areas (if any city not yet in master)
    areas.forEach(a => {
      const name = a.city?.trim();
      if (name && !map.has(name.toLowerCase())) {
        map.set(name.toLowerCase(), {
          name,
          state: a.state || '',
          country: a.country || 'India',
          pincode: a.pincode || '',
          fromMaster: false,
          isActive: true
        });
      }
    });

    return Array.from(map.values()).sort((a, b) => a.name.localeCompare(b.name));
  }, [masterCities, areas]);

  // Unique Cities list for filter
  const uniqueCities = useMemo(() => {
    return allAvailableCities.map(c => c.name);
  }, [allAvailableCities]);

  // Filtered Areas
  const filteredAreas = useMemo(() => {
    return areas.filter(a => {
      const q = searchQuery.toLowerCase().trim();
      const name = (a.area_name || a.areaName || '').toLowerCase();
      const city = (a.city || '').toLowerCase();
      const state = (a.state || '').toLowerCase();
      const pincode = (a.pincode || '').toLowerCase();
      const mgrName = (a.assigned_sales_manager?.name || '').toLowerCase();
      const execNames = (a.assigned_executives || []).map(e => (e?.name || '').toLowerCase()).join(' ');

      const matchesSearch =
        !q ||
        name.includes(q) ||
        city.includes(q) ||
        state.includes(q) ||
        pincode.includes(q) ||
        mgrName.includes(q) ||
        execNames.includes(q);

      const matchesCity = cityFilter === 'all' || (a.city || '').toLowerCase() === cityFilter.toLowerCase();
      const matchesStatus =
        statusFilter === 'all' ||
        (statusFilter === 'active' && a.is_active !== false) ||
        (statusFilter === 'inactive' && a.is_active === false);

      return matchesSearch && matchesCity && matchesStatus;
    });
  }, [areas, searchQuery, cityFilter, statusFilter]);

  // Grouped by City for City-Wise View
  const cityWiseGroups = useMemo(() => {
    const groups = {};

    // First populate groups with available cities matching current cityFilter
    allAvailableCities.forEach(c => {
      if (cityFilter === 'all' || c.name.toLowerCase() === cityFilter.toLowerCase()) {
        groups[c.name] = {
          cityInfo: c,
          areas: []
        };
      }
    });

    // Populate filtered areas
    filteredAreas.forEach(area => {
      const cityName = area.city?.trim() || 'Unassigned City';
      if (!groups[cityName]) {
        groups[cityName] = {
          cityInfo: { name: cityName, state: area.state || '', country: area.country || 'India' },
          areas: []
        };
      }
      groups[cityName].areas.push(area);
    });

    let groupList = Object.entries(groups).map(([cityName, data]) => ({
      cityName,
      cityInfo: data.cityInfo,
      areas: data.areas,
      totalCount: data.areas.length,
      activeCount: data.areas.filter(a => a.is_active !== false).length,
      withManagerCount: data.areas.filter(a => !!a.assigned_sales_manager).length,
      executivesCount: data.areas.reduce((acc, a) => acc + (a.assigned_executives?.length || 0), 0)
    }));

    // If searching, hide cities with 0 matching areas
    if (searchQuery.trim()) {
      groupList = groupList.filter(g => g.areas.length > 0);
    }

    // Sort: cities with areas first, then alphabetical
    return groupList.sort((a, b) => {
      if (a.areas.length > 0 && b.areas.length === 0) return -1;
      if (a.areas.length === 0 && b.areas.length > 0) return 1;
      return a.cityName.localeCompare(b.cityName);
    });
  }, [allAvailableCities, filteredAreas, cityFilter, searchQuery]);

  // Open Create Modal (optionally preset with a city)
  const handleOpenCreate = (presetCity = '') => {
    setEditingArea(null);
    const chosenCity = presetCity || (cityFilter !== 'all' ? cityFilter : (allAvailableCities[0]?.name || 'Ahmedabad'));
    const matched = allAvailableCities.find(c => c.name.toLowerCase() === chosenCity.toLowerCase());

    setIsCustomCity(false);
    setFormData({
      area_name: '',
      city: chosenCity,
      state: matched?.state || 'Gujarat',
      country: matched?.country || 'India',
      pincode: matched?.pincode || '',
      assigned_sales_manager: salesManagers[0]?._id || salesManagers[0]?.id || '',
      assigned_executives: [],
      is_active: true
    });
    setShowModal(true);
  };

  // Open Edit Modal
  const handleOpenEdit = (area) => {
    setEditingArea(area);
    const mgrId =
      area.assigned_sales_manager?._id ||
      area.assigned_sales_manager?.id ||
      area.assigned_sales_manager ||
      '';
    const execIds = (area.assigned_executives || []).map(e => e._id || e.id || e);

    const isExistingInList = allAvailableCities.some(c => c.name.toLowerCase() === (area.city || '').toLowerCase());
    setIsCustomCity(!isExistingInList && !!area.city);

    setFormData({
      area_name: area.area_name || area.areaName || '',
      city: area.city || '',
      state: area.state || 'Gujarat',
      country: area.country || 'India',
      pincode: area.pincode || '',
      assigned_sales_manager: mgrId,
      assigned_executives: execIds,
      is_active: area.is_active !== false
    });
    setShowModal(true);
  };

  // Handle city selection change in form
  const handleCitySelectChange = (e) => {
    const val = e.target.value;
    if (val === '__CUSTOM__') {
      setIsCustomCity(true);
      setFormData(prev => ({ ...prev, city: '' }));
    } else {
      setIsCustomCity(false);
      const matched = allAvailableCities.find(c => c.name === val);
      setFormData(prev => ({
        ...prev,
        city: val,
        state: matched?.state || prev.state,
        country: matched?.country || prev.country
      }));
    }
  };

  // Open Quick Team Modal
  const handleOpenAssign = (area) => {
    setAssigningArea(area);
    const mgrId =
      area.assigned_sales_manager?._id ||
      area.assigned_sales_manager?.id ||
      area.assigned_sales_manager ||
      '';
    const execIds = (area.assigned_executives || []).map(e => e._id || e.id || e);

    setTeamData({
      assigned_sales_manager: mgrId,
      assigned_executives: execIds
    });
    setShowAssignModal(true);
  };

  // Toggle Executive selection helper
  const handleToggleExecutive = (userId, isQuickTeam = false) => {
    if (isQuickTeam) {
      setTeamData(prev => {
        const exists = prev.assigned_executives.includes(userId);
        return {
          ...prev,
          assigned_executives: exists
            ? prev.assigned_executives.filter(id => id !== userId)
            : [...prev.assigned_executives, userId]
        };
      });
    } else {
      setFormData(prev => {
        const exists = prev.assigned_executives.includes(userId);
        return {
          ...prev,
          assigned_executives: exists
            ? prev.assigned_executives.filter(id => id !== userId)
            : [...prev.assigned_executives, userId]
        };
      });
    }
  };

  // Save Area (Create / Update)
  const handleSubmitArea = async (e) => {
    e.preventDefault();
    if (!formData.area_name.trim()) {
      addToast?.('Area Name is required', 'error');
      return;
    }
    if (!formData.city.trim()) {
      addToast?.('City is required', 'error');
      return;
    }

    setIsSubmitting(true);
    try {
      const payload = {
        area_name: formData.area_name.trim(),
        city: formData.city.trim(),
        state: formData.state.trim(),
        country: formData.country.trim() || 'India',
        pincode: formData.pincode.trim(),
        assigned_sales_manager: formData.assigned_sales_manager || null,
        assigned_executives: formData.assigned_executives,
        is_active: formData.is_active
      };

      if (editingArea) {
        await areaApi.updateArea(editingArea._id, payload);
        addToast?.(`Area '${payload.area_name}' updated successfully!`, 'success');
      } else {
        await areaApi.createArea(payload);
        addToast?.(`Area '${payload.area_name}' created successfully!`, 'success');
      }
      window.dispatchEvent(new Event('areas-updated'));
      setShowModal(false);
      loadAreas();
    } catch (err) {
      console.error('Error saving area:', err);
      addToast?.(err?.message || err?.response?.data?.message || 'Failed to save area', 'error');
    } finally {
      setIsSubmitting(false);
    }
  };

  // Save Quick Team Assignment
  const handleSaveTeam = async (e) => {
    e.preventDefault();
    if (!assigningArea) return;

    setIsSubmitting(true);
    try {
      const payload = {
        assigned_sales_manager: teamData.assigned_sales_manager || null,
        assigned_executives: teamData.assigned_executives
      };
      await areaApi.assignAreaTeam(assigningArea._id, payload);
      window.dispatchEvent(new Event('areas-updated'));
      addToast?.(`Team assigned to '${assigningArea.area_name || assigningArea.areaName}' successfully!`, 'success');
      setShowAssignModal(false);
      loadAreas();
    } catch (err) {
      console.error('Error assigning team:', err);
      addToast?.(err?.message || 'Failed to assign team', 'error');
    } finally {
      setIsSubmitting(false);
    }
  };

  // Delete Area
  const handleDeleteArea = async () => {
    if (!deletingArea) return;
    setIsSubmitting(true);
    try {
      await areaApi.deleteArea(deletingArea._id);
      window.dispatchEvent(new Event('areas-updated'));
      addToast?.(`Area '${deletingArea.area_name || deletingArea.areaName}' deleted successfully!`, 'success');
      setShowDeleteModal(false);
      setDeletingArea(null);
      loadAreas();
    } catch (err) {
      console.error('Error deleting area:', err);
      addToast?.(err?.message || 'Failed to delete area', 'error');
    } finally {
      setIsSubmitting(false);
    }
  };

  // Toggle active status inline
  const handleToggleStatus = async (area) => {
    try {
      const updatedStatus = !area.is_active;
      await areaApi.updateArea(area._id, { is_active: updatedStatus });
      window.dispatchEvent(new Event('areas-updated'));
      addToast?.(`Area '${area.area_name || area.areaName}' marked as ${updatedStatus ? 'Active' : 'Inactive'}`, 'success');
      setAreas(prev => prev.map(a => (a._id === area._id ? { ...a, is_active: updatedStatus } : a)));
    } catch (err) {
      addToast?.(err?.message || 'Failed to update status', 'error');
    }
  };

  const toggleCityCollapse = (cityName) => {
    setCollapsedCities(prev => ({ ...prev, [cityName]: !prev[cityName] }));
  };

  // Stats calculation
  const stats = useMemo(() => {
    const total = areas.length;
    const active = areas.filter(a => a.is_active !== false).length;
    const withManager = areas.filter(a => !!a.assigned_sales_manager).length;
    const totalExecutivesAssigned = areas.reduce((acc, curr) => acc + (curr.assigned_executives?.length || 0), 0);
    const totalCities = allAvailableCities.length;
    return { total, active, withManager, totalExecutivesAssigned, totalCities };
  }, [areas, allAvailableCities]);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
      {/* ── Metric Cards ── */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
          gap: 14
        }}
      >
        <div
          style={{
            background: '#ffffff',
            borderRadius: 10,
            padding: '14px 18px',
            border: '1px solid #e2e8f0',
            boxShadow: '0 1px 3px rgba(0,0,0,0.03)',
            display: 'flex',
            alignItems: 'center',
            gap: 14
          }}
        >
          <div
            style={{
              width: 44,
              height: 44,
              borderRadius: 9,
              background: '#eff6ff',
              color: BRAND,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center'
            }}
          >
            <MapPin size={22} />
          </div>
          <div>
            <div style={{ fontSize: 11.5, fontWeight: 600, color: '#64748b', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
              Total Areas
            </div>
            <div style={{ fontSize: 22, fontWeight: 800, color: '#0f172a', marginTop: 2 }}>
              {isLoading ? '...' : stats.total}
            </div>
          </div>
        </div>

        <div
          style={{
            background: '#ffffff',
            borderRadius: 10,
            padding: '14px 18px',
            border: '1px solid #e2e8f0',
            boxShadow: '0 1px 3px rgba(0,0,0,0.03)',
            display: 'flex',
            alignItems: 'center',
            gap: 14
          }}
        >
          <div
            style={{
              width: 44,
              height: 44,
              borderRadius: 9,
              background: '#f0fdf4',
              color: '#16a34a',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center'
            }}
          >
            <CheckCircle2 size={22} />
          </div>
          <div>
            <div style={{ fontSize: 11.5, fontWeight: 600, color: '#64748b', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
              Active Territories
            </div>
            <div style={{ fontSize: 22, fontWeight: 800, color: '#16a34a', marginTop: 2 }}>
              {isLoading ? '...' : stats.active}
            </div>
          </div>
        </div>

        <div
          style={{
            background: '#ffffff',
            borderRadius: 10,
            padding: '14px 18px',
            border: '1px solid #e2e8f0',
            boxShadow: '0 1px 3px rgba(0,0,0,0.03)',
            display: 'flex',
            alignItems: 'center',
            gap: 14
          }}
        >
          <div
            style={{
              width: 44,
              height: 44,
              borderRadius: 9,
              background: '#faf5ff',
              color: '#7e22ce',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center'
            }}
          >
            <ShieldCheck size={22} />
          </div>
          <div>
            <div style={{ fontSize: 11.5, fontWeight: 600, color: '#64748b', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
              Areas with Manager
            </div>
            <div style={{ fontSize: 22, fontWeight: 800, color: '#7e22ce', marginTop: 2 }}>
              {isLoading ? '...' : stats.withManager}
            </div>
          </div>
        </div>

        <div
          style={{
            background: '#ffffff',
            borderRadius: 10,
            padding: '14px 18px',
            border: '1px solid #e2e8f0',
            boxShadow: '0 1px 3px rgba(0,0,0,0.03)',
            display: 'flex',
            alignItems: 'center',
            gap: 14
          }}
        >
          <div
            style={{
              width: 44,
              height: 44,
              borderRadius: 9,
              background: '#fff7ed',
              color: '#ea580c',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center'
            }}
          >
            <Users size={22} />
          </div>
          <div>
            <div style={{ fontSize: 11.5, fontWeight: 600, color: '#64748b', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
              Mapped Executives
            </div>
            <div style={{ fontSize: 22, fontWeight: 800, color: '#ea580c', marginTop: 2 }}>
              {isLoading ? '...' : stats.totalExecutivesAssigned}
            </div>
          </div>
        </div>
      </div>

      {/* ── Info Box explaining CRM Auto-Assignment ── */}
      <div
        style={{
          background: '#f8fafc',
          border: '1px solid #e2e8f0',
          borderLeft: `4px solid ${BRAND}`,
          borderRadius: 8,
          padding: '12px 16px',
          display: 'flex',
          alignItems: 'flex-start',
          gap: 12
        }}
      >
        <Info size={18} color={BRAND} style={{ marginTop: 2, flexShrink: 0 }} />
        <div style={{ fontSize: 12.5, color: '#475569', lineHeight: 1.5 }}>
          <strong style={{ color: '#0f172a' }}>City-wise Area CRM Routing Engine:</strong> Areas are mapped directly under each City. Whenever a new Lead is created or imported with an assigned City &amp; Area, the system automatically assigns the area's <strong>Sales Executive</strong> as the lead owner and maps the <strong>Area Sales Manager</strong> as the supervisor.
        </div>
      </div>

      {/* ── Quick City Filter Pills Row ── */}
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          gap: 8,
          overflowX: 'auto',
          paddingBottom: 4,
          scrollbarWidth: 'thin'
        }}
      >
        <span style={{ fontSize: 12, fontWeight: 700, color: '#64748b', textTransform: 'uppercase', whiteSpace: 'nowrap', display: 'flex', alignItems: 'center', gap: 5 }}>
          <Building2 size={14} color={BRAND} />
          <span>Cities:</span>
        </span>

        <button
          type="button"
          onClick={() => setCityFilter('all')}
          style={{
            padding: '5px 12px',
            borderRadius: 20,
            fontSize: 12,
            fontWeight: 600,
            border: cityFilter === 'all' ? `1px solid ${BRAND}` : '1px solid #cbd5e1',
            background: cityFilter === 'all' ? BRAND : '#ffffff',
            color: cityFilter === 'all' ? '#ffffff' : '#475569',
            cursor: 'pointer',
            display: 'inline-flex',
            alignItems: 'center',
            gap: 6,
            whiteSpace: 'nowrap',
            boxShadow: cityFilter === 'all' ? '0 1px 4px rgba(46,111,160,0.3)' : 'none',
            transition: 'all 0.15s ease'
          }}
        >
          <span>All Cities</span>
          <span
            style={{
              fontSize: 11,
              padding: '1px 6px',
              borderRadius: 10,
              background: cityFilter === 'all' ? 'rgba(255,255,255,0.25)' : '#f1f5f9',
              color: cityFilter === 'all' ? '#ffffff' : '#64748b',
              fontWeight: 700
            }}
          >
            {areas.length}
          </span>
        </button>

        {allAvailableCities.map(c => {
          const count = areas.filter(a => (a.city || '').toLowerCase() === c.name.toLowerCase()).length;
          const isSelected = cityFilter.toLowerCase() === c.name.toLowerCase();
          return (
            <button
              key={c.name}
              type="button"
              onClick={() => setCityFilter(isSelected ? 'all' : c.name)}
              style={{
                padding: '5px 12px',
                borderRadius: 20,
                fontSize: 12,
                fontWeight: 600,
                border: isSelected ? `1px solid ${BRAND}` : '1px solid #cbd5e1',
                background: isSelected ? BRAND : '#ffffff',
                color: isSelected ? '#ffffff' : '#475569',
                cursor: 'pointer',
                display: 'inline-flex',
                alignItems: 'center',
                gap: 6,
                whiteSpace: 'nowrap',
                boxShadow: isSelected ? '0 1px 4px rgba(46,111,160,0.3)' : 'none',
                transition: 'all 0.15s ease'
              }}
            >
              <span>{c.name}</span>
              <span
                style={{
                  fontSize: 11,
                  padding: '1px 6px',
                  borderRadius: 10,
                  background: isSelected ? 'rgba(255,255,255,0.25)' : '#f1f5f9',
                  color: isSelected ? '#ffffff' : '#64748b',
                  fontWeight: 700
                }}
              >
                {count}
              </span>
            </button>
          );
        })}
      </div>

      {/* ── Action and Filter Bar ── */}
      <div
        style={{
          background: '#ffffff',
          borderRadius: 10,
          border: '1px solid #e2e8f0',
          padding: '12px 16px',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          flexWrap: 'wrap',
          gap: 12
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, flex: 1, minWidth: 260 }}>
          {/* Search */}
          <div
            style={{
              position: 'relative',
              flex: 1,
              maxWidth: 320
            }}
          >
            <Search
              size={15}
              style={{ position: 'absolute', left: 11, top: '50%', transform: 'translateY(-50%)', color: '#94a3b8' }}
            />
            <input
              type="text"
              placeholder="Search area, city, pincode, manager or executive..."
              value={searchQuery}
              onChange={e => setSearchQuery(e.target.value)}
              style={{
                width: '100%',
                padding: '8px 12px 8px 32px',
                fontSize: 13,
                borderRadius: 7,
                border: '1px solid #cbd5e1',
                outline: 'none',
                backgroundColor: '#ffffff'
              }}
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                style={{
                  position: 'absolute',
                  right: 9,
                  top: '50%',
                  transform: 'translateY(-50%)',
                  background: 'none',
                  border: 'none',
                  cursor: 'pointer',
                  color: '#94a3b8'
                }}
              >
                <X size={14} />
              </button>
            )}
          </div>

          {/* City Filter Dropdown */}
          <select
            value={cityFilter}
            onChange={e => setCityFilter(e.target.value)}
            style={{
              padding: '8px 12px',
              fontSize: 13,
              borderRadius: 7,
              border: '1px solid #cbd5e1',
              backgroundColor: '#ffffff',
              color: '#334155',
              cursor: 'pointer'
            }}
          >
            <option value="all">All Cities ({allAvailableCities.length})</option>
            {allAvailableCities.map(c => (
              <option key={c.name} value={c.name}>
                {c.name} {c.state ? `(${c.state})` : ''}
              </option>
            ))}
          </select>

          {/* Status Filter */}
          <select
            value={statusFilter}
            onChange={e => setStatusFilter(e.target.value)}
            style={{
              padding: '8px 12px',
              fontSize: 13,
              borderRadius: 7,
              border: '1px solid #cbd5e1',
              backgroundColor: '#ffffff',
              color: '#334155',
              cursor: 'pointer'
            }}
          >
            <option value="all">All Status</option>
            <option value="active">Active Only</option>
            <option value="inactive">Inactive Only</option>
          </select>
        </div>

        {/* Right side: View Mode switcher & Add New Area */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
          {/* View Mode Switcher */}
          <div
            style={{
              display: 'inline-flex',
              background: '#f1f5f9',
              borderRadius: 8,
              padding: 3,
              border: '1px solid #e2e8f0'
            }}
          >
            <button
              type="button"
              onClick={() => setViewMode('cityWise')}
              title="View areas grouped by city"
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: 6,
                padding: '6px 12px',
                fontSize: 12,
                fontWeight: 700,
                borderRadius: 6,
                border: 'none',
                cursor: 'pointer',
                background: viewMode === 'cityWise' ? '#ffffff' : 'transparent',
                color: viewMode === 'cityWise' ? BRAND : '#64748b',
                boxShadow: viewMode === 'cityWise' ? '0 1px 3px rgba(0,0,0,0.1)' : 'none',
                transition: 'all 0.15s ease'
              }}
            >
              <Building2 size={14} />
              <span>City-Wise View</span>
            </button>
            <button
              type="button"
              onClick={() => setViewMode('table')}
              title="View all areas in flat list"
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: 6,
                padding: '6px 12px',
                fontSize: 12,
                fontWeight: 700,
                borderRadius: 6,
                border: 'none',
                cursor: 'pointer',
                background: viewMode === 'table' ? '#ffffff' : 'transparent',
                color: viewMode === 'table' ? BRAND : '#64748b',
                boxShadow: viewMode === 'table' ? '0 1px 3px rgba(0,0,0,0.1)' : 'none',
                transition: 'all 0.15s ease'
              }}
            >
              <Filter size={14} />
              <span>Flat Table</span>
            </button>
          </div>

          <button
            type="button"
            onClick={() => {
              loadAreas(true);
              loadMasterCities();
            }}
            disabled={isRefreshing}
            title="Refresh List"
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'center',
              width: 36,
              height: 36,
              borderRadius: 7,
              border: '1px solid #cbd5e1',
              background: '#ffffff',
              color: '#475569',
              cursor: 'pointer'
            }}
          >
            <RefreshCw size={15} className={isRefreshing ? 'animate-spin' : ''} />
          </button>

          <button
            type="button"
            onClick={() => handleOpenCreate()}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: 7,
              padding: '8px 16px',
              borderRadius: 7,
              border: 'none',
              background: BRAND,
              color: '#ffffff',
              fontSize: 13,
              fontWeight: 700,
              cursor: 'pointer',
              boxShadow: '0 2px 4px rgba(46,111,160,0.25)'
            }}
          >
            <Plus size={15} />
            <span>Add New Area</span>
          </button>
        </div>
      </div>

      {/* ── VIEW MODE 1: CITY-WISE GROUPED VIEW ── */}
      {viewMode === 'cityWise' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          {isLoading ? (
            <div style={{ background: '#ffffff', borderRadius: 10, border: '1px solid #e2e8f0', padding: 48, textAlign: 'center', color: '#64748b' }}>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 10 }}>
                <RefreshCw size={20} className="animate-spin" color={BRAND} />
                <span style={{ fontSize: 14, fontWeight: 600 }}>Loading city-wise operational territories...</span>
              </div>
            </div>
          ) : cityWiseGroups.length === 0 ? (
            <div style={{ background: '#ffffff', borderRadius: 10, border: '1px solid #e2e8f0', padding: 48, textAlign: 'center', color: '#64748b' }}>
              <MapPin size={40} color="#cbd5e1" style={{ margin: '0 auto 12px' }} />
              <div style={{ fontSize: 16, fontWeight: 700, color: '#334155' }}>No Cities or Areas Found</div>
              <div style={{ fontSize: 13, color: '#94a3b8', marginTop: 4 }}>
                {searchQuery || cityFilter !== 'all' || statusFilter !== 'all'
                  ? 'Try clearing or changing your filters'
                  : 'Start by adding an operational area under a city.'}
              </div>
              <button
                type="button"
                onClick={() => handleOpenCreate()}
                style={{
                  marginTop: 16,
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 6,
                  padding: '8px 16px',
                  borderRadius: 6,
                  border: 'none',
                  background: BRAND,
                  color: '#ffffff',
                  fontSize: 13,
                  fontWeight: 700,
                  cursor: 'pointer'
                }}
              >
                <Plus size={15} /> Add First Area
              </button>
            </div>
          ) : (
            cityWiseGroups.map(group => {
              const isCollapsed = collapsedCities[group.cityName];
              return (
                <div
                  key={group.cityName}
                  style={{
                    background: '#ffffff',
                    borderRadius: 10,
                    border: '1px solid #e2e8f0',
                    overflow: 'hidden',
                    boxShadow: '0 1px 3px rgba(0,0,0,0.02)'
                  }}
                >
                  {/* City Section Header */}
                  <div
                    style={{
                      background: '#f8fafc',
                      padding: '12px 18px',
                      borderBottom: isCollapsed ? 'none' : '1px solid #e2e8f0',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      flexWrap: 'wrap',
                      gap: 12
                    }}
                  >
                    <div
                      onClick={() => toggleCityCollapse(group.cityName)}
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: 12,
                        cursor: 'pointer',
                        userSelect: 'none'
                      }}
                    >
                      <div
                        style={{
                          width: 38,
                          height: 38,
                          borderRadius: 8,
                          background: '#eff6ff',
                          color: BRAND,
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center'
                        }}
                      >
                        <Building2 size={20} />
                      </div>
                      <div>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                          <span style={{ fontSize: 16, fontWeight: 800, color: '#0f172a' }}>
                            {group.cityName}
                          </span>
                          {group.cityInfo?.state && (
                            <span style={{ fontSize: 12, color: '#64748b' }}>
                              • {group.cityInfo.state}
                            </span>
                          )}
                          {isCollapsed ? <ChevronDown size={16} color="#94a3b8" /> : <ChevronUp size={16} color="#94a3b8" />}
                        </div>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginTop: 3 }}>
                          <span style={{ fontSize: 11.5, fontWeight: 700, color: BRAND }}>
                            {group.totalCount} {group.totalCount === 1 ? 'Area' : 'Areas'}
                          </span>
                          <span style={{ fontSize: 11.5, color: '#16a34a', fontWeight: 600 }}>
                            • {group.activeCount} Active
                          </span>
                          {group.withManagerCount > 0 && (
                            <span style={{ fontSize: 11.5, color: '#7c3aed', fontWeight: 600 }}>
                              • {group.withManagerCount} Supervised
                            </span>
                          )}
                          {group.executivesCount > 0 && (
                            <span style={{ fontSize: 11.5, color: '#ea580c', fontWeight: 600 }}>
                              • {group.executivesCount} {group.executivesCount === 1 ? 'Executive' : 'Executives'}
                            </span>
                          )}
                        </div>
                      </div>
                    </div>

                    {/* Quick Button to Add Area in this exact City */}
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                      <button
                        type="button"
                        onClick={() => handleOpenCreate(group.cityName)}
                        style={{
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: 6,
                          padding: '6px 12px',
                          borderRadius: 6,
                          border: `1px solid ${BRAND}`,
                          background: '#ffffff',
                          color: BRAND,
                          fontSize: 12,
                          fontWeight: 700,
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
                        <Plus size={13} />
                        <span>Add Area in {group.cityName}</span>
                      </button>
                    </div>
                  </div>

                  {/* City Areas Table (Collapsible) */}
                  {!isCollapsed && (
                    <div style={{ overflowX: 'auto' }}>
                      {group.areas.length === 0 ? (
                        <div style={{ padding: '24px 18px', textAlign: 'center', background: '#ffffff', color: '#94a3b8' }}>
                          <div style={{ fontSize: 13, fontWeight: 500 }}>
                            No operational areas mapped under <strong>{group.cityName}</strong> yet.
                          </div>
                          <button
                            type="button"
                            onClick={() => handleOpenCreate(group.cityName)}
                            style={{
                              marginTop: 10,
                              display: 'inline-flex',
                              alignItems: 'center',
                              gap: 5,
                              padding: '5px 12px',
                              borderRadius: 5,
                              border: 'none',
                              background: '#f1f5f9',
                              color: BRAND,
                              fontSize: 12,
                              fontWeight: 700,
                              cursor: 'pointer'
                            }}
                          >
                            <Plus size={13} /> Add Area to {group.cityName}
                          </button>
                        </div>
                      ) : (
                        <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', fontSize: 13 }}>
                          <thead>
                            <tr style={{ background: '#ffffff', borderBottom: '1px solid #f1f5f9', color: '#64748b', fontSize: 11.5, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.03em' }}>
                              <th style={{ padding: '10px 16px' }}>Area &amp; Pincode</th>
                              <th style={{ padding: '10px 16px' }}>Assigned Sales Manager</th>
                              <th style={{ padding: '10px 16px' }}>Assigned Executives</th>
                              <th style={{ padding: '10px 16px' }}>CRM Auto Routing</th>
                              <th style={{ padding: '10px 16px', textAlign: 'center' }}>Status</th>
                              <th style={{ padding: '10px 16px', textAlign: 'right' }}>Actions</th>
                            </tr>
                          </thead>
                          <tbody>
                            {group.areas.map(area => {
                              const areaName = area.area_name || area.areaName || 'Unnamed Area';
                              const mgr = area.assigned_sales_manager;
                              const execs = area.assigned_executives || [];
                              const isActive = area.is_active !== false;

                              return (
                                <tr
                                  key={area._id}
                                  style={{
                                    borderBottom: '1px solid #f8fafc',
                                    transition: 'background-color 0.15s ease'
                                  }}
                                  onMouseEnter={e => (e.currentTarget.style.backgroundColor = '#fbfcfe')}
                                  onMouseLeave={e => (e.currentTarget.style.backgroundColor = 'transparent')}
                                >
                                  {/* Area & Location */}
                                  <td style={{ padding: '12px 16px' }}>
                                    <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                                      <div
                                        style={{
                                          width: 32,
                                          height: 32,
                                          borderRadius: 7,
                                          background: isActive ? '#f0fdf4' : '#f1f5f9',
                                          color: isActive ? '#15803d' : '#94a3b8',
                                          display: 'flex',
                                          alignItems: 'center',
                                          justifyContent: 'center',
                                          flexShrink: 0
                                        }}
                                      >
                                        <MapPin size={16} />
                                      </div>
                                      <div>
                                        <div style={{ fontWeight: 700, color: '#0f172a', fontSize: 13.5 }}>
                                          {areaName}
                                        </div>
                                        <div style={{ fontSize: 11.5, color: '#64748b', display: 'flex', alignItems: 'center', gap: 6, marginTop: 2 }}>
                                          <span>{area.city}</span>
                                          {area.pincode && (
                                            <span
                                              style={{
                                                fontSize: 10.5,
                                                background: '#f1f5f9',
                                                color: '#475569',
                                                padding: '1px 6px',
                                                borderRadius: 4,
                                                fontWeight: 600
                                              }}
                                            >
                                              PIN: {area.pincode}
                                            </span>
                                          )}
                                        </div>
                                      </div>
                                    </div>
                                  </td>

                                  {/* Sales Manager */}
                                  <td style={{ padding: '12px 16px' }}>
                                    {mgr ? (
                                      <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                                        <div
                                          style={{
                                            width: 26,
                                            height: 26,
                                            borderRadius: '50%',
                                            background: '#ede9fe',
                                            color: '#7c3aed',
                                            fontWeight: 700,
                                            fontSize: 11,
                                            display: 'flex',
                                            alignItems: 'center',
                                            justifyContent: 'center',
                                            flexShrink: 0
                                          }}
                                        >
                                          {(mgr.name || 'M')[0].toUpperCase()}
                                        </div>
                                        <div>
                                          <div style={{ fontWeight: 600, color: '#1e293b', fontSize: 12.5 }}>
                                            {mgr.name}
                                          </div>
                                          <div style={{ fontSize: 11, color: '#64748b' }}>
                                            {mgr.email || 'Area Supervisor'}
                                          </div>
                                        </div>
                                      </div>
                                    ) : (
                                      <span
                                        style={{
                                          display: 'inline-flex',
                                          alignItems: 'center',
                                          gap: 4,
                                          fontSize: 11,
                                          color: '#b45309',
                                          background: '#fef3c7',
                                          padding: '2px 8px',
                                          borderRadius: 5,
                                          fontWeight: 600
                                        }}
                                      >
                                        <AlertTriangle size={11} />
                                        Unassigned
                                      </span>
                                    )}
                                  </td>

                                  {/* Assigned Executives */}
                                  <td style={{ padding: '12px 16px' }}>
                                    {execs.length > 0 ? (
                                      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 4, maxWidth: 260 }}>
                                        {execs.slice(0, 3).map((e, i) => (
                                          <span
                                            key={e._id || i}
                                            style={{
                                              display: 'inline-flex',
                                              alignItems: 'center',
                                              gap: 4,
                                              background: '#eff6ff',
                                              color: '#1d4ed8',
                                              fontSize: 11,
                                              fontWeight: 600,
                                              padding: '2px 7px',
                                              borderRadius: 10,
                                              border: '1px solid #dbeafe'
                                            }}
                                          >
                                            {e.name || 'Executive'}
                                          </span>
                                        ))}
                                        {execs.length > 3 && (
                                          <span
                                            style={{
                                              fontSize: 11,
                                              color: '#64748b',
                                              fontWeight: 600,
                                              alignSelf: 'center'
                                            }}
                                          >
                                            +{execs.length - 3} more
                                          </span>
                                        )}
                                      </div>
                                    ) : (
                                      <span style={{ fontSize: 11.5, color: '#94a3b8', fontStyle: 'italic' }}>
                                        None (Direct to Manager)
                                      </span>
                                    )}
                                  </td>

                                  {/* CRM Auto Routing Indicator */}
                                  <td style={{ padding: '12px 16px' }}>
                                    <span
                                      style={{
                                        fontSize: 11,
                                        padding: '2px 8px',
                                        borderRadius: 4,
                                        fontWeight: 600,
                                        background: execs.length > 0 && mgr ? '#ecfdf5' : '#f8fafc',
                                        color: execs.length > 0 && mgr ? '#059669' : '#64748b',
                                        border: `1px solid ${execs.length > 0 && mgr ? '#a7f3d0' : '#e2e8f0'}`
                                      }}
                                    >
                                      {execs.length > 0 && mgr
                                        ? 'Executive + Mgr Supervised'
                                        : execs.length > 0
                                        ? 'Auto Direct to Executive'
                                        : mgr
                                        ? 'Auto Direct to Manager'
                                        : 'Pending Team Mapping'}
                                    </span>
                                  </td>

                                  {/* Status */}
                                  <td style={{ padding: '12px 16px', textAlign: 'center' }}>
                                    <button
                                      type="button"
                                      onClick={() => handleToggleStatus(area)}
                                      title="Click to toggle status"
                                      style={{
                                        display: 'inline-flex',
                                        alignItems: 'center',
                                        gap: 5,
                                        fontSize: 11.5,
                                        fontWeight: 700,
                                        padding: '3px 10px',
                                        borderRadius: 12,
                                        border: 'none',
                                        cursor: 'pointer',
                                        background: isActive ? '#dcfce7' : '#f1f5f9',
                                        color: isActive ? '#15803d' : '#64748b'
                                      }}
                                    >
                                      <span
                                        style={{
                                          width: 6,
                                          height: 6,
                                          borderRadius: '50%',
                                          backgroundColor: isActive ? '#15803d' : '#94a3b8'
                                        }}
                                      />
                                      {isActive ? 'Active' : 'Inactive'}
                                    </button>
                                  </td>

                                  {/* Actions */}
                                  <td style={{ padding: '12px 16px', textAlign: 'right' }}>
                                    <div style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                                      <button
                                        type="button"
                                        onClick={() => handleOpenAssign(area)}
                                        title="Assign Sales Team"
                                        style={{
                                          padding: '5px 8px',
                                          borderRadius: 6,
                                          border: '1px solid #e2e8f0',
                                          background: '#ffffff',
                                          color: '#0284c7',
                                          cursor: 'pointer',
                                          display: 'flex',
                                          alignItems: 'center',
                                          gap: 4,
                                          fontSize: 11.5,
                                          fontWeight: 600
                                        }}
                                      >
                                        <Users size={13} />
                                        <span>Team</span>
                                      </button>

                                      <button
                                        type="button"
                                        onClick={() => handleOpenEdit(area)}
                                        title="Edit Area"
                                        style={{
                                          padding: '6px',
                                          borderRadius: 6,
                                          border: '1px solid #e2e8f0',
                                          background: '#ffffff',
                                          color: '#334155',
                                          cursor: 'pointer'
                                        }}
                                      >
                                        <Edit2 size={13} />
                                      </button>

                                      <button
                                        type="button"
                                        onClick={() => {
                                          setDeletingArea(area);
                                          setShowDeleteModal(true);
                                        }}
                                        title="Delete Area"
                                        style={{
                                          padding: '6px',
                                          borderRadius: 6,
                                          border: '1px solid #fee2e2',
                                          background: '#fff5f5',
                                          color: '#dc2626',
                                          cursor: 'pointer'
                                        }}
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
                      )}
                    </div>
                  )}
                </div>
              );
            })
          )}
        </div>
      )}

      {/* ── VIEW MODE 2: FLAT TABLE VIEW ── */}
      {viewMode === 'table' && (
        <div
          style={{
            background: '#ffffff',
            borderRadius: 10,
            border: '1px solid #e2e8f0',
            overflow: 'hidden',
            boxShadow: '0 1px 3px rgba(0,0,0,0.02)'
          }}
        >
          <div style={{ overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', fontSize: 13 }}>
              <thead>
                <tr style={{ background: '#f8fafc', borderBottom: '1px solid #e2e8f0', color: '#475569', fontSize: 12, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.03em' }}>
                  <th style={{ padding: '12px 16px' }}>Area &amp; Location</th>
                  <th style={{ padding: '12px 16px' }}>Assigned Sales Manager</th>
                  <th style={{ padding: '12px 16px' }}>Assigned Executives</th>
                  <th style={{ padding: '12px 16px' }}>CRM Auto Routing</th>
                  <th style={{ padding: '12px 16px', textAlign: 'center' }}>Status</th>
                  <th style={{ padding: '12px 16px', textAlign: 'right' }}>Actions</th>
                </tr>
              </thead>
              <tbody>
                {isLoading ? (
                  <tr>
                    <td colSpan={6} style={{ padding: '40px 16px', textAlign: 'center', color: '#64748b' }}>
                      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 10 }}>
                        <RefreshCw size={18} className="animate-spin" color={BRAND} />
                        <span>Loading areas and territory assignments...</span>
                      </div>
                    </td>
                  </tr>
                ) : filteredAreas.length === 0 ? (
                  <tr>
                    <td colSpan={6} style={{ padding: '48px 16px', textAlign: 'center', color: '#64748b' }}>
                      <MapPin size={36} color="#cbd5e1" style={{ margin: '0 auto 10px' }} />
                      <div style={{ fontSize: 15, fontWeight: 700, color: '#334155' }}>No Areas Found</div>
                      <div style={{ fontSize: 13, color: '#94a3b8', marginTop: 4 }}>
                        {searchQuery || cityFilter !== 'all' || statusFilter !== 'all'
                          ? 'Try adjusting your search or filters'
                          : 'Get started by adding your first operational area / territory.'}
                      </div>
                      {!searchQuery && cityFilter === 'all' && (
                        <button
                          type="button"
                          onClick={() => handleOpenCreate()}
                          style={{
                            marginTop: 14,
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: 6,
                            padding: '7px 14px',
                            borderRadius: 6,
                            border: 'none',
                            background: BRAND,
                            color: '#ffffff',
                            fontSize: 12.5,
                            fontWeight: 700,
                            cursor: 'pointer'
                          }}
                        >
                          <Plus size={14} /> Add Area
                        </button>
                      )}
                    </td>
                  </tr>
                ) : (
                  filteredAreas.map((area, idx) => {
                    const areaName = area.area_name || area.areaName || 'Unnamed Area';
                    const mgr = area.assigned_sales_manager;
                    const execs = area.assigned_executives || [];
                    const isActive = area.is_active !== false;

                    return (
                      <tr
                        key={area._id || idx}
                        style={{
                          borderBottom: '1px solid #f1f5f9',
                          transition: 'background-color 0.15s ease'
                        }}
                        onMouseEnter={e => (e.currentTarget.style.backgroundColor = '#fbfcfe')}
                        onMouseLeave={e => (e.currentTarget.style.backgroundColor = 'transparent')}
                      >
                        {/* Area & Location */}
                        <td style={{ padding: '14px 16px' }}>
                          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                            <div
                              style={{
                                width: 36,
                                height: 36,
                                borderRadius: 8,
                                background: isActive ? '#f0fdf4' : '#f1f5f9',
                                color: isActive ? '#15803d' : '#94a3b8',
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: 'center',
                                flexShrink: 0
                              }}
                            >
                              <MapPin size={18} />
                            </div>
                            <div>
                              <div style={{ fontWeight: 700, color: '#0f172a', fontSize: 13.5 }}>
                                {areaName}
                              </div>
                              <div style={{ fontSize: 12, color: '#64748b', display: 'flex', alignItems: 'center', gap: 6, marginTop: 2 }}>
                                <span>{area.city || '—'}</span>
                                {area.state && <span>• {area.state}</span>}
                                {area.pincode && (
                                  <span
                                    style={{
                                      fontSize: 11,
                                      background: '#f1f5f9',
                                      color: '#475569',
                                      padding: '1px 6px',
                                      borderRadius: 4,
                                      fontWeight: 600
                                    }}
                                  >
                                    {area.pincode}
                                  </span>
                                )}
                              </div>
                            </div>
                          </div>
                        </td>

                        {/* Sales Manager */}
                        <td style={{ padding: '14px 16px' }}>
                          {mgr ? (
                            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                              <div
                                style={{
                                  width: 28,
                                  height: 28,
                                  borderRadius: '50%',
                                  background: '#ede9fe',
                                  color: '#7c3aed',
                                  fontWeight: 700,
                                  fontSize: 11,
                                  display: 'flex',
                                  alignItems: 'center',
                                  justifyContent: 'center',
                                  flexShrink: 0
                                }}
                              >
                                {(mgr.name || 'M')[0].toUpperCase()}
                              </div>
                              <div>
                                <div style={{ fontWeight: 600, color: '#1e293b', fontSize: 12.5 }}>
                                  {mgr.name}
                                </div>
                                <div style={{ fontSize: 11, color: '#64748b' }}>
                                  {mgr.email || 'Area Supervisor'}
                                </div>
                              </div>
                            </div>
                          ) : (
                            <span
                              style={{
                                display: 'inline-flex',
                                alignItems: 'center',
                                gap: 4,
                                fontSize: 11.5,
                                color: '#b45309',
                                background: '#fef3c7',
                                padding: '2px 8px',
                                borderRadius: 5,
                                fontWeight: 600
                              }}
                            >
                              <AlertTriangle size={12} />
                              Unassigned
                            </span>
                          )}
                        </td>

                        {/* Assigned Executives */}
                        <td style={{ padding: '14px 16px' }}>
                          {execs.length > 0 ? (
                            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 5, maxWidth: 280 }}>
                              {execs.slice(0, 3).map((e, i) => (
                                <span
                                  key={e._id || i}
                                  style={{
                                    display: 'inline-flex',
                                    alignItems: 'center',
                                    gap: 4,
                                    background: '#eff6ff',
                                    color: '#1d4ed8',
                                    fontSize: 11.5,
                                    fontWeight: 600,
                                    padding: '2px 8px',
                                    borderRadius: 12,
                                    border: '1px solid #dbeafe'
                                  }}
                                >
                                  {e.name || 'Executive'}
                                </span>
                              ))}
                              {execs.length > 3 && (
                                <span
                                  style={{
                                    fontSize: 11,
                                    color: '#64748b',
                                    fontWeight: 600,
                                    alignSelf: 'center'
                                  }}
                                >
                                  +{execs.length - 3} more
                                </span>
                              )}
                            </div>
                          ) : (
                            <span style={{ fontSize: 12, color: '#94a3b8', fontStyle: 'italic' }}>
                              None (Direct to Manager)
                            </span>
                          )}
                        </td>

                        {/* CRM Auto Routing Indicator */}
                        <td style={{ padding: '14px 16px' }}>
                          <span
                            style={{
                              fontSize: 11,
                              padding: '2px 8px',
                              borderRadius: 4,
                              fontWeight: 600,
                              background: execs.length > 0 && mgr ? '#ecfdf5' : '#f8fafc',
                              color: execs.length > 0 && mgr ? '#059669' : '#64748b',
                              border: `1px solid ${execs.length > 0 && mgr ? '#a7f3d0' : '#e2e8f0'}`
                            }}
                          >
                            {execs.length > 0 && mgr
                              ? 'Executive + Mgr Supervised'
                              : execs.length > 0
                              ? 'Auto Direct to Executive'
                              : mgr
                              ? 'Auto Direct to Manager'
                              : 'Pending Team Mapping'}
                          </span>
                        </td>

                        {/* Status */}
                        <td style={{ padding: '14px 16px', textAlign: 'center' }}>
                          <button
                            type="button"
                            onClick={() => handleToggleStatus(area)}
                            title="Click to toggle status"
                            style={{
                              display: 'inline-flex',
                              alignItems: 'center',
                              gap: 5,
                              fontSize: 11.5,
                              fontWeight: 700,
                              padding: '3px 10px',
                              borderRadius: 12,
                              border: 'none',
                              cursor: 'pointer',
                              background: isActive ? '#dcfce7' : '#f1f5f9',
                              color: isActive ? '#15803d' : '#64748b'
                            }}
                          >
                            <span
                              style={{
                                width: 6,
                                height: 6,
                                borderRadius: '50%',
                                backgroundColor: isActive ? '#15803d' : '#94a3b8'
                              }}
                            />
                            {isActive ? 'Active' : 'Inactive'}
                          </button>
                        </td>

                        {/* Actions */}
                        <td style={{ padding: '14px 16px', textAlign: 'right' }}>
                          <div style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                            <button
                              type="button"
                              onClick={() => handleOpenAssign(area)}
                              title="Assign Sales Team"
                              style={{
                                padding: '5px 8px',
                                borderRadius: 6,
                                border: '1px solid #e2e8f0',
                                background: '#ffffff',
                                color: '#0284c7',
                                cursor: 'pointer',
                                display: 'flex',
                                alignItems: 'center',
                                gap: 4,
                                fontSize: 11.5,
                                fontWeight: 600
                              }}
                            >
                              <Users size={13} />
                              <span>Team</span>
                            </button>

                            <button
                              type="button"
                              onClick={() => handleOpenEdit(area)}
                              title="Edit Area"
                              style={{
                                padding: '6px',
                                borderRadius: 6,
                                border: '1px solid #e2e8f0',
                                background: '#ffffff',
                                color: '#334155',
                                cursor: 'pointer'
                              }}
                            >
                              <Edit2 size={13} />
                            </button>

                            <button
                              type="button"
                              onClick={() => {
                                setDeletingArea(area);
                                setShowDeleteModal(true);
                              }}
                              title="Delete Area"
                              style={{
                                padding: '6px',
                                borderRadius: 6,
                                border: '1px solid #fee2e2',
                                background: '#fff5f5',
                                color: '#dc2626',
                                cursor: 'pointer'
                              }}
                            >
                              <Trash2 size={13} />
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* ── Modal: Create / Edit Area ── */}
      {showModal && (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            backgroundColor: 'rgba(15, 23, 42, 0.45)',
            backdropFilter: 'blur(3px)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            zIndex: 9999,
            padding: 16
          }}
        >
          <div
            style={{
              background: '#ffffff',
              borderRadius: 12,
              width: '100%',
              maxWidth: 580,
              boxShadow: '0 20px 25px -5px rgba(0, 0, 0, 0.1), 0 8px 10px -6px rgba(0, 0, 0, 0.1)',
              overflow: 'hidden',
              display: 'flex',
              flexDirection: 'column',
              maxHeight: '90vh'
            }}
          >
            {/* Modal Header */}
            <div
              style={{
                padding: '16px 20px',
                borderBottom: '1px solid #e2e8f0',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                background: '#f8fafc'
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                <div
                  style={{
                    width: 32,
                    height: 32,
                    borderRadius: 7,
                    background: BRAND,
                    color: '#ffffff',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center'
                  }}
                >
                  <MapPin size={17} />
                </div>
                <div>
                  <h3 style={{ margin: 0, fontSize: 16, fontWeight: 700, color: '#0f172a' }}>
                    {editingArea ? 'Edit Operational Area' : 'Add New Operational Area'}
                  </h3>
                  <div style={{ fontSize: 12, color: '#64748b' }}>
                    Map area to City Master and configure CRM sales routing
                  </div>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowModal(false)}
                style={{
                  background: 'none',
                  border: 'none',
                  color: '#94a3b8',
                  cursor: 'pointer',
                  padding: 4
                }}
              >
                <X size={18} />
              </button>
            </div>

            {/* Modal Body */}
            <form onSubmit={handleSubmitArea} style={{ display: 'flex', flexDirection: 'column', flex: 1, overflowY: 'auto' }}>
              <div style={{ padding: '20px', display: 'flex', flexDirection: 'column', gap: 14 }}>
                {/* City Selection from City Master */}
                <div>
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 5 }}>
                    <label style={{ fontSize: 12.5, fontWeight: 700, color: '#334155' }}>
                      City (from City Master) <span style={{ color: '#dc2626' }}>*</span>
                    </label>
                    <button
                      type="button"
                      onClick={() => {
                        setIsCustomCity(!isCustomCity);
                        if (!isCustomCity) setFormData(prev => ({ ...prev, city: '' }));
                      }}
                      style={{
                        background: 'none',
                        border: 'none',
                        color: BRAND,
                        fontSize: 11.5,
                        fontWeight: 600,
                        cursor: 'pointer',
                        padding: 0
                      }}
                    >
                      {isCustomCity ? '← Pick from City Master' : '+ Enter Custom City'}
                    </button>
                  </div>

                  {!isCustomCity ? (
                    <select
                      required
                      value={formData.city}
                      onChange={handleCitySelectChange}
                      style={{
                        width: '100%',
                        padding: '8px 12px',
                        fontSize: 13,
                        borderRadius: 7,
                        border: '1px solid #cbd5e1',
                        backgroundColor: '#ffffff',
                        outline: 'none'
                      }}
                    >
                      <option value="">-- Select Operational City --</option>
                      {allAvailableCities.map(c => (
                        <option key={c.name} value={c.name}>
                          {c.name} {c.state ? `(${c.state})` : ''} {c.fromMaster ? '✓ Master' : ''}
                        </option>
                      ))}
                      <option value="__CUSTOM__">+ Add Custom / Other City...</option>
                    </select>
                  ) : (
                    <input
                      type="text"
                      required
                      placeholder="Type custom city name (e.g. Pune, Rajkot, Noida)"
                      value={formData.city}
                      onChange={e => setFormData({ ...formData, city: e.target.value })}
                      style={{
                        width: '100%',
                        padding: '8px 12px',
                        fontSize: 13,
                        borderRadius: 7,
                        border: '1px solid #cbd5e1',
                        outline: 'none',
                        backgroundColor: '#ffffff'
                      }}
                    />
                  )}
                  <div style={{ fontSize: 11.5, color: '#64748b', marginTop: 4 }}>
                    Areas are organized city-wise. Selecting a city automatically loads its state.
                  </div>
                </div>

                {/* Area Name */}
                <div>
                  <label style={{ display: 'block', fontSize: 12.5, fontWeight: 700, color: '#334155', marginBottom: 5 }}>
                    Area / Locality Name <span style={{ color: '#dc2626' }}>*</span>
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Vatva GIDC, Changodar, Naroda, Sanand, Bandra Kurla, etc."
                    value={formData.area_name}
                    onChange={e => setFormData({ ...formData, area_name: e.target.value })}
                    style={{
                      width: '100%',
                      padding: '8px 12px',
                      fontSize: 13,
                      borderRadius: 7,
                      border: '1px solid #cbd5e1',
                      outline: 'none',
                      backgroundColor: '#ffffff'
                    }}
                  />
                </div>

                {/* State & Pincode */}
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
                  <div>
                    <label style={{ display: 'block', fontSize: 12.5, fontWeight: 700, color: '#334155', marginBottom: 5 }}>
                      State
                    </label>
                    <input
                      type="text"
                      placeholder="e.g. Gujarat"
                      value={formData.state}
                      onChange={e => setFormData({ ...formData, state: e.target.value })}
                      style={{
                        width: '100%',
                        padding: '8px 12px',
                        fontSize: 13,
                        borderRadius: 7,
                        border: '1px solid #cbd5e1',
                        outline: 'none'
                      }}
                    />
                  </div>
                  <div>
                    <label style={{ display: 'block', fontSize: 12.5, fontWeight: 700, color: '#334155', marginBottom: 5 }}>
                      Pincode
                    </label>
                    <input
                      type="text"
                      placeholder="e.g. 382445"
                      value={formData.pincode}
                      onChange={e => setFormData({ ...formData, pincode: e.target.value })}
                      style={{
                        width: '100%',
                        padding: '8px 12px',
                        fontSize: 13,
                        borderRadius: 7,
                        border: '1px solid #cbd5e1',
                        outline: 'none'
                      }}
                    />
                  </div>
                </div>

                {/* Country */}
                <div>
                  <label style={{ display: 'block', fontSize: 12.5, fontWeight: 700, color: '#334155', marginBottom: 5 }}>
                    Country
                  </label>
                  <input
                    type="text"
                    value={formData.country}
                    onChange={e => setFormData({ ...formData, country: e.target.value })}
                    style={{
                      width: '100%',
                      padding: '8px 12px',
                      fontSize: 13,
                      borderRadius: 7,
                      border: '1px solid #cbd5e1',
                      outline: 'none'
                    }}
                  />
                </div>

                {/* Assigned Sales Manager */}
                <div>
                  <label style={{ display: 'block', fontSize: 12.5, fontWeight: 700, color: '#334155', marginBottom: 5 }}>
                    Assigned Sales Manager (Supervising Lead Manager)
                  </label>
                  <select
                    value={formData.assigned_sales_manager}
                    onChange={e => setFormData({ ...formData, assigned_sales_manager: e.target.value })}
                    style={{
                      width: '100%',
                      padding: '8px 12px',
                      fontSize: 13,
                      borderRadius: 7,
                      border: '1px solid #cbd5e1',
                      backgroundColor: '#ffffff'
                    }}
                  >
                    <option value="">-- None (No Manager) --</option>
                    {salesManagers.map(u => (
                      <option key={u._id || u.id} value={u._id || u.id}>
                        {u.name} ({u.email || u.backendRole || u.role})
                      </option>
                    ))}
                  </select>
                  <div style={{ fontSize: 11.5, color: '#64748b', marginTop: 4 }}>
                    Leads created in this area will automatically be supervised by this manager.
                  </div>
                </div>

                {/* Assigned Sales Executives */}
                <div>
                  <label style={{ display: 'block', fontSize: 12.5, fontWeight: 700, color: '#334155', marginBottom: 5 }}>
                    Assigned Sales Executives (Primary Lead Owners)
                  </label>
                  <div
                    style={{
                      border: '1px solid #cbd5e1',
                      borderRadius: 7,
                      padding: '10px',
                      maxHeight: 150,
                      overflowY: 'auto',
                      display: 'flex',
                      flexDirection: 'column',
                      gap: 6,
                      background: '#f8fafc'
                    }}
                  >
                    {salesExecutives.length === 0 ? (
                      <div style={{ fontSize: 12, color: '#94a3b8' }}>No sales executives found in User Directory</div>
                    ) : (
                      salesExecutives.map(u => {
                        const uid = u._id || u.id;
                        const isChecked = formData.assigned_executives.includes(uid);
                        return (
                          <label
                            key={uid}
                            style={{
                              display: 'flex',
                              alignItems: 'center',
                              gap: 8,
                              fontSize: 12.5,
                              color: '#334155',
                              cursor: 'pointer',
                              padding: '4px 6px',
                              borderRadius: 4,
                              background: isChecked ? '#eff6ff' : 'transparent'
                            }}
                          >
                            <input
                              type="checkbox"
                              checked={isChecked}
                              onChange={() => handleToggleExecutive(uid, false)}
                              style={{ cursor: 'pointer' }}
                            />
                            <span style={{ fontWeight: isChecked ? 700 : 500 }}>{u.name}</span>
                            <span style={{ fontSize: 11, color: '#64748b' }}>({u.email || u.role})</span>
                          </label>
                        );
                      })
                    )}
                  </div>
                  <div style={{ fontSize: 11.5, color: '#64748b', marginTop: 4 }}>
                    New leads in this area will assign the executive as primary owner.
                  </div>
                </div>

                {/* Active Status */}
                <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginTop: 4 }}>
                  <input
                    type="checkbox"
                    id="is_active_checkbox"
                    checked={formData.is_active}
                    onChange={e => setFormData({ ...formData, is_active: e.target.checked })}
                    style={{ width: 16, height: 16, cursor: 'pointer' }}
                  />
                  <label htmlFor="is_active_checkbox" style={{ fontSize: 13, fontWeight: 600, color: '#334155', cursor: 'pointer' }}>
                    Active Territory (Enabled in CRM Lead and Customer forms)
                  </label>
                </div>
              </div>

              {/* Modal Footer */}
              <div
                style={{
                  padding: '14px 20px',
                  borderTop: '1px solid #e2e8f0',
                  background: '#f8fafc',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'flex-end',
                  gap: 10
                }}
              >
                <button
                  type="button"
                  onClick={() => setShowModal(false)}
                  style={{
                    padding: '8px 16px',
                    borderRadius: 7,
                    border: '1px solid #cbd5e1',
                    background: '#ffffff',
                    color: '#475569',
                    fontSize: 13,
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
                    padding: '8px 18px',
                    borderRadius: 7,
                    border: 'none',
                    background: BRAND,
                    color: '#ffffff',
                    fontSize: 13,
                    fontWeight: 700,
                    cursor: isSubmitting ? 'not-allowed' : 'pointer',
                    boxShadow: '0 2px 4px rgba(46,111,160,0.2)'
                  }}
                >
                  {isSubmitting ? 'Saving...' : editingArea ? 'Update Area' : 'Create Area'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ── Modal: Quick Assign Sales Team ── */}
      {showAssignModal && assigningArea && (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            backgroundColor: 'rgba(15, 23, 42, 0.45)',
            backdropFilter: 'blur(3px)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            zIndex: 9999,
            padding: 16
          }}
        >
          <div
            style={{
              background: '#ffffff',
              borderRadius: 12,
              width: '100%',
              maxWidth: 520,
              boxShadow: '0 20px 25px -5px rgba(0, 0, 0, 0.1)',
              overflow: 'hidden',
              display: 'flex',
              flexDirection: 'column'
            }}
          >
            <div
              style={{
                padding: '16px 20px',
                borderBottom: '1px solid #e2e8f0',
                background: '#f8fafc',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between'
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                <Users size={18} color={BRAND} />
                <div>
                  <h3 style={{ margin: 0, fontSize: 16, fontWeight: 700, color: '#0f172a' }}>
                    Assign Team: {assigningArea.area_name || assigningArea.areaName}
                  </h3>
                  <div style={{ fontSize: 12, color: '#64748b' }}>
                    {assigningArea.city} {assigningArea.state ? `• ${assigningArea.state}` : ''}
                  </div>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowAssignModal(false)}
                style={{ background: 'none', border: 'none', color: '#94a3b8', cursor: 'pointer' }}
              >
                <X size={18} />
              </button>
            </div>

            <form onSubmit={handleSaveTeam} style={{ padding: '20px', display: 'flex', flexDirection: 'column', gap: 14 }}>
              <div>
                <label style={{ display: 'block', fontSize: 12.5, fontWeight: 700, color: '#334155', marginBottom: 5 }}>
                  Sales Manager (Supervisor)
                </label>
                <select
                  value={teamData.assigned_sales_manager}
                  onChange={e => setTeamData({ ...teamData, assigned_sales_manager: e.target.value })}
                  style={{
                    width: '100%',
                    padding: '8px 12px',
                    fontSize: 13,
                    borderRadius: 7,
                    border: '1px solid #cbd5e1'
                  }}
                >
                  <option value="">-- None (No Manager) --</option>
                  {salesManagers.map(u => (
                    <option key={u._id || u.id} value={u._id || u.id}>
                      {u.name} ({u.email || u.role})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label style={{ display: 'block', fontSize: 12.5, fontWeight: 700, color: '#334155', marginBottom: 5 }}>
                  Sales Executives (Field Owners)
                </label>
                <div
                  style={{
                    border: '1px solid #cbd5e1',
                    borderRadius: 7,
                    padding: '10px',
                    maxHeight: 180,
                    overflowY: 'auto',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: 6,
                    background: '#f8fafc'
                  }}
                >
                  {salesExecutives.map(u => {
                    const uid = u._id || u.id;
                    const isChecked = teamData.assigned_executives.includes(uid);
                    return (
                      <label
                        key={uid}
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          gap: 8,
                          fontSize: 12.5,
                          color: '#334155',
                          cursor: 'pointer',
                          padding: '4px 6px',
                          borderRadius: 4,
                          background: isChecked ? '#eff6ff' : 'transparent'
                        }}
                      >
                        <input
                          type="checkbox"
                          checked={isChecked}
                          onChange={() => handleToggleExecutive(uid, true)}
                          style={{ cursor: 'pointer' }}
                        />
                        <span style={{ fontWeight: isChecked ? 700 : 500 }}>{u.name}</span>
                        <span style={{ fontSize: 11, color: '#64748b' }}>({u.email || u.role})</span>
                      </label>
                    );
                  })}
                </div>
              </div>

              <div
                style={{
                  display: 'flex',
                  justifyContent: 'flex-end',
                  gap: 10,
                  marginTop: 10,
                  borderTop: '1px solid #e2e8f0',
                  paddingTop: 14
                }}
              >
                <button
                  type="button"
                  onClick={() => setShowAssignModal(false)}
                  style={{
                    padding: '7px 14px',
                    borderRadius: 6,
                    border: '1px solid #cbd5e1',
                    background: '#ffffff',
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
                    padding: '7px 16px',
                    borderRadius: 6,
                    border: 'none',
                    background: BRAND,
                    color: '#ffffff',
                    fontSize: 12.5,
                    fontWeight: 700,
                    cursor: isSubmitting ? 'not-allowed' : 'pointer'
                  }}
                >
                  {isSubmitting ? 'Saving...' : 'Update Team Mapping'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ── Modal: Delete Confirmation ── */}
      {showDeleteModal && deletingArea && (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            backgroundColor: 'rgba(15, 23, 42, 0.45)',
            backdropFilter: 'blur(3px)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            zIndex: 9999,
            padding: 16
          }}
        >
          <div
            style={{
              background: '#ffffff',
              borderRadius: 12,
              width: '100%',
              maxWidth: 420,
              boxShadow: '0 20px 25px -5px rgba(0, 0, 0, 0.1)',
              padding: 20,
              display: 'flex',
              flexDirection: 'column',
              gap: 14
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: 10, color: '#dc2626' }}>
              <div
                style={{
                  width: 36,
                  height: 36,
                  borderRadius: '50%',
                  background: '#fee2e2',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  flexShrink: 0
                }}
              >
                <Trash2 size={18} />
              </div>
              <h3 style={{ margin: 0, fontSize: 16, fontWeight: 700, color: '#0f172a' }}>
                Delete Area
              </h3>
            </div>

            <p style={{ margin: 0, fontSize: 13, color: '#64748b', lineHeight: 1.5 }}>
              Are you sure you want to delete area <strong>{deletingArea.area_name || deletingArea.areaName}</strong>? Leads already associated with this area might lose their territory reference.
            </p>

            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10, marginTop: 6 }}>
              <button
                type="button"
                onClick={() => setShowDeleteModal(false)}
                style={{
                  padding: '7px 14px',
                  borderRadius: 6,
                  border: '1px solid #cbd5e1',
                  background: '#ffffff',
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
                onClick={handleDeleteArea}
                disabled={isSubmitting}
                style={{
                  padding: '7px 16px',
                  borderRadius: 6,
                  border: 'none',
                  background: '#dc2626',
                  color: '#ffffff',
                  fontSize: 12.5,
                  fontWeight: 700,
                  cursor: isSubmitting ? 'not-allowed' : 'pointer'
                }}
              >
                {isSubmitting ? 'Deleting...' : 'Yes, Delete'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default AreaMasterTab;
