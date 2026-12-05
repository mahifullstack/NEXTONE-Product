import React, { useState } from 'react';
import { useCrm } from '../../context/CrmContext.jsx';
import { CrmDataTable } from '../../components/crm/common/CrmDataTable.jsx';
import { CrmStatusBadge } from '../../components/crm/common/CrmStatusBadge.jsx';
import { TicketDetailModal } from '../../components/crm/tickets/TicketDetailModal.jsx';
import { LifeBuoy, Eye, CheckCircle2, Clock } from 'lucide-react';

export const CrmTickets = () => {
  const { visibleTickets } = useCrm();
  const [selectedTicket, setSelectedTicket] = useState(null);

  const columns = [
    {
      key: 'id',
      label: 'Ticket ID',
      sortable: true,
      width: '12%',
      render: (row) => <span style={{ fontWeight: 800, color: '#0f172a' }}>{row.id}</span>
    },
    {
      key: 'customer',
      label: 'Customer Account',
      sortable: true,
      width: '24%',
      render: (row) => (
        <div>
          <div style={{ fontWeight: 700, color: '#0f172a' }}>{row.customer}</div>
          <div style={{ fontSize: 11.5, color: '#64748b' }}>Order: <b>{row.orderId || 'Direct SLA'}</b></div>
        </div>
      )
    },
    {
      key: 'complaint',
      label: 'Issue / Discrepancy Statement',
      sortable: true,
      width: '30%',
      render: (row) => (
        <div>
          <div style={{ fontWeight: 600, color: '#0f172a' }}>{row.complaint}</div>
          <div style={{ fontSize: 11.5, color: '#64748b', marginTop: 1 }}>{row.description}</div>
        </div>
      )
    },
    {
      key: 'priority',
      label: 'Priority',
      sortable: true,
      width: '12%',
      render: (row) => (
        <span
          style={{
            fontSize: 11,
            fontWeight: 700,
            padding: '2px 8px',
            borderRadius: 4,
            backgroundColor: row.priority === 'High' ? '#fee2e2' : '#fef3c7',
            color: row.priority === 'High' ? '#dc2626' : '#b45309'
          }}
        >
          {row.priority}
        </span>
      )
    },
    {
      key: 'assignedTo',
      label: 'Assigned Resolver',
      sortable: true,
      width: '16%',
      render: (row) => <span style={{ fontSize: 12, fontWeight: 600, color: '#475569' }}>{row.assignedTo}</span>
    },
    {
      key: 'status',
      label: 'Status',
      sortable: true,
      width: '12%',
      render: (row) => <CrmStatusBadge status={row.status} />
    },
    {
      key: 'actions',
      label: 'Actions',
      sortable: false,
      align: 'right',
      render: (row) => (
        <button
          type="button"
          onClick={() => setSelectedTicket(row)}
          style={{
            padding: '5px 10px',
            borderRadius: 6,
            border: '1px solid #cbd5e1',
            backgroundColor: '#ffffff',
            color: '#2E6FA0',
            fontSize: 12,
            fontWeight: 700,
            cursor: 'pointer',
            display: 'inline-flex',
            alignItems: 'center',
            gap: 4
          }}
        >
          <Eye size={13} />
          <span>Details & Logs</span>
        </button>
      )
    }
  ];

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
      
      {/* Header */}
      <div>
        <h1 style={{ fontSize: 21, fontWeight: 800, color: '#0f172a', margin: 0, letterSpacing: '-0.02em' }}>
          Customer Service Support Tickets
        </h1>
        <p style={{ fontSize: 13, color: '#64748b', margin: '3px 0 0' }}>
          Track defect tickets, multi-entry activity logs, and CRM-internal resolution sub-tasks
        </p>
      </div>

      {/* Tickets Table */}
      <CrmDataTable
        columns={columns}
        data={visibleTickets}
        searchPlaceholder="Search ticket ID, customer, issue..."
        emptyMessage="No customer service tickets found."
      />

      {/* Ticket Details Modal with Logs & Sub-tasks */}
      {selectedTicket && (
        <TicketDetailModal
          isOpen={Boolean(selectedTicket)}
          onClose={() => setSelectedTicket(null)}
          ticket={selectedTicket}
        />
      )}

    </div>
  );
};

export default CrmTickets;
