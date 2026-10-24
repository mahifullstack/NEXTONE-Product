import React, { useState } from 'react';
import { History, TrendingUp, TrendingDown, Filter, Calendar } from 'lucide-react';
import { formatScore } from '../../utils/score.js';

export const ScoreHistoryTable = ({ scoreHistory = [] }) => {
  const [filterDoer, setFilterDoer] = useState('all');

  const uniqueDoers = Array.from(new Set(scoreHistory.map(item => item.doerName).filter(Boolean)));

  const filteredHistory = scoreHistory.filter(item => {
    if (filterDoer !== 'all' && item.doerName !== filterDoer) return false;
    return true;
  });

  return (
    <div className="bg-white border border-slate-200 rounded-xl shadow-sm overflow-hidden">
      {/* Table Header */}
      <div className="p-4 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3 bg-slate-50/70">
        <div className="flex items-center gap-2.5">
          <div className="p-2 bg-indigo-50 text-indigo-600 rounded-lg">
            <History size={18} />
          </div>
          <div>
            <h3 className="text-base font-bold text-slate-800">Score Audit Register</h3>
            <p className="text-xs text-slate-500">Chronological ledger of SLA penalties and on-time rewards</p>
          </div>
        </div>

        {/* Filter */}
        <div className="flex items-center gap-2">
          <Filter size={14} className="text-slate-400" />
          <select
            value={filterDoer}
            onChange={(e) => setFilterDoer(e.target.value)}
            className="text-xs px-2.5 py-1.5 border border-slate-300 rounded-lg bg-white focus:outline-none focus:ring-1 focus:ring-indigo-500"
          >
            <option value="all">All Assignees ({scoreHistory.length})</option>
            {uniqueDoers.map(d => (
              <option key={d} value={d}>{d}</option>
            ))}
          </select>
        </div>
      </div>

      {/* Table Content */}
      <div className="overflow-x-auto">
        <table className="w-full text-left border-collapse text-xs">
          <thead>
            <tr className="bg-slate-100 border-b border-slate-200 text-slate-600 font-semibold uppercase tracking-wider">
              <th className="py-3 px-4">Date / Time</th>
              <th className="py-3 px-4">Doer Name</th>
              <th className="py-3 px-4">Task Details</th>
              <th className="py-3 px-4">SLA Outcome</th>
              <th className="py-3 px-4 text-center">Score Delta</th>
              <th className="py-3 px-4 text-center">Balance</th>
              <th className="py-3 px-4">Remarks</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {filteredHistory.length === 0 ? (
              <tr>
                <td colSpan={7} className="py-8 text-center text-slate-400">
                  No score audit logs found.
                </td>
              </tr>
            ) : (
              filteredHistory.map((entry) => {
                const isPositive = entry.scoreDelta > 0;
                return (
                  <tr key={entry.id} className="hover:bg-slate-50/70 transition-colors">
                    <td className="py-3 px-4 text-slate-500 whitespace-nowrap font-medium">
                      {entry.date}
                    </td>
                    <td className="py-3 px-4 font-semibold text-slate-800">
                      {entry.doerName}
                    </td>
                    <td className="py-3 px-4 max-w-xs">
                      <div className="font-semibold text-slate-800 truncate">{entry.taskTitle}</div>
                      <div className="text-[10px] text-slate-400 font-mono">{entry.taskId}</div>
                    </td>
                    <td className="py-3 px-4">
                      <span className={`inline-flex items-center px-2 py-0.5 rounded text-[11px] font-bold ${
                        entry.scoreStatus === 'onTime' 
                          ? 'bg-emerald-100 text-emerald-800' 
                          : entry.scoreStatus === 'late'
                          ? 'bg-amber-100 text-amber-800'
                          : entry.scoreStatus === 'delayed'
                          ? 'bg-orange-100 text-orange-800'
                          : 'bg-rose-100 text-rose-800'
                      }`}>
                        {entry.scoreStatus === 'onTime' && 'On-Time'}
                        {entry.scoreStatus === 'late' && 'Late (1-2d)'}
                        {entry.scoreStatus === 'delayed' && 'Delayed (>2d)'}
                        {entry.scoreStatus === 'missed' && 'Missed'}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-center font-black text-xs whitespace-nowrap">
                      <span className={`inline-flex items-center gap-0.5 px-2 py-0.5 rounded font-black ${
                        isPositive 
                          ? 'bg-emerald-50 text-emerald-700 border border-emerald-200' 
                          : 'bg-rose-50 text-rose-700 border border-rose-200'
                      }`}>
                        {isPositive ? <TrendingUp size={12} /> : <TrendingDown size={12} />}
                        {isPositive ? `+${entry.scoreDelta}` : entry.scoreDelta}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-center font-bold text-slate-700 font-mono">
                      {formatScore(entry.balanceAfter || entry.resultingScore || 0)}
                    </td>
                    <td className="py-3 px-4 text-slate-500 max-w-xs truncate">
                      {entry.reason || entry.notes || '—'}
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
};
