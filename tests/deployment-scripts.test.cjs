const { test } = require('node:test');
const assert = require('node:assert/strict');
const { spawn } = require('node:child_process');
const { createServer } = require('node:http');

/**
 * The deployment scripts talk to a real Apps Script deployment over HTTP.
 * These tests run them against a mock that answers like the API does, so the
 * failure paths are covered without a deployment and without touching the
 * live registration database.
 */

const SPREADSHEET_ID = '1_abSi2wf46QK5CVKIgc9iM4hI29Ysf9DT5mDrLS9kpI';
const ACCOUNT = 'mandharetushar338@gmail.com';

/** Answers like the registration API, with the behaviour a test asks for. */
function startServer(behaviour) {
  const server = createServer((req, res) => {
    let body = '';
    req.on('data', chunk => { body += chunk; });
    req.on('end', () => {
      const payload = JSON.parse(body || '{}');
      const answer = behaviour(payload);
      res.writeHead(200, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify(answer));
    });
  });
  return new Promise(resolve => {
    server.listen(0, '127.0.0.1', () => resolve({ server, url: `http://127.0.0.1:${server.address().port}/exec` }));
  });
}

/** Runs a script and resolves with its exit code and output. */
function run(script, args = []) {
  return new Promise(resolve => {
    const child = spawn('node', [script, ...args]);
    let output = '';
    child.stdout.on('data', d => { output += d; });
    child.stderr.on('data', d => { output += d; });
    child.on('close', code => resolve({ code, output }));
  });
}

const reachableStatus = {
  spreadsheetId: SPREADSHEET_ID,
  spreadsheetTitle: 'Technoholic 6.0 — Registrations',
  configuredSpreadsheetId: SPREADSHEET_ID,
  account: ACCOUNT,
  registrations: 8,
  counts: { 'Devibes AI': 4, 'Prompt4Planet': 1, 'EcoHype': 2, 'Project Expo': 2 },
  reachable: true,
  problem: '',
};

test('the checker passes for a deployment that serves the live database', async () => {
  const { server, url } = await startServer(() => ({ ok: true, result: reachableStatus }));
  try {
    const { code, output } = await run('scripts/check-deployment.mjs', [url]);
    assert.equal(code, 0, output);
    assert.match(output, /OK: this deployment writes to the registration database/);
    assert.match(output, new RegExp(ACCOUNT));
  } finally {
    server.close();
  }
});

test('the checker fails and explains a deployment that cannot reach the database', async () => {
  const { server, url } = await startServer(() => ({
    ok: true,
    result: {
      spreadsheetId: '', spreadsheetTitle: '', configuredSpreadsheetId: SPREADSHEET_ID,
      account: ACCOUNT, registrations: 0, counts: {}, reachable: false,
      problem: 'The registration spreadsheet X could not be opened by the account running this deployment (a@b.com): no access.',
    },
  }));
  try {
    const { code, output } = await run('scripts/check-deployment.mjs', [url]);
    assert.equal(code, 1, output);
    assert.match(output, /cannot reach the registration database/);
    assert.match(output, /could not be opened by the account running this deployment/);
    assert.match(output, /Do not point the site at it/);
  } finally {
    server.close();
  }
});

test('the checker fails a deployment that runs as the wrong account', async () => {
  const { server, url } = await startServer(() => ({
    ok: true,
    result: { ...reachableStatus, account: 'kbp.technoholic@gmail.com' },
  }));
  try {
    const { code, output } = await run('scripts/check-deployment.mjs', [url]);
    assert.equal(code, 1, output);
    assert.match(output, /it runs as kbp\.technoholic@gmail\.com/);
  } finally {
    server.close();
  }
});

test('the checker fails a deployment that writes to another spreadsheet', async () => {
  const { server, url } = await startServer(() => ({
    ok: true,
    result: { ...reachableStatus, spreadsheetId: 'someOtherSheetId' },
  }));
  try {
    const { code, output } = await run('scripts/check-deployment.mjs', [url]);
    assert.equal(code, 1, output);
    assert.match(output, /it writes to spreadsheet someOtherSheetId/);
  } finally {
    server.close();
  }
});

test('the checker explains an older deployment without the status action', async () => {
  const { server, url } = await startServer(() => ({ ok: false, error: 'Unknown request.' }));
  try {
    const { code, output } = await run('scripts/check-deployment.mjs', [url]);
    assert.equal(code, 1, output);
    assert.match(output, /older version of the\s+API without the status action/);
  } finally {
    server.close();
  }
});

test('the smoke test fails a deployment that cannot reach the database', async () => {
  const { server, url } = await startServer(() => ({
    ok: true,
    result: { ...reachableStatus, spreadsheetId: '', reachable: false, problem: 'the sheet is not reachable' },
  }));
  try {
    const { code, output } = await run('scripts/smoke-test.mjs', [url]);
    assert.equal(code, 1, output);
    assert.match(output, /cannot reach the database/);
    assert.ok(!/registered/.test(output), 'nothing is written to an unreachable database');
  } finally {
    server.close();
  }
});

test('the smoke test fails a deployment that refuses the registration', async () => {
  const { server, url } = await startServer(payload => {
    if (payload.action === 'status') return { ok: true, result: reachableStatus };
    return { ok: false, error: 'Devibes AI is full.' };
  });
  try {
    const { code, output } = await run('scripts/smoke-test.mjs', [url]);
    assert.equal(code, 1, output);
    assert.match(output, /the registration was refused: Devibes AI is full/);
  } finally {
    server.close();
  }
});

test('the smoke test still writes on a deployment without the status action', async () => {
  // The deployment that is live right now runs the older code, which has no
  // status action. It must still be possible to prove that it writes.
  const { server, url } = await startServer(payload => {
    if (payload.action === 'status') return { ok: false, error: 'Unknown request.' };
    if (payload.action === 'register') return { ok: true, result: { registrationId: 'T9', events: [{ event: 'Devibes AI', id: 'D9' }] } };
    return { ok: false, error: 'Unknown request.' };
  });
  try {
    const { code, output } = await run('scripts/smoke-test.mjs', [url]);
    assert.equal(code, 0, output);
    assert.match(output, /no status action/);
    assert.match(output, /registered  smoke-test@technoholic\.invalid -> T9, Devibes AI D9/);
  } finally {
    server.close();
  }
});

test('the smoke test reads back and cancels on a deployment without the status action', async () => {
  const state = { cancelled: false };
  const { server, url } = await startServer(payload => {
    if (payload.action === 'status') return { ok: false, error: 'Unknown request.' };
    if (payload.action === 'lookup') {
      if (state.cancelled) return { ok: false, error: 'Registration not found. Please check your access code.' };
      return { ok: true, result: { email: 'smoke-test@technoholic.invalid' } };
    }
    if (payload.action === 'cancel') { state.cancelled = true; return { ok: true, result: { cancelled: true } }; }
    return { ok: false, error: 'Unknown request.' };
  });
  try {
    const { code, output } = await run('scripts/smoke-test.mjs', [url, 'a'.repeat(64)]);
    assert.equal(code, 0, output);
    assert.match(output, /looked up/);
    assert.match(output, /cancelled/);
  } finally {
    server.close();
  }
});

test('the smoke test refuses a deployment whose status action fails for another reason', async () => {
  const { server, url } = await startServer(() => ({ ok: false, error: 'Something went wrong.' }));
  try {
    const { code, output } = await run('scripts/smoke-test.mjs', [url]);
    assert.equal(code, 1, output);
    assert.match(output, /the status action did not answer/);
  } finally {
    server.close();
  }
});

test('the smoke test does not register a second time when it is given an access code', async () => {
  // The access code belongs to the row an earlier run created, so the run
  // that finishes the test must not try to register the same student again.
  const calls = [];
  const state = { cancelled: false };
  const { server, url } = await startServer(payload => {
    calls.push(payload.action);
    if (payload.action === 'status') return { ok: true, result: reachableStatus };
    if (payload.action === 'register') return { ok: true, result: { registrationId: 'T9', events: [{ event: 'Devibes AI', id: 'D9' }] } };
    if (payload.action === 'lookup') {
      if (state.cancelled) return { ok: false, error: 'Registration not found. Please check your access code.' };
      return { ok: true, result: { email: 'smoke-test@technoholic.invalid' } };
    }
    if (payload.action === 'cancel') { state.cancelled = true; return { ok: true, result: { cancelled: true } }; }
    return { ok: false, error: 'Unknown request.' };
  });
  try {
    const { code, output } = await run('scripts/smoke-test.mjs', [url, 'a'.repeat(64)]);
    assert.equal(code, 0, output);
    assert.equal(calls.filter(action => action === 'register').length, 0, 'no second registration');
    assert.match(output, /looked up/);
    assert.match(output, /cancelled/);
  } finally {
    server.close();
  }
});

test('the smoke test writes and counts against a working deployment', async () => {
  const state = { registrations: 8 };
  const { server, url } = await startServer(payload => {
    if (payload.action === 'status') return { ok: true, result: { ...reachableStatus, registrations: state.registrations } };
    if (payload.action === 'register') {
      state.registrations += 1;
      return { ok: true, result: { registrationId: 'T9', events: [{ event: 'Devibes AI', id: 'D9' }] } };
    }
    return { ok: false, error: 'Unknown request.' };
  });
  try {
    const { code, output } = await run('scripts/smoke-test.mjs', [url]);
    assert.equal(code, 0, output);
    assert.match(output, /registered  smoke-test@technoholic\.invalid -> T9, Devibes AI D9/);
    assert.match(output, /the sheet now holds 9 confirmed registrations/);
  } finally {
    server.close();
  }
});

test('the smoke test reads back and cancels against a working deployment', async () => {
  const state = { cancelled: false };
  const { server, url } = await startServer(payload => {
    if (payload.action === 'status') return { ok: true, result: reachableStatus };
    if (payload.action === 'lookup') {
      if (state.cancelled) return { ok: false, error: 'Registration not found. Please check your access code.' };
      return { ok: true, result: { email: 'smoke-test@technoholic.invalid' } };
    }
    if (payload.action === 'cancel') { state.cancelled = true; return { ok: true, result: { cancelled: true } }; }
    return { ok: false, error: 'Unknown request.' };
  });
  try {
    const { code, output } = await run('scripts/smoke-test.mjs', [url, 'a'.repeat(64)]);
    assert.equal(code, 0, output);
    assert.match(output, /looked up/);
    assert.match(output, /cancelled/);
  } finally {
    server.close();
  }
});

test('the smoke test fails when a cancelled entry still reads back', async () => {
  const state = { registrations: 8 };
  const { server, url } = await startServer(payload => {
    if (payload.action === 'status') return { ok: true, result: { ...reachableStatus, registrations: state.registrations } };
    if (payload.action === 'register') {
      state.registrations += 1;
      return { ok: true, result: { registrationId: 'T9', events: [{ event: 'Devibes AI', id: 'D9' }] } };
    }
    if (payload.action === 'cancel') return { ok: true, result: { cancelled: true } };
    return { ok: true, result: { email: 'smoke-test@technoholic.invalid' } };
  });
  try {
    const { code, output } = await run('scripts/smoke-test.mjs', [url, 'a'.repeat(64)]);
    assert.equal(code, 1, output);
    assert.match(output, /still active after cancelling/);
  } finally {
    server.close();
  }
});
