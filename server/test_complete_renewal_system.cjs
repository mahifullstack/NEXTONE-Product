const http = require('http');

const BASE_URL = 'http://localhost:5001';

// Helper for making HTTP requests
function request(method, path, data = null, token = null) {
  return new Promise((resolve, reject) => {
    const url = new URL(path, BASE_URL);
    const headers = { 'Content-Type': 'application/json' };
    if (token) headers['Authorization'] = `Bearer ${token}`;

    const req = http.request(url, {
      method,
      headers,
    }, (res) => {
      let body = '';
      res.on('data', (chunk) => body += chunk);
      res.on('end', () => {
        try {
          const parsed = JSON.parse(body);
          resolve({ status: res.statusCode, headers: res.headers, data: parsed });
        } catch {
          resolve({ status: res.statusCode, headers: res.headers, data: body });
        }
      });
    });

    req.on('error', reject);
    if (data) req.write(JSON.stringify(data));
    req.end();
  });
}

function assert(condition, message) {
  if (!condition) {
    console.error(`❌ FAILED ASSERTION: ${message}`);
    process.exit(1);
  } else {
    console.log(`  ✅ PASSED: ${message}`);
  }
}

async function run() {
  console.log('\n===============================================================');
  console.log('🚀 RUNNING END-TO-END RENEWAL & USER LIMIT INTEGRATION TEST');
  console.log('===============================================================\n');

  // STEP 1: Super Admin Login
  console.log('--- Step 1: Super Admin Login ---');
  const superAdminLoginRes = await request('POST', '/api/auth/login', {
    email: 'admin@nexton.com',
    password: 'adminPassword123'
  });
  assert(superAdminLoginRes.status === 200, 'Super Admin login successful');
  const superAdminToken = superAdminLoginRes.data.token || superAdminLoginRes.data.data?.token;
  assert(Boolean(superAdminToken), 'Super Admin JWT token received');

  // STEP 2: Super Admin creates a company with userLimit = 2
  console.log('\n--- Step 2: Create Company with userLimit = 2 ---');
  const uniqueSuffix = Date.now();
  const companyEmail = `comp_${uniqueSuffix}@tenantcorp.com`;
  const companyMobile = `9${String(uniqueSuffix).slice(-9)}`;
  const companyPass = 'CompanyPass123';
  const createCompRes = await request('POST', '/api/companies', {
    companyName: `Renewal Test Corp ${uniqueSuffix}`,
    companyEmail,
    mobile: companyMobile,
    password: companyPass,
    startDate: new Date().toISOString().split('T')[0],
    endDate: new Date(Date.now() + 365 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
    userLimit: 2,
    userSubscriptionStartDate: new Date().toISOString().split('T')[0],
    userSubscriptionEndDate: new Date(Date.now() + 60 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
    allowCompanyUserCreation: true
  }, superAdminToken);

  assert(createCompRes.status === 201, `Company created successfully (status ${createCompRes.status})`);
  const company = createCompRes.data.data || createCompRes.data;
  const companyId = company._id;
  assert(company.userLimit === 2, `Company userLimit is exactly 2 (got ${company.userLimit})`);

  // STEP 3: Company Admin Login
  console.log('\n--- Step 3: Company Admin Login ---');
  const compAdminLoginRes = await request('POST', '/api/auth/login', {
    email: companyEmail,
    password: companyPass
  });
  assert(compAdminLoginRes.status === 200, 'Company Admin logged in successfully');
  const compAdminToken = compAdminLoginRes.data.token || compAdminLoginRes.data.data?.token;
  assert(Boolean(compAdminToken), 'Company Admin JWT token received');

  // STEP 4: Create User 1 (within limit)
  console.log('\n--- Step 4: Create User 1 (within limit: 1 of 2) ---');
  const user1Email = `user1_${uniqueSuffix}@tenantcorp.com`;
  const createUser1Res = await request('POST', `/api/companies/${companyId}/users`, {
    name: 'Test Employee 1',
    email: user1Email,
    password: 'UserPass123',
    role: 'employee'
  }, compAdminToken);
  assert(createUser1Res.status === 201, 'User 1 created successfully within capacity');

  // STEP 5: Create User 2 (within limit: 2 of 2)
  console.log('\n--- Step 5: Create User 2 (within limit: 2 of 2) ---');
  const user2Email = `user2_${uniqueSuffix}@tenantcorp.com`;
  const createUser2Res = await request('POST', `/api/companies/${companyId}/users`, {
    name: 'Test Employee 2',
    email: user2Email,
    password: 'UserPass123',
    role: 'employee'
  }, compAdminToken);
  assert(createUser2Res.status === 201, 'User 2 created successfully (capacity now full)');

  // STEP 6: Attempt to create User 3 (Exceeds Limit -> MUST BE BLOCKED)
  console.log('\n--- Step 6: Create User 3 (Exceeds Limit -> Expecting 403 Block) ---');
  const user3Email = `user3_${uniqueSuffix}@tenantcorp.com`;
  const createUser3Res = await request('POST', `/api/companies/${companyId}/users`, {
    name: 'Test Employee 3',
    email: user3Email,
    password: 'UserPass123',
    role: 'employee'
  }, compAdminToken);
  assert(createUser3Res.status === 403, `User 3 creation blocked with 403 (got status ${createUser3Res.status})`);
  assert(createUser3Res.data.isLimitExhausted === true, 'Response contains isLimitExhausted: true');
  assert(
    createUser3Res.data.message.includes('Your user limit is exhausted. Please request renewal from Super Admin.'),
    `Response message correctly instructs renewal: "${createUser3Res.data.message}"`
  );

  // STEP 7: Company Admin submits a renewal request for +3 slots
  console.log('\n--- Step 7: Company Admin Submits Renewal Request (+3 slots) ---');
  const renewalReqRes = await request('POST', '/api/renewal-requests', {
    companyId,
    requestedSlots: 3,
    reason: 'Rapid expansion in customer support team'
  }, compAdminToken);
  assert(renewalReqRes.status === 201, 'Renewal request submitted successfully');
  const renewalRequest = renewalReqRes.data.data;
  assert(renewalRequest.status === 'Pending', 'Renewal request status is Pending');
  assert(renewalRequest.requestedSlots === 3, 'Requested slots is 3');
  const renewalRequestId = renewalRequest._id;

  // STEP 8: Super Admin views renewal requests
  console.log('\n--- Step 8: Super Admin Views Renewal Requests ---');
  const getRequestsRes = await request('GET', '/api/renewal-requests', null, superAdminToken);
  assert(getRequestsRes.status === 200, 'Super Admin fetched renewal requests');
  const foundRequest = getRequestsRes.data.data.find(r => r._id === renewalRequestId);
  assert(Boolean(foundRequest), 'Pending renewal request visible in Super Admin queue');

  // STEP 9: Super Admin Approves Renewal Request
  console.log('\n--- Step 9: Super Admin Approves Renewal Request (+3 slots) ---');
  const approveRes = await request('PATCH', `/api/renewal-requests/${renewalRequestId}/approve`, {
    approvedSlots: 3,
    reviewNotes: 'Approved by Super Administrator for Q4 expansion'
  }, superAdminToken);
  assert(approveRes.status === 200, 'Renewal request approved successfully');
  const approvedData = approveRes.data.data?.request || approveRes.data.data;
  assert(approvedData.status === 'Approved', 'Renewal request status transitioned to Approved');
  assert(approvedData.newLimit === 5, `New company limit is 5 (got ${approvedData.newLimit})`);

  // STEP 10: Verify Company Limit & Audit History
  console.log('\n--- Step 10: Verify Company Limit & Audit History Updated ---');
  const getCompRes = await request('GET', `/api/companies/${companyId}`, null, superAdminToken);
  assert(getCompRes.status === 200, 'Company details retrieved');
  const updatedComp = getCompRes.data.data;
  assert(updatedComp.userLimit === 5, `Company userLimit is now 5 (was 2)`);
  assert(updatedComp.isLimitExhausted === false, 'Company isLimitExhausted is false');
  assert(updatedComp.availableSlots === 3, `Available slots is now 3 (5 total - 2 active users)`);
  assert(Array.isArray(updatedComp.renewalHistory) && updatedComp.renewalHistory.length >= 1, 'Renewal history audit log recorded');
  const lastHistory = updatedComp.renewalHistory[updatedComp.renewalHistory.length - 1];
  assert(lastHistory.previousLimit === 2 && lastHistory.newLimit === 5 && lastHistory.additionalSlots === 3, 'Audit log correctly captures previousLimit: 2, newLimit: 5, additionalSlots: 3');

  // STEP 11: Company Admin creates User 3 (now should SUCCEED)
  console.log('\n--- Step 11: Create User 3 (Post-Approval: Expecting Success) ---');
  const createUser3SuccessRes = await request('POST', `/api/companies/${companyId}/users`, {
    name: 'Test Employee 3',
    email: user3Email,
    password: 'UserPass123',
    role: 'employee'
  }, compAdminToken);
  assert(createUser3SuccessRes.status === 201, 'User 3 created successfully under approved expanded limit!');

  // STEP 12: Rejection Flow
  console.log('\n--- Step 12: Rejection Flow (+10 slots request rejected) ---');
  const req2Res = await request('POST', '/api/renewal-requests', {
    companyId,
    requestedSlots: 10,
    reason: 'Requesting excessive slots'
  }, compAdminToken);
  assert(req2Res.status === 201, 'Second renewal request submitted');
  const req2Id = req2Res.data.data._id;

  const rejectRes = await request('PATCH', `/api/renewal-requests/${req2Id}/reject`, {
    reviewNotes: 'Rejected: slots exceed annual quota policy'
  }, superAdminToken);
  assert(rejectRes.status === 200, 'Renewal request rejected successfully');
  assert(rejectRes.data.data.status === 'Rejected', 'Status is Rejected');

  const checkAfterReject = await request('GET', `/api/companies/${companyId}`, null, superAdminToken);
  assert(checkAfterReject.data.data.userLimit === 5, 'User limit remains unchanged at 5 after rejection');

  // STEP 13: User Validity Expiration Tests
  console.log('\n--- Step 13: User Validity & Expiration Verification ---');

  // 13.1 Individual User validity expired
  console.log('Testing individual user expiration (validUntil in the past)...');
  const expiredUserEmail = `expired_user_${uniqueSuffix}@tenantcorp.com`;
  const pastDate = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString().split('T')[0]; // 7 days ago
  const createExpiredUserRes = await request('POST', `/api/companies/${companyId}/users`, {
    name: 'Expired Employee',
    email: expiredUserEmail,
    password: 'UserPass123',
    role: 'employee',
    validUntil: pastDate
  }, compAdminToken);
  assert(createExpiredUserRes.status === 201, 'Created user with past validUntil date');
  const expiredUserId = createExpiredUserRes.data.data?._id || createExpiredUserRes.data._id;
  await request('PATCH', `/api/companies/${companyId}/users/${expiredUserId}/approve`, null, superAdminToken);

  const expiredUserLoginRes = await request('POST', '/api/auth/login', {
    email: expiredUserEmail,
    password: 'UserPass123'
  });
  assert(expiredUserLoginRes.status === 403, `Expired user login blocked with 403 (got ${expiredUserLoginRes.status})`);
  assert(expiredUserLoginRes.data.isUserExpired === true, 'Response contains isUserExpired: true');
  assert(expiredUserLoginRes.data.message.includes('expired'), 'Response message clearly states account validity expired');

  // 13.2 User Subscription Expired
  console.log('\nTesting company user subscription expiration...');
  const expSubCompEmail = `exp_sub_${uniqueSuffix}@tenantcorp.com`;
  const expSubCompMobile = `8${String(uniqueSuffix).slice(-9)}`;
  const createExpSubCompRes = await request('POST', '/api/companies', {
    companyName: `Exp Sub Corp ${uniqueSuffix}`,
    companyEmail: expSubCompEmail,
    mobile: expSubCompMobile,
    password: 'CompanyPass123',
    startDate: new Date().toISOString().split('T')[0],
    endDate: new Date(Date.now() + 365 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
    userLimit: 5,
    userSubscriptionStartDate: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
    userSubscriptionEndDate: pastDate, // expired 7 days ago
    allowCompanyUserCreation: true
  }, superAdminToken);
  assert(createExpSubCompRes.status === 201, 'Created company with expired user subscription date');
  const expSubCompId = createExpSubCompRes.data.data?._id || createExpSubCompRes.data._id;

  // Create an employee in this company directly via admin
  const subEmpEmail = `sub_emp_${uniqueSuffix}@exp.com`;
  const createSubEmpRes = await request('POST', `/api/companies/${expSubCompId}/users`, {
    name: 'Sub Employee',
    email: subEmpEmail,
    password: 'UserPass123',
    role: 'employee'
  }, superAdminToken);
  const subEmpId = createSubEmpRes.data.data?._id || createSubEmpRes.data._id;
  await request('PATCH', `/api/companies/${expSubCompId}/users/${subEmpId}/approve`, null, superAdminToken);

  const subEmpLoginRes = await request('POST', '/api/auth/login', {
    email: subEmpEmail,
    password: 'UserPass123'
  });
  assert(subEmpLoginRes.status === 403, `User login blocked when userSubscriptionEndDate expired (got ${subEmpLoginRes.status})`);
  assert(subEmpLoginRes.data.isUserSubscriptionExpired === true, 'Response has isUserSubscriptionExpired: true');

  // STEP 14: Cleanup
  console.log('\n--- Step 14: Cleanup Test Companies ---');
  await request('DELETE', `/api/companies/${companyId}`, null, superAdminToken);
  await request('DELETE', `/api/companies/${expSubCompId}`, null, superAdminToken);
  console.log('  Cleaned up temporary test companies.');

  console.log('\n===============================================================');
  console.log('🎉 ALL INTEGRATION TESTS PASSED 100% SUCCESSFULLY!');
  console.log('===============================================================\n');
}

run().catch((err) => {
  console.error('Fatal error during test run:', err);
  process.exit(1);
});
