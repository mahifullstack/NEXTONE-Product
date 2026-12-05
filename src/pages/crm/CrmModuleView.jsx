import React, { useState } from 'react';
import { useParams } from 'react-router-dom';
import { CrmDashboardView } from '../../components/crm/CrmDashboardView.jsx';
import { LeadsView } from '../../components/crm/LeadsView.jsx';
import { ScheduleFollowupView } from '../../components/crm/ScheduleFollowupView.jsx';
import { QuotationsView } from '../../components/crm/QuotationsView.jsx';
import { OrdersView } from '../../components/crm/OrdersView.jsx';
import { PaymentCollectionView } from '../../components/crm/PaymentCollectionView.jsx';
import { CustomerServiceView } from '../../components/crm/CustomerServiceView.jsx';
import { CrmReportsView } from '../../components/crm/CrmReportsView.jsx';
import { 
  INITIAL_LEADS, 
  INITIAL_FOLLOWUPS, 
  INITIAL_QUOTATIONS, 
  INITIAL_ORDERS, 
  INITIAL_PAYMENTS, 
  INITIAL_SERVICE_TICKETS 
} from '../../data/mockCrmData.js';
import { useTaskContext } from '../../context/TaskContext.jsx';

export const CrmModuleView = () => {
  const { view = 'dashboard' } = useParams();
  const { currentUser } = useTaskContext();

  const [leads, setLeads] = useState(INITIAL_LEADS);
  const [followups, setFollowups] = useState(INITIAL_FOLLOWUPS);
  const [quotations, setQuotations] = useState(INITIAL_QUOTATIONS);
  const [orders, setOrders] = useState(INITIAL_ORDERS);
  const [payments, setPayments] = useState(INITIAL_PAYMENTS);
  const [serviceTickets, setServiceTickets] = useState(INITIAL_SERVICE_TICKETS);

  switch (view) {
    case 'leads':
      return <LeadsView leads={leads} setLeads={setLeads} currentUser={currentUser} />;
    case 'followups':
      return <ScheduleFollowupView followups={followups} setFollowups={setFollowups} leads={leads} currentUser={currentUser} />;
    case 'quotations':
      return <QuotationsView quotations={quotations} setQuotations={setQuotations} leads={leads} currentUser={currentUser} />;
    case 'orders':
      return <OrdersView orders={orders} setOrders={setOrders} quotations={quotations} currentUser={currentUser} />;
    case 'payments':
      return <PaymentCollectionView payments={payments} setPayments={setPayments} orders={orders} currentUser={currentUser} />;
    case 'service':
      return <CustomerServiceView tickets={serviceTickets} setTickets={setServiceTickets} currentUser={currentUser} />;
    case 'reports':
      return <CrmReportsView leads={leads} orders={orders} payments={payments} currentUser={currentUser} />;
    case 'dashboard':
    default:
      return (
        <CrmDashboardView
          leads={leads}
          followups={followups}
          quotations={quotations}
          orders={orders}
          payments={payments}
          serviceTickets={serviceTickets}
          currentUser={currentUser}
          setActiveTab={() => {}}
        />
      );
  }
};
