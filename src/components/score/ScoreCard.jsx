import React from 'react';
import { Award, TrendingUp, TrendingDown, CheckCircle2, Clock, AlertTriangle, AlertOctagon } from 'lucide-react';
import { formatScore } from '../../utils/score.js';

const BRAND = '#2E6FA0';
const BRAND_LIGHT = '#edf5fb';
const BRAND_BORDER = '#deeaf4';

const getTier = (s) => s > 80 ? 'Top Performer' : s > 40 ? 'Excellent' : s > 0 ? 'On Track' : s > -20 ? 'Needs Focus' : 'Critical';

export const ScoreCard = ({ user, score = 0, stats = {} }) => {
  const isNegative = score < 0;
  const initials = user?.name ? user.name.split(' ').map(n => n[0]).join('').slice(0, 2) : 'U';
  const avatarBg = (user?.role === 'super_admin' || user?.backendRole === 'super_admin') ? '#7c3aed' : (user?.role === 'admin' || user?.backendRole === 'admin') ? '#c2410c' : user?.role === 'manager' ? BRAND : '#059669';
  const roleDisplay = user?.roleLabel || ((user?.role === 'super_admin' || user?.backendRole === 'super_admin') ? 'Super Admin' : (user?.role === 'admin' || user?.backendRole === 'admin') ? 'Admin' : user?.role === 'hod' ? 'HOD' : user?.role === 'manager' ? 'Manager' : 'Employee');
  const tier = getTier(score);

  const metrics = [
    { label: 'On-Time', val: stats.onTime || 0, pts: '+10', Icon: CheckCircle2, bg: '#f0fdf4', c: '#15803d', bd: '#bbf7d0' },
    { label: 'Late',    val: stats.late || 0,    pts: '-5',  Icon: Clock,         bg: '#fffbeb', c: '#d97706', bd: '#fde68a' },
    { label: 'Delayed', val: stats.delayed || 0, pts: '-10', Icon: AlertTriangle, bg: '#fff7ed', c: '#ea580c', bd: '#fed7aa' },
    { label: 'Missed',  val: stats.missed || 0,  pts: '-15', Icon: AlertOctagon,  bg: '#fff1f2', c: '#dc2626', bd: '#fecdd3' },
  ];

  return (
    <div style={{
      background: '#ffffff',
      border: '1.5px solid #e0edf5',
      borderRadius: 16,
      overflow: 'hidden',
      boxShadow: '0 1px 3px rgba(46,111,160,0.06)'
    }}>
      {/* Header */}
      <div style={{
        padding: '14px 16px',
        background: '#f8fbfe',
        borderBottom: `1.5px solid ${BRAND_BORDER}`,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        gap: 10
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, minWidth: 0 }}>
          <div style={{
            width: 36,
            height: 36,
            borderRadius: 10,
            background: avatarBg,
            color: '#ffffff',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            fontSize: 13,
            fontWeight: 800,
            flexShrink: 0
          }}>
            {initials}
          </div>
          <div style={{ minWidth: 0 }}>
            <div style={{ fontSize: 13.5, fontWeight: 800, color: '#0d2137', lineHeight: 1.2, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
              {user?.name || 'Rahul Sharma'}
            </div>
            <div style={{ fontSize: 11, color: '#5a7d96', fontWeight: 600, marginTop: 2 }}>
              {roleDisplay} • <span style={{ color: '#8bafc4' }}>{user?.department || 'Operations'}</span>
            </div>
          </div>
        </div>

        <div style={{
          padding: '4px 10px',
          borderRadius: 99,
          fontSize: 11,
          fontWeight: 800,
          display: 'flex',
          alignItems: 'center',
          gap: 4,
          flexShrink: 0,
          background: isNegative ? '#fff1f2' : score > 50 ? '#f0fdf4' : BRAND_LIGHT,
          color: isNegative ? '#dc2626' : score > 50 ? '#15803d' : BRAND,
          border: `1px solid ${isNegative ? '#fecdd3' : score > 50 ? '#bbf7d0' : BRAND_BORDER}`
        }}>
          <Award size={13} /> {tier}
        </div>
      </div>

      {/* Score Balance */}
      <div style={{ padding: '16px 18px 14px' }}>
        <span style={{
          fontSize: 10.5,
          fontWeight: 800,
          textTransform: 'uppercase',
          letterSpacing: '0.08em',
          color: '#8bafc4',
          display: 'block',
          marginBottom: 6
        }}>
          Performance Score Balance
        </span>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 6 }}>
          <div style={{
            fontSize: 38,
            fontWeight: 900,
            letterSpacing: '-0.04em',
            color: isNegative ? '#dc2626' : BRAND,
            lineHeight: 1
          }}>
            {formatScore(score)}
          </div>
          <div style={{
            padding: 9,
            borderRadius: 10,
            background: isNegative ? '#fff1f2' : BRAND_LIGHT,
            color: isNegative ? '#dc2626' : BRAND,
            border: `1px solid ${isNegative ? '#fecdd3' : BRAND_BORDER}`
          }}>
            {isNegative ? <TrendingDown size={20} /> : <TrendingUp size={20} />}
          </div>
        </div>
        <div style={{ fontSize: 11, color: '#8bafc4', fontWeight: 500 }}>
          On-Time +10 · Late -5 · Delayed -10 · Missed -15
        </div>
      </div>

      {/* 4 Metrics Row */}
      <div style={{
        display: 'grid',
        gridTemplateColumns: 'repeat(4, 1fr)',
        borderTop: `1.5px solid ${BRAND_BORDER}`,
        background: '#ffffff'
      }}>
        {metrics.map((m, i) => (
          <div
            key={i}
            style={{
              padding: '11px 4px',
              textAlign: 'center',
              borderRight: i < 3 ? `1px solid ${BRAND_BORDER}` : 'none',
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              gap: 3
            }}
          >
            <div style={{
              background: m.bg,
              color: m.c,
              padding: 4,
              borderRadius: 6,
              border: `1px solid ${m.bd}`,
              display: 'flex'
            }}>
              <m.Icon size={13} />
            </div>
            <span style={{ fontSize: 10, color: '#5a7d96', fontWeight: 700 }}>{m.label}</span>
            <span style={{ fontSize: 17, fontWeight: 900, color: m.c, lineHeight: 1 }}>{m.val}</span>
            <span style={{ fontSize: 10, fontWeight: 800, color: m.c }}>{m.pts}</span>
          </div>
        ))}
      </div>
    </div>
  );
};
