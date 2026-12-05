import React, { useState, useEffect, useMemo } from 'react';
import { useNavigate, useParams, useSearchParams, useLocation } from 'react-router-dom';
import { useCrm } from '../../context/CrmContext.jsx';
import { quotationApi } from '../../api/quotationApi.js';
import { LineItemEditor } from '../../components/crm/quotations/LineItemEditor.jsx';
import {
  ArrowLeft, Save, Building2, UserCheck, Calendar, FileText,
  AlertCircle, CheckCircle2, Loader2, GitBranch
} from 'lucide-react';

export const CrmQuotationCreateEdit = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const { id } = useParams();
  const [searchParams] = useSearchParams();
  const { visibleLeads, addToast } = useCrm();

  const isEditMode = Boolean(id);
  const leadIdParam = searchParams.get('leadId') || location.state?.leadId;

  const [isLoadingQuotation, setIsLoadingQuotation] = useState(isEditMode);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');

  const [customerId, setCustomerId] = useState('');
  const [quotationNo, setQuotationNo] = useState('');
  const [parentQuotationId, setParentQuotationId] = useState('');
  const [parentQuotationNo, setParentQuotationNo] = useState('');
  const [leadId, setLeadId] = useState(leadIdParam || '');
  const [customerName, setCustomerName] = useState('');
  const [companyName, setCompanyName] = useState('');
  const [customerCode, setCustomerCode] = useState('');
  const [contactPerson, setContactPerson] = useState('');
  const [quotationStatus, setQuotationStatus] = useState('DRAFT');

  // Commercial Terms
  const [paymentTerms, setPaymentTerms] = useState('50% Advance with PO, 50% against LR before dispatch.');
  const [deliveryTerms, setDeliveryTerms] = useState('Ex-factory Surat, within 7-10 working days from approval.');
  const [termsAndConditions, setTermsAndConditions] = useState(
    '1. Prices quoted are valid for 30 days.\n2. Taxes as applicable at the time of invoicing (GST 18%).\n3. Loading & transportation extra as per actuals.\n4. Any changes in specification will affect commercial proposals.'
  );
  const [notes, setNotes] = useState('');
  const [validUntil, setValidUntil] = useState(() => {
    const d = new Date();
    d.setDate(d.getDate() + 30);
    return d.toISOString().substring(0, 10);
  });

  // Line Items
  const [lineItems, setLineItems] = useState([
    {
      name: '',
      description: '',
      productCode: '',
      customerColourCode: '',
      niltoneColourCode: '',
      colourCode: '',
      unit: 'PCS',
      quantity: 1,
      rate: 0,
      discount: 0,
      taxPercent: 18,
      lengthFt: '',
      lengthIn: '',
      widthFt: '',
      widthIn: '',
      heightFt: '',
      heightIn: ''
    }
  ]);

  // Auto-fetch series-wise next Customer Color Code from system across all collections
  useEffect(() => {
    if (!isEditMode) {
      let isMounted = true;
      quotationApi.getNextColourCode()
        .then((res) => {
          if (!isMounted || !res || !res.customerColourCode) return;
          setLineItems((prev) => {
            if (!prev || prev.length === 0) {
              return [{
                name: '',
                description: '',
                productCode: '',
                customerColourCode: res.customerColourCode,
                niltoneColourCode: '',
                colourCode: '',
                unit: 'PCS',
                quantity: 1,
                rate: 0,
                discount: 0,
                taxPercent: 18,
                lengthFt: '',
                lengthIn: '',
                widthFt: '',
                widthIn: '',
                heightFt: '',
                heightIn: ''
              }];
            }
            return prev.map((item, idx) => {
              if (idx === 0 && (!item.customerColourCode || item.customerColourCode.startsWith('NIC.'))) {
                return {
                  ...item,
                  customerColourCode: res.customerColourCode,
                };
              }
              return item;
            });
          });
        })
        .catch((err) => {
          console.warn('Could not auto-fetch next colour code:', err);
        });

      return () => {
        isMounted = false;
      };
    }
  }, [isEditMode]);

  // Pre-fill from Lead if available
  useEffect(() => {
    if (!isEditMode && leadIdParam && Array.isArray(visibleLeads)) {
      const match = visibleLeads.find(l => String(l.id) === String(leadIdParam) || String(l._id) === String(leadIdParam));
      if (match) {
        setLeadId(match.id || match._id);
        setCompanyName(match.company || '');
        setCustomerName(match.company || '');
        setContactPerson(match.contactPerson || match.contactPerson1 || '');
        if (match.productRequirement) {
          setLineItems((prev) => {
            const firstCustCode = prev[0]?.customerColourCode || '';
            const firstNilCode = prev[0]?.niltoneColourCode || '';
            return [
              {
                name: match.productRequirement,
                description: match.productRequirement,
                productCode: '',
                customerColourCode: firstCustCode,
                niltoneColourCode: firstNilCode,
                colourCode: firstNilCode,
                unit: 'PCS',
                quantity: 1,
                rate: Number(match.estimatedValue || 1000),
                discount: 0,
                taxPercent: 18,
                lengthFt: '',
                lengthIn: '',
                widthFt: '',
                widthIn: '',
                heightFt: '',
                heightIn: ''
              }
            ];
          });
        }
      }
    }
  }, [isEditMode, leadIdParam, visibleLeads]);

  // Fetch Quotation if editing
  useEffect(() => {
    if (!isEditMode) return;

    let isMounted = true;
    setIsLoadingQuotation(true);

    quotationApi.getById(id)
      .then((data) => {
        if (!isMounted || !data) return;

        // Allow editing across all statuses
        const status = data.status || 'DRAFT';
        setQuotationStatus(status);

        setQuotationNo(data.quotationNo || '');
        setParentQuotationId(data.parentQuotationId || '');
        setParentQuotationNo(data.parentQuotationNo || '');
        setLeadId(data.leadId || '');
        setCustomerId(data.customerId?._id || data.customerId?.id || data.customerId || '');
        const comp = typeof (data.companyName || data.customerName || data.customer) === 'object' && (data.companyName || data.customerName || data.customer) !== null
          ? ((data.companyName || data.customerName || data.customer).companyName || (data.companyName || data.customerName || data.customer).name || '')
          : (data.companyName || data.customerName || data.customer || '');
        setCustomerName(comp);
        setCompanyName(comp);
        setCustomerCode(typeof data.customerCode === 'object' ? (data.customerCode?.code || '') : (data.customerCode || ''));
        const cp = typeof data.contactPerson === 'object' && data.contactPerson !== null
          ? (data.contactPerson.name || data.contactPerson.contactPerson || '')
          : (data.contactPerson || '');
        setContactPerson(cp);
        setPaymentTerms(data.paymentTerms || '');
        setDeliveryTerms(data.deliveryTerms || '');
        setTermsAndConditions(data.termsAndConditions || data.terms || '');
        setNotes(data.notes || '');
        if (data.validUntil) {
          setValidUntil(new Date(data.validUntil).toISOString().substring(0, 10));
        }

        const rawItems = data.lineItems || data.items || [];
        if (rawItems.length > 0) {
          setLineItems(rawItems.map(item => ({
            name: item.name || item.description || item.product || '',
            description: item.description || item.name || '',
            productCode: item.productCode || '',
            customerColourCode: item.customerColourCode || '',
            niltoneColourCode: item.niltoneColourCode || item.colourCode || '',
            colourCode: item.niltoneColourCode || item.colourCode || '',
            unit: item.unit || 'PCS',
            quantity: Number(item.quantity || item.qty || 1),
            rate: item.rate !== undefined && item.rate !== null ? item.rate : 0,
            discount: item.discount !== undefined && item.discount !== null ? item.discount : 0,
            taxPercent: Number(item.taxPercent || item.tax || 18),
            lengthFt: item.lengthFt ?? '',
            lengthIn: item.lengthIn ?? '',
            widthFt: item.widthFt ?? '',
            widthIn: item.widthIn ?? '',
            heightFt: item.heightFt ?? '',
            heightIn: item.heightIn ?? ''
          })));
        }
      })
      .catch((err) => {
        console.error('Failed to load quotation for edit:', err);
        setErrorMessage(err.message || 'Unable to load quotation.');
      })
      .finally(() => {
        if (isMounted) setIsLoadingQuotation(false);
      });

    return () => { isMounted = false; };
  }, [id, isEditMode, navigate]);

  // Live provisional totals calculation (client-side preview only)
  const liveTotals = useMemo(() => {
    let subtotal = 0;
    let discountTotal = 0;
    let taxTotal = 0;

    lineItems.forEach(item => {
      const q = Number(item.quantity) || 0;
      const r = Number(item.rate) || 0;
      const d = Number(item.discount) || 0;
      const t = Number(item.taxPercent) || 0;

      const itemRaw = q * r;
      const itemNet = Math.max(0, itemRaw - d);
      const itemTax = (itemNet * t) / 100;

      subtotal += itemRaw;
      discountTotal += d;
      taxTotal += itemTax;
    });

    const taxableAmount = Math.max(0, subtotal - discountTotal);
    const grandTotal = taxableAmount + taxTotal;

    return {
      subtotal,
      discountTotal,
      taxableAmount,
      taxTotal,
      grandTotal
    };
  }, [lineItems]);

  const handleSelectCustomer = (e) => {
    const selectedCompany = e.target.value;
    setCompanyName(selectedCompany);
    setCustomerName(selectedCompany);

    if (Array.isArray(visibleLeads)) {
      const match = visibleLeads.find(l => l.company === selectedCompany);
      if (match) {
        setLeadId(match.id || match._id);
        setContactPerson(match.contactPerson || match.contactPerson1 || '');
      }
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrorMessage('');

    // Convenience validation
    if (!companyName.trim() && !customerName.trim()) {
      setErrorMessage('Please provide or select a Customer / Company Name.');
      return;
    }

    if (lineItems.length === 0) {
      setErrorMessage('Please add at least one line item.');
      return;
    }

    for (let i = 0; i < lineItems.length; i++) {
      const item = lineItems[i];
      if (!item.name?.trim() && !item.description?.trim()) {
        setErrorMessage(`Line Item #${i + 1} requires a valid description.`);
        return;
      }
      if (Number(item.quantity) <= 0) {
        setErrorMessage(`Line Item #${i + 1} quantity must be greater than 0.`);
        return;
      }
      if (Number(item.rate) < 0) {
        setErrorMessage(`Line Item #${i + 1} rate cannot be negative.`);
        return;
      }
    }

    setIsSubmitting(true);
    try {
      const payload = {
        customerId: customerId || undefined,
        leadId: leadId || undefined,
        customerCode: customerCode || undefined,
        customerName: customerName || companyName,
        companyName: companyName || customerName,
        contactPerson: contactPerson || '',
        lineItems: lineItems.map(it => ({
          ...it,
          quantity: it.quantity === '' ? 1 : Math.max(1, Number(it.quantity) || 1),
          rate: it.rate === '' ? 0 : Math.max(0, Number(it.rate) || 0),
          discount: it.discount === '' ? 0 : Math.max(0, Number(it.discount) || 0),
          taxPercent: it.taxPercent === '' ? 18 : Number(it.taxPercent ?? 18),
        })),
        paymentTerms,
        deliveryTerms,
        termsAndConditions,
        notes,
        status: isEditMode ? quotationStatus : undefined,
        validUntil: validUntil ? new Date(validUntil).toISOString() : undefined
      };

      let result;
      if (isEditMode) {
        result = await quotationApi.update(id, payload);
        addToast?.('Quotation updated successfully!', 'success');
      } else {
        result = await quotationApi.create(payload);
        addToast?.('Quotation created in DRAFT status!', 'success');
      }

      const redirectId = result?._id || result?.id || result?.quotationNo || id;
      navigate(`/crm/quotations/${redirectId}`);
    } catch (err) {
      console.error('Failed to save quotation:', err);
      setErrorMessage(err.message || 'Error saving quotation. Please review inputs and try again.');
      setIsSubmitting(false);
    }
  };

  if (isLoadingQuotation) {
    return (
      <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', padding: 60, gap: 12 }}>
        <Loader2 size={28} style={{ animation: 'spin 1s linear infinite' }} color="#2E6FA0" />
        <span style={{ fontSize: 13, fontWeight: 600, color: '#64748b' }}>Loading quotation details...</span>
      </div>
    );
  }

  const isRevision = Boolean(quotationNo && /-R\d+/i.test(quotationNo));

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 16, maxWidth: 1100, margin: '0 auto' }}>
      {/* ── Top Bar ── */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 12 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <button
            type="button"
            onClick={() => navigate(-1)}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: 5,
              padding: '6px 10px',
              borderRadius: 6,
              border: '1px solid #cbd5e1',
              backgroundColor: '#ffffff',
              color: '#475569',
              fontSize: 12,
              fontWeight: 600,
              cursor: 'pointer'
            }}
          >
            <ArrowLeft size={13} />
            <span>Back</span>
          </button>

          <div>
            <h1 style={{ margin: 0, fontSize: 19, fontWeight: 800, color: '#0f172a', letterSpacing: '-0.02em' }}>
              {isEditMode ? `Edit Quotation — ${quotationNo || id}` : 'Create New Quotation'}
            </h1>
            <p style={{ margin: '2px 0 0', fontSize: 12, color: '#64748b' }}>
              {isEditMode
                ? `Editing quotation (${quotationStatus}). Server will recalculate totals and dimensions upon saving.`
                : 'Initial quotation will be saved in DRAFT status with auto-generated QT-XXXXX sequence.'}
            </p>
          </div>
        </div>

        {isRevision && (
          <div style={{ display: 'flex', alignItems: 'center', gap: 6, padding: '4px 10px', borderRadius: 6, backgroundColor: '#ede9fe', color: '#7c3aed', fontSize: 11.5, fontWeight: 700, border: '1px solid #ddd6fe' }}>
            <GitBranch size={13} />
            <span>Editing Revision {quotationNo}</span>
          </div>
        )}
      </div>

      {errorMessage && (
        <div style={{ padding: '12px 14px', backgroundColor: '#fef2f2', border: '1px solid #fecaca', borderRadius: 8, display: 'flex', alignItems: 'center', gap: 8, color: '#dc2626', fontSize: 12.5 }}>
          <AlertCircle size={16} style={{ flexShrink: 0 }} />
          <span>{errorMessage}</span>
        </div>
      )}

      <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
        {/* ── Section A: Customer Details ── */}
        <div style={{ backgroundColor: '#ffffff', border: '1px solid #e2e8f0', borderRadius: 8, padding: '14px 16px', display: 'flex', flexDirection: 'column', gap: 12 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 6, borderBottom: '1px solid #f1f5f9', paddingBottom: 8 }}>
            <Building2 size={14} color="#2E6FA0" />
            <span style={{ fontSize: 12, fontWeight: 700, color: '#334155', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
              Customer Snapshot
            </span>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: 12 }}>
            {/* Customer Selector / Name */}
            <div>
              <label style={{ display: 'block', fontSize: 11, fontWeight: 700, color: '#475569', marginBottom: 4 }}>
                Customer / Company Name <span style={{ color: '#dc2626' }}>*</span>
              </label>
              <input
                type="text"
                required
                list="crm-companies-list"
                placeholder="Type or select customer..."
                value={companyName}
                onChange={handleSelectCustomer}
                style={{
                  width: '100%',
                  padding: '7px 10px',
                  borderRadius: 6,
                  border: '1px solid #cbd5e1',
                  fontSize: 12.5,
                  fontWeight: 600,
                  color: '#0f172a',
                  outline: 'none',
                  boxSizing: 'border-box'
                }}
              />
              <datalist id="crm-companies-list">
                {Array.isArray(visibleLeads) && visibleLeads.map((lead, idx) => (
                  <option key={idx} value={lead.company}>{lead.company} ({lead.contactPerson || 'Lead'})</option>
                ))}
              </datalist>
            </div>

            {/* Contact Person */}
            <div>
              <label style={{ display: 'block', fontSize: 11, fontWeight: 700, color: '#475569', marginBottom: 4 }}>
                Contact Person
              </label>
              <input
                type="text"
                placeholder="e.g. Purchase Manager"
                value={contactPerson}
                onChange={e => setContactPerson(e.target.value)}
                style={{
                  width: '100%',
                  padding: '7px 10px',
                  borderRadius: 6,
                  border: '1px solid #cbd5e1',
                  fontSize: 12.5,
                  color: '#0f172a',
                  outline: 'none',
                  boxSizing: 'border-box'
                }}
              />
            </div>

            {/* Valid Until Date */}
            <div>
              <label style={{ display: 'block', fontSize: 11, fontWeight: 700, color: '#475569', marginBottom: 4 }}>
                Valid Until Date <span style={{ color: '#dc2626' }}>*</span>
              </label>
              <input
                type="date"
                required
                value={validUntil}
                onChange={e => setValidUntil(e.target.value)}
                style={{
                  width: '100%',
                  padding: '7px 10px',
                  borderRadius: 6,
                  border: '1px solid #cbd5e1',
                  fontSize: 12.5,
                  fontWeight: 600,
                  color: '#0f172a',
                  outline: 'none',
                  boxSizing: 'border-box'
                }}
              />
            </div>
          </div>
        </div>

        {/* ── Section B: Line Items & Dimensions ── */}
        <div style={{ backgroundColor: '#ffffff', border: '1px solid #e2e8f0', borderRadius: 8, padding: '14px 16px' }}>
          <LineItemEditor
            items={lineItems}
            onChange={setLineItems}
            disabled={isSubmitting}
          />
        </div>

        {/* ── Live Estimated Totals Preview Bar ── */}
        <div
          style={{
            backgroundColor: '#f8fafc',
            border: '1px solid #e2e8f0',
            borderRadius: 8,
            padding: '12px 16px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            flexWrap: 'wrap',
            gap: 12
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 11.5, color: '#64748b' }}>
            <AlertCircle size={14} color="#0284c7" />
            <span>
              <b>Live Provisional Preview:</b> Final figures are calculated and audited strictly server-side upon saving.
            </span>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: 16, fontSize: 12 }}>
            <div>
              <span style={{ color: '#64748b' }}>Subtotal: </span>
              <b style={{ color: '#0f172a' }}>₹{liveTotals.subtotal.toLocaleString('en-IN')}</b>
            </div>
            <div>
              <span style={{ color: '#64748b' }}>Discount: </span>
              <b style={{ color: '#dc2626' }}>-₹{liveTotals.discountTotal.toLocaleString('en-IN')}</b>
            </div>
            <div>
              <span style={{ color: '#64748b' }}>Est. GST (18%): </span>
              <b style={{ color: '#0f172a' }}>₹{Math.round(liveTotals.taxTotal).toLocaleString('en-IN')}</b>
            </div>
            <div style={{ fontSize: 14, fontWeight: 800, color: '#059669', paddingLeft: 12, borderLeft: '1px solid #cbd5e1' }}>
              <span>Grand Total: ₹{Math.round(liveTotals.grandTotal).toLocaleString('en-IN')}</span>
            </div>
          </div>
        </div>

        {/* ── Section C: Commercial Terms ── */}
        <div style={{ backgroundColor: '#ffffff', border: '1px solid #e2e8f0', borderRadius: 8, padding: '14px 16px', display: 'flex', flexDirection: 'column', gap: 12 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 6, borderBottom: '1px solid #f1f5f9', paddingBottom: 8 }}>
            <FileText size={14} color="#2E6FA0" />
            <span style={{ fontSize: 12, fontWeight: 700, color: '#334155', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
              Commercial Terms & Notes
            </span>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
            <div>
              <label style={{ display: 'block', fontSize: 11, fontWeight: 700, color: '#475569', marginBottom: 4 }}>
                Payment Terms
              </label>
              <input
                type="text"
                value={paymentTerms}
                onChange={e => setPaymentTerms(e.target.value)}
                placeholder="e.g. 50% Advance with PO, 50% on LR"
                style={{
                  width: '100%',
                  padding: '7px 10px',
                  borderRadius: 6,
                  border: '1px solid #cbd5e1',
                  fontSize: 12,
                  color: '#0f172a',
                  outline: 'none',
                  boxSizing: 'border-box'
                }}
              />
            </div>

            <div>
              <label style={{ display: 'block', fontSize: 11, fontWeight: 700, color: '#475569', marginBottom: 4 }}>
                Delivery Terms
              </label>
              <input
                type="text"
                value={deliveryTerms}
                onChange={e => setDeliveryTerms(e.target.value)}
                placeholder="e.g. Ex-factory Surat, 7-10 days"
                style={{
                  width: '100%',
                  padding: '7px 10px',
                  borderRadius: 6,
                  border: '1px solid #cbd5e1',
                  fontSize: 12,
                  color: '#0f172a',
                  outline: 'none',
                  boxSizing: 'border-box'
                }}
              />
            </div>
          </div>

          <div>
            <label style={{ display: 'block', fontSize: 11, fontWeight: 700, color: '#475569', marginBottom: 4 }}>
              Terms & Conditions
            </label>
            <textarea
              rows={4}
              value={termsAndConditions}
              onChange={e => setTermsAndConditions(e.target.value)}
              style={{
                width: '100%',
                padding: '8px 10px',
                borderRadius: 6,
                border: '1px solid #cbd5e1',
                fontSize: 12,
                color: '#0f172a',
                outline: 'none',
                resize: 'vertical',
                boxSizing: 'border-box'
              }}
            />
          </div>

          <div>
            <label style={{ display: 'block', fontSize: 11, fontWeight: 700, color: '#475569', marginBottom: 4 }}>
              Internal Notes (Optional)
            </label>
            <input
              type="text"
              value={notes}
              onChange={e => setNotes(e.target.value)}
              placeholder="Internal sales remarks or client negotiation context..."
              style={{
                width: '100%',
                padding: '7px 10px',
                borderRadius: 6,
                border: '1px solid #cbd5e1',
                fontSize: 12,
                color: '#0f172a',
                outline: 'none',
                boxSizing: 'border-box'
              }}
            />
          </div>
        </div>

        {/* ── Footer Actions ── */}
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'flex-end', gap: 10, paddingBottom: 20 }}>
          <button
            type="button"
            onClick={() => navigate(-1)}
            disabled={isSubmitting}
            style={{
              padding: '8px 16px',
              borderRadius: 7,
              border: '1px solid #cbd5e1',
              backgroundColor: '#ffffff',
              color: '#475569',
              fontSize: 12.5,
              fontWeight: 600,
              cursor: 'pointer'
            }}
          >
            Cancel
          </button>

          <button
            type="submit"
            disabled={isSubmitting}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: 6,
              padding: '8px 22px',
              borderRadius: 7,
              backgroundColor: '#2E6FA0',
              color: '#ffffff',
              border: 'none',
              fontSize: 13,
              fontWeight: 700,
              cursor: isSubmitting ? 'not-allowed' : 'pointer',
              opacity: isSubmitting ? 0.7 : 1,
              boxShadow: '0 2px 8px rgba(46,111,160,0.30)'
            }}
          >
            {isSubmitting ? (
              <Loader2 size={14} style={{ animation: 'spin 1s linear infinite' }} />
            ) : (
              <Save size={14} />
            )}
            <span>{isSubmitting ? 'Saving...' : 'Save as Draft'}</span>
          </button>
        </div>
      </form>
    </div>
  );
};

export default CrmQuotationCreateEdit;
