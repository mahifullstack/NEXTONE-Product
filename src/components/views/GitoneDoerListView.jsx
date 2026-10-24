import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Users, Search, Mail, Phone, Building, Award, TrendingUp } from 'lucide-react';
import { DOER_LIST } from '../../data/mockTasks.js';

export const GitoneDoerListView = () => {
  const navigate = useNavigate();
  const [search, setSearch] = useState('');

  const filtered = DOER_LIST.filter(d => 
    d.name.toLowerCase().includes(search.toLowerCase()) ||
    d.department.toLowerCase().includes(search.toLowerCase()) ||
    d.email.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div style={{ background: '#f8fafc', minHeight: 'calc(100vh - 75px)', display: 'flex', flexDirection: 'column' }}>
      
      {/* ── Top Bar ── */}
      <div style={{
        background: '#ffffff',
        borderBottom: '1px solid #e2e8f0',
        padding: '12px 24px',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between'
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          <div style={{
            width: 38, height: 38, borderRadius: 8,
            background: '#e0f2fe', color: '#0369a1',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            border: '1.5px solid #bae6fd'
          }}>
            <Users size={20} />
          </div>
          <div>
            <h1 style={{ margin: 0, fontSize: 17, fontWeight: 800, color: '#0f172a' }}>
              GITONE V1.0 — Doer Directory
            </h1>
            <p style={{ margin: '2px 0 0', fontSize: 11.5, color: '#64748b' }}>
              Enterprise team roster, operational departments and individual performance tracking
            </p>
          </div>
        </div>

        <div style={{ position: 'relative', width: 260 }}>
          <Search size={14} style={{ position: 'absolute', left: 10, top: 9, color: '#94a3b8' }} />
          <input
            type="text"
            placeholder="Search employee or dept..."
            value={search}
            onChange={e => setSearch(e.target.value)}
            style={{
              width: '100%',
              padding: '6px 12px 6px 32px',
              borderRadius: 6,
              border: '1px solid #cbd5e1',
              fontSize: 12.5,
              outline: 'none'
            }}
          />
        </div>
      </div>

      {/* ── Doer Cards Grid ── */}
      <div style={{ flex: 1, padding: '24px', overflowY: 'auto' }}>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(320px, 1fr))', gap: 16 }}>
          {filtered.map(doer => (
            <div
              key={doer.id}
              style={{
                background: '#ffffff',
                borderRadius: 10,
                border: '1.5px solid #e2e8f0',
                padding: '18px',
                boxShadow: '0 1px 3px rgba(0,0,0,0.03)',
                display: 'flex',
                flexDirection: 'column',
                justifyContent: 'space-between',
                gap: 14
              }}
            >
              <div>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 10 }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                    <div style={{
                      width: 40, height: 40, borderRadius: '50%',
                      background: '#0284c7', color: '#ffffff',
                      display: 'flex', alignItems: 'center', justifyContent: 'center',
                      fontWeight: 800, fontSize: 14
                    }}>
                      {doer.name.charAt(0)}
                    </div>
                    <div>
                      <div style={{ fontWeight: 800, fontSize: 15, color: '#0f172a' }}>{doer.name}</div>
                      <div style={{ fontSize: 11.5, color: '#64748b' }}>{doer.role || 'Team Member'}</div>
                    </div>
                  </div>

                  <span style={{
                    padding: '3px 8px',
                    borderRadius: 4,
                    fontSize: 12,
                    fontWeight: 700,
                    background: doer.score >= 50 ? '#ecfdf5' : '#fff1f2',
                    color: doer.score >= 50 ? '#059669' : '#e11d48',
                    border: doer.score >= 50 ? '1px solid #a7f3d0' : '1px solid #fecdd3'
                  }}>
                    {doer.score?.toFixed(2) || '0.00'}%
                  </span>
                </div>

                <div style={{ display: 'flex', flexDirection: 'column', gap: 6, fontSize: 12, color: '#475569', marginTop: 8 }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                    <Building size={13} color="#94a3b8" />
                    <span><strong>Dept:</strong> {doer.department}</span>
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                    <Mail size={13} color="#94a3b8" />
                    <span style={{ color: '#0284c7' }}>{doer.email}</span>
                  </div>
                </div>
              </div>

              {/* Task Metrics Bar */}
              <div style={{
                background: '#f8fafc',
                padding: '10px 12px',
                borderRadius: 6,
                border: '1px solid #f1f5f9',
                display: 'grid',
                gridTemplateColumns: 'repeat(4, 1fr)',
                textAlign: 'center',
                gap: 4
              }}>
                <div>
                  <div style={{ fontSize: 10.5, color: '#64748b' }}>Assigned</div>
                  <div style={{ fontSize: 13, fontWeight: 700, color: '#0f172a' }}>{doer.totalTask}</div>
                </div>
                <div>
                  <div style={{ fontSize: 10.5, color: '#64748b' }}>Done</div>
                  <div style={{ fontSize: 13, fontWeight: 700, color: '#0f172a' }}>{doer.totalDone}</div>
                </div>
                <div>
                  <div style={{ fontSize: 10.5, color: '#64748b' }}>On-Time</div>
                  <div style={{ fontSize: 13, fontWeight: 700, color: '#059669' }}>{doer.onTime}</div>
                </div>
                <div>
                  <div style={{ fontSize: 10.5, color: '#64748b' }}>Delayed</div>
                  <div style={{ fontSize: 13, fontWeight: 700, color: '#d97706' }}>{doer.delayed}</div>
                </div>
              </div>

              <button
                onClick={() => navigate('/tasks/doer-score')}
                style={{
                  width: '100%',
                  background: '#f1f5f9',
                  border: '1px solid #cbd5e1',
                  padding: '6px 0',
                  borderRadius: 6,
                  fontSize: 12,
                  fontWeight: 600,
                  color: '#0f172a',
                  cursor: 'pointer',
                  textAlign: 'center'
                }}
              >
                Inspect Scorecard &rarr;
              </button>
            </div>
          ))}
        </div>
      </div>

      {/* ── Bottom Sheet Tab Bar (Matches Bottom Tabs in Screenshot 3, 4, 5) ── */}
      <div style={{
        background: '#ffffff',
        borderTop: '1px solid #e2e8f0',
        padding: '6px 20px',
        display: 'flex',
        alignItems: 'center',
        gap: 6,
        fontSize: 12.5,
        fontWeight: 600
      }}>
        <button
          style={{
            padding: '6px 14px',
            border: 'none',
            borderRadius: 4,
            background: '#e0f2fe',
            color: '#0369a1',
            fontWeight: 700,
            borderBottom: '2px solid #0284c7'
          }}
        >
          Doer List
        </button>

        <button
          onClick={() => navigate('/tasks/task-list')}
          style={{ padding: '6px 14px', border: 'none', borderRadius: 4, background: 'transparent', color: '#64748b', cursor: 'pointer' }}
        >
          Task List
        </button>

        <button
          onClick={() => navigate('/tasks/master-sheet')}
          style={{ padding: '6px 14px', border: 'none', borderRadius: 4, background: 'transparent', color: '#64748b', cursor: 'pointer' }}
        >
          Master
        </button>

        <button
          onClick={() => navigate('/tasks/doer-score')}
          style={{ padding: '6px 14px', border: 'none', borderRadius: 4, background: 'transparent', color: '#64748b', cursor: 'pointer' }}
        >
          Score
        </button>

        <button
          onClick={() => navigate('/tasks/holidays')}
          style={{ padding: '6px 14px', border: 'none', borderRadius: 4, background: 'transparent', color: '#64748b', cursor: 'pointer' }}
        >
          Holiday List
        </button>
      </div>

    </div>
  );
};
