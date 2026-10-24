import React, { useState } from 'react';
import { ChevronDown } from 'lucide-react';
import { LandifyMetricCards } from '../dashboard/LandifyMetricCards.jsx';
import { TaskGrowthChart } from '../dashboard/TaskGrowthChart.jsx';
import { RecentExecutionsTable } from '../dashboard/RecentExecutionsTable.jsx';
import { PriorityTasksList } from '../dashboard/PriorityTasksList.jsx';
import { TeamActivityFeed } from '../dashboard/TeamActivityFeed.jsx';

export const DashboardView = ({
  tasks = [],
  onViewAllTasks,
  onOpenDetailModal,
  onUpdateTaskStatus,
}) => {
  const [timeFilter, setTimeFilter] = useState('This Week');

  return (
    <div className="landify-dashboard-view">
      {/* Top Title & Filter Bar matching Screen 1 */}
      <div className="view-title-bar">
        <h2 className="view-main-title">Dashboard</h2>
        <div className="dropdown-trigger-pill">
          <span>{timeFilter}</span>
          <ChevronDown size={14} />
        </div>
      </div>

      {/* 4 Metric Cards Row matching Screen 1 */}
      <LandifyMetricCards tasks={tasks} />

      {/* Two-Column Grid: 70% Left + 30% Right */}
      <div className="landify-main-columns-grid">
        {/* Left Column (Charts & Reports) */}
        <div className="column-left">
          <TaskGrowthChart />
          <RecentExecutionsTable 
            tasks={tasks} 
            onOpenDetailModal={onOpenDetailModal}
            onUpdateTaskStatus={onUpdateTaskStatus}
          />
        </div>

        {/* Right Column (Priority Items & Feed) */}
        <div className="column-right">
          <PriorityTasksList 
            tasks={tasks} 
            onViewAllTasks={onViewAllTasks}
            onOpenDetailModal={onOpenDetailModal}
            onUpdateTaskStatus={onUpdateTaskStatus}
          />
          <TeamActivityFeed />
        </div>
      </div>
    </div>
  );
};
