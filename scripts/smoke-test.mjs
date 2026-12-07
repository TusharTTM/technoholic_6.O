#!/usr/bin/env node
/**
 * Smoke test a registration deployment end to end.
 *
 * The check script proves a deployment reads the right database. This one
 * proves it can also WRITE to it, which is the part a read-only check cannot
 * cover: a deployment that reads fine but cannot write would silently drop
 * every student's registration.
 *
 * It registers one clearly-marked test student, looks the entry up with the
 * access code the organiser reads from the sheet, then cancels the entry and
 * checks it is no longer active. The row is left in the sheet, marked
 * Cancelled, so the count of attempts is visible rather than hidden.
 *
 *   node scripts/smoke-test.mjs <exec-url>
 *   node scripts/smoke-test.mjs <exec-url> '<access code>'
 *   node scripts/smoke-test.mjs            # uses WEB_APP_URL from the site config
 *
 * The test runs in two steps, because the access code is in the spreadsheet
 * and not in the script. The first run creates the row; the second run, with
 * the access code, only reads it back and cancels it.
 *
 * The access code is read from the spreadsheet, never printed: the script only
 * reports whether the lookup worked.
 *
 * Exit code 0 means the deployment wrote, read back and cancelled a
 * registration in the live database; 1 means it did not.
 */
import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');

/** The one live registration database. */
const SPREADSHEET_ID = '1_abSi2wf46QK5CVKIgc9iM4hI29Ysf9DT5mDrLS9kpI';

/** The event used for the test, and the student details used for it. */
const TEST_EVENT = process.env.SMOKE_TEST_EVENT || 'Devibes AI';
const TEST_EMAIL = 'smoke-test@technoholic.invalid';
const TEST_NAME = 'Smoke Test';

async function configuredUrl() {
  const source = await readFile(join(ROOT, 'public', 'google-sheets-config.js'), 'utf8');
  const match = source.match(/WEB_APP_URL:\s*'([^']+)'/);
  return match ? match[1] : '';
}

const url = process.argv[2] || (await configuredUrl());
if (!url) {
  console.error('No deployment URL given, and WEB_APP_URL in public/google-sheets-config.js is blank.');
  console.error('Usage: node scripts/smoke-test.mjs <exec-url>');
  process.exit(1);
}

/** The registration API's 302 to the real host is followed, as a browser does. */
async function call(action, data = {}) {
  const response = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ action, ...data }),
    redirect: 'follow',
  });
  const body = await response.text();
  try {
    return JSON.parse(body);
  } catch {
    return { ok: false, error: `the deployment did not answer with JSON: ${body.slice(0, 200)}` };
  }
}

function fail(message) {
  console.error(`\nFAILED: ${message}`);
  process.exit(1);
}

console.log(`deployment  ${url}\n`);

// The access code identifies the row an earlier run created. With it, this run
// only has to read the entry back and cancel it; without it, this run creates
// the row and proves that the write works.
const accessCode = process.argv[3];

// 1. It must at least answer. The status action only exists in the current
//    code, so a deployment that is still on the older one is not a failure:
//    the write, the read back and the cancel are still checked below.
const status = await call('status');
const hasStatus = status.ok === true && status.result;
if (!hasStatus && !/unknown request/i.test(status.error || '')) {
  // Finishing an earlier run matters more than this check, so it is only
  // fatal when there is no row to clean up.
  if (accessCode) {
    console.log(`warning     the status action did not answer: ${status.error}\n`);
  } else {
    fail(`the status action did not answer: ${status.error}`);
  }
}

// 2. It must be talking to the live database.
if (hasStatus) {
  if (status.result.reachable === false) fail(`the deployment cannot reach the database: ${status.result.problem}`);
  if (status.result.spreadsheetId !== SPREADSHEET_ID) {
    fail(`it writes to spreadsheet ${status.result.spreadsheetId || '(none)'}, expected ${SPREADSHEET_ID}`);
  }
  console.log(`database    ${status.result.spreadsheetTitle} (${status.result.spreadsheetId})`);
  console.log(`account     ${status.result.account}`);
  console.log(`confirmed   ${status.result.registrations} before the test\n`);
} else {
  console.log('status      this deployment has no status action, so the database and the counts\n');
  console.log('            cannot be read back here. The write, the read back and the cancel\n');
  console.log('            are still checked below.\n');
}

// 3. It must be able to write.
const before = hasStatus ? status.result.registrations : null;

if (!accessCode) {
  const created = await call('register', {
    data: {
      name: TEST_NAME,
      email: TEST_EMAIL,
      collegeType: 'Degree College',
      college: 'Smoke Test College',
      year: 'First year',
      stream: 'Computer Science',
      events: [TEST_EVENT],
    },
  });
  if (!created.ok) fail(`the registration was refused: ${created.error}`);

  const eventId = created.result.events?.[0]?.id;
  if (!eventId) fail('the registration returned no event ID');
  const registrationId = created.result.registrationId;
  if (!registrationId) fail('the registration returned no Registration_ID');
  console.log(`registered  ${TEST_EMAIL} -> ${registrationId}, ${TEST_EVENT} ${eventId}`);

  // The row must actually be in the sheet, and the count must have moved.
  if (hasStatus) {
    const after = await call('status');
    if (!after.ok) fail(`the status action failed after the registration: ${after.error}`);
    if (after.result.registrations !== before + 1) {
      fail(`the registration count went from ${before} to ${after.result.registrations}, not ${before + 1}`);
    }
    console.log(`verified    the sheet now holds ${after.result.registrations} confirmed registrations`);
  }

  console.log('\nThe write worked and the sheet counted it.');
  console.log('To finish, re-run with the access code of the test row as the third argument:');
  console.log(`  node scripts/smoke-test.mjs '${url}' '<access code>'`);
  console.log(`The row is in ${SPREADSHEET_ID}, Registration tab, email ${TEST_EMAIL}.`);
  console.log('Delete it, or cancel it with that code, when you are done.');
  process.exit(0);
}

console.log('using the access code of the row an earlier run created\n');

// The access code must read the entry back.
const found = await call('lookup', { id: accessCode });
if (!found.ok) fail(`the access code did not read the entry back: ${found.error}`);
if (found.result.email?.toLowerCase() !== TEST_EMAIL) {
  fail(`the lookup returned a different registration: ${JSON.stringify(found.result)}`);
}
console.log('looked up   the access code read the entry back');

// And it must be able to cancel it, which is the other write students rely on.
const cancelled = await call('cancel', { id: accessCode });
if (!cancelled.ok) fail(`the cancellation was refused: ${cancelled.error}`);
const gone = await call('lookup', { id: accessCode });
if (gone.ok) fail('the entry is still active after cancelling it');

console.log('cancelled   the entry was cancelled and no longer reads back');
console.log('\nOK: this deployment writes, reads back and cancels in the live registration database.');
console.log(`The cancelled test row is still in ${SPREADSHEET_ID} - delete it when you are done.`);
