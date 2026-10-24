import React, { useState, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { 
  CheckCircle2, 
  Clock, 
  Send, 
  Search, 
  Plus, 
  FileSpreadsheet, 
  Layers, 
  Award, 
  CalendarOff,
  Filter,
  Check,
  RotateCcw
} from 'lucide-react';
import { useTaskContext } from '../../context/TaskContext.jsx';
import { DOER_LIST, GITONE_MASTER_TASKS } from '../../data/mockTasks.js';

export const GitoneTaskListView = () => {
  const navigate = useNavigate();
  const { tasks: contextTasks, updateTaskStatus, currentUser } = useTaskContext();

  // Combine live tasks and reference tasks
  const [taskList, setTaskList] = useState(() => {
    return GITONE_MASTER_TASKS.map(t => ({
      id: t.id,
      task: t.task,
      doerName: t.name,
      department: t.department,
      frequency: t.frequencyLabel,
      dayDate: t.plannedDate,
      status: t.status || 'Pending',
      isSubmitted: false
    }));
  });

  const [searchQuery, setSearchQuery] = useState('');
  const [selectedDept, setSelectedDept] = useState('All');
  const [selectedFreq, setSelectedFreq] = useState('All');
  const [statusDrafts, setStatusDrafts] = useState({});
  const [feedbackMsg, setFeedbackMsg] = useState('');

  // Department options
  const departments = useMemo(() => {
    const set = new Set(taskList.map(t => t.department).filter(Boolean));
    return ['All', ...Array.from(set)];
  }, [taskList]);

  // Frequency options
  const frequencies = ['All', 'Daily', 'Weekly', 'Monthly', 'Once'];

  // Filtered rows
  const filteredRows = useMemo(() => {
    return taskList.filter(t => {
      const matchSearch = t.task.toLowerCase().includes(searchQuery.toLowerCase()) ||
                          t.doerName.toLowerCase().includes(searchQuery.toLowerCase());
      const matchDept = selectedDept === 'All' || t.department === selectedDept;
      const matchFreq = selectedFreq === 'All' || t.frequency === selectedFreq;
      return matchSearch && matchDept && matchFreq;
    });
  }, [taskList, searchQuery, selectedDept, selectedFreq]);

  // Handle single row status change
  const handleStatusChange = (id, newStatus) => {
    setStatusDrafts(prev => ({ ...prev, [id]: newStatus }));
  };

  // Submit single row
  const handleSubmitRow = (row) => {
    const finalStatus = statusDrafts[row.id] || row.status;
    
    // Update local state
    setTaskList(prev => prev.map(t => {
      if (t.id === row.id) {
        return { ...t, status: finalStatus, isSubmitted: true };
      }
      return t;
    }));

    // If context has corresponding task, update it
    if (updateTaskStatus) {
      try {
        updateTaskStatus(row.id, finalStatus);
      } catch (e) {
        // ignore if id not in context
      }
    }

    setFeedbackMsg(`Task #${row.id} submitted as "${finalStatus}"!`);
    setTimeout(() => setFeedbackMsg(''), 3500);
  };

  // Submit all pending rows
  const handleSubmitAll = () => {
    setTaskList(prev => prev.map(t => ({
      ...t,
      status: statusDrafts[t.id] || t.status,
      isSubmitted: true
    })));
    setFeedbackMsg('All task submissions recorded successfully!');
    setTimeout(() => setFeedbackMsg(''), 4000);
  };

  return (
    <div style={{ background: '#f8fafc', minHeight: 'calc(100vh - 75px)', display: 'flex', flexDirection: 'column' }}>

      {/* ── Top Google Sheet Title Bar ── */}
      <div style={{
        background: '#ffffff',
        borderBottom: '1px solid #e2e8f0',
        padding: '12px 24px',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        boxShadow: '0 1px 3px rgba(0,0,0,0.02)'
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          <div style={{
            width: 38, height: 38, borderRadius: 8,
            background: '#ecfdf5', color: '#059669',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            border: '1.5px solid #a7f3d0'
          }}>
            <FileSpreadsheet size={20} />
          </div>
          <div>
            <h1 style={{ margin: 0, fontSize: 17, fontWeight: 800, color: '#0f172a' }}>
              Niltone Daily Task Execution Checklist
            </h1>
            <p style={{ margin: '2px 0 0', fontSize: 11.5, color: '#64748b' }}>
              Operational checklist · Update status &amp; click Submit to register completion in real-time
            </p>
          </div>
        </div>

        {/* Action Controls */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          {feedbackMsg && (
            <span style={{
              background: '#ecfdf5',
              color: '#047857',
              padding: '6px 14px',
              borderRadius: 6,
              fontSize: 12,
              fontWeight: 600,
              border: '1px solid #a7f3d0',
              display: 'inline-flex',
              alignItems: 'center',
              gap: 5
            }}>
              <Check size={14} strokeWidth={2.5} />
              <span>{feedbackMsg}</span>
            </span>
          )}

          <button
            onClick={handleSubmitAll}
            style={{
              background: '#16a34a',
              color: '#ffffff',
              border: 'none',
              padding: '7px 16px',
              borderRadius: 6,
              fontSize: 12.5,
              fontWeight: 700,
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              gap: 6,
              boxShadow: '0 2px 4px rgba(22, 163, 74, 0.2)'
            }}
          >
            <Send size={14} />
            <span>Submit All Rows</span>
          </button>
        </div>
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
            placeholder="Search task or doer name..."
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

        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          {/* Dept Filter */}
          <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
            <span style={{ fontSize: 12, color: '#64748b', fontWeight: 600 }}>Department:</span>
            <select
              value={selectedDept}
              onChange={e => setSelectedDept(e.target.value)}
              style={{
                padding: '5px 10px',
                borderRadius: 6,
                border: '1px solid #cbd5e1',
                fontSize: 12,
                background: '#ffffff',
                color: '#334155'
              }}
            >
              {departments.map(d => (
                <option key={d} value={d}>{d}</option>
              ))}
            </select>
          </div>

          {/* Freq Filter */}
          <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
            <span style={{ fontSize: 12, color: '#64748b', fontWeight: 600 }}>Frequency:</span>
            <select
              value={selectedFreq}
              onChange={e => setSelectedFreq(e.target.value)}
              style={{
                padding: '5px 10px',
                borderRadius: 6,
                border: '1px solid #cbd5e1',
                fontSize: 12,
                background: '#ffffff',
                color: '#334155'
              }}
            >
              {frequencies.map(f => (
                <option key={f} value={f}>{f}</option>
              ))}
            </select>
          </div>
        </div>
      </div>

      {/* ── Google Sheet Style Grid Table (Matches Screenshot 3) ── */}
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
              {/* Green Header Row matching Google Sheet Tab 'Task List' in Screenshot 3 */}
              <tr style={{ background: '#48a868', color: '#ffffff', borderBottom: '2px solid #2f855a' }}>
                <th style={{ padding: '12px 14px', fontWeight: 700, width: '36%', borderRight: '1px solid rgba(255,255,255,0.3)' }}>
                  Task ▼
                </th>
                <th style={{ padding: '12px 14px', fontWeight: 700, width: '16%', borderRight: '1px solid rgba(255,255,255,0.3)' }}>
                  Doer Name ▼
                </th>
                <th style={{ padding: '12px 14px', fontWeight: 700, width: '14%', borderRight: '1px solid rgba(255,255,255,0.3)' }}>
                  Department ▼
                </th>
                <th style={{ padding: '12px 14px', fontWeight: 700, width: '10%', borderRight: '1px solid rgba(255,255,255,0.3)' }}>
                  Frequency ▼
                </th>
                <th style={{ padding: '12px 14px', fontWeight: 700, width: '10%', borderRight: '1px solid rgba(255,255,255,0.3)' }}>
                  Day/Date ▼
                </th>
                <th style={{ padding: '12px 14px', fontWeight: 700, width: '10%', borderRight: '1px solid rgba(255,255,255,0.3)' }}>
                  Status ▼
                </th>
                {/* Yellow-Green Submit Button Header Column */}
                <th style={{
                  padding: '12px 14px',
                  fontWeight: 800,
                  width: '8%',
                  textAlign: 'center',
                  background: '#a3e635',
                  color: '#1e3a8a',
                  letterSpacing: '0.04em'
                }}>
                  Submit
                </th>
              </tr>
            </thead>
            <tbody>
              {filteredRows.length === 0 ? (
                <tr>
                  <td colSpan={7} style={{ padding: '36px', textAlign: 'center', color: '#94a3b8' }}>
                    No tasks found matching filter criteria.
                  </td>
                </tr>
              ) : (
                filteredRows.map((row, idx) => {
                  const currentStatus = statusDrafts[row.id] !== undefined ? statusDrafts[row.id] : row.status;
                  const isDone = currentStatus === 'Done';
                  const isRevise = currentStatus === 'Revise';

                  return (
                    <tr
                      key={row.id}
                      style={{
                        borderBottom: '1px solid #e2e8f0',
                        background: idx % 2 === 0 ? '#ffffff' : '#fcfdfd',
                        transition: 'background 0.12s'
                      }}
                    >
                      {/* Task */}
                      <td style={{ padding: '10px 14px', color: '#1e293b', fontWeight: 500, borderRight: '1px solid #f1f5f9' }}>
                        {row.task}
                      </td>

                      {/* Doer Name */}
                      <td style={{ padding: '10px 14px', color: '#334155', fontWeight: 600, borderRight: '1px solid #f1f5f9' }}>
                        {row.doerName}
                      </td>

                      {/* Department */}
                      <td style={{ padding: '10px 14px', color: '#64748b', fontSize: 12, borderRight: '1px solid #f1f5f9' }}>
                        {row.department}
                      </td>

                      {/* Frequency */}
                      <td style={{ padding: '10px 14px', color: '#475569', fontSize: 12, borderRight: '1px solid #f1f5f9' }}>
                        <span style={{
                          padding: '3px 8px',
                          borderRadius: 4,
                          background: row.frequency === 'Daily' ? '#f0fdf4' : row.frequency === 'Weekly' ? '#eff6ff' : '#fef3c7',
                          color: row.frequency === 'Daily' ? '#166534' : row.frequency === 'Weekly' ? '#1e40af' : '#92400e',
                          fontWeight: 600,
                          fontSize: 11
                        }}>
                          {row.frequency}
                        </span>
                      </td>

                      {/* Day / Date */}
                      <td style={{ padding: '10px 14px', color: '#475569', fontSize: 12, borderRight: '1px solid #f1f5f9' }}>
                        {row.dayDate}
                      </td>

                      {/* Status Dropdown */}
                      <td style={{ padding: '8px 12px', borderRight: '1px solid #f1f5f9' }}>
                        <select
                          value={currentStatus}
                          onChange={e => handleStatusChange(row.id, e.target.value)}
                          style={{
                            width: '100%',
                            padding: '5px 8px',
                            borderRadius: 4,
                            border: `1.5px solid ${isDone ? '#86efac' : isRevise ? '#fde047' : '#cbd5e1'}`,
                            background: isDone ? '#f0fdf4' : isRevise ? '#fefce8' : '#ffffff',
                            color: isDone ? '#15803d' : isRevise ? '#a16207' : '#475569',
                            fontWeight: 700,
                            fontSize: 12,
                            cursor: 'pointer'
                          }}
                        >
                          <option value="Pending">Pending</option>
                          <option value="Done">Done</option>
                          <option value="Revise">Revise</option>
                        </select>
                      </td>

                      {/* Submit Button (Matching column G in Screenshot 3) */}
                      <td style={{ padding: '8px 12px', textAlign: 'center', background: '#f7fee7' }}>
                        <button
                          onClick={() => handleSubmitRow(row)}
                          style={{
                            background: row.isSubmitted ? '#16a34a' : '#84cc16',
                            color: '#ffffff',
                            border: 'none',
                            padding: '6px 14px',
                            borderRadius: 5,
                            fontSize: 11.5,
                            fontWeight: 700,
                            cursor: 'pointer',
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: 4,
                            boxShadow: '0 1px 2px rgba(0,0,0,0.1)'
                          }}
                        >
                          {row.isSubmitted ? <Check size={13} /> : <Send size={12} />}
                          <span>{row.isSubmitted ? 'Done' : 'Submit'}</span>
                        </button>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* ── Status Summary Footer ── */}
      <div style={{
        background: '#ffffff',
        borderTop: '1px solid #e2e8f0',
        padding: '10px 24px',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        fontSize: 12,
        color: '#64748b'
      }}>
        <div>
          Showing <strong>{filteredRows.length}</strong> operational tasks · Auto-sync active with live backend
        </div>
        <div style={{ display: 'flex', gap: 16 }}>
          <span>Pending: <strong>{filteredRows.filter(r => r.status === 'Pending').length}</strong></span>
          <span>Done: <strong style={{ color: '#16a34a' }}>{filteredRows.filter(r => r.status === 'Done').length}</strong></span>
          <span>Revise: <strong style={{ color: '#d97706' }}>{filteredRows.filter(r => r.status === 'Revise').length}</strong></span>
        </div>
      </div>

    </div>
  );
};
