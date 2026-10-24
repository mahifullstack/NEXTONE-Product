// Task Types and Dynamic Requirements Configuration
// Strict JavaScript only

export const TASK_TYPES = [
  {
    id: 'type-sales-report',
    name: 'Daily Sales Report',
    category: 'Commercial',
    description: 'Submission of end-of-day sales visits, customer commitments, and order bookings.',
    hasCompulsoryRequirement: true,
    requirements: [
      { id: 'req-sales-doc', name: 'Sales Report Sheet', isRequired: true },
      { id: 'req-screenshot', name: 'ERP Screenshot', isRequired: true },
      { id: 'req-invoice', name: 'PO / Invoice Copy', isRequired: false },
      { id: 'req-supporting', name: 'Customer Meeting Notes', isRequired: false }
    ]
  },
  {
    id: 'type-maintenance',
    name: 'Machine Preventive Maintenance',
    category: 'Engineering',
    description: 'Scheduled lubrication, pneumatic inspection, and electrical terminal torquing.',
    hasCompulsoryRequirement: true,
    requirements: [
      { id: 'req-pm-check', name: 'Completed PM Checklist', isRequired: true },
      { id: 'req-part-photo', name: 'Worn Parts Replacement Photo', isRequired: true },
      { id: 'req-oil-log', name: 'Lubrication Log', isRequired: false },
      { id: 'req-calib', name: 'Calibration Certificate', isRequired: false }
    ]
  },
  {
    id: 'type-safety',
    name: 'Plant Safety Audit',
    category: 'Safety & Compliance',
    description: 'Weekly walkthrough of fire extinguishers, PPE adherence, and emergency exits.',
    hasCompulsoryRequirement: true,
    requirements: [
      { id: 'req-audit-sheet', name: 'Signed Audit Checklist', isRequired: true },
      { id: 'req-hazard-pic', name: 'Hazard Observation Photos', isRequired: false }
    ]
  },
  {
    id: 'type-procure',
    name: 'Vendor PO & GRN Verification',
    category: 'Procurement',
    description: 'Verification of raw material delivery notes and warehouse acceptance slips.',
    hasCompulsoryRequirement: true,
    requirements: [
      { id: 'req-grn', name: 'Signed Goods Receipt Note (GRN)', isRequired: true },
      { id: 'req-vendor-bill', name: 'Vendor Tax Invoice', isRequired: true }
    ]
  },
  {
    id: 'type-admin-review',
    name: 'General Internal Review',
    category: 'Administration',
    description: 'Routine internal check-in, weekly planning, or team stand-up sync.',
    hasCompulsoryRequirement: false, // Attachment is optional!
    requirements: [
      { id: 'req-agenda', name: 'Meeting Agenda / Bullet Summary', isRequired: false },
      { id: 'req-followup', name: 'Action Items List', isRequired: false }
    ]
  }
];
