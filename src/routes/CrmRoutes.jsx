import React from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import { CrmProvider, useCrm } from '../context/CrmContext.jsx';
import { CrmProtectedRoute } from './CrmProtectedRoute.jsx';
import { CheckCircle2, AlertCircle, Info, X } from 'lucide-react';

// CRM Pages
import { CrmDashboard } from '../pages/crm/CrmDashboard.jsx';
import { CrmLeads } from '../pages/crm/CrmLeads.jsx';
import { CrmLeadDetail } from '../pages/crm/CrmLeadDetail.jsx';
import { CrmCustomers } from '../pages/crm/CrmCustomers.jsx';
import { CrmFollowups } from '../pages/crm/CrmFollowups.jsx';
import { CrmQuotations } from '../pages/crm/CrmQuotations.jsx';
import { CrmQuotationCreateEdit } from '../pages/crm/CrmQuotationCreateEdit.jsx';
import { CrmQuotationDetail } from '../pages/crm/CrmQuotationDetail.jsx';
import { CrmSamples } from '../pages/crm/CrmSamples.jsx';
import { CrmOrders } from '../pages/crm/CrmOrders.jsx';
import { CrmPayments } from '../pages/crm/CrmPayments.jsx';
import { CrmCustomerService } from '../pages/crm/CrmCustomerService.jsx';
import { CrmTickets } from '../pages/crm/CrmTickets.jsx';
import { CrmCustomerHistory } from '../pages/crm/CrmCustomerHistory.jsx';
import { CrmReports } from '../pages/crm/CrmReports.jsx';
import { CrmSettings } from '../pages/crm/CrmSettings.jsx';
import { CrmLayout } from '../components/crm/layout/CrmLayout.jsx';
import { CrmCommunication } from '../pages/crm/CrmCommunication.jsx';

export const CrmRoutes = () => {
  return (
    <CrmProvider>
      <CrmLayout>
        <Routes>
          <Route path="/" element={<Navigate to="/crm/dashboard" replace />} />
          <Route path="/dashboard" element={<CrmProtectedRoute requiredPermission={{ module: 'dashboard', action: 'view' }}><CrmDashboard /></CrmProtectedRoute>} />
          <Route path="/leads" element={<CrmProtectedRoute requiredPermission={{ module: 'leads', action: 'view' }}><CrmLeads /></CrmProtectedRoute>} />
          <Route path="/leads/:id" element={<CrmProtectedRoute requiredPermission={{ module: 'leads', action: 'view' }}><CrmLeadDetail /></CrmProtectedRoute>} />
          <Route path="/customers" element={<CrmProtectedRoute requiredPermission={{ module: 'customers', action: 'view' }}><CrmCustomers /></CrmProtectedRoute>} />
          <Route path="/followups" element={<CrmProtectedRoute requiredPermission={{ module: 'followups', action: 'view' }}><CrmFollowups /></CrmProtectedRoute>} />
          <Route path="/quotations" element={<CrmProtectedRoute requiredPermission={{ module: 'quotations', action: 'view' }}><CrmQuotations /></CrmProtectedRoute>} />
          <Route path="/quotations/new" element={<CrmProtectedRoute requiredPermission={{ module: 'quotations', action: 'create' }}><CrmQuotationCreateEdit /></CrmProtectedRoute>} />
          <Route path="/quotations/:id/edit" element={<CrmProtectedRoute requiredPermission={{ module: 'quotations', action: 'edit' }}><CrmQuotationCreateEdit /></CrmProtectedRoute>} />
          <Route path="/quotations/:id" element={<CrmProtectedRoute requiredPermission={{ module: 'quotations', action: 'view' }}><CrmQuotationDetail /></CrmProtectedRoute>} />
          <Route path="/samples" element={<CrmProtectedRoute requiredPermission={{ module: 'samples', action: 'view' }}><CrmSamples /></CrmProtectedRoute>} />
          <Route path="/orders" element={<CrmProtectedRoute requiredPermission={{ module: 'orders', action: 'view' }}><CrmOrders /></CrmProtectedRoute>} />
          <Route path="/payments" element={<CrmProtectedRoute requiredPermission={{ module: 'payments', action: 'view' }}><CrmPayments /></CrmProtectedRoute>} />
          <Route path="/service" element={<Navigate to="/crm/customer-service" replace />} />
          <Route path="/customer-service" element={<CrmProtectedRoute requiredPermission={{ module: 'service', action: 'view' }}><CrmCustomerService /></CrmProtectedRoute>} />
          <Route path="/communication" element={<CrmProtectedRoute requiredPermission={{ module: 'communication', action: 'view' }}><CrmCommunication /></CrmProtectedRoute>} />
          <Route path="/tickets" element={<CrmProtectedRoute requiredPermission={{ module: 'service', action: 'view' }}><CrmTickets /></CrmProtectedRoute>} />
          <Route path="/history" element={<CrmProtectedRoute requiredPermission={{ module: 'history', action: 'view' }}><CrmCustomerHistory /></CrmProtectedRoute>} />
          <Route path="/reports" element={<CrmProtectedRoute requiredPermission={{ module: 'reports', action: 'view' }}><CrmReports /></CrmProtectedRoute>} />
          <Route path="/settings" element={<CrmProtectedRoute requiredPermission={{ module: 'settings', action: 'view' }}><Navigate to="/tasks/settings?tab=settings" replace /></CrmProtectedRoute>} />
          <Route path="*" element={<Navigate to="/crm/dashboard" replace />} />
        </Routes>
      </CrmLayout>
    </CrmProvider>
  );
};

export default CrmRoutes;
