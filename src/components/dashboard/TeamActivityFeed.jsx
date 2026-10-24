import React from 'react';
import { MessageSquare, ArrowUpRight } from 'lucide-react';
import { DOER_LIST } from '../../data/mockTasks.js';

export const TeamActivityFeed = () => {
  const feeds = [
    {
      id: 'f-1',
      doer: DOER_LIST[0], // Jatin Ranpariya
      action: 'Completed monthly stock audit ledger',
      time: '1m',
    },
    {
      id: 'f-2',
      doer: DOER_LIST[1], // Jayesh Undhad
      action: 'Logged CNC machine lubrication check',
      time: '5m',
    },
    {
      id: 'f-3',
      doer: DOER_LIST[2], // Jay Ghevariya
      action: 'Verified logistics permits for carrier 04',
      time: '12m',
    },
    {
      id: 'f-4',
      doer: DOER_LIST[3], // Vishal Chothani
      action: 'Batch B-24 dispatch documents verified',
      time: '35m',
    },
  ];

  const getInitials = (name) => {
    if (!name) return 'TM';
    const parts = name.split(' ');
    return parts.length >= 2 ? `${parts[0][0]}${parts[1][0]}` : name.slice(0, 2).toUpperCase();
  };

  const AVATAR_COLORS = [
    { bg: '#eff6ff', color: '#1d4ed8' },
    { bg: '#ecfdf5', color: '#047857' },
    { bg: '#f5f3ff', color: '#6d28d9' },
    { bg: '#fffbeb', color: '#b45309' },
    { bg: '#fdf2f8', color: '#be185d' },
    { bg: '#f0fdfa', color: '#0f766e' },
    { bg: '#fff1f2', color: '#be123c' },
    { bg: '#f0f9ff', color: '#0369a1' },
  ];

  const getAvatarColor = (name) => {
    if (!name) return AVATAR_COLORS[0];
    let hash = 0;
    for (let i = 0; i < name.length; i++) {
      hash = name.charCodeAt(i) + ((hash << 5) - hash);
    }
    return AVATAR_COLORS[Math.abs(hash) % AVATAR_COLORS.length];
  };

  return (
    <div className="landify-card">
      <div className="card-header-row">
        <h3 className="card-title">Team Activity</h3>
        <button type="button" className="link-icon-btn" title="View activity log">
          <MessageSquare size={16} />
        </button>
      </div>

      <div className="activity-feed-list">
        {feeds.map((feed) => {
          const avColor = getAvatarColor(feed.doer.name);
          const initials = getInitials(feed.doer.name);
          return (
            <div key={feed.id} className="activity-feed-item">
              <div
                className="feed-user-avatar-badge"
                style={{ backgroundColor: avColor.bg, color: avColor.color }}
              >
                {initials}
              </div>
              <div className="feed-text-col">
                <span className="feed-user-name">{feed.doer.name}</span>
                <span className="feed-action-text">{feed.action}</span>
              </div>
              <span className="feed-time-pill">{feed.time}</span>
            </div>
          );
        })}
      </div>
    </div>
  );
};
