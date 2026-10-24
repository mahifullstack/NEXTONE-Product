import React from 'react';
import { MoreHorizontal, ArrowUpRight, ArrowDownRight, Home, FolderKanban, Award } from 'lucide-react';

export const MetricCard = ({
  title,
  value,
  change,
  isPositive,
  comparisonText = 'vs last month',
  iconType = 'blue',
}) => {
  const getIcon = () => {
    switch (iconType) {
      case 'amber':
        return (
          <div className="metric-icon-box amber">
            <FolderKanban size={18} />
          </div>
        );
      case 'pink':
        return (
          <div className="metric-icon-box pink">
            <Award size={18} />
          </div>
        );
      default:
        return (
          <div className="metric-icon-box blue">
            <Home size={18} />
          </div>
        );
    }
  };

  return (
    <div className="align-metric-card">
      <div className="metric-top-row">
        <div className="metric-title-wrap">
          {getIcon()}
          <span className="metric-title-text">{title}</span>
        </div>
        <button type="button" className="metric-more-btn" title="Options">
          <MoreHorizontal size={16} />
        </button>
      </div>

      <div className="metric-body">
        <span className="metric-big-number">{value}</span>
      </div>

      <div className="metric-footer">
        <div className={`metric-trend-inline ${isPositive ? 'positive' : 'negative'}`}>
          {isPositive ? <ArrowUpRight size={13} /> : <ArrowDownRight size={13} />}
          <span>{change}</span>
        </div>
        <span className="metric-comp-text">{comparisonText}</span>
      </div>
    </div>
  );
};
