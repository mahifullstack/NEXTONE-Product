import React, { useState } from 'react';
import { Layers, Plus, CheckCircle2, ShieldCheck, AlertCircle, Trash2, Edit2, Tag } from 'lucide-react';
import { useTaskContext } from '../../context/TaskContext.jsx';

export const TaskTypes = () => {
  const { taskTypes, updateTaskTypes, currentUser, addToast } = useTaskContext();

  const [isAdding, setIsAdding] = useState(false);
  const [newTypeName, setNewTypeName] = useState('');
  const [newCompulsory, setNewCompulsory] = useState(true);
  const [newReqInput, setNewReqInput] = useState('');
  const [newRequirements, setNewRequirements] = useState([]);

  const isAdmin = currentUser?.role === 'admin' || currentUser?.role === 'super_admin' || currentUser?.backendRole === 'admin' || currentUser?.backendRole === 'super_admin';

  const handleAddRequirement = () => {
    if (newReqInput.trim()) {
      setNewRequirements([...newRequirements, newReqInput.trim()]);
      setNewReqInput('');
    }
  };

  const handleCreateType = (e) => {
    e.preventDefault();
    if (!newTypeName.trim()) return;

    const newType = {
      id: `type-${Date.now()}`,
      name: newTypeName.trim(),
      compulsoryDeliverable: newCompulsory,
      requirements: newRequirements.length > 0 ? newRequirements : ['Default operational checklist']
    };

    updateTaskTypes([...taskTypes, newType]);
    addToast(`Task type "${newTypeName}" registered successfully!`, 'success');
    setNewTypeName('');
    setNewRequirements([]);
    setIsAdding(false);
  };

  const handleToggleCompulsory = (typeId) => {
    if (!isAdmin) {
      addToast('Only administrators can modify deliverable compliance rules.', 'warning');
      return;
    }

    const updated = taskTypes.map(t => {
      if (t.id === typeId) {
        const nextState = !t.compulsoryDeliverable;
        addToast(`Compulsory deliverable ${nextState ? 'enabled' : 'disabled'} for ${t.name}`, 'info');
        return { ...t, compulsoryDeliverable: nextState };
      }
      return t;
    });

    updateTaskTypes(updated);
  };

  const handleDeleteType = (typeId) => {
    if (!isAdmin) return;
    const updated = taskTypes.filter(t => t.id !== typeId);
    updateTaskTypes(updated);
    addToast('Task type removed.', 'info');
  };

  return (
    <div className="space-y-6 pb-12">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-2">
          <div className="p-2 rounded-xl bg-purple-50 text-purple-600">
            <Layers size={22} />
          </div>
          <div>
            <h1 className="text-2xl font-black tracking-tight text-slate-800">Task Types & Deliverable Rules</h1>
            <p className="text-xs text-slate-500">Configure workflow categories and compulsory attachment deliverables</p>
          </div>
        </div>

        {isAdmin && (
          <button
            onClick={() => setIsAdding(!isAdding)}
            className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-xs font-bold shadow-sm flex items-center gap-2 transition-colors"
          >
            <Plus size={16} />
            Add Task Type
          </button>
        )}
      </div>

      {/* Add Task Type Modal / Box */}
      {isAdding && (
        <form onSubmit={handleCreateType} className="bg-white p-6 rounded-2xl border border-indigo-200 shadow-sm space-y-4 text-xs">
          <h3 className="text-sm font-bold text-slate-800">Register New Task Category</h3>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Category Name</label>
              <input
                type="text"
                value={newTypeName}
                onChange={(e) => setNewTypeName(e.target.value)}
                placeholder="e.g. Environmental Health Audit"
                className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500"
                required
              />
            </div>

            <div className="flex items-center justify-between p-3 bg-slate-50 rounded-lg border border-slate-200">
              <div>
                <span className="font-bold text-slate-800 block">Compulsory Deliverable Rule</span>
                <span className="text-[11px] text-slate-500">Requires attachment upload before task completion</span>
              </div>
              <input
                type="checkbox"
                checked={newCompulsory}
                onChange={(e) => setNewCompulsory(e.target.checked)}
                className="h-5 w-5 text-indigo-600 rounded"
              />
            </div>
          </div>

          <div>
            <label className="block font-semibold text-slate-700 mb-1">Add Required Deliverable Checklist Items</label>
            <div className="flex gap-2 mb-2">
              <input
                type="text"
                value={newReqInput}
                onChange={(e) => setNewReqInput(e.target.value)}
                placeholder="e.g. Upload signed vendor verification sheet"
                className="flex-1 px-3 py-2 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
              <button
                type="button"
                onClick={handleAddRequirement}
                className="px-4 py-2 bg-indigo-600 text-white rounded-lg font-semibold hover:bg-indigo-700 transition-colors"
              >
                Add Item
              </button>
            </div>

            <div className="flex flex-wrap gap-2">
              {newRequirements.map((r, i) => (
                <span key={i} className="px-2.5 py-1 bg-indigo-50 text-indigo-800 rounded-lg border border-indigo-200 text-xs flex items-center gap-1.5">
                  <CheckCircle2 size={12} className="text-indigo-600" />
                  {r}
                </span>
              ))}
            </div>
          </div>

          <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-100">
            <button
              type="button"
              onClick={() => setIsAdding(false)}
              className="px-3 py-1.5 bg-slate-100 text-slate-600 rounded-lg hover:bg-slate-200 font-medium"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-4 py-1.5 bg-emerald-600 text-white rounded-lg hover:bg-emerald-700 font-bold"
            >
              Save Task Type
            </button>
          </div>
        </form>
      )}

      {/* Task Types Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
        {taskTypes.map((type) => (
          <div key={type.id} className="bg-white border border-slate-200 rounded-2xl p-5 shadow-sm space-y-4 hover:border-indigo-300 transition-all flex flex-col justify-between">
            <div>
              <div className="flex items-start justify-between gap-3 mb-2">
                <h3 className="text-base font-bold text-slate-800 leading-tight">{type.name}</h3>
                {isAdmin && (
                  <button
                    onClick={() => handleDeleteType(type.id)}
                    className="text-slate-400 hover:text-rose-600 p-1 rounded hover:bg-rose-50 transition-colors"
                    title="Delete Type"
                  >
                    <Trash2 size={15} />
                  </button>
                )}
              </div>

              {/* Compulsory deliverable pill */}
              <div className="mb-4">
                <button
                  type="button"
                  onClick={() => handleToggleCompulsory(type.id)}
                  className={`w-full text-left p-2.5 rounded-xl border flex items-center justify-between text-xs transition-colors ${
                    type.compulsoryDeliverable
                      ? 'bg-rose-50 border-rose-200 text-rose-800 hover:bg-rose-100'
                      : 'bg-slate-50 border-slate-200 text-slate-600 hover:bg-slate-100'
                  }`}
                  title={isAdmin ? "Click to toggle deliverable rule" : ""}
                >
                  <span className="flex items-center gap-1.5 font-bold">
                    <ShieldCheck size={15} className={type.compulsoryDeliverable ? 'text-rose-600' : 'text-slate-400'} />
                    {type.compulsoryDeliverable ? 'Compulsory Deliverable Required' : 'Deliverables Optional'}
                  </span>
                  {isAdmin && (
                    <span className="text-[10px] uppercase font-mono underline opacity-75">Toggle</span>
                  )}
                </button>
              </div>

              {/* Requirements Checklist */}
              <div>
                <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider block mb-2">
                  Configured Deliverable Items ({type.requirements?.length || 0})
                </span>
                <div className="space-y-1.5">
                  {type.requirements?.map((req, i) => (
                    <div key={i} className="flex items-start gap-2 text-xs text-slate-700 bg-slate-50/70 p-2 rounded-lg">
                      <CheckCircle2 size={14} className="text-emerald-600 shrink-0 mt-0.5" />
                      <span className="leading-tight">{req}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            <div className="pt-3 border-t border-slate-100 flex items-center justify-between text-[11px] text-slate-400">
              <span>Code: {type.id}</span>
              <span>{type.compulsoryDeliverable ? 'Enforced on Completion' : 'Standard'}</span>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};
