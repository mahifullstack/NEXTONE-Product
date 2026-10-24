import React from 'react';
import { CheckCircle2, Clock, AlertTriangle, AlertOctagon, Pause } from 'lucide-react';

export const TaskStatusBadge = ({ status }) => {
  const s = (status || '').toLowerCase().replace(/\s+/g, '-');
  
  const config = {
    'pending': { label: 'Pending', icon: <Clock size={11} />, cls: 'pending' },
    'in-progress': { label: 'In Progress', icon: <Pause size={11} />, cls: 'in-progress' },
    'completed': { label: 'Completed', icon: <CheckCircle2 size={11} />, cls: 'completed' },
    'delayed': { label: 'Delayed', icon: <AlertTriangle size={11} />, cls: 'delayed' },
    'overdue': { label: 'Overdue', icon: <AlertOctagon size={11} />, cls: 'overdue' },
    'missed': { label: 'Missed', icon: <AlertOctagon size={11} />, cls: 'missed' },
  };

  const { label, icon, cls } = config[s] || { label: status || '—', icon: null, cls: 'pending' };

  return (
    <span className={`status-badge ${cls}`}>
      {icon}
      {label}
    </span>
  );
};
