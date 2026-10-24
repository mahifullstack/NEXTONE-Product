import React, { useState } from 'react';
import { DOER_LIST } from '../../data/mockTasks.js';

export const ReportsView = ({ tasks = [], onExport }) => {
  const [activeReportTab, setActiveReportTab] = useState('summary');

  const pendingTasks = tasks.filter((t) => t.status === 'Pending' || t.status === 'In Progress');
  const delayedTasks = tasks.filter((t) => t.status === 'Delayed');

  return (
    <div className="view-container">
      {/* Reports Navigation Bar */}
      <div className="filter-card">
        <div className="filter-row-top">
          <div className="filter-pill-group">
            <button
              type="button"
              className={`filter-pill ${activeReportTab === 'summary' ? 'active' : ''}`}
              onClick={() => setActiveReportTab('summary')}
            >
              Task List Report ({tasks.length})
            </button>
            <button
              type="button"
              className={`filter-pill ${activeReportTab === 'pending' ? 'active' : ''}`}
              onClick={() => setActiveReportTab('pending')}
            >
              Pending Tasks ({pendingTasks.length})
            </button>
            <button
              type="button"
              className={`filter-pill ${activeReportTab === 'delayed' ? 'active' : ''}`}
              onClick={() => setActiveReportTab('delayed')}
            >
              Delayed Tasks SLA Log ({delayedTasks.length})
            </button>
            <button
              type="button"
              className={`filter-pill ${activeReportTab === 'performance' ? 'active' : ''}`}
              onClick={() => setActiveReportTab('performance')}
            >
              User Performance Matrix
            </button>
          </div>

          <button type="button" className="btn-export" onClick={onExport}>
            Export Report (CSV)
          </button>
        </div>
      </div>

      {/* Report Content */}
      {activeReportTab === 'summary' && (
        <div className="task-queue-card">
          <h3 className="section-card-title">Comprehensive Task Master Report</h3>
          <div className="table-responsive">
            <table className="custom-table">
              <thead>
                <tr>
                  <th>Task Title</th>
                  <th>Assigned Person</th>
                  <th>Priority</th>
                  <th>Due Date</th>
                  <th>Status</th>
                  <th>Proof Rule</th>
                </tr>
              </thead>
              <tbody>
                {tasks.map((t) => (
                  <tr key={t.id} className="table-row">
                    <td><strong>{t.taskTitle}</strong></td>
                    <td>{t.assignedPerson.name}</td>
                    <td><span className={`priority-pill priority-${t.priority.toLowerCase()}`}>{t.priority}</span></td>
                    <td>{t.dueDate}</td>
                    <td><span className={`status-pill ${t.status.toLowerCase().replace(' ', '-')}`}>{t.status}</span></td>
                    <td>{t.attachmentRule}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {activeReportTab === 'pending' && (
        <div className="task-queue-card">
          <h3 className="section-card-title">Pending & In-Progress Tasks Report</h3>
          <div className="table-responsive">
            <table className="custom-table">
              <thead>
                <tr>
                  <th>Task</th>
                  <th>Responsible Person</th>
                  <th>Current State</th>
                  <th>Deadline</th>
                  <th>Required Action</th>
                </tr>
              </thead>
              <tbody>
                {pendingTasks.map((t) => (
                  <tr key={t.id} className="table-row">
                    <td>{t.taskTitle}</td>
                    <td>{t.assignedPerson.name} ({t.assignedPerson.department})</td>
                    <td><span className={`status-pill ${t.status.toLowerCase().replace(' ', '-')}`}>{t.status}</span></td>
                    <td>{t.dueDate}</td>
                    <td>{t.attachmentRule === 'Compulsory' ? 'Submit mandatory proof' : 'Standard sign-off'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {activeReportTab === 'delayed' && (
        <div className="task-queue-card">
          <h3 className="section-card-title">Delayed Tasks SLA Exception Report</h3>
          <div className="table-responsive">
            <table className="custom-table">
              <thead>
                <tr>
                  <th>Task Title</th>
                  <th>Assigned User</th>
                  <th>Original Due Date</th>
                  <th>Root Cause / Remarks</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {delayedTasks.map((t) => (
                  <tr key={t.id} className="table-row">
                    <td><strong className="text-danger">{t.taskTitle}</strong></td>
                    <td>{t.assignedPerson.name}</td>
                    <td>{t.dueDate}</td>
                    <td>{t.remarks || 'Delay beyond scheduled SLA'}</td>
                    <td><span className="status-pill delayed">Delayed</span></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {activeReportTab === 'performance' && (
        <div className="task-queue-card">
          <h3 className="section-card-title">User Performance & Doer Score Summary</h3>
          <div className="table-responsive">
            <table className="custom-table">
              <thead>
                <tr>
                  <th>Team Member</th>
                  <th>Department</th>
                  <th>Total Tasks</th>
                  <th>Total Done</th>
                  <th>On-Time</th>
                  <th>Revised</th>
                  <th>Score</th>
                </tr>
              </thead>
              <tbody>
                {DOER_LIST.map((u) => (
                  <tr key={u.id} className="table-row">
                    <td><strong>{u.name}</strong></td>
                    <td>{u.department}</td>
                    <td>{u.totalTask}</td>
                    <td>{u.totalDone}</td>
                    <td><span className="green-tag">{u.onTime}</span></td>
                    <td><span className="amber-tag">{u.revisedTask}</span></td>
                    <td>
                      <strong className={u.score < 0 ? 'text-danger' : 'green-tag'}>
                        {u.score.toFixed(2)}%
                      </strong>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
};
