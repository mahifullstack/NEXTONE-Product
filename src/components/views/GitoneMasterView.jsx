import React, { useState, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { 
  FileSpreadsheet, 
  Search, 
  Download, 
  Filter, 
  Calendar, 
  CheckCircle2, 
  Clock, 
  AlertTriangle,
  RotateCcw
} from 'lucide-react';
import { GITONE_MASTER_TASKS, DOER_LIST } from '../../data/mockTasks.js';

export const GitoneMasterView = () => {
  const navigate = useNavigate();
  const [tasks, setTasks] = useState(GITONE_MASTER_TASKS);
  const [searchQuery, setSearchQuery] = useState('');
  const [deptFilter, setDeptFilter] = useState('All');
  const [freqFilter, setFreqFilter] = useState('All');
  const [statusFilter, setStatusFilter] = useState('All');

  // Filter lists
  const departments = ['All', 'Drawing and Site', 'Production', 'Logistics', 'Dispatch', 'Procurement', 'Administration'];
  const frequencies = ['All', 'O', 'D', 'W', 'M'];
  const statuses = ['All', 'Done', 'Revise', 'Pending'];

  // Filtered rows
  const filteredTasks = useMemo(() => {
    return tasks.filter(t => {
      const matchSearch = t.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
                          t.task.toLowerCase().includes(searchQuery.toLowerCase()) ||
                          t.email.toLowerCase().includes(searchQuery.toLowerCase()) ||
                          t.taskId.includes(searchQuery);
      const matchDept = deptFilter === 'All' || t.department === deptFilter;
      const matchFreq = freqFilter === 'All' || t.freq === freqFilter;
      const matchStatus = statusFilter === 'All' || t.status === statusFilter;
      return matchSearch && matchDept && matchFreq && matchStatus;
    });
  }, [tasks, searchQuery, deptFilter, freqFilter, statusFilter]);

  // Handle CSV export
  const handleExportCSV = () => {
    const headers = ['Name', 'Email', 'Department', 'Task ID', 'Freq', 'Task', 'Planned', 'Actual', 'Status', 'Remark'];
    const rows = filteredTasks.map(t => [
      `"${t.name}"`,
      `"${t.email}"`,
      `"${t.department}"`,
      t.taskId,
      t.freq,
      `"${t.task.replace(/"/g, '""')}"`,
      t.plannedDate,
      t.actualDate,
      t.status,
      `"${(t.remark || '').replace(/"/g, '""')}"`
    ]);

    const csvContent = 'data:text/csv;charset=utf-8,' + [headers.join(','), ...rows.map(r => r.join(','))].join('\n');
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement('a');
    link.setAttribute('href', encodedUri);
    link.setAttribute('download', `GITONE_Master_Tasks_${new Date().toISOString().slice(0, 10)}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div style={{ background: '#f8fafc', minHeight: 'calc(100vh - 75px)', display: 'flex', flexDirection: 'column' }}>

      {/* ── Top Sheet Bar ── */}
      <div style={{
        background: '#ffffff',
        borderBottom: '1px solid #e2e8f0',
        padding: '12px 24px',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between'
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          <div style={{
            width: 38, height: 38, borderRadius: 8,
            background: '#eff6ff', color: '#1d4ed8',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            border: '1.5px solid #bfdbfe'
          }}>
            <FileSpreadsheet size={20} />
          </div>
          <div>
            <h1 style={{ margin: 0, fontSize: 17, fontWeight: 800, color: '#0f172a' }}>
              GITONE V1.0 — Master Task Register
            </h1>
            <p style={{ margin: '2px 0 0', fontSize: 11.5, color: '#64748b' }}>
              Full chronological task register tracking Planned vs Actual delivery across departments
            </p>
          </div>
        </div>

        <button
          onClick={handleExportCSV}
          style={{
            background: '#ffffff',
            color: '#0f172a',
            border: '1px solid #cbd5e1',
            padding: '7px 14px',
            borderRadius: 6,
            fontSize: 12.5,
            fontWeight: 600,
            cursor: 'pointer',
            display: 'flex',
            alignItems: 'center',
            gap: 6
          }}
        >
          <Download size={14} />
          <span>Export CSV</span>
        </button>
      </div>

      {/* ── Filters Bar ── */}
      <div style={{
        background: '#ffffff',
        borderBottom: '1px solid #e2e8f0',
        padding: '10px 24px',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        flexWrap: 'wrap',
        gap: 12
      }}>
        {/* Search */}
        <div style={{ position: 'relative', width: 280 }}>
          <Search size={14} style={{ position: 'absolute', left: 10, top: 9, color: '#94a3b8' }} />
          <input
            type="text"
            placeholder="Search task, name, ID..."
            value={searchQuery}
            onChange={e => setSearchQuery(e.target.value)}
            style={{
              width: '100%',
              padding: '6px 12px 6px 32px',
              borderRadius: 6,
              border: '1px solid #cbd5e1',
              fontSize: 12.5,
              outline: 'none'
            }}
          />
        </div>

        {/* Filter Dropdowns */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 12, flexWrap: 'wrap' }}>
          {/* Dept */}
          <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
            <span style={{ fontSize: 12, color: '#64748b', fontWeight: 600 }}>Dept:</span>
            <select
              value={deptFilter}
              onChange={e => setDeptFilter(e.target.value)}
              style={{ padding: '5px 8px', borderRadius: 6, border: '1px solid #cbd5e1', fontSize: 12 }}
            >
              {departments.map(d => <option key={d} value={d}>{d}</option>)}
            </select>
          </div>

          {/* Freq */}
          <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
            <span style={{ fontSize: 12, color: '#64748b', fontWeight: 600 }}>Freq:</span>
            <select
              value={freqFilter}
              onChange={e => setFreqFilter(e.target.value)}
              style={{ padding: '5px 8px', borderRadius: 6, border: '1px solid #cbd5e1', fontSize: 12 }}
            >
              {frequencies.map(f => (
                <option key={f} value={f}>
                  {f === 'All' ? 'All Frequencies' : f === 'D' ? 'D (Daily)' : f === 'W' ? 'W (Weekly)' : f === 'M' ? 'M (Monthly)' : 'O (Once)'}
                </option>
              ))}
            </select>
          </div>

          {/* Status */}
          <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
            <span style={{ fontSize: 12, color: '#64748b', fontWeight: 600 }}>Status:</span>
            <select
              value={statusFilter}
              onChange={e => setStatusFilter(e.target.value)}
              style={{ padding: '5px 8px', borderRadius: 6, border: '1px solid #cbd5e1', fontSize: 12 }}
            >
              {statuses.map(s => <option key={s} value={s}>{s}</option>)}
            </select>
          </div>
        </div>
      </div>

      {/* ── Google Sheet Master Table (Matches Screenshot 4 & 5) ── */}
      <div style={{ flex: 1, padding: '16px 24px', overflowX: 'auto' }}>
        <div style={{
          background: '#ffffff',
          borderRadius: 8,
          border: '1.5px solid #cbd5e1',
          overflow: 'hidden',
          boxShadow: '0 2px 6px rgba(0,0,0,0.03)'
        }}>
          <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', fontSize: 13 }}>
            <thead>
              {/* Lavender / Purple Header Row matching Google Sheet Tab 'Master' in Screenshot 4 & 5 */}
              <tr style={{ background: '#7c3aed', color: '#ffffff', borderBottom: '2px solid #6d28d9' }}>
                <th style={{ padding: '12px 14px', fontWeight: 700, width: '12%', borderRight: '1px solid rgba(255,255,255,0.25)' }}>
                  Name ▼
                </th>
                <th style={{ padding: '12px 14px', fontWeight: 700, width: '16%', borderRight: '1px solid rgba(255,255,255,0.25)' }}>
                  Email ▼
                </th>
                <th style={{ padding: '12px 14px', fontWeight: 700, width: '12%', borderRight: '1px solid rgba(255,255,255,0.25)' }}>
                  Department ▼
                </th>
                <th style={{ padding: '12px 10px', fontWeight: 700, width: '7%', textAlign: 'center', borderRight: '1px solid rgba(255,255,255,0.25)' }}>
                  Task ID ▼
                </th>
                <th style={{ padding: '12px 10px', fontWeight: 700, width: '5%', textAlign: 'center', borderRight: '1px solid rgba(255,255,255,0.25)' }}>
                  Freq ▼
                </th>
                <th style={{ padding: '12px 14px', fontWeight: 700, width: '22%', borderRight: '1px solid rgba(255,255,255,0.25)' }}>
                  Task ▼
                </th>
                <th style={{ padding: '12px 12px', fontWeight: 700, width: '8%', borderRight: '1px solid rgba(255,255,255,0.25)' }}>
                  Planned ▼
                </th>
                <th style={{ padding: '12px 12px', fontWeight: 700, width: '8%', borderRight: '1px solid rgba(255,255,255,0.25)' }}>
                  Actual ▼
                </th>
                <th style={{ padding: '12px 10px', fontWeight: 700, width: '8%', textAlign: 'center', borderRight: '1px solid rgba(255,255,255,0.25)' }}>
                  Status ▼
                </th>
                <th style={{ padding: '12px 14px', fontWeight: 700, width: '12%' }}>
                  Remark ▼
                </th>
              </tr>
            </thead>
            <tbody>
              {filteredTasks.length === 0 ? (
                <tr>
                  <td colSpan={10} style={{ padding: '36px', textAlign: 'center', color: '#94a3b8' }}>
                    No tasks found in master sheet.
                  </td>
                </tr>
              ) : (
                filteredTasks.map((row, idx) => {
                  const isDone = row.status === 'Done';
                  const isRevise = row.status === 'Revise';
                  const isHighlightYellow = row.freq === 'O' && idx === 6; // Matching Screenshot 4 row highlighting

                  return (
                    <tr
                      key={row.id || idx}
                      style={{
                        borderBottom: '1px solid #e2e8f0',
                        background: isHighlightYellow ? '#fef9c3' : idx % 2 === 0 ? '#ffffff' : '#fafafa',
                        transition: 'background 0.1s'
                      }}
                    >
                      {/* Name */}
                      <td style={{ padding: '10px 14px', fontWeight: 600, color: '#1e293b', borderRight: '1px solid #f1f5f9' }}>
                        {row.name}
                      </td>

                      {/* Email */}
                      <td style={{ padding: '10px 14px', color: '#475569', fontSize: 12, borderRight: '1px solid #f1f5f9' }}>
                        {row.email}
                      </td>

                      {/* Department */}
                      <td style={{ padding: '10px 14px', color: '#64748b', fontSize: 12, borderRight: '1px solid #f1f5f9' }}>
                        {row.department}
                      </td>

                      {/* Task ID */}
                      <td style={{ padding: '10px 10px', textAlign: 'center', fontWeight: 700, color: '#334155', borderRight: '1px solid #f1f5f9' }}>
                        {row.taskId}
                      </td>

                      {/* Freq Badge */}
                      <td style={{ padding: '10px 10px', textAlign: 'center', borderRight: '1px solid #f1f5f9' }}>
                        <span style={{
                          display: 'inline-block',
                          padding: '2px 7px',
                          borderRadius: 4,
                          fontSize: 11,
                          fontWeight: 700,
                          background: row.freq === 'D' ? '#e0f2fe' : row.freq === 'W' ? '#f0fdf4' : row.freq === 'M' ? '#fef3c7' : '#f3e8ff',
                          color: row.freq === 'D' ? '#0369a1' : row.freq === 'W' ? '#166534' : row.freq === 'M' ? '#b45309' : '#6b21a8'
                        }}>
                          {row.freq}
                        </span>
                      </td>

                      {/* Task Description */}
                      <td style={{ padding: '10px 14px', color: '#0f172a', fontWeight: 500, borderRight: '1px solid #f1f5f9' }}>
                        {row.task}
                      </td>

                      {/* Planned Date */}
                      <td style={{ padding: '10px 12px', color: '#475569', fontSize: 12, borderRight: '1px solid #f1f5f9' }}>
                        {row.plannedDate}
                      </td>

                      {/* Actual Date */}
                      <td style={{
                        padding: '10px 12px',
                        color: row.actualDate ? '#1e293b' : '#94a3b8',
                        fontSize: 12,
                        borderRight: '1px solid #f1f5f9'
                      }}>
                        {row.actualDate || '—'}
                      </td>

                      {/* Status */}
                      <td style={{ padding: '10px 10px', textAlign: 'center', borderRight: '1px solid #f1f5f9' }}>
                        <span style={{
                          display: 'inline-block',
                          padding: '3px 8px',
                          borderRadius: 4,
                          fontSize: 11,
                          fontWeight: 700,
                          background: isDone ? '#dcfce7' : isRevise ? '#fef08a' : '#f1f5f9',
                          color: isDone ? '#166534' : isRevise ? '#854d0e' : '#475569',
                          border: isDone ? '1px solid #bbf7d0' : isRevise ? '1px solid #fde047' : '1px solid #e2e8f0'
                        }}>
                          {row.status}
                        </span>
                      </td>

                      {/* Remark */}
                      <td style={{ padding: '10px 14px', color: '#64748b', fontSize: 12 }}>
                        {row.remark || '—'}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* ── Bottom Sheet Tab Bar (Matches Bottom Tabs in Screenshot 3, 4, 5) ── */}
      <div style={{
        background: '#ffffff',
        borderTop: '1px solid #e2e8f0',
        padding: '6px 20px',
        display: 'flex',
        alignItems: 'center',
        gap: 6,
        fontSize: 12.5,
        fontWeight: 600
      }}>
        <button
          onClick={() => navigate('/tasks/doer-list')}
          style={{ padding: '6px 14px', border: 'none', borderRadius: 4, background: 'transparent', color: '#64748b', cursor: 'pointer' }}
        >
          Doer List
        </button>

        <button
          onClick={() => navigate('/tasks/task-list')}
          style={{ padding: '6px 14px', border: 'none', borderRadius: 4, background: 'transparent', color: '#64748b', cursor: 'pointer' }}
        >
          Task List
        </button>

        <button
          style={{
            padding: '6px 14px',
            border: 'none',
            borderRadius: 4,
            background: '#f3e8ff',
            color: '#6b21a8',
            fontWeight: 700,
            borderBottom: '2px solid #7c3aed'
          }}
        >
          Master
        </button>

        <button
          onClick={() => navigate('/tasks/doer-score')}
          style={{ padding: '6px 14px', border: 'none', borderRadius: 4, background: 'transparent', color: '#64748b', cursor: 'pointer' }}
        >
          Score
        </button>

        <button
          onClick={() => navigate('/tasks/holidays')}
          style={{ padding: '6px 14px', border: 'none', borderRadius: 4, background: 'transparent', color: '#64748b', cursor: 'pointer' }}
        >
          Holiday List
        </button>
      </div>

    </div>
  );
};
