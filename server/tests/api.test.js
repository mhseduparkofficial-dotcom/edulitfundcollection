import test from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import { createApp } from '../app.js';

function startTestServer() {
  const { app, db } = createApp({ dbPath: ':memory:' });
  return new Promise((resolve) => {
    const server = http.createServer(app);
    server.listen(0, '127.0.0.1', () => {
      const addr = server.address();
      resolve({
        baseUrl: `http://127.0.0.1:${addr.port}`,
        db,
        close: () =>
          new Promise((res) => {
            server.close(() => {
              db.close();
              res();
            });
          }),
      });
    });
  });
}

async function apiFetch(baseUrl, path, { method = 'GET', body, cookie } = {}) {
  const headers = {};
  if (body !== undefined) headers['Content-Type'] = 'application/json';
  if (cookie) headers['Cookie'] = cookie;

  const res = await fetch(`${baseUrl}${path}`, {
    method,
    headers,
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });

  const setCookie = res.headers.get('set-cookie');
  const nextCookie = setCookie ? setCookie.split(';')[0] : null;
  const contentType = res.headers.get('content-type') || '';
  const data = contentType.includes('application/json')
    ? await res.json()
    : await res.text();

  return { status: res.status, headers: res.headers, data, nextCookie };
}

test('Edulit Admin Portal end-to-end API flow', async () => {
  const srv = await startTestServer();
  try {
    // 1. Health & unauthenticated checks
    const health = await apiFetch(srv.baseUrl, '/api/health');
    assert.equal(health.status, 200);
    assert.equal(health.data.ok, true);

    const unauth = await apiFetch(srv.baseUrl, '/api/dashboard');
    assert.equal(unauth.status, 401);

    // 2. First-run Admin setup
    const status0 = await apiFetch(srv.baseUrl, '/api/auth/status');
    assert.equal(status0.data.needsSetup, true);
    assert.equal(status0.data.user, null);

    const setup = await apiFetch(srv.baseUrl, '/api/auth/setup', {
      method: 'POST',
      body: {
        username: 'edulitadmin',
        displayName: 'Edulit Treasurer',
        password: 'secret123',
      },
    });
    assert.equal(setup.status, 201);
    assert.equal(setup.data.user.username, 'edulitadmin');
    assert.ok(setup.nextCookie);
    let cookie = setup.nextCookie;

    // Duplicate setup blocked
    const dupSetup = await apiFetch(srv.baseUrl, '/api/auth/setup', {
      method: 'POST',
      body: { username: 'other', password: 'secret123' },
    });
    assert.equal(dupSetup.status, 409);

    // Logout & Login
    await apiFetch(srv.baseUrl, '/api/auth/logout', { method: 'POST', cookie });
    const afterLogout = await apiFetch(srv.baseUrl, '/api/dashboard', { cookie });
    assert.equal(afterLogout.status, 401);

    const badLogin = await apiFetch(srv.baseUrl, '/api/auth/login', {
      method: 'POST',
      body: { username: 'edulitadmin', password: 'wrong' },
    });
    assert.equal(badLogin.status, 401);

    const goodLogin = await apiFetch(srv.baseUrl, '/api/auth/login', {
      method: 'POST',
      body: { username: 'edulitadmin', password: 'secret123' },
    });
    assert.equal(goodLogin.status, 200);
    cookie = goodLogin.nextCookie;

    // 2b. Verify default 7 Batches & 5 Teams are preloaded, and batch target can be updated
    const initBatches = await apiFetch(srv.baseUrl, '/api/batches', { cookie });
    assert.deepEqual(
      initBatches.data.batches.map((b) => b.name),
      ['Batch 1', 'Batch 2', 'Batch 3', 'Batch 4', 'Batch 5', 'Batch 6', 'Batch 7']
    );
    const initTeams = await apiFetch(srv.baseUrl, '/api/teams', { cookie });
    const teamNames = initTeams.data.teams.map((t) => t.name).sort();
    assert.deepEqual(teamNames, ['Bulqain', 'Juvain', 'Qazween', "Ru'yan", "Sha'ran"]);

    const patchBatch = await apiFetch(
      srv.baseUrl,
      `/api/batches/${initBatches.data.batches[0].id}`,
      {
        method: 'PATCH',
        cookie,
        body: { targetAmount: 750 },
      }
    );
    assert.equal(patchBatch.status, 200);
    assert.equal(patchBatch.data.batch.target_amount, 750);

    // Student in Batch 2 (no target set yet) should have target_amount = 0 until Batch 2 target is fixed
    const tempStud = await apiFetch(srv.baseUrl, '/api/students', {
      method: 'POST',
      cookie,
      body: {
        name: 'Temp Batch2 Check',
        batchId: initBatches.data.batches[1].id,
        teamId: initTeams.data.teams[0].id,
      },
    });
    assert.equal(tempStud.status, 201);
    assert.equal(tempStud.data.student.target_amount, 0);

    await apiFetch(srv.baseUrl, `/api/batches/${initBatches.data.batches[1].id}`, {
      method: 'PATCH',
      cookie,
      body: { targetAmount: 450 },
    });
    const refreshedStud = await apiFetch(srv.baseUrl, '/api/students', { cookie });
    const checked = refreshedStud.data.students.find(
      (s) => s.id === tempStud.data.student.id
    );
    assert.equal(checked.target_amount, 450);
    await apiFetch(srv.baseUrl, `/api/students/${tempStud.data.student.id}`, {
      method: 'DELETE',
      cookie,
    });
    await apiFetch(srv.baseUrl, `/api/batches/${initBatches.data.batches[1].id}`, {
      method: 'PATCH',
      cookie,
      body: { targetAmount: null },
    });

    // 3. Create Batches, Teams, and Students (including Bulk Import)
    const b1 = await apiFetch(srv.baseUrl, '/api/batches', {
      method: 'POST',
      cookie,
      body: { name: '2024-27', targetAmount: 500 },
    });
    assert.equal(b1.status, 201);

    const t1 = await apiFetch(srv.baseUrl, '/api/teams', {
      method: 'POST',
      cookie,
      body: { name: 'Orators', color: '#1D4ED8', leaderName: 'Aarav' },
    });
    assert.equal(t1.status, 201);

    const imp = await apiFetch(srv.baseUrl, '/api/students/import', {
      method: 'POST',
      cookie,
      body: {
        rows: [
          { rollNo: 'ED-01', name: 'Aarav', batch: '2024-27', team: 'Orators' },
          { rollNo: 'ED-02', name: 'Meera', batch: '2023-26', team: 'Scribes', targetAmount: 600 },
          { rollNo: 'ED-03', name: 'Karthik', batch: '2024-27', team: 'Orators' },
        ],
      },
    });
    assert.equal(imp.status, 200);
    assert.equal(imp.data.inserted, 3);
    assert.equal(imp.data.errors.length, 0);

    // Batch deletion blocked when students are assigned
    const delBatchBlocked = await apiFetch(
      srv.baseUrl,
      `/api/batches/${b1.data.batch.id}`,
      { method: 'DELETE', cookie }
    );
    assert.equal(delBatchBlocked.status, 409);

    const studentsRes = await apiFetch(srv.baseUrl, '/api/students', { cookie });
    assert.equal(studentsRes.data.students.length, 3);
    const aarav = studentsRes.data.students.find((s) => s.roll_no === 'ED-01');
    const meera = studentsRes.data.students.find((s) => s.roll_no === 'ED-02');
    const karthik = studentsRes.data.students.find((s) => s.roll_no === 'ED-03');
    assert.equal(aarav.status, 'UNPAID');
    assert.equal(meera.target_amount, 600);

    // 4. Record Cash and UPI payments
    const pay1 = await apiFetch(srv.baseUrl, '/api/transactions', {
      method: 'POST',
      cookie,
      body: {
        studentId: aarav.id,
        amount: 300,
        paymentMode: 'CASH',
        notes: 'First installment',
      },
    });
    assert.equal(pay1.status, 201);
    assert.equal(pay1.data.student.status, 'PARTIAL');
    assert.equal(pay1.data.student.balance, 200);

    const pay2 = await apiFetch(srv.baseUrl, '/api/transactions', {
      method: 'POST',
      cookie,
      body: {
        studentId: aarav.id,
        amount: 200,
        paymentMode: 'UPI',
        upiRef: 'UTR123456',
      },
    });
    assert.equal(pay2.status, 201);
    assert.equal(pay2.data.student.status, 'PAID');
    assert.equal(pay2.data.student.cash_paid, 300);
    assert.equal(pay2.data.student.upi_paid, 200);
    assert.equal(pay2.data.student.balance, 0);

    const pay3 = await apiFetch(srv.baseUrl, '/api/transactions', {
      method: 'POST',
      cookie,
      body: {
        studentId: meera.id,
        amount: 700,
        paymentMode: 'UPI',
        upiRef: 'UTR999999',
      },
    });
    assert.equal(pay3.status, 201);
    assert.equal(pay3.data.student.status, 'PAID');

    // Karthik stays UNPAID (0)

    // 5. Log Expenses (Cash & UPI)
    const exp1 = await apiFetch(srv.baseUrl, '/api/expenses', {
      method: 'POST',
      cookie,
      body: {
        title: 'Stage Banner',
        category: 'Decor & Printing',
        amount: 150,
        paymentMode: 'CASH',
        paidTo: 'PrintShop',
      },
    });
    assert.equal(exp1.status, 201);

    const exp2 = await apiFetch(srv.baseUrl, '/api/expenses', {
      method: 'POST',
      cookie,
      body: {
        title: 'Sound System',
        category: 'Stage & Sound',
        amount: 400,
        paymentMode: 'UPI',
        paidTo: 'Alpha Audio',
        upiRef: 'UTR555',
      },
    });
    assert.equal(exp2.status, 201);

    // 6. Verify Dashboard KPIs & Net Treasury Arithmetic
    const dash = await apiFetch(srv.baseUrl, '/api/dashboard', { cookie });
    assert.equal(dash.status, 200);
    // Collected: 300 Cash + (200 + 700) UPI = 1200
    assert.equal(dash.data.kpis.cashCollected, 300);
    assert.equal(dash.data.kpis.upiCollected, 900);
    assert.equal(dash.data.kpis.totalCollected, 1200);
    // Expenses: 150 Cash + 400 UPI = 550
    assert.equal(dash.data.kpis.cashSpent, 150);
    assert.equal(dash.data.kpis.upiSpent, 400);
    assert.equal(dash.data.kpis.totalExpenses, 550);
    // Net Balances: CashInHand = 150, UPI = 500, Total = 650
    assert.equal(dash.data.kpis.cashInHand, 150);
    assert.equal(dash.data.kpis.upiBalance, 500);
    assert.equal(dash.data.kpis.netBalance, 650);
    assert.deepEqual(dash.data.kpis.studentCounts, {
      total: 3,
      paid: 2,
      partial: 0,
      unpaid: 1,
    });

    // 7. Individual Reports: Top-to-Bottom vs Bottom-to-Top
    const topDown = await apiFetch(
      srv.baseUrl,
      '/api/reports/individual?order=desc',
      { cookie }
    );
    assert.deepEqual(
      topDown.data.students.map((s) => s.name),
      ['Meera', 'Aarav', 'Karthik']
    );
    assert.deepEqual(
      topDown.data.students.map((s) => s.rank),
      [1, 2, 3]
    );

    const bottomUp = await apiFetch(
      srv.baseUrl,
      '/api/reports/individual?order=asc',
      { cookie }
    );
    assert.deepEqual(
      bottomUp.data.students.map((s) => s.name),
      ['Karthik', 'Aarav', 'Meera']
    );

    // 8. CSV and XLSX Exports
    const csvRes = await apiFetch(
      srv.baseUrl,
      '/api/reports/individual?order=desc&format=csv',
      { cookie }
    );
    assert.equal(csvRes.status, 200);
    assert.ok(csvRes.headers.get('content-type').includes('text/csv'));
    assert.ok(csvRes.data.includes('Meera'));

    const xlsxRes = await fetch(
      `${srv.baseUrl}/api/reports/batch?format=xlsx`,
      { headers: { Cookie: cookie } }
    );
    assert.equal(xlsxRes.status, 200);
    assert.ok(
      xlsxRes.headers
        .get('content-type')
        .includes('spreadsheetml.sheet')
    );
    const buf = await xlsxRes.arrayBuffer();
    assert.ok(buf.byteLength > 500);
    // 8b. Target Finished vs Target Not Finished Report
    const targetAll = await apiFetch(
      srv.baseUrl,
      '/api/reports/target-status?completion=ALL',
      { cookie }
    );
    assert.equal(targetAll.status, 200);
    assert.equal(targetAll.data.summary.finishedCount, 2);
    assert.equal(targetAll.data.summary.notFinishedCount, 1);
    assert.deepEqual(
      targetAll.data.finished.map((s) => s.name).sort(),
      ['Aarav', 'Meera']
    );
    assert.deepEqual(
      targetAll.data.notFinished.map((s) => s.name),
      ['Karthik']
    );

    const targetNotFinCsv = await apiFetch(
      srv.baseUrl,
      '/api/reports/target-status?completion=NOT_FINISHED&format=csv',
      { cookie }
    );
    assert.equal(targetNotFinCsv.status, 200);
    assert.ok(targetNotFinCsv.data.includes('Karthik'));
    assert.ok(!targetNotFinCsv.data.includes('Meera'));
  } finally {
    await srv.close();
  }
});
