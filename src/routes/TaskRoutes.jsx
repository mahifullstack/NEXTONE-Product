import React from 'react';
import { Routes, Route, Navigate, useLocation } from 'react-router-dom';
import { ProtectedRoute } from './ProtectedRoute.jsx';
import { TaskLayout } from '../components/layout/TaskLayout.jsx';
import { useTaskContext } from '../context/TaskContext.jsx';

// Auth Pages
import { LoginPage } from '../pages/auth/LoginPage.jsx';
import { ResetPasswordPage } from '../pages/auth/ResetPasswordPage.jsx';

// Task Management Pages
import { TaskDashboard } from '../pages/taskManagement/TaskDashboard.jsx';
import { MyTasks } from '../pages/taskManagement/MyTasks.jsx';
import { TeamTasks } from '../pages/taskManagement/TeamTasks.jsx';
import { AllTasks } from '../pages/taskManagement/AllTasks.jsx';
import { CreateTask } from '../pages/taskManagement/CreateTask.jsx';
import { TaskDetails } from '../pages/taskManagement/TaskDetails.jsx';
import { TaskCalendar } from '../pages/taskManagement/TaskCalendar.jsx';
import { TaskTypes } from '../pages/taskManagement/TaskTypes.jsx';
import { Holidays } from '../pages/taskManagement/Holidays.jsx';
import { Performance } from '../pages/taskManagement/Performance.jsx';
import { ScoreHistory } from '../pages/taskManagement/ScoreHistory.jsx';
import { Reports } from '../pages/taskManagement/Reports.jsx';

// Doer Score View
import { DoerScoreView } from '../components/views/DoerScoreView.jsx';

// Task Settings View
import { SettingsView } from '../components/views/SettingsView.jsx';

// Public Pages
import { PublicQrVerificationPage } from '../pages/public/PublicQrVerificationPage.jsx';

// User Management & Company Management Pages
import { UserManagement } from '../pages/taskManagement/UserManagement.jsx';
import { CompanyDirectory } from '../pages/taskManagement/CompanyDirectory.jsx';
import { CompanyDetails } from '../pages/taskManagement/CompanyDetails.jsx';

// ERP Routes
import { ErpRoutes } from './ErpRoutes.jsx';
import { CrmRoutes } from './CrmRoutes.jsx';

// Root redirect helper that preserves company query parameters
const RootRouteRedirect = () => {
  const location = useLocation();
  const { currentUser, isAuthChecking } = useTaskContext();

  if (isAuthChecking) return null;

  const searchParams = new URLSearchParams(location.search);
  const hasCompanyParam = searchParams.has('company') || searchParams.has('companyId');

  if (hasCompanyParam) {
    return <Navigate to={`/login${location.search}`} replace />;
  }

  if (currentUser) {
    return <Navigate to="/tasks/dashboard" replace />;
  }

  return <Navigate to="/login" replace />;
};

export const TaskRoutes = () => {
  const { currentUser, isAuthChecking, activeCompanyContext } = useTaskContext();

  if (isAuthChecking) {
    return (
      <div style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', backgroundColor: '#0f172a', color: '#94a3b8' }}>
        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '12px' }}>
          <div style={{ width: '32px', height: '32px', border: '3px solid #334155', borderTopColor: '#6366f1', borderRadius: '50%', animation: 'spin 0.8s linear infinite' }} />
          <style>{`@keyframes spin { 0% { transform: rotate(0deg); } 100% { transform: rotate(360deg); } }`}</style>
          <span style={{ fontSize: '14px', fontWeight: 500, color: '#cbd5e1' }}>Loading...</span>
        </div>
      </div>
    );
  }

  return (
    <Routes>
      {/* Public Routes */}
      <Route path="/login" element={<LoginPage />} />
      <Route path="/reset-password" element={<ResetPasswordPage />} />
      <Route path="/reset-password/:token" element={<ResetPasswordPage />} />
      <Route path="/qr/:qrCodeValue" element={<PublicQrVerificationPage />} />

      {/* Root redirects: redirect to /login with company query if present */}
      <Route path="/" element={<RootRouteRedirect />} />
      <Route path="/tasks" element={<RootRouteRedirect />} />

      {/* Doer Score — accessible by all permitted roles */}
      <Route
        path="/tasks/doer-score"
        element={
          <ProtectedRoute requiredPermission="view_doer_score">
            <TaskLayout>
              <DoerScoreView />
            </TaskLayout>
          </ProtectedRoute>
        }
      />

      {/* Core Task Management Routes (Protected) */}
      <Route
        path="/tasks/dashboard"
        element={
          <ProtectedRoute>
            <TaskLayout>
              <TaskDashboard />
            </TaskLayout>
          </ProtectedRoute>
        }
      />
      <Route
        path="/tasks/my-tasks"
        element={
          <ProtectedRoute requiredPermission="view_task">
            <TaskLayout>
              <MyTasks />
            </TaskLayout>
          </ProtectedRoute>
        }
      />
      <Route
        path="/tasks/team"
        element={
          <ProtectedRoute requiredRole="manager">
            <TaskLayout>
              <TeamTasks />
            </TaskLayout>
          </ProtectedRoute>
        }
      />
      <Route
        path="/tasks/all"
        element={
          <ProtectedRoute requiredPermission="view_task">
            <TaskLayout>
              <AllTasks />
            </TaskLayout>
          </ProtectedRoute>
        }
      />
      {/* Create & Edit Task (Unified Full Form) */}
      <Route
        path="/tasks/create"
        element={
          <ProtectedRoute requiredPermission="create_task">
            <TaskLayout>
              <CreateTask />
            </TaskLayout>
          </ProtectedRoute>
        }
      />
      <Route
        path="/tasks/:id/edit"
        element={
          <ProtectedRoute requiredPermission="edit_task">
            <TaskLayout>
              <CreateTask />
            </TaskLayout>
          </ProtectedRoute>
        }
      />
      <Route
        path="/tasks/edit/:id"
        element={
          <ProtectedRoute requiredPermission="edit_task">
            <TaskLayout>
              <CreateTask />
            </TaskLayout>
          </ProtectedRoute>
        }
      />
      <Route
        path="/tasks/calendar"
        element={
          <ProtectedRoute requiredPermission="view_task">
            <TaskLayout>
              <TaskCalendar />
            </TaskLayout>
          </ProtectedRoute>
        }
      />
      <Route
        path="/tasks/types"
        element={
          <ProtectedRoute requiredRole="admin">
            <TaskLayout>
              <TaskTypes />
            </TaskLayout>
          </ProtectedRoute>
        }
      />
      <Route
        path="/tasks/holidays"
        element={
          <ProtectedRoute requiredPermission="manage_holidays">
            <TaskLayout>
              <Holidays />
            </TaskLayout>
          </ProtectedRoute>
        }
      />
      <Route
        path="/tasks/performance"
        element={
          <ProtectedRoute>
            <TaskLayout>
              <Performance />
            </TaskLayout>
          </ProtectedRoute>
        }
      />
      <Route
        path="/tasks/score-history"
        element={
          <ProtectedRoute>
            <TaskLayout>
              <ScoreHistory />
            </TaskLayout>
          </ProtectedRoute>
        }
      />
      <Route
        path="/tasks/reports"
        element={
          <ProtectedRoute requiredPermission="view_task_reports">
            <TaskLayout>
              <Reports />
            </TaskLayout>
          </ProtectedRoute>
        }
      />
      <Route
        path="/tasks/settings"
        element={
          <ProtectedRoute requiredRole="admin">
            <TaskLayout>
              <SettingsView />
            </TaskLayout>
          </ProtectedRoute>
        }
      />
      {/* Company Management (Super Admin & Enterprise Directory strictly) */}
      <Route
        path="/tasks/companies"
        element={
          <ProtectedRoute>
            <TaskLayout>
              {currentUser?.role === 'super_admin' || currentUser?.backendRole === 'super_admin' ? (
                <CompanyDirectory />
              ) : (
                <Navigate to="/tasks/dashboard" replace />
              )}
            </TaskLayout>
          </ProtectedRoute>
        }
      />
      <Route
        path="/tasks/companies/:id"
        element={
          <ProtectedRoute>
            <TaskLayout>
              {currentUser?.role === 'super_admin' || currentUser?.backendRole === 'super_admin' ? (
                <CompanyDetails />
              ) : (
                <Navigate to="/tasks/dashboard" replace />
              )}
            </TaskLayout>
          </ProtectedRoute>
        }
      />
      <Route
        path="/tasks/users"
        element={
          <ProtectedRoute requiredPermission="manage_users">
            <TaskLayout>
              {currentUser?.role === 'super_admin' || currentUser?.backendRole === 'super_admin' ? (
                <Navigate to="/tasks/companies" replace />
              ) : (
                <UserManagement />
              )}
            </TaskLayout>
          </ProtectedRoute>
        }
      />
      <Route
        path="/tasks/roles"
        element={<Navigate to="/tasks/settings" replace />}
      />
      <Route
        path="/tasks/departments"
        element={<Navigate to="/tasks/settings?tab=departments" replace />}
      />
      <Route
        path="/tasks/designations"
        element={<Navigate to="/tasks/settings?tab=designations" replace />}
      />
      <Route
        path="/tasks/areas"
        element={<Navigate to="/tasks/settings?tab=areas" replace />}
      />
      <Route
        path="/admin/areas"
        element={<Navigate to="/tasks/settings?tab=areas" replace />}
      />
      <Route
        path="/tasks/plants"
        element={<Navigate to="/tasks/settings?tab=plants" replace />}
      />
      <Route
        path="/admin/plants"
        element={<Navigate to="/tasks/settings?tab=plants" replace />}
      />
      <Route
        path="/admin/plant-master"
        element={<Navigate to="/tasks/settings?tab=plants" replace />}
      />
      <Route
        path="/tasks/approvals"
        element={<Navigate to="/tasks/settings?tab=approvals" replace />}
      />
      <Route
        path="/admin/approvals"
        element={<Navigate to="/tasks/settings?tab=approvals" replace />}
      />
      <Route
        path="/admin"
        element={<Navigate to="/tasks/settings?tab=approvals" replace />}
      />
      <Route
        path="/tasks/:id"
        element={
          <ProtectedRoute>
            <TaskLayout>
              <TaskDetails />
            </TaskLayout>
          </ProtectedRoute>
        }
      />

      {/* ERP Modules */}
      <Route
        path="/erp/*"
        element={
          <ProtectedRoute>
            <ErpRoutes />
          </ProtectedRoute>
        }
      />
      {/* CRM Modules */}
      <Route
        path="/crm/*"
        element={
          <ProtectedRoute>
            <CrmRoutes />
          </ProtectedRoute>
        }
      />
      <Route path="/quotations/*" element={<Navigate to="/crm/quotations" replace />} />

      {/* Wildcard Fallback */}
      <Route
        path="*"
        element={
          isAuthChecking ? null : currentUser ? (
            <Navigate to="/tasks/dashboard" replace />
          ) : (
            <Navigate to="/login" replace />
          )
        }
      />
    </Routes>
  );
};
