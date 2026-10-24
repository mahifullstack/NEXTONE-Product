import React from 'react';
import { History, Download, RefreshCw } from 'lucide-react';
import { useTaskContext } from '../../context/TaskContext.jsx';
import { ScoreHistoryTable } from '../../components/score/ScoreHistoryTable.jsx';

export const ScoreHistory = () => {
  const { scoreHistory, addToast } = useTaskContext();

  return (
    <div className="space-y-6 pb-12">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-2">
          <div className="p-2 rounded-xl bg-indigo-50 text-indigo-600">
            <History size={22} />
          </div>
          <div>
            <h1 className="text-2xl font-black tracking-tight text-slate-800">Score Audit Register</h1>
            <p className="text-xs text-slate-500">Chronological ledger of SLA penalties and on-time performance rewards</p>
          </div>
        </div>

        <button
          onClick={() => addToast('Exporting score audit register as CSV...', 'info')}
          className="px-3.5 py-2 bg-white border border-slate-300 text-slate-700 hover:bg-slate-50 rounded-xl text-xs font-bold shadow-xs flex items-center gap-1.5 transition-colors"
        >
          <Download size={15} />
          Export Ledger
        </button>
      </div>

      {/* Score History Table */}
      <ScoreHistoryTable scoreHistory={scoreHistory} />
    </div>
  );
};
