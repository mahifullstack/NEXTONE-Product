import React from 'react';
import { Flame, TrendingUp, Minus, ArrowDown } from 'lucide-react';

export const PriorityBadge = ({ priority }) => {
  const p = (priority || '').toLowerCase();

  const config = {
    'low': { label: 'Low', icon: <ArrowDown size={10} />, cls: 'low' },
    'medium': { label: 'Medium', icon: <Minus size={10} />, cls: 'medium' },
    'high': { label: 'High', icon: <TrendingUp size={10} />, cls: 'high' },
    'urgent': { label: 'Urgent', icon: <Flame size={10} />, cls: 'urgent' },
  };

  const { label, icon, cls } = config[p] || { label: priority || 'Medium', icon: null, cls: 'medium' };

  return (
    <span className={`priority-badge ${cls}`}>
      {icon}
      {label}
    </span>
  );
};
