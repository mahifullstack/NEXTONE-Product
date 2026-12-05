import React, { useState, useEffect } from 'react';
import { 
  FileText, 
  Plus, 
  Check, 
  X, 
  RefreshCw, 
  ArrowRight, 
  ShoppingBag, 
  AlertCircle, 
  Building2, 
  DollarSign, 
  CheckCircle2, 
  Tag, 
  Eye 
} from 'lucide-react';
import { NiltoneColourSelect } from '../common/NiltoneColourSelect.jsx';
import { CRM_USERS } from '../../data/mockCrmData.js';
import { quotationApi } from '../../api/quotationApi.js';

export const QuotationsView = ({
  quotations = [],
  leads = [],
  currentUser,
  onOpenLeadDetail,
  onCreateQuotation,
  onUpdateQuotationStatus,
  onConvertToOrder
}) => {
  const [filterStatus, setFilterStatus] = useState('All');
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [selectedQuoteDetail, setSelectedQuoteDetail] = useState(null);

  // Form state for creating quotation
  const [formLeadId, setFormLeadId] = useState(leads[0]?.id || '');
  const [formRevision, setFormRevision] = useState(1);
  const [formIsJointLead, setFormIsJointLead] = useState(false);
  const [formTerms, setFormTerms] = useState('30% Advance with PO, 70% before dispatch.');
  const [itemsList, setItemsList] = useState([
    { name: '', customerColourCode: '', niltoneColourCode: '', qty: 1, unitPrice: 0 }
  ]);

  // Auto-fetch series-wise next color code when opening create quotation modal
  useEffect(() => {
    if (isCreateModalOpen) {
      quotationApi.getNextColourCode().then((res) => {
        if (res && res.customerColourCode) {
          setItemsList((prev) => {
            if (!prev || prev.length === 0) {
              return [{ name: '', customerColourCode: res.customerColourCode, niltoneColourCode: '', qty: 1, unitPrice: 0 }];
            }
            return prev.map((it, idx) => {
              if (idx === 0 && (!it.customerColourCode || it.customerColourCode.startsWith('NIC.'))) {
                return {
                  ...it,
                  customerColourCode: res.customerColourCode,
                };
              }
              return it;
            });
          });
        }
      }).catch(() => {});
    }
  }, [isCreateModalOpen]);

  const canApprove = currentUser?.role === 'admin' || currentUser?.role === 'sales_manager';

  const formatINR = (val) => {
    return new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: 'INR',
      maximumFractionDigits: 0,
    }).format(val || 0);
  };

  const filteredQuotations = quotations.filter((q) => {
    if (filterStatus !== 'All' && q.status !== filterStatus) return false;
    return true;
  });

  const getNextSeriesCode = (existingItems = []) => {
    let max = 0;
    existingItems.forEach((it) => {
      const mCust = String(it.customerColourCode || '').match(/NIC\.?(\d+)/i);
      if (mCust && mCust[1]) {
        const n = parseInt(mCust[1], 10);
        const val = n >= 1000 ? n - 1000 : n;
        if (val > max) max = val;
      }
    });
    const nextNum = Math.max(1, max + 1);
    return {
      customerColourCode: `NIC.${1000 + nextNum}`
    };
  };

  const handleAddItem = () => {
    const nextCode = getNextSeriesCode(itemsList);
    setItemsList([
      ...itemsList,
      {
        name: '',
        customerColourCode: nextCode.customerColourCode,
        niltoneColourCode: '',
        qty: 1,
        unitPrice: 0
      }
    ]);
  };

  const handleRemoveItem = (index) => {
    if (itemsList.length <= 1) return;
    setItemsList(itemsList.filter((_, i) => i !== index));
  };

  const handleItemChange = (index, field, value) => {
    const updated = [...itemsList];
    const item = { ...updated[index], [field]: value };
    updated[index] = item;
    setItemsList(updated);
  };

  const calculateTotals = () => {
    const totalAmount = itemsList.reduce((sum, item) => {
      const q = Number(item.qty) || 0;
      const p = Number(item.unitPrice) || 0;
      return sum + q * p;
    }, 0);
    const taxAmount = Math.round(totalAmount * 0.18);
    const finalAmount = totalAmount + taxAmount;
    return { totalAmount, taxAmount, finalAmount };
  };

  const handleSaveQuotation = (e) => {
    e.preventDefault();
    const targetLead = leads.find((l) => l.id === formLeadId);
    if (!targetLead) return;

    const { totalAmount, taxAmount, finalAmount } = calculateTotals();
    if (totalAmount <= 0) {
      alert('Please add valid product items with price.');
      return;
    }

    const newQuote = {
      id: `QT-${Math.floor(910 + Math.random() * 80)}`,
      leadId: targetLead.id,
      company: targetLead.company,
      contactPerson: targetLead.contactPerson1,
      totalAmount,
      taxAmount,
      finalAmount,
      status: 'Sent', // Draft -> Sent
      revisionNumber: formRevision,
      isJointLead: formIsJointLead,
      createdBy: currentUser?.name || 'Amit Patel',
      approvedBy: null,
      createdDate: new Date().toISOString().slice(0, 10),
      validUntil: new Date(Date.now() + 30 * 86400000).toISOString().slice(0, 10),
      items: itemsList.map((it) => ({
        name: it.name || 'Industrial Equipment Unit',
        customerColourCode: it.customerColourCode || '',
        niltoneColourCode: it.niltoneColourCode || '',
        colourCode: it.niltoneColourCode || '',
        qty: Number(it.qty) || 1,
        unitPrice: Number(it.unitPrice) || 0,
        total: (Number(it.qty) || 1) * (Number(it.unitPrice) || 0)
      })),
      terms: formTerms
    };

    onCreateQuotation(newQuote);
    setIsCreateModalOpen(false);
    setItemsList([{ name: '', customerColourCode: '', niltoneColourCode: '', qty: 1, unitPrice: '' }]);
  };

  const { totalAmount, taxAmount, finalAmount } = calculateTotals();

  return (
    <div className="quotations-view-container">
      {/* View Header */}
      <div className="view-header-row">
        <div>
          <h2 className="view-page-title">CRM Quotations &amp; Proposals</h2>
          <p className="view-page-subtitle">
            Create, send, revise, review and approve client quotations (Flow: Draft → Sent → Revision Required → Approved / Rejected)
          </p>
        </div>

        <div className="view-header-buttons">
          <button
            type="button"
            className="btn-create-lead-primary"
            onClick={() => setIsCreateModalOpen(true)}
          >
            <Plus size={16} /> Create Quotation
          </button>
        </div>
      </div>

      {/* Filter Tabs */}
      <div className="quotation-filter-tabs">
        <button
          type="button"
          className={`tab-pill ${filterStatus === 'All' ? 'active' : ''}`}
          onClick={() => setFilterStatus('All')}
        >
          All ({quotations.length})
        </button>
        <button
          type="button"
          className={`tab-pill ${filterStatus === 'Draft' ? 'active' : ''}`}
          onClick={() => setFilterStatus('Draft')}
        >
          Draft ({quotations.filter((q) => q.status === 'Draft').length})
        </button>
        <button
          type="button"
          className={`tab-pill ${filterStatus === 'Sent' ? 'active' : ''}`}
          onClick={() => setFilterStatus('Sent')}
        >
          Sent / Under Review ({quotations.filter((q) => q.status === 'Sent').length})
        </button>
        <button
          type="button"
          className={`tab-pill warning ${filterStatus === 'Revision Required' ? 'active' : ''}`}
          onClick={() => setFilterStatus('Revision Required')}
        >
          Revision Required ({quotations.filter((q) => q.status === 'Revision Required').length})
        </button>
        <button
          type="button"
          className={`tab-pill success ${filterStatus === 'Approved' ? 'active' : ''}`}
          onClick={() => setFilterStatus('Approved')}
        >
          Approved ({quotations.filter((q) => q.status === 'Approved').length})
        </button>
        <button
          type="button"
          className={`tab-pill danger ${filterStatus === 'Rejected' ? 'active' : ''}`}
          onClick={() => setFilterStatus('Rejected')}
        >
          Rejected ({quotations.filter((q) => q.status === 'Rejected').length})
        </button>
      </div>

      {/* Quotations Table */}
      <div className="leads-table-wrapper">
        <table className="landify-table quotations-table">
          <thead>
            <tr>
              <th>Quote ID</th>
              <th>Customer / Company</th>
              <th>Items Summary</th>
              <th>Final Value (incl. GST)</th>
              <th>Status</th>
              <th>Joint Lead?</th>
              <th>Prepared By</th>
              <th>Approval Authority</th>
              <th className="text-right">Actions</th>
            </tr>
          </thead>
          <tbody>
            {filteredQuotations.length === 0 ? (
              <tr>
                <td colSpan={9} className="text-center py-8 text-slate-500">
                  No quotations found for this filter.
                </td>
              </tr>
            ) : (
              filteredQuotations.map((quote) => {
                const linkedLead = leads.find((l) => l.id === quote.leadId);
                return (
                  <tr key={quote.id} className="quote-table-row">
                    <td>
                      <span className="font-mono text-xs font-bold text-blue-700">{quote.id}</span>
                      <div className="text-xs text-slate-400">Rev {quote.revisionNumber}</div>
                    </td>

                    <td>
                      <button
                        type="button"
                        className="company-link-btn"
                        onClick={() => linkedLead && onOpenLeadDetail(linkedLead)}
                      >
                        {quote.company}
                      </button>
                      <div className="text-xs text-slate-500">Contact: {quote.contactPerson}</div>
                    </td>

                    <td className="max-w-xs text-xs text-slate-700">
                      {quote.items?.map((it, i) => (
                        <div key={i} className="truncate">
                          • {it.qty}x {it.name}
                        </div>
                      ))}
                    </td>

                    <td>
                      <div className="font-bold text-slate-900">{formatINR(quote.finalAmount)}</div>
                      <div className="text-xs text-slate-500">Base: {formatINR(quote.totalAmount)}</div>
                    </td>

                    <td>
                      <span className={`quote-status-badge ${quote.status.toLowerCase().replace(/\s+/g, '-')}`}>
                        {quote.status}
                      </span>
                    </td>

                    <td>
                      {quote.isJointLead ? (
                        <span className="joint-lead-pill">Joint Lead</span>
                      ) : (
                        <span className="text-xs text-slate-400">Standard</span>
                      )}
                    </td>

                    <td>
                      <div className="text-xs font-medium text-slate-700">{quote.createdBy}</div>
                      <div className="text-xs text-slate-400">{quote.createdDate}</div>
                    </td>

                    <td>
                      {quote.approvedBy ? (
                        <div className="text-xs text-emerald-700 font-medium flex items-center gap-1">
                          <CheckCircle2 size={12} /> {quote.approvedBy}
                        </div>
                      ) : (
                        <span className="text-xs text-amber-600 font-medium">Pending Review</span>
                      )}
                    </td>

                    <td>
                      <div className="table-actions-group">
                        <button
                          type="button"
                          className="btn-action-icon"
                          title="View Details"
                          onClick={() => setSelectedQuoteDetail(quote)}
                        >
                          <Eye size={15} className="text-slate-600" />
                        </button>

                        {/* Manager & Admin Approval Workflow */}
                        {canApprove && (quote.status === 'Sent' || quote.status === 'Revision Required' || quote.status === 'Draft') && (
                          <>
                            <button
                              type="button"
                              className="btn-action-icon green"
                              title="Approve Quotation"
                              onClick={() => onUpdateQuotationStatus(quote.id, 'Approved', `${currentUser?.name} (${currentUser?.roleLabel})`)}
                            >
                              <Check size={15} />
                            </button>
                            <button
                              type="button"
                              className="btn-action-icon amber"
                              title="Request Revision"
                              onClick={() => onUpdateQuotationStatus(quote.id, 'Revision Required')}
                            >
                              <RefreshCw size={14} />
                            </button>
                            <button
                              type="button"
                              className="btn-action-icon red"
                              title="Reject Quotation"
                              onClick={() => onUpdateQuotationStatus(quote.id, 'Rejected')}
                            >
                              <X size={15} />
                            </button>
                          </>
                        )}

                        {/* Convert to Order flow matching Page 4 Section 8 */}
                        {quote.status === 'Approved' && (
                          <button
                            type="button"
                            className="btn-convert-order"
                            onClick={() => onConvertToOrder(quote)}
                            title="Convert Approved Quote to Confirmed Order"
                          >
                            <ShoppingBag size={13} /> Convert to Order
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>

      {/* CREATE QUOTATION MODAL */}
      {isCreateModalOpen && (
        <div className="modal-backdrop-blur">
          <div className="modal-card-large">
            <div className="modal-header-clean">
              <div className="flex items-center gap-2">
                <div className="modal-icon-badge purple">
                  <FileText size={20} />
                </div>
                <div>
                  <h3 className="modal-title-text">Create Customer Quotation</h3>
                  <p className="modal-subtitle-text">Connect to Lead, add itemized specifications, and configure terms</p>
                </div>
              </div>
              <button type="button" className="btn-modal-close" onClick={() => setIsCreateModalOpen(false)}>
                <X size={20} />
              </button>
            </div>

            <form onSubmit={handleSaveQuotation} className="modal-form-body">
              <div className="form-grid-two">
                <div className="form-group">
                  <label className="form-label">Customer / Lead *</label>
                  <select
                    className="form-input"
                    value={formLeadId}
                    onChange={(e) => setFormLeadId(e.target.value)}
                    required
                  >
                    {leads.map((l) => (
                      <option key={l.id} value={l.id}>
                        {l.company} — {l.contactPerson1} ({formatINR(l.estimatedValue)})
                      </option>
                    ))}
                  </select>
                </div>

                <div className="form-group">
                  <label className="form-label">Revision Number</label>
                  <input
                    type="number"
                    min={1}
                    className="form-input"
                    value={formRevision}
                    onChange={(e) => setFormRevision(Number(e.target.value))}
                  />
                </div>
              </div>

              <div className="form-row-checkbox mb-3">
                <label className="checkbox-label">
                  <input
                    type="checkbox"
                    checked={formIsJointLead}
                    onChange={(e) => setFormIsJointLead(e.target.checked)}
                  />
                  <span>Mark as <strong>Joint Lead</strong> (Requires Sales Manager Review &amp; Co-Sign)</span>
                </label>
              </div>

              {/* Items Table */}
              <div className="form-section-title flex-between">
                <span>Quotation Line Items</span>
                <button
                  type="button"
                  className="btn-small-add"
                  onClick={handleAddItem}
                >
                  + Add Item
                </button>
              </div>

              <div className="items-builder-box">
                {itemsList.map((item, idx) => (
                  <div key={idx} className="item-row-grid">
                    <div className="form-group col-span-4">
                      <label className="text-xs text-slate-500">Product / Item Description *</label>
                      <input
                        type="text"
                        required
                        className="form-input text-xs"
                        placeholder="e.g. Aluminium Profile Coating"
                        value={item.name}
                        onChange={(e) => handleItemChange(idx, 'name', e.target.value)}
                      />
                    </div>
                    <div className="form-group col-span-2">
                      <label className="text-xs text-slate-500">Customer Color Code</label>
                      <input
                        type="text"
                        className="form-input text-xs"
                        placeholder="NIC.1001"
                        value={item.customerColourCode || ''}
                        onChange={(e) => handleItemChange(idx, 'customerColourCode', e.target.value)}
                      />
                    </div>
                    <div className="form-group col-span-2">
                      <label className="text-xs text-slate-500 font-semibold">Niltone Color Code</label>
                      <NiltoneColourSelect
                        className="form-input text-xs"
                        placeholder="-- Select Shade --"
                        value={item.niltoneColourCode || ''}
                        onChange={(e) => handleItemChange(idx, 'niltoneColourCode', typeof e === 'string' ? e.toUpperCase() : e.target.value.toUpperCase())}
                        style={{ borderColor: '#10b981', color: '#065f46' }}
                      />
                    </div>
                    <div className="form-group col-span-1">
                      <label className="text-xs text-slate-500">Qty</label>
                      <input
                        type="number"
                        min={1}
                        required
                        className="form-input text-xs"
                        value={item.qty !== undefined && item.qty !== null ? item.qty : 1}
                        onFocus={(e) => e.target.select()}
                        onChange={(e) => {
                          let v = e.target.value;
                          if (v.length > 1 && v.startsWith('0')) {
                            v = v.replace(/^0+/, '') || '1';
                          }
                          handleItemChange(idx, 'qty', v);
                        }}
                        onBlur={() => {
                          if (item.qty === '' || isNaN(Number(item.qty)) || Number(item.qty) < 1) {
                            handleItemChange(idx, 'qty', 1);
                          } else {
                            handleItemChange(idx, 'qty', Math.max(1, parseInt(item.qty, 10) || 1));
                          }
                        }}
                      />
                    </div>
                    <div className="form-group col-span-2">
                      <label className="text-xs text-slate-500">Unit Price (INR)</label>
                      <input
                        type="number"
                        min={0}
                        required
                        className="form-input text-xs"
                        placeholder="0"
                        value={item.unitPrice !== undefined && item.unitPrice !== null ? item.unitPrice : 0}
                        onFocus={(e) => e.target.select()}
                        onChange={(e) => {
                          let v = e.target.value;
                          if (v.length > 1 && v.startsWith('0') && !v.startsWith('0.')) {
                            v = v.replace(/^0+/, '') || '0';
                          }
                          handleItemChange(idx, 'unitPrice', v);
                        }}
                        onBlur={() => {
                          if (item.unitPrice === '' || isNaN(Number(item.unitPrice))) {
                            handleItemChange(idx, 'unitPrice', 0);
                          } else {
                            handleItemChange(idx, 'unitPrice', Number(item.unitPrice));
                          }
                        }}
                      />
                    </div>
                    <div className="form-group col-span-1 flex items-end">
                      <button
                        type="button"
                        className="btn-remove-item"
                        disabled={itemsList.length <= 1}
                        onClick={() => handleRemoveItem(idx)}
                      >
                        <X size={16} />
                      </button>
                    </div>
                  </div>
                ))}

                {/* Calculation Box */}
                <div className="quote-totals-summary">
                  <div className="total-line">
                    <span>Subtotal Base:</span>
                    <span>{formatINR(totalAmount)}</span>
                  </div>
                  <div className="total-line">
                    <span>GST (18%):</span>
                    <span>{formatINR(taxAmount)}</span>
                  </div>
                  <div className="total-line grand">
                    <span>Total Quoted Value:</span>
                    <span className="text-emerald-700">{formatINR(finalAmount)}</span>
                  </div>
                </div>
              </div>

              <div className="form-group mt-3">
                <label className="form-label">Commercial Terms &amp; Conditions</label>
                <textarea
                  rows={2}
                  className="form-input text-xs"
                  value={formTerms}
                  onChange={(e) => setFormTerms(e.target.value)}
                />
              </div>

              <div className="modal-footer-row mt-4">
                <button type="button" className="btn-secondary" onClick={() => setIsCreateModalOpen(false)}>
                  Cancel
                </button>
                <button type="submit" className="btn-primary-purple">
                  Save &amp; Send for Review
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* QUOTATION DETAIL PREVIEW MODAL */}
      {selectedQuoteDetail && (
        <div className="modal-backdrop-blur">
          <div className="modal-card-medium">
            <div className="modal-header-clean">
              <div>
                <h3 className="modal-title-text">{selectedQuoteDetail.id} — {selectedQuoteDetail.company}</h3>
                <p className="modal-subtitle-text">Created by {selectedQuoteDetail.createdBy} on {selectedQuoteDetail.createdDate}</p>
              </div>
              <button type="button" className="btn-modal-close" onClick={() => setSelectedQuoteDetail(null)}>
                <X size={20} />
              </button>
            </div>

            <div className="modal-form-body">
              <div className="quote-preview-meta-grid">
                <div>
                  <span className="text-xs text-slate-500">Status:</span>
                  <span className={`quote-status-badge ${selectedQuoteDetail.status.toLowerCase().replace(/\s+/g, '-')}`}>
                    {selectedQuoteDetail.status}
                  </span>
                </div>
                <div>
                  <span className="text-xs text-slate-500">Revision:</span>
                  <span className="font-semibold text-slate-800">Rev {selectedQuoteDetail.revisionNumber}</span>
                </div>
                <div>
                  <span className="text-xs text-slate-500">Approval Authority:</span>
                  <span className="font-medium text-emerald-700">{selectedQuoteDetail.approvedBy || 'Pending'}</span>
                </div>
              </div>

              <div className="preview-items-table mt-3">
                <table className="landify-table">
                  <thead>
                    <tr>
                      <th>Product Description</th>
                      <th>Qty</th>
                      <th>Unit Price</th>
                      <th className="text-right">Total</th>
                    </tr>
                  </thead>
                  <tbody>
                    {selectedQuoteDetail.items?.map((it, idx) => (
                      <tr key={idx}>
                        <td className="font-medium text-slate-800">{it.name}</td>
                        <td>{it.qty}</td>
                        <td>{formatINR(it.unitPrice)}</td>
                        <td className="text-right font-semibold">{formatINR(it.total)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              <div className="quote-totals-summary mt-3">
                <div className="total-line">
                  <span>Subtotal:</span>
                  <span>{formatINR(selectedQuoteDetail.totalAmount)}</span>
                </div>
                <div className="total-line">
                  <span>GST (18%):</span>
                  <span>{formatINR(selectedQuoteDetail.taxAmount)}</span>
                </div>
                <div className="total-line grand">
                  <span>Grand Total:</span>
                  <span className="text-emerald-700">{formatINR(selectedQuoteDetail.finalAmount)}</span>
                </div>
              </div>

              <div className="terms-box mt-3">
                <span className="font-semibold text-slate-700">Commercial Terms:</span>
                <p className="text-xs text-slate-600 mt-1">{selectedQuoteDetail.terms}</p>
              </div>

              <div className="modal-footer-row mt-4">
                <button type="button" className="btn-secondary" onClick={() => setSelectedQuoteDetail(null)}>
                  Close
                </button>
                {selectedQuoteDetail.status === 'Approved' && (
                  <button
                    type="button"
                    className="btn-convert-order"
                    onClick={() => {
                      setSelectedQuoteDetail(null);
                      onConvertToOrder(selectedQuoteDetail);
                    }}
                  >
                    <ShoppingBag size={14} /> Convert to Order
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
