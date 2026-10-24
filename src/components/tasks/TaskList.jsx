import React, { useState, useMemo } from 'react';
import { 
  Search, 
  Download, 
  Plus, 
  Filter, 
  ChevronDown, 
  Bookmark, 
  MoreVertical, 
  ChevronLeft, 
  ChevronRight,
  Eye,
  CheckCircle2,
  Trash2,
  Phone,
  Check
} from 'lucide-react';
import { DOER_LIST } from '../../data/mockTasks.js';

export const TaskList = ({
  tasks = [],
  onOpenCreateTask,
  onOpenCompleteModal,
  onOpenDetailModal,
  onDeleteTask,
  onExport,
  onUpdateTaskStatus,
  onBulkUpdateStatus,
}) => {
  const [searchFilter, setSearchFilter] = useState('');
  const [selectedTaskIds, setSelectedTaskIds] = useState([]);
  const [sortOrder, setSortOrder] = useState('Newest to Oldest');
  const [filterStatus, setFilterStatus] = useState('All');
  const [openActionId, setOpenActionId] = useState(null);
  const [openStatusDropdownId, setOpenStatusDropdownId] = useState(null);
  const [showBulkMenu, setShowBulkMenu] = useState(false);
  const [currentPage, setCurrentPage] = useState(1);
  const pageSize = 8;

  // Multi-select toggle
  const toggleSelectAll = () => {
    if (selectedTaskIds.length === filteredTasks.length) {
      setSelectedTaskIds([]);
    } else {
      setSelectedTaskIds(filteredTasks.map((t) => t.id));
    }
  };

  const toggleSelectRow = (id) => {
    if (selectedTaskIds.includes(id)) {
      setSelectedTaskIds(selectedTaskIds.filter((item) => item !== id));
    } else {
      setSelectedTaskIds([...selectedTaskIds, id]);
    }
  };

  // Close menus on click outside
  React.useEffect(() => {
    const closeAllMenus = () => {
      setOpenActionId(null);
      setOpenStatusDropdownId(null);
      setShowBulkMenu(false);
    };
    window.addEventListener('click', closeAllMenus);
    return () => window.removeEventListener('click', closeAllMenus);
  }, []);

  // Filter and sort
  const filteredTasks = useMemo(() => {
    let list = [...tasks];

    if (searchFilter.trim()) {
      const q = searchFilter.toLowerCase();
      list = list.filter(
        (t) =>
          t.taskTitle?.toLowerCase().includes(q) ||
          t.assignedPerson?.name?.toLowerCase().includes(q) ||
          t.category?.toLowerCase().includes(q) ||
          t.id?.toLowerCase().includes(q)
      );
    }

    if (filterStatus !== 'All') {
      list = list.filter((t) => t.status === filterStatus);
    }

    if (sortOrder === 'Newest to Oldest') {
      list.sort((a, b) => new Date(b.createdDate || b.dueDate) - new Date(a.createdDate || a.dueDate));
    } else {
      list.sort((a, b) => new Date(a.createdDate || a.dueDate) - new Date(b.createdDate || b.dueDate));
    }

    return list;
  }, [tasks, searchFilter, filterStatus, sortOrder]);

  const totalPages = Math.max(1, Math.ceil(filteredTasks.length / pageSize));
  const paginatedList = filteredTasks.slice((currentPage - 1) * pageSize, currentPage * pageSize);

  // Color palette for initials badges
  const AVATAR_COLORS = [
    { bg: '#eff6ff', color: '#1d4ed8', border: '#bfdbfe' }, // blue
    { bg: '#ecfdf5', color: '#047857', border: '#a7f3d0' }, // emerald
    { bg: '#f5f3ff', color: '#6d28d9', border: '#ddd6fe' }, // purple
    { bg: '#fffbeb', color: '#b45309', border: '#fde68a' }, // amber
    { bg: '#fdf2f8', color: '#be185d', border: '#fbcfe8' }, // pink
    { bg: '#f0fdfa', color: '#0f766e', border: '#99f6e4' }, // teal
    { bg: '#fff1f2', color: '#be123c', border: '#fecdd3' }, // rose
    { bg: '#f0f9ff', color: '#0369a1', border: '#bae6fd' }, // sky
  ];

  const getAvatarStyle = (name) => {
    if (!name) return AVATAR_COLORS[0];
    let hash = 0;
    for (let i = 0; i < name.length; i++) {
      hash = name.charCodeAt(i) + ((hash << 5) - hash);
    }
    return AVATAR_COLORS[Math.abs(hash) % AVATAR_COLORS.length];
  };

  // Initials generator
  const getInitials = (name) => {
    if (!name) return 'TM';
    const parts = name.split(' ');
    return parts.length >= 2 ? `${parts[0][0]}${parts[1][0]}` : name.slice(0, 2).toUpperCase();
  };

  return (
    <div className="landify-tasks-container">
      {/* Top Header Bar matching Screen 2: Title + Export + Add Task */}
      <div className="tasks-page-header">
        <h2 className="tasks-title">Tasks</h2>

        <div className="tasks-header-actions">
          <button type="button" className="btn-landify-outline" onClick={onExport}>
            <Download size={14} />
            <span>Export</span>
            <ChevronDown size={13} />
          </button>

          <button type="button" className="btn-landify-primary" onClick={onOpenCreateTask}>
            <Plus size={16} />
            <span>Add Task</span>
          </button>
        </div>
      </div>

      {/* Filter & Search Bar matching Screen 2 */}
      <div className="tasks-filter-bar">
        {/* Search & Save Search */}
        <div className="filter-bar-left">
          <div className="table-search-input-box">
            <Search size={15} className="table-search-icon" />
            <input
              type="text"
              placeholder="Search..."
              value={searchFilter}
              onChange={(e) => setSearchFilter(e.target.value)}
              className="table-search-input"
            />
          </div>

          <button type="button" className="btn-save-search">
            <span>Save Search</span>
            <Bookmark size={13} />
          </button>
        </div>

        {/* Right Controls: Bulk Action, Filter, Sort */}
        <div className="filter-bar-right">
          <div className="bulk-action-anchor">
            <button 
              type="button" 
              className={`dropdown-trigger-box ${selectedTaskIds.length > 0 ? 'bulk-active-pill' : ''}`}
              onClick={(e) => {
                e.stopPropagation();
                if (selectedTaskIds.length > 0) {
                  setShowBulkMenu(!showBulkMenu);
                }
              }}
              title={selectedTaskIds.length > 0 ? 'Click for 1-click bulk actions' : 'Select checkboxes to enable bulk action'}
            >
              <span>Bulk Action {selectedTaskIds.length > 0 ? `(${selectedTaskIds.length})` : ''}</span>
              <ChevronDown size={14} />
            </button>

            {/* 1-Click Bulk Action Menu */}
            {showBulkMenu && selectedTaskIds.length > 0 && (
              <div className="landify-action-menu bulk-popup-menu" onClick={(e) => e.stopPropagation()}>
                <button
                  type="button"
                  className="action-menu-row text-success"
                  onClick={() => {
                    onBulkUpdateStatus && onBulkUpdateStatus(selectedTaskIds, 'Completed');
                    setShowBulkMenu(false);
                    setSelectedTaskIds([]);
                  }}
                >
                  <CheckCircle2 size={14} />
                  <span>Mark as Completed ({selectedTaskIds.length})</span>
                </button>
                <button
                  type="button"
                  className="action-menu-row"
                  onClick={() => {
                    onBulkUpdateStatus && onBulkUpdateStatus(selectedTaskIds, 'In Progress');
                    setShowBulkMenu(false);
                    setSelectedTaskIds([]);
                  }}
                >
                  <Eye size={14} />
                  <span>Mark In Progress ({selectedTaskIds.length})</span>
                </button>
                <button
                  type="button"
                  className="action-menu-row text-danger"
                  onClick={() => {
                    selectedTaskIds.forEach((id) => onDeleteTask && onDeleteTask(id));
                    setShowBulkMenu(false);
                    setSelectedTaskIds([]);
                  }}
                >
                  <Trash2 size={14} />
                  <span>Delete Selected ({selectedTaskIds.length})</span>
                </button>
              </div>
            )}
          </div>

          <button 
            type="button" 
            className={`btn-filter-toggle ${filterStatus !== 'All' ? 'active' : ''}`}
            onClick={() => {
              const nextStatus = filterStatus === 'All' ? 'Pending' : filterStatus === 'Pending' ? 'Completed' : 'All';
              setFilterStatus(nextStatus);
            }}
          >
            <Filter size={14} />
            <span>Filter {filterStatus !== 'All' ? `(${filterStatus})` : ''}</span>
          </button>

          <div 
            className="dropdown-trigger-box" 
            onClick={() => setSortOrder(sortOrder === 'Newest to Oldest' ? 'Oldest to Newest' : 'Newest to Oldest')}
          >
            <span>{sortOrder}</span>
            <ChevronDown size={14} />
          </div>
        </div>
      </div>

      {/* Landify Data Table matching Screen 2 */}
      <div className="table-card-container">
        <div className="table-responsive">
          <table className="landify-data-table">
            <thead>
              <tr>
                <th style={{ width: '40px' }}>
                  <input
                    type="checkbox"
                    className="landify-checkbox"
                    checked={selectedTaskIds.length === filteredTasks.length && filteredTasks.length > 0}
                    onChange={toggleSelectAll}
                  />
                </th>
                <th>Task Title & ID</th>
                <th>Category</th>
                <th>Created</th>
                <th>Due Date</th>
                <th>Status</th>
                <th>Assigned Doer</th>
                <th style={{ width: '40px', textAlign: 'right' }}></th>
              </tr>
            </thead>
            <tbody>
              {paginatedList.length === 0 ? (
                <tr>
                  <td colSpan={8} className="empty-row-cell">
                    <p>No tasks match the search filter.</p>
                  </td>
                </tr>
              ) : (
                paginatedList.map((task, idx) => {
                  const isChecked = selectedTaskIds.includes(task.id);
                  const initials = getInitials(task.assignedPerson?.name);
                  const avatarStyle = getAvatarStyle(task.assignedPerson?.name);

                  return (
                    <tr key={task.id} className={`landify-tr ${isChecked ? 'selected-tr' : ''}`}>
                      {/* Checkbox */}
                      <td>
                        <input
                          type="checkbox"
                          className="landify-checkbox"
                          checked={isChecked}
                          onChange={() => toggleSelectRow(task.id)}
                        />
                      </td>

                      {/* Title with Initials badge (no photo images) */}
                      <td>
                        <div className="task-title-cell">
                          <div 
                            className="avatar-initials-badge"
                            style={{
                              backgroundColor: avatarStyle.bg,
                              color: avatarStyle.color,
                              borderColor: avatarStyle.border,
                            }}
                          >
                            {initials}
                          </div>
                          <div className="title-text-wrap">
                            <span 
                              className="task-name-bold"
                              onClick={() => onOpenDetailModal && onOpenDetailModal(task)}
                            >
                              {task.taskTitle}
                            </span>
                            <span className="task-id-sub">{task.id}</span>
                          </div>
                        </div>
                      </td>

                      {/* Category */}
                      <td>
                        <span className="table-meta-text">{task.category || 'Operations'}</span>
                      </td>

                      {/* Created Date */}
                      <td>
                        <span className="table-meta-text">{task.createdDate ? task.createdDate.split(' ')[0] : '3 Sep, 2026'}</span>
                      </td>

                      {/* Due Date */}
                      <td>
                        <span className="table-meta-text">{task.dueDate.split(' ')[0]}</span>
                      </td>

                      {/* 1-Click Interactive Status Pill with Dropdown */}
                      <td>
                        <div className="status-pill-anchor">
                          <button
                            type="button"
                            className={`landify-pill-status pill-${task.status.toLowerCase().replace(' ', '-')} clickable-status-pill`}
                            onClick={(e) => {
                              e.stopPropagation();
                              setOpenStatusDropdownId(openStatusDropdownId === task.id ? null : task.id);
                              setOpenActionId(null);
                            }}
                            title="1-Click: Change status"
                          >
                            <span>
                              {task.status === 'Pending' ? 'New' : task.status === 'In Progress' ? 'Viewing' : task.status === 'Completed' ? 'Closed Won' : 'Delayed'}
                            </span>
                            <ChevronDown size={11} className="pill-arrow-icon" />
                          </button>

                          {/* 1-Click Status Dropdown Menu */}
                          {openStatusDropdownId === task.id && (
                            <div className="status-quick-dropdown" onClick={(e) => e.stopPropagation()}>
                              <div className="quick-dropdown-header">Change Status (1-Click)</div>
                              
                              <button
                                type="button"
                                className={`status-opt-btn ${task.status === 'Pending' ? 'active-opt' : ''}`}
                                onClick={() => {
                                  onUpdateTaskStatus && onUpdateTaskStatus(task.id, 'Pending');
                                  setOpenStatusDropdownId(null);
                                }}
                              >
                                <span className="opt-color-dot dot-pending"></span>
                                <span className="opt-title-text">New (Pending)</span>
                                {task.status === 'Pending' && <Check size={13} className="opt-checked-icon" />}
                              </button>

                              <button
                                type="button"
                                className={`status-opt-btn ${task.status === 'In Progress' ? 'active-opt' : ''}`}
                                onClick={() => {
                                  onUpdateTaskStatus && onUpdateTaskStatus(task.id, 'In Progress');
                                  setOpenStatusDropdownId(null);
                                }}
                              >
                                <span className="opt-color-dot dot-in-progress"></span>
                                <span className="opt-title-text">Viewing (In Progress)</span>
                                {task.status === 'In Progress' && <Check size={13} className="opt-checked-icon" />}
                              </button>

                              <button
                                type="button"
                                className={`status-opt-btn ${task.status === 'Completed' ? 'active-opt' : ''}`}
                                onClick={() => {
                                  onUpdateTaskStatus && onUpdateTaskStatus(task.id, 'Completed');
                                  setOpenStatusDropdownId(null);
                                }}
                              >
                                <span className="opt-color-dot dot-completed"></span>
                                <span className="opt-title-text">Closed Won (Completed)</span>
                                {task.status === 'Completed' && <Check size={13} className="opt-checked-icon" />}
                              </button>

                              <button
                                type="button"
                                className={`status-opt-btn ${task.status === 'Delayed' ? 'active-opt' : ''}`}
                                onClick={() => {
                                  onUpdateTaskStatus && onUpdateTaskStatus(task.id, 'Delayed');
                                  setOpenStatusDropdownId(null);
                                }}
                              >
                                <span className="opt-color-dot dot-delayed"></span>
                                <span className="opt-title-text">Delayed</span>
                                {task.status === 'Delayed' && <Check size={13} className="opt-checked-icon" />}
                              </button>
                            </div>
                          )}
                        </div>
                      </td>

                      {/* Assigned Doer */}
                      <td>
                        <span className="doer-owner-text">{task.assignedPerson?.name}</span>
                      </td>

                      {/* 1-Click Quick Action & 3-Dots */}
                      <td>
                        <div className="action-anchor-box">
                          {/* 1-Click Quick Complete Checkmark Button */}
                          <button
                            type="button"
                            className={`btn-quick-complete ${task.status === 'Completed' ? 'is-completed' : ''}`}
                            onClick={(e) => {
                              e.stopPropagation();
                              onUpdateTaskStatus && onUpdateTaskStatus(
                                task.id, 
                                task.status === 'Completed' ? 'In Progress' : 'Completed'
                              );
                            }}
                            title={task.status === 'Completed' ? 'Task completed! Click to re-open' : '1-Click: Mark as Completed'}
                          >
                            <CheckCircle2 size={16} />
                          </button>

                          <button
                            type="button"
                            className="btn-dots-trigger"
                            onClick={(e) => {
                              e.stopPropagation();
                              setOpenActionId(openActionId === task.id ? null : task.id);
                              setOpenStatusDropdownId(null);
                            }}
                          >
                            <MoreVertical size={15} />
                          </button>

                          {/* Floating Actions Menu */}
                          {openActionId === task.id && (
                            <div className="landify-action-menu">
                              <button
                                type="button"
                                className="action-menu-row"
                                onClick={() => {
                                  setOpenActionId(null);
                                  onOpenDetailModal && onOpenDetailModal(task);
                                }}
                              >
                                <Eye size={14} />
                                <span>View Details</span>
                              </button>

                              {task.status !== 'Completed' && (() => {
                                const isTaskStarted = task.status === 'In Progress' || task.status === 'in_progress';
                                return (
                                  <button
                                    type="button"
                                    disabled={!isTaskStarted}
                                    className={`action-menu-row ${isTaskStarted ? 'text-success' : 'text-muted'}`}
                                    style={{
                                      opacity: isTaskStarted ? 1 : 0.5,
                                      cursor: isTaskStarted ? 'pointer' : 'not-allowed'
                                    }}
                                    title={!isTaskStarted ? 'Task must be started before completing' : 'Complete Task'}
                                    onClick={() => {
                                      if (!isTaskStarted) return;
                                      setOpenActionId(null);
                                      onOpenCompleteModal && onOpenCompleteModal(task);
                                    }}
                                  >
                                    <CheckCircle2 size={14} />
                                    <span>Complete Task</span>
                                  </button>
                                );
                              })()}

                              <button
                                type="button"
                                className="action-menu-row text-danger"
                                onClick={() => {
                                  setOpenActionId(null);
                                  onDeleteTask && onDeleteTask(task.id);
                                }}
                              >
                                <Trash2 size={14} />
                                <span>Delete</span>
                              </button>
                            </div>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination Bar matching Screen 2: Showing 1 - 8 of 8 entries | < 1 2 3 ... 15 > */}
        <div className="landify-table-footer">
          <span className="entries-count-text">
            Showing 1 - {paginatedList.length} of {filteredTasks.length} entries
          </span>

          <div className="landify-pagination-controls">
            <button
              type="button"
              className="page-arrow-btn"
              disabled={currentPage === 1}
              onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
            >
              <ChevronLeft size={14} />
            </button>

            <button
              type="button"
              className={`page-num-pill ${currentPage === 1 ? 'active' : ''}`}
              onClick={() => setCurrentPage(1)}
            >
              1
            </button>

            {totalPages > 1 && (
              <button
                type="button"
                className={`page-num-pill ${currentPage === 2 ? 'active' : ''}`}
                onClick={() => setCurrentPage(2)}
              >
                2
              </button>
            )}

            <button type="button" className="page-num-pill">
              3
            </button>

            <span className="page-dots">...</span>

            <button type="button" className="page-num-pill">
              15
            </button>

            <button
              type="button"
              className="page-arrow-btn"
              disabled={currentPage === totalPages}
              onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
            >
              <ChevronRight size={14} />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
