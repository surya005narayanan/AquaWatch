const assert = require('assert');

const BASE_URL = 'http://localhost:5000/api';

async function request(endpoint, options = {}) {
  const res = await fetch(`${BASE_URL}${endpoint}`, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      ...options.headers,
    },
  });
  const data = await res.json().catch(() => ({}));
  return { status: res.status, data };
}

async function runTestSuite() {
  console.log('====================================================');
  console.log('🧪 RUNNING AQUAWATCH COMPREHENSIVE TEST SUITE');
  console.log('====================================================\n');

  let testsPassed = 0;
  let testsTotal = 0;

  async function test(name, fn) {
    testsTotal++;
    process.stdout.write(`TEST ${testsTotal}: ${name}... `);
    try {
      await fn();
      testsPassed++;
      console.log('✅ PASSED');
    } catch (err) {
      console.log('❌ FAILED: ' + err.message);
      console.error(err);
    }
  }

  let adminToken = '';
  let citizenToken = '';
  let workerToken = '';
  let testReportId = '';
  let clientUuid = 'rep-test-' + Date.now();

  // Test 1: Health Check
  await test('Health check returns online and healthy PostgreSQL DB', async () => {
    const res = await request('/health');
    assert.strictEqual(res.status, 200);
    assert.strictEqual(res.data.status, 'online');
    assert.strictEqual(res.data.database.status, 'healthy');
  });

  // Test 2: Authentication & RBAC
  await test('Authentication: Admin, Worker, and Citizen logins succeed with proper roles', async () => {
    const adminRes = await request('/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email: 'admin@aquawatch.org', password: 'admin123' }),
    });
    assert.strictEqual(adminRes.status, 200);
    assert.strictEqual(adminRes.data.user.role, 'ADMINISTRATOR');
    adminToken = adminRes.data.token;

    const workerRes = await request('/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email: 'worker1@aquawatch.org', password: 'worker123' }),
    });
    assert.strictEqual(workerRes.status, 200);
    assert.strictEqual(workerRes.data.user.role, 'MAINTENANCE');
    workerToken = workerRes.data.token;

    const citizenRes = await request('/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email: 'citizen@aquawatch.org', password: 'citizen123' }),
    });
    assert.strictEqual(citizenRes.status, 200);
    assert.strictEqual(citizenRes.data.user.role, 'CITIZEN');
    citizenToken = citizenRes.data.token;
  });

  // Test 3: Normal Online Reporting (TEST 1 from requirements)
  await test('Normal Online Reporting: Creates report and persists to PostgreSQL', async () => {
    const payload = {
      clientReportId: clientUuid,
      category: 'Pipe Leakage',
      description: 'Major leak observed spraying from sidewalk joint near central plaza.',
      latitude: 12.9720,
      longitude: 77.5950,
      manualLocation: 'Central Plaza Block B',
      observedAt: new Date().toISOString(),
    };

    const res = await request('/reports', {
      method: 'POST',
      headers: { Authorization: `Bearer ${citizenToken}` },
      body: JSON.stringify(payload),
    });

    assert.strictEqual(res.status, 201);
    assert.strictEqual(res.data.success, true);
    assert.strictEqual(res.data.isDuplicateSubmission, false);
    assert.strictEqual(res.data.report.category, 'Pipe Leakage');
    testReportId = res.data.report.id;
  });

  // Test 4: Duplicate Submission Prevention (TEST 4 from requirements)
  await test('Duplicate Submission Prevention: Idempotency key prevents duplicate records', async () => {
    const repeatPayload = {
      clientReportId: clientUuid, // exact same client report ID
      category: 'Pipe Leakage',
      description: 'Major leak observed spraying from sidewalk joint near central plaza.',
      latitude: 12.9720,
      longitude: 77.5950,
      manualLocation: 'Central Plaza Block B',
    };

    const res = await request('/reports', {
      method: 'POST',
      headers: { Authorization: `Bearer ${citizenToken}` },
      body: JSON.stringify(repeatPayload),
    });

    assert.strictEqual(res.status, 200);
    assert.strictEqual(res.data.isDuplicateSubmission, true);
    assert.strictEqual(res.data.report.id, testReportId);
  });

  // Test 5: Duplicate Report Detection Assistance (TEST 5 from requirements)
  await test('Duplicate Report Detection: Flags geographically proximate similar reports', async () => {
    const nearDuplicatePayload = {
      clientReportId: 'rep-near-dup-' + Date.now(),
      category: 'Pipe Leakage',
      description: 'Water leaking heavily from sidewalk pipe joint near central plaza B.',
      latitude: 12.9721, // approx 12 meters from previous report
      longitude: 77.5951,
      manualLocation: 'Central Plaza near Block B entrance',
    };

    const res = await request('/reports', {
      method: 'POST',
      headers: { Authorization: `Bearer ${citizenToken}` },
      body: JSON.stringify(nearDuplicatePayload),
    });

    assert.strictEqual(res.status, 201);
    assert.strictEqual(res.data.success, true);
    assert.ok(res.data.duplicateFlagsCount >= 1, 'Should flag at least 1 suspected duplicate');
  });

  // Test 6: Administrator Workflow (TEST 6 from requirements)
  await test('Administrator Workflow: Submitted -> Under Review -> Verified -> Assigned -> In Progress -> Resolved', async () => {
    // 1. Move to Under Review
    const r1 = await request(`/reports/${testReportId}/status`, {
      method: 'PATCH',
      headers: { Authorization: `Bearer ${adminToken}` },
      body: JSON.stringify({ newStatus: 'UNDER_REVIEW', remarks: 'Supervisor dispatched to assess line diameter.' }),
    });
    assert.strictEqual(r1.status, 200);
    assert.strictEqual(r1.data.report.status, 'UNDER_REVIEW');

    // 2. Verify
    const r2 = await request(`/reports/${testReportId}/status`, {
      method: 'PATCH',
      headers: { Authorization: `Bearer ${adminToken}` },
      body: JSON.stringify({ newStatus: 'VERIFIED', remarks: 'Verified high pressure municipal line.' }),
    });
    assert.strictEqual(r2.status, 200);
    assert.strictEqual(r2.data.report.status, 'VERIFIED');

    // 3. Assign to Worker
    const workersRes = await request('/auth/workers', {
      headers: { Authorization: `Bearer ${adminToken}` },
    });
    const worker = workersRes.data.workers[0];
    assert.ok(worker, 'Must have at least one worker');

    const r3 = await request(`/reports/${testReportId}/assign`, {
      method: 'PATCH',
      headers: { Authorization: `Bearer ${adminToken}` },
      body: JSON.stringify({ assignedToId: worker.id, remarks: `Dispatched ${worker.name}` }),
    });
    assert.strictEqual(r3.status, 200);
    assert.strictEqual(r3.data.report.status, 'ASSIGNED');
    assert.strictEqual(r3.data.report.assignedToId, worker.id);

    // 4. In Progress
    const r4 = await request(`/reports/${testReportId}/status`, {
      method: 'PATCH',
      headers: { Authorization: `Bearer ${workerToken}` },
      body: JSON.stringify({ newStatus: 'IN_PROGRESS', remarks: 'Excavation initiated at pavement curb.' }),
    });
    assert.strictEqual(r4.status, 200);
    assert.strictEqual(r4.data.report.status, 'IN_PROGRESS');

    // 5. Resolved
    const r5 = await request(`/reports/${testReportId}/status`, {
      method: 'PATCH',
      headers: { Authorization: `Bearer ${workerToken}` },
      body: JSON.stringify({ newStatus: 'RESOLVED', remarks: 'Main clamped with ductile iron sleeve, pressure steady.' }),
    });
    assert.strictEqual(r5.status, 200);
    assert.strictEqual(r5.data.report.status, 'RESOLVED');

    // Verify complete history timeline is retained
    const detailRes = await request(`/reports/${testReportId}`, {
      headers: { Authorization: `Bearer ${adminToken}` },
    });
    assert.strictEqual(detailRes.status, 200);
    assert.ok(detailRes.data.report.history.length >= 5, 'Must retain all status history entries');
  });

  // Test 7: Rejection validation
  await test('Administrator Workflow: Rejection requires mandatory reason', async () => {
    // Attempt rejection without remarks
    const failRes = await request(`/reports/${testReportId}/status`, {
      method: 'PATCH',
      headers: { Authorization: `Bearer ${adminToken}` },
      body: JSON.stringify({ newStatus: 'REJECTED', remarks: '' }),
    });
    assert.strictEqual(failRes.status, 400);
    assert.strictEqual(failRes.data.success, false);
  });

  // Test 8: Public Community Map privacy
  await test('Public Community Map: Provides coordinates without leaking reporter private email/phone', async () => {
    const mapRes = await request('/reports/public-map');
    assert.strictEqual(mapRes.status, 200);
    assert.ok(Array.isArray(mapRes.data.reports));
    assert.ok(mapRes.data.reports.length > 0);

    // Verify privacy: no user phone or user email in public map response
    const first = mapRes.data.reports[0];
    assert.strictEqual(first.user, undefined);
  });

  // Test 9: Analytics & Telemetry calculations
  await test('Analytics: Calculates genuine metrics from actual database records', async () => {
    const anRes = await request('/analytics', {
      headers: { Authorization: `Bearer ${adminToken}` },
    });
    assert.strictEqual(anRes.status, 200);
    assert.ok(anRes.data.analytics.totalReports >= 10);
    assert.ok(anRes.data.analytics.statusCounts.RESOLVED >= 1);
    assert.ok(anRes.data.analytics.syncTelemetry.SUCCESS >= 1);
    assert.ok(anRes.data.analytics.syncTelemetry.IDEMPOTENT_IGNORED >= 1);
  });

  console.log('\n====================================================');
  console.log(`🎉 TEST SUMMARY: ${testsPassed} of ${testsTotal} tests passed successfully!`);
  console.log('====================================================\n');

  if (testsPassed !== testsTotal) {
    process.exit(1);
  }
}

runTestSuite().catch((e) => {
  console.error(e);
  process.exit(1);
});
