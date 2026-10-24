import React, { useState } from 'react';
import { ChevronDown } from 'lucide-react';

export const TaskGrowthChart = () => {
  const [period, setPeriod] = useState('Yearly');

  const months = [
    { name: 'Jan', val: 18, height: 36 },
    { name: 'Feb', val: 22, height: 44 },
    { name: 'Mar', val: 19, height: 38 },
    { name: 'Apr', val: 26, height: 52 },
    { name: 'May', val: 24, height: 48 },
    { name: 'Jun', val: 34, height: 68, active: true },
    { name: 'Jul', val: 28, height: 56 },
    { name: 'Aug', val: 31, height: 62 },
    { name: 'Sep', val: 25, height: 50 },
    { name: 'Oct', val: 30, height: 60 },
    { name: 'Nov', val: 27, height: 54 },
    { name: 'Dec', val: 35, height: 70 },
  ];

  return (
    <div className="landify-card">
      <div className="card-header-row">
        <h3 className="card-title">Task Completion Growth</h3>
        <div className="dropdown-trigger-pill">
          <span>{period}</span>
          <ChevronDown size={14} />
        </div>
      </div>

      <div className="chart-canvas-wrap">
        {/* Y-Axis Labels */}
        <div className="chart-y-axis">
          <span>50</span>
          <span>40</span>
          <span>30</span>
          <span>20</span>
          <span>10</span>
          <span>0</span>
        </div>

        {/* Chart Drawing Area */}
        <div className="chart-bars-line-area">
          {/* SVG Line Overlay */}
          <svg className="chart-svg-curve" viewBox="0 0 520 180" preserveAspectRatio="none">
            <defs>
              <linearGradient id="chartLineGrad" x1="0%" y1="0%" x2="100%" y2="0%">
                <stop offset="0%" stopColor="#3b82f6" />
                <stop offset="100%" stopColor="#2563eb" />
              </linearGradient>
            </defs>
            {/* Smooth Spline Path */}
            <path
              d="M 20 130 Q 65 110 110 120 T 195 90 T 285 50 T 370 70 T 455 60 T 500 45"
              fill="none"
              stroke="url(#chartLineGrad)"
              strokeWidth="3"
            />
            {/* Dots */}
            {[
              { cx: 20, cy: 130 },
              { cx: 65, cy: 110 },
              { cx: 110, cy: 120 },
              { cx: 155, cy: 100 },
              { cx: 195, cy: 90 },
              { cx: 240, cy: 75 },
              { cx: 285, cy: 50 },
              { cx: 330, cy: 65 },
              { cx: 370, cy: 70 },
              { cx: 415, cy: 80 },
              { cx: 455, cy: 60 },
              { cx: 500, cy: 45 },
            ].map((pt, idx) => (
              <circle
                key={idx}
                cx={pt.cx}
                cy={pt.cy}
                r={idx === 6 ? "5" : "3.5"}
                fill={idx === 6 ? "#2563eb" : "#ffffff"}
                stroke="#2563eb"
                strokeWidth="2.5"
              />
            ))}
          </svg>

          {/* Bar Columns */}
          <div className="chart-bars-row">
            {months.map((m, idx) => (
              <div key={m.name} className={`chart-col-item ${m.active ? 'active-col' : ''}`}>
                {m.active && (
                  <div className="chart-floating-tooltip">
                    <span className="tooltip-val">34 Completed</span>
                    <span className="tooltip-date">Jun 2026</span>
                  </div>
                )}
                <div className="bar-track">
                  <div 
                    className={`bar-fill ${m.active ? 'active-bar' : ''}`} 
                    style={{ height: `${m.height}%` }}
                  />
                </div>
                <span className="chart-x-label">{m.name}</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};
