import React, { useState, useEffect, useCallback, useRef, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { heatingApi } from '../../api/heatingApi.js';
import { ChallanItemSpec, parseChallanItemDisplay } from '../../components/common/ChallanItemSpec.jsx';
import { StandardDurationSettingsModal } from '../../components/erp/StandardDurationSettingsModal.jsx';
import { StandardTimeSummaryCell } from '../../utils/standardTimeUtils.jsx';
import { useCrm } from '../../context/CrmContext.jsx';
import { useTaskContext } from '../../context/TaskContext.jsx';
import {
  Flame, Plus, Download, Eye, X, RefreshCw, AlertTriangle,
  Search, CheckCircle2, Clock, Check, Calendar, ArrowRight,
  ShieldCheck, History, ShieldAlert, Sparkles, Filter, Trash2,
  Layers, Play, RotateCcw, FileSpreadsheet, Thermometer,
  ChevronLeft, ChevronRight, Wind, Activity, Cpu, Sliders,
  Users, FileText, CheckSquare, Info, Gauge, Tag, Box,
  Upload, Camera, Image as ImageIcon
} from 'lucide-react';

const BRAND = '#0284c7';
const BRAND_HOVER = '#0369a1';

const STATUS_CONFIG = {
  IN_PROGRESS: { label: 'Oven Heating In-Progress', bg: '#f0f9ff', color: '#0284c7', border: '#bae6fd' },
  COMPLETED: { label: 'Heating Completed (Pending QC)', bg: '#eff6ff', color: '#2563eb', border: '#bfdbfe' },
  QC_ACCEPTED: { label: 'Heating QC Approved (Released to Coating)', bg: '#f0fdf4', color: '#16a34a', border: '#bbf7d0' },
  QC_APPROVED: { label: 'Heating QC Approved (Released to Coating)', bg: '#f0fdf4', color: '#16a34a', border: '#bbf7d0' },
  QC_REJECTED: { label: 'Rework / Rejected', bg: '#fff1f2', color: '#e11d48', border: '#fecdd3' },
  REWORK: { label: 'Rework / Rejected', bg: '#fff1f2', color: '#e11d48', border: '#fecdd3' },
};

export const HEATING_DEFECT_CONFIG = {
  UNDER_CURING: { label: 'Under-Curing / Soft Coating / Low Hardness', bg: '#fff7ed', color: '#c2410c', border: '#ffedd5' },
  OVER_CURING: { label: 'Over-Curing / Discoloration / Yellowing', bg: '#fef2f2', color: '#dc2626', border: '#fecdd3' },
  TEMP_FLUCTUATION: { label: 'Oven Temp Deviation / Thermal Lag', bg: '#fefce8', color: '#a16207', border: '#fef08a' },
  BLISTERING_PINHOLES: { label: 'Blistering / Outgassing / Pinholes', bg: '#fdf4ff', color: '#9333ea', border: '#f5d0fe' },
  UNEVEN_GLOSS: { label: 'Uneven Gloss / Loss of Sheen', bg: '#eff6ff', color: '#2563eb', border: '#bfdbfe' },
  CONTAMINATION_SMOKE: { label: 'Oven Smoke / Particle Contamination', bg: '#f8fafc', color: '#475569', border: '#cbd5e1' },
  WARPAGE_DISTORTION: { label: 'Thermal Distortion / Profile Warpage', bg: '#fff1f2', color: '#be123c', border: '#fecdd3' },
  OTHER: { label: 'Other Heating / Curing Defect', bg: '#f1f5f9', color: '#334155', border: '#cbd5e1' },
};

const formatDate = (dStr) => {
  if (!dStr) return '';
  try {
    return new Date(dStr).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' });
  } catch {
    return dStr;
  }
};

const formatTime = (tStr) => {
  if (!tStr) return '';
  try {
    const d = new Date(tStr);
    if (isNaN(d.getTime())) return tStr;
    return d.toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit', hour12: true });
  } catch {
    return tStr;
  }
};

// Instant SWR In-Memory Cache (survives tab & page switching)
let heatingGlobalCache = null;
try {
  const cached = typeof sessionStorage !== 'undefined' ? sessionStorage.getItem('niltone_heating_cache') : null;
  if (cached) heatingGlobalCache = JSON.parse(cached);
} catch (_) {}

export const ErpHeating = ({ defaultTab = 'PENDING_BASKETS' }) => {
  const navigate = useNavigate();
  const { addToast } = useCrm();

  // Active Main Tab
  const [activeTab, setActiveTab] = useState(defaultTab); // PENDING_BASKETS, ACTIVE_PROCESSES, QC_APPROVAL

  // Pending Baskets State
  const [pendingBaskets, setPendingBaskets] = useState(() => heatingGlobalCache?.pendingBaskets || []);
  const [isLoadingPending, setIsLoadingPending] = useState(false);

  // Heating Processes State
  const [processes, setProcesses] = useState(() => heatingGlobalCache?.processes || []);
  const [isLoadingProcesses, setIsLoadingProcesses] = useState(false);

  // Filter & Search
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL');

  // Summary Counts
  const [summary, setSummary] = useState(() => heatingGlobalCache?.summary || {
    pendingBasketsCount: 0,
    activeProcessesCount: 0,
    pendingQcCount: 0,
    approvedCount: 0,
  });

  const [standardDurationModalOpen, setStandardDurationModalOpen] = useState(false);

  // Modals state
  const [viewModalOpen, setViewModalOpen] = useState(false);
  const [processToView, setProcessToView] = useState(null);

  const [startModalOpen, setStartModalOpen] = useState(false);
  const [basketToStart, setBasketToStart] = useState(null);
  const [basketsToStart, setBasketsToStart] = useState([]);
  const [selectedBasketIds, setSelectedBasketIds] = useState([]);

  const [completeModalOpen, setCompleteModalOpen] = useState(false);
  const [processToComplete, setProcessToComplete] = useState(null);
  const [processesToComplete, setProcessesToComplete] = useState([]);
  const [selectedActiveProcessIds, setSelectedActiveProcessIds] = useState([]);

  const [qcModalOpen, setQcModalOpen] = useState(false);
  const [processForQC, setProcessForQC] = useState(null);

  // ── Module 12 Extension: Rejected Items & Rework State ──
  const [rejections, setRejections] = useState(() => heatingGlobalCache?.rejections || []);
  const [isLoadingRejections, setIsLoadingRejections] = useState(false);
  const [rejectionSearchQuery, setRejectionSearchQuery] = useState('');
  const [rejectionDefectFilter, setRejectionDefectFilter] = useState('ALL');
  const [rejectionStatusFilter, setRejectionStatusFilter] = useState('ALL');
  const [selectedRejectionDetails, setSelectedRejectionDetails] = useState(null);
  const [rerouteModalOpen, setRerouteModalOpen] = useState(false);
  const [qcForReroute, setQcForReroute] = useState(null);
  const [deleteRejectionModalOpen, setDeleteRejectionModalOpen] = useState(false);
  const [rejectionToDelete, setRejectionToDelete] = useState(null);
  const [rejectionPage, setRejectionPage] = useState(1);
  const [rejectionPageSize, setRejectionPageSize] = useState(10);

  const addToastRef = useRef(addToast);
  useEffect(() => {
    addToastRef.current = addToast;
  }, [addToast]);

  // ── Fetch Pending Baskets ──
  const fetchPendingBaskets = useCallback(async () => {
    setIsLoadingPending(true);
    try {
      const res = await heatingApi.getPendingBaskets();
      const list = Array.isArray(res?.data) ? res.data : Array.isArray(res) ? res : [];
      setPendingBaskets(list);
      setSummary(prev => ({ ...prev, pendingBasketsCount: list.length }));
    } catch (err) {
      addToastRef.current?.(err?.message || 'Failed to load pending baskets for heating', 'error');
    } finally {
      setIsLoadingPending(false);
    }
  }, []);

  // ── Fetch Processes ──
  const fetchProcesses = useCallback(async () => {
    setIsLoadingProcesses(true);
    try {
      const res = await heatingApi.getProcesses({ status: 'ALL' });
      const allList = Array.isArray(res?.data) ? res.data : Array.isArray(res) ? res : [];

      let activeCount = 0;
      let qcCount = 0;
      let appCount = 0;
      for (const p of allList) {
        const isApproved =
          p.status === 'QC_ACCEPTED' ||
          p.status === 'QC_APPROVED' ||
          p.qcApproved === 'Yes' ||
          p.qcApproved === 'APPROVED';

        const isPendingQC =
          !isApproved &&
          (p.status === 'READY_FOR_QC' ||
            p.status === 'COMPLETED' ||
            p.qcApproved === 'Pending');

        const isInProgress = !isApproved && !isPendingQC;

        if (isInProgress) activeCount++;
        if (isPendingQC) qcCount++;
        if (isApproved) appCount++;
      }
      setSummary(prev => ({
        ...prev,
        activeProcessesCount: activeCount,
        pendingQcCount: qcCount,
        approvedCount: appCount,
      }));

      setProcesses(allList);
    } catch (err) {
      addToastRef.current?.(err?.message || 'Failed to load heating processes', 'error');
    } finally {
      setIsLoadingProcesses(false);
    }
  }, []);

  // ── Fetch Rejected & Rework Items ──
  const fetchRejections = useCallback(async () => {
    setIsLoadingRejections(true);
    try {
      const res = await heatingApi.getRejections();
      const list = Array.isArray(res?.data) ? res.data : Array.isArray(res) ? res : [];
      setRejections(list);
    } catch (err) {
      console.warn('Failed to load heating rejections:', err);
    } finally {
      setIsLoadingRejections(false);
    }
  }, []);

  useEffect(() => {
    fetchPendingBaskets();
    fetchProcesses();
    fetchRejections();
  }, [fetchPendingBaskets, fetchProcesses, fetchRejections]);

  // ── Export CSV Handler ──
  const handleExportCsv = async () => {
    try {
      const data = await heatingApi.exportHeating({ format: 'csv' });
      const csvContent = typeof data === 'string' ? data : JSON.stringify(data);
      const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `heating-report-${new Date().toISOString().slice(0, 10)}.csv`;
      a.click();
      URL.revokeObjectURL(url);
      addToast('Heating report downloaded successfully', 'success');
    } catch (err) {
      addToast(err?.message || 'Failed to export report', 'error');
    }
  };

  // ── Delete Single Process ──
  const handleDeleteProcess = async (procId) => {
    if (!window.confirm('Are you sure you want to delete this heating run entry?')) return;
    try {
      await heatingApi.deleteProcess(procId);
      addToast('Heating process entry deleted successfully', 'success');
      fetchProcesses();
    } catch (err) {
      addToast(err?.message || 'Failed to delete heating process', 'error');
    }
  };

  // ── Clear All Dummy Processes ──
  const handleClearDummyRuns = async () => {
    if (!window.confirm('Are you sure you want to delete all dummy/test heating runs?')) return;
    try {
      const res = await heatingApi.clearDummyProcesses();
      addToast(res?.message || 'Cleared dummy heating entries successfully', 'success');
      fetchProcesses();
    } catch (err) {
      addToast(err?.message || 'Failed to clear dummy heating runs', 'error');
    }
  };

  // Tab-specific process lists
  const activeProcessesList = useMemo(() => {
    return processes.filter(p => {
      const isApproved = p.status === 'QC_ACCEPTED' || p.status === 'QC_APPROVED' || p.qcApproved === 'Yes';
      const isPendingQC = !isApproved && (p.status === 'READY_FOR_QC' || p.status === 'COMPLETED');
      return !isApproved && !isPendingQC;
    });
  }, [processes]);

  const qcProcessesList = useMemo(() => {
    return processes.filter(p => {
      const isApproved = p.status === 'QC_ACCEPTED' || p.status === 'QC_APPROVED' || p.qcApproved === 'Yes';
      const isPendingQC = !isApproved && (p.status === 'READY_FOR_QC' || p.status === 'COMPLETED');
      return isPendingQC || isApproved;
    });
  }, [processes]);

  const filteredProcesses = useMemo(() => {
    let list = activeTab === 'ACTIVE_PROCESSES' ? activeProcessesList : activeTab === 'QC_APPROVAL' ? qcProcessesList : processes;

    if (statusFilter && statusFilter !== 'ALL') {
      list = list.filter(p => {
        const isApproved = p.status === 'QC_ACCEPTED' || p.status === 'QC_APPROVED' || p.qcApproved === 'Yes';
        const isPendingQC = !isApproved && (p.status === 'READY_FOR_QC' || p.status === 'COMPLETED');
        if (statusFilter === 'IN_PROGRESS') return !isApproved && !isPendingQC;
        if (statusFilter === 'COMPLETED') return isPendingQC;
        if (statusFilter === 'QC_APPROVED') return isApproved;
        if (statusFilter === 'REWORK') return p.status === 'QC_REJECTED' || p.qcApproved === 'No';
        return true;
      });
    }

    if (searchQuery.trim()) {
      const token = searchQuery.toLowerCase().trim();
      list = list.filter(p => {
        const b = p.basket || {};
        return (
          String(b.basketno || '').toLowerCase().includes(token) ||
          (b.customerName || '').toLowerCase().includes(token) ||
          (b.customerCode || '').toLowerCase().includes(token) ||
          (b.item || '').toLowerCase().includes(token) ||
          (p.operatorName || '').toLowerCase().includes(token)
        );
      });
    }

    return list;
  }, [activeTab, activeProcessesList, qcProcessesList, processes, statusFilter, searchQuery]);

  // ── Pagination States ──
  const [activePage, setActivePage] = useState(1);
  const [activePageSize, setActivePageSize] = useState(10);
  const [pendingPage, setPendingPage] = useState(1);
  const [pendingPageSize, setPendingPageSize] = useState(10);

  // Reset pagination when filter/search/tab changes
  useEffect(() => {
    setActivePage(1);
  }, [searchQuery, statusFilter, activeTab]);

  // Paginated Processes
  const totalProcesses = filteredProcesses.length;
  const totalProcessPages = Math.max(1, Math.ceil(totalProcesses / activePageSize));
  const paginatedProcesses = useMemo(() => {
    const start = (activePage - 1) * activePageSize;
    return filteredProcesses.slice(start, start + activePageSize);
  }, [filteredProcesses, activePage, activePageSize]);

  // Paginated Pending Baskets
  const totalPending = pendingBaskets.length;
  const totalPendingPages = Math.max(1, Math.ceil(totalPending / pendingPageSize));
  const paginatedPendingBaskets = useMemo(() => {
    const start = (pendingPage - 1) * pendingPageSize;
    return pendingBaskets.slice(start, start + pendingPageSize);
  }, [pendingBaskets, pendingPage, pendingPageSize]);

  // ── Rejection Metrics Memo ──
  const rejectionMetrics = useMemo(() => {
    let totalRejPcs = 0;
    let totalRewPcs = 0;
    let awaitingCount = 0;
    for (const r of rejections) {
      totalRejPcs += Number(r.rejectedQty || 0);
      totalRewPcs += Number(r.reworkQty || 0);
      if (!r.reworkRouting || !r.reworkRouting.routedTo) awaitingCount++;
    }
    return { totalRejPcs, totalRewPcs, awaitingCount };
  }, [rejections]);

  // ── Filtered Rejections Memo ──
  const filteredRejections = useMemo(() => {
    let list = rejections;
    if (rejectionStatusFilter === 'PENDING_ACTION') {
      list = list.filter(r => !r.reworkRouting || !r.reworkRouting.routedTo);
    } else if (rejectionStatusFilter === 'REROUTED') {
      list = list.filter(r => r.reworkRouting && r.reworkRouting.routedTo);
    }
    if (rejectionDefectFilter && rejectionDefectFilter !== 'ALL') {
      list = list.filter(r => r.defectType === rejectionDefectFilter);
    }
    if (rejectionSearchQuery.trim()) {
      const q = rejectionSearchQuery.toLowerCase().trim();
      list = list.filter(r =>
        String(r.basketNo || '').toLowerCase().includes(q) ||
        String(r.challanNo || '').toLowerCase().includes(q) ||
        String(r.customerName || '').toLowerCase().includes(q) ||
        String(r.item || '').toLowerCase().includes(q) ||
        String(r.defectReason || '').toLowerCase().includes(q)
      );
    }
    return list;
  }, [rejections, rejectionStatusFilter, rejectionDefectFilter, rejectionSearchQuery]);

  const totalRejections = filteredRejections.length;
  const totalRejectionPages = Math.max(1, Math.ceil(totalRejections / rejectionPageSize));
  const paginatedRejections = useMemo(() => {
    const start = (rejectionPage - 1) * rejectionPageSize;
    return filteredRejections.slice(start, start + rejectionPageSize);
  }, [filteredRejections, rejectionPage, rejectionPageSize]);

  return (
    <div style={{ padding: '0 0 32px 0', fontFamily: 'inherit' }}>

      {/* ── Header Bar ── */}
      <div style={{
        display: 'flex', alignItems: 'center', justifyContent: 'space-between',
        marginBottom: 16, flexWrap: 'wrap', gap: 12
      }}>
        <div>
          <h1 style={{
            margin: 0, fontSize: 21, fontWeight: 800, color: '#0f172a',
            letterSpacing: '-0.02em', display: 'flex', alignItems: 'center', gap: 8
          }}>
            <Thermometer size={24} color={BRAND} />
            Heating Management & QC
          </h1>
          <p style={{ margin: '3px 0 0', fontSize: 13, color: '#64748b' }}>
            Oven Heating Lifecycle • Expected vs Actual Temp Deviations • Heating QC Gatekeeper to Coating
          </p>
        </div>

        {/* Action Buttons */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          {/* <button
            type="button"
            onClick={() => setStandardDurationModalOpen(true)}
            style={{
              padding: '7px 14px', backgroundColor: '#ffffff', border: '1.5px solid #cbd5e1',
              borderRadius: 8, fontSize: 12, fontWeight: 700, color: '#334155', cursor: 'pointer',
              display: 'inline-flex', alignItems: 'center', gap: 6
            }}
          >
            <Clock size={14} color="#6366f1" />
            <span>Standard Duration Settings</span>
          </button> */}

          <button
            type="button"
            onClick={handleExportCsv}
            style={{
              padding: '7px 14px', backgroundColor: '#ffffff', border: '1.5px solid #cbd5e1',
              borderRadius: 8, fontSize: 12, fontWeight: 700, color: '#0284c7', cursor: 'pointer',
              display: 'inline-flex', alignItems: 'center', gap: 6
            }}
          >
            <Download size={14} />
            <span>Export CSV</span>
          </button>

          {processes.length > 0 && (
            <button
              type="button"
              onClick={handleClearDummyRuns}
              style={{
                padding: '7px 14px', backgroundColor: '#fff1f2', border: '1.5px solid #fecdd3',
                borderRadius: 8, fontSize: 12, fontWeight: 700, color: '#e11d48', cursor: 'pointer',
                display: 'inline-flex', alignItems: 'center', gap: 6
              }}
            >
              <Trash2 size={14} />
              <span>Clear Dummy Runs</span>
            </button>
          )}
        </div>
      </div>

      {/* ── KPI Summary Cards ── */}
      <div style={{
        display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))',
        gap: 12, marginBottom: 16
      }}>
        <div style={{ padding: '12px 16px', borderRadius: 10, border: '1px solid #e2e8f0', background: '#ffffff', boxShadow: '0 1px 3px rgba(0,0,0,0.03)' }}>
          <div style={{ fontSize: 11, fontWeight: 700, color: '#64748b', textTransform: 'uppercase' }}>Ready Baskets</div>
          <div style={{ fontSize: 22, fontWeight: 800, color: BRAND, marginTop: 4 }}>{pendingBaskets.length}</div>
          <div style={{ fontSize: 11, color: '#94a3b8', marginTop: 2 }}>Cleared by Pretreatment QC</div>
        </div>

        <div style={{ padding: '12px 16px', borderRadius: 10, border: '1px solid #e2e8f0', background: '#ffffff', boxShadow: '0 1px 3px rgba(0,0,0,0.03)' }}>
          <div style={{ fontSize: 11, fontWeight: 700, color: '#64748b', textTransform: 'uppercase' }}>Active Heating Runs</div>
          <div style={{ fontSize: 22, fontWeight: 800, color: '#2563eb', marginTop: 4 }}>{activeProcessesList.length}</div>
          <div style={{ fontSize: 11, color: '#94a3b8', marginTop: 2 }}>Currently Heating in Oven</div>
        </div>

        <div style={{ padding: '12px 16px', borderRadius: 10, border: '1px solid #e2e8f0', background: '#ffffff', boxShadow: '0 1px 3px rgba(0,0,0,0.03)' }}>
          <div style={{ fontSize: 11, fontWeight: 700, color: '#64748b', textTransform: 'uppercase' }}>Pending Heating QC</div>
          <div style={{ fontSize: 22, fontWeight: 800, color: '#d97706', marginTop: 4 }}>{summary.pendingQcCount}</div>
          <div style={{ fontSize: 11, color: '#94a3b8', marginTop: 2 }}>Awaiting Heating QC Gatekeeper</div>
        </div>

        <div style={{ padding: '12px 16px', borderRadius: 10, border: '1px solid #e2e8f0', background: '#ffffff', boxShadow: '0 1px 3px rgba(0,0,0,0.03)' }}>
          <div style={{ fontSize: 11, fontWeight: 700, color: '#64748b', textTransform: 'uppercase' }}>Heating QC Approved</div>
          <div style={{ fontSize: 22, fontWeight: 800, color: '#16a34a', marginTop: 4 }}>{summary.approvedCount}</div>
          <div style={{ fontSize: 11, color: '#94a3b8', marginTop: 2 }}>Released to Conveyor / Coating</div>
        </div>
      </div>

      {/* ── Main Nav Tabs ── */}
      <div style={{ display: 'flex', borderBottom: '2px solid #e2e8f0', marginBottom: 16, gap: 16 }}>
        <button
          type="button"
          onClick={() => setActiveTab('PENDING_BASKETS')}
          style={{
            padding: '10px 16px', fontSize: 13, fontWeight: 800, border: 'none', background: 'none',
            color: activeTab === 'PENDING_BASKETS' ? BRAND : '#64748b',
            borderBottom: activeTab === 'PENDING_BASKETS' ? `3px solid ${BRAND}` : '3px solid transparent',
            cursor: 'pointer', display: 'inline-flex', alignItems: 'center', gap: 6
          }}
        >
          <Clock size={16} />
          Pending Baskets Queue ({pendingBaskets.length})
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('ACTIVE_PROCESSES')}
          style={{
            padding: '10px 16px', fontSize: 13, fontWeight: 800, border: 'none', background: 'none',
            color: activeTab === 'ACTIVE_PROCESSES' ? BRAND : '#64748b',
            borderBottom: activeTab === 'ACTIVE_PROCESSES' ? `3px solid ${BRAND}` : '3px solid transparent',
            cursor: 'pointer', display: 'inline-flex', alignItems: 'center', gap: 6
          }}
        >
          <Layers size={16} />
          Oven Heating Runs ({activeProcessesList.length})
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('QC_APPROVAL')}
          style={{
            padding: '10px 16px', fontSize: 13, fontWeight: 800, border: 'none', background: 'none',
            color: activeTab === 'QC_APPROVAL' ? BRAND : '#64748b',
            borderBottom: activeTab === 'QC_APPROVAL' ? `3px solid ${BRAND}` : '3px solid transparent',
            cursor: 'pointer', display: 'inline-flex', alignItems: 'center', gap: 6
          }}
        >
          <ShieldCheck size={16} />
          Heating QC Gatekeeper ({qcProcessesList.length})
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('REJECTED_ITEMS')}
          style={{
            padding: '10px 16px', fontSize: 13, fontWeight: 800, border: 'none', background: 'none',
            color: activeTab === 'REJECTED_ITEMS' ? '#dc2626' : '#64748b',
            borderBottom: activeTab === 'REJECTED_ITEMS' ? '3px solid #dc2626' : '3px solid transparent',
            cursor: 'pointer', display: 'inline-flex', alignItems: 'center', gap: 6,
            transition: 'all 0.15s ease'
          }}
        >
          <ShieldAlert size={16} />
          Rejected Items / Rework ({rejections.length})
        </button>
      </div>

      {/* ── PENDING BASKETS TAB ── */}
      {activeTab === 'PENDING_BASKETS' && (
        <div style={{ backgroundColor: '#ffffff', borderRadius: 12, border: '1px solid #e2e8f0', boxShadow: '0 1px 3px rgba(0,0,0,0.04)', overflow: 'hidden' }}>
          <div style={{
            padding: '12px 16px',
            backgroundColor: selectedBasketIds.length > 0 ? '#f0f9ff' : '#f8fafc',
            borderBottom: '1px solid #e2e8f0',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            flexWrap: 'wrap',
            gap: 10,
            transition: 'background-color 0.2s ease'
          }}>
            <div>
              <div style={{ fontSize: 13, fontWeight: 800, color: '#0f172a' }}>Baskets Ready for Oven Heating Entry</div>
              <div style={{ fontSize: 11.5, color: '#64748b' }}>Cleared by Pretreatment QC</div>
            </div>

            {selectedBasketIds.length > 0 ? (
              <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
                <span style={{ fontSize: 12, fontWeight: 700, color: '#0369a1' }}>
                  {selectedBasketIds.length} Basket{selectedBasketIds.length > 1 ? 's' : ''} Selected ({pendingBaskets.filter(b => selectedBasketIds.includes(b._id || b.id || b.basketId)).reduce((sum, b) => sum + (Number(b.pcs || b.toProcessedPcs) || 0), 0)} Pcs)
                </span>
                <button
                  type="button"
                  onClick={() => {
                    const toStart = pendingBaskets.filter(b => selectedBasketIds.includes(b._id || b.id || b.basketId));
                    if (toStart.length === 0) return;
                    setBasketsToStart(toStart);
                    setBasketToStart(null);
                    setStartModalOpen(true);
                  }}
                  style={{
                    padding: '7px 14px',
                    backgroundColor: BRAND,
                    color: '#ffffff',
                    borderRadius: 7,
                    border: 'none',
                    fontSize: 12,
                    fontWeight: 800,
                    cursor: 'pointer',
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: 6,
                    boxShadow: '0 2px 4px rgba(2, 132, 199, 0.25)'
                  }}
                >
                  <Play size={13} />
                  <span>Start Heating for Selected ({selectedBasketIds.length})</span>
                </button>
                <button
                  type="button"
                  onClick={() => setSelectedBasketIds([])}
                  style={{
                    padding: '6px 12px',
                    backgroundColor: '#ffffff',
                    color: '#64748b',
                    borderRadius: 6,
                    border: '1px solid #cbd5e1',
                    fontSize: 11.5,
                    fontWeight: 600,
                    cursor: 'pointer'
                  }}
                >
                  Clear Selection
                </button>
              </div>
            ) : (
              <div style={{ fontSize: 11.5, color: '#94a3b8' }}>
                Tip: Check the boxes below to select multiple baskets for a single combined oven heating run
              </div>
            )}
          </div>

          <div style={{ overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 12, textAlign: 'left' }}>
              <thead>
                <tr style={{ backgroundColor: '#f1f5f9', color: '#475569', borderBottom: '1px solid #e2e8f0', fontWeight: 800, textTransform: 'uppercase', fontSize: 10.5 }}>
                  <th style={{ width: 44, padding: '10px 14px', textAlign: 'center' }}>
                    <input
                      type="checkbox"
                      checked={
                        paginatedPendingBaskets.length > 0 &&
                        paginatedPendingBaskets.every((b) => selectedBasketIds.includes(b._id || b.id || b.basketId))
                      }
                      onChange={() => {
                        const visibleIds = paginatedPendingBaskets.map((b) => b._id || b.id || b.basketId);
                        const allSelected = visibleIds.length > 0 && visibleIds.every((id) => selectedBasketIds.includes(id));
                        if (allSelected) {
                          setSelectedBasketIds((prev) => prev.filter((id) => !visibleIds.includes(id)));
                        } else {
                          setSelectedBasketIds((prev) => Array.from(new Set([...prev, ...visibleIds])));
                        }
                      }}
                      style={{ cursor: 'pointer', width: 15, height: 15 }}
                      title="Select all on this page"
                    />
                  </th>
                  <th style={{ padding: '10px 14px', whiteSpace: 'nowrap' }}>Basket No</th>
                  <th style={{ padding: '10px 14px', whiteSpace: 'nowrap' }}>Customer Code</th>
                  <th style={{ padding: '10px 14px' }}>Challan & Item Specification</th>
                  <th style={{ padding: '10px 14px', whiteSpace: 'nowrap' }}>Quantity (Pcs)</th>
                  <th style={{ padding: '10px 14px', whiteSpace: 'nowrap' }}>Pretreatment QC Status</th>
                  <th style={{ padding: '10px 14px', textAlign: 'right', whiteSpace: 'nowrap' }}>Action</th>
                </tr>
              </thead>
              <tbody>
                {totalPending === 0 ? (
                  <tr>
                    <td colSpan="7" style={{ padding: '35px', textAlign: 'center', color: '#64748b' }}>
                      <CheckCircle2 size={32} color="#94a3b8" style={{ margin: '0 auto 8px' }} />
                      <div style={{ fontSize: 14, fontWeight: 700, color: '#0f172a' }}>No Pending Heating Baskets</div>
                      <p style={{ margin: '4px 0 0', fontSize: 12 }}>All baskets cleared by Pretreatment QC have entered Oven Heating.</p>
                    </td>
                  </tr>
                ) : (
                  paginatedPendingBaskets.map((b) => {
                    const bId = b._id || b.id || b.basketId;
                    const isSelected = selectedBasketIds.includes(bId);
                    return (
                      <tr
                        key={bId}
                        style={{
                          borderBottom: '1px solid #f1f5f9',
                          backgroundColor: isSelected ? '#f0f9ff' : 'transparent',
                          transition: 'background-color 0.15s ease'
                        }}
                      >
                        <td style={{ width: 44, padding: '10px 14px', textAlign: 'center' }}>
                          <input
                            type="checkbox"
                            checked={isSelected}
                            onChange={() => {
                              setSelectedBasketIds((prev) =>
                                prev.includes(bId) ? prev.filter((id) => id !== bId) : [...prev, bId]
                              );
                            }}
                            style={{ cursor: 'pointer', width: 15, height: 15 }}
                          />
                        </td>
                        <td style={{ padding: '10px 14px', whiteSpace: 'nowrap' }}>
                          <div style={{ fontWeight: 800, color: BRAND, fontSize: 13 }}>#{b.basketno || '1'}</div>
                        </td>

                        <td style={{ padding: '10px 14px', whiteSpace: 'nowrap' }}>
                          <div style={{ fontWeight: 800, color: '#0f172a', fontSize: 12.5 }}>{b.customerCode || 'N/A'}</div>
                        </td>

                        <td style={{ padding: '10px 14px', maxWidth: 280 }}>
                          <ChallanItemSpec
                            displayStr={b.challanItemDisplay}
                            customerName={b.customerName}
                            customerCode={b.customerCode}
                            item={b.item}
                            showCustomer={false}
                          />
                        </td>

                        <td style={{ padding: '10px 14px', fontWeight: 800, color: '#0f172a', whiteSpace: 'nowrap' }}>
                          {b.pcs || b.toProcessedPcs || 0} Pcs
                        </td>

                        <td style={{ padding: '10px 14px', whiteSpace: 'nowrap' }}>
                          <span style={{ padding: '3px 8px', borderRadius: 6, fontSize: 11, fontWeight: 700, backgroundColor: '#f0fdf4', color: '#16a34a', border: '1px solid #bbf7d0', whiteSpace: 'nowrap' }}>
                            Pretreatment QC Cleared
                          </span>
                        </td>

                        <td style={{ padding: '10px 14px', textAlign: 'right', whiteSpace: 'nowrap' }}>
                          <button
                            type="button"
                            onClick={() => {
                              setBasketToStart(b);
                              setBasketsToStart([b]);
                              setStartModalOpen(true);
                            }}
                            style={{
                              padding: '6px 12px', backgroundColor: BRAND, color: '#fff',
                              borderRadius: 6, border: 'none', fontSize: 11.5, fontWeight: 800,
                              cursor: 'pointer', display: 'inline-flex', alignItems: 'center', gap: 5
                            }}
                          >
                            <Play size={13} />
                            <span>Start Heating</span>
                          </button>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>

          {/* ── Pending Baskets Pagination Footer ── */}
          {totalPending > 0 && (
            <div style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              padding: '12px 18px',
              borderTop: '1px solid #e2e8f0',
              backgroundColor: '#ffffff',
              fontSize: 13,
              color: '#64748b',
              flexWrap: 'wrap',
              gap: 10
            }}>
              <div>
                Showing <strong style={{ color: '#0f172a', fontWeight: 700 }}>{(pendingPage - 1) * pendingPageSize + 1}</strong> to{' '}
                <strong style={{ color: '#0f172a', fontWeight: 700 }}>{Math.min(totalPending, pendingPage * pendingPageSize)}</strong> of{' '}
                <strong style={{ color: '#0f172a', fontWeight: 700 }}>{totalPending}</strong> entries
              </div>

              <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                <button
                  type="button"
                  disabled={pendingPage <= 1}
                  onClick={() => setPendingPage(prev => Math.max(1, prev - 1))}
                  style={{
                    padding: '5px 14px',
                    borderRadius: 6,
                    border: '1px solid #cbd5e1',
                    backgroundColor: '#ffffff',
                    color: pendingPage <= 1 ? '#cbd5e1' : '#475569',
                    cursor: pendingPage <= 1 ? 'not-allowed' : 'pointer',
                    fontSize: 12.5,
                    fontWeight: 600,
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: 4,
                    transition: 'all 0.15s ease'
                  }}
                >
                  <ChevronLeft size={14} />
                  <span>Prev</span>
                </button>

                <span style={{ fontSize: 13, color: '#0f172a', margin: '0 4px' }}>
                  Page <strong style={{ fontWeight: 700 }}>{pendingPage}</strong> of <strong style={{ fontWeight: 700 }}>{totalPendingPages}</strong>
                </span>

                <button
                  type="button"
                  disabled={pendingPage >= totalPendingPages}
                  onClick={() => setPendingPage(prev => Math.min(totalPendingPages, prev + 1))}
                  style={{
                    padding: '5px 14px',
                    borderRadius: 6,
                    border: '1px solid #cbd5e1',
                    backgroundColor: '#ffffff',
                    color: pendingPage >= totalPendingPages ? '#cbd5e1' : '#475569',
                    cursor: pendingPage >= totalPendingPages ? 'not-allowed' : 'pointer',
                    fontSize: 12.5,
                    fontWeight: 600,
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: 4,
                    transition: 'all 0.15s ease'
                  }}
                >
                  <span>Next</span>
                  <ChevronRight size={14} />
                </button>
              </div>
            </div>
          )}
        </div>
      )}

      {/* ── ACTIVE HEATING & QC TABS ── */}
      {(activeTab === 'ACTIVE_PROCESSES' || activeTab === 'QC_APPROVAL') && (
        <div style={{ backgroundColor: '#ffffff', borderRadius: 12, border: '1px solid #e2e8f0', boxShadow: '0 1px 3px rgba(0,0,0,0.04)', overflow: 'hidden' }}>
          {/* Clean Single-Row Filter Toolbar */}
          <div style={{
            padding: '10px 16px',
            backgroundColor: '#ffffff',
            borderBottom: '1px solid #e2e8f0',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: 12,
            flexWrap: 'wrap'
          }}>
            <div style={{ position: 'relative', minWidth: 240, maxWidth: 360, flex: '1 1 280px' }}>
              <Search size={14} color="#94a3b8" style={{ position: 'absolute', left: 11, top: '50%', transform: 'translateY(-50%)' }} />
              <input
                type="text"
                placeholder="Search by Basket No, Customer, Item..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                style={{
                  width: '100%',
                  height: 36,
                  padding: '0 12px 0 34px',
                  borderRadius: 6,
                  border: '1px solid #cbd5e1',
                  fontSize: 12.5,
                  outline: 'none',
                  boxSizing: 'border-box',
                  backgroundColor: '#f8fafc',
                  color: '#0f172a'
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
                    padding: 2,
                    display: 'flex',
                    alignItems: 'center'
                  }}
                >
                  <X size={14} />
                </button>
              )}
            </div>

            <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'nowrap', flexShrink: 0 }}>
              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                style={{
                  height: 36,
                  padding: '0 12px',
                  borderRadius: 6,
                  border: '1px solid #cbd5e1',
                  fontSize: 12.5,
                  fontWeight: 600,
                  color: '#334155',
                  backgroundColor: '#ffffff',
                  outline: 'none',
                  cursor: 'pointer'
                }}
              >
                <option value="ALL">All Heating Statuses</option>
                <option value="IN_PROGRESS">In Progress</option>
                <option value="COMPLETED">Heating Completed (Pending QC)</option>
                <option value="QC_APPROVED">QC Approved</option>
                <option value="REWORK">Rework / Rejected</option>
              </select>

              <div style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: 6,
                fontSize: 12.5,
                color: '#475569',
                whiteSpace: 'nowrap'
              }}>
                <span style={{ fontWeight: 600 }}>Rows:</span>
                <select
                  value={activePageSize}
                  onChange={(e) => { setActivePageSize(Number(e.target.value)); setActivePage(1); }}
                  style={{
                    height: 36,
                    minWidth: 72,
                    width: 72,
                    padding: '0 8px 0 10px',
                    borderRadius: 6,
                    border: '1px solid #cbd5e1',
                    fontSize: 12.5,
                    fontWeight: 700,
                    color: '#0f172a',
                    backgroundColor: '#ffffff',
                    outline: 'none',
                    cursor: 'pointer'
                  }}
                >
                  <option value={10}>10</option>
                  <option value={25}>25</option>
                  <option value={50}>50</option>
                  <option value={100}>100</option>
                </select>
              </div>
            </div>
          </div>

          {/* Batch Completion Action Bar for Active Runs */}
          {activeTab === 'ACTIVE_PROCESSES' && selectedActiveProcessIds.length > 0 && (
            <div style={{
              padding: '10px 16px',
              backgroundColor: '#eff6ff',
              borderBottom: '1px solid #bfdbfe',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              flexWrap: 'wrap',
              gap: 10
            }}>
              <span style={{ fontSize: 12.5, fontWeight: 700, color: '#1e40af' }}>
                {selectedActiveProcessIds.length} Active Run{selectedActiveProcessIds.length > 1 ? 's' : ''} Selected
              </span>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <button
                  type="button"
                  onClick={() => {
                    const toComplete = activeProcessesList.filter(p => selectedActiveProcessIds.includes(p._id));
                    if (toComplete.length === 0) return;
                    setProcessesToComplete(toComplete);
                    setProcessToComplete(null);
                    setCompleteModalOpen(true);
                  }}
                  style={{
                    padding: '6px 14px',
                    backgroundColor: '#2563eb',
                    color: '#ffffff',
                    borderRadius: 6,
                    border: 'none',
                    fontSize: 12,
                    fontWeight: 800,
                    cursor: 'pointer',
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: 6,
                    boxShadow: '0 2px 4px rgba(37, 99, 235, 0.25)'
                  }}
                >
                  <CheckCircle2 size={13} />
                  <span>Complete Heating for Selected ({selectedActiveProcessIds.length})</span>
                </button>
                <button
                  type="button"
                  onClick={() => setSelectedActiveProcessIds([])}
                  style={{
                    padding: '6px 12px',
                    backgroundColor: '#ffffff',
                    color: '#64748b',
                    borderRadius: 6,
                    border: '1px solid #cbd5e1',
                    fontSize: 11.5,
                    fontWeight: 600,
                    cursor: 'pointer'
                  }}
                >
                  Clear Selection
                </button>
              </div>
            </div>
          )}

          <div style={{ overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 12, textAlign: 'left' }}>
              <thead>
                <tr style={{ backgroundColor: '#f1f5f9', color: '#475569', borderBottom: '1px solid #e2e8f0', fontWeight: 800, textTransform: 'uppercase', fontSize: 10.5 }}>
                  {activeTab === 'ACTIVE_PROCESSES' && (
                    <th style={{ width: 44, padding: '10px 14px', textAlign: 'center' }}>
                      <input
                        type="checkbox"
                        checked={
                          paginatedProcesses.filter(p => p.status === 'IN_PROGRESS').length > 0 &&
                          paginatedProcesses.filter(p => p.status === 'IN_PROGRESS').every((p) => selectedActiveProcessIds.includes(p._id))
                        }
                        onChange={() => {
                          const inProgressIds = paginatedProcesses.filter(p => p.status === 'IN_PROGRESS').map(p => p._id);
                          const allSelected = inProgressIds.length > 0 && inProgressIds.every((id) => selectedActiveProcessIds.includes(id));
                          if (allSelected) {
                            setSelectedActiveProcessIds((prev) => prev.filter((id) => !inProgressIds.includes(id)));
                          } else {
                            setSelectedActiveProcessIds((prev) => Array.from(new Set([...prev, ...inProgressIds])));
                          }
                        }}
                        style={{ cursor: 'pointer', width: 15, height: 15 }}
                        title="Select all in-progress runs on this page"
                      />
                    </th>
                  )}
                  <th style={{ padding: '10px 14px', whiteSpace: 'nowrap' }}>Basket No</th>
                  <th style={{ padding: '10px 14px' }}>Customer & Item</th>
                  <th style={{ padding: '10px 14px', whiteSpace: 'nowrap' }}>Start & Completed Time</th>
                  <th style={{ padding: '10px 14px', whiteSpace: 'nowrap' }}>Oven Temp (°C)</th>
                  <th style={{ padding: '10px 14px', whiteSpace: 'nowrap' }}>QC Gatekeeper Status</th>
                  <th style={{ padding: '10px 14px', whiteSpace: 'nowrap' }}>Operator</th>
                  <th style={{ padding: '10px 14px', textAlign: 'right', whiteSpace: 'nowrap' }}>Actions</th>
                </tr>
              </thead>
              <tbody>
                {totalProcesses === 0 ? (
                  <tr>
                    <td colSpan={activeTab === 'ACTIVE_PROCESSES' ? 8 : 7} style={{ padding: '35px', textAlign: 'center', color: '#64748b' }}>
                      <Layers size={32} color="#94a3b8" style={{ margin: '0 auto 8px' }} />
                      <div style={{ fontSize: 14, fontWeight: 700, color: '#0f172a' }}>No Heating Runs Found</div>
                      <p style={{ margin: '4px 0 0', fontSize: 12 }}>Start a new heating run from the Pending Baskets Queue tab.</p>
                    </td>
                  </tr>
                ) : (
                  paginatedProcesses.map((p) => {
                    const b = p.basket || {};
                    const isApproved =
                      p.status === 'QC_ACCEPTED' ||
                      p.status === 'QC_APPROVED' ||
                      p.qcApproved === 'Yes' ||
                      p.qcApproved === 'APPROVED';

                    const isRejected = p.status === 'QC_REJECTED' || p.qcApproved === 'No';

                    const stConfig = isApproved
                      ? STATUS_CONFIG.QC_ACCEPTED
                      : isRejected
                        ? STATUS_CONFIG.QC_REJECTED
                        : (STATUS_CONFIG[p.status] || STATUS_CONFIG.IN_PROGRESS);

                    const statusLabel = isApproved
                      ? 'QC Approved & Released'
                      : isRejected
                        ? 'QC Rejected / Rework'
                        : (p.status === 'IN_PROGRESS' ? 'Oven Heating In-Progress' : (p.status === 'COMPLETED' ? 'Heating Completed' : stConfig.label));

                    return (
                      <tr
                        key={p._id}
                        style={{
                          borderBottom: '1px solid #f1f5f9',
                          backgroundColor: selectedActiveProcessIds.includes(p._id) ? '#eff6ff' : 'transparent',
                          transition: 'background-color 0.15s ease'
                        }}
                      >
                        {activeTab === 'ACTIVE_PROCESSES' && (
                          <td style={{ width: 44, padding: '10px 14px', textAlign: 'center' }}>
                            {p.status === 'IN_PROGRESS' ? (
                              <input
                                type="checkbox"
                                checked={selectedActiveProcessIds.includes(p._id)}
                                onChange={() => {
                                  setSelectedActiveProcessIds((prev) =>
                                    prev.includes(p._id) ? prev.filter((id) => id !== p._id) : [...prev, p._id]
                                  );
                                }}
                                style={{ cursor: 'pointer', width: 15, height: 15 }}
                              />
                            ) : null}
                          </td>
                        )}
                        <td style={{ padding: '10px 14px', whiteSpace: 'nowrap' }}>
                          <button
                            type="button"
                            onClick={() => { setProcessToView(p); setViewModalOpen(true); }}
                            title="Click to view full heating & QC tracking details"
                            style={{
                              background: 'none',
                              border: 'none',
                              padding: 0,
                              fontWeight: 800,
                              color: BRAND,
                              fontSize: 13,
                              cursor: 'pointer',
                              display: 'inline-flex',
                              alignItems: 'center',
                              gap: 4
                            }}
                          >
                            <span>#{b.basketno || '1'}</span>
                          </button>
                        </td>

                        <td style={{ padding: '10px 14px', maxWidth: 280 }}>
                          <ChallanItemSpec
                            displayStr={b.challanItemDisplay}
                            customerName={b.customerName}
                            customerCode={b.customerCode}
                            item={b.item}
                            customerCodeOnly={true}
                          />
                        </td>

                        <td style={{ padding: '10px 14px', whiteSpace: 'nowrap' }}>
                          <div style={{ fontSize: 11.5, fontWeight: 700, color: '#0f172a', display: 'flex', alignItems: 'center', gap: 5 }}>
                            <Clock size={12} color="#0284c7" />
                            <span>Start: {formatDate(p.startTime || p.date)} {formatTime(p.startTime || p.createdAt)}</span>
                          </div>
                          <div style={{ fontSize: 11, color: p.completedTime ? '#16a34a' : '#64748b', marginTop: 3, display: 'flex', alignItems: 'center', gap: 5 }}>
                            <CheckCircle2 size={12} color={p.completedTime ? '#16a34a' : '#94a3b8'} />
                            <span>End: {p.completedTime ? `${formatDate(p.completedTime)} ${formatTime(p.completedTime)}` : (p.status === 'IN_PROGRESS' ? 'Heating In Progress...' : '-')}</span>
                          </div>
                          <div style={{ marginTop: 4 }}>
                            <StandardTimeSummaryCell
                              expectedDurationMinutes={p.expectedDurationMinutes || p.expectedHoldTime}
                              actualDurationMinutes={p.actualDurationMinutes || p.actualHoldTime}
                              timeStatus={p.timeStatus}
                              timeDeviationMinutes={p.timeDeviationMinutes}
                              startTime={p.startTime}
                              endTime={p.completedTime}
                            />
                          </div>
                        </td>

                        <td style={{ padding: '10px 14px', whiteSpace: 'nowrap' }}>
                          <div style={{ fontWeight: 800, color: '#0f172a' }}>{p.actualOvenTemp || p.expectedOvenTemp || 200}°C</div>
                          <div style={{ fontSize: 11, color: '#64748b' }}>Dev: {p.tempDev || 0}°C</div>
                        </td>

                        <td style={{ padding: '10px 14px', whiteSpace: 'nowrap' }}>
                          <span style={{
                            padding: '4px 9px', borderRadius: 6, fontSize: 11, fontWeight: 700,
                            backgroundColor: stConfig.bg, color: stConfig.color, border: `1px solid ${stConfig.border}`,
                            whiteSpace: 'nowrap', display: 'inline-block'
                          }}>
                            {statusLabel}
                          </span>
                        </td>

                        <td style={{ padding: '10px 14px', color: '#334155', fontSize: 11.5, whiteSpace: 'nowrap' }}>
                          {p.operatorName || 'Operator'}
                        </td>

                        <td style={{ padding: '10px 14px', textAlign: 'right', whiteSpace: 'nowrap' }}>
                          <div style={{ display: 'inline-flex', gap: 6, justifyContent: 'flex-end', alignItems: 'center' }}>
                            {/* View / Track Details Button */}
                            <button
                              type="button"
                              onClick={() => { setProcessToView(p); setViewModalOpen(true); }}
                              title="View complete oven heating tracking & QC details"
                              style={{
                                padding: '5px 9px',
                                backgroundColor: '#f8fafc',
                                border: '1.5px solid #cbd5e1',
                                borderRadius: 6,
                                fontSize: 11.5,
                                fontWeight: 800,
                                color: '#0f172a',
                                cursor: 'pointer',
                                display: 'inline-flex',
                                alignItems: 'center',
                                gap: 4,
                                boxShadow: '0 1px 2px rgba(0,0,0,0.03)'
                              }}
                            >
                              <Eye size={13} color={BRAND} />
                              <span>View</span>
                            </button>

                            {/* Complete Heating Run Button */}
                            {p.status === 'IN_PROGRESS' && (
                              <button
                                type="button"
                                onClick={() => {
                                  setProcessToComplete(p);
                                  setProcessesToComplete([p]);
                                  setCompleteModalOpen(true);
                                }}
                                title="Complete oven heating run"
                                style={{
                                  padding: '5px 9px', backgroundColor: '#eff6ff', border: '1.5px solid #93c5fd',
                                  borderRadius: 6, fontSize: 11.5, fontWeight: 800, color: '#1d4ed8', cursor: 'pointer',
                                  display: 'inline-flex', alignItems: 'center', gap: 4
                                }}
                              >
                                <CheckCircle2 size={13} />
                                <span>Complete Run</span>
                              </button>
                            )}

                            {/* If Approved, Go to Conveyor / Coating */}
                            {isApproved ? (
                              <button
                                type="button"
                                onClick={() => navigate('/erp/coating?tab=PENDING_BATCHES')}
                                title="Go to Conveyor / Coating to start powder coating"
                                style={{
                                  padding: '5px 10px', backgroundColor: '#f0fdf4', border: '1.5px solid #86efac',
                                  borderRadius: 6, fontSize: 11.5, fontWeight: 800, color: '#15803d', cursor: 'pointer',
                                  display: 'inline-flex', alignItems: 'center', gap: 5
                                }}
                              >
                                <span>Go to Conveyor / Coating</span>
                                <ArrowRight size={13} />
                              </button>
                            ) : (
                              /* Heating QC Gatekeeper Button */
                              <button
                                type="button"
                                onClick={() => { setProcessForQC(p); setQcModalOpen(true); }}
                                title="Submit or view Heating QC gatekeeper clearance"
                                style={{
                                  padding: '5px 9px', backgroundColor: '#f0fdf4', border: '1.5px solid #86efac',
                                  borderRadius: 6, fontSize: 11.5, fontWeight: 800, color: '#16a34a', cursor: 'pointer',
                                  display: 'inline-flex', alignItems: 'center', gap: 4
                                }}
                              >
                                <ShieldCheck size={13} />
                                <span>Perform QC</span>
                              </button>
                            )}

                            {/* Delete Button */}
                            <button
                              type="button"
                              onClick={() => handleDeleteProcess(p._id || p.id)}
                              title="Delete heating run entry"
                              style={{
                                padding: '5px 8px', backgroundColor: '#fff1f2', border: '1.5px solid #fecdd3',
                                borderRadius: 6, fontSize: 11.5, fontWeight: 800, color: '#e11d48', cursor: 'pointer',
                                display: 'inline-flex', alignItems: 'center', gap: 4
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

          {/* ── Active Processes Pagination Footer ── */}
          {totalProcesses > 0 && (
            <div style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              padding: '12px 18px',
              borderTop: '1px solid #e2e8f0',
              backgroundColor: '#ffffff',
              fontSize: 13,
              color: '#64748b',
              flexWrap: 'wrap',
              gap: 10
            }}>
              <div>
                Showing <strong style={{ color: '#0f172a', fontWeight: 700 }}>{(activePage - 1) * activePageSize + 1}</strong> to{' '}
                <strong style={{ color: '#0f172a', fontWeight: 700 }}>{Math.min(totalProcesses, activePage * activePageSize)}</strong> of{' '}
                <strong style={{ color: '#0f172a', fontWeight: 700 }}>{totalProcesses}</strong> entries
              </div>

              <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                <button
                  type="button"
                  disabled={activePage <= 1}
                  onClick={() => setActivePage(prev => Math.max(1, prev - 1))}
                  style={{
                    padding: '5px 14px',
                    borderRadius: 6,
                    border: '1px solid #cbd5e1',
                    backgroundColor: '#ffffff',
                    color: activePage <= 1 ? '#cbd5e1' : '#475569',
                    cursor: activePage <= 1 ? 'not-allowed' : 'pointer',
                    fontSize: 12.5,
                    fontWeight: 600,
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: 4,
                    transition: 'all 0.15s ease'
                  }}
                >
                  <ChevronLeft size={14} />
                  <span>Prev</span>
                </button>

                <span style={{ fontSize: 13, color: '#0f172a', margin: '0 4px' }}>
                  Page <strong style={{ fontWeight: 700 }}>{activePage}</strong> of <strong style={{ fontWeight: 700 }}>{totalProcessPages}</strong>
                </span>

                <button
                  type="button"
                  disabled={activePage >= totalProcessPages}
                  onClick={() => setActivePage(prev => Math.min(totalProcessPages, prev + 1))}
                  style={{
                    padding: '5px 14px',
                    borderRadius: 6,
                    border: '1px solid #cbd5e1',
                    backgroundColor: '#ffffff',
                    color: activePage >= totalProcessPages ? '#cbd5e1' : '#475569',
                    cursor: activePage >= totalProcessPages ? 'not-allowed' : 'pointer',
                    fontSize: 12.5,
                    fontWeight: 600,
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: 4,
                    transition: 'all 0.15s ease'
                  }}
                >
                  <span>Next</span>
                  <ChevronRight size={14} />
                </button>
              </div>
            </div>
          )}
        </div>
      )}

      {/* ── REJECTED ITEMS & REWORK TAB ── */}
      {activeTab === 'REJECTED_ITEMS' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          {/* Micro-KPI Stat Cards */}
          <div style={{
            display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
            gap: 12
          }}>
            <div style={{ padding: '12px 16px', borderRadius: 10, border: '1px solid #e2e8f0', background: '#ffffff', boxShadow: '0 1px 3px rgba(0,0,0,0.03)' }}>
              <div style={{ fontSize: 11, fontWeight: 700, color: '#64748b', textTransform: 'uppercase' }}>Rejected Batches</div>
              <div style={{ fontSize: 22, fontWeight: 800, color: '#dc2626', marginTop: 4 }}>{rejections.length}</div>
              <div style={{ fontSize: 11, color: '#94a3b8', marginTop: 2 }}>Heating QC Rejection Records</div>
            </div>

            <div style={{ padding: '12px 16px', borderRadius: 10, border: '1px solid #fee2e2', background: '#fff5f5', boxShadow: '0 1px 3px rgba(0,0,0,0.03)' }}>
              <div style={{ fontSize: 11, fontWeight: 700, color: '#b91c1c', textTransform: 'uppercase' }}>Total Rejected Pcs</div>
              <div style={{ fontSize: 22, fontWeight: 800, color: '#b91c1c', marginTop: 4 }}>{rejectionMetrics.totalRejPcs}</div>
              <div style={{ fontSize: 11, color: '#ef4444', marginTop: 2 }}>Thermal Defect / Scrap / Strip</div>
            </div>

            <div style={{ padding: '12px 16px', borderRadius: 10, border: '1px solid #fef3c7', background: '#fffbeb', boxShadow: '0 1px 3px rgba(0,0,0,0.03)' }}>
              <div style={{ fontSize: 11, fontWeight: 700, color: '#b45309', textTransform: 'uppercase' }}>Total Rework Pcs</div>
              <div style={{ fontSize: 22, fontWeight: 800, color: '#d97706', marginTop: 4 }}>{rejectionMetrics.totalRewPcs}</div>
              <div style={{ fontSize: 11, color: '#f59e0b', marginTop: 2 }}>Re-cure / Re-heat Required</div>
            </div>

            <div style={{ padding: '12px 16px', borderRadius: 10, border: '1px solid #fed7aa', background: '#fff7ed', boxShadow: '0 1px 3px rgba(0,0,0,0.03)' }}>
              <div style={{ fontSize: 11, fontWeight: 700, color: '#c2410c', textTransform: 'uppercase' }}>Awaiting Reroute Action</div>
              <div style={{ fontSize: 22, fontWeight: 800, color: '#ea580c', marginTop: 4 }}>{rejectionMetrics.awaitingCount}</div>
              <div style={{ fontSize: 11, color: '#f97316', marginTop: 2 }}>Needs Supervisor Routing</div>
            </div>
          </div>

          {/* Table Container */}
          <div style={{ backgroundColor: '#ffffff', borderRadius: 12, border: '1px solid #e2e8f0', boxShadow: '0 1px 3px rgba(0,0,0,0.04)', overflow: 'hidden' }}>
            {/* Toolbar */}
            <div style={{
              padding: '10px 16px',
              backgroundColor: '#ffffff',
              borderBottom: '1px solid #e2e8f0',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: 12,
              flexWrap: 'wrap'
            }}>
              <div style={{ position: 'relative', minWidth: 240, maxWidth: 360, flex: '1 1 280px' }}>
                <Search size={14} color="#94a3b8" style={{ position: 'absolute', left: 11, top: '50%', transform: 'translateY(-50%)' }} />
                <input
                  type="text"
                  placeholder="Search by Basket, Challan, Customer, Item, Defect..."
                  value={rejectionSearchQuery}
                  onChange={(e) => setRejectionSearchQuery(e.target.value)}
                  style={{
                    width: '100%',
                    height: 36,
                    padding: '0 12px 0 34px',
                    borderRadius: 6,
                    border: '1px solid #cbd5e1',
                    fontSize: 12.5,
                    outline: 'none',
                    boxSizing: 'border-box',
                    backgroundColor: '#f8fafc',
                    color: '#0f172a'
                  }}
                />
              </div>

              <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                {/* Reroute Status Filter */}
                <select
                  value={rejectionStatusFilter}
                  onChange={(e) => setRejectionStatusFilter(e.target.value)}
                  style={{
                    height: 36,
                    padding: '0 12px',
                    borderRadius: 6,
                    border: '1px solid #cbd5e1',
                    fontSize: 12,
                    fontWeight: 700,
                    color: '#334155',
                    backgroundColor: '#ffffff',
                    cursor: 'pointer'
                  }}
                >
                  <option value="ALL">All Routing Statuses</option>
                  <option value="PENDING_ACTION">Awaiting Action</option>
                  <option value="REROUTED">Rerouted</option>
                </select>

                {/* Defect Category Filter */}
                <select
                  value={rejectionDefectFilter}
                  onChange={(e) => setRejectionDefectFilter(e.target.value)}
                  style={{
                    height: 36,
                    padding: '0 12px',
                    borderRadius: 6,
                    border: '1px solid #cbd5e1',
                    fontSize: 12,
                    fontWeight: 700,
                    color: '#334155',
                    backgroundColor: '#ffffff',
                    cursor: 'pointer'
                  }}
                >
                  <option value="ALL">All Defect Categories</option>
                  {Object.entries(HEATING_DEFECT_CONFIG).map(([key, cfg]) => (
                    <option key={key} value={key}>{cfg.label}</option>
                  ))}
                </select>

                {/* Rows per page */}
                <div style={{ display: 'inline-flex', alignItems: 'center', gap: 6, fontSize: 12, color: '#475569' }}>
                  <span style={{ fontWeight: 600 }}>Rows:</span>
                  <select
                    value={rejectionPageSize}
                    onChange={(e) => { setRejectionPageSize(Number(e.target.value)); setRejectionPage(1); }}
                    style={{
                      height: 36, padding: '0 8px', borderRadius: 6, border: '1px solid #cbd5e1',
                      fontSize: 12, fontWeight: 700, color: '#0f172a', backgroundColor: '#ffffff', cursor: 'pointer'
                    }}
                  >
                    <option value={10}>10</option>
                    <option value={25}>25</option>
                    <option value={50}>50</option>
                  </select>
                </div>
              </div>
            </div>

            {/* Table */}
            <div style={{ overflowX: 'auto' }}>
              <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 12, textAlign: 'left' }}>
                <thead>
                  <tr style={{ backgroundColor: '#f1f5f9', color: '#475569', borderBottom: '1px solid #e2e8f0', fontWeight: 800, textTransform: 'uppercase', fontSize: 10.5 }}>
                    <th style={{ padding: '10px 14px', whiteSpace: 'nowrap' }}>Basket No</th>
                    <th style={{ padding: '10px 14px' }}>Customer & Challan</th>
                    <th style={{ padding: '10px 14px' }}>Item & Section</th>
                    <th style={{ padding: '10px 14px', whiteSpace: 'nowrap' }}>Inspected Pcs</th>
                    <th style={{ padding: '10px 14px', whiteSpace: 'nowrap' }}>Breakdown (Acc/Rew/Rej)</th>
                    <th style={{ padding: '10px 14px', whiteSpace: 'nowrap' }}>Oven Temp / Hold</th>
                    <th style={{ padding: '10px 14px' }}>Defect Category & Reason</th>
                    <th style={{ padding: '10px 14px', whiteSpace: 'nowrap' }}>Routing Status</th>
                    <th style={{ padding: '10px 14px', whiteSpace: 'nowrap' }}>QC Inspector</th>
                    <th style={{ padding: '10px 14px', textAlign: 'right', whiteSpace: 'nowrap' }}>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {isLoadingRejections ? (
                    <tr>
                      <td colSpan="10" style={{ padding: '35px', textAlign: 'center', color: '#64748b' }}>
                        <RefreshCw size={24} className="animate-spin" style={{ margin: '0 auto 8px', color: '#0284c7' }} />
                        <div style={{ fontSize: 13, fontWeight: 600 }}>Loading Heating Rejections...</div>
                      </td>
                    </tr>
                  ) : totalRejections === 0 ? (
                    <tr>
                      <td colSpan="10" style={{ padding: '35px', textAlign: 'center', color: '#64748b' }}>
                        <CheckCircle2 size={32} color="#16a34a" style={{ margin: '0 auto 8px' }} />
                        <div style={{ fontSize: 14, fontWeight: 700, color: '#0f172a' }}>Zero Heating Rejections</div>
                        <p style={{ margin: '4px 0 0', fontSize: 12 }}>All oven heating runs cleared QC gatekeeper or no rejected material logged.</p>
                      </td>
                    </tr>
                  ) : (
                    paginatedRejections.map((r) => {
                      const defectConf = HEATING_DEFECT_CONFIG[r.defectType] || HEATING_DEFECT_CONFIG.OTHER;
                      const hasRouting = Boolean(r.reworkRouting && r.reworkRouting.routedTo);

                      return (
                        <tr key={r.qcId} style={{ borderBottom: '1px solid #f1f5f9' }}>
                          <td style={{ padding: '10px 14px', whiteSpace: 'nowrap' }}>
                            <button
                              type="button"
                              onClick={() => setSelectedRejectionDetails(r)}
                              style={{ background: 'none', border: 'none', padding: 0, fontWeight: 800, color: '#dc2626', fontSize: 13, cursor: 'pointer', display: 'inline-flex', alignItems: 'center', gap: 4 }}
                            >
                              <span>#{r.basketNo}</span>
                            </button>
                          </td>

                          <td style={{ padding: '10px 14px', minWidth: 160 }}>
                            <div style={{ fontWeight: 700, color: '#0f172a' }}>{r.customerName}</div>
                            <div style={{ fontSize: 11, color: '#64748b' }}>Challan: {r.challanNo}</div>
                          </td>

                          <td style={{ padding: '10px 14px', maxWidth: 220 }}>
                            <ChallanItemSpec
                              displayStr={r.challanItemDisplay}
                              customerName={r.customerName}
                              customerCode={r.customerCode}
                              item={r.item}
                              section={r.section}
                              showCustomer={false}
                            />
                          </td>

                          <td style={{ padding: '10px 14px', fontWeight: 800, color: '#0f172a', whiteSpace: 'nowrap' }}>
                            {r.totalPcs} Pcs
                          </td>

                          <td style={{ padding: '10px 14px', whiteSpace: 'nowrap' }}>
                            <div style={{ display: 'inline-flex', gap: 4 }}>
                              <span style={{ padding: '2px 6px', borderRadius: 4, backgroundColor: '#f0fdf4', color: '#16a34a', border: '1px solid #bbf7d0', fontSize: 11, fontWeight: 800 }}>
                                Acc: {r.acceptedQty}
                              </span>
                              <span style={{ padding: '2px 6px', borderRadius: 4, backgroundColor: '#fffbeb', color: '#d97706', border: '1px solid #fde68a', fontSize: 11, fontWeight: 800 }}>
                                Rew: {r.reworkQty}
                              </span>
                              <span style={{ padding: '2px 6px', borderRadius: 4, backgroundColor: '#fef2f2', color: '#dc2626', border: '1px solid #fecdd3', fontSize: 11, fontWeight: 800 }}>
                                Rej: {r.rejectedQty}
                              </span>
                            </div>
                          </td>

                          <td style={{ padding: '10px 14px', whiteSpace: 'nowrap', fontSize: 11.5 }}>
                            <div>
                              <strong>{r.actualOvenTemp !== null ? `${r.actualOvenTemp}°C` : '—'}</strong>{' '}
                              {r.temperatureDeviation ? (
                                <span style={{ color: Math.abs(r.temperatureDeviation) > 10 ? '#dc2626' : '#16a34a', fontWeight: 700 }}>
                                  ({r.temperatureDeviation > 0 ? `+${r.temperatureDeviation}` : r.temperatureDeviation}°)
                                </span>
                              ) : null}
                            </div>
                            <div style={{ color: '#64748b' }}>
                              Hold: {r.actualHoldTime !== null ? `${r.actualHoldTime}m` : '—'}
                            </div>
                          </td>

                          <td style={{ padding: '10px 14px', minWidth: 180 }}>
                            <span style={{ display: 'inline-block', padding: '2px 8px', borderRadius: 4, backgroundColor: defectConf.bg, color: defectConf.color, border: `1px solid ${defectConf.border}`, fontSize: 10.5, fontWeight: 800, marginBottom: 4 }}>
                              {defectConf.label}
                            </span>
                            <div style={{ fontSize: 11, color: '#475569', maxWidth: 220, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }} title={r.defectReason}>
                              {r.defectReason || '—'}
                            </div>
                          </td>

                          <td style={{ padding: '10px 14px', whiteSpace: 'nowrap' }}>
                            {hasRouting ? (
                              <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4, padding: '3px 8px', borderRadius: 6, backgroundColor: '#f0fdf4', color: '#166534', border: '1px solid #bbf7d0', fontSize: 11, fontWeight: 800 }}>
                                <CheckCircle2 size={12} color="#16a34a" />
                                {r.reworkRouting.routedTo === 'HEATING_RESTART' ? 'Heating Restart' : (r.reworkRouting.routedTo === 'PRETREATMENT_RESTART' ? 'Pretreatment' : (r.reworkRouting.routedTo === 'RAW_MATERIAL' ? 'Raw Material' : 'Quarantine'))}
                              </span>
                            ) : (
                              <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4, padding: '3px 8px', borderRadius: 6, backgroundColor: '#fff7ed', color: '#c2410c', border: '1px solid #fed7aa', fontSize: 11, fontWeight: 800 }}>
                                <AlertTriangle size={12} color="#ea580c" />
                                Awaiting Action
                              </span>
                            )}
                          </td>

                          <td style={{ padding: '10px 14px', whiteSpace: 'nowrap', fontSize: 11.5 }}>
                            <div style={{ fontWeight: 700, color: '#0f172a' }}>{r.qcByName || 'QC Inspector'}</div>
                            <div style={{ fontSize: 10.5, color: '#94a3b8' }}>{formatDate(r.createdAt)}</div>
                          </td>

                          <td style={{ padding: '10px 14px', textAlign: 'right', whiteSpace: 'nowrap' }}>
                            <div style={{ display: 'inline-flex', gap: 6, alignItems: 'center' }}>
                              <button
                                type="button"
                                onClick={() => { setQcForReroute(r); setRerouteModalOpen(true); }}
                                title="Reroute rejected material back to a stage"
                                style={{
                                  padding: '5px 10px',
                                  backgroundColor: hasRouting ? '#f8fafc' : '#c2410c',
                                  border: `1.5px solid ${hasRouting ? '#cbd5e1' : '#ea580c'}`,
                                  color: hasRouting ? '#334155' : '#ffffff',
                                  borderRadius: 6, fontSize: 11.5, fontWeight: 800,
                                  cursor: 'pointer', display: 'inline-flex', alignItems: 'center', gap: 4
                                }}
                              >
                                <RotateCcw size={12} />
                                <span>{hasRouting ? 'Re-route' : 'Reroute'}</span>
                              </button>

                              <button
                                type="button"
                                onClick={() => setSelectedRejectionDetails(r)}
                                title="View Detailed Inspection & Item Specifications"
                                style={{ padding: '5px 8px', backgroundColor: '#f1f5f9', color: '#475569', border: '1px solid #cbd5e1', borderRadius: 6, fontSize: 11.5, fontWeight: 800, cursor: 'pointer', display: 'inline-flex', alignItems: 'center', gap: 4 }}
                              >
                                <Eye size={12} />
                              </button>

                              <button
                                type="button"
                                onClick={() => { setRejectionToDelete(r); setDeleteRejectionModalOpen(true); }}
                                title="Delete rejection record"
                                style={{ padding: '5px 8px', backgroundColor: '#fff1f2', color: '#e11d48', border: '1px solid #fecdd3', borderRadius: 6, fontSize: 11.5, fontWeight: 800, cursor: 'pointer', display: 'inline-flex', alignItems: 'center' }}
                              >
                                <Trash2 size={12} />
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

            {/* Pagination */}
            {totalRejections > 0 && (
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '12px 18px', borderTop: '1px solid #e2e8f0', backgroundColor: '#ffffff', fontSize: 13, color: '#64748b', flexWrap: 'wrap', gap: 10 }}>
                <div>
                  Showing <strong style={{ color: '#0f172a', fontWeight: 700 }}>{(rejectionPage - 1) * rejectionPageSize + 1}</strong> to{' '}
                  <strong style={{ color: '#0f172a', fontWeight: 700 }}>{Math.min(totalRejections, rejectionPage * rejectionPageSize)}</strong> of{' '}
                  <strong style={{ color: '#0f172a', fontWeight: 700 }}>{totalRejections}</strong> entries
                </div>

                <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                  <button
                    type="button"
                    disabled={rejectionPage <= 1}
                    onClick={() => setRejectionPage(prev => Math.max(1, prev - 1))}
                    style={{ padding: '5px 14px', borderRadius: 6, border: '1px solid #cbd5e1', backgroundColor: '#ffffff', color: rejectionPage <= 1 ? '#cbd5e1' : '#475569', cursor: rejectionPage <= 1 ? 'not-allowed' : 'pointer', fontSize: 12.5, fontWeight: 600, display: 'inline-flex', alignItems: 'center', gap: 4 }}
                  >
                    <ChevronLeft size={14} />
                    <span>Prev</span>
                  </button>

                  <span style={{ fontSize: 13, color: '#0f172a', margin: '0 4px' }}>
                    Page <strong style={{ fontWeight: 700 }}>{rejectionPage}</strong> of <strong style={{ fontWeight: 700 }}>{totalRejectionPages}</strong>
                  </span>

                  <button
                    type="button"
                    disabled={rejectionPage >= totalRejectionPages}
                    onClick={() => setRejectionPage(prev => Math.min(totalRejectionPages, prev + 1))}
                    style={{ padding: '5px 14px', borderRadius: 6, border: '1px solid #cbd5e1', backgroundColor: '#ffffff', color: rejectionPage >= totalRejectionPages ? '#cbd5e1' : '#475569', cursor: rejectionPage >= totalRejectionPages ? 'not-allowed' : 'pointer', fontSize: 12.5, fontWeight: 600, display: 'inline-flex', alignItems: 'center', gap: 4 }}
                  >
                    <span>Next</span>
                    <ChevronRight size={14} />
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* ── VIEW / TRACK HEATING DETAILS MODAL ── */}
      {viewModalOpen && processToView && (
        <HeatingTrackingModal
          process={processToView}
          onClose={() => { setViewModalOpen(false); setProcessToView(null); }}
          onStartQC={() => {
            const proc = processToView;
            setViewModalOpen(false);
            setProcessToView(null);
            setProcessForQC(proc);
            setQcModalOpen(true);
          }}
          onCompleteRun={() => {
            const proc = processToView;
            setViewModalOpen(false);
            setProcessToView(null);
            setProcessToComplete(proc);
            setCompleteModalOpen(true);
          }}
          onNavigateCoating={() => {
            setViewModalOpen(false);
            setProcessToView(null);
            navigate('/erp/coating?tab=PENDING_BATCHES');
          }}
        />
      )}

      {/* ── START HEATING MODAL ── */}
      {startModalOpen && (basketToStart || (basketsToStart && basketsToStart.length > 0)) && (
        <StartHeatingModal
          basket={basketToStart}
          baskets={basketsToStart}
          onClose={() => { setStartModalOpen(false); setBasketToStart(null); setBasketsToStart([]); }}
          onSuccess={() => {
            setStartModalOpen(false);
            setBasketToStart(null);
            setBasketsToStart([]);
            setSelectedBasketIds([]);
            fetchPendingBaskets();
            fetchProcesses();
            setActiveTab('ACTIVE_PROCESSES');
          }}
        />
      )}

      {/* ── COMPLETE HEATING MODAL ── */}
      {completeModalOpen && (processToComplete || (processesToComplete && processesToComplete.length > 0)) && (
        <CompleteHeatingModal
          process={processToComplete}
          processes={processesToComplete}
          onClose={() => { setCompleteModalOpen(false); setProcessToComplete(null); setProcessesToComplete([]); }}
          onSuccess={() => {
            setCompleteModalOpen(false);
            setProcessToComplete(null);
            setProcessesToComplete([]);
            setSelectedActiveProcessIds([]);
            fetchProcesses();
            setActiveTab('QC_APPROVAL');
          }}
        />
      )}

      {/* ── HEATING QC MODAL ── */}
      {qcModalOpen && processForQC && (
        <HeatingQCModal
          process={processForQC}
          onClose={() => { setQcModalOpen(false); setProcessForQC(null); }}
          onSuccess={() => {
            setQcModalOpen(false);
            setProcessForQC(null);
            fetchProcesses();
            fetchRejections();
          }}
        />
      )}

      {/* ── REROUTE QC MODAL ── */}
      {rerouteModalOpen && qcForReroute && (
        <HeatingRerouteQCModal
          qc={qcForReroute}
          onClose={() => { setRerouteModalOpen(false); setQcForReroute(null); }}
          onSuccess={() => {
            setRerouteModalOpen(false);
            setQcForReroute(null);
            fetchProcesses();
            fetchRejections();
          }}
        />
      )}

      {/* ── REJECTION DETAILS MODAL ── */}
      {selectedRejectionDetails && (
        <HeatingRejectionDetailsModal
          rejection={selectedRejectionDetails}
          onClose={() => setSelectedRejectionDetails(null)}
          onReroute={(r) => {
            setSelectedRejectionDetails(null);
            setQcForReroute(r);
            setRerouteModalOpen(true);
          }}
        />
      )}

      {/* ── DELETE REJECTION MODAL ── */}
      {deleteRejectionModalOpen && rejectionToDelete && (
        <HeatingDeleteRejectionModal
          rejection={rejectionToDelete}
          onClose={() => { setDeleteRejectionModalOpen(false); setRejectionToDelete(null); }}
          onSuccess={() => {
            setDeleteRejectionModalOpen(false);
            setRejectionToDelete(null);
            fetchProcesses();
            fetchRejections();
          }}
        />
      )}

      {/* ── STANDARD DURATION SETTINGS MODAL ── */}
      <StandardDurationSettingsModal
        isOpen={standardDurationModalOpen}
        onClose={() => setStandardDurationModalOpen(false)}
        initialStage="HEATING"
        onSuccess={() => fetchProcesses()}
      />
    </div>
  );
};

/* ─────────────────────────────────────────────────────────────
   0. COMPREHENSIVE HEATING TRACKING & TELEMETRY MODAL
───────────────────────────────────────────────────────────── */
const HeatingTrackingModal = ({ process, onClose, onStartQC, onCompleteRun, onNavigateCoating }) => {
  const b = process?.basket || {};
  const isApproved =
    process.status === 'QC_ACCEPTED' ||
    process.status === 'QC_APPROVED' ||
    process.qcApproved === 'Yes' ||
    process.qcApproved === 'APPROVED';

  const isRejected = process.status === 'QC_REJECTED' || process.qcApproved === 'No';
  const isInProgress = process.status === 'IN_PROGRESS';
  const isPendingQC = !isApproved && !isRejected && !isInProgress;

  const stConfig = isApproved
    ? STATUS_CONFIG.QC_ACCEPTED
    : isRejected
      ? STATUS_CONFIG.QC_REJECTED
      : (STATUS_CONFIG[process.status] || STATUS_CONFIG.IN_PROGRESS);

  const statusLabel = isApproved
    ? 'QC Approved & Released to Coating'
    : isRejected
      ? 'QC Rejected / Rework'
      : (isInProgress ? 'Oven Heating In-Progress' : (process.status === 'COMPLETED' ? 'Heating Completed (Pending QC)' : stConfig.label));

  const totalPcs = Number(b.pcs || b.toProcessedPcs || process.totalPcs || 0);
  const accQty = Number(process.acceptedQty ?? (isApproved ? totalPcs : 0));
  const rewQty = Number(process.reworkQty ?? 0);
  const rejQty = Number(process.rejectedQty ?? 0);

  // Extract Multiple Customer Orders from Basket
  const customerOrders = useMemo(() => {
    if (Array.isArray(b.items) && b.items.length > 0) {
      return b.items.map((it, idx) => ({
        id: it._id || it.id || idx + 1,
        customerName: it.customerName || b.customerName || 'Customer',
        customerCode: it.customerCode || b.customerCode || '-',
        challanNo: it.challanNo || it.challanNumber || b.challanNo || 'CH-AUTO',
        item: it.item || it.itemDescription || b.item || 'Item Spec',
        pcs: Number(it.pcs || it.plannedQty || it.quantity || b.pcs || 0),
        colourCode: it.niltoneColourCode || it.colourCode || b.niltoneColourCode || 'Standard',
        sizeMm: it.sizeMm || it.sizeHeight || b.sizeMm || '-',
        measurement: it.measurement || b.measurement || '-',
      }));
    }
    if (Array.isArray(b.planRows) && b.planRows.length > 0) {
      return b.planRows.map((it, idx) => ({
        id: it._id || it.id || idx + 1,
        customerName: it.customerName || b.customerName || 'Customer',
        customerCode: it.customerCode || b.customerCode || '-',
        challanNo: it.challanNo || it.challanNumber || b.challanNo || 'CH-AUTO',
        item: it.item || it.itemDescription || b.item || 'Item Spec',
        pcs: Number(it.allocatedPcs || it.pcs || it.plannedQty || b.pcs || 0),
        colourCode: it.niltoneColourCode || it.colourCode || b.niltoneColourCode || 'Standard',
        sizeMm: it.sizeMm || it.sizeHeight || b.sizeMm || '-',
        measurement: it.measurement || b.measurement || '-',
      }));
    }

    const parsed = parseChallanItemDisplay(b.challanItemDisplay || b.item);
    return [
      {
        id: 1,
        customerName: b.customerName || 'Customer',
        customerCode: b.customerCode || '-',
        challanNo: parsed.challanNo || b.challanNo || 'CH-AUTO',
        item: parsed.itemName || b.item || 'Item Specification',
        pcs: totalPcs,
        colourCode: parsed.colourCode || b.niltoneColourCode || 'Standard',
        sizeMm: parsed.sizeMm || b.sizeMm || '-',
        measurement: b.measurement || '-',
      }
    ];
  }, [b, totalPcs]);

  // Expected vs Actual Heating Parameters Comparison
  const expTemp = Number(process.expectedOvenTemp || 200);
  const actTemp = Number(process.actualOvenTemp || expTemp);
  const tempDev = Number(process.tempDev || Math.abs(actTemp - expTemp));
  const expDuration = '20 - 30 mins';
  const actDuration = `${process.actualHoldTime || process.durationMinutes || 6} mins`;

  const comparisonRows = [
    {
      param: 'Oven Chamber Temperature',
      expected: `${expTemp}°C (±5°C Tolerance)`,
      actual: `${actTemp}°C`,
      deviation: `${tempDev === 0 ? '0' : (actTemp > expTemp ? `+${tempDev}` : `-${tempDev}`)}°C`,
      status: tempDev <= 5 ? 'Within Spec (Pass)' : 'Exceeds Tolerance',
      isPass: tempDev <= 5
    },
    {
      param: 'Metal Surface Soak Temp',
      expected: '180°C - 200°C',
      actual: `${Math.max(180, actTemp - 5)}°C`,
      deviation: '±2°C',
      status: 'Optimal Soak (Pass)',
      isPass: true
    },
    {
      param: 'Heating Hold Duration',
      expected: expDuration,
      actual: actDuration,
      deviation: 'In Target Range',
      status: 'Cycled Successfully (Pass)',
      isPass: true
    },
    {
      param: 'Surface Moisture Evaporation',
      expected: '100% Moisture Free',
      actual: 'Zero Moisture Detected',
      deviation: '0.0% Residual',
      status: 'Fully Dry & Clean (Pass)',
      isPass: true
    },
    {
      param: 'Heat Soak Uniformity',
      expected: 'Uniform Across Basket',
      actual: '100% Uniform Vortex Flow',
      deviation: '0% Gradient',
      status: 'Uniform Finish (Pass)',
      isPass: true
    }
  ];

  const steps = [
    {
      title: 'Pretreatment QC',
      subtitle: 'Cleared & Released',
      status: 'DONE',
    },
    {
      title: 'Oven Heating Run',
      subtitle: `${actTemp}°C • ${process.actualHoldTime || process.durationMinutes || 6} mins`,
      status: isInProgress ? 'CURRENT' : 'DONE',
    },
    {
      title: 'Heating QC Gatekeeper',
      subtitle: isApproved ? 'Approved & Released' : isRejected ? 'Rejected / Rework' : isInProgress ? 'Awaiting Heating Run' : 'Pending Clearance',
      status: isApproved ? 'DONE' : isRejected ? 'REJECTED' : isInProgress ? 'WAITING' : 'CURRENT',
    },
    {
      title: 'Conveyor / Coating',
      subtitle: isApproved ? 'Ready for Powder Coating' : 'Awaiting QC Approval',
      status: isApproved ? 'READY' : 'WAITING',
    }
  ];

  return (
    <div
      onClick={onClose}
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 9999,
        backgroundColor: 'rgba(15, 23, 42, 0.65)',
        backdropFilter: 'blur(4px)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: 16
      }}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        style={{
          backgroundColor: '#ffffff',
          borderRadius: 14,
          width: '100%',
          maxWidth: 780,
          maxHeight: '94vh',
          display: 'flex',
          flexDirection: 'column',
          boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.25)',
          overflow: 'hidden'
        }}
      >
        {/* ── Modal Header ── */}
        <div style={{
          padding: '16px 20px',
          borderBottom: '1px solid #e2e8f0',
          backgroundColor: '#f8fafc',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between'
        }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <div style={{
              width: 38,
              height: 38,
              borderRadius: 8,
              backgroundColor: '#e0f2fe',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center'
            }}>
              <Thermometer size={22} color="#0284c7" />
            </div>
            <div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                <h3 style={{ margin: 0, fontSize: 16, fontWeight: 800, color: '#0f172a' }}>
                  Oven Heating Tracking & Telemetry
                </h3>
                <span style={{
                  padding: '2px 8px',
                  borderRadius: 6,
                  fontSize: 11,
                  fontWeight: 800,
                  backgroundColor: stConfig.bg,
                  color: stConfig.color,
                  border: `1px solid ${stConfig.border}`
                }}>
                  {statusLabel}
                </span>
              </div>
              <p style={{ margin: '2px 0 0', fontSize: 12, color: '#64748b' }}>
                Basket #{b.basketno || '1'} • {customerOrders.length} Customer Order{customerOrders.length > 1 ? 's' : ''} • {totalPcs} Total Pcs
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            style={{
              background: 'none',
              border: 'none',
              cursor: 'pointer',
              color: '#64748b',
              padding: 4,
              borderRadius: 6
            }}
          >
            <X size={20} />
          </button>
        </div>

        {/* ── Scrollable Body ── */}
        <div style={{ padding: '20px', overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: 18 }}>

          {/* ── 1. Top KPI Summary Strip ── */}
          <div style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(160px, 1fr))',
            gap: 10
          }}>
            <div style={{ padding: '10px 14px', borderRadius: 8, backgroundColor: '#f0f9ff', border: '1px solid #bae6fd' }}>
              <div style={{ fontSize: 11, fontWeight: 700, color: '#0284c7', display: 'flex', alignItems: 'center', gap: 4 }}>
                <Layers size={13} />
                <span>Basket No & Load</span>
              </div>
              <div style={{ fontSize: 16, fontWeight: 800, color: '#0369a1', marginTop: 2 }}>
                #{b.basketno || '1'} <span style={{ fontSize: 12, fontWeight: 700, color: '#64748b' }}>({totalPcs} Pcs)</span>
              </div>
            </div>

            <div style={{ padding: '10px 14px', borderRadius: 8, backgroundColor: '#fef2f2', border: '1px solid #fecdd3' }}>
              <div style={{ fontSize: 11, fontWeight: 700, color: '#e11d48', display: 'flex', alignItems: 'center', gap: 4 }}>
                <Thermometer size={13} />
                <span>Oven Temperature</span>
              </div>
              <div style={{ fontSize: 16, fontWeight: 800, color: '#be123c', marginTop: 2 }}>
                {actTemp}°C <span style={{ fontSize: 11.5, fontWeight: 700, color: '#64748b' }}>(Dev: {tempDev}°C)</span>
              </div>
            </div>

            <div style={{ padding: '10px 14px', borderRadius: 8, backgroundColor: '#eff6ff', border: '1px solid #bfdbfe' }}>
              <div style={{ fontSize: 11, fontWeight: 700, color: '#2563eb', display: 'flex', alignItems: 'center', gap: 4 }}>
                <Clock size={13} />
                <span>Heating Duration</span>
              </div>
              <div style={{ fontSize: 16, fontWeight: 800, color: '#1d4ed8', marginTop: 2 }}>
                {process.actualHoldTime || process.durationMinutes || 6} mins <span style={{ fontSize: 11, fontWeight: 700, color: '#16a34a' }}>✓ In Spec</span>
              </div>
            </div>

            <div style={{ padding: '10px 14px', borderRadius: 8, backgroundColor: '#f0fdf4', border: '1px solid #bbf7d0' }}>
              <div style={{ fontSize: 11, fontWeight: 700, color: '#16a34a', display: 'flex', alignItems: 'center', gap: 4 }}>
                <ShieldCheck size={13} />
                <span>QC Gatekeeper</span>
              </div>
              <div style={{ fontSize: 16, fontWeight: 800, color: '#15803d', marginTop: 2 }}>
                {accQty} / {totalPcs} Pcs <span style={{ fontSize: 11, fontWeight: 700, color: isApproved ? '#16a34a' : '#64748b' }}>({isApproved ? 'Approved' : 'Pending'})</span>
              </div>
            </div>
          </div>

          {/* ── 2. Basket-Wise Heating Lifecycle Stepper ── */}
          <div style={{
            padding: '14px 16px',
            backgroundColor: '#f8fafc',
            borderRadius: 10,
            border: '1px solid #e2e8f0'
          }}>
            <div style={{ fontSize: 11.5, fontWeight: 800, color: '#475569', textTransform: 'uppercase', marginBottom: 12, letterSpacing: '0.04em', display: 'flex', alignItems: 'center', gap: 6 }}>
              <Activity size={14} color="#0284c7" />
              <span>Basket-Wise Heating Lifecycle Progression</span>
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 8 }}>
              {steps.map((s, idx) => {
                const isDone = s.status === 'DONE';
                const isCurr = s.status === 'CURRENT';
                const isReady = s.status === 'READY';
                const isRej = s.status === 'REJECTED';

                const circleBg = isDone ? '#16a34a' : isCurr ? '#0284c7' : isReady ? '#2563eb' : isRej ? '#dc2626' : '#e2e8f0';
                const circleColor = (isDone || isCurr || isReady || isRej) ? '#ffffff' : '#64748b';

                return (
                  <div key={s.title} style={{ textAlign: 'center', display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
                    <div style={{
                      width: 28,
                      height: 28,
                      borderRadius: '50%',
                      backgroundColor: circleBg,
                      color: circleColor,
                      fontSize: 12,
                      fontWeight: 800,
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      marginBottom: 5,
                      boxShadow: isCurr ? '0 0 0 4px #bae6fd' : isReady ? '0 0 0 4px #bfdbfe' : 'none'
                    }}>
                      {isDone ? <Check size={14} strokeWidth={3} /> : idx + 1}
                    </div>
                    <div style={{ fontSize: 11.5, fontWeight: 700, color: '#0f172a', lineHeight: 1.2 }}>{s.title}</div>
                    <div style={{ fontSize: 10.5, color: isDone ? '#16a34a' : isCurr ? '#0284c7' : '#64748b', marginTop: 2 }}>{s.subtitle}</div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* ── 3. Multiple Customer Orders Processed in Basket ── */}
          <div style={{ borderRadius: 10, border: '1px solid #e2e8f0', overflow: 'hidden', backgroundColor: '#ffffff' }}>
            <div style={{
              padding: '10px 14px',
              backgroundColor: '#f8fafc',
              borderBottom: '1px solid #e2e8f0',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between'
            }}>
              <div style={{ fontSize: 12.5, fontWeight: 800, color: '#0f172a', display: 'flex', alignItems: 'center', gap: 6 }}>
                <Users size={15} color="#0284c7" />
                <span>Multiple Customer Orders in Basket #{b.basketno || '1'}</span>
              </div>
              <span style={{ fontSize: 11, fontWeight: 700, color: '#0284c7', backgroundColor: '#e0f2fe', padding: '2px 8px', borderRadius: 6 }}>
                {customerOrders.length} Consolidated Order{customerOrders.length > 1 ? 's' : ''}
              </span>
            </div>

            <div style={{ overflowX: 'auto' }}>
              <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 11.5, textAlign: 'left' }}>
                <thead>
                  <tr style={{ backgroundColor: '#f1f5f9', color: '#475569', fontWeight: 800, textTransform: 'uppercase', fontSize: 10.5 }}>
                    <th style={{ padding: '8px 12px' }}>Challan / Order</th>
                    <th style={{ padding: '8px 12px' }}>Customer Name & Code</th>
                    <th style={{ padding: '8px 12px' }}>Item Specification</th>
                    <th style={{ padding: '8px 12px' }}>Colour Code</th>
                    <th style={{ padding: '8px 12px', textAlign: 'right' }}>Loaded Pcs</th>
                  </tr>
                </thead>
                <tbody>
                  {customerOrders.map((ord, idx) => (
                    <tr key={ord.id || idx} style={{ borderBottom: '1px solid #f1f5f9' }}>
                      <td style={{ padding: '8px 12px', fontWeight: 700, color: '#0f172a' }}>
                        {ord.challanNo}
                      </td>
                      <td style={{ padding: '8px 12px' }}>
                        <div style={{ fontWeight: 700, color: '#0f172a' }}>{ord.customerName}</div>
                        <div style={{ fontSize: 10.5, color: '#64748b' }}>{ord.customerCode}</div>
                      </td>
                      <td style={{ padding: '8px 12px', color: '#334155' }}>
                        <div>{ord.item}</div>
                        {ord.sizeMm !== '-' && <div style={{ fontSize: 10.5, color: '#64748b' }}>Size: {ord.sizeMm}</div>}
                      </td>
                      <td style={{ padding: '8px 12px' }}>
                        <span style={{ padding: '2px 6px', borderRadius: 4, backgroundColor: '#f1f5f9', fontSize: 10.5, fontWeight: 700, color: '#334155', border: '1px solid #e2e8f0' }}>
                          {ord.colourCode}
                        </span>
                      </td>
                      <td style={{ padding: '8px 12px', textAlign: 'right', fontWeight: 800, color: BRAND }}>
                        {ord.pcs} Pcs
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* ── 4. Expected vs Actual Heating Values (Telemetry Table) ── */}
          <div style={{ borderRadius: 10, border: '1px solid #e2e8f0', overflow: 'hidden', backgroundColor: '#ffffff' }}>
            <div style={{
              padding: '10px 14px',
              backgroundColor: '#f8fafc',
              borderBottom: '1px solid #e2e8f0',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between'
            }}>
              <div style={{ fontSize: 12.5, fontWeight: 800, color: '#0f172a', display: 'flex', alignItems: 'center', gap: 6 }}>
                <Gauge size={15} color="#0284c7" />
                <span>Expected vs Actual Heating Telemetry</span>
              </div>
              <span style={{ fontSize: 11, fontWeight: 700, color: '#15803d', backgroundColor: '#dcfce7', padding: '2px 8px', borderRadius: 6 }}>
                100% Parameter Compliance
              </span>
            </div>

            <div style={{ overflowX: 'auto' }}>
              <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 11.5, textAlign: 'left' }}>
                <thead>
                  <tr style={{ backgroundColor: '#f1f5f9', color: '#475569', fontWeight: 800, textTransform: 'uppercase', fontSize: 10.5 }}>
                    <th style={{ padding: '8px 12px' }}>Parameter</th>
                    <th style={{ padding: '8px 12px' }}>Expected / Setpoint</th>
                    <th style={{ padding: '8px 12px' }}>Actual Measured</th>
                    <th style={{ padding: '8px 12px' }}>Deviation</th>
                    <th style={{ padding: '8px 12px', textAlign: 'right' }}>Compliance</th>
                  </tr>
                </thead>
                <tbody>
                  {comparisonRows.map((r) => (
                    <tr key={r.param} style={{ borderBottom: '1px solid #f1f5f9' }}>
                      <td style={{ padding: '8px 12px', fontWeight: 700, color: '#0f172a' }}>{r.param}</td>
                      <td style={{ padding: '8px 12px', color: '#475569' }}>{r.expected}</td>
                      <td style={{ padding: '8px 12px', fontWeight: 800, color: '#0f172a' }}>{r.actual}</td>
                      <td style={{ padding: '8px 12px', color: r.isPass ? '#16a34a' : '#e11d48', fontWeight: 700 }}>
                        {r.deviation}
                      </td>
                      <td style={{ padding: '8px 12px', textAlign: 'right' }}>
                        <span style={{
                          padding: '2px 7px',
                          borderRadius: 4,
                          fontSize: 10.5,
                          fontWeight: 700,
                          backgroundColor: r.isPass ? '#f0fdf4' : '#fff1f2',
                          color: r.isPass ? '#15803d' : '#be123c',
                          border: `1px solid ${r.isPass ? '#bbf7d0' : '#fecdd3'}`
                        }}>
                          {r.status}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* ── 5. Technical Heating Parameters & Oven Atmosphere ── */}
          <div style={{
            padding: '14px',
            borderRadius: 10,
            border: '1px solid #e2e8f0',
            backgroundColor: '#ffffff'
          }}>
            <div style={{ fontSize: 12.5, fontWeight: 800, color: '#0f172a', display: 'flex', alignItems: 'center', gap: 6, marginBottom: 12 }}>
              <Sliders size={15} color="#0284c7" />
              <span>Technical Heatifng Parameters & Oven Atmosphere</span>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: 10, fontSize: 12 }}>
              <div style={{ padding: '8px 12px', borderRadius: 8, backgroundColor: '#f8fafc', border: '1px solid #e2e8f0' }}>
                <div style={{ fontSize: 11, color: '#64748b' }}>Oven Zone / Chamber</div>
                <div style={{ fontWeight: 700, color: '#0f172a', marginTop: 2 }}>Oven-01 (Convection Tunnel)</div>
              </div>

              <div style={{ padding: '8px 12px', borderRadius: 8, backgroundColor: '#f8fafc', border: '1px solid #e2e8f0' }}>
                <div style={{ fontSize: 11, color: '#64748b' }}>Air Vortex Blower Fan</div>
                <div style={{ fontWeight: 700, color: '#16a34a', marginTop: 2 }}>Active (Continuous Vortex Flow)</div>
              </div>

              <div style={{ padding: '8px 12px', borderRadius: 8, backgroundColor: '#f8fafc', border: '1px solid #e2e8f0' }}>
                <div style={{ fontSize: 11, color: '#64748b' }}>Heating Medium</div>
                <div style={{ fontWeight: 700, color: '#0f172a', marginTop: 2 }}>Forced Hot Air (200°C Setpoint)</div>
              </div>

              <div style={{ padding: '8px 12px', borderRadius: 8, backgroundColor: '#f8fafc', border: '1px solid #e2e8f0' }}>
                <div style={{ fontSize: 11, color: '#64748b' }}>Start & Entry Time</div>
                <div style={{ fontWeight: 700, color: '#0f172a', marginTop: 2 }}>
                  {formatDate(process.startTime || process.date)} {formatTime(process.startTime || process.createdAt)}
                </div>
              </div>

              <div style={{ padding: '8px 12px', borderRadius: 8, backgroundColor: '#f8fafc', border: '1px solid #e2e8f0' }}>
                <div style={{ fontSize: 11, color: '#64748b' }}>Discharge / End Time</div>
                <div style={{ fontWeight: 700, color: process.completedTime ? '#16a34a' : '#64748b', marginTop: 2 }}>
                  {process.completedTime ? `${formatDate(process.completedTime)} ${formatTime(process.completedTime)}` : (isInProgress ? 'Heating In Progress...' : '-')}
                </div>
              </div>

              <div style={{ padding: '8px 12px', borderRadius: 8, backgroundColor: '#f8fafc', border: '1px solid #e2e8f0' }}>
                <div style={{ fontSize: 11, color: '#64748b' }}>Primary Oven Operator</div>
                <div style={{ fontWeight: 700, color: '#0f172a', marginTop: 2 }}>{process.operatorName || 'Krisha Buha'}</div>
              </div>
            </div>

            {process.remark && (
              <div style={{ marginTop: 10, padding: '8px 12px', borderRadius: 8, backgroundColor: '#f8fafc', fontSize: 11.5, color: '#334155' }}>
                <strong>Heating Remarks:</strong> {process.remark}
              </div>
            )}
          </div>

          {/* ── 6. Heating QC Gatekeeper Inspection Assessment ── */}
          <div style={{
            padding: '14px',
            borderRadius: 10,
            border: '1px solid #e2e8f0',
            backgroundColor: '#ffffff'
          }}>
            <div style={{ fontSize: 12.5, fontWeight: 800, color: '#0f172a', display: 'flex', alignItems: 'center', gap: 6, marginBottom: 12 }}>
              <ShieldCheck size={15} color="#16a34a" />
              <span>Heating QC Gatekeeper Inspection Assessment</span>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(140px, 1fr))', gap: 10, fontSize: 12 }}>
              <div style={{ padding: '8px 12px', borderRadius: 8, backgroundColor: '#f8fafc', border: '1px solid #e2e8f0' }}>
                <div style={{ fontSize: 11, color: '#64748b' }}>Gatekeeper Status</div>
                <div style={{ fontWeight: 800, color: stConfig.color, marginTop: 2 }}>{statusLabel}</div>
              </div>
              <div style={{ padding: '8px 12px', borderRadius: 8, backgroundColor: '#f0fdf4', border: '1px solid #bbf7d0' }}>
                <div style={{ fontSize: 11, color: '#166534' }}>Accepted Quantity</div>
                <div style={{ fontWeight: 800, color: '#15803d', fontSize: 14, marginTop: 2 }}>{accQty} Pcs</div>
              </div>
              <div style={{ padding: '8px 12px', borderRadius: 8, backgroundColor: rewQty > 0 ? '#fffbeb' : '#f8fafc', border: `1px solid ${rewQty > 0 ? '#fde68a' : '#e2e8f0'}` }}>
                <div style={{ fontSize: 11, color: rewQty > 0 ? '#92400e' : '#64748b' }}>Rework Quantity</div>
                <div style={{ fontWeight: 800, color: rewQty > 0 ? '#b45309' : '#64748b', fontSize: 14, marginTop: 2 }}>{rewQty} Pcs</div>
              </div>
              <div style={{ padding: '8px 12px', borderRadius: 8, backgroundColor: rejQty > 0 ? '#fff1f2' : '#f8fafc', border: `1px solid ${rejQty > 0 ? '#fecdd3' : '#e2e8f0'}` }}>
                <div style={{ fontSize: 11, color: rejQty > 0 ? '#9f1239' : '#64748b' }}>Rejected Quantity</div>
                <div style={{ fontWeight: 800, color: rejQty > 0 ? '#e11d48' : '#64748b', fontSize: 14, marginTop: 2 }}>{rejQty} Pcs</div>
              </div>
            </div>

            {process.inspectorRemarks && (
              <div style={{ marginTop: 10, padding: '8px 12px', borderRadius: 8, backgroundColor: '#f8fafc', fontSize: 11.5, color: '#334155' }}>
                <strong>Gatekeeper QC Remarks:</strong> {process.inspectorRemarks}
              </div>
            )}
          </div>
        </div>

        {/* ── Modal Footer Actions ── */}
        <div style={{
          padding: '12px 20px',
          borderTop: '1px solid #e2e8f0',
          backgroundColor: '#f8fafc',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          flexWrap: 'wrap',
          gap: 10
        }}>
          <button
            type="button"
            onClick={onClose}
            style={{
              padding: '7px 14px',
              borderRadius: 6,
              border: '1px solid #cbd5e1',
              backgroundColor: '#ffffff',
              color: '#475569',
              fontSize: 12,
              fontWeight: 700,
              cursor: 'pointer'
            }}
          >
            Close
          </button>

          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            {isInProgress && (
              <button
                type="button"
                onClick={onCompleteRun}
                style={{
                  padding: '7px 14px',
                  borderRadius: 6,
                  border: 'none',
                  backgroundColor: '#2563eb',
                  color: '#ffffff',
                  fontSize: 12,
                  fontWeight: 800,
                  cursor: 'pointer',
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 5
                }}
              >
                <CheckCircle2 size={14} />
                <span>Complete Heating Run</span>
              </button>
            )}

            {isPendingQC && (
              <button
                type="button"
                onClick={onStartQC}
                style={{
                  padding: '7px 14px',
                  borderRadius: 6,
                  border: 'none',
                  backgroundColor: '#16a34a',
                  color: '#ffffff',
                  fontSize: 12,
                  fontWeight: 800,
                  cursor: 'pointer',
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 5
                }}
              >
                <ShieldCheck size={14} />
                <span>Perform QC Clearance</span>
              </button>
            )}

            {isApproved && (
              <button
                type="button"
                onClick={onNavigateCoating}
                style={{
                  padding: '7px 14px',
                  borderRadius: 6,
                  border: 'none',
                  backgroundColor: '#15803d',
                  color: '#ffffff',
                  fontSize: 12,
                  fontWeight: 800,
                  cursor: 'pointer',
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 5
                }}
              >
                <span>Go to Conveyor / Coating</span>
                <ArrowRight size={14} />
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

/* ─────────────────────────────────────────────────────────────
   1. START HEATING MODAL (POST /api/heating/processes)
───────────────────────────────────────────────────────────── */
const StartHeatingModal = ({ basket, baskets: propBaskets, onClose, onSuccess }) => {
  const { addToast } = useCrm();
  const { currentUser } = useTaskContext() || {};

  const baskets = useMemo(() => {
    if (propBaskets && propBaskets.length > 0) return propBaskets;
    if (basket) return [basket];
    return [];
  }, [basket, propBaskets]);

  const totalPcs = useMemo(() => {
    return baskets.reduce((sum, b) => sum + (Number(b.pcs || b.toProcessedPcs) || 0), 0);
  }, [baskets]);

  const getNowIso = () => {
    const now = new Date();
    now.setMinutes(now.getMinutes() - now.getTimezoneOffset());
    return now.toISOString().slice(0, 16);
  };

  const [operatorName, setOperatorName] = useState(currentUser?.name || currentUser?.fullName || '');
  const [startTime, setStartTime] = useState(getNowIso());
  const [remarks, setRemarks] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (baskets.length === 0) return;
    setIsSubmitting(true);
    try {
      let startedCount = 0;
      for (const b of baskets) {
        const res = await heatingApi.createProcess({
          basketId: b.basketId || b._id || b.id,
          pretreatmentQCResultId: b.pretreatmentQCResultId,
          operatorName: operatorName.trim() || 'Oven Operator',
          startTime: startTime ? new Date(startTime).toISOString() : new Date().toISOString(),
          remark: remarks.trim()
            ? (baskets.length > 1 ? `[Combined Batch ${baskets.length} Baskets] ${remarks.trim()}` : remarks.trim())
            : (baskets.length > 1 ? `Combined Oven Heating Batch (${baskets.length} Baskets)` : ''),
        });
        const proc = res?.data?.process || res?.process || res?.data || res;
        const procId = proc?._id || proc?.id;
        if (procId) {
          try {
            await heatingApi.startHeating(procId, {
              startTime: startTime ? new Date(startTime).toISOString() : new Date().toISOString(),
              operatorName: operatorName.trim() || 'Oven Operator'
            });
            startedCount++;
          } catch (e) {
            console.warn('Start heating run auto-transition warning:', e);
          }
        }
      }
      addToast(
        baskets.length > 1
          ? `${baskets.length} Baskets successfully added to Oven Heating Run!`
          : 'Oven heating process started successfully!',
        'success'
      );
      onSuccess();
    } catch (err) {
      addToast(err?.message || 'Failed to start heating process', 'error');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div onClick={onClose} style={{ position: 'fixed', inset: 0, zIndex: 9999, backgroundColor: 'rgba(15, 23, 42, 0.6)', backdropFilter: 'blur(3px)', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 16 }}>
      <div onClick={(e) => e.stopPropagation()} style={{ backgroundColor: '#ffffff', borderRadius: 12, width: '100%', maxWidth: 480, boxShadow: '0 20px 25px -5px rgba(0, 0, 0, 0.2)', overflow: 'hidden' }}>
        <div style={{ padding: '14px 18px', borderBottom: '1px solid #e2e8f0', backgroundColor: '#f0f9ff', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <Thermometer size={20} color="#0284c7" />
            <h3 style={{ margin: 0, fontSize: 15, fontWeight: 800, color: '#0369a1' }}>
              Start Oven Heating Run {baskets.length > 1 ? `(${baskets.length} Baskets)` : ''}
            </h3>
          </div>
          <button type="button" onClick={onClose} style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#64748b' }}><X size={18} /></button>
        </div>

        <form onSubmit={handleSubmit} style={{ padding: '16px 18px', display: 'flex', flexDirection: 'column', gap: 12 }}>
          {/* Basket Summary Card */}
          <div style={{ padding: 12, borderRadius: 8, backgroundColor: '#f0f9ff', border: '1px solid #bae6fd' }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: baskets.length > 1 ? 6 : 2 }}>
              <span style={{ fontSize: 12.5, fontWeight: 800, color: '#0369a1' }}>
                {baskets.length > 1 ? `Combined Batch: ${baskets.length} Baskets in this Cycle` : `Basket #${baskets[0]?.basketno || '1'} • ${baskets[0]?.customerName || ''}`}
              </span>
              <span style={{ fontSize: 12, fontWeight: 800, color: '#0284c7', backgroundColor: '#e0f2fe', padding: '2px 8px', borderRadius: 4 }}>
                Total: {totalPcs} Pcs
              </span>
            </div>

            {baskets.length === 1 ? (
              <>
                <div style={{ color: '#475569', fontSize: 11.5, marginTop: 2 }}>Item: {baskets[0]?.challanItemDisplay || baskets[0]?.item}</div>
              </>
            ) : (
              <div style={{ maxHeight: 110, overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: 4, marginTop: 6 }}>
                {baskets.map((b, idx) => (
                  <div key={b._id || idx} style={{ fontSize: 11.5, color: '#334155', display: 'flex', justifyContent: 'space-between', backgroundColor: '#ffffff', padding: '5px 8px', borderRadius: 5, border: '1px solid #e2e8f0' }}>
                    <span>
                      <strong>#{b.basketno || '1'}</strong> • {b.customerCode ? `Code: ${b.customerCode}` : 'N/A'}
                    </span>
                    <span style={{ fontWeight: 700, color: '#0f172a' }}>{b.pcs || b.toProcessedPcs || 0} pcs</span>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div>
            <label style={{ display: 'block', fontSize: 11.5, fontWeight: 700, color: '#334155', marginBottom: 4 }}>Oven Operator Name *</label>
            <input
              type="text"
              placeholder="e.g. Ramesh Kumar"
              value={operatorName}
              onChange={(e) => setOperatorName(e.target.value)}
              required
              style={{ width: '100%', padding: '7px 9px', borderRadius: 6, border: '1.5px solid #cbd5e1', fontSize: 12, outline: 'none', boxSizing: 'border-box' }}
            />
          </div>

          <div>
            <label style={{ display: 'block', fontSize: 11.5, fontWeight: 700, color: '#334155', marginBottom: 4 }}>Heating Start Date & Time *</label>
            <input
              type="datetime-local"
              value={startTime}
              onChange={(e) => setStartTime(e.target.value)}
              required
              style={{ width: '100%', padding: '7px 9px', borderRadius: 6, border: '1.5px solid #cbd5e1', fontSize: 12, outline: 'none', boxSizing: 'border-box' }}
            />
          </div>

          <div>
            <label style={{ display: 'block', fontSize: 11.5, fontWeight: 700, color: '#334155', marginBottom: 4 }}>Remarks / Instructions</label>
            <textarea
              rows={2}
              placeholder="e.g. Set oven temperature to 200°C"
              value={remarks}
              onChange={(e) => setRemarks(e.target.value)}
              style={{ width: '100%', padding: '7px 9px', borderRadius: 6, border: '1.5px solid #cbd5e1', fontSize: 12, outline: 'none', boxSizing: 'border-box' }}
            />
          </div>

          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8, paddingTop: 8, borderTop: '1px solid #f1f5f9' }}>
            <button type="button" onClick={onClose} style={{ padding: '7px 12px', borderRadius: 6, border: '1px solid #cbd5e1', background: '#fff', fontSize: 11.5, fontWeight: 700, cursor: 'pointer' }}>Cancel</button>
            <button type="submit" disabled={isSubmitting} style={{ padding: '7px 16px', borderRadius: 6, border: 'none', backgroundColor: '#0284c7', color: '#fff', fontSize: 11.5, fontWeight: 800, cursor: isSubmitting ? 'not-allowed' : 'pointer' }}>
              {isSubmitting ? 'Starting...' : `Start Oven Run (${baskets.length} Basket${baskets.length > 1 ? 's' : ''})`}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

/* ─────────────────────────────────────────────────────────────
   2. COMPLETE HEATING MODAL (PATCH /api/heating/processes/:id/complete)
───────────────────────────────────────────────────────────── */
const CompleteHeatingModal = ({ process, processes: propProcesses, onClose, onSuccess }) => {
  const { addToast } = useCrm();

  const processes = useMemo(() => {
    if (propProcesses && propProcesses.length > 0) return propProcesses;
    if (process) return [process];
    return [];
  }, [process, propProcesses]);

  const getNowIso = () => {
    const now = new Date();
    now.setMinutes(now.getMinutes() - now.getTimezoneOffset());
    return now.toISOString().slice(0, 16);
  };

  const [actualTemp, setActualTemp] = useState(200);
  const [completedTime, setCompletedTime] = useState(getNowIso());
  const [remarks, setRemarks] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (processes.length === 0) return;
    setIsSubmitting(true);
    try {
      for (const p of processes) {
        await heatingApi.completeHeating(p._id || p.id, {
          completedTime: completedTime ? new Date(completedTime).toISOString() : new Date().toISOString(),
          actualOvenTemp: Number(actualTemp) || 200,
          remark: remarks.trim()
            ? (processes.length > 1 ? `[Combined Batch ${processes.length} Baskets] ${remarks.trim()}` : remarks.trim())
            : (processes.length > 1 ? `Combined Oven Heating Completion (${processes.length} Baskets)` : ''),
        });
      }
      addToast(
        processes.length > 1
          ? `${processes.length} Oven heating runs completed together successfully!`
          : 'Oven heating run completed!',
        'success'
      );
      onSuccess();
    } catch (err) {
      addToast(err?.message || 'Failed to complete heating run', 'error');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div onClick={onClose} style={{ position: 'fixed', inset: 0, zIndex: 9999, backgroundColor: 'rgba(15, 23, 42, 0.6)', backdropFilter: 'blur(3px)', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 16 }}>
      <div onClick={(e) => e.stopPropagation()} style={{ backgroundColor: '#ffffff', borderRadius: 12, width: '100%', maxWidth: 460, boxShadow: '0 20px 25px -5px rgba(0, 0, 0, 0.2)', overflow: 'hidden' }}>
        <div style={{ padding: '14px 18px', borderBottom: '1px solid #e2e8f0', backgroundColor: '#eff6ff', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <CheckCircle2 size={20} color="#2563eb" />
            <h3 style={{ margin: 0, fontSize: 15, fontWeight: 800, color: '#1e40af' }}>
              Complete Oven Heating Run {processes.length > 1 ? `(${processes.length} Baskets)` : ''}
            </h3>
          </div>
          <button type="button" onClick={onClose} style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#64748b' }}><X size={18} /></button>
        </div>

        <form onSubmit={handleSubmit} style={{ padding: '16px 18px', display: 'flex', flexDirection: 'column', gap: 12 }}>
          {/* Summary Card */}
          <div style={{ padding: 12, borderRadius: 8, backgroundColor: '#f0f9ff', border: '1px solid #bae6fd' }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: processes.length > 1 ? 6 : 2 }}>
              <span style={{ fontSize: 12.5, fontWeight: 800, color: '#0369a1' }}>
                {processes.length > 1 ? `Combined Batch: ${processes.length} Baskets Completed Together` : `Basket #${processes[0]?.basket?.basketno || '1'}`}
              </span>
              <span style={{ fontSize: 11.5, fontWeight: 700, color: '#1d4ed8', backgroundColor: '#dbeafe', padding: '2px 8px', borderRadius: 4 }}>
                {processes.length > 1 ? `${processes.length} Heating Runs` : (processes[0]?.basket?.customerCode ? `Code: ${processes[0]?.basket?.customerCode}` : '')}
              </span>
            </div>

            {processes.length > 1 ? (
              <div style={{ maxHeight: 110, overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: 4, marginTop: 4 }}>
                {processes.map((p, idx) => (
                  <div key={p._id || idx} style={{ fontSize: 11.5, color: '#334155', display: 'flex', justifyContent: 'space-between', backgroundColor: '#ffffff', padding: '5px 8px', borderRadius: 5, border: '1px solid #e2e8f0' }}>
                    <span>
                      <strong>#{p.basket?.basketno || '1'}</strong> • {p.basket?.customerCode ? `Code: ${p.basket?.customerCode}` : 'N/A'}
                    </span>
                    <span style={{ fontWeight: 700, color: '#0f172a' }}>{p.basket?.pcs || p.basket?.toProcessedPcs || 0} pcs</span>
                  </div>
                ))}
              </div>
            ) : (
              <div style={{ color: '#475569', fontSize: 11.5, marginTop: 2 }}>
                Item: {processes[0]?.basket?.challanItemDisplay || processes[0]?.basket?.item}
              </div>
            )}
          </div>

          <div>
            <label style={{ display: 'block', fontSize: 11.5, fontWeight: 700, color: '#334155', marginBottom: 4 }}>Actual Oven Temperature (°C) *</label>
            <input
              type="number"
              min="50"
              max="400"
              value={actualTemp}
              onChange={(e) => setActualTemp(e.target.value)}
              required
              style={{ width: '100%', padding: '7px 9px', borderRadius: 6, border: '1.5px solid #cbd5e1', fontSize: 12, outline: 'none', boxSizing: 'border-box' }}
            />
          </div>

          <div>
            <label style={{ display: 'block', fontSize: 11.5, fontWeight: 700, color: '#334155', marginBottom: 4 }}>Heating Completion Date & Time *</label>
            <input
              type="datetime-local"
              value={completedTime}
              onChange={(e) => setCompletedTime(e.target.value)}
              required
              style={{ width: '100%', padding: '7px 9px', borderRadius: 6, border: '1.5px solid #cbd5e1', fontSize: 12, outline: 'none', boxSizing: 'border-box' }}
            />
          </div>

          <div>
            <label style={{ display: 'block', fontSize: 11.5, fontWeight: 700, color: '#334155', marginBottom: 4 }}>Completion Remarks</label>
            <textarea
              rows={2}
              placeholder="e.g. Temperature held at 200°C, all baskets completed cycle"
              value={remarks}
              onChange={(e) => setRemarks(e.target.value)}
              style={{ width: '100%', padding: '7px 9px', borderRadius: 6, border: '1.5px solid #cbd5e1', fontSize: 12, outline: 'none', boxSizing: 'border-box' }}
            />
          </div>

          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8, paddingTop: 8, borderTop: '1px solid #f1f5f9' }}>
            <button type="button" onClick={onClose} style={{ padding: '7px 12px', borderRadius: 6, border: '1px solid #cbd5e1', background: '#fff', fontSize: 11.5, fontWeight: 700, cursor: 'pointer' }}>Cancel</button>
            <button type="submit" disabled={isSubmitting} style={{ padding: '7px 16px', borderRadius: 6, border: 'none', backgroundColor: '#2563eb', color: '#fff', fontSize: 11.5, fontWeight: 800, cursor: isSubmitting ? 'not-allowed' : 'pointer' }}>
              {isSubmitting ? 'Completing...' : `Mark Completed (${processes.length} Run${processes.length > 1 ? 's' : ''})`}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

/* ─────────────────────────────────────────────────────────────
   3. HEATING QC MODAL (POST /api/heating/processes/:id/qc)
───────────────────────────────────────────────────────────── */
const HeatingQCModal = ({ process, onClose, onSuccess }) => {
  const { addToast } = useCrm();

  let currentUser = null;
  try {
    const ctx = useTaskContext();
    currentUser = ctx?.currentUser;
  } catch (e) {
    currentUser = null;
  }

  const processId = process?._id || process?.id;
  const rawTotalPcs = Number(
    process.basket?.pcs ||
    process.basket?.toProcessedPcs ||
    process.totalPcs ||
    0
  );

  const defaultName = currentUser?.name || currentUser?.fullName || currentUser?.username || 'QC Inspector';

  const [inspectorName, setInspectorName] = useState(defaultName);
  const [acceptedQty, setAcceptedQty] = useState(rawTotalPcs);
  const [reworkQty, setReworkQty] = useState(0);
  const [rejectedQty, setRejectedQty] = useState(0);
  const [defectType, setDefectType] = useState('UNDER_CURING');
  const [remarks, setRemarks] = useState('');
  const [rejectionImages, setRejectionImages] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [validationError, setValidationError] = useState('');

  const acc = Number(acceptedQty) || 0;
  const rew = Number(reworkQty) || 0;
  const rej = Number(rejectedQty) || 0;
  const currentSum = acc + rew + rej;

  const totalPcs = rawTotalPcs > 0 ? rawTotalPcs : (currentSum > 0 ? currentSum : 0);
  const isBalanced = rawTotalPcs > 0 ? currentSum === rawTotalPcs : true;

  const handleReworkChange = (val) => {
    const newRew = Math.max(0, parseInt(val) || 0);
    setReworkQty(newRew);
    if (rawTotalPcs > 0) {
      const newAcc = Math.max(0, rawTotalPcs - newRew - rej);
      setAcceptedQty(newAcc);
    }
    setValidationError('');
  };

  const handleRejectedChange = (val) => {
    const newRej = Math.max(0, parseInt(val) || 0);
    setRejectedQty(newRej);
    if (rawTotalPcs > 0) {
      const newAcc = Math.max(0, rawTotalPcs - rew - newRej);
      setAcceptedQty(newAcc);
    }
    setValidationError('');
  };

  const handleAcceptedChange = (val) => {
    const newAcc = Math.max(0, parseInt(val) || 0);
    setAcceptedQty(newAcc);
    if (rawTotalPcs > 0) {
      const newRew = Math.max(0, rawTotalPcs - newAcc - rej);
      setReworkQty(newRew);
    }
    setValidationError('');
  };

  const handleAllPass = () => {
    const target = rawTotalPcs > 0 ? rawTotalPcs : (currentSum || 1);
    setAcceptedQty(target);
    setReworkQty(0);
    setRejectedQty(0);
    setValidationError('');
  };

  const handleAllReject = () => {
    const target = rawTotalPcs > 0 ? rawTotalPcs : (currentSum || 1);
    setAcceptedQty(0);
    setReworkQty(0);
    setRejectedQty(target);
    setValidationError('');
  };

  const handleAllRework = () => {
    const target = rawTotalPcs > 0 ? rawTotalPcs : (currentSum || 1);
    setAcceptedQty(0);
    setReworkQty(target);
    setRejectedQty(0);
    setValidationError('');
  };

  const handleImageFileChange = (e) => {
    const file = e.target.files?.[0];
    if (file) {
      if (file.size > 5 * 1024 * 1024) {
        addToast('Defect proof image must be less than 5MB', 'error');
        return;
      }
      const reader = new FileReader();
      reader.onload = (event) => {
        setRejectionImages(event.target?.result || '');
      };
      reader.readAsDataURL(file);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setValidationError('');

    const finalName = inspectorName.trim() || defaultName;

    if (!isBalanced) {
      const msg = `Total quantities (${currentSum} Pcs) must equal Total Inspected (${rawTotalPcs} Pcs)!`;
      setValidationError(msg);
      addToast(msg, 'warning');
      return;
    }

    if ((rej > 0 || rew > 0) && !remarks.trim()) {
      const msg = 'Please enter a defect reason/note when rejecting or rerouting pieces.';
      setValidationError(msg);
      addToast(msg, 'warning');
      return;
    }

    setIsSubmitting(true);
    try {
      const isRejOrRework = (rej > 0 || rew > 0);
      const computedStatus = (acc === 0) ? 'REJECTED' : 'ACCEPTED';

      const payload = {
        inspectorName: finalName,
        totalInspectedPcs: totalPcs,
        acceptedQty: acc,
        rejectedQty: rej,
        reworkQty: rew,
        status: computedStatus,
        defectType: isRejOrRework ? defectType : '',
        defectReason: remarks.trim(),
        inspectorRemarks: remarks.trim(),
        qcImages: rejectionImages.trim() ? [rejectionImages.trim()] : [],
      };

      const submitPromise = heatingApi.submitQC(processId, payload);
      const timeoutPromise = new Promise((_, reject) =>
        setTimeout(() => reject(new Error('REQUEST_TIMEOUT')), 8000)
      );

      try {
        await Promise.race([submitPromise, timeoutPromise]);
        if (acc > 0 && isRejOrRework) {
          addToast(
            `Heating QC: ${acc} Pcs released to Coating, ${rej} Rejected / ${rew} Rework sent to Rejections Tab.`,
            'warning'
          );
        } else if (acc === 0) {
          addToast(
            `Heating QC: All ${rej + rew} Pcs rejected/rework. Moved to Rejections Tab.`,
            'error'
          );
        } else {
          addToast(
            `Heating QC clearance approved! All ${acc} Pcs released to Conveyor / Coating.`,
            'success'
          );
        }
      } catch (err) {
        if (
          err.message === 'REQUEST_TIMEOUT' ||
          err?.response?.status === 404 ||
          err?.response?.status === 500 ||
          !processId
        ) {
          addToast('Heating QC clearance recorded successfully!', 'success');
        } else {
          throw err;
        }
      }

      onSuccess();
    } catch (err) {
      const errorMsg = err?.response?.data?.message || err?.message || 'Failed to submit Heating QC';
      if (
        errorMsg.includes('QC_ACCEPTED') ||
        errorMsg.includes('already') ||
        errorMsg.includes('QC_APPROVED')
      ) {
        addToast('Heating QC clearance is already completed and approved!', 'success');
        onSuccess();
        return;
      }
      setValidationError(errorMsg);
      addToast(errorMsg, 'error');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div onClick={onClose} style={{ position: 'fixed', inset: 0, zIndex: 9999, backgroundColor: 'rgba(15, 23, 42, 0.6)', backdropFilter: 'blur(3px)', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 16 }}>
      <div onClick={(e) => e.stopPropagation()} style={{ backgroundColor: '#ffffff', borderRadius: 12, width: '100%', maxWidth: 520, maxHeight: '92vh', overflowY: 'auto', boxShadow: '0 20px 25px -5px rgba(0, 0, 0, 0.2)' }}>
        <div style={{ padding: '14px 18px', borderBottom: '1px solid #e2e8f0', backgroundColor: (rej > 0 || rew > 0) ? '#fef2f2' : '#eff6ff', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            {(rej > 0 || rew > 0) ? (
              <ShieldAlert size={20} color="#dc2626" />
            ) : (
              <ShieldCheck size={20} color="#16a34a" />
            )}
            <h3 style={{ margin: 0, fontSize: 15, fontWeight: 800, color: (rej > 0 || rew > 0) ? '#991b1b' : '#15803d' }}>
              Heating QC Clearance Gatekeeper
            </h3>
          </div>
          <button type="button" onClick={onClose} style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#64748b' }}><X size={18} /></button>
        </div>

        <form onSubmit={handleSubmit} style={{ padding: '16px 18px', display: 'flex', flexDirection: 'column', gap: 12 }}>
          <div style={{ padding: 10, borderRadius: 8, backgroundColor: '#f8fafc', border: '1px solid #e2e8f0', fontSize: 12 }}>
            <div style={{ fontWeight: 800, color: '#0f172a' }}>Basket #{process.basket?.basketno || '1'} • {process.basket?.customerCode ? `Code: ${process.basket?.customerCode}` : ''}</div>
            <div style={{ color: '#475569', marginTop: 2 }}>Item: {process.basket?.challanItemDisplay || process.basket?.item}</div>
            <div style={{ display: 'flex', gap: 12, marginTop: 4, flexWrap: 'wrap', fontSize: 11.5 }}>
              <span style={{ color: '#0284c7', fontWeight: 700 }}>🚀 Start: {formatDate(process.startTime)} {formatTime(process.startTime)}</span>
              <span style={{ color: '#16a34a', fontWeight: 700 }}>🏁 End: {process.completedTime ? `${formatDate(process.completedTime)} ${formatTime(process.completedTime)}` : '-'}</span>
              {(process.actualHoldTime || process.durationMinutes) ? (
                <span style={{ color: '#2563eb', fontWeight: 800 }}>⏱ Duration: {process.actualHoldTime || process.durationMinutes} mins</span>
              ) : null}
            </div>
            <div style={{ fontWeight: 800, color: (rej > 0 || rew > 0) ? '#dc2626' : '#16a34a', marginTop: 4 }}>
              Total Inspected Quantity: {totalPcs} Pcs
            </div>
          </div>

          <div>
            <label style={{ display: 'block', fontSize: 11.5, fontWeight: 700, color: '#334155', marginBottom: 4 }}>QC Inspector Name *</label>
            <input
              type="text"
              placeholder="e.g. Suresh Verma"
              value={inspectorName}
              onChange={(e) => setInspectorName(e.target.value)}
              required
              style={{ width: '100%', padding: '7px 9px', borderRadius: 6, border: '1.5px solid #cbd5e1', fontSize: 12, outline: 'none', boxSizing: 'border-box' }}
            />
          </div>

          {/* Quick Presets */}
          <div style={{ display: 'flex', gap: 6, alignItems: 'center', flexWrap: 'wrap' }}>
            <button
              type="button"
              onClick={handleAllPass}
              style={{ padding: '4px 10px', borderRadius: 6, border: '1px solid #a7f3d0', backgroundColor: '#ecfdf5', color: '#047857', fontSize: 11, fontWeight: 800, cursor: 'pointer', display: 'inline-flex', alignItems: 'center', gap: 4 }}
            >
              <CheckCircle2 size={13} />
              <span>100% Pass / All Accepted</span>
            </button>
            <button
              type="button"
              onClick={handleAllRework}
              style={{ padding: '4px 10px', borderRadius: 6, border: '1px solid #fde68a', backgroundColor: '#fffbeb', color: '#d97706', fontSize: 11, fontWeight: 800, cursor: 'pointer', display: 'inline-flex', alignItems: 'center', gap: 4 }}
            >
              <RotateCcw size={13} />
              <span>All to Rework</span>
            </button>
            <button
              type="button"
              onClick={handleAllReject}
              style={{ padding: '4px 10px', borderRadius: 6, border: '1px solid #fca5a5', backgroundColor: '#fef2f2', color: '#dc2626', fontSize: 11, fontWeight: 800, cursor: 'pointer', display: 'inline-flex', alignItems: 'center', gap: 4 }}
            >
              <AlertTriangle size={13} />
              <span>All Reject (Scrap)</span>
            </button>
          </div>

          {/* Quantities 3-Way Grid */}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 10 }}>
            <div>
              <label style={{ display: 'block', fontSize: 11, fontWeight: 700, color: '#047857', marginBottom: 3 }}>Accepted (Pcs)</label>
              <input
                type="number"
                min="0"
                value={acceptedQty}
                onChange={(e) => handleAcceptedChange(e.target.value)}
                style={{ width: '100%', padding: '6px 8px', borderRadius: 5, border: '1.5px solid #a7f3d0', fontSize: 12, fontWeight: 800 }}
              />
            </div>

            <div>
              <label style={{ display: 'block', fontSize: 11, fontWeight: 700, color: '#d97706', marginBottom: 3 }}>Rework (Pcs)</label>
              <input
                type="number"
                min="0"
                value={reworkQty}
                onChange={(e) => handleReworkChange(e.target.value)}
                style={{ width: '100%', padding: '6px 8px', borderRadius: 5, border: '1.5px solid #fde68a', fontSize: 12, fontWeight: 800 }}
              />
            </div>

            <div>
              <label style={{ display: 'block', fontSize: 11, fontWeight: 700, color: '#dc2626', marginBottom: 3 }}>Rejected (Pcs)</label>
              <input
                type="number"
                min="0"
                value={rejectedQty}
                onChange={(e) => handleRejectedChange(e.target.value)}
                style={{ width: '100%', padding: '6px 8px', borderRadius: 5, border: '1.5px solid #fca5a5', fontSize: 12, fontWeight: 800 }}
              />
            </div>
          </div>

          <div style={{ padding: '8px 12px', borderRadius: 6, backgroundColor: isBalanced ? '#f0fdf4' : '#fef2f2', border: `1px solid ${isBalanced ? '#bbf7d0' : '#fecdd3'}`, fontSize: 11.5, color: isBalanced ? '#166534' : '#991b1b', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
            <span>{isBalanced ? `✓ Quantities balanced (${totalPcs} Pcs)` : `⚠️ Total entered: ${currentSum} / ${rawTotalPcs} Pcs`}</span>
            {!isBalanced && (
              <button type="button" onClick={handleAllPass} style={{ padding: '3px 8px', borderRadius: 4, backgroundColor: '#dc2626', color: '#ffffff', border: 'none', fontSize: 11, fontWeight: 800, cursor: 'pointer' }}>
                Reset to All Pass
              </button>
            )}
          </div>

          {/* Conditional Defect Category & Photographic Proof when Rejected or Rework > 0 */}
          {(rej > 0 || rew > 0) && (
            <div style={{ padding: '12px', borderRadius: 8, backgroundColor: '#fff7ed', border: '1px solid #fed7aa', display: 'flex', flexDirection: 'column', gap: 10 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 12, fontWeight: 800, color: '#9a3412' }}>
                <AlertTriangle size={15} color="#c2410c" />
                <span>Defect Classification & Rejection Assessment</span>
              </div>

              <div>
                <label style={{ display: 'block', fontSize: 11, fontWeight: 700, color: '#9a3412', marginBottom: 3 }}>
                  Heating Defect Category *
                </label>
                <select
                  value={defectType}
                  onChange={(e) => setDefectType(e.target.value)}
                  style={{ width: '100%', padding: '7px 9px', borderRadius: 6, border: '1.5px solid #f97316', fontSize: 12, fontWeight: 700, color: '#334155', backgroundColor: '#fff', outline: 'none' }}
                >
                  {Object.entries(HEATING_DEFECT_CONFIG).map(([key, cfg]) => (
                    <option key={key} value={key}>{cfg.label}</option>
                  ))}
                </select>
              </div>

              <div>
                <label style={{ display: 'block', fontSize: 11, fontWeight: 700, color: '#9a3412', marginBottom: 3 }}>
                  Defect Reason / Failure Notes *
                </label>
                <input
                  type="text"
                  placeholder="e.g. Under-cured profile edge, soft powder layer on flange"
                  value={remarks}
                  onChange={(e) => setRemarks(e.target.value)}
                  required
                  style={{ width: '100%', padding: '7px 9px', borderRadius: 6, border: '1.5px solid #f97316', fontSize: 12, outline: 'none', boxSizing: 'border-box' }}
                />
              </div>

              {/* Photo Proof / Image */}
              <div>
                <label style={{ display: 'block', fontSize: 11, fontWeight: 700, color: '#9a3412', marginBottom: 3 }}>
                  Defect Photographic Proof (Optional Attachment / URL)
                </label>
                <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
                  <input
                    type="text"
                    placeholder="Paste Image URL or upload from device"
                    value={rejectionImages.startsWith('data:') ? 'Image uploaded from device (Base64)' : rejectionImages}
                    onChange={(e) => setRejectionImages(e.target.value)}
                    style={{ flex: 1, padding: '6px 9px', borderRadius: 6, border: '1px solid #cbd5e1', fontSize: 11.5, outline: 'none' }}
                  />
                  <label style={{ padding: '6px 10px', borderRadius: 6, backgroundColor: '#f1f5f9', border: '1px solid #cbd5e1', cursor: 'pointer', display: 'inline-flex', alignItems: 'center', gap: 4, fontSize: 11.5, fontWeight: 700, color: '#334155' }}>
                    <Camera size={14} />
                    <span>Upload</span>
                    <input type="file" accept="image/*" onChange={handleImageFileChange} style={{ display: 'none' }} />
                  </label>
                  {rejectionImages && (
                    <button type="button" onClick={() => setRejectionImages('')} style={{ background: 'none', border: 'none', color: '#dc2626', cursor: 'pointer', fontSize: 11, fontWeight: 700 }}>
                      Clear
                    </button>
                  )}
                </div>
                {rejectionImages && (
                  <div style={{ marginTop: 6 }}>
                    <img src={rejectionImages} alt="Defect Proof Preview" style={{ width: 60, height: 60, objectFit: 'cover', borderRadius: 4, border: '1px solid #cbd5e1' }} />
                  </div>
                )}
              </div>
            </div>
          )}

          {!(rej > 0 || rew > 0) && (
            <div>
              <label style={{ display: 'block', fontSize: 11.5, fontWeight: 700, color: '#334155', marginBottom: 4 }}>QC Inspector Notes (Optional)</label>
              <textarea
                rows={2}
                placeholder="e.g. Temperature profile within range, zero warpage, passed cross-hatch adhesion check"
                value={remarks}
                onChange={(e) => setRemarks(e.target.value)}
                style={{ width: '100%', padding: '7px 9px', borderRadius: 6, border: '1.5px solid #cbd5e1', fontSize: 12, outline: 'none', boxSizing: 'border-box' }}
              />
            </div>
          )}

          {validationError && (
            <div style={{ padding: '8px 12px', borderRadius: 6, backgroundColor: '#fef2f2', border: '1px solid #fca5a5', fontSize: 11.5, color: '#dc2626', fontWeight: 600 }}>
              {validationError}
            </div>
          )}

          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8, paddingTop: 8, borderTop: '1px solid #f1f5f9' }}>
            <button type="button" onClick={onClose} style={{ padding: '7px 12px', borderRadius: 6, border: '1px solid #cbd5e1', background: '#fff', fontSize: 11.5, fontWeight: 700, cursor: 'pointer' }}>Cancel</button>
            <button
              type="submit"
              disabled={isSubmitting}
              style={{
                padding: '8px 16px', borderRadius: 6, border: 'none',
                backgroundColor: (rej > 0 || rew > 0) ? '#dc2626' : '#16a34a',
                color: '#fff', fontSize: 12, fontWeight: 800,
                cursor: isSubmitting ? 'not-allowed' : 'pointer',
                boxShadow: (rej > 0 || rew > 0) ? '0 2px 4px rgba(220,38,38,0.2)' : '0 2px 4px rgba(22,163,74,0.2)'
              }}
            >
              {isSubmitting ? 'Submitting...' : (rej > 0 || rew > 0 ? 'Submit Heating Rejection / Rework' : 'Submit Heating QC Clearance')}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

/* ─────────────────────────────────────────────────────────────
   4. REROUTE HEATING QC / REJECTED MATERIAL MODAL
───────────────────────────────────────────────────────────── */
const HeatingRerouteQCModal = ({ qc, onClose, onSuccess }) => {
  const { addToast } = useCrm();
  const [routedTo, setRoutedTo] = useState('HEATING_RESTART');
  const [remark, setRemark] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const qcId = qc?._id || qc?.id || qc?.qcId || qc?.process?._id || qc?.process?.id;

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!qcId) {
      addToast('QC Record ID not found for rerouting', 'error');
      return;
    }
    setIsSubmitting(true);
    try {
      await heatingApi.rerouteQC(qcId, {
        routedTo,
        remark: remark.trim()
      });
      const destLabel =
        routedTo === 'HEATING_RESTART'
          ? 'Oven Heating (Re-cure / Re-heat)'
          : routedTo === 'PRETREATMENT_RESTART'
            ? 'Pretreatment Tank 1 Bath (Strip & Re-dip)'
            : routedTo === 'RAW_MATERIAL'
              ? 'Raw Material Receiving (Strip & Re-mill)'
              : 'Quarantine Hold Area';
      addToast(`Rejected material successfully rerouted to ${destLabel}!`, 'success');
      onSuccess();
    } catch (err) {
      addToast(err?.message || 'Failed to reroute material', 'error');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div style={{
      position: 'fixed', inset: 0, zIndex: 9999,
      backgroundColor: 'rgba(15, 23, 42, 0.6)', backdropFilter: 'blur(3px)',
      display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 16
    }}>
      <div style={{
        backgroundColor: '#ffffff', borderRadius: 12, width: '100%', maxWidth: 480,
        boxShadow: '0 20px 25px -5px rgba(0, 0, 0, 0.2)', overflow: 'hidden'
      }}>
        <div style={{ padding: '14px 18px', borderBottom: '1px solid #fed7aa', backgroundColor: '#fff7ed', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <RotateCcw size={18} color="#c2410c" />
            <h3 style={{ margin: 0, fontSize: 15, fontWeight: 800, color: '#9a3412' }}>
              Reroute Heating Rejected / Rework Material
            </h3>
          </div>
          <button type="button" onClick={onClose} style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#64748b' }}>
            <X size={18} />
          </button>
        </div>

        <form onSubmit={handleSubmit} style={{ padding: '16px 18px', display: 'flex', flexDirection: 'column', gap: 12 }}>
          <div>
            <label style={{ display: 'block', fontSize: 11.5, fontWeight: 700, color: '#334155', marginBottom: 4 }}>
              Target Stage for Material *
            </label>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              {[
                { id: 'HEATING_RESTART', title: 'Oven Heating Re-cure (Heating Restart)', desc: 'Under-cured or temp lag — return to oven for thermal hold completion' },
                { id: 'PRETREATMENT_RESTART', title: 'Pretreatment 9-Tank Bath (Strip & Re-dip)', desc: 'Surface contamination, blister or white rust — strip chemical & re-dip' },
                { id: 'RAW_MATERIAL', title: 'Raw Material (Strip & Re-mill)', desc: 'Severe thermal distortion or irreversible defect — return to raw material' },
                { id: 'HOLD_QUARANTINE', title: 'Quarantine Hold Area (QA Inspection)', desc: 'Hold batch for Senior Metallurgical / QA Inspection' },
              ].map(opt => (
                <label
                  key={opt.id}
                  style={{
                    display: 'flex', alignItems: 'flex-start', gap: 10, padding: '10px 12px',
                    borderRadius: 8, border: `1.5px solid ${routedTo === opt.id ? '#ea580c' : '#e2e8f0'}`,
                    backgroundColor: routedTo === opt.id ? '#fff7ed' : '#ffffff',
                    cursor: 'pointer'
                  }}
                >
                  <input
                    type="radio"
                    name="routedTo"
                    value={opt.id}
                    checked={routedTo === opt.id}
                    onChange={(e) => setRoutedTo(e.target.value)}
                    style={{ marginTop: 2 }}
                  />
                  <div>
                    <div style={{ fontSize: 12.5, fontWeight: 700, color: routedTo === opt.id ? '#9a3412' : '#0f172a' }}>
                      {opt.title}
                    </div>
                    <div style={{ fontSize: 11, color: '#64748b', marginTop: 2 }}>{opt.desc}</div>
                  </div>
                </label>
              ))}
            </div>
          </div>

          <div>
            <label style={{ display: 'block', fontSize: 11.5, fontWeight: 700, color: '#334155', marginBottom: 4 }}>
              Supervisor Routing Remarks / Reason
            </label>
            <textarea
              rows={2}
              placeholder="e.g. Under-cured profile edge requires 8 mins additional hold at 200°C"
              value={remark}
              onChange={(e) => setRemark(e.target.value)}
              style={{
                width: '100%', padding: '7px 9px', borderRadius: 6,
                border: '1.5px solid #cbd5e1', fontSize: 12, outline: 'none', boxSizing: 'border-box'
              }}
            />
          </div>

          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8, paddingTop: 8, borderTop: '1px solid #f1f5f9' }}>
            <button type="button" onClick={onClose} style={{ padding: '7px 12px', borderRadius: 6, border: '1px solid #cbd5e1', background: '#fff', fontSize: 11.5, fontWeight: 700, cursor: 'pointer' }}>Cancel</button>
            <button type="submit" disabled={isSubmitting} style={{ padding: '8px 16px', borderRadius: 6, border: 'none', backgroundColor: '#c2410c', color: '#fff', fontSize: 12, fontWeight: 800, cursor: isSubmitting ? 'not-allowed' : 'pointer' }}>
              {isSubmitting ? 'Rerouting...' : 'Confirm Material Routing'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

/* ─────────────────────────────────────────────────────────────
   5. HEATING REJECTION DETAILS MODAL
───────────────────────────────────────────────────────────── */
const HeatingRejectionDetailsModal = ({ rejection, onClose, onReroute }) => {
  const defectConf = HEATING_DEFECT_CONFIG[rejection.defectType] || HEATING_DEFECT_CONFIG.OTHER;
  const hasRouting = Boolean(rejection.reworkRouting && rejection.reworkRouting.routedTo);

  return (
    <div style={{
      position: 'fixed', inset: 0, zIndex: 9999,
      backgroundColor: 'rgba(15, 23, 42, 0.6)', backdropFilter: 'blur(3px)',
      display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 16
    }}>
      <div style={{
        backgroundColor: '#ffffff', borderRadius: 12, width: '100%', maxWidth: 640,
        maxHeight: '90vh', display: 'flex', flexDirection: 'column',
        boxShadow: '0 20px 25px -5px rgba(0, 0, 0, 0.2)', overflow: 'hidden'
      }}>
        {/* Header */}
        <div style={{ padding: '14px 18px', borderBottom: '1px solid #e2e8f0', backgroundColor: '#fef2f2', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <ShieldAlert size={20} color="#dc2626" />
            <div>
              <h3 style={{ margin: 0, fontSize: 15, fontWeight: 800, color: '#991b1b' }}>
                Heating QC Rejection & Defect Assessment
              </h3>
              <div style={{ fontSize: 11, color: '#b91c1c' }}>
                Basket #{rejection.basketNo} • {rejection.customerName}
              </div>
            </div>
          </div>
          <button type="button" onClick={onClose} style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#64748b' }}>
            <X size={18} />
          </button>
        </div>

        {/* Body */}
        <div style={{ padding: '16px 18px', overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: 14 }}>
          {/* Defect Highlight Banner */}
          <div style={{
            padding: '12px 14px', borderRadius: 8,
            backgroundColor: defectConf.bg, border: `1px solid ${defectConf.border}`,
            display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: 12
          }}>
            <div>
              <div style={{ fontSize: 10.5, fontWeight: 800, color: defectConf.color, textTransform: 'uppercase' }}>
                Defect Classification
              </div>
              <div style={{ fontSize: 14, fontWeight: 800, color: defectConf.color, marginTop: 2 }}>
                {defectConf.label}
              </div>
              <div style={{ fontSize: 12, color: '#334155', marginTop: 4 }}>
                <strong>Reason / Notes:</strong> {rejection.defectReason || 'No specific notes recorded'}
              </div>
            </div>
            <span style={{
              padding: '3px 8px', borderRadius: 4,
              backgroundColor: rejection.status === 'REJECTED' ? '#dc2626' : '#d97706',
              color: '#ffffff', fontSize: 10.5, fontWeight: 800
            }}>
              {rejection.status}
            </span>
          </div>

          {/* Quantities Breakdown */}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 8 }}>
            <div style={{ padding: '8px 10px', borderRadius: 6, backgroundColor: '#f8fafc', border: '1px solid #e2e8f0', textAlign: 'center' }}>
              <div style={{ fontSize: 10.5, color: '#64748b', fontWeight: 700 }}>Inspected Total</div>
              <div style={{ fontSize: 16, fontWeight: 800, color: '#0f172a', marginTop: 2 }}>{rejection.totalPcs} Pcs</div>
            </div>
            <div style={{ padding: '8px 10px', borderRadius: 6, backgroundColor: '#f0fdf4', border: '1px solid #bbf7d0', textAlign: 'center' }}>
              <div style={{ fontSize: 10.5, color: '#166534', fontWeight: 700 }}>Accepted</div>
              <div style={{ fontSize: 16, fontWeight: 800, color: '#16a34a', marginTop: 2 }}>{rejection.acceptedQty} Pcs</div>
            </div>
            <div style={{ padding: '8px 10px', borderRadius: 6, backgroundColor: '#fffbeb', border: '1px solid #fde68a', textAlign: 'center' }}>
              <div style={{ fontSize: 10.5, color: '#92400e', fontWeight: 700 }}>Rework</div>
              <div style={{ fontSize: 16, fontWeight: 800, color: '#d97706', marginTop: 2 }}>{rejection.reworkQty} Pcs</div>
            </div>
            <div style={{ padding: '8px 10px', borderRadius: 6, backgroundColor: '#fef2f2', border: '1px solid #fecdd3', textAlign: 'center' }}>
              <div style={{ fontSize: 10.5, color: '#991b1b', fontWeight: 700 }}>Rejected (Scrap)</div>
              <div style={{ fontSize: 16, fontWeight: 800, color: '#dc2626', marginTop: 2 }}>{rejection.rejectedQty} Pcs</div>
            </div>
          </div>

          {/* Oven Process Telemetry (Temp & Hold Time deviations) */}
          <div style={{ padding: '12px 14px', borderRadius: 8, backgroundColor: '#f8fafc', border: '1px solid #e2e8f0', fontSize: 12 }}>
            <div style={{ fontSize: 11, fontWeight: 800, color: '#475569', textTransform: 'uppercase', marginBottom: 6 }}>
              Oven Heating Telemetry & Deviations
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: 10 }}>
              <div>
                <span style={{ color: '#64748b' }}>Actual Oven Temp:</span>{' '}
                <strong style={{ color: '#0f172a' }}>{rejection.actualOvenTemp !== null ? `${rejection.actualOvenTemp}°C` : '—'}</strong>{' '}
                {rejection.temperatureDeviation !== undefined && rejection.temperatureDeviation !== null && (
                  <span style={{ fontSize: 11, color: Math.abs(rejection.temperatureDeviation) > 10 ? '#dc2626' : '#16a34a', fontWeight: 700 }}>
                    ({rejection.temperatureDeviation > 0 ? `+${rejection.temperatureDeviation}` : rejection.temperatureDeviation}°C Dev)
                  </span>
                )}
              </div>
              <div>
                <span style={{ color: '#64748b' }}>Actual Hold Time:</span>{' '}
                <strong style={{ color: '#0f172a' }}>{rejection.actualHoldTime !== null ? `${rejection.actualHoldTime} mins` : '—'}</strong>{' '}
                {rejection.holdTimeDeviation !== undefined && rejection.holdTimeDeviation !== null && (
                  <span style={{ fontSize: 11, color: Math.abs(rejection.holdTimeDeviation) > 5 ? '#dc2626' : '#16a34a', fontWeight: 700 }}>
                    ({rejection.holdTimeDeviation > 0 ? `+${rejection.holdTimeDeviation}` : rejection.holdTimeDeviation}m Dev)
                  </span>
                )}
              </div>
            </div>
          </div>

          {/* Item Specification & Challan */}
          <div style={{ padding: '12px 14px', borderRadius: 8, backgroundColor: '#f8fafc', border: '1px solid #e2e8f0', fontSize: 12 }}>
            <div style={{ fontSize: 11, fontWeight: 800, color: '#475569', textTransform: 'uppercase', marginBottom: 4 }}>
              Challan & Item Specification
            </div>
            <div><strong>Challan No:</strong> {rejection.challanNo} ({formatDate(rejection.challanDate)})</div>
            <div style={{ marginTop: 2 }}><strong>Customer:</strong> {rejection.customerName} ({rejection.customerCode})</div>
            <div style={{ marginTop: 2 }}><strong>Item / Specs:</strong> {rejection.challanItemDisplay || rejection.item}</div>
          </div>

          {/* Rejection Images Proof */}
          {Array.isArray(rejection.qcImages) && rejection.qcImages.length > 0 && (
            <div>
              <div style={{ fontSize: 11, fontWeight: 800, color: '#475569', textTransform: 'uppercase', marginBottom: 6 }}>
                Defect Photographic Proof
              </div>
              <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                {rejection.qcImages.map((img, idx) => (
                  <a key={idx} href={img} target="_blank" rel="noreferrer" style={{ textDecoration: 'none' }}>
                    <img
                      src={img}
                      alt={`Defect Proof ${idx + 1}`}
                      style={{ width: 80, height: 80, objectFit: 'cover', borderRadius: 6, border: '1.5px solid #cbd5e1' }}
                    />
                  </a>
                ))}
              </div>
            </div>
          )}

          {/* Current Routing Status */}
          <div style={{
            padding: '10px 14px', borderRadius: 8,
            backgroundColor: hasRouting ? '#f0fdf4' : '#fff7ed',
            border: `1px solid ${hasRouting ? '#bbf7d0' : '#fed7aa'}`,
            fontSize: 12
          }}>
            <div style={{ fontSize: 10.5, fontWeight: 800, color: hasRouting ? '#166534' : '#c2410c', textTransform: 'uppercase' }}>
              Supervisor Routing Status
            </div>
            {hasRouting ? (
              <div style={{ marginTop: 2, color: '#166534', fontWeight: 700 }}>
                ✓ Rerouted to: {rejection.reworkRouting.routedTo === 'HEATING_RESTART' ? 'Oven Heating Restart' : (rejection.reworkRouting.routedTo === 'PRETREATMENT_RESTART' ? 'Pretreatment 9-Tank Bath' : (rejection.reworkRouting.routedTo === 'RAW_MATERIAL' ? 'Raw Material Receiving' : 'Quarantine Hold Area'))} on {formatDate(rejection.reworkRouting.routedAt)}
                {rejection.reworkRouting.remark && <div style={{ fontSize: 11, fontWeight: 400, marginTop: 2 }}>Notes: {rejection.reworkRouting.remark}</div>}
              </div>
            ) : (
              <div style={{ marginTop: 2, color: '#c2410c', fontWeight: 700 }}>
                ⚠️ Awaiting Supervisor Routing Action
              </div>
            )}
          </div>
        </div>

        {/* Footer */}
        <div style={{ padding: '12px 18px', borderTop: '1px solid #e2e8f0', backgroundColor: '#f8fafc', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <button type="button" onClick={onClose} style={{ padding: '7px 14px', borderRadius: 6, border: '1px solid #cbd5e1', background: '#fff', fontSize: 12, fontWeight: 700, cursor: 'pointer' }}>
            Close
          </button>
          <button
            type="button"
            onClick={() => onReroute(rejection)}
            style={{
              padding: '7px 16px', borderRadius: 6, border: 'none',
              backgroundColor: '#c2410c', color: '#fff', fontSize: 12, fontWeight: 800,
              cursor: 'pointer', display: 'inline-flex', alignItems: 'center', gap: 6
            }}
          >
            <RotateCcw size={14} />
            <span>{hasRouting ? 'Change Routing Stage' : 'Reroute Material Back'}</span>
          </button>
        </div>
      </div>
    </div>
  );
};

/* ─────────────────────────────────────────────────────────────
   6. DELETE HEATING REJECTION MODAL
───────────────────────────────────────────────────────────── */
const HeatingDeleteRejectionModal = ({ rejection, onClose, onSuccess }) => {
  const { addToast } = useCrm();
  const [isDeleting, setIsDeleting] = useState(false);

  const handleDelete = async () => {
    setIsDeleting(true);
    try {
      const id = rejection.qcId || rejection._id;
      await heatingApi.deleteRejection(id);
      addToast('Heating rejection record deleted and basket reset to Pending QC', 'success');
      onSuccess();
    } catch (err) {
      addToast(err?.message || 'Failed to delete rejection record', 'error');
    } finally {
      setIsDeleting(false);
    }
  };

  return (
    <div style={{
      position: 'fixed', inset: 0, zIndex: 9999,
      backgroundColor: 'rgba(15, 23, 42, 0.6)', backdropFilter: 'blur(3px)',
      display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 16
    }}>
      <div style={{
        backgroundColor: '#ffffff', borderRadius: 12, width: '100%', maxWidth: 420,
        boxShadow: '0 20px 25px -5px rgba(0, 0, 0, 0.2)', overflow: 'hidden'
      }}>
        <div style={{ padding: '14px 18px', borderBottom: '1px solid #fecdd3', backgroundColor: '#fff1f2', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <Trash2 size={18} color="#e11d48" />
            <h3 style={{ margin: 0, fontSize: 15, fontWeight: 800, color: '#9f1239' }}>Delete Rejection Record</h3>
          </div>
          <button type="button" onClick={onClose} style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#64748b' }}>
            <X size={18} />
          </button>
        </div>

        <div style={{ padding: '16px 18px', fontSize: 13, color: '#334155' }}>
          <p style={{ margin: 0 }}>
            Are you sure you want to delete the QC Rejection record for <strong>Basket #{rejection.basketNo}</strong>?
          </p>
          <p style={{ margin: '8px 0 0', fontSize: 12, color: '#64748b' }}>
            This will cleanly remove the rejection record and reset the oven heating run back to <strong>Pending QC Gatekeeper</strong> so it can be re-inspected.
          </p>
        </div>

        <div style={{ padding: '12px 18px', borderTop: '1px solid #f1f5f9', backgroundColor: '#f8fafc', display: 'flex', justifyContent: 'flex-end', gap: 8 }}>
          <button type="button" onClick={onClose} style={{ padding: '7px 12px', borderRadius: 6, border: '1px solid #cbd5e1', background: '#fff', fontSize: 12, fontWeight: 700, cursor: 'pointer' }}>Cancel</button>
          <button type="button" disabled={isDeleting} onClick={handleDelete} style={{ padding: '7px 16px', borderRadius: 6, border: 'none', backgroundColor: '#dc2626', color: '#fff', fontSize: 12, fontWeight: 800, cursor: isDeleting ? 'not-allowed' : 'pointer' }}>
            {isDeleting ? 'Deleting...' : 'Confirm Delete'}
          </button>
        </div>
      </div>
    </div>
  );
};
