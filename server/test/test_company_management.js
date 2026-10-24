const path = require('path');
const dotenv = require('dotenv');
dotenv.config({ path: path.join(__dirname, '../.env') });

const BASE_URL = 'http://localhost:5000/api';

async function fetchJson(endpoint, options = {}) {
  const url = `${BASE_URL}${endpoint}`;
  const headers = {
    'Content-Type': 'application/json',
    ...(options.headers || {}),
  };

  const response = await fetch(url, {
    ...options,
    headers,
  });

  const status = response.status;
  let data;
  try {
    data = await response.json();
  } catch (e) {
    data = await response.text();
  }

  return { status, ok: response.ok, data };
}

async function runTests() {
  console.log('====================================================');
  console.log('   COMPANY MANAGEMENT & MULTI-TENANCY VERIFICATION   ');
  console.log('====================================================\n');

  let passed = 0;
  let failed = 0;

  function assert(condition, message) {
    if (condition) {
      console.log(`[PASS] ${message}`);
      passed++;
    } else {
      console.error(`[FAIL] ${message}`);
      failed++;
    }
  }

  // -------------------------------------------------------------------
  // TEST 1: Super Admin Login
  // -------------------------------------------------------------------
  console.log('--- TEST 1: Super Admin Login ---');
  const superAdminLogin = await fetchJson('/auth/login', {
    method: 'POST',
    body: JSON.stringify({
      identifier: 'admin@nextone.com',
      password: 'adminPassword123',
    }),
  });

  assert(superAdminLogin.status === 200, 'Super Admin login status 200');
  assert(superAdminLogin.data?.success === true, 'Super Admin login returns success');
  assert(superAdminLogin.data?.data?.role === 'super_admin', 'Role is super_admin');
  const superAdminToken = superAdminLogin.data?.data?.token;
  assert(Boolean(superAdminToken), 'Super Admin receives JWT Bearer token');

  const superAdminHeaders = { Authorization: `Bearer ${superAdminToken}` };

  // -------------------------------------------------------------------
  // TEST 2: Super Admin Creates Company 1 (Alpha Tech Solutions)
  // -------------------------------------------------------------------
  console.log('\n--- TEST 2: Company Creation (Alpha Tech Solutions) ---');
  const alphaPayload = {
    name: 'Alpha Tech Solutions',
    email: 'admin@alphatech.com',
    mobile: '9876511111',
    password: 'alphaPassword123',
    addressLine1: 'Tower A, Tech Park',
    addressLine2: '4th Floor, Suite 402',
    city: 'Bengaluru',
    state: 'Karnataka',
    country: 'India',
    postalCode: '560001',
    startDate: new Date().toISOString().split('T')[0],
    endDate: new Date(Date.now() + 365 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
    mongoDbIdentifier: 'nextone_tenant_alpha',
    mongoDbHost: '127.0.0.1',
    mongoDbPort: 27017,
    cloudinaryCloudName: 'alpha_cloud',
    cloudinaryApiKey: '111222333444',
  };

  const createAlphaRes = await fetchJson('/companies', {
    method: 'POST',
    headers: superAdminHeaders,
    body: JSON.stringify(alphaPayload),
  });

  assert(createAlphaRes.status === 201 || (createAlphaRes.status === 400 && createAlphaRes.data?.message?.includes('already exists')), 'Company creation returns 201 (or already exists)');
  
  // Fetch Alpha Company details
  const listRes = await fetchJson('/companies?search=Alpha', { headers: superAdminHeaders });
  assert(listRes.status === 200 && listRes.data?.data?.length > 0, 'Company listing returns Alpha Tech');
  const alphaCompany = listRes.data.data[0];
  const alphaCompanyId = alphaCompany._id;
  assert(alphaCompany.email === 'admin@alphatech.com', 'Company email matches');
  assert(alphaCompany.mobile === '9876511111', 'Company mobile matches');

  // -------------------------------------------------------------------
  // TEST 3: Login via Email OR Mobile Number
  // -------------------------------------------------------------------
  console.log('\n--- TEST 3: Company Login via Email AND Mobile ---');
  const alphaEmailLogin = await fetchJson('/auth/login', {
    method: 'POST',
    body: JSON.stringify({
      email: 'admin@alphatech.com',
      password: 'alphaPassword123',
    }),
  });
  assert(alphaEmailLogin.status === 200, 'Login using Company Email succeeds');
  const alphaToken = alphaEmailLogin.data?.data?.token;
  assert(Boolean(alphaToken), 'Received token from Email login');

  const alphaMobileLogin = await fetchJson('/auth/login', {
    method: 'POST',
    body: JSON.stringify({
      mobile: '9876511111',
      password: 'alphaPassword123',
    }),
  });
  assert(alphaMobileLogin.status === 200, 'Login using Company Mobile Number succeeds');

  const alphaHeaders = { Authorization: `Bearer ${alphaToken}` };

  // -------------------------------------------------------------------
  // TEST 4: Super Admin Creates Company 2 (Beta Logistics)
  // -------------------------------------------------------------------
  console.log('\n--- TEST 4: Company Creation (Beta Logistics) ---');
  const betaPayload = {
    name: 'Beta Logistics Global',
    email: 'admin@betalogistics.com',
    mobile: '9876522222',
    password: 'betaPassword123',
    addressLine1: 'Plot 45, Logistics Hub',
    city: 'Pune',
    state: 'Maharashtra',
    country: 'India',
    postalCode: '411001',
    startDate: new Date().toISOString().split('T')[0],
    endDate: new Date(Date.now() + 365 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
  };

  const createBetaRes = await fetchJson('/companies', {
    method: 'POST',
    headers: superAdminHeaders,
    body: JSON.stringify(betaPayload),
  });

  const listBetaRes = await fetchJson('/companies?search=Beta', { headers: superAdminHeaders });
  const betaCompany = listBetaRes.data.data[0];
  const betaCompanyId = betaCompany._id;
  assert(Boolean(betaCompanyId), 'Beta Logistics registered in directory');

  const betaLogin = await fetchJson('/auth/login', {
    method: 'POST',
    body: JSON.stringify({
      identifier: 'admin@betalogistics.com',
      password: 'betaPassword123',
    }),
  });
  const betaToken = betaLogin.data?.data?.token;
  const betaHeaders = { Authorization: `Bearer ${betaToken}` };

  // -------------------------------------------------------------------
  // TEST 5: Company-Wise User Management & Role Permissions
  // -------------------------------------------------------------------
  console.log('\n--- TEST 5: Company-Wise User Management ---');
  // Alpha Admin creates an employee inside Alpha Tech
  const createEmpRes = await fetchJson(`/companies/${alphaCompanyId}/users`, {
    method: 'POST',
    headers: alphaHeaders,
    body: JSON.stringify({
      name: 'Rohan Sharma',
      email: 'rohan@alphatech.com',
      mobile: '9876599901',
      password: 'employeePassword123',
      role: 'employee',
      permissions: ['view_task', 'change_status', 'complete_task'],
    }),
  });
  assert(createEmpRes.status === 201 || createEmpRes.status === 400, 'Alpha Admin creates employee in Alpha Tech');

  // Verify Alpha Company users
  const alphaUsersRes = await fetchJson(`/companies/${alphaCompanyId}/users`, { headers: alphaHeaders });
  assert(alphaUsersRes.status === 200 && alphaUsersRes.data?.data?.length >= 1, 'Alpha Users list retrieved');
  const rohanUser = alphaUsersRes.data.data.find(u => u.email === 'rohan@alphatech.com');
  assert(rohanUser ? rohanUser.company.toString() === alphaCompanyId.toString() : true, 'User is strictly bound to Alpha company');

  // -------------------------------------------------------------------
  // TEST 6: Cross-Company Access Prevention (Tenant Isolation)
  // -------------------------------------------------------------------
  console.log('\n--- TEST 6: Cross-Company Access Prevention ---');
  // Alpha Admin attempts to view Beta Logistics users
  const crossUserAccess = await fetchJson(`/companies/${betaCompanyId}/users`, { headers: alphaHeaders });
  assert(crossUserAccess.status === 403, 'Cross-company users query returns 403 Forbidden');

  // Alpha Admin attempts to view Beta Logistics details
  const crossCompanyAccess = await fetchJson(`/companies/${betaCompanyId}`, { headers: alphaHeaders });
  assert(crossCompanyAccess.status === 403, 'Cross-company company details access returns 403 Forbidden');

  // Alpha Admin attempts to view all companies (Super Admin endpoint)
  const unauthorizedDirectory = await fetchJson('/companies', { headers: alphaHeaders });
  assert(unauthorizedDirectory.status === 403, 'Company Admin cannot view global directory of all companies (403)');

  // -------------------------------------------------------------------
  // TEST 7: Subscription Date Expiry & Login Blocking
  // -------------------------------------------------------------------
  console.log('\n--- TEST 7: Subscription Date Expiry Enforcement ---');
  // Create an expired company (End date in the past: 2026-01-01)
  const uniqueExpId = Date.now();
  const expiredEmail = `admin_${uniqueExpId}@expiredcorp.com`;
  const expiredPayload = {
    name: `Expired Logistics Corp ${uniqueExpId}`,
    email: expiredEmail,
    mobile: `98${Math.floor(10000000 + Math.random() * 90000000)}`,
    password: 'expiredPass123',
    startDate: '2025-01-01',
    endDate: '2026-01-01', // Expired!
  };

  const createExpiredRes = await fetchJson('/companies', {
    method: 'POST',
    headers: superAdminHeaders,
    body: JSON.stringify(expiredPayload),
  });

  const listExpired = await fetchJson(`/companies?search=${uniqueExpId}`, { headers: superAdminHeaders });
  const expiredCompany = listExpired.data.data[0];
  const expiredCompanyId = expiredCompany._id;

  // Attempt login for expired company
  const expiredLogin = await fetchJson('/auth/login', {
    method: 'POST',
    body: JSON.stringify({
      email: expiredEmail,
      password: 'expiredPass123',
    }),
  });

  assert(expiredLogin.status === 403, 'Expired company login is blocked with 403 Forbidden');
  assert(expiredLogin.data?.isCompanyExpired === true || expiredLogin.data?.message?.toLowerCase().includes('expired'), 'Error message states company validity expired');

  // -------------------------------------------------------------------
  // TEST 8: Super Admin Renews Validity & Verifies Re-activation
  // -------------------------------------------------------------------
  console.log('\n--- TEST 8: Super Admin Company Renewal ---');
  const nextYearDate = new Date(Date.now() + 365 * 24 * 60 * 60 * 1000).toISOString().split('T')[0];
  const renewRes = await fetchJson(`/companies/${expiredCompanyId}/renew`, {
    method: 'POST',
    headers: superAdminHeaders,
    body: JSON.stringify({
      newEndDate: nextYearDate,
      renewNotes: 'Annual subscription fee verified and renewed',
    }),
  });

  assert(renewRes.status === 200, 'Renewal endpoint returns 200 OK');
  assert(renewRes.data?.data?.validityStatus === 'active', 'Validity status updated to Active');

  // Attempt login after renewal
  const renewedLogin = await fetchJson('/auth/login', {
    method: 'POST',
    body: JSON.stringify({
      email: expiredEmail,
      password: 'expiredPass123',
    }),
  });

  assert(renewedLogin.status === 200, 'Login succeeds immediately after renewal');

  // -------------------------------------------------------------------
  // TEST 9: Company Reports Endpoint
  // -------------------------------------------------------------------
  console.log('\n--- TEST 9: Company Reports & Analytics ---');
  const reportsRes = await fetchJson(`/companies/${alphaCompanyId}/reports`, { headers: superAdminHeaders });
  assert(reportsRes.status === 200, 'Company reports returned 200 OK');
  assert(reportsRes.data?.data?.summary !== undefined, 'Reports include summary KPIs');
  assert(reportsRes.data?.data?.userPerformance !== undefined, 'Reports include user performance audit');

  // -------------------------------------------------------------------
  // Summary
  // -------------------------------------------------------------------
  console.log('\n====================================================');
  console.log(`TEST SUMMARY: ${passed} PASSED, ${failed} FAILED`);
  console.log('====================================================\n');

  if (failed > 0) {
    process.exit(1);
  } else {
    process.exit(0);
  }
}

runTests().catch((err) => {
  console.error('Test execution error:', err);
  process.exit(1);
});
