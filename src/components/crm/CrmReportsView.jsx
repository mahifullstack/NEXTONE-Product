import React, { useState } from 'react';
import { 
  BarChart3, 
  TrendingUp, 
  Download, 
  PieChart, 
  Users, 
  DollarSign, 
  FileCheck, 
  ShoppingBag, 
  CreditCard,
  Award
} from 'lucide-react';
import { CRM_USERS, PIPELINE_STAGES } from '../../data/mockCrmData.js';

export const CrmReportsView = ({
  leads = [],
  quotations = [],
  orders = [],
  payments = [],
  serviceTickets = []
}) => {
  const [reportPeriod, setReportPeriod] = useState('Current Quarter (Q3 2026)');

  const formatINR = (val) => {
    return new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: 'INR',
      maximumFractionDigits: 0,
    }).format(val || 0);
  };

  const totalLeads = leads.length;
  const closedWon = leads.filter((l) => l.stage === 'Order / Place Order' || l.stage === 'Payment' || l.stage === 'Customer Service').length;
  const conversionRate = totalLeads ? Math.round((closedWon / totalLeads) * 100) : 0;

  const totalPipelineVal = leads.reduce((s, l) => s + (Number(l.estimatedValue) || 0), 0);
  const totalOrdersVal = orders.reduce((s, o) => s + (Number(o.totalAmount) || 0), 0);
  const totalInvoiced = payments.reduce((s, p) => s + (Number(p.totalAmount) || 0), 0);
  const totalCollected = payments.reduce((s, p) => s + (Number(p.paidAmount) || 0), 0);
  const totalPending = payments.reduce((s, p) => s + (Number(p.pendingAmount) || 0), 0);

  // Sales rep breakdown
  const repStats = CRM_USERS.filter((u) => u.role !== 'admin').map((user) => {
    const userLeads = leads.filter((l) => l.ownerId === user.id);
    const userOrders = orders.filter((o) => o.responsibleEmployee?.includes(user.name?.split(' ')[0]));
    const ordersVal = userOrders.reduce((s, o) => s + (Number(o.totalAmount) || 0), 0);
    const userQuotes = quotations.filter((q) => q.createdBy?.includes(user.name?.split(' ')[0]));
    const approvedQuotes = userQuotes.filter((q) => q.status === 'Approved');

    return {
      name: user.name,
      role: user.roleLabel,
      area: user.area,
      leadsCount: userLeads.length,
      ordersCount: userOrders.length,
      ordersValue: ordersVal,
      quotesCount: userQuotes.length,
      approvedQuotes: approvedQuotes.length
    };
  });

  const handleExportReportCSV = () => {
    const headers = ['Sales Representative', 'Role', 'Assigned Territory', 'Active Leads', 'Quotes Raised', 'Approved Quotes', 'Orders Delivered', 'Revenue (INR)'];
    const rows = repStats.map((r) => [
      `"${r.name}"`,
      `"${r.role}"`,
      `"${r.area}"`,
      r.leadsCount,
      r.quotesCount,
      r.approvedQuotes,
      r.ordersCount,
      r.ordersValue
    ]);

    const csvContent = 'data:text/csv;charset=utf-8,' + [headers.join(','), ...rows.map((e) => e.join(','))].join('\n');
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement('a');
    link.setAttribute('href', encodedUri);
    link.setAttribute('download', `CRM_Executive_Performance_${new Date().toISOString().slice(0, 10)}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div className="crm-reports-view-container">
      {/* Header */}
      <div className="view-header-row">
        <div>
          <h2 className="view-page-title">CRM Executive Reports &amp; Analytics</h2>
          <p className="view-page-subtitle">
            Comprehensive business performance across leads, quotation win-ratios, orders, collections, and regional executives
          </p>
        </div>

        <div className="view-header-buttons">
          <button
            type="button"
            className="btn-export-csv"
            onClick={handleExportReportCSV}
          >
            <Download size={15} /> Export Reports CSV
          </button>
        </div>
      </div>

      {/* Top 4 High-Level Metric Tiles */}
      <div className="report-stat-tiles-row">
        <div className="report-tile">
          <span className="tile-title">Lead Conversion Rate</span>
          <div className="tile-value-row">
            <span className="tile-num text-emerald-700">{conversionRate}%</span>
            <span className="tile-badge-up">+4.2% QoQ</span>
          </div>
          <span className="tile-subtext">{closedWon} of {totalLeads} leads closed won</span>
        </div>

        <div className="report-tile">
          <span className="tile-title">Confirmed Order Revenue</span>
          <div className="tile-value-row">
            <span className="tile-num text-blue-700">{formatINR(totalOrdersVal)}</span>
          </div>
          <span className="tile-subtext">{orders.length} commercial orders placed</span>
        </div>

        <div className="report-tile">
          <span className="tile-title">Total Invoiced &amp; Collected</span>
          <div className="tile-value-row">
            <span className="tile-num text-slate-900">{formatINR(totalCollected)}</span>
          </div>
          <span className="tile-subtext">Pending receivable: {formatINR(totalPending)}</span>
        </div>

        <div className="report-tile">
          <span className="tile-title">Quotation Approval Win-Rate</span>
          <div className="tile-value-row">
            <span className="tile-num text-purple-700">
              {quotations.length ? Math.round((quotations.filter((q) => q.status === 'Approved').length / quotations.length) * 100) : 0}%
            </span>
          </div>
          <span className="tile-subtext">{quotations.filter((q) => q.status === 'Approved').length} approved proposals</span>
        </div>
      </div>

      {/* Sales Representative Performance Leaderboard */}
      <div className="crm-panel mt-4">
        <div className="panel-header">
          <div>
            <h3 className="panel-title flex items-center gap-2">
              <Award size={18} className="text-amber-500" /> Sales Representative Performance Leaderboard
            </h3>
            <p className="panel-subtitle">Regional executive metrics, quotations drafted, and closed revenues</p>
          </div>
        </div>

        <div className="leads-table-wrapper">
          <table className="landify-table reports-table">
            <thead>
              <tr>
                <th>Sales Representative</th>
                <th>Role &amp; Territory</th>
                <th>Active Leads</th>
                <th>Quotations Raised</th>
                <th>Approved Quotations</th>
                <th>Orders Booked</th>
                <th className="text-right">Total Revenue</th>
              </tr>
            </thead>
            <tbody>
              {repStats.map((rep, idx) => (
                <tr key={rep.name} className="report-rep-row">
                  <td>
                    <div className="font-semibold text-slate-900 flex items-center gap-2">
                      <span className="rank-badge">#{idx + 1}</span>
                      <span>{rep.name}</span>
                    </div>
                  </td>

                  <td>
                    <div className="text-xs font-medium text-slate-700">{rep.role}</div>
                    <div className="text-xs text-slate-400">{rep.area}</div>
                  </td>

                  <td className="font-semibold text-slate-800">
                    {rep.leadsCount}
                  </td>

                  <td>
                    {rep.quotesCount}
                  </td>

                  <td>
                    <span className="text-xs text-emerald-700 font-bold bg-emerald-50 px-2 py-1 rounded">
                      {rep.approvedQuotes} Approved
                    </span>
                  </td>

                  <td className="font-semibold text-indigo-700">
                    {rep.ordersCount} Orders
                  </td>

                  <td className="text-right font-bold text-slate-900">
                    {formatINR(rep.ordersValue)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Pipeline Stage Distribution & Payment Realization split */}
      <div className="crm-split-grid mt-4">
        {/* Stage distribution */}
        <div className="crm-panel">
          <div className="panel-header">
            <h3 className="panel-title">Pipeline Stage Volume Breakdown</h3>
          </div>
          <div className="stage-breakdown-list">
            {PIPELINE_STAGES.slice(0, 10).map((st) => {
              const count = leads.filter((l) => l.stage === st).length;
              const pct = totalLeads ? Math.round((count / totalLeads) * 100) : 0;
              return (
                <div key={st} className="stage-stat-row">
                  <div className="flex-between text-xs mb-1">
                    <span className="font-medium text-slate-700">{st}</span>
                    <span className="font-semibold text-slate-900">{count} ({pct}%)</span>
                  </div>
                  <div className="stat-bar-track">
                    <div className="stat-bar-fill" style={{ width: `${Math.max(pct, count > 0 ? 8 : 2)}%` }} />
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Payment Collection Realization */}
        <div className="crm-panel">
          <div className="panel-header">
            <h3 className="panel-title">Payment Collection Realization</h3>
          </div>
          <div className="payment-realization-box">
            <div className="realization-metric-circle">
              <span className="circle-pct">
                {totalInvoiced ? Math.round((totalCollected / totalInvoiced) * 100) : 0}%
              </span>
              <span className="circle-label">Collected</span>
            </div>

            <div className="realization-legend-list">
              <div className="legend-item">
                <div className="legend-dot green" />
                <div className="legend-text">
                  <span>Collected to Date:</span>
                  <strong>{formatINR(totalCollected)}</strong>
                </div>
              </div>

              <div className="legend-item">
                <div className="legend-dot red" />
                <div className="legend-text">
                  <span>Outstanding Receivables:</span>
                  <strong className="text-red-600">{formatINR(totalPending)}</strong>
                </div>
              </div>

              <div className="legend-item">
                <div className="legend-dot blue" />
                <div className="legend-text">
                  <span>Total Invoiced Base:</span>
                  <strong>{formatINR(totalInvoiced)}</strong>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
