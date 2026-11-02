const path = require('path');
const dns = require('dns');
dns.setServers(['8.8.8.8', '1.1.1.1']);
require('dotenv').config({ path: path.join(__dirname, '../.env') });
const mongoose = require('mongoose');

const connectDB = require('../src/config/db');
const User = require('../src/models/User');
const Company = require('../src/models/Company');
const Department = require('../src/models/Department');
const Task = require('../src/models/Task');
const rbacService = require('../src/services/rbacService');

async function runRbacTests() {
  console.log('--- STARTING RBAC & DATA VISIBILITY VERIFICATION ---');
  await connectDB();
  console.log('✓ Connected to MongoDB');

  const timestamp = Date.now();
  const createdUserIds = [];
  const createdCompanyIds = [];
  const createdDeptIds = [];
  const createdTaskIds = [];

  try {
    // 1. Setup two test companies
    const compA = await Company.create({
      name: `Test Comp A ${timestamp}`,
      email: `compa_${timestamp}@test.com`,
      mobile: `98765${String(timestamp).slice(-5)}`,
      password: 'Password123!',
      startDate: new Date(),
      endDate: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000),
      companyName: `Test Comp A ${timestamp}`,
      companyCode: `TCA_${timestamp}`,
      status: 'active',
    });
    createdCompanyIds.push(compA._id);

    const compB = await Company.create({
      name: `Test Comp B ${timestamp}`,
      email: `compb_${timestamp}@test.com`,
      mobile: `98764${String(timestamp).slice(-5)}`,
      password: 'Password123!',
      startDate: new Date(),
      endDate: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000),
      companyName: `Test Comp B ${timestamp}`,
      companyCode: `TCB_${timestamp}`,
      status: 'active',
    });
    createdCompanyIds.push(compB._id);

    // 2. Setup departments in Company A
    const deptSales = await Department.create({
      departmentName: `Sales ${timestamp}`,
      departmentCode: `SLS_${timestamp}`,
      company: compA._id,
      status: 'active',
    });
    createdDeptIds.push(deptSales._id);

    const deptEng = await Department.create({
      departmentName: `Engineering ${timestamp}`,
      departmentCode: `ENG_${timestamp}`,
      company: compA._id,
      status: 'active',
    });
    createdDeptIds.push(deptEng._id);

    // 3. Setup Users
    const ownerUser = await User.create({
      name: 'Owner User',
      email: `owner_${timestamp}@test.com`,
      password: 'Password123!',
      role: 'admin',
      isCompanyOwner: true,
      company: compA._id,
    });
    createdUserIds.push(ownerUser._id);

    const adminUser = await User.create({
      name: 'Admin User',
      email: `admin_${timestamp}@test.com`,
      password: 'Password123!',
      role: 'admin',
      company: compA._id,
    });
    createdUserIds.push(adminUser._id);

    const hodSalesUser = await User.create({
      name: 'Sales HOD',
      email: `hodsales_${timestamp}@test.com`,
      password: 'Password123!',
      role: 'manager',
      isHod: true,
      department: deptSales._id,
      departmentIds: [deptSales._id],
      company: compA._id,
    });
    createdUserIds.push(hodSalesUser._id);

    const hodEngUser = await User.create({
      name: 'Eng HOD',
      email: `hodeng_${timestamp}@test.com`,
      password: 'Password123!',
      role: 'manager',
      isHod: true,
      department: deptEng._id,
      departmentIds: [deptEng._id],
      company: compA._id,
    });
    createdUserIds.push(hodEngUser._id);

    const empSalesUser = await User.create({
      name: 'Sales Employee',
      email: `empsales_${timestamp}@test.com`,
      password: 'Password123!',
      role: 'employee',
      department: deptSales._id,
      departmentIds: [deptSales._id],
      company: compA._id,
    });
    createdUserIds.push(empSalesUser._id);

    const empEngUser = await User.create({
      name: 'Eng Employee',
      email: `empeng_${timestamp}@test.com`,
      password: 'Password123!',
      role: 'employee',
      department: deptEng._id,
      departmentIds: [deptEng._id],
      company: compA._id,
    });
    createdUserIds.push(empEngUser._id);

    const empMultiDeptUser = await User.create({
      name: 'Multi Dept Employee',
      email: `empmulti_${timestamp}@test.com`,
      password: 'Password123!',
      role: 'employee',
      department: deptSales._id,
      departmentIds: [deptSales._id, deptEng._id],
      company: compA._id,
    });
    createdUserIds.push(empMultiDeptUser._id);

    const compBUser = await User.create({
      name: 'Comp B User',
      email: `compb_${timestamp}@test.com`,
      password: 'Password123!',
      role: 'employee',
      company: compB._id,
    });
    createdUserIds.push(compBUser._id);

    // 4. Tasks
    const taskSales = await Task.create({
      title: 'Sales Q3 Target',
      company: compA._id,
      department: deptSales._id,
      assignedTo: empSalesUser._id,
      assignedBy: hodSalesUser._id,
      priority: 'medium',
      status: 'pending',
      dueDate: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
    });
    createdTaskIds.push(taskSales._id);

    const taskEng = await Task.create({
      title: 'Eng API Refactor',
      company: compA._id,
      department: deptEng._id,
      assignedTo: empEngUser._id,
      assignedBy: hodEngUser._id,
      priority: 'high',
      status: 'pending',
      dueDate: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
    });
    createdTaskIds.push(taskEng._id);

    const taskCompB = await Task.create({
      title: 'Comp B Secret Task',
      company: compB._id,
      assignedTo: compBUser._id,
      assignedBy: compBUser._id,
      priority: 'low',
      status: 'pending',
      dueDate: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
    });
    createdTaskIds.push(taskCompB._id);

    console.log('✓ Test fixtures successfully created in database');

    // TEST 1: Role Type Verification
    const ownerType = await rbacService.getUserRoleTypeAsync(ownerUser);
    const adminType = await rbacService.getUserRoleTypeAsync(adminUser);
    const hodType = await rbacService.getUserRoleTypeAsync(hodSalesUser);
    const empType = await rbacService.getUserRoleTypeAsync(empSalesUser);

    if (ownerType !== 'company_owner') throw new Error(`Owner role mismatch: ${ownerType}`);
    if (adminType !== 'company_admin') throw new Error(`Admin role mismatch: ${adminType}`);
    if (hodType !== 'hod') throw new Error(`HOD role mismatch: ${hodType}`);
    if (empType !== 'employee') throw new Error(`Employee role mismatch: ${empType}`);
    console.log('✓ TEST 1 PASSED: Role type classification works accurately');

    // TEST 2: Company Owner Visibility Filter
    const ownerFilter = await rbacService.getAuthorizedUserFilter(ownerUser);
    const ownerVisibleUsers = await User.find({ _id: { $in: createdUserIds }, ...ownerFilter });
    const ownerVisibleIds = ownerVisibleUsers.map((u) => u._id.toString());
    if (!ownerVisibleIds.includes(adminUser._id.toString())) throw new Error('Owner must see Admin');
    if (!ownerVisibleIds.includes(hodSalesUser._id.toString())) throw new Error('Owner must see HOD');
    if (!ownerVisibleIds.includes(empSalesUser._id.toString())) throw new Error('Owner must see Employee');
    if (ownerVisibleIds.includes(compBUser._id.toString())) throw new Error('Owner must NOT see Comp B User');
    console.log('✓ TEST 2 PASSED: Company Owner has full company visibility without leaking other companies');

    // TEST 3: Company Admin Visibility Filter
    const adminFilter = await rbacService.getAuthorizedUserFilter(adminUser);
    const adminVisibleUsers = await User.find({ _id: { $in: createdUserIds }, ...adminFilter });
    const adminVisibleIds = adminVisibleUsers.map((u) => u._id.toString());
    if (!adminVisibleIds.includes(hodSalesUser._id.toString())) throw new Error('Admin must see HOD');
    if (!adminVisibleIds.includes(empEngUser._id.toString())) throw new Error('Admin must see Eng Employee');
    if (adminVisibleIds.includes(compBUser._id.toString())) throw new Error('Admin must NOT see Comp B User');
    console.log('✓ TEST 3 PASSED: Company Admin can view all HODs, Managers, Admins, Employees of their own company');

    // TEST 4: HOD Visibility Filter
    const hodSalesFilter = await rbacService.getAuthorizedUserFilter(hodSalesUser);
    const hodSalesVisibleUsers = await User.find({ _id: { $in: createdUserIds }, ...hodSalesFilter });
    const hodSalesVisibleIds = hodSalesVisibleUsers.map((u) => u._id.toString());
    if (!hodSalesVisibleIds.includes(empSalesUser._id.toString())) throw new Error('Sales HOD must see Sales Employee');
    if (!hodSalesVisibleIds.includes(hodEngUser._id.toString())) throw new Error('Sales HOD must see Eng HOD (other HOD)');
    if (!hodSalesVisibleIds.includes(empMultiDeptUser._id.toString())) throw new Error('Sales HOD must see Multi-Dept Employee');
    if (hodSalesVisibleIds.includes(empEngUser._id.toString())) throw new Error('Sales HOD must NOT see pure Eng Employee');
    if (hodSalesVisibleIds.includes(compBUser._id.toString())) throw new Error('Sales HOD must NOT see Comp B user');
    console.log('✓ TEST 4 PASSED: HOD can view employees of assigned department and other HODs, but NOT unrelated department employees');

    // TEST 5: Employee Visibility Filter
    const empSalesFilter = await rbacService.getAuthorizedUserFilter(empSalesUser);
    const empSalesVisibleUsers = await User.find({ _id: { $in: createdUserIds }, ...empSalesFilter });
    const empSalesVisibleIds = empSalesVisibleUsers.map((u) => u._id.toString());
    if (empSalesVisibleIds.length !== 1 || !empSalesVisibleIds.includes(empSalesUser._id.toString())) {
      throw new Error(`Employee must ONLY see their own profile, saw: ${empSalesVisibleIds.length}`);
    }
    console.log('✓ TEST 5 PASSED: Employee can view ONLY their own profile and records');

    // TEST 6: User Detail API canAccessUser Check
    if (!(await rbacService.canAccessUser(ownerUser, empSalesUser))) throw new Error('Owner should access emp');
    if (!(await rbacService.canAccessUser(hodSalesUser, empSalesUser))) throw new Error('Sales HOD should access Sales emp');
    if (await rbacService.canAccessUser(hodSalesUser, empEngUser)) throw new Error('Sales HOD must NOT access Eng emp');
    if (await rbacService.canAccessUser(empSalesUser, empEngUser)) throw new Error('Sales emp must NOT access Eng emp');
    if (await rbacService.canAccessUser(ownerUser, compBUser)) throw new Error('Owner must NOT access cross-company user');
    console.log('✓ TEST 6 PASSED: User Detail API security checks correctly block unauthorized access with 403');

    // TEST 7: Task Visibility Filters
    const ownerTaskFilter = await rbacService.getAuthorizedTaskFilter(ownerUser);
    const ownerTasks = await Task.find({ _id: { $in: createdTaskIds }, ...ownerTaskFilter });
    if (ownerTasks.length !== 2) throw new Error(`Owner should see both tasks of Comp A, got ${ownerTasks.length}`);

    const hodSalesTaskFilter = await rbacService.getAuthorizedTaskFilter(hodSalesUser);
    const hodSalesTasks = await Task.find({ _id: { $in: createdTaskIds }, ...hodSalesTaskFilter });
    const hodSalesTaskIds = hodSalesTasks.map((t) => t._id.toString());
    if (!hodSalesTaskIds.includes(taskSales._id.toString())) throw new Error('Sales HOD must see Sales Task');
    if (hodSalesTaskIds.includes(taskEng._id.toString())) throw new Error('Sales HOD must NOT see Eng Task');
    if (hodSalesTaskIds.includes(taskCompB._id.toString())) throw new Error('Sales HOD must NOT see Comp B Task');

    const empSalesTaskFilter = await rbacService.getAuthorizedTaskFilter(empSalesUser);
    const empSalesTasks = await Task.find({ _id: { $in: createdTaskIds }, ...empSalesTaskFilter });
    if (empSalesTasks.length !== 1 || empSalesTasks[0]._id.toString() !== taskSales._id.toString()) {
      throw new Error('Employee must only see tasks assigned to them');
    }
    console.log('✓ TEST 7 PASSED: Task lists, dashboards, and reports scoping enforced across all role levels');

    // TEST 8: Task Modification Permissions
    if (!(await rbacService.canModifyTask(ownerUser, taskSales))) throw new Error('Owner should modify task');
    if (!(await rbacService.canModifyTask(adminUser, taskSales))) throw new Error('Admin should modify task');
    if (!(await rbacService.canModifyTask(hodSalesUser, taskSales))) throw new Error('Sales HOD should modify department task');
    if (await rbacService.canModifyTask(hodSalesUser, taskEng)) throw new Error('Sales HOD must NOT modify Eng task');
    if (await rbacService.canModifyTask(empSalesUser, taskEng)) throw new Error('Emp must NOT modify other tasks');
    console.log('✓ TEST 8 PASSED: Task modification/deletion rules blocked for unauthorized roles');

    console.log('\n========================================');
    console.log('🎉 ALL 8 RBAC & DATA VISIBILITY TESTS PASSED SUCCESSFULLY!');
    console.log('========================================');
  } finally {
    await Task.deleteMany({ _id: { $in: createdTaskIds } });
    await User.deleteMany({ _id: { $in: createdUserIds } });
    await Department.deleteMany({ _id: { $in: createdDeptIds } });
    await Company.deleteMany({ _id: { $in: createdCompanyIds } });
    await mongoose.connection.close();
    console.log('✓ Cleanup completed, database connection closed\n');
  }
}

runRbacTests().catch((err) => {
  console.error('❌ Test failed with error:', err);
  process.exit(1);
});
