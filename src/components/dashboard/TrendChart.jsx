import React, { useState } from 'react';
import { MoreHorizontal } from 'lucide-react';

export const TrendChart = () => {
  const [hoveredPoint, setHoveredPoint] = useState(null);

  const points1 = [
    { x: 30, y: 155, label: '1H', v1: 6, v2: 9 },
    { x: 80, y: 140, label: '2H', v1: 9, v2: 11 },
    { x: 140, y: 95, label: '3H', v1: 14, v2: 8 },
    { x: 200, y: 70, label: '4H', v1: 16, v2: 4 },
    { x: 260, y: 100, label: '5H', v1: 13, v2: 7 },
    { x: 320, y: 150, label: '6H', v1: 7, v2: 12 },
    { x: 380, y: 160, label: '7H', v1: 6, v2: 15 },
    { x: 440, y: 135, label: '8H', v1: 10, v2: 17 },
    { x: 500, y: 95, label: '9H', v1: 14, v2: 16 },
    { x: 560, y: 65, label: '10H', v1: 17, v2: 13 },
    { x: 620, y: 80, label: '11H', v1: 15, v2: 9 },
    { x: 670, y: 140, label: '12H', v1: 8, v2: 5 },
  ];

  return (
    <div className="chart-card">
      <div className="chart-header">
        <div className="chart-title-wrap">
          <h3 className="chart-title">Task Completion & Efficiency By Hour</h3>
        </div>
        <div className="chart-legend-wrap">
          <div className="legend-item">
            <span className="legend-dot green" />
            <span className="legend-text">On-time (units)</span>
          </div>
          <div className="legend-item">
            <span className="legend-dot coral" />
            <span className="legend-text">Delayed / Overdue</span>
          </div>
          <button className="chart-more-btn" type="button" title="Chart options">
            <MoreHorizontal size={16} />
          </button>
        </div>
      </div>

      <div className="chart-body">
        <svg viewBox="0 0 700 220" className="trend-svg" preserveAspectRatio="none">
          <defs>
            <linearGradient id="greenGrad" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#059669" stopOpacity="0.18" />
              <stop offset="100%" stopColor="#059669" stopOpacity="0.0" />
            </linearGradient>
            <linearGradient id="coralGrad" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#f43f5e" stopOpacity="0.12" />
              <stop offset="100%" stopColor="#f43f5e" stopOpacity="0.0" />
            </linearGradient>
          </defs>

          {/* Grid lines */}
          <line x1="30" y1="40" x2="680" y2="40" stroke="#f1f5f9" strokeDasharray="3 3" />
          <line x1="30" y1="80" x2="680" y2="80" stroke="#f1f5f9" strokeDasharray="3 3" />
          <line x1="30" y1="120" x2="680" y2="120" stroke="#f1f5f9" strokeDasharray="3 3" />
          <line x1="30" y1="160" x2="680" y2="160" stroke="#f1f5f9" strokeDasharray="3 3" />
          <line x1="30" y1="200" x2="680" y2="200" stroke="#e2e8f0" />

          {/* Center reference dash line */}
          <line x1="320" y1="40" x2="320" y2="200" stroke="#cbd5e1" strokeDasharray="4 4" strokeWidth="1" />

          {/* Y Axis Labels */}
          <text x="5" y="44" className="svg-axis-label">20</text>
          <text x="5" y="84" className="svg-axis-label">16</text>
          <text x="5" y="124" className="svg-axis-label">12</text>
          <text x="12" y="164" className="svg-axis-label">8</text>
          <text x="12" y="204" className="svg-axis-label">4</text>

          {/* Curve 1 - Green */}
          <path
            d="M 30 155 C 90 120, 140 70, 200 70 C 260 70, 310 160, 380 160 C 450 160, 520 65, 570 65 C 620 65, 650 110, 680 140"
            fill="none"
            stroke="#059669"
            strokeWidth="3.2"
            strokeLinecap="round"
          />

          {/* Curve 2 - Coral */}
          <path
            d="M 30 130 C 60 110, 90 120, 130 150 C 170 185, 230 185, 270 140 C 330 75, 410 75, 470 95 C 550 120, 620 170, 680 190"
            fill="none"
            stroke="#f43f5e"
            strokeWidth="3.2"
            strokeLinecap="round"
          />

          {points1.map((p, idx) => (
            <g key={idx} className="chart-point-group">
              <circle
                cx={p.x}
                cy={p.y}
                r="4"
                fill="#059669"
                stroke="#ffffff"
                strokeWidth="2"
                className="chart-circle"
                onMouseEnter={() => setHoveredPoint({ x: p.x, y1: p.v1, y2: p.v2, label: p.label })}
                onMouseLeave={() => setHoveredPoint(null)}
              />
              <text x={p.x - 6} y="215" className="svg-x-label">{p.label}</text>
            </g>
          ))}
        </svg>

        {hoveredPoint && (
          <div 
            className="chart-tooltip" 
            style={{ left: `${(hoveredPoint.x / 700) * 100}%` }}
          >
            <span className="tooltip-time">{hoveredPoint.label}</span>
            <div className="tooltip-row green">
              <span>On-Time:</span> <strong>{hoveredPoint.y1} tasks</strong>
            </div>
            <div className="tooltip-row red">
              <span>Delayed:</span> <strong>{hoveredPoint.y2} tasks</strong>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
