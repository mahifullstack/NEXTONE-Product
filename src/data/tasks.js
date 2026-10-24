// Initial Tasks Dataset for Task Management Module
// Strict JavaScript only

export const INITIAL_TASKS = [
  {
    id: 'TASK-101',
    taskTitle: 'Air Compressor Pressure Sensor Calibration',
    description: 'Perform digital pressure gauge calibration on Main Compressor Unit 2 and log calibration report.',
    taskType: 'Machine Preventive Maintenance',
    category: 'Maintenance',
    priority: 'Critical',
    assignedToId: 3,
    assignedToName: 'Rahul Sharma',
    assignedToRole: 'Senior Maintenance Engineer',
    assignedToAvatar: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=150',
    createdById: 2,
    createdByName: 'Priya Sharma',
    taskDate: '2026-09-07',
    dueDate: '2026-09-07 17:00',
    frequency: 'Daily',
    offRule: 'First Off',
    requirements: [
      { name: 'Completed PM Checklist', isRequired: true },
      { name: 'Calibration Certificate', isRequired: true }
    ],
    attachmentRequired: true,
    attachmentRule: 'Compulsory',
    attachedFiles: ['compressor-sensor-cert.pdf'],
    status: 'In Progress',
    scoreValue: 10,
    scoreImpact: 'On-time: +10 pts | Delayed: -10 pts',
    timeline: [
      { time: '09:00 AM', text: 'Task auto-generated for daily shift' },
      { time: '10:15 AM', text: 'Rahul Sharma started calibration' }
    ]
  },
  {
    id: 'TASK-102',
    taskTitle: 'Daily Sales & Inbound Visits Report',
    description: 'Submit daily consolidated sales tracker with signed client visit forms and revised quotations.',
    taskType: 'Daily Sales Report',
    category: 'Commercial',
    priority: 'High',
    assignedToId: 4,
    assignedToName: 'Priya Patel',
    assignedToRole: 'Procurement Specialist',
    assignedToAvatar: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150',
    createdById: 2,
    createdByName: 'Priya Sharma',
    taskDate: '2026-09-07',
    dueDate: '2026-09-07 19:30',
    frequency: 'Daily',
    offRule: 'First Off',
    requirements: [
      { name: 'Sales Report Sheet', isRequired: true },
      { name: 'ERP Screenshot', isRequired: true }
    ],
    attachmentRequired: true,
    attachmentRule: 'Compulsory',
    attachedFiles: [],
    status: 'Pending',
    scoreValue: 10,
    scoreImpact: 'On-time: +10 pts | Delayed: -10 pts',
    timeline: [
      { time: '09:30 AM', text: 'Task assigned by Priya Sharma' }
    ]
  },
  {
    id: 'TASK-103',
    taskTitle: 'Weekly Floor Safety Walkthrough & Fire Hydrants Inspection',
    description: 'Inspect all 14 fire hydrants in Bay 1 & Bay 2, test flow pressure and check hose reels.',
    taskType: 'Plant Safety Audit',
    category: 'Safety & Compliance',
    priority: 'High',
    assignedToId: 5,
    assignedToName: 'Amit Verma',
    assignedToRole: 'Safety & Quality Inspector',
    assignedToAvatar: 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=150',
    createdById: 1,
    createdByName: 'Rajesh Mehta',
    taskDate: '2026-09-08',
    dueDate: '2026-09-08 14:00',
    frequency: 'Weekly',
    offRule: 'Second Off',
    requirements: [
      { name: 'Signed Audit Checklist', isRequired: true },
      { name: 'Hazard Observation Photos', isRequired: false }
    ],
    attachmentRequired: true,
    attachmentRule: 'Compulsory',
    attachedFiles: [],
    status: 'Pending',
    scoreValue: 10,
    scoreImpact: 'On-time: +10 pts | Delayed: -10 pts',
    timeline: [
      { time: 'Yesterday', text: 'Scheduled for weekly Tuesday audit' }
    ]
  },
  {
    id: 'TASK-104',
    taskTitle: 'CNC Spindle Bearings Lubrication & Thermal Run',
    description: 'Apply high-speed grease to spindle bearings and run thermal idle check for 20 minutes at 12000 RPM.',
    taskType: 'Machine Preventive Maintenance',
    category: 'Maintenance',
    priority: 'Medium',
    assignedToId: 3,
    assignedToName: 'Rahul Sharma',
    assignedToRole: 'Senior Maintenance Engineer',
    assignedToAvatar: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=150',
    createdById: 2,
    createdByName: 'Priya Sharma',
    taskDate: '2026-09-05',
    dueDate: '2026-09-05 16:00',
    frequency: 'Weekly',
    offRule: 'First Off',
    requirements: [
      { name: 'Completed PM Checklist', isRequired: true }
    ],
    attachmentRequired: true,
    attachmentRule: 'Compulsory',
    attachedFiles: ['spindle-lubrication-log.pdf'],
    status: 'Completed',
    completedAt: '2026-09-05 15:40',
    completionNote: 'Thermal test passed within 42°C threshold. Lubrication reservoir replenished.',
    scoreValue: 10,
    scoreImpact: 'Earned +10 on-time completion points',
    timeline: [
      { time: 'Sep 05, 10:00 AM', text: 'Work commenced' },
      { time: 'Sep 05, 03:40 PM', text: 'Completed and verified by Rahul' }
    ]
  },
  {
    id: 'TASK-105',
    taskTitle: 'Raw Sheet Metal Delivery Inspection & GRN Stamp',
    description: 'Verify thickness tolerance (3.2mm ± 0.05mm) for batch delivery from Jindal Steel and stamp GRN.',
    taskType: 'Vendor PO & GRN Verification',
    category: 'Procurement',
    priority: 'Critical',
    assignedToId: 4,
    assignedToName: 'Priya Patel',
    assignedToRole: 'Procurement Specialist',
    assignedToAvatar: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150',
    createdById: 2,
    createdByName: 'Priya Sharma',
    taskDate: '2026-09-04',
    dueDate: '2026-09-04 18:00',
    frequency: 'One Time',
    offRule: 'None',
    requirements: [
      { name: 'Signed Goods Receipt Note (GRN)', isRequired: true },
      { name: 'Vendor Tax Invoice', isRequired: true }
    ],
    attachmentRequired: true,
    attachmentRule: 'Compulsory',
    attachedFiles: [],
    status: 'Delayed',
    delayedSince: '2 days overdue',
    scoreValue: -10,
    scoreImpact: 'Deducted -10 SLA delay penalty',
    timeline: [
      { time: 'Sep 04, 02:00 PM', text: 'Material arrived at dock' },
      { time: 'Sep 05, 09:00 AM', text: 'SLA deadline exceeded, marked Delayed' }
    ]
  },
  {
    id: 'TASK-106',
    taskTitle: 'Operations Monthly Safety Standup & Review',
    description: 'Monthly department-wide stand-up meeting to review near-misses and monthly safety milestones.',
    taskType: 'General Internal Review',
    category: 'Administration',
    priority: 'Low',
    assignedToId: 3,
    assignedToName: 'Rahul Sharma',
    assignedToRole: 'Senior Maintenance Engineer',
    assignedToAvatar: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=150',
    createdById: 2,
    createdByName: 'Priya Sharma',
    taskDate: '2026-09-15',
    dueDate: '2026-09-15 11:30',
    frequency: 'Monthly',
    offRule: 'Third Off',
    requirements: [
      { name: 'Meeting Agenda / Bullet Summary', isRequired: false }
    ],
    attachmentRequired: false, // Attachment is optional!
    attachmentRule: 'Optional',
    attachedFiles: [],
    status: 'Pending',
    scoreValue: 10,
    scoreImpact: 'On-time: +10 pts | Delayed: -10 pts',
    timeline: [
      { time: 'Sep 01', text: 'Scheduled for mid-month cadence' }
    ]
  }
];
