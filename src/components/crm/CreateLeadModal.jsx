import React, { useState } from 'react';
import { X, Building2, User, Phone, Mail, MapPin, Layers, DollarSign, Tag } from 'lucide-react';
import { PIPELINE_STAGES, CRM_USERS, INITIAL_AREAS } from '../../data/mockCrmData.js';

export const CreateLeadModal = ({
  isOpen,
  onClose,
  onCreateLead,
  currentUser
}) => {
  if (!isOpen) return null;

  const defaultOwner = currentUser?.role === 'sales_executive' 
    ? currentUser.id 
    : CRM_USERS[2]?.id || 'usr-exec-1';

  const [formData, setFormData] = useState({
    company: '',
    country: 'India',
    city: 'Ahmedabad',
    area: 'Sanand Industrial GIDC',
    latitude: '23.0135',
    longitude: '72.3820',
    contactPerson1: '',
    contactPerson2: '',
    mobile: '',
    email: '',
    productRequirement: '',
    estimatedValue: '',
    source: 'Trade Expo 2026',
    ownerId: defaultOwner,
    stage: 'New Lead',
    nextFollowupDate: new Date(Date.now() + 86400000).toISOString().slice(0, 10),
    plannedCall: 'First contact & qualification call',
    remarks: ''
  });

  const [error, setError] = useState('');

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!formData.company.trim() || !formData.contactPerson1.trim() || !formData.mobile.trim()) {
      setError('Please fill in Company Name, Contact Person, and Mobile number.');
      return;
    }

    const assignedUser = CRM_USERS.find((u) => u.id === formData.ownerId) || CRM_USERS[0];

    const newLead = {
      ...formData,
      id: `LEAD-${Math.floor(100 + Math.random() * 900)}`,
      estimatedValue: Number(formData.estimatedValue) || 1000000,
      ownerName: assignedUser.name,
      createdAt: new Date().toISOString().slice(0, 10),
      lastCallDate: null,
      outcome: 'New lead recorded. Pending first contact.'
    };

    onCreateLead(newLead);
    onClose();
  };

  return (
    <div className="modal-backdrop-blur">
      <div className="modal-card-medium">
        <div className="modal-header-clean">
          <div className="flex items-center gap-2">
            <div className="modal-icon-badge blue">
              <Building2 size={20} />
            </div>
            <div>
              <h3 className="modal-title-text">Create New Lead</h3>
              <p className="modal-subtitle-text">Fill in lead details to begin the CRM customer pipeline</p>
            </div>
          </div>
          <button type="button" className="btn-modal-close" onClick={onClose}>
            <X size={20} />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="modal-form-body">
          {error && <div className="modal-error-banner">{error}</div>}

          {/* Company Details */}
          <div className="form-section-title">Company &amp; Location Details</div>
          <div className="form-grid-two">
            <div className="form-group">
              <label className="form-label">Company Name *</label>
              <input
                type="text"
                name="company"
                required
                className="form-input"
                placeholder="e.g. Apex Industrial Solutions Ltd"
                value={formData.company}
                onChange={handleChange}
              />
            </div>

            <div className="form-group">
              <label className="form-label">Country</label>
              <input
                type="text"
                name="country"
                className="form-input"
                value={formData.country}
                onChange={handleChange}
              />
            </div>

            <div className="form-group">
              <label className="form-label">City / Region</label>
              <input
                type="text"
                name="city"
                className="form-input"
                placeholder="e.g. Ahmedabad"
                value={formData.city}
                onChange={handleChange}
              />
            </div>

            <div className="form-group">
              <label className="form-label">Area / Industrial Zone</label>
              <input
                type="text"
                name="area"
                className="form-input"
                placeholder="e.g. Sanand GIDC Phase 2"
                value={formData.area}
                onChange={handleChange}
              />
            </div>
          </div>

          {/* Contact Details */}
          <div className="form-section-title mt-3">Contact Persons</div>
          <div className="form-grid-two">
            <div className="form-group">
              <label className="form-label">Primary Contact Person *</label>
              <input
                type="text"
                name="contactPerson1"
                required
                className="form-input"
                placeholder="e.g. Rahul Sharma (VP Purchase)"
                value={formData.contactPerson1}
                onChange={handleChange}
              />
            </div>

            <div className="form-group">
              <label className="form-label">Secondary Contact Person</label>
              <input
                type="text"
                name="contactPerson2"
                className="form-input"
                placeholder="e.g. Vijay Mehta (Plant Manager)"
                value={formData.contactPerson2}
                onChange={handleChange}
              />
            </div>

            <div className="form-group">
              <label className="form-label">Mobile Number *</label>
              <input
                type="tel"
                inputMode="numeric"
                maxLength={10}
                pattern="\d{10}"
                name="mobile"
                required
                className="form-input"
                placeholder="10-digit mobile (e.g. 9825012345)"
                value={formData.mobile}
                onChange={(e) => handleChange({ target: { name: 'mobile', value: e.target.value.replace(/\D/g, '').slice(0, 10) } })}
              />
            </div>

            <div className="form-group">
              <label className="form-label">Work Email</label>
              <input
                type="email"
                name="email"
                className="form-input"
                placeholder="contact@company.com"
                value={formData.email}
                onChange={handleChange}
              />
            </div>
          </div>

          {/* Requirement & Commercials */}
          <div className="form-section-title mt-3">Requirement &amp; Commercials</div>
          <div className="form-grid-two">
            <div className="form-group col-span-2">
              <label className="form-label">Product Requirement / Name *</label>
              <textarea
                name="productRequirement"
                required
                rows={2}
                className="form-input"
                placeholder="Describe product requirement, quantities, capacity specifications..."
                value={formData.productRequirement}
                onChange={handleChange}
              />
            </div>

            <div className="form-group">
              <label className="form-label">Estimated Deal Value (INR)</label>
              <input
                type="number"
                name="estimatedValue"
                className="form-input"
                placeholder="e.g. 2500000"
                value={formData.estimatedValue}
                onChange={handleChange}
              />
            </div>

            <div className="form-group">
              <label className="form-label">Lead Source</label>
              <select
                name="source"
                className="form-input"
                value={formData.source}
                onChange={handleChange}
              >
                <option value="Manual Entry">Manually</option>
                <option value="Website">Website</option>
                <option value="IndiaMART">IndiaMART</option>
                <option value="Referral">Referral</option>
                <option value="Cold Call">Cold Call</option>
                <option value="LinkedIn">LinkedIn</option>
                <option value="Exhibition">Trade Expo / Exhibition</option>
                <option value="WhatsApp">WhatsApp</option>
                <option value="Direct Visit">Direct Visit</option>
              </select>
            </div>
          </div>

          {/* Assignment & Initial Stage */}
          <div className="form-section-title mt-3">Assignment &amp; Initial Schedule</div>
          <div className="form-grid-two">
            <div className="form-group">
              <label className="form-label">Assign Lead To (Sales Executive/Manager)</label>
              <select
                name="ownerId"
                className="form-input"
                value={formData.ownerId}
                onChange={handleChange}
                disabled={currentUser?.role === 'sales_executive'}
              >
                {CRM_USERS.map((u) => (
                  <option key={u.id} value={u.id}>
                    {u.name} — {u.roleLabel} ({u.area})
                  </option>
                ))}
              </select>
            </div>

            <div className="form-group">
              <label className="form-label">Pipeline Stage</label>
              <select
                name="stage"
                className="form-input"
                value={formData.stage}
                onChange={handleChange}
              >
                {PIPELINE_STAGES.map((s) => (
                  <option key={s} value={s}>{s}</option>
                ))}
              </select>
            </div>

            <div className="form-group">
              <label className="form-label">Initial Follow-up Date</label>
              <input
                type="date"
                name="nextFollowupDate"
                className="form-input"
                value={formData.nextFollowupDate}
                onChange={handleChange}
              />
            </div>

            <div className="form-group">
              <label className="form-label">Planned Call Objective</label>
              <input
                type="text"
                name="plannedCall"
                className="form-input"
                placeholder="e.g. Schedule product demo"
                value={formData.plannedCall}
                onChange={handleChange}
              />
            </div>
          </div>

          {/* Modal Footer Actions */}
          <div className="modal-footer-row mt-4">
            <button type="button" className="btn-secondary" onClick={onClose}>
              Cancel
            </button>
            <button type="submit" className="btn-primary-blue">
              Save &amp; Start CRM Pipeline
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
