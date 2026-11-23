const http = require('http');
const dotenv = require('dotenv');

dotenv.config();

// Ensure test uses port 5002 to avoid port collision
process.env.PORT = '5002';

const { app, server } = require('../server');

const testPort = (server && server.address && server.address()?.port) || process.env.PORT || '5001';
const BASE_URL = `http://127.0.0.1:${testPort}`;

let adminToken = '';
let managerToken = '';
let employeeToken = '';
let employeeId = '';
let managerId = '';
let adminId = '';
let testTaskId = '';
let compulsoryTaskId = '';
let createdUserId = '';
let createdHolidayId = '';
let createdWeeklyOffId = '';
let createdFrequencyId = '';

const request = async (method, path, body = null, token = null, isFormData = false) => {
  const headers = {};
  if (token) headers['Authorization'] = `Bearer ${token}`;
  if (body && !isFormData) headers['Content-Type'] = 'application/json';

  const res = await fetch(`${BASE_URL}${path}`, {
    method,
    headers,
    body: body ? (isFormData ? body : JSON.stringify(body)) : undefined,
  });

  const data = await res.json().catch(() => ({}));
  return { status: res.status, data };
};

const runTests = async () => {
  console.log('\n======================================================');
  console.log('[Test] Starting Full Task Management Module Backend Test Suite');
  console.log('======================================================\n');

  let passed = 0;
  let failed = 0;

  const assert = (condition, testName, extraInfo = '') => {
    if (condition) {
      console.log(`[PASS] ${testName}`);
      passed++;
    } else {
      console.error(`[FAIL] ${testName} - ${extraInfo}`);
      failed++;
    }
  };

  try {
    // -------------------------------------------------------------
    // 1. Health & Swagger Docs
    // -------------------------------------------------------------
    const health = await request('GET', '/api/health');
    assert(health.status === 200 && health.data.status === 'ONLINE', '1. GET /api/health responds ONLINE');

    const swaggerDocs = await request('GET', '/api/docs.json');
    assert(swaggerDocs.status === 200 && swaggerDocs.data.openapi === '3.0.0' && swaggerDocs.data.paths['/api/tasks'], '1b. GET /api/docs.json returns complete Swagger OpenAPI 3.0 specs');

    // -------------------------------------------------------------
    // 2. Authentication & Roles
    // -------------------------------------------------------------
    // Admin Login
    const adminLogin = await request('POST', '/api/auth/login', {
      email: 'admin@niltone.com',
      password: 'adminPassword123',
    });
    if (adminLogin.status !== 200) {
      console.log('adminLogin error details:', JSON.stringify(adminLogin));
    }
    assert(adminLogin.status === 200 && (adminLogin.data?.data?.role === 'admin' || adminLogin.data?.data?.role === 'super_admin'), '2. Admin Login returns JWT and admin role', JSON.stringify(adminLogin.data));
    adminToken = adminLogin.data.data.token;
    adminId = adminLogin.data.data._id;

    // Sales Manager Login
    const managerLogin = await request('POST', '/api/auth/login', {
      email: 'salesmanager@niltone.com',
      password: 'managerPassword123',
    });
    if (managerLogin.status !== 200) {
      console.log('managerLogin error details:', JSON.stringify(managerLogin));
    }
    assert(managerLogin.status === 200 && managerLogin.data.data.role === 'sales_manager', '3. Sales Manager Login returns JWT and sales_manager role');
    managerToken = managerLogin.data.data.token;
    managerId = managerLogin.data.data._id;

    // Sales Executive Login
    const employeeLogin = await request('POST', '/api/auth/login', {
      email: 'salesexecutive@niltone.com',
      password: 'executivePassword123',
    });
    assert(employeeLogin.status === 200 && employeeLogin.data.data.role === 'sales_executive', '4. Sales Executive Login returns JWT and sales_executive role');
    employeeToken = employeeLogin.data.data.token;
    employeeId = employeeLogin.data.data._id;

    // GET /api/auth/me
    const meRes = await request('GET', '/api/auth/me', null, employeeToken);
    assert(meRes.status === 200 && meRes.data.data.reportingManager, '5. GET /api/auth/me returns executive with populated reportingManager');

    // -------------------------------------------------------------
    // 3. User Management (Admin Only RBAC)
    // -------------------------------------------------------------
    // Sales Executive / Manager can read /api/users, but creating users is blocked with 403
    const getUsersRes = await request('GET', '/api/users', null, employeeToken);
    assert(getUsersRes.status === 200, '6a. Sales Executive can read /api/users');

    const forbiddenCreateUser = await request('POST', '/api/users', { name: 'Hacker', email: 'h@h.com', password: '123' }, employeeToken);
    assert(forbiddenCreateUser.status === 403, '6b. Non-admin creating user is blocked with 403 Forbidden');

    // Admin creates a new user
    const newUserRes = await request('POST', '/api/users', {
      name: 'Rohan Sharma',
      email: `rohan_${Date.now()}@niltone.com`,
      password: 'rohanPassword123',
      role: 'sales_executive',
      reportingManager: managerId,
    }, adminToken);
    assert(newUserRes.status === 201 && newUserRes.data.data.role === 'sales_executive', '7. Admin POST /api/users creates user with reportingManager');
    createdUserId = newUserRes.data.data._id;

    // Admin updates user
    const updateUserRes = await request('PUT', `/api/users/${createdUserId}`, {
      name: 'Rohan Sharma (Updated)',
    }, adminToken);
    assert(updateUserRes.status === 200 && updateUserRes.data.data.name === 'Rohan Sharma (Updated)', '8. Admin PUT /api/users/:id updates user details');

    // Admin assigns role
    const assignRoleRes = await request('PUT', `/api/users/${createdUserId}/assign-role`, {
      role: 'sales_manager',
    }, adminToken);
    assert(assignRoleRes.status === 200 && assignRoleRes.data.data.role === 'sales_manager', '9. Admin PUT /api/users/:id/assign-role updates role');

    // Admin lists users with search
    const listUsersRes = await request('GET', '/api/users?role=sales_manager', null, adminToken);
    assert(listUsersRes.status === 200 && listUsersRes.data.count >= 1, '10. Admin GET /api/users filters by role');

    // -------------------------------------------------------------
    // 4. Task Management & Permissions Matrix
    // -------------------------------------------------------------
    // Sales Executive cannot create task
    const execCreateForbidden = await request('POST', '/api/tasks', {
      title: 'Unauthorized Task',
      dueDate: new Date(Date.now() + 86400000).toISOString(),
    }, employeeToken);
    assert(execCreateForbidden.status === 403, '11. Sales Executive POST /api/tasks blocked with 403 Forbidden');

    // Sales Manager creates task for team member (Pooja Verma)
    const futureDate = new Date();
    futureDate.setDate(futureDate.getDate() + 3);

    const managerCreateTask = await request('POST', '/api/tasks', {
      title: 'Client Pitch Presentation',
      description: 'Prepare and deliver pitch deck to Acme Corp',
      assignedTo: employeeId,
      dueDate: futureDate.toISOString(),
      priority: 'high',
      attachmentRule: 'optional',
    }, managerToken);
    assert(managerCreateTask.status === 201 && managerCreateTask.data.data._id, '12. Sales Manager POST /api/tasks assigns task to team member');
    testTaskId = managerCreateTask.data.data._id;

    // Sales Manager creates task with Compulsory Attachment
    const compulsoryTaskRes = await request('POST', '/api/tasks', {
      title: 'Signed Deal MOM Submission',
      description: 'Upload signed MOM copy after customer meeting',
      assignedTo: employeeId,
      dueDate: futureDate.toISOString(),
      priority: 'urgent',
      attachmentRule: 'compulsory',
    }, managerToken);
    assert(compulsoryTaskRes.status === 201 && compulsoryTaskRes.data.data.attachmentRule === 'compulsory', '13. Create task with attachmentRule compulsory succeeds');
    compulsoryTaskId = compulsoryTaskRes.data.data._id;

    // Sales Executive updates status to in_progress
    const updateStatusRes = await request('PUT', `/api/tasks/${testTaskId}/status`, {
      status: 'in_progress',
    }, employeeToken);
    assert(updateStatusRes.status === 200 && updateStatusRes.data.data.status === 'in_progress', '14. Sales Executive updates task status to in_progress');

    // Sales Executive cannot cancel task
    const execCancelForbidden = await request('PUT', `/api/tasks/${testTaskId}/status`, {
      status: 'cancelled',
    }, employeeToken);
    assert(execCancelForbidden.status === 403, '15. Sales Executive cannot cancel tasks (blocked with 403)');

    // Compulsory task completion fails without proof
    const failCompulsoryComplete = await request('PUT', `/api/tasks/${compulsoryTaskId}/complete`, {
      completionRemarks: 'Finished without attachment',
    }, employeeToken);
    assert(failCompulsoryComplete.status === 400 && failCompulsoryComplete.data.message.includes('Proof attachment is required'), '16. Compulsory task blocks completion if proof is missing');

    // Compulsory task completion succeeds when proof is provided
    const passCompulsoryComplete = await request('PUT', `/api/tasks/${compulsoryTaskId}/complete`, {
      completionRemarks: 'Signed contract proof uploaded',
      proofFile: '/uploads/task-proof/signed_contract.pdf',
    }, employeeToken);
    assert(
      passCompulsoryComplete.status === 200 &&
      passCompulsoryComplete.data.data.status === 'completed' &&
      passCompulsoryComplete.data.data.isOnTime === true,
      '17. Compulsory task completes with proof & auto-calculates isOnTime = true'
    );

    // Complete optional task without proof
    const passOptionalComplete = await request('PUT', `/api/tasks/${testTaskId}/complete`, {
      completionRemarks: 'Presentation delivered successfully',
    }, employeeToken);
    assert(passOptionalComplete.status === 200 && passOptionalComplete.data.data.status === 'completed', '18. Optional task completes without proof attachment');

    // Add remark
    const remarkRes = await request('POST', `/api/tasks/${testTaskId}/remarks`, {
      text: 'Client was very satisfied with the pitch',
    }, employeeToken);
    assert(remarkRes.status === 201 && remarkRes.data.data.length >= 1, '19. POST /api/tasks/:id/remarks adds remark to task');

    // Add attachment
    const attachRes = await request('POST', `/api/tasks/${testTaskId}/attachments`, {
      fileUrl: '/uploads/task-proof/pitch_feedback.pdf',
    }, employeeToken);
    assert(attachRes.status === 201 && attachRes.data.data.length >= 1, '20. POST /api/tasks/:id/attachments attaches proof file');

    // Role-scoped GET /api/tasks
    const managerTasks = await request('GET', '/api/tasks', null, managerToken);
    assert(managerTasks.status === 200 && managerTasks.data.data.length >= 2, '21. GET /api/tasks auto-scoped for Sales Manager team');

    const execTasks = await request('GET', '/api/tasks/my-tasks', null, employeeToken);
    assert(execTasks.status === 200 && Array.isArray(execTasks.data.data), '22. GET /api/tasks/my-tasks returns assigned tasks for executive');

    // -------------------------------------------------------------
    // 5. Frequency & Recurring Task Engine
    // -------------------------------------------------------------
    // POST /api/task-frequency/config (Admin)
    const freqConfigRes = await request('POST', '/api/task-frequency/config', {
      title: 'Weekly Team Pipeline Review',
      frequencyType: 'Weekly',
      offConfig: [{ label: 'Holiday Rule', value: 'Shift to Next Working Day' }],
      applicableTo: { type: 'All' },
      taskTemplate: {
        title: 'Conduct Pipeline Review',
        description: 'Review stage conversion for current deals',
        priority: 'High',
        attachmentRule: 'Optional',
        assignedTo: employeeId,
        assignedBy: managerId,
      },
      taskRule: 'move_to_next_working_day',
    }, adminToken);
    assert(freqConfigRes.status === 201 && freqConfigRes.data.data._id, '23. POST /api/task-frequency/config creates recurring rule');
    createdFrequencyId = freqConfigRes.data.data._id;

    // Trigger recurring generation
    const triggerGenRes = await request('POST', '/api/task-frequency/trigger-run', null, adminToken);
    assert(triggerGenRes.status === 200 && triggerGenRes.data.success, '24. POST /api/task-frequency/trigger-run generates task instances');

    // -------------------------------------------------------------
    // 6. Holiday & Weekly Off Management
    // -------------------------------------------------------------
    // POST /api/holidays (Admin)
    const holidayRes = await request('POST', '/api/holidays', {
      holidayDate: new Date(Date.now() + 86400000 * 7).toISOString(),
      holidayName: 'Independence Festival Day',
      scope: 'organization',
      taskRule: 'move_to_next_working_day',
    }, adminToken);
    assert(holidayRes.status === 201 && holidayRes.data.data._id, '25. Admin POST /api/holidays creates holiday entry');
    createdHolidayId = holidayRes.data.data._id;

    // GET /api/holidays
    const getHolidaysRes = await request('GET', '/api/holidays', null, managerToken);
    assert(getHolidaysRes.status === 200 && getHolidaysRes.data.count >= 1, '26. GET /api/holidays lists all holidays');

    // POST /api/weekly-off (Admin)
    const weeklyOffRes = await request('POST', '/api/weekly-off', {
      scope: 'user',
      user: createdUserId,
      offDays: ['Saturday', 'Sunday'],
    }, adminToken);
    assert(weeklyOffRes.status === 201 && weeklyOffRes.data.data.scope === 'user', '27. Admin POST /api/weekly-off creates user-specific weekly off');
    createdWeeklyOffId = weeklyOffRes.data.data._id;

    // GET /api/weekly-off
    const getWeeklyOffRes = await request('GET', '/api/weekly-off', null, employeeToken);
    assert(getWeeklyOffRes.status === 200 && getWeeklyOffRes.data.count >= 1, '28. GET /api/weekly-off returns active weekly off rules');

    // -------------------------------------------------------------
    // 7. Doer Score Endpoints
    // -------------------------------------------------------------
    // Executive views own score
    const execScoreRes = await request('GET', `/api/doer-score/${employeeId}?recalculate=true`, null, employeeToken);
    assert(
      execScoreRes.status === 200 &&
      execScoreRes.data.data.totalDone >= 1 &&
      execScoreRes.data.data.scoreValue !== undefined,
      '29. GET /api/doer-score/:userId calculates score for executive'
    );

    // Manager views team scores
    const teamScoreRes = await request('GET', '/api/doer-score/team?recalculate=true', null, managerToken);
    assert(teamScoreRes.status === 200 && Array.isArray(teamScoreRes.data.data), '30. Sales Manager GET /api/doer-score/team returns team scores');

    // Admin recalculate all scores
    const recalcAllRes = await request('POST', '/api/doer-score/recalculate', {}, adminToken);
    assert(recalcAllRes.status === 200 && recalcAllRes.data.data.length >= 1, '31. Admin POST /api/doer-score/recalculate computes all user scores');

    // -------------------------------------------------------------
    // 8. Task Reports (Aggregation & Scoped)
    // -------------------------------------------------------------
    // Task list report
    const reportTaskList = await request('GET', '/api/reports/task-list', null, managerToken);
    assert(reportTaskList.status === 200 && reportTaskList.data.summary.totalCounts !== undefined, '32. GET /api/reports/task-list aggregates total counts');

    // Pending report
    const reportPending = await request('GET', '/api/reports/pending', null, managerToken);
    assert(reportPending.status === 200 && reportPending.data.data.overallStats !== undefined, '33. GET /api/reports/pending returns pending metrics');

    // Completed report
    const reportCompleted = await request('GET', '/api/reports/completed', null, managerToken);
    assert(reportCompleted.status === 200 && reportCompleted.data.data.metrics !== undefined, '34. GET /api/reports/completed returns onTime percentage');

    // Delayed report
    const reportDelayed = await request('GET', '/api/reports/delayed', null, managerToken);
    assert(reportDelayed.status === 200 && reportDelayed.data.data.summary !== undefined, '35. GET /api/reports/delayed returns delayed summary & aging');

    // User performance report
    const reportPerf = await request('GET', '/api/reports/user-performance', null, managerToken);
    assert(reportPerf.status === 200 && Array.isArray(reportPerf.data.data), '36. GET /api/reports/user-performance returns user rankings');

    // Doer score report
    const reportDoer = await request('GET', '/api/reports/doer-score', null, managerToken);
    assert(reportDoer.status === 200 && Array.isArray(reportDoer.data.data), '37. GET /api/reports/doer-score returns leaderboard');

    // -------------------------------------------------------------
    // 9. Task Settings (Admin Only)
    // -------------------------------------------------------------
    const getSettingsRes = await request('GET', '/api/task-settings', null, adminToken);
    assert(getSettingsRes.status === 200 && getSettingsRes.data.data.scoreFormula, '38. GET /api/task-settings returns configurable settings');

    const updateSettingsRes = await request('PUT', '/api/task-settings', {
      scoreFormula: {
        onTimeWeight: 100,
        delayedWeight: 40,
        pendingPenalty: 15,
      },
    }, adminToken);
    assert(
      updateSettingsRes.status === 200 &&
      updateSettingsRes.data.data.scoreFormula.delayedWeight === 40,
      '39. Admin PUT /api/task-settings updates configurable score weights'
    );

    // Clean up created test user
    if (createdUserId) {
      await request('DELETE', `/api/users/${createdUserId}`, null, adminToken);
    }
    if (createdHolidayId) {
      await request('DELETE', `/api/holidays/${createdHolidayId}`, null, adminToken);
    }
    if (createdWeeklyOffId) {
      await request('DELETE', `/api/weekly-off/${createdWeeklyOffId}`, null, adminToken);
    }

  } catch (error) {
    console.error('Fatal test execution error:', error);
    failed++;
  } finally {
    console.log('\n======================================================');
    console.log(`[Results] Test Results: Passed: ${passed} | Failed: ${failed}`);
    console.log('======================================================\n');

    server.close(() => {
      console.log('Test server closed.');
      process.exit(failed > 0 ? 1 : 0);
    });
  }
};

runTests();
