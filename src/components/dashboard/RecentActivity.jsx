import React from 'react';
import { MoreHorizontal, CheckCircle2, AlertTriangle, UserPlus, Paperclip, Clock } from 'lucide-react';

export const RecentActivity = ({ activities = [] }) => {
  const getIcon = (type) => {
    switch (type) {
      case 'completed':
        return <CheckCircle2 size={16} className="act-icon-svg green" />;
      case 'delayed':
      case 'alert':
        return <AlertTriangle size={16} className="act-icon-svg amber" />;
      case 'assigned':
        return <UserPlus size={16} className="act-icon-svg teal" />;
      case 'proof':
        return <Paperclip size={16} className="act-icon-svg blue" />;
      default:
        return <Clock size={16} className="act-icon-svg gray" />;
    }
  };

  return (
    <div className="activity-card">
      <div className="card-header-flex">
        <h3 className="section-card-title">Recent Activity</h3>
        <button className="card-more-btn" type="button" title="View all logs">
          <MoreHorizontal size={16} />
        </button>
      </div>

      <div className="activity-list">
        {activities.map((act) => (
          <div key={act.id} className="activity-item">
            <div className="activity-time-col">
              <span className="activity-icon-wrap">{getIcon(act.type)}</span>
              <span className="activity-time-pill">{act.time}</span>
            </div>
            <div className="activity-content">
              <p className="activity-title">{act.title}</p>
              <p className="activity-desc">{act.description}</p>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};
