import React from 'react';
import { Routes, Route, Link } from 'react-router-dom';
import { TaskLayout } from '../components/layout/TaskLayout.jsx';
import { Factory, ArrowLeft } from 'lucide-react';

const ModulePlaceholder = ({ title, description, icon: Icon }) => (
  <TaskLayout>
    <div style={{
      display: 'flex',
      flexDirection: 'column',
      alignItems: 'center',
      justifyContent: 'center',
      minHeight: '60vh',
      textAlign: 'center',
      padding: '40px 20px',
      color: '#334155'
    }}>
      <div style={{
        width: '72px',
        height: '72px',
        borderRadius: '16px',
        background: '#eff6ff',
        color: '#2563eb',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        marginBottom: '20px',
        boxShadow: '0 4px 12px rgba(37, 99, 235, 0.12)'
      }}>
        <Icon size={36} />
      </div>
      <h2 style={{ fontSize: '24px', fontWeight: '700', color: '#0f172a', marginBottom: '8px' }}>
        {title}
      </h2>
      <p style={{ fontSize: '15px', color: '#64748b', maxWidth: '480px', marginBottom: '24px', lineHeight: 1.5 }}>
        {description}
      </p>
      <Link
        to="/tasks/dashboard"
        style={{
          display: 'inline-flex',
          alignItems: 'center',
          gap: '8px',
          padding: '10px 20px',
          backgroundColor: '#2E6FA0',
          color: '#ffffff',
          borderRadius: '8px',
          fontSize: '14px',
          fontWeight: '600',
          textDecoration: 'none',
          transition: 'background-color 0.2s ease'
        }}
      >
        <ArrowLeft size={16} />
        Back to Task Dashboard
      </Link>
    </div>
  </TaskLayout>
);

import { ErpDashboard } from '../pages/erp/ErpDashboard.jsx';

export const ErpRoutes = () => {
  return (
    <Routes>
      <Route
        path="/dashboard"
        element={
          <TaskLayout>
            <ErpDashboard />
          </TaskLayout>
        }
      />
      <Route
        path="/"
        element={
          <TaskLayout>
            <ErpDashboard />
          </TaskLayout>
        }
      />
      <Route
        path="*"
        element={
          <ModulePlaceholder
            title="ERP Sub-Module"
            description="This ERP sub-module is being connected to the new operations hub."
            icon={Factory}
          />
        }
      />
    </Routes>
  );
};

export default ErpRoutes;

