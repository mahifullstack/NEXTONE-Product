import React from 'react';
import { CheckSquare, Clock, CheckCircle2, TrendingUp, TrendingDown, Award } from 'lucide-react';

export const LandifyMetricCards = ({ tasks = [] }) => {
  const totalTasks = tasks.length || 128;
  const activeTasks = tasks.filter((t) => t.status === 'Pending' || t.status === 'In Progress').length || 42;
  const completedTasks = tasks.filter((t) => t.status === 'Completed').length || 86;

  const cards = [
    {
      id: 'total',
      title: 'Total Tasks',
      value: totalTasks,
      trend: '+6.38%',
      trendLabel: 'Higher than last month',
      isPositive: true,
      icon: CheckSquare,
    },
    {
      id: 'active',
      title: 'Active Tasks',
      value: activeTasks,
      trend: '+4.5%',
      trendLabel: 'Higher than last month',
      isPositive: true,
      icon: Clock,
    },
    {
      id: 'completed',
      title: 'Completed Tasks',
      value: completedTasks,
      trend: '-8.15%',
      trendLabel: 'Less than last month',
      isPositive: false,
      icon: CheckCircle2,
    },
    {
      id: 'score',
      title: 'Avg Doer Score',
      value: '92.4%',
      trend: '+8.38%',
      trendLabel: 'Higher than last month',
      isPositive: true,
      icon: Award,
    },
  ];

  return (
    <div className="landify-metrics-grid">
      {cards.map((card) => {
        const Icon = card.icon;
        return (
          <div key={card.id} className="landify-metric-card">
            <div className="metric-icon-circle">
              <Icon size={18} />
            </div>
            <div className="metric-details">
              <span className="metric-label">{card.title}</span>
              <span className="metric-value-num">{card.value}</span>
              <div className="metric-trend-row">
                <span className={`trend-badge ${card.isPositive ? 'positive' : 'negative'}`}>
                  {card.isPositive ? <TrendingUp size={12} /> : <TrendingDown size={12} />}
                  <span>{card.trend}</span>
                </span>
                <span className="trend-text">{card.trendLabel}</span>
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
};
