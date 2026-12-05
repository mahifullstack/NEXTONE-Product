import React, { useState } from 'react';
import { useCrm } from '../../context/CrmContext.jsx';
import { CrmDataTable } from '../../components/crm/common/CrmDataTable.jsx';
import { CrmStatusBadge } from '../../components/crm/common/CrmStatusBadge.jsx';
import { CrmModal } from '../../components/crm/common/CrmModal.jsx';
import { RecordPaymentModal } from '../../components/crm/payments/RecordPaymentModal.jsx';
import { EditPaymentModal } from '../../components/crm/payments/EditPaymentModal.jsx';
import { Plus, Edit3, Trash2, AlertTriangle } from 'lucide-react';

export const CrmPayments = () => {
  const { visiblePayments, hasPermission, deletePayment } = useCrm();

  const [isRecordModalOpen, setIsRecordModalOpen] = useState(false);
  const [selectedPaymentToEdit, setSelectedPaymentToEdit] = useState(null);
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);

  const [paymentToDelete, setPaymentToDelete] = useState(null);
  const [isDeleteConfirmOpen, setIsDeleteConfirmOpen] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);

  const handleOpenEdit = (payment) => {
    setSelectedPaymentToEdit(payment);
    setIsEditModalOpen(true);
  };

  const handleOpenDelete = (payment) => {
    setPaymentToDelete(payment);
    setIsDeleteConfirmOpen(true);
  };

  const handleConfirmDelete = async () => {
    if (!paymentToDelete) return;
    setIsDeleting(true);
    try {
      const deleteId = paymentToDelete._id || paymentToDelete.id || paymentToDelete.invoiceId || paymentToDelete.invoiceNo;
      await deletePayment(deleteId);
      setIsDeleteConfirmOpen(false);
      setPaymentToDelete(null);
    } catch (err) {
      console.error('Delete payment error:', err);
    } finally {
      setIsDeleting(false);
    }
  };

  const columns = [
    {
      key: 'invoiceNo',
      label: 'Invoice & Order Ref',
      sortable: true,
      width: '18%',
      render: (row) => {
        const invRef = typeof (row.invoiceNo || row.invoiceId || row.id) === 'object'
          ? ((row.invoiceNo || row.invoiceId)?.invoice_number || (row.invoiceNo || row.invoiceId)?._id || 'INV')
          : String(row.invoiceNo || row.invoiceId || row.id || 'INV');
        const ordRef = typeof row.orderId === 'object'
          ? (row.orderId?.order_number || row.orderId?.order_no || row.orderId?._id || 'ORD')
          : String(row.orderId || 'ORD');

        return (
          <div>
            <div style={{ fontWeight: 800, color: '#0f172a' }}>{invRef}</div>
            <div style={{ fontSize: 11.5, color: '#64748b' }}>Order: <b>{ordRef}</b></div>
          </div>
        );
      }
    },
    {
      key: 'customer',
      label: 'Customer Account',
      sortable: true,
      width: '22%',
      render: (row) => (
        <div>
          <div style={{ fontWeight: 700, color: '#0f172a' }}>{row.customer || row.company || 'Customer'}</div>
          <div style={{ fontSize: 11.5, color: '#64748b' }}>Terms: {row.paymentTerms || row.paymentMode || 'Standard Terms'}</div>
        </div>
      )
    },
    {
      key: 'totalAmount',
      label: 'Total Amount',
      sortable: true,
      width: '13%',
      render: (row) => <span style={{ fontWeight: 700, color: '#0f172a' }}>₹{Number(row.totalAmount || 0).toLocaleString('en-IN')}</span>
    },
    {
      key: 'paidAmount',
      label: 'Paid Amount',
      sortable: true,
      width: '13%',
      render: (row) => <span style={{ fontWeight: 700, color: '#059669' }}>₹{Number(row.paidAmount || 0).toLocaleString('en-IN')}</span>
    },
    {
      key: 'pendingAmount',
      label: 'Pending Balance',
      sortable: true,
      width: '13%',
      render: (row) => {
        const pending = row.pendingAmount !== undefined ? Number(row.pendingAmount) : Math.max(0, Number(row.totalAmount || 0) - Number(row.paidAmount || 0));
        return (
          <div style={{ fontWeight: 800, color: pending > 0 ? '#dc2626' : '#059669' }}>
            ₹{pending.toLocaleString('en-IN')}
          </div>
        );
      }
    },
    {
      key: 'dueDate',
      label: 'Due Date',
      sortable: true,
      width: '11%',
      render: (row) => <span style={{ fontSize: 12, color: '#475569' }}>{row.dueDate}</span>
    },
    {
      key: 'status',
      label: 'Status',
      sortable: true,
      width: '10%',
      render: (row) => <CrmStatusBadge status={row.status} />
    },
    {
      key: 'actions',
      label: 'Actions',
      sortable: false,
      width: '10%',
      render: (row) => (
        <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
          <button
            type="button"
            onClick={() => handleOpenEdit(row)}
            title="Edit Payment"
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'center',
              width: 30,
              height: 30,
              borderRadius: 6,
              border: '1px solid #cbd5e1',
              backgroundColor: '#f8fafc',
              color: '#0284c7',
              cursor: 'pointer',
              transition: 'all 0.15s ease'
            }}
          >
            <Edit3 size={15} />
          </button>
          <button
            type="button"
            onClick={() => handleOpenDelete(row)}
            title="Delete Payment"
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'center',
              width: 30,
              height: 30,
              borderRadius: 6,
              border: '1px solid #fee2e2',
              backgroundColor: '#fff1f2',
              color: '#dc2626',
              cursor: 'pointer',
              transition: 'all 0.15s ease'
            }}
          >
            <Trash2 size={15} />
          </button>
        </div>
      )
    }
  ];

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
      
      {/* Header */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 12 }}>
        <div>
          <h1 style={{ fontSize: 21, fontWeight: 800, color: '#0f172a', margin: 0, letterSpacing: '-0.02em' }}>
            Payment Collection & Post-Dispatch Invoicing
          </h1>
          <p style={{ fontSize: 13, color: '#64748b', margin: '3px 0 0' }}>
            Invoice workflows unlocked exclusively upon Material Dispatch with live pending balance calculations
          </p>
        </div>

        {hasPermission('payments', 'collect') && (
          <button
            type="button"
            onClick={() => setIsRecordModalOpen(true)}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: 6,
              padding: '8px 18px',
              borderRadius: 8,
              backgroundColor: '#2E6FA0',
              color: '#ffffff',
              border: 'none',
              fontSize: 13,
              fontWeight: 700,
              cursor: 'pointer',
              boxShadow: '0 2px 8px rgba(46,111,160,0.2)'
            }}
          >
            <Plus size={15} strokeWidth={2.4} />
            <span>Record Payment</span>
          </button>
        )}
      </div>

      {/* Table */}
      <CrmDataTable
        columns={columns}
        data={visiblePayments}
        searchPlaceholder="Search invoice number, customer..."
        emptyMessage="No payment invoices found."
      />

      {/* Record Payment Modal */}
      <RecordPaymentModal
        isOpen={isRecordModalOpen}
        onClose={() => setIsRecordModalOpen(false)}
      />

      {/* Edit Payment Modal */}
      <EditPaymentModal
        isOpen={isEditModalOpen}
        onClose={() => {
          setIsEditModalOpen(false);
          setSelectedPaymentToEdit(null);
        }}
        payment={selectedPaymentToEdit}
      />

      {/* Delete Confirmation Modal */}
      <CrmModal
        isOpen={isDeleteConfirmOpen}
        onClose={() => {
          if (!isDeleting) {
            setIsDeleteConfirmOpen(false);
            setPaymentToDelete(null);
          }
        }}
        title="Confirm Delete Payment Record"
        size="sm"
      >
        <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          <div style={{ display: 'flex', alignItems: 'flex-start', gap: 12 }}>
            <div style={{
              width: 40,
              height: 40,
              borderRadius: 8,
              backgroundColor: '#fee2e2',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              flexShrink: 0
            }}>
              <AlertTriangle size={22} color="#dc2626" />
            </div>
            <div>
              <div style={{ fontSize: 14, fontWeight: 700, color: '#0f172a', marginBottom: 4 }}>
                Delete this payment entry?
              </div>
              <div style={{ fontSize: 13, color: '#64748b', lineHeight: 1.4 }}>
                Are you sure you want to delete invoice record{' '}
                <b>
                  {paymentToDelete?.invoiceNo || paymentToDelete?.invoiceId || paymentToDelete?._id || 'this payment'}
                </b>{' '}
                for customer <b>{paymentToDelete?.customer || paymentToDelete?.company || 'Customer'}</b>?
              </div>
            </div>
          </div>

          {paymentToDelete && (
            <div style={{
              padding: '10px 14px',
              backgroundColor: '#f8fafc',
              border: '1px solid #e2e8f0',
              borderRadius: 6,
              fontSize: 12.5,
              display: 'flex',
              justifyContent: 'space-between'
            }}>
              <span>Total: <b>₹{Number(paymentToDelete.totalAmount || 0).toLocaleString('en-IN')}</b></span>
              <span>Paid: <b style={{ color: '#059669' }}>₹{Number(paymentToDelete.paidAmount || 0).toLocaleString('en-IN')}</b></span>
              <span>Pending: <b style={{ color: '#dc2626' }}>₹{Number(paymentToDelete.pendingAmount || 0).toLocaleString('en-IN')}</b></span>
            </div>
          )}

          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10, marginTop: 4 }}>
            <button
              type="button"
              disabled={isDeleting}
              onClick={() => {
                setIsDeleteConfirmOpen(false);
                setPaymentToDelete(null);
              }}
              style={{
                padding: '8px 16px',
                borderRadius: 6,
                border: '1px solid #cbd5e1',
                backgroundColor: '#ffffff',
                color: '#475569',
                fontSize: 13,
                fontWeight: 600,
                cursor: 'pointer'
              }}
            >
              Cancel
            </button>
            <button
              type="button"
              disabled={isDeleting}
              onClick={handleConfirmDelete}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: 6,
                padding: '8px 20px',
                borderRadius: 6,
                border: 'none',
                backgroundColor: '#dc2626',
                color: '#ffffff',
                fontSize: 13,
                fontWeight: 700,
                cursor: isDeleting ? 'not-allowed' : 'pointer',
                opacity: isDeleting ? 0.7 : 1
              }}
            >
              <Trash2 size={15} />
              <span>{isDeleting ? 'Deleting...' : 'Delete Record'}</span>
            </button>
          </div>
        </div>
      </CrmModal>

    </div>
  );
};

export default CrmPayments;
