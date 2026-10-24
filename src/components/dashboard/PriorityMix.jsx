import React from 'react';
import { MoreHorizontal } from 'lucide-react';

export const PriorityMix = () => {
  const items = [
    { label: 'High & Urgent Priority Tasks', count: 168, percent: 79, color: 'gradient-green' },
    { label: 'Daily Recurring Operations', count: 96, percent: 77, color: 'gradient-teal' },
    { label: 'Quality & Audit Compliance', count: 78, percent: 78, color: 'gradient-coral' },
    { label: 'Weekly Operational Check-in', count: 30, percent: 73, color: 'gradient-amber' },
    { label: 'Preventative Maintenance Cycles', count: 12, percent: 17, color: 'gradient-blue' },
  ];

  return null;
  /*
  return (
    <div className="mix-card">
      <div className="card-header-flex">
        <h3 className="section-card-title">Task Category Mix — Today</h3>
        <button className="card-more-btn" type="button" title="Mix options">
          <MoreHorizontal size={16} />
        </button>
      </div>

      <div className="mix-list">
        {items.map((item, idx) => (
          <div key={idx} className="mix-item">
            <div className="mix-label-row">
              <span className="mix-label">{item.label}</span>
              <div className="mix-stat">
                <span className="mix-count">{item.count}</span>
                <span className="mix-percent">{item.percent}%</span>
              </div>
            </div>
            <div className="mix-progress-track">
              <div 
                className={`mix-progress-bar ${item.color}`} 
                style={{ width: `${item.percent}%` }}
              />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
  */
};
