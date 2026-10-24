import React, { useState, useMemo } from 'react';
import { Award, TrendingUp, TrendingDown, Users, ShieldAlert, CheckCircle2, Clock, AlertTriangle, RefreshCw } from 'lucide-react';
import { useTaskContext } from '../../context/TaskContext.jsx';
import { ScoreCard } from '../../components/score/ScoreCard.jsx';
import { formatScore, getPerformanceTier } from '../../utils/score.js';

const B  = '#2E6FA0';
const BL = '#eef5fa';
const BT = '#deeaf4';

export const Performance = () => {
  const { tasks, scores, currentUser, users = [], refreshData, isLoadingData } = useTaskContext();

  const isExecutive = currentUser?.role === 'user' || currentUser?.backendRole === 'sales_executive';
  const isManager   = currentUser?.role === 'manager' || currentUser?.backendRole === 'sales_manager';
  const isAdmin     = currentUser?.role === 'admin'   || currentUser?.role === 'super_admin' || currentUser?.backendRole === 'admin' || currentUser?.backendRole === 'super_admin';

  const currentId = currentUser?.id || currentUser?._id;

  const viewableUsers = useMemo(() => {
    const all = users && users.length > 0 ? users : [currentUser].filter(Boolean);
    if (isAdmin)   return all;
    if (isManager) {
      return all.filter(u =>
        u.id === currentId || u._id === currentId ||
        u.role === 'user'  || u.backendRole === 'sales_executive' ||
        u.reportingManager === currentId || u.reportingManager?._id === currentId
      );
    }
    const self = all.filter(u => u.id === currentId || u._id === currentId || u.email === currentUser?.email);
    return self.length > 0 ? self : [currentUser].filter(Boolean);
  }, [users, currentUser, isAdmin, isManager, currentId]);

  const [selectedUserId, setSelectedUserId] = useState(currentId || viewableUsers[0]?.id);

  const selectedUser  = viewableUsers.find(u => u.id === selectedUserId || u._id === selectedUserId) || viewableUsers[0] || currentUser;
  const userScore     = scores[selectedUser?.id || selectedUser?._id] ?? 0;

  const userTasks = tasks.filter(t => t.doerId === selectedUser?.id || t.doerId === selectedUser?._id);
  const userStats = {
    completed: userTasks.filter(t => t.status === 'Completed').length,
    onTime:    userTasks.filter(t => t.scoreStatus === 'onTime').length,
    late:      userTasks.filter(t => t.scoreStatus === 'late').length,
    delayed:   userTasks.filter(t => t.scoreStatus === 'delayed').length,
    missed:    userTasks.filter(t => t.scoreStatus === 'missed').length,
  };

  const leaderboard = useMemo(() => viewableUsers.map(user => {
    const uId       = user.id || user._id;
    const score     = scores[uId] ?? 0;
    const utasks    = tasks.filter(t => t.doerId === uId);
    const completed = utasks.filter(t => t.status === 'Completed').length;
    const onTime    = utasks.filter(t => t.scoreStatus === 'onTime').length;
    const onTimeRate = completed > 0 ? Math.round((onTime / completed) * 100) : 100;
    const tier      = getPerformanceTier(score);
    return { user, score, completed, onTimeRate, tier };
  }).sort((a, b) => b.score - a.score), [viewableUsers, scores, tasks]);

  /* ── tier badge colours ── */
  const tierBadge = (score) => {
    if (score >= 100) return { bg: '#ecfdf5', color: '#059669', border: '#bbf7d0', label: 'Elite' };
    if (score >= 50)  return { bg: '#f0f9ff', color: B,        border: BT,         label: 'Strong' };
    if (score >= 0)   return { bg: '#fffbeb', color: '#d97706', border: '#fde68a', label: 'Average' };
    return               { bg: '#fef2f2', color: '#dc2626', border: '#fca5a5', label: 'At Risk' };
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 24, paddingBottom: 48 }}>

      {/* ── Header ── */}
      <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: 12 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          <div style={{
            width: 44, height: 44, borderRadius: 12,
            background: '#fffbeb', color: '#d97706',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            border: '1.5px solid #fde68a',
          }}>
            <Award size={22} />
          </div>
          <div>
            <h1 style={{ margin: 0, fontSize: 20, fontWeight: 900, color: '#0f172a', letterSpacing: '-0.02em' }}>
              Doer Performance & SLA Score
            </h1>
            <p style={{ margin: '2px 0 0', fontSize: 11.5, color: '#64748b' }}>
              Real-time scoring: +10 on-time · −5 late · −10 delayed · −15 missed
            </p>
          </div>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          {/* Doer Selector */}
          {!isExecutive && (
            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <span style={{ fontSize: 11.5, fontWeight: 600, color: '#64748b' }}>Inspect:</span>
              <select
                value={selectedUserId}
                onChange={e => setSelectedUserId(e.target.value)}
                style={{
                  fontSize: 12, padding: '7px 12px',
                  border: '1.5px solid #e2e8f0', borderRadius: 8,
                  fontWeight: 700, color: '#0f172a', background: '#ffffff',
                  cursor: 'pointer', outline: 'none', fontFamily: 'inherit',
                }}
              >
                {viewableUsers.map(u => {
                  const uId = u.id || u._id;
                  return (
                    <option key={uId} value={uId}>
                      {u.name} ({formatScore(scores[uId] ?? 0)} pts)
                    </option>
                  );
                })}
              </select>
            </div>
          )}

          {/* Refresh */}
          <button
            onClick={refreshData}
            disabled={isLoadingData}
            style={{
              display: 'flex', alignItems: 'center', gap: 6,
              padding: '7px 14px', borderRadius: 8,
              border: '1.5px solid #e2e8f0', background: '#ffffff',
              color: '#475569', fontSize: 12, fontWeight: 600,
              cursor: 'pointer', fontFamily: 'inherit', transition: 'all 0.15s',
            }}
            onMouseEnter={e => { e.currentTarget.style.background = BL; e.currentTarget.style.color = B; }}
            onMouseLeave={e => { e.currentTarget.style.background = '#ffffff'; e.currentTarget.style.color = '#475569'; }}
          >
            <RefreshCw size={13} style={{ animation: isLoadingData ? 'spin 1s linear infinite' : 'none' }} />
            {isLoadingData ? 'Syncing…' : 'Refresh'}
          </button>
        </div>
      </div>

      {/* Negative Score Alert */}
      {userScore < 0 && (
        <div style={{
          padding: '14px 18px',
          background: '#fef2f2', border: '1.5px solid #fca5a5', borderRadius: 14,
          display: 'flex', alignItems: 'center', gap: 14,
        }}>
          <div style={{ width: 38, height: 38, borderRadius: 10, background: '#dc2626', color: '#fff', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
            <ShieldAlert size={20} />
          </div>
          <div style={{ flex: 1 }}>
            <div style={{ fontSize: 13, fontWeight: 800, color: '#991b1b' }}>
              Negative Performance Alert — {selectedUser?.name}
            </div>
            <div style={{ fontSize: 11.5, color: '#b91c1c', marginTop: 2 }}>
              Score is in negative territory ({formatScore(userScore)} pts) due to delayed or missed SLAs. Immediate review required.
            </div>
          </div>
          <span style={{ fontSize: 10, fontWeight: 800, background: '#fca5a5', color: '#7f1d1d', padding: '3px 10px', borderRadius: 99, textTransform: 'uppercase', letterSpacing: '0.06em', whiteSpace: 'nowrap' }}>
            Critical
          </span>
        </div>
      )}

      {/* ── Main Grid: Score Card + Leaderboard ── */}
      <div style={{ display: 'grid', gridTemplateColumns: '300px 1fr', gap: 20, alignItems: 'start' }}>

        {/* Score Card */}
        <ScoreCard user={selectedUser} score={userScore} stats={userStats} />

        {/* Leaderboard */}
        <div style={{ background: '#ffffff', border: '1.5px solid #e0edf5', borderRadius: 16, overflow: 'hidden', boxShadow: '0 1px 4px rgba(46,111,160,0.06)' }}>
          <div style={{
            padding: '14px 20px',
            background: BL, borderBottom: '1px solid #e0edf5',
            display: 'flex', alignItems: 'center', justifyContent: 'space-between',
          }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
              <div style={{ width: 32, height: 32, borderRadius: 9, background: BT, color: B, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                <Award size={16} />
              </div>
              <div>
                <div style={{ fontSize: 13.5, fontWeight: 800, color: '#0f172a' }}>SLA Performance Leaderboard</div>
                <div style={{ fontSize: 10.5, color: '#64748b' }}>Ranked by cumulative score balance</div>
              </div>
            </div>
            <span style={{ fontSize: 10, fontWeight: 700, color: '#64748b', background: '#f1f5f9', padding: '3px 8px', borderRadius: 6 }}>
              {leaderboard.length} members
            </span>
          </div>

          <div
            className="clean-table-container no-scrollbar"
            style={{
              overflowX: 'auto',
              scrollbarWidth: 'none',
              msOverflowStyle: 'none'
            }}
          >
            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 12 }}>
              <thead>
                <tr style={{ background: '#f8fafc', borderBottom: '1px solid #e2e8f0' }}>
                  {['Rank', 'Team Member', 'Score Balance', 'On-Time %', 'Completed', 'Tier'].map((h, i) => (
                    <th key={h} style={{
                      padding: '10px 14px', textAlign: i === 0 || i >= 2 ? 'center' : 'left',
                      fontSize: 10, fontWeight: 700, color: '#64748b',
                      textTransform: 'uppercase', letterSpacing: '0.06em', whiteSpace: 'nowrap',
                    }}>{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {leaderboard.map((row, index) => {
                  const isSelected = row.user.id === selectedUserId || row.user._id === selectedUserId;
                  const badge = tierBadge(row.score);

                  return (
                    <tr
                      key={row.user.id || row.user._id}
                      onClick={() => !isExecutive && setSelectedUserId(row.user.id || row.user._id)}
                      style={{
                        background: isSelected ? '#f0f7fc' : '#ffffff',
                        borderBottom: '1px solid #f1f5f9',
                        cursor: isExecutive ? 'default' : 'pointer',
                        transition: 'background 0.12s',
                        borderLeft: isSelected ? `3px solid ${B}` : '3px solid transparent',
                      }}
                      onMouseEnter={e => { if (!isSelected && !isExecutive) e.currentTarget.style.background = '#f8fafc'; }}
                      onMouseLeave={e => { if (!isSelected) e.currentTarget.style.background = '#ffffff'; }}
                    >
                      <td style={{ padding: '11px 14px', textAlign: 'center' }}>
                        {index === 0 ? (
                          <span style={{
                            display: 'inline-flex', alignItems: 'center', justifyContent: 'center', gap: 3,
                            fontSize: 11, fontWeight: 800, padding: '2px 7px', borderRadius: 99,
                            background: '#fef9c3', color: '#854d0e', border: '1px solid #fef08a'
                          }}>
                            <Award size={12} strokeWidth={2.5} /> 1
                          </span>
                        ) : index === 1 ? (
                          <span style={{
                            display: 'inline-flex', alignItems: 'center', justifyContent: 'center', gap: 3,
                            fontSize: 11, fontWeight: 800, padding: '2px 7px', borderRadius: 99,
                            background: '#f1f5f9', color: '#475569', border: '1px solid #e2e8f0'
                          }}>
                            <Award size={12} strokeWidth={2.5} /> 2
                          </span>
                        ) : index === 2 ? (
                          <span style={{
                            display: 'inline-flex', alignItems: 'center', justifyContent: 'center', gap: 3,
                            fontSize: 11, fontWeight: 800, padding: '2px 7px', borderRadius: 99,
                            background: '#ffedd5', color: '#9a3412', border: '1px solid #fed7aa'
                          }}>
                            <Award size={12} strokeWidth={2.5} /> 3
                          </span>
                        ) : (
                          <span style={{ fontSize: 11.5, fontWeight: 700, color: '#64748b' }}>
                            #{index + 1}
                          </span>
                        )}
                      </td>
                      <td style={{ padding: '11px 14px' }}>
                        <div style={{ fontWeight: 700, color: '#0f172a', fontSize: 12.5 }}>{row.user.name}</div>
                        <div style={{ fontSize: 10.5, color: '#94a3b8', marginTop: 1 }}>
                          {row.user.department || 'Operations'} · {row.user.role === 'admin' ? 'Admin' : row.user.role === 'manager' ? 'Manager' : 'Executive'}
                        </div>
                      </td>
                      <td style={{ padding: '11px 14px', textAlign: 'center' }}>
                        <span style={{
                          fontSize: 14, fontWeight: 900,
                          color: row.score < 0 ? '#dc2626' : B,
                        }}>
                          {formatScore(row.score)} pts
                        </span>
                      </td>
                      <td style={{ padding: '11px 14px', textAlign: 'center', fontWeight: 600, color: row.onTimeRate >= 80 ? '#059669' : row.onTimeRate >= 50 ? '#d97706' : '#dc2626' }}>
                        {row.onTimeRate}%
                      </td>
                      <td style={{ padding: '11px 14px', textAlign: 'center', color: '#64748b', fontWeight: 500 }}>
                        {row.completed}
                      </td>
                      <td style={{ padding: '11px 14px', textAlign: 'center' }}>
                        <span style={{
                          fontSize: 10, fontWeight: 700,
                          padding: '3px 9px', borderRadius: 99,
                          background: badge.bg, color: badge.color,
                          border: `1px solid ${badge.border}`,
                        }}>
                          {getPerformanceTier(row.score)}
                        </span>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
};
