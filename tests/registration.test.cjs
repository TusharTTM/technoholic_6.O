const { test } = require('node:test');
const assert = require('node:assert/strict');
const vm = require('node:vm');
const fs = require('node:fs');
const crypto = require('node:crypto');

/* The API source under test. It can be pointed at another copy — the
 * comment-free one the organisers paste into Apps Script, for instance — so the
 * same suite proves both behave the same way. */
const CODE_PATH = process.env.CODE_PATH || 'google-apps-script/Code.gs';

/* Minimal in-memory SpreadsheetApp matching the API Code.gs relies on. */
function setup(options = {}) {
  class Sheet {
    constructor(rows) { this.rows = rows; }
    getLastRow() { return this.rows.length; }
    getLastColumn() { return Math.max(...this.rows.map(r => r.length)); }
    deleteColumns(start, count) { this.rows.forEach(row => row.splice(start - 1, count)); }
    insertColumnAfter(after) { this.rows.forEach(row => row.splice(after, 0, '')); }
    moveColumns(range, destinationIndex) {
      const source = range.getColumn() - 1;
      const count = range.getNumColumns();
      this.rows.forEach(row => {
        const moved = row.splice(source, count);
        row.splice(destinationIndex - 1, 0, ...moved);
      });
    }
    getMaxRows() { return Math.max(1000, this.rows.length); }
    getRange(row, col, height = 1, width = 1) {
      const self = this;
      return {
        getColumn() { return col; },
        getNumColumns() { return width; },
        getValues() {
          return Array.from({ length: height }, (_, i) => Array.from({ length: width }, (_, j) => self.rows[row - 1 + i]?.[col - 1 + j] ?? ''));
        },
        getValue() { return this.getValues()[0][0]; },
        setValues(values) {
          for (let i = 0; i < height; i += 1) {
            self.rows[row - 1 + i] ||= [];
            for (let j = 0; j < width; j += 1) self.rows[row - 1 + i][col - 1 + j] = values[i][j];
          }
          return this;
        },
        setValue(value) { return this.setValues([[value]]); },
      };
    }
  }
  const ctx = {
    ContentService: { MimeType: { JSON: 'JSON' }, createTextOutput: str => ({ setMimeType() { return JSON.parse(str); } }) },
    Utilities: { getUuid: crypto.randomUUID },
    SpreadsheetApp: {
      // The API opens the live sheet by ID. It must never ask for "the active
      // spreadsheet": the organisers' account holds several sheets, so a bound
      // script could write into the wrong database. Calling it is a bug, and
      // these tests fail if the API ever tries.
      getActiveSpreadsheet: () => {
        throw Error('getActiveSpreadsheet must not be called: it can return the wrong spreadsheet');
      },
      openById: () => {
        if (options.canOpen === false) throw Error('no access');
        return {
          getId: () => ctx.SPREADSHEET_ID,
          getName: () => 'Technoholic 6.0 — Registrations',
          getSheetByName: n => sheets[n],
          insertSheet: n => {
            sheets[n] = new Sheet([Array.from(ctx.HEADERS[n] || [])]);
            return sheets[n];
          },
        };
      },
      flush() {},
    },
    Session: {
      // The account the deployment runs as, and the caller (empty for a
      // student hitting the public web app).
      getEffectiveUser: () => ({ getEmail: () => options.account || 'mandharetushar338@gmail.com' }),
      getActiveUser: () => ({ getEmail: () => options.activeUser || '' }),
    },
    LockService: { getScriptLock: () => ({ waitLock() {}, hasLock() { return true }, releaseLock() {} }) },
    ScriptApp: {
      triggers: [],
      getProjectTriggers() { return this.triggers; },
      deleteTrigger(trigger) { this.triggers = this.triggers.filter(t => t !== trigger); },
      newTrigger(handler) {
        const trigger = { handler, hours: null, getHandlerFunction() { return handler; } };
        this.triggers.push(trigger);
        return { timeBased() { return { everyHours(h) { trigger.hours = h; return { create() { return trigger; } }; } }; } };
      },
    },
    console,
  };
  vm.createContext(ctx);
  vm.runInContext(fs.readFileSync(CODE_PATH, 'utf8'), ctx);
  const sheets = {};
  for (const name of Object.keys(ctx.HEADERS)) sheets[name] = new Sheet([Array.from(ctx.HEADERS[name])]);
  if (options.events !== false) {
    for (const name of ctx.EVENT_SHEETS) {
      const eventPrefix = { 'Devibes AI': 'D', Prompt4Planet: 'P', EcoHype: 'E', 'Project Expo': 'H' }[name];
      sheets.Events.rows.push([eventPrefix, name, 'Open to students', 'Open', '', options.deadline || '2099-12-31T23:59:59Z']);
    }
  }
  if (options.events === false) delete sheets.Events;
  const post = (action, data = {}) => ctx.doPost({ postData: { contents: JSON.stringify({ action, ...data }) } });
  return { ctx, sheets, post };
}

const person = (extra = {}) => ({
  name: 'Alice Smith', email: 'alice@example.com', contactNumber: '+91 98765 43210',
  collegeType: 'Degree College', college: 'Royal College of Science & Commerce', ...extra,
});

test('one registration writes the master row and one row per selected event', () => {
  const { post, sheets } = setup();
  const response = post('register', { data: person({ events: ['Devibes AI', 'EcoHype'] }) });
  assert.equal(response.ok, true);
  const { events } = response.result;
  assert.equal('accessCode' in response.result, false, 'nothing secret is returned to the browser');
  assert.deepEqual(Array.from(events, e => [e.event, e.id]), [['Devibes AI', 'D1'], ['EcoHype', 'E1']]);

  const master = sheets.Registration.rows[1];
  // Registration_ID is the student's own short ID: a participant counts up
  // from T1, and a visitor from V1. There is no private access code.
  assert.equal(master[0], 'T1');
  assert.equal(master[2], '919876543210');
  assert.equal(master[3], 'alice@example.com');
  assert.equal(master[4], 'Degree College');
  assert.equal(master[6], 'D1');
  assert.equal(master[7], '');
  assert.equal(master[8], 'E1');
  assert.equal(master[10], 'No');
  assert.equal(master[12], 'Confirmed');

  assert.equal(sheets['Devibes AI'].rows.length, 2);
  assert.equal(sheets['Devibes AI'].rows[1][1], 'T1', 'the event tab keys its row by Registration_ID');
  assert.equal(sheets['Devibes AI'].rows[1][3], '919876543210');
  assert.equal(sheets.EcoHype.rows[1][0], 'E1');
  assert.equal(sheets.Events.rows.find(row => row[1] === 'Devibes AI')[4], 1, 'event counts use the compact Events schema');
  assert.equal(sheets.Prompt4Planet.rows.length, 1, 'an unselected event gets no row');
  assert.equal(master.length, 14, 'the sheet excludes class and department and includes contact number');
  assert.equal(master[0], 'T1', 'a competition participant gets a T ID');
});

test('each event keeps its own independent counter', () => {
  const { post } = setup();
  const a = post('register', { data: person({ events: ['Devibes AI', 'Prompt4Planet', 'EcoHype'] }) }).result;
  const b = post('register', { data: person({ email: 'bob@example.com', contactNumber: '90000 11111', events: ['Devibes AI', 'EcoHype'] }) }).result;
  const ids = result => Object.fromEntries(result.events.map(e => [e.event, e.id]));
  assert.deepEqual(ids(a), { 'Devibes AI': 'D1', Prompt4Planet: 'P1', EcoHype: 'E1' });
  assert.deepEqual(ids(b), { 'Devibes AI': 'D2', EcoHype: 'E2' });
});

test('a visitor gets a V ID from V1 and no event row', () => {
  const { post, sheets } = setup();
  const result = post('register', { data: person({ events: [] }) }).result;
  assert.deepEqual(Array.from(result.events), []);
  assert.equal(result.attendingOnly, true);
  assert.equal(result.registrationId, 'V1', 'a visitor is the first V ID');
  assert.equal(sheets.Registration.rows[1][0], 'V1');
  assert.equal(sheets.Registration.rows[1][10], 'Yes');
  for (const name of ['Devibes AI', 'Prompt4Planet', 'EcoHype', 'Project Expo']) assert.equal(sheets[name].rows.length, 1);

  // The V series counts up on its own.
  const second = post('register', { data: person({ email: 'bob@example.com', contactNumber: '90000 11111', events: [] }) }).result;
  assert.equal(second.registrationId, 'V2');
});

test('visitors count from V1 and participants from T1 without consuming each other', () => {
  const { post, sheets } = setup();
  assert.equal(post('register', { data: person({ events: [] }) }).result.registrationId, 'V1');
  assert.equal(post('register', { data: person({ email: 'p@example.com', contactNumber: '90000 22222', events: ['Devibes AI'] }) }).result.registrationId, 'T1');
  assert.equal(post('register', { data: person({ email: 'v@example.com', contactNumber: '90000 33333', events: [] }) }).result.registrationId, 'V2');
  assert.equal(post('register', { data: person({ email: 'q@example.com', contactNumber: '90000 44444', events: ['EcoHype'] }) }).result.registrationId, 'T2');
  assert.deepEqual(
    sheets.Registration.rows.slice(1).map(row => row[0]),
    ['V1', 'T1', 'V2', 'T2'],
  );
});

test('Project Expo stores the team in its own tab with an H id', () => {
  const { post, sheets } = setup();
  const result = post('register', {
    data: person({ events: ['Project Expo'], expo: { head: 'Alice Smith', project: 'Solar tracker', members: ['Alice Smith', 'Bob Jones'] } }),
  }).result;
  assert.deepEqual(Array.from(result.events), [{ event: 'Project Expo', id: 'H1' }]);
  const row = sheets['Project Expo'].rows[1];
  assert.equal(row[0], 'H1');
  assert.equal(row[2], 'Alice Smith');
  assert.equal(row[3], '919876543210');
  assert.equal(row[7], 'Solar tracker');
  assert.equal(row[8], 2);
  assert.equal(row[9], 'Alice Smith');
  assert.equal(row[10], 'Bob Jones');
});

test('a non-head cannot register a Project Expo team', () => {
  const { post, sheets } = setup();
  const response = post('register', {
    data: person({ events: ['Project Expo'], expo: { head: 'Bob Jones', project: 'Solar tracker', members: ['Bob Jones', 'Cara Lee'] } }),
  });
  assert.equal(response.ok, false);
  assert.match(response.error, /Only the Team Head can register/);
  assert.equal(sheets['Project Expo'].rows.length, 1, 'no Expo row is written');
});

test('college type, events and team size are validated', () => {
  const { post } = setup();
  assert.match(post('register', { data: person({ collegeType: 'School', events: ['EcoHype'] }) }).error, /pick a college from the list/);
  assert.equal(post('register', { data: person({ collegeType: 'Other College', events: ['EcoHype'] }) }).ok, true);
  assert.match(post('register', { data: person({ events: ['Rocketry'] }) }).error, /listed event/);
  assert.match(post('register', { data: person({ events: [] , email: 'bad' }) }).error, /valid email/);
  assert.match(post('register', { data: person({ contactNumber: 'not a phone', events: ['EcoHype'] }) }).error, /valid contact number/);
  assert.match(post('register', { data: person({ contactNumber: '', events: ['EcoHype'] }) }).error, /contact number/);
  const tooBig = post('register', {
    data: person({ events: ['Project Expo'], expo: { head: 'Alice Smith', project: 'X', members: ['Alice Smith', 'B', 'C', 'D', 'E'] } }),
  });
  assert.match(tooBig.error, /maximum of 4 members/);
  const notHead = post('register', {
    data: person({ events: ['Project Expo'], expo: { head: false, project: 'X', members: ['Alice Smith'] } }),
  });
  assert.match(notHead.error, /Team Head/);
});

test('an unlisted college is accepted exactly as entered and typed as Other College', () => {
  const { post, sheets } = setup();
  const result = post('register', { data: person({ college: 'Some Other College, Thane', collegeType: 'Other College', events: ['EcoHype'] }) });
  assert.equal(result.ok, true);
  assert.equal(sheets.Registration.rows[1][5], 'Some Other College, Thane');
  assert.equal(sheets.Registration.rows[1][4], 'Other College');
});

test('matching name, email and college cannot register twice, even for different events', () => {
  const { post, sheets } = setup();
  assert.equal(post('register', { data: person({ events: ['EcoHype'] }) }).ok, true);
  assert.match(post('register', { data: person({ name: ' ALICE SMITH ', email: 'ALICE@EXAMPLE.COM', college: 'royal college of science & commerce', events: ['Devibes AI'] }) }).error, /already exists/);
  assert.equal(post('register', { data: person({ name: 'Another Person', contactNumber: '90000 22222', events: ['EcoHype'] }) }).ok, true);
  assert.equal(sheets.Registration.rows.length, 3);
});

test('a second registration with the same phone number is refused and points to the email update flow', () => {
  const { post, sheets } = setup();
  assert.equal(post('register', { data: person({ events: ['Devibes AI'] }) }).ok, true);
  const again = post('register', { data: person({ email: 'second@example.com', contactNumber: '9876543210', events: ['Project Expo'], expo: { head: 'Alice Smith', project: 'P', members: ['Alice Smith'] } }) });
  assert.equal(again.ok, false);
  assert.match(again.error, /contact number already exists/);
  assert.match(again.error, /email address you used the first time/);
  assert.match(again.error, /update your existing registration/);
  assert.equal(sheets.Registration.rows.length, 2);
});

test('checkPhone answers only yes or no, ignores formatting and ignores cancelled registrations', () => {
  const { post } = setup();
  const id = post('register', { data: person({ events: ['Devibes AI'] }) }).result.registrationId;
  assert.deepEqual(JSON.parse(JSON.stringify(post('checkPhone', { phone: '98765 43210' }).result)), { exists: true });
  assert.deepEqual(JSON.parse(JSON.stringify(post('checkPhone', { phone: '+91 98765-43210' }).result)), { exists: true });
  assert.deepEqual(JSON.parse(JSON.stringify(post('checkPhone', { phone: '90000 11111' }).result)), { exists: false });
  assert.equal(post('checkPhone', { phone: 'abc' }).ok, false);
  post('cancel', { id });
  assert.deepEqual(JSON.parse(JSON.stringify(post('checkPhone', { phone: '9876543210' }).result)), { exists: false });
});

test('a cancelled registration frees its phone number', () => {
  const { post } = setup();
  const first = post('register', { data: person({ events: ['Devibes AI'] }) }).result.registrationId;
  assert.equal(post('cancel', { id: first }).ok, true);
  assert.equal(post('register', { data: person({ email: 'new@example.com', events: ['Devibes AI'] }) }).ok, true);
});

test('an update cannot move a registration onto another active phone number', () => {
  const { post } = setup();
  post('register', { data: person({ events: ['Devibes AI'] }) });
  const other = post('register', { data: person({ name: 'Bob', email: 'bob@example.com', contactNumber: '90000 22222', events: ['Devibes AI'] }) }).result.registrationId;
  const blocked = post('update', { id: other, data: { contactNumber: '+91 98765 43210' } });
  assert.equal(blocked.ok, false);
  assert.match(blocked.error, /already uses this contact number/);
  assert.equal(post('update', { id: other, data: { contactNumber: '90000 33333' } }).ok, true);
});

test('attending-only duplicates are rejected', () => {
  const { post } = setup();
  assert.equal(post('register', { data: person({ events: [] }) }).ok, true);
  assert.match(post('register', { data: person({ events: [] }) }).error, /already exists/);
});

test('lookup, update and cancel by Registration_ID work across all tabs', async () => {
  const { post, sheets } = setup();
  post('register', { data: person({ events: ['Devibes AI', 'Project Expo'], expo: { head: 'Alice Smith', project: 'Old name', members: ['Alice Smith'] } }) });
  const registrationId = sheets.Registration.rows[1][0];
  assert.equal(registrationId, 'T1');

  const found = post('lookup', { id: registrationId }).result;
  assert.equal(found.name, 'Alice Smith');
  assert.equal(found.contactNumber, '919876543210');
  assert.equal(found.collegeType, 'Degree College');
  assert.deepEqual(Array.from(found.events, e => e.event), ['Devibes AI', 'Project Expo']);
  assert.equal(found.expo.project, 'Old name');

  const updated = post('update', { id: registrationId, data: { contactNumber: '+91 90000 11111', college: 'Updated College', expo: { head: 'Alice Smith', project: 'New name', members: ['Alice Smith', 'Bob'] } } }).result;
  assert.equal(updated.college, 'Updated College');
  assert.equal(updated.contactNumber, '919000011111');
  assert.equal(sheets.Registration.rows[1][2], '919000011111');
  assert.equal(sheets['Devibes AI'].rows[1][3], '919000011111');
  assert.equal(sheets['Project Expo'].rows[1][3], '919000011111');
  assert.equal(sheets['Devibes AI'].rows[1][6], 'Updated College');
  assert.equal(sheets['Project Expo'].rows[1][7], 'New name');
  assert.equal(sheets['Project Expo'].rows[1][8], 2);

  // Event IDs must never change on update, and a participant who still has an
  // event keeps the same Registration_ID.
  assert.equal(sheets.Registration.rows[1][6], 'D1');
  assert.equal(sheets.Registration.rows[1][0], 'T1', 'a participant with an event keeps the T ID');

  assert.equal(post('cancel', { id: registrationId }).ok, true);
  assert.equal(post('lookup', { id: registrationId }).result.status, 'Cancelled');
  assert.equal(sheets['Devibes AI'].rows[1][8], 'Cancelled');
  assert.equal(sheets['Project Expo'].rows[1][14], 'Cancelled');
  assert.equal(post('lookup', { id: 'nope' }).ok, false);
});

test('event updates append new IDs, cancel removed entries, and preserve every event ID', () => {
  const { post, sheets } = setup();
  const created = post('register', { data: person({ events: ['EcoHype'] }) }).result;
  assert.equal(created.registrationId, 'T1');
  assert.deepEqual(Array.from(created.events, event => [event.event, event.id]), [['EcoHype', 'E1']]);

  const added = post('update', { id: 'T1', data: { events: ['EcoHype', 'Devibes AI'] } }).result;
  assert.equal(added.registrationId, 'T1');
  assert.deepEqual(Array.from(added.events, event => [event.event, event.id]), [['Devibes AI', 'D1'], ['EcoHype', 'E1']]);
  assert.equal(sheets.Registration.rows[1][0], 'T1');
  assert.equal(sheets.Registration.rows[1][6], 'D1');
  assert.equal(sheets.Registration.rows[1][8], 'E1');

  const removed = post('update', { id: 'T1', data: { events: ['Devibes AI'] } }).result;
  assert.deepEqual(Array.from(removed.events, event => [event.event, event.id]), [['Devibes AI', 'D1']]);
  assert.equal(removed.registrationId, 'T1', 'still a participant, so the T ID stays');
  assert.equal(sheets.Registration.rows[1][0], 'T1');
  assert.equal(sheets.Registration.rows[1][6], 'D1');
  assert.equal(sheets.Registration.rows[1][8], '');
  assert.equal(sheets.EcoHype.rows[1][8], 'Cancelled');

  const readded = post('update', { id: 'T1', data: { events: ['Devibes AI', 'EcoHype'] } }).result;
  assert.deepEqual(Array.from(readded.events, event => [event.event, event.id]), [['Devibes AI', 'D1'], ['EcoHype', 'E2']]);
  assert.equal(sheets.Registration.rows[1][0], 'T1');
  assert.equal(sheets.Registration.rows[1][6], 'D1');
  assert.equal(sheets.Registration.rows[1][8], 'E2');
  assert.equal(sheets.EcoHype.rows[2][0], 'E2');
  assert.equal(sheets.Events.rows[3][4], 1);
});

test('removing the last event reissues a V ID, updates every tab, and retires the T ID for good', () => {
  const { post, sheets } = setup();
  const created = post('register', { data: person({ events: ['EcoHype'] }) }).result;
  assert.equal(created.registrationId, 'T1');
  const visitor = post('update', { id: 'T1', data: { events: [] } }).result;
  assert.equal(visitor.registrationId, 'V1', 'no events left, so the ID comes from the V series');
  assert.equal(visitor.attendingOnly, true);
  assert.equal(sheets.Registration.rows[1][0], 'V1');
  assert.equal(sheets.Registration.rows[1][8], '', 'the cancelled event column is cleared');
  assert.equal(sheets.Registration.rows[1][10], 'Yes');
  assert.equal(sheets.EcoHype.rows[1][1], 'V1', 'the cancelled event row carries the current Registration_ID');
  assert.equal(sheets.EcoHype.rows[1][8], 'Cancelled');
  assert.deepEqual(Array.from(sheets['Retired IDs'].rows.slice(1), r => [r[0], r[1]]), [['T1', 'V1']]);

  // The old ID is retired, not recycled: the next participant is T2, never T1.
  const next = post('register', { data: person({ email: 'bob@example.com', contactNumber: '90000 11111', events: ['Devibes AI'] }) }).result;
  assert.equal(next.registrationId, 'T2');
  // And the old T1 still resolves to the person's current record.
  const lookupOld = post('lookup', { id: 'T1' }).result;
  assert.equal(lookupOld.registrationId, 'V1');
  assert.equal(lookupOld.previousRegistrationId, 'T1');
});

test('adding a first event reissues a T ID from the next free number and retires the V ID', () => {
  const { post, sheets } = setup();
  const a = post('register', { data: person({ events: [] }) }).result;
  const b = post('register', { data: person({ email: 'bob@example.com', contactNumber: '90000 11111', events: [] }) }).result;
  assert.equal(a.registrationId, 'V1');
  assert.equal(b.registrationId, 'V2');

  const participant = post('update', { id: 'V1', data: { events: ['Devibes AI'] } }).result;
  assert.equal(participant.registrationId, 'T1');
  assert.equal(sheets.Registration.rows[1][0], 'T1');
  assert.equal(sheets.Registration.rows[1][6], 'D1');
  assert.equal(sheets.Registration.rows[1][10], 'No');
  assert.equal(sheets['Devibes AI'].rows[1][1], 'T1');

  // A new visitor gets V3: V1 is retired and is never issued again.
  const visitor = post('register', { data: person({ email: 'cara@example.com', contactNumber: '90000 22222', events: [] }) }).result;
  assert.equal(visitor.registrationId, 'V3');
});

test('an ID keeps its prefix when a participant swaps one event for another', () => {
  const { post, sheets } = setup();
  post('register', { data: person({ events: ['Devibes AI'] }) });
  const swapped = post('update', { id: 'T1', data: { events: ['EcoHype'] } }).result;
  assert.equal(swapped.registrationId, 'T1');
  assert.equal(sheets.Registration.rows[1][6], '');
  assert.equal(sheets.Registration.rows[1][8], 'E1');
  assert.equal(sheets['Devibes AI'].rows[1][8], 'Cancelled');
  assert.equal(sheets['Devibes AI'].rows[1][1], 'T1');
  assert.equal(sheets.EcoHype.rows[1][1], 'T1');
});

test('Project Expo IDs keep increasing when an event is removed and added again', () => {
  const { post, sheets } = setup();
  const expo = { head: 'Alice Smith', project: 'Solar tracker', members: ['Alice Smith'] };
  const created = post('register', { data: person({ events: ['Project Expo'], expo }) }).result;
  assert.deepEqual(Array.from(created.events, event => [event.event, event.id]), [['Project Expo', 'H1']]);

  const removed = post('update', { id: 'T1', data: { events: [] } }).result;
  assert.deepEqual(Array.from(removed.events), []);
  assert.equal(removed.registrationId, 'V1', 'no events left, so the ID switches to V');
  assert.equal(sheets.Registration.rows[1][0], 'V1');
  assert.equal(sheets.Registration.rows[1][9], '');
  assert.equal(sheets['Project Expo'].rows[1][14], 'Cancelled');
  assert.equal(sheets['Project Expo'].rows[1][1], 'V1');

  const readded = post('update', { id: 'V1', data: { events: ['Project Expo'], expo: { ...expo, project: 'Solar tracker v2' } } }).result;
  assert.deepEqual(Array.from(readded.events, event => [event.event, event.id]), [['Project Expo', 'H2']]);
  assert.equal(readded.registrationId, 'T2', 'the old T1 is retired, so this is the next T number');
  assert.equal(sheets.Registration.rows[1][0], 'T2');
  assert.equal(sheets.Registration.rows[1][9], 'H2');
  assert.equal(sheets['Project Expo'].rows[1][0], 'H1');
  assert.equal(sheets['Project Expo'].rows[1][1], 'T2', 'the cancelled team row follows the current Registration_ID');
  assert.equal(sheets['Project Expo'].rows[2][0], 'H2');
  assert.equal(sheets['Project Expo'].rows[2][1], 'T2');
});

test('a failed write leaves no row behind, consumes no ID, and never reports success', () => {
  const { sheets, post } = setup();
  const target = sheets.EcoHype;
  let writes = 0;
  const getRange = target.getRange.bind(target);
  // Fail the second write (the EcoHype row) while the master row still lands.
  target.getRange = (row, col, height, width) => {
    const range = getRange(row, col, height, width);
    if (row > 1) {
      const setValues = range.setValues.bind(range);
      range.setValues = values => {
        writes += 1;
        if (writes === 1) throw new Error('quota exceeded');
        return setValues(values);
      };
    }
    return range;
  };
  const response = post('register', { data: person({ events: ['EcoHype'] }) });
  assert.equal(response.ok, false);
  assert.match(response.error, /could not be completed/i);
  // The master row the attempt managed to write is cleared again: the sheet
  // holds no trace of the failed registration and no ID was issued for it.
  assert.deepEqual(sheets.Registration.rows.slice(1).filter(row => row.some(v => v !== '')), [], 'no registration row is left behind');
  assert.deepEqual(sheets.EcoHype.rows.slice(1).filter(row => row.some(v => v !== '')), [], 'no event row is left behind');
  assert.equal(sheets.Events.rows.find(row => row[1] === 'EcoHype')[4], 0);

  // The next confirmed registration is T1/E1: the failed attempt consumed nothing.
  const retry = post('register', { data: person({ events: ['EcoHype'] }) });
  assert.equal(retry.ok, true);
  assert.equal(retry.result.registrationId, 'T1');
  assert.equal(retry.result.events[0].id, 'E1');
});

test('a failed update is rolled back completely, including an ID switch', () => {
  const { sheets, post } = setup();
  post('register', { data: person({ events: ['EcoHype'] }) });
  const target = sheets.EcoHype;
  const getRange = target.getRange.bind(target);
  let failNext = false;
  target.getRange = (row, col, height, width) => {
    const range = getRange(row, col, height, width);
    if (row > 1) {
      const setValues = range.setValues.bind(range);
      range.setValues = values => {
        if (failNext) { failNext = false; throw new Error('quota exceeded'); }
        return setValues(values);
      };
    }
    return range;
  };
  failNext = true;
  const response = post('update', { id: 'T1', data: { events: [] } });
  assert.equal(response.ok, false);
  // Rolled back: still T1 with its EcoHype entry, no retired row, no V issued.
  assert.equal(sheets.Registration.rows[1][0], 'T1');
  assert.equal(sheets.Registration.rows[1][8], 'E1');
  assert.equal(sheets.EcoHype.rows[1][1], 'T1');
  assert.equal(sheets.EcoHype.rows[1][8], 'Confirmed');
  const retireRows = sheets['Retired IDs'] ? sheets['Retired IDs'].rows.slice(1) : [];
  assert.ok(retireRows.every(row => row.every(v => v === '')), 'no retired-ID row is kept from the failed attempt');
  const ok = post('update', { id: 'T1', data: { events: [] } }).result;
  assert.equal(ok.registrationId, 'V1');
});

test('the sheet check fixes a wrong prefix, retires the old ID and updates the organiser counts', () => {
  const { ctx, sheets, post } = setup();
  post('register', { data: person({ events: ['EcoHype'] }) }); // T1, E1
  post('register', { data: person({ email: 'bob@example.com', contactNumber: '90000 11111', events: [] }) }); // V1
  // Simulate the bug: a visitor's row gains an event ID by hand but keeps V1.
  sheets.Registration.rows[2][8] = 'E9';
  const check = ctx.checkRegistrationIds();
  assert.deepEqual(JSON.parse(JSON.stringify(check.reissued)), [{ from: 'V1', to: 'T2' }]);
  assert.equal(sheets.Registration.rows[2][0], 'T2');
  assert.equal(sheets.Registration.rows[2][8], 'E9');
  // V1 is retired: the next visitor is V2, not V1.
  const nextVisitor = post('register', { data: person({ email: 'cara@example.com', contactNumber: '90000 22222', events: [] }) }).result;
  assert.equal(nextVisitor.registrationId, 'V2', 'V1 is retired, so the next visitor is V2');
  // The organiser count for EcoHype now includes the fixed row.
  const check2 = ctx.checkRegistrationIds();
  assert.deepEqual(JSON.parse(JSON.stringify(check2.reissued)), []);
  assert.equal(sheets.Events.rows.find(row => row[1] === 'EcoHype')[4], 2);
});

test('the sheet check clears rows left Incomplete by older code and retires their IDs', () => {
  const { ctx, sheets, post } = setup();
  post('register', { data: person({ events: ['Devibes AI'] }) }); // T1, D1
  // An old incomplete row and its event row.
  sheets.Registration.rows.push(['T2', 'Old Attempt', '9000000000', 'old@example.com', 'Degree College', 'Some College', 'D2', '', '', '', 'No', 'today', 'Incomplete', 'today']);
  sheets['Devibes AI'].rows.push(['D2', 'T2', 'Old Attempt', '9000000000', 'old@example.com', 'Degree College', 'Some College', 'today', 'Incomplete', 'today']);
  const check = ctx.checkRegistrationIds();
  assert.equal(check.clearedRows, 1);
  assert.ok(sheets.Registration.rows[2].every(v => v === ''), 'the incomplete master row is cleared');
  assert.ok(sheets['Devibes AI'].rows[2].every(v => v === ''), 'the incomplete event row is cleared');
  // The event ID it held is retired, so the next Devibes entry is D3.
  const next = post('register', { data: person({ email: 'bob@example.com', contactNumber: '90000 11111', events: ['Devibes AI'] }) }).result;
  assert.equal(next.events[0].id, 'D3');
});

test('the hourly trigger runs the sheet check and replaces itself on reinstall', () => {
  const { ctx } = setup();
  ctx.installRegistrationIdTrigger();
  ctx.installRegistrationIdTrigger();
  const triggers = ctx.ScriptApp.getProjectTriggers();
  assert.equal(triggers.length, 1, 'installing twice leaves one trigger');
  assert.equal(triggers[0].getHandlerFunction(), 'checkRegistrationIds');
  assert.equal(triggers[0].hours, 1);
  assert.deepEqual(JSON.parse(JSON.stringify(ctx.removeRegistrationIdTrigger())), { removed: 1 });
  assert.equal(ctx.ScriptApp.getProjectTriggers().length, 0);
});

test('status reports a registration whose ID prefix does not match its events', () => {
  const { post, sheets } = setup();
  post('register', { data: person({ events: [] }) }); // V1, no events
  sheets.Registration.rows[1][6] = 'D1'; // hand-edited: now has an event but still a V ID
  const result = post('status').result;
  assert.deepEqual(Array.from(result.anomalies), ['Registration row 2: V1 should start with T']);
});

test('email lookup returns only active registration and per-event IDs, or an empty list', () => {
  const { post } = setup();
  const created = post('register', { data: person({ events: ['Devibes AI', 'Project Expo'], expo: { head: 'Alice Smith', project: 'Solar tracker', members: ['Alice Smith'] } }) });
  assert.equal(created.ok, true);
  const lookup = post('lookupEmail', { email: ' ALICE@example.com ' });
  assert.equal(lookup.ok, true);
  assert.deepEqual(Array.from(lookup.result.registrations, record => record.registrationId), ['T1']);
  assert.deepEqual(Array.from(lookup.result.registrations[0].events, entry => [entry.event, entry.id]), [['Devibes AI', 'D1'], ['Project Expo', 'H1']]);
  assert.deepEqual(Array.from(post('lookupEmail', { email: 'missing@example.com' }).result.registrations), []);
  assert.equal(post('lookupEmail', { email: 'bad' }).ok, false);
  post('cancel', { id: 'T1' });
  assert.deepEqual(Array.from(post('lookupEmail', { email: 'alice@example.com' }).result.registrations), [], 'cancelled registrations are not returned');
});

test('closed and expired organiser status blocks registration', () => {
  const closed = setup();
  closed.sheets.Events.rows.filter(row => row[1] === 'EcoHype')[0][3] = 'Closed';
  assert.match(closed.post('register', { data: person({ events: ['EcoHype'] }) }).error, /not currently available/);


  const expired = setup({ deadline: '2000-01-01T00:00:00Z' });
  assert.match(expired.post('register', { data: person({ events: ['EcoHype'] }) }).error, /closed/);
});

test('without an Events tab every listed event stays open', () => {
  const { post } = setup({ events: false });
  const response = post('register', { data: person({ events: ['Prompt4Planet'] }) });
  assert.equal(response.ok, true);
  assert.equal(response.result.events[0].id, 'P1');
});

test('the API needs exactly the five Registration tabs plus optional organisers tabs', () => {
  const { ctx } = setup();
  assert.deepEqual(Array.from(ctx.EVENT_SHEETS), ['Devibes AI', 'Prompt4Planet', 'EcoHype', 'Project Expo']);
  assert.equal(ctx.HEADERS.Registration[2], 'Contact_Number');
  assert.equal(ctx.HEADERS.Registration[6], 'Devibes_AI_ID');
  assert.equal(ctx.HEADERS.Registration[9], 'Project_Expo_ID');
  assert.equal(ctx.HEADERS.Registration.indexOf('Registration_ID'), 0);
  assert.equal(ctx.HEADERS.Registration.length, 14);
  assert.ok(!ctx.HEADERS.Registration.includes('Class_Year'));
  assert.ok(!ctx.HEADERS.Registration.includes('Department_Stream'));
  for (const name of ['Devibes AI', 'Prompt4Planet', 'EcoHype']) {
    assert.ok(!ctx.HEADERS[name].includes('Class_Year'));
    assert.ok(!ctx.HEADERS[name].includes('Department_Stream'));
  }
  for (const headers of Object.values(ctx.HEADERS)) {
    assert.ok(!headers.includes('Access_Code'), 'there is no private access code any more');
  }
  for (const name of ctx.EVENT_SHEETS) {
    assert.equal(ctx.HEADERS[name][1], 'Registration_ID', `${name} keys its rows by Registration_ID`);
  }
  // Every header is a plain, readable Title_Case name: no abbreviations, no
  // double underscore, no stray spaces.
  const headers = [];
  for (const name of Object.keys(ctx.HEADERS)) headers.push(...ctx.HEADERS[name]);
  for (const header of headers) {
    // Title_Case words joined by single underscores (Member_1_Name is allowed:
    // a number is not a capitalised word).
    assert.match(header, /^[A-Za-z][A-Za-z0-9]*(_[A-Za-z0-9]+)*$/, `${header} has a stray space or double underscore`);
    assert.doesNotMatch(header, /^[a-z]/, `${header} does not start at a capital letter`);
  }
  assert.equal(new Set(ctx.HEADERS.Registration).size, 14, 'no duplicate Registration headers');
  assert.equal(ctx.HEADERS.Registration[2], 'Contact_Number');
  assert.deepEqual(Array.from(ctx.HEADERS.Events), [
    'Event_ID', 'Event_Name', 'Eligibility', 'Registration_Status',
    'Current_Registrations', 'Registration_Deadline',
  ]);
  assert.ok(!ctx.HEADERS.Events.includes('Event_Description'));
  assert.ok(!ctx.HEADERS.Registration.some(header => /general/i.test(header)), 'no general registration ID column');
});

test('one-time sheet migration removes legacy class/department columns without disturbing IDs', () => {
  const { ctx, sheets } = setup();
  const legacyHeaders = {
    Registration: ['Registration_ID', 'Full_Name', 'Email_Address', 'College_Type', 'College_Name', 'Class_Year', 'Department_Stream', 'Devibes_AI_ID', 'Prompt4Planet_ID', 'EcoHype_ID', 'Project_Expo_ID', 'Attending_Only', 'Registration_Date', 'Registration_Status', 'Last_Updated'],
    'Devibes AI': ['Event_ID', 'Registration_ID', 'Full_Name', 'Email_Address', 'College_Type', 'College_Name', 'Class_Year', 'Department_Stream', 'Registration_Date', 'Registration_Status', 'Last_Updated'],
    Prompt4Planet: ['Event_ID', 'Registration_ID', 'Full_Name', 'Email_Address', 'College_Type', 'College_Name', 'Class_Year', 'Department_Stream', 'Registration_Date', 'Registration_Status', 'Last_Updated'],
    EcoHype: ['Event_ID', 'Registration_ID', 'Full_Name', 'Email_Address', 'College_Type', 'College_Name', 'Class_Year', 'Department_Stream', 'Registration_Date', 'Registration_Status', 'Last_Updated'],
  };
  sheets['Project Expo'].rows[0] = ctx.HEADERS['Project Expo'].filter(header => header !== 'Contact_Number').concat('Contact_Number');
  for (const [name, headers] of Object.entries(legacyHeaders)) {
    sheets[name].rows[0] = headers.slice();
    sheets[name].rows.push(name === 'Registration'
      ? ['T1', 'Alice', 'alice@example.com', 'Degree College', 'Royal College', 'Second year', 'CS', 'D1', '', '', '', 'No', 'today', 'Confirmed', 'today']
      : ['D1', 'T1', 'Alice', 'alice@example.com', 'Degree College', 'Royal College', 'Second year', 'CS', 'today', 'Confirmed', 'today']);
  }
  const migrated = Array.from(ctx.migrateLegacyStudentColumns());
  assert.deepEqual(migrated, ['Registration', 'Devibes AI', 'Prompt4Planet', 'EcoHype']);
  assert.deepEqual(Array.from(sheets.Registration.rows[0]), Array.from(ctx.HEADERS.Registration.filter(header => header !== 'Contact_Number')));
  assert.deepEqual(Array.from(sheets.Registration.rows[1].slice(5, 9)), ['D1', '', '', '']);
  assert.equal(sheets['Devibes AI'].rows[1][6], 'today');
  assert.equal(sheets['Devibes AI'].rows[1][7], 'Confirmed');
  const contactsAdded = Array.from(ctx.migrateContactNumberColumns());
  assert.deepEqual(contactsAdded, ['Registration', 'Devibes AI', 'Prompt4Planet', 'EcoHype', 'Project Expo']);
  for (const name of ['Registration', 'Devibes AI', 'Prompt4Planet', 'EcoHype', 'Project Expo']) {
    assert.deepEqual(Array.from(sheets[name].rows[0]), Array.from(ctx.HEADERS[name]));
  }
});

test('every event has its own letter for its ID', () => {
  const { ctx, post } = setup();
  assert.equal(ctx.ID_PREFIX['Devibes AI'], 'D');
  assert.equal(ctx.ID_PREFIX.Prompt4Planet, 'P');
  assert.equal(ctx.ID_PREFIX.EcoHype, 'E');
  assert.equal(ctx.ID_PREFIX['Project Expo'], 'H');
  assert.equal(ctx.VISITOR_PREFIX, 'V');
  assert.equal(ctx.PARTICIPANT_PREFIX, 'T');

  const result = post('register', {
    data: person({
      events: ['Devibes AI', 'Prompt4Planet', 'EcoHype', 'Project Expo'],
      expo: { head: 'Alice Smith', project: 'Solar tracker', members: ['Alice Smith'] },
    }),
  }).result;
  assert.deepEqual(
    Array.from(result.events, e => [e.event, e.id]),
    [['Devibes AI', 'D1'], ['Prompt4Planet', 'P1'], ['EcoHype', 'E1'], ['Project Expo', 'H1']],
  );
});

test('the API writes to the configured spreadsheet', () => {
  // The one live registration database, opened by ID. Whether the script was
  // opened from that sheet or is a standalone project, it lands here.
  const { ctx, post } = setup();
  assert.ok(ctx.SPREADSHEET_ID, 'a spreadsheet ID is configured');
  const result = post('register', { data: person({ events: ['Devibes AI'] }) });
  assert.equal(result.ok, true);
  assert.equal(result.result.events[0].id, 'D1');
});

test('a standalone project reaches the database through the configured spreadsheet ID', () => {
  // File -> New -> Project has no bound spreadsheet, so the API opens the
  // configured sheet by ID. This is what lets the API run from another account.
  const { ctx, post } = setup();
  assert.ok(ctx.SPREADSHEET_ID);
  const result = post('register', { data: person({ events: ['EcoHype'] }) });
  assert.equal(result.ok, true);
  assert.equal(result.result.events[0].id, 'E1');
});

test('the API never falls back to a bound spreadsheet', () => {
  // The organisers' account holds several spreadsheets: the live database, an
  // old duplicate, an old-schema copy and a scratch file. A deployment that
  // cannot open the live sheet by ID must fail rather than write into
  // whichever sheet it happens to be bound to. The harness throws if
  // getActiveSpreadsheet is ever called, so this assertion also proves the
  // fallback is gone.
  const { post } = setup({ canOpen: false });
  const response = post('register', { data: person({ events: ['Devibes AI'] }) });
  assert.equal(response.ok, false);
  assert.match(response.error, /not reachable/i);
});

test('an unreachable spreadsheet fails closed instead of writing anywhere', () => {
  // No access to the configured sheet: the API must refuse rather than
  // silently save to the wrong database.
  const { post } = setup({ canOpen: false });
  const response = post('register', { data: person({ events: ['Devibes AI'] }) });
  assert.equal(response.ok, false);
  assert.match(response.error, /not reachable/i);
});

test('the status action explains an unreachable database instead of failing obscurely', () => {
  // A deployment that cannot open the sheet must say which sheet it wanted,
  // which account it runs as, and that the sheet was not reachable. A raw
  // Google scope error tells the organiser nothing about what to change.
  const { ctx, post } = setup({ canOpen: false });
  const result = post('status').result;
  assert.equal(result.reachable, false);
  assert.equal(result.configuredSpreadsheetId, ctx.SPREADSHEET_ID);
  assert.equal(result.spreadsheetId, '');
  assert.equal(result.account, 'mandharetushar338@gmail.com');
  assert.match(result.problem, /could not be opened by the account running this deployment/);
  assert.match(result.problem, /Extensions -> Apps Script/);
  assert.ok(!/Required permissions/.test(result.problem), 'no raw Google scope error is shown');
});

test('the status action reports a reachable database', () => {
  const { post } = setup();
  const result = post('status').result;
  assert.equal(result.reachable, true);
  assert.equal(result.problem, '');
});

test('the database is the spreadsheet owned by the organisers account', () => {
  // The registration database lives in mandharetushar338@gmail.com. The ID is
  // checked here so a cutover to another sheet cannot pass unnoticed.
  const { ctx } = setup();
  assert.equal(ctx.SPREADSHEET_ID, '1_abSi2wf46QK5CVKIgc9iM4hI29Ysf9DT5mDrLS9kpI');
});

test('the status action reports the database and the account running it', () => {
  // How a cutover is verified: one request names the sheet the deployment
  // writes to and the Google account that runs it.
  const { ctx, post } = setup();
  const result = post('status').result;
  assert.equal(result.spreadsheetId, ctx.SPREADSHEET_ID);
  assert.equal(result.spreadsheetTitle, 'Technoholic 6.0 — Registrations');
  assert.equal(result.account, 'mandharetushar338@gmail.com');
  assert.equal(result.registrations, 0);
  assert.deepEqual(Object.keys(result.counts), ['Devibes AI', 'Prompt4Planet', 'EcoHype', 'Project Expo']);
  assert.deepEqual(Object.values(result.counts), [0, 0, 0, 0]);
});

test('the status action never leaks a student row or student details', () => {
  const { sheets, post } = setup();
  post('register', { data: person({ events: ['Devibes AI'] }) });
  const row = JSON.stringify(sheets.Registration.rows[1]);
  const result = post('status').result;
  const text = JSON.stringify(result);
  assert.ok(!text.includes(row), 'no registration row is ever sent to a browser');
  assert.ok(!text.includes('Alice Smith'), 'no student name is sent');
  assert.ok(!text.includes('alice@example.com'), 'no student email is sent');
  assert.equal(result.registrations, 1);
  assert.equal(result.counts['Devibes AI'], 1);
});

test('the script manifest asks for the spreadsheet scope it needs', () => {
  // A deployment whose manifest omits the spreadsheet scope fails with a bare
  // Google permission error, which reads like a broken sheet rather than a
  // missing permission. The manifest is checked in so the scope is declared
  // rather than inferred.
  const manifest = JSON.parse(fs.readFileSync('google-apps-script/appsscript.json', 'utf8'));
  assert.ok(
    manifest.oauthScopes.includes('https://www.googleapis.com/auth/spreadsheets'),
    'the spreadsheet scope is declared explicitly'
  );
  assert.equal(manifest.timeZone, 'Asia/Calcutta', 'the sheet timezone is kept');
  assert.ok(
    manifest.oauthScopes.includes('https://www.googleapis.com/auth/userinfo.email'),
    'the email scope is declared so status can report the running account'
  );
});
