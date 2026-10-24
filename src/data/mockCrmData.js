// CRM Mock Data & System Constants matching PDF Specification

export const CRM_USERS = [
  {
    id: 'usr-admin',
    name: 'Rajesh Mehta',
    email: 'admin@niltone.com',
    role: 'admin',
    roleLabel: 'Admin',
    designation: 'Managing Director & System Administrator',
    avatar: 'https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?w=150&auto=format&fit=crop&q=80',
    area: 'Global / Head Office',
    phone: '+91 98250 11000'
  },
  {
    id: 'usr-manager',
    name: 'Priya Sharma',
    email: 'manager@niltone.com',
    role: 'sales_manager',
    roleLabel: 'Sales Manager',
    designation: 'Regional Sales Manager (West & North)',
    avatar: 'https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?w=150&auto=format&fit=crop&q=80',
    area: 'West & North Region',
    phone: '+91 98250 22000'
  },
  {
    id: 'usr-exec-1',
    name: 'Amit Patel',
    email: 'executive@niltone.com',
    role: 'sales_executive',
    roleLabel: 'Sales Executive',
    designation: 'Senior Sales Executive - Industrial Equipments',
    avatar: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=150&auto=format&fit=crop&q=80',
    area: 'Ahmedabad & Gujarat Industrial Belt',
    phone: '+91 98250 33001'
  },
  {
    id: 'usr-exec-2',
    name: 'Vikram Singh',
    email: 'vikram@niltone.com',
    role: 'sales_executive',
    roleLabel: 'Sales Executive',
    designation: 'Field Sales Executive - Northern Belt',
    avatar: 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=150&auto=format&fit=crop&q=80',
    area: 'Delhi NCR & Haryana',
    phone: '+91 98250 33002'
  }
];

export const PIPELINE_STAGES = [
  'New Lead',
  'Qualified',
  'Not Qualified',
  'Not Interested',
  'Quotation',
  'Sample',
  'Order',
  'Lost'
];

export const FOLLOWUP_TYPES = [
  'Call',
  'SMS',
  'WhatsApp',
  'Personal Meeting',
  'Online Meeting',
  'LinkedIn',
  'Email',
  'Other'
];

export const INITIAL_LEADS = [
  {
    id: 'LEAD-101',
    company: 'Apex Precision Engineering Ltd',
    country: 'India',
    city: 'Ahmedabad',
    area: 'Sanand Industrial GIDC',
    latitude: '23.0135',
    longitude: '72.3820',
    contactPerson1: 'Manish Trivedi (Purchase VP)',
    contactPerson2: 'Sanjay Rawat (Plant Head)',
    mobile: '+91 98251 44550',
    email: 'm.trivedi@apexprecision.com',
    productRequirement: 'High-Precision CNC Milling & Automation Spindles (5 Units)',
    estimatedValue: 4500000,
    source: 'Trade Expo 2026',
    ownerId: 'usr-exec-1',
    ownerName: 'Amit Patel',
    stage: 'Quotation',
    nextFollowupDate: '2026-09-08',
    lastCallDate: '2026-09-05',
    plannedCall: 'Price negotiation on Rev 2 quotation',
    outcome: 'Client requested 5% bulk discount; reviewing revised draft',
    remarks: 'High potential customer, prospective repeat buyer',
    createdAt: '2026-08-20'
  },
  {
    id: 'LEAD-102',
    company: 'Sterling Pharma Machinery Pvt Ltd',
    country: 'India',
    city: 'Vadodara',
    area: 'Makarpura Industrial Zone',
    latitude: '22.2541',
    longitude: '73.1932',
    contactPerson1: 'Deepak Joshi (Technical Director)',
    contactPerson2: 'Kavita Dave (Procurement Lead)',
    mobile: '+91 98980 12345',
    email: 'd.joshi@sterlingpharma.com',
    productRequirement: 'Sanitary Grade Liquid Filling & Sealing Lines',
    estimatedValue: 7200000,
    source: 'Website Inquiry',
    ownerId: 'usr-exec-1',
    ownerName: 'Amit Patel',
    stage: 'Order / Place Order',
    nextFollowupDate: '2026-09-07',
    lastCallDate: '2026-09-06',
    plannedCall: 'Order confirmation and advance payment collection',
    outcome: 'Quotation approved by board. PO issued.',
    remarks: 'Ready for conversion to confirmed order and 30% advance',
    createdAt: '2026-08-14'
  },
  {
    id: 'LEAD-103',
    company: 'Zenith Heavy Hydraulics Corp',
    country: 'India',
    city: 'Faridabad',
    area: 'Sector 25 Industrial Estate',
    latitude: '28.3842',
    longitude: '77.3129',
    contactPerson1: 'Harvinder Gill (Operations Head)',
    contactPerson2: 'Rameshwar Dayal (Director)',
    mobile: '+91 98110 55432',
    email: 'hgill@zenithhydraulics.com',
    productRequirement: 'Hydraulic Power Packs & Control Manifolds (300 Bar)',
    estimatedValue: 3100000,
    source: 'Referral',
    ownerId: 'usr-exec-2',
    ownerName: 'Vikram Singh',
    stage: 'Need Sample / Need Quotation',
    nextFollowupDate: '2026-09-07',
    lastCallDate: '2026-09-03',
    plannedCall: 'Send preliminary technical spec and formal price quote',
    outcome: 'CAD drawing approved by engineering team',
    remarks: 'Awaiting BOM validation from customer side',
    createdAt: '2026-08-28'
  },
  {
    id: 'LEAD-104',
    company: 'Quantum Green Energy Systems',
    country: 'India',
    city: 'Surat',
    area: 'Sachin SEZ Zone',
    latitude: '21.0820',
    longitude: '72.8423',
    contactPerson1: 'Nitin Bhatt (Managing Director)',
    contactPerson2: 'Sonal Solanki (Finance Head)',
    mobile: '+91 97270 99881',
    email: 'nitin@quantumgreen.in',
    productRequirement: 'Custom Inverter Housings & Thermal Heatsinks',
    estimatedValue: 1850000,
    source: 'Cold Outreach',
    ownerId: 'usr-exec-1',
    ownerName: 'Amit Patel',
    stage: 'Qualified',
    nextFollowupDate: '2026-09-09',
    lastCallDate: '2026-09-04',
    plannedCall: 'Technical capability presentation via Online Meeting',
    outcome: 'Expressed solid interest; requested our factory audit certificate',
    remarks: 'Budget already allocated for Q3',
    createdAt: '2026-09-01'
  },
  {
    id: 'LEAD-105',
    company: 'Metro Fasteners & Auto Components',
    country: 'India',
    city: 'Gurugram',
    area: 'Manesar IMT Phase 2',
    latitude: '28.3512',
    longitude: '76.9421',
    contactPerson1: 'Anand Chauhan (General Manager)',
    contactPerson2: 'Pooja Verma (Store & Purchase)',
    mobile: '+91 98102 67890',
    email: 'anand.c@metrofasteners.com',
    productRequirement: 'Automatic Inspection Sorting Sorters & Conveyors',
    estimatedValue: 5400000,
    source: 'Direct Inbound',
    ownerId: 'usr-exec-2',
    ownerName: 'Vikram Singh',
    stage: 'Joint Lead',
    nextFollowupDate: '2026-09-10',
    lastCallDate: '2026-09-02',
    plannedCall: 'Joint site visit with Sales Manager Priya Sharma',
    outcome: 'Manager level meeting requested for high value validation',
    remarks: 'Joint lead review pending with Sales Manager',
    createdAt: '2026-08-18'
  },
  {
    id: 'LEAD-106',
    company: 'Bharati Agro Processing Machinery',
    country: 'India',
    city: 'Rajkot',
    area: 'Aji GIDC Industrial Area',
    latitude: '22.2855',
    longitude: '70.8354',
    contactPerson1: 'Kishorebhai Patel (Proprietor)',
    contactPerson2: 'Jignesh Patel (Production In-charge)',
    mobile: '+91 94262 77112',
    email: 'kishore@bharatiagro.co.in',
    productRequirement: 'Heavy duty grain sorting and pneumatic elevators',
    estimatedValue: 2400000,
    source: 'Exhibition',
    ownerId: 'usr-exec-1',
    ownerName: 'Amit Patel',
    stage: 'Payment',
    nextFollowupDate: '2026-09-07',
    lastCallDate: '2026-09-06',
    plannedCall: 'Balance 50% payment collection follow-up before dispatch',
    outcome: 'RTGS initiated; UTR number expected by today evening',
    remarks: 'Machine assembled and ready in warehouse',
    createdAt: '2026-07-25'
  },
  {
    id: 'LEAD-107',
    company: 'Nova Polymers Extrusions',
    country: 'India',
    city: 'Noida',
    area: 'Sector 63 Industrial Zone',
    latitude: '28.6280',
    longitude: '77.3820',
    contactPerson1: 'Sunil Aggarwal (CEO)',
    contactPerson2: 'Alok Gupta (Technical Advisor)',
    mobile: '+91 99100 88223',
    email: 'sunil@novapolymers.com',
    productRequirement: 'Extruder Barrel Heating & Cooling System',
    estimatedValue: 1200000,
    source: 'LinkedIn',
    ownerId: 'usr-exec-2',
    ownerName: 'Vikram Singh',
    stage: 'Customer Service',
    nextFollowupDate: '2026-09-08',
    lastCallDate: '2026-09-04',
    plannedCall: 'Post-installation service checklist check-in',
    outcome: 'Commissioning done; minor calibration needed on sensor',
    remarks: 'Customer service ticket open for calibration support',
    createdAt: '2026-07-10'
  },
  {
    id: 'LEAD-108',
    company: 'BlueWave Packaging Solutions',
    country: 'India',
    city: 'Mumbai',
    area: 'Andheri East MIDC',
    latitude: '19.1136',
    longitude: '72.8697',
    contactPerson1: 'Rajeev Singhania (Head of Procurement)',
    contactPerson2: 'Nalini Iyer (Commercial Officer)',
    mobile: '+91 98200 44332',
    email: 'rsinghania@bluewavepack.com',
    productRequirement: 'Box Taping & Robotic Palletizer Unit',
    estimatedValue: 8800000,
    source: 'Google Ads',
    ownerId: 'usr-manager',
    ownerName: 'Priya Sharma',
    stage: 'New Lead',
    nextFollowupDate: '2026-09-07',
    lastCallDate: '2026-09-06',
    plannedCall: 'Initial discovery call to qualify requirements and timeline',
    outcome: 'Lead received today morning, assigned for quick contact',
    remarks: 'Urgent turnaround requested by client',
    createdAt: '2026-09-06'
  }
];

export const INITIAL_FOLLOWUPS = [
  {
    id: 'FLP-201',
    leadId: 'LEAD-102',
    company: 'Sterling Pharma Machinery Pvt Ltd',
    contactPerson: 'Deepak Joshi',
    phone: '+91 98980 12345',
    type: 'Personal Meeting',
    scheduledDate: '2026-09-07',
    scheduledTime: '11:30 AM',
    status: 'Today',
    agenda: 'Collect signed Purchase Order and stamp advance bank confirmation',
    assignedTo: 'usr-exec-1',
    assignedName: 'Amit Patel',
    outcome: '',
    remarks: 'Take physical copies of warranty certificates'
  },
  {
    id: 'FLP-202',
    leadId: 'LEAD-106',
    company: 'Bharati Agro Processing Machinery',
    contactPerson: 'Kishorebhai Patel',
    phone: '+91 94262 77112',
    type: 'Call',
    scheduledDate: '2026-09-07',
    scheduledTime: '02:00 PM',
    status: 'Today',
    agenda: 'Confirm RTGS payment UTR number for dispatch authorization',
    assignedTo: 'usr-exec-1',
    assignedName: 'Amit Patel',
    outcome: '',
    remarks: 'Dispatch team waiting on green signal from accounts'
  },
  {
    id: 'FLP-203',
    leadId: 'LEAD-103',
    company: 'Zenith Heavy Hydraulics Corp',
    contactPerson: 'Harvinder Gill',
    phone: '+91 98110 55432',
    type: 'WhatsApp',
    scheduledDate: '2026-09-07',
    scheduledTime: '04:00 PM',
    status: 'Today',
    agenda: 'Share detailed hydraulic power pack datasheets and quotation draft',
    assignedTo: 'usr-exec-2',
    assignedName: 'Vikram Singh',
    outcome: '',
    remarks: 'Customer prefers WhatsApp PDF over email'
  },
  {
    id: 'FLP-204',
    leadId: 'LEAD-101',
    company: 'Apex Precision Engineering Ltd',
    contactPerson: 'Manish Trivedi',
    phone: '+91 98251 44550',
    type: 'Online Meeting',
    scheduledDate: '2026-09-08',
    scheduledTime: '11:00 AM',
    status: 'Upcoming',
    agenda: 'Review Revised Quotation Rev 2 and discuss delivery timeline',
    assignedTo: 'usr-exec-1',
    assignedName: 'Amit Patel',
    outcome: '',
    remarks: 'Sales Manager Priya Sharma will also join this call'
  },
  {
    id: 'FLP-205',
    leadId: 'LEAD-105',
    company: 'Metro Fasteners & Auto Components',
    contactPerson: 'Anand Chauhan',
    phone: '+91 98102 67890',
    type: 'Personal Meeting',
    scheduledDate: '2026-09-10',
    scheduledTime: '10:30 AM',
    status: 'Upcoming',
    agenda: 'Joint Lead Review visit to Manesar plant with Sales Manager',
    assignedTo: 'usr-exec-2',
    assignedName: 'Vikram Singh',
    outcome: '',
    remarks: 'Plant visit gate pass arranged'
  },
  {
    id: 'FLP-206',
    leadId: 'LEAD-104',
    company: 'Quantum Green Energy Systems',
    contactPerson: 'Nitin Bhatt',
    phone: '+91 97270 99881',
    type: 'Email',
    scheduledDate: '2026-09-04',
    scheduledTime: '03:00 PM',
    status: 'Overdue',
    agenda: 'Send corporate profile, ISO 9001 certifications and customer testimonials',
    assignedTo: 'usr-exec-1',
    assignedName: 'Amit Patel',
    outcome: 'Pending sending documents',
    remarks: 'Customer followed up twice for certificates'
  }
];

export const INITIAL_QUOTATIONS = [
  {
    id: 'QT-901',
    leadId: 'LEAD-101',
    company: 'Apex Precision Engineering Ltd',
    contactPerson: 'Manish Trivedi',
    totalAmount: 4500000,
    taxAmount: 810000,
    finalAmount: 5310000,
    status: 'Approved',
    revisionNumber: 2,
    isJointLead: false,
    createdBy: 'Amit Patel',
    approvedBy: 'Priya Sharma (Sales Manager)',
    createdDate: '2026-09-02',
    validUntil: '2026-09-30',
    items: [
      { name: 'Precision CNC Spindle 24000 RPM', qty: 3, unitPrice: 900000, total: 2700000 },
      { name: 'High-Torque Servo Drives 7.5kW', qty: 3, unitPrice: 400000, total: 1200000 },
      { name: 'Integrated Automation Controller Panel', qty: 1, unitPrice: 600000, total: 600000 }
    ],
    terms: '30% Advance along with PO, 60% against proforma invoice before dispatch, 10% after commissioning.'
  },
  {
    id: 'QT-902',
    leadId: 'LEAD-102',
    company: 'Sterling Pharma Machinery Pvt Ltd',
    contactPerson: 'Deepak Joshi',
    totalAmount: 7200000,
    taxAmount: 1296000,
    finalAmount: 8496000,
    status: 'Approved',
    revisionNumber: 1,
    isJointLead: false,
    createdBy: 'Amit Patel',
    approvedBy: 'Priya Sharma (Sales Manager)',
    createdDate: '2026-08-25',
    validUntil: '2026-09-25',
    items: [
      { name: 'Sanitary Liquid Filling Line (120 BPM)', qty: 1, unitPrice: 5200000, total: 5200000 },
      { name: 'Automated Rotary Capping Machine', qty: 1, unitPrice: 2000000, total: 2000000 }
    ],
    terms: '40% advance, 50% on inspection, 10% on successful qualification.'
  },
  {
    id: 'QT-903',
    leadId: 'LEAD-105',
    company: 'Metro Fasteners & Auto Components',
    contactPerson: 'Anand Chauhan',
    totalAmount: 5400000,
    taxAmount: 972000,
    finalAmount: 6372000,
    status: 'Revision Required',
    revisionNumber: 1,
    isJointLead: true,
    createdBy: 'Vikram Singh',
    approvedBy: null,
    createdDate: '2026-09-04',
    validUntil: '2026-09-20',
    items: [
      { name: 'Optical Vision Sorting Machine (M10-M24)', qty: 2, unitPrice: 2700000, total: 5400000 }
    ],
    terms: 'Joint Lead Review: Sales Manager requested re-calculation of conveyor freight and AMC warranty clause.'
  },
  {
    id: 'QT-904',
    leadId: 'LEAD-103',
    company: 'Zenith Heavy Hydraulics Corp',
    contactPerson: 'Harvinder Gill',
    totalAmount: 3100000,
    taxAmount: 558000,
    finalAmount: 3658000,
    status: 'Draft',
    revisionNumber: 1,
    isJointLead: false,
    createdBy: 'Vikram Singh',
    approvedBy: null,
    createdDate: '2026-09-06',
    validUntil: '2026-10-06',
    items: [
      { name: 'Heavy-Duty Hydraulic Power Pack 300 Bar', qty: 2, unitPrice: 1550000, total: 3100000 }
    ],
    terms: 'Standard commercial warranty 12 months from delivery date.'
  }
];

export const INITIAL_ORDERS = [
  {
    id: 'ORD-501',
    quotationId: 'QT-902',
    leadId: 'LEAD-102',
    company: 'Sterling Pharma Machinery Pvt Ltd',
    customerPoNumber: 'PO-SPM-2026-88',
    productsSummary: 'Sanitary Liquid Filling Line (120 BPM) + Rotary Capper',
    totalAmount: 8496000,
    advancePaid: 3398400,
    pendingBalance: 5097600,
    responsibleEmployee: 'Amit Patel',
    orderDate: '2026-09-06',
    deliveryDate: '2026-11-15',
    progressStatus: 'Confirmed',
    stage: 'Order Placed & Drawing Sign-off'
  },
  {
    id: 'ORD-502',
    quotationId: 'QT-880',
    leadId: 'LEAD-106',
    company: 'Bharati Agro Processing Machinery',
    customerPoNumber: 'PO-BAPM-7711',
    productsSummary: 'Heavy duty grain sorting & pneumatic elevators',
    totalAmount: 2832000,
    advancePaid: 1416000,
    pendingBalance: 1416000,
    responsibleEmployee: 'Amit Patel',
    orderDate: '2026-08-10',
    deliveryDate: '2026-09-08',
    progressStatus: 'In Production',
    stage: 'Factory Assembly Done, Ready for Dispatch'
  }
];

export const INITIAL_PAYMENTS = [
  {
    invoiceId: 'INV-2026-101',
    orderId: 'ORD-501',
    company: 'Sterling Pharma Machinery Pvt Ltd',
    contactPerson: 'Deepak Joshi',
    totalAmount: 8496000,
    paidAmount: 3398400,
    pendingAmount: 5097600,
    dueDate: '2026-10-25',
    invoiceDate: '2026-09-06',
    status: 'Partial',
    paymentMode: 'NEFT / RTGS',
    lastFollowup: '2026-09-06: 40% Advance received with thanks.',
    nextAction: 'Balance payment on pre-dispatch inspection'
  },
  {
    invoiceId: 'INV-2026-089',
    orderId: 'ORD-502',
    company: 'Bharati Agro Processing Machinery',
    contactPerson: 'Kishorebhai Patel',
    totalAmount: 2832000,
    paidAmount: 1416000,
    pendingAmount: 1416000,
    dueDate: '2026-09-07',
    invoiceDate: '2026-08-15',
    status: 'Pending',
    paymentMode: 'RTGS',
    lastFollowup: '2026-09-06: Customer promised UTR transfer by 2 PM today.',
    nextAction: 'Confirm bank credit and issue dispatch gate pass'
  },
  {
    invoiceId: 'INV-2026-074',
    orderId: 'ORD-495',
    company: 'Nova Polymers Extrusions',
    contactPerson: 'Sunil Aggarwal',
    totalAmount: 1416000,
    paidAmount: 1416000,
    pendingAmount: 0,
    dueDate: '2026-08-20',
    invoiceDate: '2026-07-20',
    status: 'Paid',
    paymentMode: 'Cheque / Clearing',
    lastFollowup: 'Payment fully reconciled on August 22.',
    nextAction: 'No further collection action required.'
  }
];

export const INITIAL_SERVICE_TICKETS = [
  {
    id: 'SRV-301',
    company: 'Nova Polymers Extrusions',
    contactPerson: 'Sunil Aggarwal',
    phone: '+91 99100 88223',
    issue: 'Extruder barrel heater sensor calibration error',
    description: 'Zone 3 thermocouple reading fluctuating between 180°C and 240°C intermittently during peak shifts.',
    priority: 'High',
    assignedPerson: 'Vikram Singh',
    complaintDate: '2026-09-05',
    expectedResolutionDate: '2026-09-08',
    status: 'In Progress',
    resolutionNotes: 'Service technician dispatched with replacement PT-100 sensor and PID tuning module.'
  },
  {
    id: 'SRV-302',
    company: 'Apex Precision Engineering Ltd',
    contactPerson: 'Sanjay Rawat (Plant Head)',
    phone: '+91 98251 44550',
    issue: 'Preventive Maintenance manual requested for older Model N-40',
    description: 'Customer needs digital maintenance checklist and oil lubrication schedule for annual audit.',
    priority: 'Low',
    assignedPerson: 'Amit Patel',
    complaintDate: '2026-09-03',
    expectedResolutionDate: '2026-09-04',
    status: 'Resolved',
    resolutionNotes: 'PDF user manual & PM schedule sent via email. Customer acknowledged on call.'
  }
];

export const INITIAL_COMMUNICATIONS = [
  {
    id: 'COM-401',
    leadId: 'LEAD-101',
    company: 'Apex Precision Engineering Ltd',
    channel: 'Call',
    subject: 'Discussion on Quotation Rev 2 discount',
    content: 'Spoke with Mr. Manish Trivedi. Explained that 5% discount is feasible if payment terms are tightened to 50% advance. He agreed to deliberate with accounts.',
    loggedBy: 'Amit Patel',
    timestamp: '2026-09-05 15:45'
  },
  {
    id: 'COM-402',
    leadId: 'LEAD-102',
    company: 'Sterling Pharma Machinery Pvt Ltd',
    channel: 'WhatsApp',
    subject: 'Advance payment confirmation and signed PO copy',
    content: 'Received PDF copy of signed PO-SPM-2026-88 and UTR slip for INR 33,98,400. Acknowledged and notified production planning team.',
    loggedBy: 'Amit Patel',
    timestamp: '2026-09-06 17:20'
  },
  {
    id: 'COM-403',
    leadId: 'LEAD-105',
    company: 'Metro Fasteners & Auto Components',
    channel: 'Personal Meeting',
    subject: 'Technical capability review at client headquarters',
    content: 'Met GM Anand Chauhan. Explained high-speed optical sorting accuracy. They requested a site visit and joint sign-off with our Sales Manager.',
    loggedBy: 'Vikram Singh',
    timestamp: '2026-09-02 11:30'
  },
  {
    id: 'COM-404',
    leadId: 'LEAD-108',
    company: 'BlueWave Packaging Solutions',
    channel: 'Email',
    subject: 'Welcome email and preliminary catalog sent',
    content: 'Sent complete robotic palletizer catalog and corporate video link to Mr. Rajeev Singhania following inbound inquiry.',
    loggedBy: 'Priya Sharma',
    timestamp: '2026-09-06 10:15'
  }
];

export const INITIAL_CUSTOMER_HISTORY = [
  {
    id: 'HIS-01',
    leadId: 'LEAD-102',
    company: 'Sterling Pharma Machinery Pvt Ltd',
    date: '2026-08-14 10:00',
    type: 'Lead Created',
    actor: 'System / Inbound Web',
    title: 'New Lead Recorded',
    description: 'Inquiry received for Liquid Filling & Rotary Capping line via web form.'
  },
  {
    id: 'HIS-02',
    leadId: 'LEAD-102',
    company: 'Sterling Pharma Machinery Pvt Ltd',
    date: '2026-08-14 11:30',
    type: 'Assignment',
    actor: 'Priya Sharma (Sales Manager)',
    title: 'Lead Assigned to Amit Patel',
    description: 'Assigned to Western Region lead executive for immediate follow-up.'
  },
  {
    id: 'HIS-03',
    leadId: 'LEAD-102',
    company: 'Sterling Pharma Machinery Pvt Ltd',
    date: '2026-08-16 14:00',
    type: 'First Contact',
    actor: 'Amit Patel',
    title: 'First Contact & Requirement Gathering',
    description: 'Detailed phone consultation with Technical Director Deepak Joshi.'
  },
  {
    id: 'HIS-04',
    leadId: 'LEAD-102',
    company: 'Sterling Pharma Machinery Pvt Ltd',
    date: '2026-08-25 16:30',
    type: 'Quotation',
    actor: 'Amit Patel / Approved by Priya Sharma',
    title: 'Quotation QT-902 Generated & Approved',
    description: 'Formal quotation for INR 84,96,000 sent with 30-day validity.'
  },
  {
    id: 'HIS-05',
    leadId: 'LEAD-102',
    company: 'Sterling Pharma Machinery Pvt Ltd',
    date: '2026-09-06 14:00',
    type: 'Order Confirmed',
    actor: 'Amit Patel',
    title: 'PO Issued & Order ORD-501 Created',
    description: 'Customer issued PO-SPM-2026-88. Order status marked Confirmed.'
  },
  {
    id: 'HIS-06',
    leadId: 'LEAD-102',
    company: 'Sterling Pharma Machinery Pvt Ltd',
    date: '2026-09-06 17:00',
    type: 'Payment',
    actor: 'Finance Desk',
    title: 'Advance Payment Received',
    description: 'INR 33,98,400 (40% advance) received via RTGS. Invoice INV-2026-101 registered.'
  }
];

export const INITIAL_AREAS = [
  { id: 'area-1', name: 'West - Gujarat Industrial Belt', state: 'Gujarat', manager: 'Priya Sharma', executive: 'Amit Patel' },
  { id: 'area-2', name: 'North - Delhi NCR & Haryana', state: 'Delhi NCR', manager: 'Priya Sharma', executive: 'Vikram Singh' },
  { id: 'area-3', name: 'West - Mumbai & Pune MIDC', state: 'Maharashtra', manager: 'Priya Sharma', executive: 'Amit Patel' },
  { id: 'area-4', name: 'South - Bengaluru & Chennai Auto Clusters', state: 'Karnataka / TN', manager: 'Rajesh Mehta', executive: 'Amit Patel' }
];

export const CRM_DEFAULT_PERMISSIONS = {
  admin: {
    leads: { view: true, add: true, edit: true, assign: true, changeStatus: true },
    communication: { view: true, create: true, edit: true, delete: true },
    quotations: { view: true, create: true, approve: true, reject: true },
    orders: { view: true, create: true, edit: true },
    payments: { view: true, collect: true },
    customerService: { view: true, manage: true },
    reports: { view: true },
    settings: { manage: true }
  },
  sales_manager: {
    leads: { view: true, add: true, edit: true, assign: true, changeStatus: true },
    communication: { view: true, create: true, edit: true },
    quotations: { view: true, create: true, approve: true, reject: true },
    orders: { view: true, create: true, edit: true },
    payments: { view: true, collect: true },
    customerService: { view: true, manage: true },
    reports: { view: true },
    settings: { manage: false }
  },
  sales_executive: {
    leads: { view: true, add: true, edit: true, assign: false, changeStatus: true },
    communication: { view: true, create: true },
    quotations: { view: true, create: true, approve: false, reject: false },
    orders: { view: true, create: true, edit: false },
    payments: { view: false, collect: false },
    customerService: { view: true, manage: false },
    reports: { view: false },
    settings: { manage: false }
  }
};

export const INITIAL_PERMISSIONS = CRM_DEFAULT_PERMISSIONS;
export const INITIAL_CUSTOMER_HISTORIES = INITIAL_CUSTOMER_HISTORY;
