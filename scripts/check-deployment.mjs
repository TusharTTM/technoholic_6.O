#!/usr/bin/env node
/**
 * Check which registration database an Apps Script deployment actually uses.
 *
 * The cutover to another Google account is verified with the API's own
 * read-only "status" action, which reports the spreadsheet it writes to and
 * the Google account that runs the deployment. Nothing is written and no
 * student data is read.
 *
 *   node scripts/check-deployment.mjs <exec-url>
 *   node scripts/check-deployment.mjs            # uses WEB_APP_URL from the site config
 *
 * Exit code 0 means the deployment talks to the organisers' database in the
 * right account; 1 means it does not, and the site must not be pointed at it.
 */
import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');

/** The one live registration database and the account that owns it. */
const EXPECTED_SPREADSHEET_ID = '1_abSi2wf46QK5CVKIgc9iM4hI29Ysf9DT5mDrLS9kpI';
const EXPECTED_ACCOUNT = 'mandharetushar338@gmail.com';

async function configuredUrl() {
  const source = await readFile(join(ROOT, 'public', 'google-sheets-config.js'), 'utf8');
  const match = source.match(/WEB_APP_URL:\s*'([^']+)'/);
  return match ? match[1] : '';
}

const url = process.argv[2] || (await configuredUrl());
if (!url) {
  console.error('No deployment URL given, and WEB_APP_URL in public/google-sheets-config.js is blank.');
  console.error('Usage: node scripts/check-deployment.mjs <exec-url>');
  process.exit(1);
}

if (!/\/exec(\?|$)/.test(url)) {
  console.error(`That does not look like a web app deployment URL (it must end in /exec): ${url}`);
  process.exit(1);
}

let payload;
try {
  const response = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ action: 'status' }),
  });
  payload = await response.json();
} catch (err) {
  console.error(`Could not reach the deployment: ${err.message}`);
  console.error(`  ${url}`);
  process.exit(1);
}

if (!payload || payload.ok !== true || !payload.result) {
  console.error('The deployment did not answer the status check:');
  console.error(JSON.stringify(payload, null, 2));
  console.error('\nIf it says "Unknown request.", this deployment runs an older version of the');
  console.error('API without the status action. Redeploy the current google-apps-script/Code.gs.');
  process.exit(1);
}

const { spreadsheetId, spreadsheetTitle, account, registrations, counts, reachable, problem, configuredSpreadsheetId, anomalies } = payload.result;
console.log(`deployment  ${url}`);
console.log(`spreadsheet ${spreadsheetId || '(none reachable)'}`);
console.log(`title       ${spreadsheetTitle || '(none reachable)'}`);
console.log(`account     ${account || '(not reported)'}`);
console.log(`confirmed   ${registrations}`);
for (const [event, count] of Object.entries(counts || {})) console.log(`  ${event.padEnd(14)} ${count}`);
// The Registration_ID prefix rule: a Confirmed row whose ID does not match its
// events (T for a participant, V for a visitor). The hourly sheet check fixes
// these; they are shown here so an organiser can see that one is pending.
for (const anomaly of anomalies || []) console.log(`prefix      ! ${anomaly}`);
if ((anomalies || []).length) console.log('            the hourly sheet check (checkRegistrationIds) will reissue these IDs');

const problems = [];
if (reachable === false) {
  console.error('\nThis deployment cannot reach the registration database:');
  if (problem) console.error(`  ${problem}`);
  if (configuredSpreadsheetId) console.error(`  It is configured for spreadsheet ${configuredSpreadsheetId}.`);
  problems.push('the registration database is not reachable from this deployment');
}
if (spreadsheetId && spreadsheetId !== EXPECTED_SPREADSHEET_ID) {
  problems.push(`it writes to spreadsheet ${spreadsheetId}, expected ${EXPECTED_SPREADSHEET_ID}`);
}
if (account && account !== EXPECTED_ACCOUNT) {
  problems.push(`it runs as ${account || '(unknown account)'}, expected ${EXPECTED_ACCOUNT}`);
}

if (problems.length) {
  console.error('\nThis deployment is not the live registration database:');
  for (const problem of problems) console.error(`  - ${problem}`);
  console.error('Do not point the site at it. See DEPLOY_REGISTRATION_API.md.');
  process.exit(1);
}

console.log(`\nOK: this deployment writes to the registration database owned by ${EXPECTED_ACCOUNT}.`);
