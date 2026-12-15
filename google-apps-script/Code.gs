/**
 * TECHNOHOLIC 6.O registration API.
 *
 * Bind this script to the registration spreadsheet and deploy it as a web app
 * (execute as the owner, accessible to anyone). It uses five registration tabs
 * plus one optional organiser tab:
 *
 *   1. Registration    one row per person attending, whatever they registered for
 *   2. Devibes AI      one row per Devibes AI entry   (IDs D1, D2, ...)
 *   3. Prompt4Planet   one row per Prompt4Planet entry (IDs P1, P2, ...)
 *   4. EcoHype         one row per EcoHype entry       (IDs E1, E2, ...)
 *   5. Project Expo    one row per Project Expo team   (IDs H1, H2, ...)
 *   6. Events          optional, organiser-controlled event status and counts
 *
 * The database lives in the organisers' Google account
 * (mandharetushar338@gmail.com) and is opened by ID, so the same code serves it
 * from that account.
 *
 * Every ID is issued here, never by the chat:
 *
 *   - Registration_ID is the student's own short ID, one series per kind of
 *     student: V1, V2... for a visitor (no event) and T1, T2... for a
 *     competition participant (one or more events). The prefix always matches
 *     what the person is doing: if a confirmed student adds a first event or
 *     removes a last one, their Registration_ID is reissued from the other
 *     series and the old ID is retired for good;
 *   - each event tab counts its own IDs (D1, P1, E1, H1...). Event IDs are
 *     locked to the person once confirmed and never change or get reused.
 *
 * An ID is only ever issued for a write that is confirmed and verified: a
 * failed write is rolled back, so it consumes no ID and leaves no row. IDs
 * that have been issued are never given to another person; retired ones are
 * listed on the organiser "Retired IDs" tab.
 *
 * Every response is JSON: {ok:true, result:...} or {ok:false, error:'...'}.
 * Errors are written for students to read. There is no private access code:
 * the Registration_ID is printed to the student and is not a credential, so a
 * student who needs a change contacts the organisers, who make it here.
 */
var REGISTRATION = 'Registration', DEVIBES = 'Devibes AI', PROMPT = 'Prompt4Planet', ECOHYPE = 'EcoHype', EXPO = 'Project Expo';
var EVENT_SHEETS = [DEVIBES, PROMPT, ECOHYPE, EXPO];
var COLLEGE_TYPES = ['Degree College', 'Junior College'];

var HEADERS = {};
// Every header is one Title_Case word per underscore: no header carries a hint
// about who a person is or which list they came from. A visitor and a
// competition participant are both Registration_ID entries (V1, V2... and
// T1, T2... respectively).
HEADERS[REGISTRATION] = [
  'Registration_ID', 'Full_Name', 'Contact_Number', 'Email_Address', 'College_Type', 'College_Name',
  'Devibes_AI_ID', 'Prompt4Planet_ID', 'EcoHype_ID', 'Project_Expo_ID',
  'Attending_Only', 'Registration_Date', 'Registration_Status', 'Last_Updated'
];
// The event tabs key their rows by Registration_ID, the student's short T/V ID.
HEADERS[DEVIBES] = [
  'Event_ID', 'Registration_ID', 'Full_Name', 'Contact_Number', 'Email_Address', 'College_Type', 'College_Name',
  'Registration_Date', 'Registration_Status', 'Last_Updated'
];
HEADERS[PROMPT] = HEADERS[DEVIBES].slice();
HEADERS[ECOHYPE] = HEADERS[DEVIBES].slice();
HEADERS[EXPO] = [
  'Event_ID', 'Registration_ID', 'Team_Head_Name', 'Contact_Number', 'Email_Address', 'College_Type', 'College_Name', 'Project_Name',
  'Number_Of_Members', 'Member_1_Name', 'Member_2_Name', 'Member_3_Name', 'Member_4_Name',
  'Registration_Date', 'Registration_Status', 'Last_Updated'
];
// Organiser-controlled event status tab. Optional: without it every listed
// event is open, because the rulebooks are the only published schedule.
var EVENTS = 'Events';
HEADERS[EVENTS] = ['Event_ID', 'Event_Name', 'Eligibility', 'Registration_Status', 'Current_Registrations', 'Registration_Deadline'];
// Retired Registration_IDs. Optional organiser tab: the API creates it the
// first time an ID is retired. Every Registration_ID ever issued to a confirmed
// registration is counted here, so an old ID is never given to someone else.
var RETIRED = 'Retired IDs';
HEADERS[RETIRED] = ['Retired_ID', 'Replaced_By', 'Retired_On'];

/**
 * One-time migration for the previous sheet layout. Run this from the Apps
 * Script editor after saving this version; it removes the old Class_Year and
 * Department_Stream columns from Registration and the three event tabs. It
 * refuses to change a tab unless its complete old/new header sequence matches.
 */
function migrateLegacyStudentColumns() {
  var plans = [
    { name: REGISTRATION, legacy: ['Registration_ID', 'Full_Name', 'Email_Address', 'College_Type', 'College_Name', 'Class_Year', 'Department_Stream', 'Devibes_AI_ID', 'Prompt4Planet_ID', 'EcoHype_ID', 'Project_Expo_ID', 'Attending_Only', 'Registration_Date', 'Registration_Status', 'Last_Updated'], start: 6 },
    { name: DEVIBES, legacy: ['Event_ID', 'Registration_ID', 'Full_Name', 'Email_Address', 'College_Type', 'College_Name', 'Class_Year', 'Department_Stream', 'Registration_Date', 'Registration_Status', 'Last_Updated'], start: 7 },
    { name: PROMPT, legacy: ['Event_ID', 'Registration_ID', 'Full_Name', 'Email_Address', 'College_Type', 'College_Name', 'Class_Year', 'Department_Stream', 'Registration_Date', 'Registration_Status', 'Last_Updated'], start: 7 },
    { name: ECOHYPE, legacy: ['Event_ID', 'Registration_ID', 'Full_Name', 'Email_Address', 'College_Type', 'College_Name', 'Class_Year', 'Department_Stream', 'Registration_Date', 'Registration_Status', 'Last_Updated'], start: 7 }
  ];
  var migrated = [];
  plans.forEach(function (plan) {
    var target = book().getSheetByName(plan.name);
    if (!target) throw Error('Cannot migrate: the "' + plan.name + '" tab is missing.');
    var currentHeaders = HEADERS[plan.name].filter(function (header) { return header !== 'Contact_Number'; });
    var expectedWidth = Math.max(target.getLastColumn(), HEADERS[plan.name].length, plan.legacy.length);
    var expected = target.getRange(1, 1, 1, expectedWidth).getValues()[0].map(text);
    if (sameRow(expected.slice(0, HEADERS[plan.name].length), HEADERS[plan.name])) return;
    if (sameRow(expected.filter(function (header) { return header !== 'Contact_Number'; }), currentHeaders)) return;
    if (target.getLastColumn() < plan.legacy.length || !sameRow(expected.slice(0, plan.legacy.length), plan.legacy)) throw Error('Cannot safely migrate the "' + plan.name + '" tab: its headers do not match the expected old layout.');
    target.deleteColumns(plan.start, 2);
    var after = target.getRange(1, 1, 1, target.getLastColumn()).getValues()[0].map(text).filter(function (header) { return header !== 'Contact_Number'; });
    if (!sameRow(after, currentHeaders)) throw Error('The "' + plan.name + '" tab migration could not be verified.');
    migrated.push(plan.name);
  });
  return migrated;
}

function migrateContactNumberColumns() {
  var plans = [
    { name: REGISTRATION, contactColumn: 3, nameColumn: 2 },
    { name: DEVIBES, contactColumn: 4, nameColumn: 3 },
    { name: PROMPT, contactColumn: 4, nameColumn: 3 },
    { name: ECOHYPE, contactColumn: 4, nameColumn: 3 },
    { name: EXPO, contactColumn: 4, nameColumn: 3 }
  ];
  var migrated = [];
  plans.forEach(function (plan) {
    var name = plan.name;
    var target = book().getSheetByName(name);
    if (!target) throw Error('Cannot add Contact_Number: the "' + name + '" tab is missing.');
    var desired = HEADERS[name];
    var width = desired.length;
    var actual = target.getRange(1, 1, 1, width).getValues()[0].map(text);
    if (sameRow(actual, desired)) return;
    var oldHeaders = desired.filter(function (header) { return header !== 'Contact_Number'; });
    var appendedHeaders = oldHeaders.concat(['Contact_Number']);
    if (sameRow(actual, appendedHeaders)) {
      target.moveColumns(target.getRange(1, width, target.getMaxRows(), 1), plan.contactColumn);
    } else if (sameRow(actual.slice(0, oldHeaders.length), oldHeaders) && !text(actual[oldHeaders.length])) {
      target.insertColumnAfter(plan.nameColumn);
      target.getRange(1, plan.contactColumn).setValue('Contact_Number');
    } else {
      throw Error('Cannot safely position Contact_Number on the "' + name + '" tab: its headers do not match the expected layout.');
    }
    var after = target.getRange(1, 1, 1, width).getValues()[0].map(text);
    if (!sameRow(after, desired)) throw Error('The "' + name + '" tab Contact_Number position could not be verified.');
    migrated.push(name);
  });
  return migrated;
}

// Registration IDs. Every event has its own letter, and Registration_ID is a
// short ID of the student's own, counted separately for each kind of student:
//
//   V1, V2...  a visitor — attending the fest and no competition event;
//   T1, T2...  a competition participant — one or more events.
//
// The competition events that belong to a participant are named in their own
// columns: D1 (Devibes AI), P1 (Prompt4Planet), E1 (EcoHype), H1 (Project Expo).
var ID_PREFIX = {};
ID_PREFIX[DEVIBES] = 'D';
ID_PREFIX[PROMPT] = 'P';
ID_PREFIX[ECOHYPE] = 'E';
ID_PREFIX[EXPO] = 'H';
var VISITOR_PREFIX = 'V';
var PARTICIPANT_PREFIX = 'T';
var ID_COLUMN = {};
ID_COLUMN[DEVIBES] = 'G';
ID_COLUMN[PROMPT] = 'H';
ID_COLUMN[ECOHYPE] = 'I';
ID_COLUMN[EXPO] = 'J';

/* ---------------------------------------------------------------- helpers */

function json(value) { return ContentService.createTextOutput(JSON.stringify(value)).setMimeType(ContentService.MimeType.JSON); }
function text(v) { return String(v == null ? '' : v).trim(); }
function safe(v) { var s = text(v); return /^[=+\-@]/.test(s) ? "'" + s : s; }
function need(v, label) { var s = text(v); if (!s || s.length > 200) throw Error('Please provide a valid ' + label + '.'); return s; }
function cleanEmail(v) {
  var s = need(v, 'email address').toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(s)) throw Error('Please provide a valid email address.');
  return s;
}
function cleanContactNumber(v) {
  var s = need(v, 'contact number');
  var digits = s.replace(/\D/g, '');
  if (!/^\+?[\d\s().-]+$/.test(s) || digits.length < 7 || digits.length > 15) throw Error('Please provide a valid contact number with 7 to 15 digits.');
  return digits;
}
/** Comparison key for a phone number: its last ten digits, so +91 and 0 prefixes do not hide a repeat. */
function phoneKey(v) {
  var d = text(v).replace(/\D/g, '');
  return d.length > 10 ? d.slice(-10) : d;
}
function iso(v) { return v instanceof Date ? v.toISOString() : text(v); }
function sameRow(actual, expected) { return expected.every(function (v, i) { return String(actual[i] == null ? '' : actual[i]) === String(v == null ? '' : v); }); }
/** Empties one row of a tab, so a failed write leaves nothing behind. */
function clearRow(s, index, width) {
  var empty = [];
  for (var i = 0; i < width; i += 1) empty.push('');
  s.getRange(index, 1, 1, width).setValues([empty]);
}
/** True when every cell of a row is empty. */
function rowIsBlank(r) {
  return r.every(function (v) { return text(v) === ''; });
}

/**
 * The registration spreadsheet.
 *
 * This is the one live registration database, owned by the organisers' Google
 * account mandharetushar338@gmail.com:
 *
 *   "Technoholic 6.0 - Registrations"
 *   1_abSi2wf46QK5CVKIgc9iM4hI29Ysf9DT5mDrLS9kpI
 *
 * The API opens it by ID, so the same script works from any Google account that
 * can edit it: a script opened from the sheet (Extensions -> Apps Script) and a
 * standalone project (File -> New -> Project) both land on this database. That
 * is what lets the registration move to another Google account without editing
 * the code again - only the ID below changes.
 *
 * It is an identifier, not a credential - access still depends on the account
 * running the deployment being allowed to edit the sheet.
 */
var SPREADSHEET_ID = '1_abSi2wf46QK5CVKIgc9iM4hI29Ysf9DT5mDrLS9kpI';

var _book = null;

/**
 * The spreadsheet the API writes to.
 *
 * There is exactly one registration database and it is opened by its ID. The
 * script never falls back to "the sheet this script is bound to": the
 * organisers' account holds several spreadsheets (the live database, an old
 * duplicate, an old-schema copy and a scratch file), and a bound script can
 * silently write registrations into the wrong one. Failing loudly is the only
 * safe answer, so this refuses instead of guessing.
 *
 * The reason is kept for the organiser-only "status" action rather than being
 * lost. A bare Google scope error ("no permission to call
 * SpreadsheetApp.openById") tells an organiser nothing about what to change,
 * so the message names the sheet, the account and the fix.
 */
function book() {
  if (_book) return _book;
  var reason = '';
  try {
    var byId = SpreadsheetApp.openById(SPREADSHEET_ID);
    if (byId) { _book = byId; return _book; }
    reason = 'the spreadsheet could not be opened';
  } catch (err) {
    reason = err && err.message ? err.message : 'the spreadsheet could not be opened';
  }
  var error = Error('Database is not configured: the registration spreadsheet is not reachable from this account. Please contact the organisers.');
  error.detail = 'The registration spreadsheet ' + SPREADSHEET_ID + ' could not be opened by the account running this deployment ('
    + (accountEmail() || 'unknown account') + '): ' + reason
    + '. Open the registration spreadsheet in mandharetushar338@gmail.com, choose Extensions -> Apps Script, and deploy that copy with "Execute as: Me" and access "Anyone". '
    + 'A deployment set to "Execute as: User accessing the web app" runs as an anonymous visitor with no spreadsheet access, which is the usual cause.';
  throw error;
}

function sheet(name) {
  var s = book().getSheetByName(name);
  if (!s) throw Error('Database is not configured: the "' + name + '" tab is missing. Please contact the organisers.');
  var width = HEADERS[name].length;
  if (s.getLastColumn() < width) throw Error('Database is not configured: check the "' + name + '" tab headers.');
  var actual = s.getRange(1, 1, 1, width).getValues()[0];
  if (actual.some(function (v, i) { return text(v) !== HEADERS[name][i]; })) throw Error('Database is not configured: check the "' + name + '" tab headers.');
  return s;
}

function optionalSheet(name) {
  var s = book().getSheetByName(name);
  if (!s) return null;
  if (text(s.getRange(1, 1).getValue()) !== HEADERS[name][0]) return null;
  return s;
}

function rows(s, width) {
  var last = s.getLastRow();
  if (last < 2) return [];
  return s.getRange(2, 1, last - 1, width).getValues();
}

function rowIndexFor(s, column, value) {
  var last = s.getLastRow();
  if (last < 2) return -1;
  var values = s.getRange(2, column, last - 1, 1).getValues();
  for (var i = 0; i < values.length; i += 1) if (text(values[i][0]) === text(value)) return i + 2;
  return -1;
}

/* ------------------------------------------------------------- validation */

/**
 * The college type. The chat no longer asks the student: it is derived from the
 * college they picked in the official list, and a college they typed in
 * themselves is recorded as "Other College".
 */
function cleanCollegeType(v) {
  var s = text(v).toLowerCase();
  if (!s) return 'Other College';
  if (s === 'degree' || s === 'degree college') return 'Degree College';
  if (s === 'junior' || s === 'junior college') return 'Junior College';
  if (s === 'other' || s === 'other college') return 'Other College';
  throw Error('Please pick a college from the list, or type your college name.');
}

function cleanEvents(v) {
  if (v == null || v === '') throw Error('Please provide an event list; use an empty list for visitor-only attendance.');
  if (!Array.isArray(v)) throw Error('Please choose the events you would like to participate in.');
  var seen = {}, out = [];
  v.forEach(function (raw) {
    var name = text(raw);
    if (EVENT_SHEETS.indexOf(name) === -1) throw Error('Please choose a listed event.');
    if (seen[name]) return;
    seen[name] = true;
    out.push(name);
  });
  return out;
}

function cleanExpo(raw, registrantName, requireRegistrantHead) {
  if (!raw) throw Error('Please provide your Project Expo team details.');
  if (raw.head === false) throw Error('Only the Team Head should register a Project Expo team.');
  var project = need(raw.project, 'project name');
  var members = raw.members;
  if (!Array.isArray(members) || !members.length) throw Error('Please provide the names of all team members, including the Team Head.');
  if (members.length > 4) throw Error('A Project Expo team can have a maximum of 4 members, including the Team Head. Please provide a valid team size.');
  members = members.map(function (name, i) { return need(name, i === 0 ? 'Team Head name' : 'team member name'); });
  // Member 1 and the registrant must both be the Team Head for new entries.
  var head = raw.head === true ? members[0] : need(raw.head, 'Team Head name');
  if (members[0].toLowerCase() !== head.toLowerCase()) throw Error('Member 1 must be the Team Head.');
  if (requireRegistrantHead && text(registrantName).toLowerCase() !== head.toLowerCase()) {
    throw Error('Only the Team Head can register a Project Expo team.');
  }
  var lower = members.map(function (n) { return n.toLowerCase(); });
  if (new Set(lower).size !== lower.length) throw Error('Please provide each team member only once.');
  if (Number(raw.size) && Number(raw.size) !== members.length) throw Error('The number of members must match the names you provided.');
  return { project: project, head: head, members: members };
}

function cleanRegistration(data, requireRegistrantHead) {
  data = data || {};
  var person = {
    name: need(data.name, 'full name'),
    email: cleanEmail(data.email),
    contactNumber: cleanContactNumber(data.contactNumber),
    collegeType: cleanCollegeType(data.collegeType),
    college: need(data.college, 'college name')
  };
  var events = cleanEvents(data.events);
  var expo = data.expo || null;
  if (events.indexOf(EXPO) !== -1) expo = cleanExpo(expo, person.name, requireRegistrantHead);
  else if (expo && expo.members) expo = cleanExpo(expo, person.name, requireRegistrantHead);
  return { person: person, events: events, expo: expo };
}

/* ------------------------------------------------------------- availability */

function eventRows() {
  var s = optionalSheet(EVENTS);
  if (!s) return null;
  return rows(s, HEADERS[EVENTS].length);
}

function findEvent(name) {
  var all = eventRows();
  if (!all) return null;
  var found = all.filter(function (r) { return text(r[1]) === name; });
  return found.length === 1 ? found[0] : null;
}

/**
 * Fails closed only when the organisers have configured a status row for the
 * event. A row that is not Open, is full, or has expired blocks registration;
 * without a row the event is open.
 */
function availability(name, registrationRows, expoRows) {
  var e = findEvent(name);
  if (!e) return;
  var status = text(e[3]).toLowerCase();
  var deadline = e[5] instanceof Date ? e[5] : new Date(e[5]);
  if (status !== 'open') throw Error(name + ' registration is not currently available. Please contact the organisers.');
  if (!text(e[5]) || isNaN(deadline.getTime()) || deadline.getTime() < Date.now()) throw Error(name + ' registration has closed. Please contact the organisers.');
}

function activeCount(name, registrationRows, expoRows) {
  var column = name === DEVIBES ? 6 : name === PROMPT ? 7 : name === ECOHYPE ? 8 : 9;
  if (name === EXPO) return expoRows.filter(function (r) { return text(r[14]).toLowerCase() === 'confirmed'; }).length;
  return registrationRows.filter(function (r) { return text(r[12]).toLowerCase() === 'confirmed' && text(r[column]) !== ''; }).length;
}

function updateCounts() {
  var es = optionalSheet(EVENTS);
  if (!es) return;
  var registrations = rows(sheet(REGISTRATION), HEADERS[REGISTRATION].length);
  var expo = rows(sheet(EXPO), HEADERS[EXPO].length);
  var events = rows(es, HEADERS[EVENTS].length);
  events.forEach(function (e, i) {
    var name = text(e[1]);
    if (EVENT_SHEETS.indexOf(name) === -1) return;
    var count = activeCount(name, registrations, expo);
    var range = es.getRange(i + 2, 5);
    range.setValue(count);
    SpreadsheetApp.flush();
    if (Number(range.getValue()) !== count) throw Error('Event counts could not be verified.');
  });
}

/**
 * What the organiser "Events" tab says each event's count should be, from the
 * confirmed rows. Empty when the tab is absent. Never writes.
 */
function expectedCounts(registrations, expo) {
  var es = optionalSheet(EVENTS);
  if (!es) return [];
  return rows(es, HEADERS[EVENTS].length).map(function (e, i) {
    var name = text(e[1]);
    if (EVENT_SHEETS.indexOf(name) === -1) return null;
    return { row: i + 2, name: name, expected: activeCount(name, registrations, expo), current: Number(e[4]) };
  }).filter(Boolean);
}

/* ------------------------------------------------------------- identifiers */

/**
 * Next ID for an event, from that event tab's own counter. An event ID that
 * has been issued is never reused, even after its entry is cancelled and its
 * row cleared by the background check, so the retired list is counted as well.
 */
function nextEventId(name, eventRowsForTab, retiredList) {
  var prefix = ID_PREFIX[name];
  var max = 0;
  function count(id) {
    var match = text(id).toUpperCase().match(/^([A-Z])(\d+)$/);
    if (match && match[1] === prefix) max = Math.max(max, Number(match[2]));
  }
  eventRowsForTab.forEach(function (r) { count(r[0]); });
  (retiredList || []).forEach(function (r) { count(r[0]); });
  return prefix + (max + 1);
}

/**
 * Registration_IDs that have already been issued and must never be issued
 * again: those on the master tab and those on the "Retired IDs" tab.
 */
function retiredIdSet(registrationRows, retiredRows) {
  var seen = {};
  registrationRows.forEach(function (r) { var id = text(r[0]).toUpperCase(); if (id) seen[id] = true; });
  (retiredRows || []).forEach(function (r) { var id = text(r[0]).toUpperCase(); if (id) seen[id] = true; });
  return seen;
}

/**
 * Next Registration_ID, from the master tab and the retired list.
 * Visitors count up from V1 and competition participants from T1; each series
 * is counted on its own, so the two never consume each other's numbers. An ID
 * that has ever been issued is skipped, so a removed or switched ID is never
 * given to anyone else.
 */
function nextRegistrationId(registrationRows, prefix, retiredList) {
  var max = 0;
  var seen = retiredIdSet(registrationRows, retiredList);
  Object.keys(seen).forEach(function (id) {
    var match = id.match(/^([A-Z])(\d+)$/);
    if (match && match[1] === prefix) max = Math.max(max, Number(match[2]));
  });
  return prefix + (max + 1);
}

/** The rows of the organiser "Retired IDs" tab, or [] when it does not exist yet. */
function retiredRows() {
  var s = optionalSheet(RETIRED);
  return s ? rows(s, HEADERS[RETIRED].length) : [];
}

/** Adds the "Retired IDs" tab when the organiser sheet is missing. */
function ensureRetiredSheet() {
  var existing = optionalSheet(RETIRED);
  if (existing) return existing;
  var created = book().insertSheet(RETIRED);
  created.getRange(1, 1, 1, HEADERS[RETIRED].length).setValues([HEADERS[RETIRED]]);
  SpreadsheetApp.flush();
  return created;
}

/** The prefix a confirmed registration's ID must carry: T with an event, V without. */
function wantedPrefix(row) {
  return personEvents(row).length ? PARTICIPANT_PREFIX : VISITOR_PREFIX;
}

/** The Registration_ID prefix of a row, in upper case (T or V). */
function idPrefix(registrationId) {
  var match = text(registrationId).toUpperCase().match(/^([A-Z])\d+$/);
  return match ? match[1] : '';
}

/**
 * The Registration master row for a Registration_ID (V1, T1...).
 *
 * The Registration_ID is the only key: there is no private access code. It is
 * printed on the student's confirmation, so it is not a secret and it is not
 * accepted as a credential — the organisers make changes on a student's behalf.
 */
function findRegistration(registrationId) {
  var wanted = text(registrationId).toUpperCase();
  if (!/^[VT]\d+$/.test(wanted)) throw Error('Registration not found. Please check your Registration ID.');
  var s = sheet(REGISTRATION);
  var index = rowIndexFor(s, 1, wanted);
  if (index < 0) {
    // An ID that was replaced when the student switched between visitor and
    // participant still finds the registration: follow the retired chain.
    var seen = {};
    var retired = retiredRows();
    for (var hop = 0; hop < 20; hop += 1) {
      if (seen[wanted]) break;
      seen[wanted] = true;
      // The newest retirement of an ID wins: a one-time global renumber can
      // leave an old ID with more than one history row.
      var match = null;
      for (var k = retired.length - 1; k >= 0; k -= 1) {
        if (text(retired[k][0]).toUpperCase() === wanted) { match = retired[k]; break; }
      }
      if (!match) break;
      wanted = text(match[1]).toUpperCase();
      if (!/^[VT]\d+$/.test(wanted)) break;
      index = rowIndexFor(s, 1, wanted);
      if (index >= 0) break;
    }
  }
  if (index < 0) throw Error('Registration not found. Please check your Registration ID.');
  var row = s.getRange(index, 1, 1, HEADERS[REGISTRATION].length).getValues()[0];
  return { sheet: s, index: index, row: row, requestedId: text(registrationId).toUpperCase() };
}

/** Status and Last_Updated columns differ: the Expo tab has team columns first. */
function statusColumns(name) {
  return name === EXPO ? { status: 15, updated: 16 } : { status: 9, updated: 10 };
}

function eventRowsFor(name) {
  return rows(sheet(name), HEADERS[name].length);
}

function personEvents(row) {
  var events = [];
  EVENT_SHEETS.forEach(function (name, i) {
    if (text(row[6 + i]) !== '') events.push({ event: name, id: text(row[6 + i]) });
  });
  return events;
}

function expoFor(registrationId) {
  var ps = sheet(EXPO);
  var index = rowIndexFor(ps, 2, registrationId);
  if (index < 0) return null;
  return { sheet: ps, index: index, row: ps.getRange(index, 1, 1, HEADERS[EXPO].length).getValues()[0] };
}

/* --------------------------------------------------------------- operations */

function register(data) {
  var clean = cleanRegistration(data, true);
  var person = clean.person, events = clean.events;
  var registrationSheet = sheet(REGISTRATION);
  var all = rows(registrationSheet, HEADERS[REGISTRATION].length);
  var expoRows = rows(sheet(EXPO), HEADERS[EXPO].length);

  var already = all.some(function (r) {
    return text(r[12]).toLowerCase() === 'confirmed' &&
      text(r[1]).toLowerCase() === person.name.toLowerCase() &&
      text(r[3]).toLowerCase() === person.email &&
      text(r[5]).toLowerCase() === person.college.toLowerCase();
  });
  if (already) throw Error('An active registration already exists for this name, email address and college. Please contact the organisers.');
  var phoneTaken = all.some(function (r) {
    return text(r[12]).toLowerCase() === 'confirmed' && phoneKey(r[2]) === phoneKey(person.contactNumber);
  });
  if (phoneTaken) throw Error('A registration with this contact number already exists. Please do not register again: start over, choose Register, enter the email address you used the first time and choose Yes to update your existing registration. If you do not remember that email address, please contact the organisers.');
  events.forEach(function (name) { availability(name, all, expoRows); });

  var now = new Date().toISOString();
  var retired = retiredRows();
  var ids = {};
  events.forEach(function (name) { ids[name] = nextEventId(name, eventRowsFor(name), retired); });
  // Registration_ID comes first in the row: V1, V2... for a visitor, T1, T2...
  // for a competition participant. IDs are only allocated here, after every
  // check has passed and just before the rows are written.
  var registrationId = nextRegistrationId(all, events.length ? PARTICIPANT_PREFIX : VISITOR_PREFIX, retired);

  var registrationRow = [
    registrationId, safe(person.name), safe(person.contactNumber), safe(person.email), person.collegeType, safe(person.college),
    ids[DEVIBES] || '', ids[PROMPT] || '', ids[ECOHYPE] || '', ids[EXPO] || '',
    events.length ? 'No' : 'Yes', now, 'Confirmed', now
  ];
  var eventRowsToWrite = events.filter(function (name) { return name !== EXPO; }).map(function (name) {
    return [ids[name], registrationId, safe(person.name), safe(person.contactNumber), safe(person.email), person.collegeType, safe(person.college), now, 'Confirmed', now];
  });
  var members = clean.expo ? clean.expo.members : [];
  var expoRow = ids[EXPO] ? [
    ids[EXPO], registrationId, safe(clean.expo.head), safe(person.contactNumber), safe(person.email), person.collegeType, safe(person.college), safe(clean.expo.project),
    members.length, safe(members[0]), safe(members[1]), safe(members[2]), safe(members[3]), now, 'Confirmed', now
  ] : null;

  var registrationRowIndex = registrationSheet.getLastRow() + 1;
  var written = [];
  try {
    registrationSheet.getRange(registrationRowIndex, 1, 1, registrationRow.length).setValues([registrationRow]);
    written.push({ sheet: registrationSheet, index: registrationRowIndex, row: registrationRow });
    events.forEach(function (name) {
      if (name === EXPO) return;
      var target = sheet(name);
      var index = target.getLastRow() + 1;
      var row = eventRowsToWrite.shift();
      target.getRange(index, 1, 1, row.length).setValues([row]);
      written.push({ sheet: target, index: index, row: row });
    });
    if (expoRow) {
      var expoSheet = sheet(EXPO);
      var expoIndex = expoSheet.getLastRow() + 1;
      expoSheet.getRange(expoIndex, 1, 1, expoRow.length).setValues([expoRow]);
      written.push({ sheet: expoSheet, index: expoIndex, row: expoRow });
    }
    SpreadsheetApp.flush();
    written.forEach(function (w) {
      if (!sameRow(w.sheet.getRange(w.index, 1, 1, w.row.length).getValues()[0], w.row)) throw Error('The registration could not be verified.');
    });
    updateCounts();
    SpreadsheetApp.flush();
  } catch (err) {
    // Nothing is kept from a write that failed: the rows already written by
    // this attempt are cleared, so the registration stays unconfirmed, takes no
    // ID with it and leaves no trace in the sheet. No counter is stored, so the
    // numbers this attempt reserved are simply reused by the next confirmed one.
    try {
      written.forEach(function (w) { clearRow(w.sheet, w.index, w.row.length); });
      events.forEach(function (name) {
        if (name === EXPO) return;
        var target = book().getSheetByName(name);
        if (!target) return;
        var index = rowIndexFor(target, 2, registrationId);
        if (index > 0) clearRow(target, index, HEADERS[name].length);
      });
      var expoSheetElse = book().getSheetByName(EXPO);
      if (expoRow && expoSheetElse) {
        var expoIndexElse = rowIndexFor(expoSheetElse, 2, registrationId);
        if (expoIndexElse > 0) clearRow(expoSheetElse, expoIndexElse, HEADERS[EXPO].length);
      }
      updateCounts();
      SpreadsheetApp.flush();
    } catch (ignored) { /* nothing more we can safely do */ }
    var detail = err && err.message ? err.message : '';
    if (detail && detail.indexOf('Please') === 0) throw Error(detail);
    throw Error('Registration could not be completed. No confirmation was saved for you — please contact the organisers before trying again.');
  }

  return {
    status: 'Confirmed',
    registrationId: registrationId,
    attendingOnly: events.length === 0,
    events: events.map(function (name) { return { event: name, id: ids[name] }; })
  };
}

function lookup(registrationId) {
  var found = findRegistration(registrationId);
  var row = found.row;
  var expo = expoFor(text(row[0]));
  var currentId = text(row[0]);
  var requested = text(registrationId).toUpperCase();
  return {
    name: text(row[1]),
    email: text(row[3]),
    contactNumber: text(row[2]),
    collegeType: text(row[4]),
    college: text(row[5]),
    registrationId: currentId,
    // Set only when the caller asked with an ID that has since been replaced.
    previousRegistrationId: requested && requested !== currentId.toUpperCase() ? requested : undefined,
    attendingOnly: text(row[10]) === 'Yes',
    status: text(row[12]),
    events: personEvents(row),
    expo: expo ? {
      project: text(expo.row[7]),
      head: text(expo.row[2]),
      members: expo.row.slice(9, 9 + Number(expo.row[8])).map(text).filter(Boolean)
    } : null
  };
}

function lookupEmail(email) {
  email = cleanEmail(email);
  var registrationSheet = sheet(REGISTRATION);
  var matches = rows(registrationSheet, HEADERS[REGISTRATION].length).filter(function (row) {
    return text(row[3]).toLowerCase() === email && text(row[12]).toLowerCase() === 'confirmed';
  });
  return {
    registrations: matches.map(function (row) {
      return { registrationId: text(row[0]), events: personEvents(row) };
    })
  };
}

/**
 * Whether an active registration already uses this phone number. Returns only a
 * yes/no - never the name, email or ID behind it - so it can be asked while the
 * student is still filling in the form.
 */
function checkPhone(phone) {
  var key = phoneKey(cleanContactNumber(phone));
  var exists = rows(sheet(REGISTRATION), HEADERS[REGISTRATION].length).some(function (r) {
    return text(r[12]).toLowerCase() === 'confirmed' && phoneKey(r[2]) === key;
  });
  return { exists: exists };
}

function cancel(registrationId) {
  var found = findRegistration(registrationId);
  if (text(found.row[12]) !== 'Confirmed') throw Error('This registration is not active.');
  var key = text(found.row[0]);
  var events = personEvents(found.row);
  var now = new Date().toISOString();
  try {
    found.sheet.getRange(found.index, 13, 1, 2).setValues([['Cancelled', now]]);
    events.forEach(function (entry) {
      var target = sheet(entry.event);
      var index = rowIndexFor(target, 2, key);
      var columns = statusColumns(entry.event);
      if (index > 0) target.getRange(index, columns.status, 1, 2).setValues([['Cancelled', now]]);
      else throw Error('An event entry is missing from the ' + entry.event + ' tab.');
    });
    updateCounts();
    SpreadsheetApp.flush();
    if (text(found.sheet.getRange(found.index, 13).getValue()) !== 'Cancelled') throw Error('Cancellation could not be verified.');
  } catch (err) {
    throw Error('Cancellation could not be verified. Please contact the organisers.');
  }
  return { status: 'Cancelled' };
}

function update(registrationId, data) {
  // A student may still hold the ID they were shown before a prefix switch, so
  // an old ID resolves to the registration it was replaced by.
  var found = findRegistration(registrationId);
  if (text(found.row[12]) !== 'Confirmed') throw Error('This registration is not active.');
  var currentId = text(found.row[0]);
  var current = lookup(currentId);
  var merged = Object.assign({}, {
    name: current.name, email: current.email, contactNumber: current.contactNumber,
    collegeType: current.collegeType, college: current.college
  }, data || {});
  merged.events = data && Array.isArray(data.events) ? data.events : current.events.map(function (e) { return e.event; });
  merged.expo = data && data.expo ? data.expo : (current.expo ? { project: current.expo.project, head: current.expo.head, members: current.expo.members } : null);
  var clean = cleanRegistration(merged, false);
  var person = clean.person;
  var existingEvents = current.events.map(function (e) { return e.event; });
  var added = clean.events.filter(function (name) { return existingEvents.indexOf(name) === -1; });
  if (added.indexOf(EXPO) !== -1 && text(clean.expo.head).toLowerCase() !== text(person.name).toLowerCase()) throw Error('Only the Team Head can add a Project Expo team.');
  var registrationColumns = {};
  EVENT_SHEETS.forEach(function (name, index) { registrationColumns[name] = 7 + index; });
  var key = currentId;
  var all = rows(found.sheet, HEADERS[REGISTRATION].length);
  if (all.some(function (r) {
    return text(r[0]) !== key && text(r[12]).toLowerCase() === 'confirmed' &&
      text(r[1]).toLowerCase() === person.name.toLowerCase() &&
      text(r[3]).toLowerCase() === person.email &&
      text(r[5]).toLowerCase() === person.college.toLowerCase();
  })) throw Error('Another active registration already uses this name, email address and college.');
  if (all.some(function (r) {
    return text(r[0]) !== key && text(r[12]).toLowerCase() === 'confirmed' && phoneKey(r[2]) === phoneKey(person.contactNumber);
  })) throw Error('Another active registration already uses this contact number.');
  var expoSheet = sheet(EXPO);
  var expoRows = rows(expoSheet, HEADERS[EXPO].length);
  added.forEach(function (name) { availability(name, all, expoRows); });

  var now = new Date().toISOString();
  var retired = retiredRows();
  // The Registration_ID prefix follows what the person is doing: T with at
  // least one event, V with none. When that changes, the ID is reissued from
  // the next free number of the other series and the old one is retired for
  // good — never reused, never handed to another person. Event IDs do not
  // change: they stay with the person, and removed entries keep theirs on a
  // Cancelled row.
  var wantPrefix = clean.events.length ? PARTICIPANT_PREFIX : VISITOR_PREFIX;
  var idChanged = idPrefix(key) !== wantPrefix;
  if (idChanged && idPrefix(key) !== VISITOR_PREFIX && idPrefix(key) !== PARTICIPANT_PREFIX) throw Error('This registration has an unrecognised Registration_ID. Please contact the organisers.');
  var newId = idChanged ? nextRegistrationId(all, wantPrefix, retired) : key;

  var row = found.row.slice();
  row[0] = newId;
  row[1] = safe(person.name); row[2] = safe(person.contactNumber); row[3] = safe(person.email);
  row[4] = person.collegeType; row[5] = safe(person.college); row[10] = clean.events.length ? 'No' : 'Yes'; row[13] = now;
  var eventUpdates = [], eventAdds = [];
  EVENT_SHEETS.forEach(function (name) {
    if (name === EXPO) return;
    var wasSelected = existingEvents.indexOf(name) !== -1;
    var selected = clean.events.indexOf(name) !== -1;
    var target = sheet(name);
    if (wasSelected) {
      var index = rowIndexFor(target, 2, key);
      if (index < 0) throw Error('An event entry is missing from the ' + name + ' tab. Please contact the organisers.');
      var oldValues = target.getRange(index, 1, 1, HEADERS[name].length).getValues()[0];
      var values = oldValues.slice();
      values[1] = newId;
      if (selected) {
        values[2] = safe(person.name); values[3] = safe(person.contactNumber); values[4] = safe(person.email);
        values[5] = person.collegeType; values[6] = safe(person.college);
        values[statusColumns(name).updated - 1] = now;
      } else {
        var columns = statusColumns(name);
        values[columns.status - 1] = 'Cancelled';
        values[columns.updated - 1] = now;
        row[registrationColumns[name] - 1] = '';
      }
      eventUpdates.push({ sheet: target, index: index, row: values, previous: oldValues });
    } else if (selected) {
      var eventId = nextEventId(name, eventRowsFor(name), retired);
      row[registrationColumns[name] - 1] = eventId;
      var eventRow = [eventId, newId, safe(person.name), safe(person.contactNumber), safe(person.email), person.collegeType, safe(person.college), now, 'Confirmed', now];
      eventAdds.push({ sheet: target, index: target.getLastRow() + 1, row: eventRow, statusColumn: statusColumns(name).status });
    }
  });

  var expoUpdate = null, expoAdd = null;
  var hadExpo = existingEvents.indexOf(EXPO) !== -1;
  var wantsExpo = clean.events.indexOf(EXPO) !== -1;
  var existingExpo = hadExpo || !wantsExpo ? expoFor(key) : null;
  if (hadExpo && !existingExpo) throw Error('Your Project Expo team record is missing. Please contact the organisers.');
  if (hadExpo && wantsExpo) {
    var expoValues = existingExpo.row.slice();
    var members = clean.expo.members;
    expoValues[1] = newId;
    expoValues[2] = safe(clean.expo.head); expoValues[3] = safe(person.contactNumber); expoValues[4] = safe(person.email);
    expoValues[5] = person.collegeType; expoValues[6] = safe(person.college);
    expoValues[7] = safe(clean.expo.project); expoValues[8] = members.length;
    for (var i = 0; i < 4; i += 1) expoValues[9 + i] = safe(members[i]);
    expoValues[15] = now;
    expoUpdate = { sheet: existingExpo.sheet, index: existingExpo.index, row: expoValues, previous: existingExpo.row };
  } else if (hadExpo && !wantsExpo) {
    var cancelledExpo = existingExpo.row.slice();
    cancelledExpo[1] = newId;
    cancelledExpo[14] = 'Cancelled'; cancelledExpo[15] = now;
    expoUpdate = { sheet: existingExpo.sheet, index: existingExpo.index, row: cancelledExpo, previous: existingExpo.row };
    row[registrationColumns[EXPO] - 1] = '';
  } else if (!hadExpo && wantsExpo) {
    var expoId = nextEventId(EXPO, eventRowsFor(EXPO), retired);
    row[registrationColumns[EXPO] - 1] = expoId;
    var team = clean.expo.members;
    var newExpoRow = [expoId, newId, safe(clean.expo.head), safe(person.contactNumber), safe(person.email), person.collegeType, safe(person.college), safe(clean.expo.project),
      team.length, safe(team[0]), safe(team[1]), safe(team[2]), safe(team[3]), now, 'Confirmed', now];
    expoAdd = { sheet: expoSheet, index: expoSheet.getLastRow() + 1, row: newExpoRow, statusColumn: 15 };
  }

  // An ID change also reaches the person's older rows — entries they removed
  // earlier, now Cancelled — so every row on every tab carries the current ID.
  if (idChanged) {
    EVENT_SHEETS.forEach(function (name) {
      var target = sheet(name);
      var last = target.getLastRow();
      if (last < 2) return;
      var values = target.getRange(2, 1, last - 1, HEADERS[name].length).getValues();
      values.forEach(function (line, i) {
        if (text(line[1]) !== key) return;
        var index = i + 2;
        var scheduled = eventUpdates.concat(eventAdds, expoUpdate ? [expoUpdate] : [], expoAdd ? [expoAdd] : [])
          .some(function (entry) { return entry.sheet === target && entry.index === index; });
        if (scheduled) return;
        var changed = line.slice();
        changed[1] = newId;
        eventUpdates.push({ sheet: target, index: index, row: changed, previous: line });
      });
    });
  }
  var retireRow = idChanged ? [key, newId, now] : null;
  var retiredSheet = null;
  var retireIndex = 0;

  try {
    found.sheet.getRange(found.index, 1, 1, row.length).setValues([row]);
    eventUpdates.forEach(function (entry) { entry.sheet.getRange(entry.index, 1, 1, entry.row.length).setValues([entry.row]); });
    eventAdds.forEach(function (entry) { entry.sheet.getRange(entry.index, 1, 1, entry.row.length).setValues([entry.row]); });
    if (expoUpdate) expoUpdate.sheet.getRange(expoUpdate.index, 1, 1, expoUpdate.row.length).setValues([expoUpdate.row]);
    if (expoAdd) expoAdd.sheet.getRange(expoAdd.index, 1, 1, expoAdd.row.length).setValues([expoAdd.row]);
    if (retireRow) {
      // Created only now, once the other writes have gone through, so a failed
      // update leaves no new tab behind either.
      retiredSheet = ensureRetiredSheet();
      retireIndex = retiredSheet.getLastRow() + 1;
      retiredSheet.getRange(retireIndex, 1, 1, retireRow.length).setValues([retireRow]);
    }
    SpreadsheetApp.flush();
    if (!sameRow(found.sheet.getRange(found.index, 1, 1, row.length).getValues()[0], row)) throw Error('Update could not be verified.');
    eventUpdates.concat(eventAdds).forEach(function (entry) {
      if (!sameRow(entry.sheet.getRange(entry.index, 1, 1, entry.row.length).getValues()[0], entry.row)) throw Error('Update could not be verified.');
    });
    if (expoUpdate && !sameRow(expoUpdate.sheet.getRange(expoUpdate.index, 1, 1, expoUpdate.row.length).getValues()[0], expoUpdate.row)) throw Error('Update could not be verified.');
    if (expoAdd && !sameRow(expoAdd.sheet.getRange(expoAdd.index, 1, 1, expoAdd.row.length).getValues()[0], expoAdd.row)) throw Error('Update could not be verified.');
    if (retireRow && !sameRow(retiredSheet.getRange(retireIndex, 1, 1, retireRow.length).getValues()[0], retireRow)) throw Error('Update could not be verified.');
    updateCounts();
  } catch (err) {
    try {
      found.sheet.getRange(found.index, 1, 1, found.row.length).setValues([found.row]);
      eventUpdates.forEach(function (entry) { entry.sheet.getRange(entry.index, 1, 1, entry.previous.length).setValues([entry.previous]); });
      if (expoUpdate) expoUpdate.sheet.getRange(expoUpdate.index, 1, 1, expoUpdate.previous.length).setValues([expoUpdate.previous]);
      eventAdds.forEach(function (entry) { clearRow(entry.sheet, entry.index, entry.row.length); });
      if (expoAdd) clearRow(expoAdd.sheet, expoAdd.index, expoAdd.row.length);
      if (retireRow) clearRow(retiredSheet, retireIndex, retireRow.length);
      updateCounts();
      SpreadsheetApp.flush();
    } catch (ignored) { /* organisers must reconcile */ }
    throw Error('Update could not be verified. Please contact the organisers.');
  }
  return lookup(newId);
}

/* ------------------------------------------------------------ sheet checks */

/**
 * One pass over the whole spreadsheet, run from the Apps Script editor, by the
 * hourly trigger (installRegistrationIdTrigger) and after register/update:
 *
 *   - every Confirmed registration's Registration_ID carries the right prefix:
 *     T when the person has at least one event, V when they have none. A row
 *     that does not match is reissued from the next free number of the other
 *     series; its master row and every event-tab row (including older
 *     Cancelled ones) are updated to the new ID and the old ID is retired;
 *   - rows left with the Incomplete status by an older version are cleared, so
 *     only the current registrations are in the sheet, and every event ID such
 *     a row held is retired rather than reissued;
 *   - the organiser Events counts are brought back in line with the rows;
 *   - anything an organiser should look at (an active event row whose
 *     Registration_ID has no Confirmed registration) is reported, never
 *     silently changed.
 *
 * Returns a small summary; a fixable row never makes it throw.
 */
function checkRegistrationIds() {
  var master = sheet(REGISTRATION);
  var all = rows(master, HEADERS[REGISTRATION].length);
  var retired = retiredRows();
  var now = new Date().toISOString();
  var summary = { checked: 0, reissued: [], clearedRows: 0, retiredEventIds: [], countFixes: 0, anomalies: [] };
  var masterUpdates = [], eventUpdates = [], eventClears = [], retiredAdds = [];

  // Every ID ever issued — on the master tab or in the retired list — is taken.
  var taken = {};
  all.forEach(function (r) { var id = text(r[0]).toUpperCase(); if (id) taken[id] = true; });
  retired.forEach(function (r) { var id = text(r[0]).toUpperCase(); if (id) taken[id] = true; });

  // The ID each Confirmed row will carry once this pass is written.
  var confirmedIds = {};
  var finalId = {};

  all.forEach(function (r, i) {
    var index = i + 2;
    var status = text(r[12]).toLowerCase();
    if (!status) return;
    if (status === 'incomplete') {
      masterUpdates.push({ sheet: master, index: index, width: HEADERS[REGISTRATION].length });
      if (text(r[0])) retiredAdds.push([text(r[0]), '(row cleared by sheet check)', now]);
      summary.clearedRows += 1;
      return;
    }
    if (status !== 'confirmed') return;
    summary.checked += 1;
    var id = text(r[0]);
    var want = wantedPrefix(r);
    if (idPrefix(id) === want) {
      confirmedIds[id.toUpperCase()] = true;
      finalId[index] = id;
      return;
    }
    // Next free number in the wanted series, skipping anything taken earlier
    // in this same pass.
    var max = 0;
    Object.keys(taken).forEach(function (used) {
      var match = used.match(/^([A-Z])(\d+)$/);
      if (match && match[1] === want) max = Math.max(max, Number(match[2]));
    });
    var newId = want + (max + 1);
    taken[newId.toUpperCase()] = true;
    taken[id.toUpperCase()] = true;
    confirmedIds[newId.toUpperCase()] = true;
    finalId[index] = newId;
    retiredAdds.push([id, newId, now]);
    summary.reissued.push({ from: id, to: newId });
    masterUpdates.push({ sheet: master, index: index, col: 1, value: newId });
    EVENT_SHEETS.forEach(function (name) {
      var target = sheet(name);
      var last = target.getLastRow();
      if (last < 2) return;
      var values = target.getRange(2, 1, last - 1, HEADERS[name].length).getValues();
      values.forEach(function (line, j) {
        if (text(line[1]) !== id) return;
        var changed = line.slice();
        changed[1] = newId;
        eventUpdates.push({ sheet: target, index: j + 2, row: changed });
      });
    });
  });

  // Rows a failed write under an older version left as Incomplete (or with a
  // Registration_ID that never became a Confirmed registration): clear them,
  // and retire any event ID they carried so that number is never reused.
  EVENT_SHEETS.forEach(function (name) {
    var target = sheet(name);
    var last = target.getLastRow();
    if (last < 2) return;
    var values = target.getRange(2, 1, last - 1, HEADERS[name].length).getValues();
    values.forEach(function (line, j) {
      if (rowIsBlank(line)) return;
      var status = text(line[statusColumns(name).status - 1]).toLowerCase();
      var id = text(line[1]).toUpperCase();
      var scheduled = eventUpdates.some(function (u) { return u.sheet === target && u.index === j + 2; });
      if (status === 'incomplete') {
        if (text(line[0])) {
          retiredAdds.push([text(line[0]), '(row cleared by sheet check)', now]);
          summary.retiredEventIds.push(text(line[0]));
        }
        eventClears.push({ sheet: target, index: j + 2, width: HEADERS[name].length });
        return;
      }
      if (scheduled || status === 'cancelled') return;
      // An entry row for someone whose registration was never confirmed: clear
      // it if the master tab has no row for that ID at all (an orphan of a
      // failed write); otherwise leave it and report it.
      if (id && !confirmedIds[id] && !taken[id]) {
        if (text(line[0])) {
          retiredAdds.push([text(line[0]), '(row cleared by sheet check)', now]);
          summary.retiredEventIds.push(text(line[0]));
        }
        eventClears.push({ sheet: target, index: j + 2, width: HEADERS[name].length });
      }
    });
  });

  masterUpdates.forEach(function (u) {
    if (u.value !== undefined) u.sheet.getRange(u.index, u.col, 1, 1).setValue(u.value);
    else clearRow(u.sheet, u.index, u.width);
  });
  eventUpdates.forEach(function (u) { u.sheet.getRange(u.index, 1, 1, u.row.length).setValues([u.row]); });
  eventClears.forEach(function (u) { clearRow(u.sheet, u.index, u.width); });
  if (retiredAdds.length) {
    var retiredSheet = ensureRetiredSheet();
    var startRow = retiredSheet.getLastRow() + 1;
    retiredSheet.getRange(startRow, 1, retiredAdds.length, HEADERS[RETIRED].length).setValues(retiredAdds);
  }
  SpreadsheetApp.flush();

  // Anything still active on an event tab that does not belong to a Confirmed
  // registration is an organiser question, not something to overwrite.
  EVENT_SHEETS.forEach(function (name) {
    var target = sheet(name);
    var last = target.getLastRow();
    if (last < 2) return;
    var values = target.getRange(2, 1, last - 1, HEADERS[name].length).getValues();
    values.forEach(function (line, j) {
      if (rowIsBlank(line)) return;
      var status = text(line[statusColumns(name).status - 1]).toLowerCase();
      if (status === 'cancelled') return;
      var id = text(line[1]).toUpperCase();
      var cleared = eventClears.some(function (u) { return u.sheet === target && u.index === j + 2; });
      if (!cleared && id && !confirmedIds[id]) {
        summary.anomalies.push(name + ' row ' + (j + 2) + ': Registration_ID "' + text(line[1]) + '" has no Confirmed registration');
      }
    });
  });

  var registrations = rows(master, HEADERS[REGISTRATION].length);
  var expo = rows(sheet(EXPO), HEADERS[EXPO].length);
  var es = optionalSheet(EVENTS);
  if (es) {
    expectedCounts(registrations, expo).forEach(function (entry) {
      if (entry.expected === entry.current) return;
      es.getRange(entry.row, 5).setValue(entry.expected);
      summary.countFixes += 1;
    });
    SpreadsheetApp.flush();
  }
  return summary;
}

/**
 * Installs (or refreshes) the hourly time-driven trigger that runs
 * checkRegistrationIds(), so the Registration_ID prefix rule is re-checked
 * against the whole sheet without anyone having to remember. The same trigger
 * is replaced each time; run this once from the Apps Script editor after
 * deploying, and approve the Apps Script trigger permission when asked.
 */
function installRegistrationIdTrigger() {
  ScriptApp.getProjectTriggers().forEach(function (trigger) {
    if (trigger.getHandlerFunction() === 'checkRegistrationIds') ScriptApp.deleteTrigger(trigger);
  });
  ScriptApp.newTrigger('checkRegistrationIds').timeBased().everyHours(1).create();
  checkRegistrationIds();
  return { installed: true, hours: 1 };
}

/** Removes the hourly sheet check, for organisers who prefer manual runs. */
function removeRegistrationIdTrigger() {
  var removed = 0;
  ScriptApp.getProjectTriggers().forEach(function (trigger) {
    if (trigger.getHandlerFunction() === 'checkRegistrationIds') { ScriptApp.deleteTrigger(trigger); removed += 1; }
  });
  return { removed: removed };
}

/* -------------------------------------------------------------- public API */

/** The Google account the script runs as (the owner of the deployment). */
function accountEmail() {
  try { return text(Session.getEffectiveUser().getEmail()); } catch (e) { return ''; }
}

/**
 * A read-only self-check for organisers.
 *
 * It reports which spreadsheet this deployment writes to and which Google
 * account runs it, so a cutover to another account can be verified with a
 * single request instead of a guess. It returns no student data and no access
 * codes - only the database, the account and the event counts.
 *
 * When the database cannot be reached it says so and explains why, rather
 * than failing with a bare Google permission error. "reachable" is false in
 * that case, so a verifier can never mistake a broken deployment for a
 * working one.
 */
function status() {
  var base = {
    spreadsheetId: '',
    spreadsheetTitle: '',
    configuredSpreadsheetId: SPREADSHEET_ID,
    account: accountEmail(),
    registrations: 0,
    counts: {},
    reachable: false,
    problem: '',
    anomalies: []
  };
  var b;
  try {
    b = book();
  } catch (err) {
    base.problem = err && err.detail ? err.detail : (err && err.message ? err.message : 'the registration spreadsheet could not be reached');
    return base;
  }
  base.spreadsheetId = text(b.getId());
  base.spreadsheetTitle = text(b.getName());
  base.reachable = true;
  var registrations = rows(sheet(REGISTRATION), HEADERS[REGISTRATION].length);
  var expo = rows(sheet(EXPO), HEADERS[EXPO].length);
  EVENT_SHEETS.forEach(function (name) { base.counts[name] = activeCount(name, registrations, expo); });
  base.registrations = registrations.filter(function (r) { return text(r[12]).toLowerCase() === 'confirmed'; }).length;
  // The same prefix rule the sheet check enforces, read-only: a Confirmed row
  // whose ID does not match its events is listed, and fixed by the next check.
  registrations.forEach(function (r, i) {
    if (text(r[12]).toLowerCase() !== 'confirmed') return;
    var id = text(r[0]);
    var want = wantedPrefix(r);
    if (idPrefix(id) === want) return;
    base.anomalies.push('Registration row ' + (i + 2) + ': ' + id + ' should start with ' + want);
  });
  return base;
}

function publicEvents() {
  var names = EVENT_SHEETS.map(function (name) {
    var e = findEvent(name);
    return {
      name: name,
      eligibility: e ? text(e[2]) : '',
      status: e ? text(e[3]) : 'Open',
      deadline: e ? iso(e[5]) : ''
    };
  });
  return names;
}

function doGet() {
  try { return json({ ok: true, events: publicEvents() }); }
  catch (e) { return json({ ok: false, error: 'Event information is unavailable.' }); }
}

function doPost(e) {
  var lock = LockService.getScriptLock();
  try {
    var payload = JSON.parse((e && e.postData && e.postData.contents) || '{}');
    lock.waitLock(20000);
    var result;
    if (payload.action === 'register') { result = register(payload.data); checkRegistrationIds(); }
    else if (payload.action === 'lookup') result = lookup(payload.id);
    else if (payload.action === 'lookupEmail') result = lookupEmail(payload.email);
    else if (payload.action === 'checkPhone') result = checkPhone(payload.phone);
    else if (payload.action === 'update') { result = update(payload.id, payload.data); checkRegistrationIds(); }
    else if (payload.action === 'cancel') result = cancel(payload.id);
    else if (payload.action === 'status') result = status();
    else throw Error('Unknown request.');
    return json({ ok: true, result: result });
  } catch (err) {
    return json({ ok: false, error: (err && err.message) || 'Request failed. Please contact the organisers.' });
  } finally {
    if (lock.hasLock()) lock.releaseLock();
  }
}
