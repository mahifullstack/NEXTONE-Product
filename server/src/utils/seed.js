const path = require('path');
const mongoose = require('mongoose');
const dotenv = require('dotenv');
const dns = require('dns');

dotenv.config({ path: path.join(__dirname, '../../.env') });

try {
  dns.setServers(['8.8.8.8', '8.8.4.4', '1.1.1.1']);
  if (dns.setDefaultResultOrder) {
    dns.setDefaultResultOrder('ipv4first');
  }
} catch (e) {
  // Ignore
}

const connectDB = require('../config/db');
const User = require('../models/User');
const Role = require('../models/Role');
const Department = require('../models/Department');
const Designation = require('../models/Designation');
const TaskSettings = require('../models/TaskSettings');
const WeeklyOff = require('../models/WeeklyOff');
const Holiday = require('../models/Holiday');
const Task = require('../models/Task');
const TaskFrequency = require('../models/TaskFrequency');
const DoerScore = require('../models/DoerScore');
const { computeUserScore } = require('../controllers/doerScoreController');

const seedData = async () => {
  try {
    console.log('\n=============================================================');
    console.log('[Seed] Starting Database Seeding (All Admins, Roles & Complete Data)...');
    console.log('=============================================================');
    console.log('[Seed] Connecting to MongoDB from .env...');
    await connectDB();
    console.log('[Seed] Connected to database successfully.\n');

    // -------------------------------------------------------------
    // 1. Departments & Designations Setup
    // -------------------------------------------------------------
    console.log('[Seed] (1/8) Initializing Departments, Designations & Roles...');
    
    // 1.1 Departments
    await Department.deleteMany({});
    const deptManagement = await Department.create({
      departmentName: 'Management',
      departmentCode: 'MGMT',
      description: 'Executive leadership, strategic direction, and overall organizational administration.',
      isActive: true,
    });
    const deptSales = await Department.create({
      departmentName: 'Sales & Marketing',
      departmentCode: 'SALES',
      description: 'Customer acquisition, lead management, sales pipeline, and revenue generation.',
      isActive: true,
    });
    const deptOps = await Department.create({
      departmentName: 'Operations',
      departmentCode: 'OPS',
      description: 'Day-to-day business operations, task distribution, and field support.',
      isActive: true,
    });
    const deptTech = await Department.create({
      departmentName: 'IT & Technology',
      departmentCode: 'TECH',
      description: 'Software systems, infrastructure, data security, and platform maintenance.',
      isActive: true,
    });
    console.log('   [OK] Seeded 4 Departments: Management, Sales & Marketing, Operations, IT & Technology');

    // 1.2 Designations
    await Designation.deleteMany({});
    const desigAdmin = await Designation.create({
      designationName: 'Super Administrator',
      designationCode: 'SUPER_ADMIN',
      department: deptManagement._id,
      level: 4,
      description: 'Full organization-wide authority and administrative command.',
      isActive: true,
    });
    const desigSalesMgr = await Designation.create({
      designationName: 'Regional Sales Manager',
      designationCode: 'SALES_MGR',
      department: deptSales._id,
      level: 3,
      description: 'Managerial authority over regional sales teams, leads, and targets.',
      isActive: true,
    });
    const desigSalesExec = await Designation.create({
      designationName: 'Field Sales Executive',
      designationCode: 'SALES_EXEC',
      department: deptSales._id,
      level: 1,
      description: 'Ground-level customer interaction, lead conversion, and task execution.',
      isActive: true,
    });
    const desigOpsLead = await Designation.create({
      designationName: 'Operations Lead',
      designationCode: 'OPS_LEAD',
      department: deptOps._id,
      level: 2,
      description: 'Operational coordinator for day-to-day tasks.',
      isActive: true,
    });
    console.log('   [OK] Seeded 4 Designations: Super Administrator, Regional Sales Manager, Field Sales Executive, Operations Lead');

    // 1.3 Roles & Permissions Setup
    await Role.deleteMany({});
    const roleAdmin = await Role.create({
      roleName: 'admin',
      roleCode: 'ADMIN',
      department: deptManagement._id,
      designation: desigAdmin._id,
      module: 'ALL',
      isSystem: true,
      permissions: [
        'view_task',
        'create_task',
        'assign_task',
        'edit_task',
        'change_status',
        'complete_task',
        'cancel_task',
        'view_doer_score',
        'view_task_reports',
        'manage_task_settings',
        'manage_frequency',
        'manage_holidays',
        'manage_weekly_off',
        'manage_users',
        'manage_roles',
        'manage_departments',
        'manage_designations',
        'view_leads',
        'create_lead',
        'edit_lead',
        'delete_lead',
        'assign_lead',
        'view_crm_reports',
        'manage_settings',
      ],
      description: 'System Administrator with full access across all modules, settings, users, and reports.',
    });

    const roleSalesMgr = await Role.create({
      roleName: 'sales_manager',
      roleCode: 'SALES_MANAGER',
      department: deptSales._id,
      designation: desigSalesMgr._id,
      module: 'TASK',
      isSystem: true,
      permissions: [
        'view_task',
        'create_task',
        'assign_task',
        'edit_task',
        'change_status',
        'complete_task',
        'cancel_task',
        'view_doer_score',
        'view_task_reports',
        'view_leads',
        'create_lead',
        'edit_lead',
        'assign_lead',
      ],
      description: 'Sales Manager overseeing regional teams, assigning tasks, tracking completion, and monitoring team doer scores.',
    });

    const roleSalesExec = await Role.create({
      roleName: 'sales_executive',
      roleCode: 'SALES_EXECUTIVE',
      department: deptSales._id,
      designation: desigSalesExec._id,
      module: 'TASK',
      isSystem: true,
      permissions: [
        'view_task',
        'change_status',
        'complete_task',
        'view_doer_score',
        'view_task_reports',
        'view_leads',
        'create_lead',
      ],
      description: 'Sales Executive responsible for task execution, proof submission, remarks, and personal score tracking.',
    });
    console.log('   [OK] Seeded 3 Roles with Department & Designation links: admin, sales_manager, sales_executive');

    // -------------------------------------------------------------
    // 2. Users Hierarchy Setup (Admins, Managers, Executives)
    // -------------------------------------------------------------
    console.log('[Seed] (2/8) Creating / Updating Admin & Multi-Role Users...');

    // Helper to upsert user and retain password hashing
    const upsertUser = async (userData) => {
      let existing = await User.findOne({ email: userData.email.toLowerCase() });
      if (!existing) {
        existing = await User.create({ approvalStatus: 'Approved', ...userData });
      } else {
        existing.name = userData.name;
        existing.role = userData.role;
        existing.roleRef = userData.roleRef || existing.roleRef;
        existing.department = userData.department || existing.department;
        existing.designation = userData.designation || existing.designation;
        existing.password = userData.password;
        existing.reportingManager = userData.reportingManager;
        existing.approvalStatus = userData.approvalStatus || 'Approved';
        existing.isActive = userData.isActive !== undefined ? userData.isActive : true;
        await existing.save();
      }
      return existing;
    };

    // 2.1 Admins & Super Admins
    const superAdminNextone = await upsertUser({
      name: 'Super Admin',
      email: 'admin@nexton.com',
      password: 'adminPassword123',
      role: 'super_admin',
      roleRef: roleAdmin._id,
      department: deptManagement._id,
      designation: desigAdmin._id,
      reportingManager: null,
      isActive: true,
    });
    const superAdmin = superAdminNextone;

    const opsAdmin = await upsertUser({
      name: 'Operations Admin',
      email: 'operations@nextone.com',
      password: 'adminPassword123',
      role: 'admin',
      roleRef: roleAdmin._id,
      department: deptOps._id,
      designation: desigOpsLead._id,
      reportingManager: null,
      isActive: true,
    });

    // Test suite & Niltone brand admin
    await upsertUser({
      name: 'Admin User',
      email: 'admin@niltone.com',
      password: '',
      role: 'admin',
      roleRef: roleAdmin._id,
      department: deptManagement._id,
      designation: desigAdmin._id,
      reportingManager: null,
      isActive: true,
    });

    // 2.2 Sales Managers
    const managerNorth = await upsertUser({
      name: 'Vikram Singh (Sales Manager - North Zone)',
      email: 'salesmanager@nextone.com',
      password: 'managerPassword123',
      role: 'sales_manager',
      roleRef: roleSalesMgr._id,
      department: deptSales._id,
      designation: desigSalesMgr._id,
      reportingManager: null,
      isActive: true,
    });

    const managerNiltone = await upsertUser({
      name: 'Sales Manager (Niltone)',
      email: 'salesmanager@niltone.com',
      password: 'managerPassword123',
      role: 'sales_manager',
      roleRef: roleSalesMgr._id,
      department: deptSales._id,
      designation: desigSalesMgr._id,
      reportingManager: null,
      isActive: true,
    });

    const managerSouth = await upsertUser({
      name: 'Neha Sharma (Sales Manager - South Zone)',
      email: 'manager2@nextone.com',
      password: 'managerPassword123',
      role: 'sales_manager',
      roleRef: roleSalesMgr._id,
      department: deptSales._id,
      designation: desigSalesMgr._id,
      reportingManager: null,
      isActive: true,
    });

    // 2.3 Sales Executives (North Zone -> Reports to Vikram Singh)
    const execPooja = await upsertUser({
      name: 'Pooja Verma (Senior Sales Executive)',
      email: 'salesexecutive@nextone.com',
      password: 'executivePassword123',
      role: 'sales_executive',
      roleRef: roleSalesExec._id,
      department: deptSales._id,
      designation: desigSalesExec._id,
      reportingManager: managerNorth._id,
      isActive: true,
    });

    await upsertUser({
      name: 'Sales Executive (Niltone)',
      email: 'salesexecutive@niltone.com',
      password: 'executivePassword123',
      role: 'sales_executive',
      roleRef: roleSalesExec._id,
      department: deptSales._id,
      designation: desigSalesExec._id,
      reportingManager: managerNiltone._id,
      isActive: true,
    });

    const execRahul = await upsertUser({
      name: 'Rahul Mehta (Field Sales Executive)',
      email: 'executive2@nextone.com',
      password: 'executivePassword123',
      role: 'sales_executive',
      roleRef: roleSalesExec._id,
      department: deptSales._id,
      designation: desigSalesExec._id,
      reportingManager: managerNorth._id,
      isActive: true,
    });

    // 2.4 Sales Executives (South Zone -> Reports to Neha Sharma)
    const execAnanya = await upsertUser({
      name: 'Ananya Gupta (Enterprise Account Executive)',
      email: 'executive3@nextone.com',
      password: 'executivePassword123',
      role: 'sales_executive',
      roleRef: roleSalesExec._id,
      department: deptSales._id,
      designation: desigSalesExec._id,
      reportingManager: managerSouth._id,
      isActive: true,
    });

    const execKaran = await upsertUser({
      name: 'Karan Joshi (Direct Sales Executive)',
      email: 'executive4@nextone.com',
      password: 'executivePassword123',
      role: 'sales_executive',
      roleRef: roleSalesExec._id,
      department: deptSales._id,
      designation: desigSalesExec._id,
      reportingManager: managerSouth._id,
      isActive: true,
    });

    console.log('   [OK] Seeded 2 Admins, 2 Sales Managers, 4 Sales Executives (Nextone)');

    // -------------------------------------------------------------
    // 3. Task Settings
    // -------------------------------------------------------------
    console.log('[Seed] (3/8) Initializing Task Settings & Score Formulas...');
    await TaskSettings.deleteMany({});
    await TaskSettings.create({
      taskTypes: [
        'Sales Call',
        'Client Visit',
        'Follow-up',
        'Product Demo',
        'Contract Discussion',
        'Tender Submission',
        'Payment Collection',
        'Lead Qualification',
        'General',
      ],
      priorities: ['low', 'medium', 'high', 'urgent'],
      statuses: ['pending', 'in_progress', 'completed', 'delayed', 'cancelled'],
      attachmentRules: ['compulsory', 'optional', 'not_required'],
      scoreFormula: {
        onTimeWeight: 100,
        delayedWeight: 50,
        pendingPenalty: 10,
      },
    });
    console.log('   [OK] Task Settings configured.');

    // -------------------------------------------------------------
    // 4. Weekly Off Rules
    // -------------------------------------------------------------
    console.log('[Seed] (4/8) Initializing Organization & User Weekly Offs...');
    await WeeklyOff.deleteMany({});
    await WeeklyOff.create([
      {
        scope: 'organization',
        user: null,
        offDays: ['Sunday'],
      },
      {
        scope: 'user',
        user: execRahul._id,
        offDays: ['Saturday', 'Sunday'],
      },
    ]);
    console.log('   [OK] Seeded 2 Weekly Off Rules (Org: Sunday, User: Sat/Sun).');

    // -------------------------------------------------------------
    // 5. Holiday Calendar
    // -------------------------------------------------------------
    console.log('[Seed] (5/8) Initializing Holiday Calendar with 6 Fixed Yearly Holidays...');
    await Holiday.deleteMany({});
    const currentYear = new Date().getFullYear();

    const holidaysData = [
      {
        holidayName: 'Republic Day',
        holidayDate: new Date(currentYear, 0, 26),
        holidayType: 'FIXED_YEARLY',
        month: 1,
        day: 26,
        description: 'National Republic Day Celebration',
        scope: 'organization',
        taskRule: 'move_to_next_working_day',
      },
      {
        holidayName: 'Ambedkar Jayanti',
        holidayDate: new Date(currentYear, 3, 14),
        holidayType: 'FIXED_YEARLY',
        month: 4,
        day: 14,
        description: 'Dr. B. R. Ambedkar Jayanti Celebration',
        scope: 'organization',
        taskRule: 'move_to_next_working_day',
      },
      {
        holidayName: 'Labour Day / Maharashtra Day',
        holidayDate: new Date(currentYear, 4, 1),
        holidayType: 'FIXED_YEARLY',
        month: 5,
        day: 1,
        description: 'International Workers Day / Maharashtra Day',
        scope: 'organization',
        taskRule: 'move_to_next_working_day',
      },
      {
        holidayName: 'Independence Day',
        holidayDate: new Date(currentYear, 7, 15),
        holidayType: 'FIXED_YEARLY',
        month: 8,
        day: 15,
        description: 'National Independence Day Celebration',
        scope: 'organization',
        taskRule: 'move_to_next_working_day',
      },
      {
        holidayName: 'Gandhi Jayanti',
        holidayDate: new Date(currentYear, 9, 2),
        holidayType: 'FIXED_YEARLY',
        month: 10,
        day: 2,
        description: 'Mahatma Gandhi Jayanti Observance',
        scope: 'organization',
        taskRule: 'move_to_next_working_day',
      },
      {
        holidayName: 'Christmas',
        holidayDate: new Date(currentYear, 11, 25),
        holidayType: 'FIXED_YEARLY',
        month: 12,
        day: 25,
        description: 'Annual Christmas Day Celebration',
        scope: 'organization',
        taskRule: 'move_to_next_working_day',
      },
    ];
    await Holiday.insertMany(holidaysData);
    console.log(`   [OK] Seeded ${holidaysData.length} FIXED_YEARLY Holidays: Republic Day, Ambedkar Jayanti, Labour Day / Maharashtra Day, Independence Day, Gandhi Jayanti, Christmas.`);

    // -------------------------------------------------------------
    // 6. Task Frequency Rules
    // -------------------------------------------------------------
    console.log('[Seed] (6/8) Initializing Recurring Task Frequencies...');
    await TaskFrequency.deleteMany({});
    const frequencyRules = [
      {
        title: 'Daily Morning Lead Follow-ups',
        frequencyType: 'Daily',
        offConfig: [{ label: 'Holiday Action', value: 'Shift to Next Working Day' }],
        applicableTo: {
          type: 'User',
          userRef: execPooja._id,
        },
        taskTemplate: {
          title: 'Morning Key Prospect Contact & Follow-up',
          description: 'Contact allocated prospective customers and update CRM notes',
          priority: 'high',
          attachmentRule: 'optional',
          assignedTo: execPooja._id,
          assignedBy: managerNorth._id,
        },
        taskRule: 'move_to_next_working_day',
        isActive: true,
      },
      {
        title: 'Weekly Field Client Visit & MOM Upload',
        frequencyType: 'Weekly',
        offConfig: [{ label: 'Weekly Off Check', value: 'Skip Non-Working Days' }],
        applicableTo: {
          type: 'All',
        },
        taskTemplate: {
          title: 'Submit Weekly Client Visit Minutes & Attendance',
          description: 'Upload signed meeting minutes and photographic proof of client visit',
          priority: 'urgent',
          attachmentRule: 'compulsory',
          assignedTo: execRahul._id,
          assignedBy: managerNorth._id,
        },
        taskRule: 'move_to_next_working_day',
        isActive: true,
      },
      {
        title: 'Monthly Strategic Account Target Review',
        frequencyType: 'Monthly',
        offConfig: [],
        applicableTo: {
          type: 'Department',
          departmentName: 'Enterprise Sales',
        },
        taskTemplate: {
          title: 'Submit Enterprise Sales Target vs Actuals Report',
          description: 'Compile monthly performance statistics and submit for executive sign-off',
          priority: 'high',
          attachmentRule: 'compulsory',
          assignedTo: execAnanya._id,
          assignedBy: managerSouth._id,
        },
        taskRule: 'move_to_next_working_day',
        isActive: true,
      },
      {
        title: 'Quarterly Executive Business Review Audit',
        frequencyType: 'Quarterly',
        offConfig: [],
        applicableTo: {
          type: 'All',
        },
        taskTemplate: {
          title: 'Conduct Quarterly Cross-Department Audit',
          description: 'Comprehensive review of customer conversions and compliance records',
          priority: 'urgent',
          attachmentRule: 'optional',
          assignedTo: execPooja._id,
          assignedBy: superAdmin._id,
        },
        taskRule: 'move_to_next_working_day',
        isActive: true,
      },
    ];
    await TaskFrequency.insertMany(frequencyRules);
    console.log(`   [OK] Seeded ${frequencyRules.length} Task Frequency Rules.`);

    // -------------------------------------------------------------
    // 7. Rich Realistic Tasks Dataset (Covering All States)
    // -------------------------------------------------------------
    console.log('[Seed] (7/8) Creating Comprehensive Task Dataset across all States...');
    await Task.deleteMany({});

    const now = new Date();
    const daysOffset = (days) => {
      const d = new Date();
      d.setDate(d.getDate() + days);
      return d;
    };

    const tasksSeed = [
      // 7.1 Completed On-Time Tasks (Pooja Verma)
      {
        title: 'Conduct Live Product Demo with Apex Infotech',
        description: 'Present SaaS CRM workflow and answer integration queries',
        assignedTo: execPooja._id,
        assignedBy: managerNorth._id,
        createdDate: daysOffset(-10),
        dueDate: daysOffset(-5),
        completionDate: daysOffset(-6),
        isOnTime: true,
        priority: 'high',
        status: 'completed',
        frequency: 'one_time',
        attachmentRule: 'compulsory',
        attachments: [{ fileUrl: '/uploads/task-proof/apex_demo_signoff.pdf', uploadedAt: daysOffset(-6) }],
        remarks: [
          { text: 'Task initialized by North Zone manager', addedBy: managerNorth._id, addedAt: daysOffset(-10) },
          { text: 'Demo completed successfully. Client requested quotation.', addedBy: execPooja._id, addedAt: daysOffset(-6) },
        ],
      },
      {
        title: 'Submit Signed Enterprise Service Agreement',
        description: 'Obtain counter-signed contract copy from Delta Logistics',
        assignedTo: execPooja._id,
        assignedBy: superAdmin._id,
        createdDate: daysOffset(-8),
        dueDate: daysOffset(-3),
        completionDate: daysOffset(-4),
        isOnTime: true,
        priority: 'urgent',
        status: 'completed',
        frequency: 'monthly',
        attachmentRule: 'compulsory',
        attachments: [{ fileUrl: '/uploads/task-proof/delta_contract_signed.pdf', uploadedAt: daysOffset(-4) }],
        remarks: [
          { text: 'Signed contract received & verified', addedBy: execPooja._id, addedAt: daysOffset(-4) },
        ],
      },

      // 7.2 Completed Delayed Task (Pooja Verma)
      {
        title: 'Q3 Payment Collection Follow-up from Orion Ltd',
        description: 'Follow up on pending payment invoice #NL-2026-904',
        assignedTo: execPooja._id,
        assignedBy: managerNorth._id,
        createdDate: daysOffset(-12),
        dueDate: daysOffset(-6),
        completionDate: daysOffset(-2),
        isOnTime: false,
        priority: 'medium',
        status: 'completed',
        frequency: 'one_time',
        attachmentRule: 'optional',
        attachments: [{ fileUrl: '/uploads/task-proof/payment_receipt_orion.png', uploadedAt: daysOffset(-2) }],
        remarks: [
          { text: 'Client finance officer was out of station, delayed clearance', addedBy: execPooja._id, addedAt: daysOffset(-2) },
        ],
      },

      // 7.3 In-Progress & Pending Tasks (Pooja Verma)
      {
        title: 'Follow-up with Enterprise Client for Product Demo',
        description: 'Reach out to Acme Corp for scheduling live product demo and requirement gathering',
        assignedTo: execPooja._id,
        assignedBy: managerNorth._id,
        createdDate: daysOffset(-1),
        dueDate: daysOffset(3),
        priority: 'high',
        status: 'in_progress',
        frequency: 'one_time',
        attachmentRule: 'optional',
        remarks: [
          { text: 'Initial contact made via email; call scheduled for tomorrow', addedBy: execPooja._id, addedAt: now },
        ],
      },
      {
        title: 'Prepare Monthly Sales Target Review',
        description: 'Compile monthly target vs achievement report for North Zone',
        assignedTo: execPooja._id,
        assignedBy: superAdmin._id,
        createdDate: daysOffset(-5),
        dueDate: daysOffset(-1),
        priority: 'urgent',
        status: 'delayed',
        frequency: 'monthly',
        attachmentRule: 'optional',
        remarks: [
          { text: 'Overdue task for review. Please expedite.', addedBy: superAdmin._id, addedAt: now },
        ],
      },

      // 7.4 Rahul Mehta Tasks (Field Sales Executive)
      {
        title: 'Field Visit & Store Audit at Cyber Hub',
        description: 'Perform retail store display check and distributor inventory audit',
        assignedTo: execRahul._id,
        assignedBy: managerNorth._id,
        createdDate: daysOffset(-7),
        dueDate: daysOffset(-4),
        completionDate: daysOffset(-4),
        isOnTime: true,
        priority: 'medium',
        status: 'completed',
        frequency: 'weekly',
        attachmentRule: 'compulsory',
        attachments: [{ fileUrl: '/uploads/task-proof/store_audit_photos.zip', uploadedAt: daysOffset(-4) }],
        remarks: [
          { text: 'Audit checklist completed with photos attached', addedBy: execRahul._id, addedAt: daysOffset(-4) },
        ],
      },
      {
        title: 'Submit Weekly Client Meeting Log & Proof',
        description: 'Upload signed MOM or client confirmation email for weekly field visits',
        assignedTo: execRahul._id,
        assignedBy: managerNorth._id,
        createdDate: daysOffset(-2),
        dueDate: daysOffset(2),
        priority: 'medium',
        status: 'in_progress',
        frequency: 'weekly',
        attachmentRule: 'compulsory',
        remarks: [
          { text: 'Proof is mandatory for this submission', addedBy: managerNorth._id, addedAt: daysOffset(-2) },
        ],
      },
      {
        title: 'On-site Demonstration for Zenith Retail',
        description: 'Conduct hardware & software demo at customer headquarters',
        assignedTo: execRahul._id,
        assignedBy: managerNorth._id,
        createdDate: daysOffset(-6),
        dueDate: daysOffset(-2),
        priority: 'urgent',
        status: 'delayed',
        frequency: 'one_time',
        attachmentRule: 'optional',
        remarks: [
          { text: 'Waiting for client IT department confirmation', addedBy: execRahul._id, addedAt: daysOffset(-1) },
        ],
      },

      // 7.5 Ananya Gupta Tasks (Enterprise Sales - South Zone)
      {
        title: 'Government Tender Proposal Preparation',
        description: 'Prepare technical bid and commercial bid documents for Smart City initiative',
        assignedTo: execAnanya._id,
        assignedBy: managerSouth._id,
        createdDate: daysOffset(-15),
        dueDate: daysOffset(-8),
        completionDate: daysOffset(-9),
        isOnTime: true,
        priority: 'urgent',
        status: 'completed',
        frequency: 'one_time',
        attachmentRule: 'compulsory',
        attachments: [{ fileUrl: '/uploads/task-proof/tender_bid_receipt.pdf', uploadedAt: daysOffset(-9) }],
        remarks: [
          { text: 'Bid successfully registered on the e-procurement portal', addedBy: execAnanya._id, addedAt: daysOffset(-9) },
        ],
      },
      {
        title: 'Quarterly Corporate Account Security Review',
        description: 'Facilitate third-party security compliance audit for enterprise clients',
        assignedTo: execAnanya._id,
        assignedBy: managerSouth._id,
        createdDate: daysOffset(-1),
        dueDate: daysOffset(4),
        priority: 'high',
        status: 'pending',
        frequency: 'quarterly',
        attachmentRule: 'optional',
        remarks: [
          { text: 'Assigned for Q3 review', addedBy: managerSouth._id, addedAt: now },
        ],
      },

      // 7.6 Karan Joshi Tasks (Direct Sales - South Zone)
      {
        title: 'Cold Calling Campaign for Hospitality Sector',
        description: 'Reach out to 50 hotel chains in South Zone for hospitality package demo',
        assignedTo: execKaran._id,
        assignedBy: managerSouth._id,
        createdDate: daysOffset(-4),
        dueDate: daysOffset(2),
        priority: 'medium',
        status: 'in_progress',
        frequency: 'daily',
        attachmentRule: 'optional',
        remarks: [
          { text: '32 calls completed, 4 demos scheduled', addedBy: execKaran._id, addedAt: now },
        ],
      },
      {
        title: 'Obsolete Lead Follow-up Batch #34',
        description: 'Re-engagement calls for inactive leads',
        assignedTo: execKaran._id,
        assignedBy: managerSouth._id,
        createdDate: daysOffset(-10),
        dueDate: daysOffset(-7),
        priority: 'low',
        status: 'cancelled',
        frequency: 'one_time',
        attachmentRule: 'not_required',
        remarks: [
          { text: 'Lead list deprecated by marketing team; task cancelled', addedBy: managerSouth._id, addedAt: daysOffset(-8) },
        ],
      },
    ];

    await Task.insertMany(tasksSeed);
    console.log(`   [OK] Seeded ${tasksSeed.length} Tasks across all statuses.`);

    // -------------------------------------------------------------
    // 8. Pre-compute Doer Scores for All Executives
    // -------------------------------------------------------------
    console.log('[Seed] (8/8) Computing Initial Doer Scores...');
    await DoerScore.deleteMany({});
    const currentMonthPeriod = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
    const executives = [execPooja, execRahul, execAnanya, execKaran];

    for (const exec of executives) {
      await computeUserScore(exec._id, 'all_time');
      await computeUserScore(exec._id, currentMonthPeriod);
    }
    console.log(`   [OK] Computed Doer Scores for ${executives.length} executives (all_time & ${currentMonthPeriod}).`);

    // -------------------------------------------------------------
    // Summary & Credentials Table
    // -------------------------------------------------------------
    console.log('\n================================================================================');
    console.log('[Seed] DATABASE SEEDING COMPLETED SUCCESSFULLY WITH PERFECT MULTI-ROLE DATA!');
    console.log('================================================================================');
    console.log('\nDEFAULT USER CREDENTIALS TABLE:');
    console.log('┌───────────────────────┬───────────────────────────────┬────────────────────────────┬───────────────────────┐');
    console.log('│ Role                  │ Name                          │ Email                      │ Password              │');
    console.log('├───────────────────────┼───────────────────────────────┼────────────────────────────┼───────────────────────┤');
    console.log('│ Super Admin           │ Super Admin                   │ admin@nexton.com           │ adminPassword123      │');
    console.log('│ Operations Admin      │ Operations Admin              │ operations@nextone.com     │ adminPassword123      │');
    console.log('│ Sales Manager (North) │ Vikram Singh                  │ salesmanager@nextone.com   │ managerPassword123    │');
    console.log('│ Sales Manager (South) │ Neha Sharma                   │ manager2@nextone.com       │ managerPassword123    │');
    console.log('│ Sales Executive (NZ)  │ Pooja Verma                   │ salesexecutive@nextone.com │ executivePassword123  │');
    console.log('│ Sales Executive (NZ)  │ Rahul Mehta                   │ executive2@nextone.com     │ executivePassword123  │');
    console.log('│ Sales Executive (SZ)  │ Ananya Gupta                  │ executive3@nextone.com     │ executivePassword123  │');
    console.log('│ Sales Executive (SZ)  │ Karan Joshi                   │ executive4@nextone.com     │ executivePassword123  │');
    console.log('└───────────────────────┴───────────────────────────────┴────────────────────────────┴───────────────────────┘');
    console.log('\nSEEDED ENTITY SUMMARY:');
    console.log(` • Departments:      4 (Management, Sales & Marketing, Operations, IT)`);
    console.log(` • Designations:     4 (Super Admin, Sales Manager, Sales Exec, Ops Lead)`);
    console.log(` • Roles:            3 (admin, sales_manager, sales_executive)`);
    console.log(` • Users:            8 (2 Admins, 2 Sales Managers, 4 Sales Executives)`);
    console.log(` • Holidays:         ${holidaysData.length}`);
    console.log(` • Weekly Off Rules: 2 (Organization & User-specific)`);
    console.log(` • Frequency Rules:  ${frequencyRules.length}`);
    console.log(` • Sample Tasks:     ${tasksSeed.length} (Completed On-Time, Delayed, In-Progress, Pending, Delayed, Cancelled)`);
    console.log(` • Doer Scores:      Precalculated for all executives for all_time & ${currentMonthPeriod}`);
    console.log('================================================================================\n');

    process.exit(0);
  } catch (error) {
    console.error('[Seed] Failed with error:', error);
    process.exit(1);
  }
};

seedData();
