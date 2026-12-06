/**
 * Technoholic 6.0 — Google Sheets receiver for website registrations.
 *
 * Deploy this file as a Web App bound to the "Technoholic 6.0 — Registrations"
 * spreadsheet (see GOOGLE_SHEETS_SETUP.md). The website POSTs each new
 * registration here; this script appends it as a row in the "Registrations"
 * tab. Rows are de-duplicated by Registration ID, so retries and
 * "Sync all" re-sends never create duplicates.
 *
 * Actions:
 *   GET  ?action=ping            -> { ok: true, ... } (connection test)
 *   POST { action: 'append', record }   -> append one registration
 *   POST { action: 'batch',  records }  -> append many (admin "Sync all")
 *   POST { action: 'delete', id }       -> delete a row by Registration ID
 *
 * Optional secret: if the SHEETS_SECRET script property is set (Project
 * Settings -> Script properties), every POST must include the same `secret`
 * value. The website sends it from public/google-sheets-config.js.
 */

var SHEET_NAME = 'Registrations';
var HEADERS = [
  'Registration ID',
  'Name / Team Leader',
  'Email',
  'College',
  'Event',
  'Phone Number',
  'Team Members',
  'Source',
  'Registered At',
];
var SECRET_PROPERTY = 'SHEETS_SECRET';

function doGet(e) {
  var action = (e && e.parameter && e.parameter.action) || 'ping';
  if (action === 'ping') {
    return jsonResponse({
      ok: true,
      service: 'technoholic-sheets',
      sheet: SHEET_NAME,
      time: new Date().toISOString(),
    });
  }
  return jsonResponse({ ok: false, error: 'Unknown action: ' + action });
}

function doPost(e) {
  var payload;
  try {
    payload = JSON.parse(e.postData.contents);
  } catch (err) {
    return jsonResponse({ ok: false, error: 'Invalid JSON body.' });
  }

  if (!checkSecret(payload)) {
    return jsonResponse({ ok: false, error: 'Invalid secret.' });
  }

  var sheet = getRegistrationsSheet();
  var action = payload.action || 'append';

  if (action === 'append') {
    var result = appendRecord(sheet, payload.record);
    return jsonResponse({ ok: true, appended: result.appended ? 1 : 0, skipped: result.appended ? 0 : 1 });
  }

  if (action === 'batch') {
    var records = Array.isArray(payload.records) ? payload.records : [];
    var appended = 0;
    var skipped = 0;
    for (var i = 0; i < records.length; i++) {
      if (appendRecord(sheet, records[i]).appended) appended++;
      else skipped++;
    }
    return jsonResponse({ ok: true, appended: appended, skipped: skipped });
  }

  if (action === 'delete') {
    var deleted = deleteById(sheet, payload.id);
    return jsonResponse({ ok: true, deleted: deleted ? 1 : 0 });
  }

  return jsonResponse({ ok: false, error: 'Unknown action: ' + action });
}

/* ---------------- helpers ---------------- */

function getRegistrationsSheet() {
  var spreadsheet = SpreadsheetApp.getActiveSpreadsheet();
  var sheet = spreadsheet.getSheetByName(SHEET_NAME);
  if (!sheet) {
    sheet = spreadsheet.insertSheet(SHEET_NAME);
  }
  ensureHeaders(sheet);
  return sheet;
}

function ensureHeaders(sheet) {
  var lastRow = sheet.getLastRow();
  if (lastRow === 0) {
    sheet.getRange(1, 1, 1, HEADERS.length).setValues([HEADERS]);
    sheet.setFrozenRows(1);
    return;
  }
  // If the first row is not our header row, prepend it so columns line up.
  var firstRow = sheet.getRange(1, 1, 1, HEADERS.length).getValues()[0];
  var matches = HEADERS.every(function (h, i) { return String(firstRow[i] || '') === h; });
  if (!matches) {
    sheet.insertRowBefore(1);
    sheet.getRange(1, 1, 1, HEADERS.length).setValues([HEADERS]);
    sheet.setFrozenRows(1);
  }
}

function recordToRow(record) {
  if (!record || !record.id) return null;
  var name = record.event === 'Project Expo'
    ? (record.teamLeaderName || record.fullName || '')
    : (record.fullName || '');
  var teamMembers = Array.isArray(record.teamMembers) ? record.teamMembers.join('; ') : '';
  return [
    String(record.id),
    String(name),
    String(record.email || ''),
    String(record.collegeName || ''),
    String(record.event || ''),
    String(record.phoneNumber || ''),
    teamMembers,
    String(record.source || 'Website Bot'),
    String(record.registeredAt || new Date().toISOString()),
  ];
}

function appendRecord(sheet, record) {
  var row = recordToRow(record);
  if (!row) return { appended: false };
  var lastRow = sheet.getLastRow();
  if (lastRow > 1) {
    var ids = sheet.getRange(2, 1, lastRow - 1, 1).getValues().map(function (r) { return String(r[0]); });
    if (ids.indexOf(row[0]) !== -1) return { appended: false }; // duplicate
  }
  sheet.appendRow(row);
  return { appended: true };
}

function deleteById(sheet, id) {
  if (!id) return false;
  var lastRow = sheet.getLastRow();
  if (lastRow < 2) return false;
  var ids = sheet.getRange(2, 1, lastRow - 1, 1).getValues().map(function (r) { return String(r[0]); });
  var index = ids.indexOf(String(id));
  if (index === -1) return false;
  sheet.deleteRow(index + 2);
  return true;
}

function checkSecret(payload) {
  var expected = PropertiesService.getScriptProperties().getProperty(SECRET_PROPERTY);
  if (!expected) return true; // no secret configured — accept everything
  return String(payload.secret || '') === expected;
}

function jsonResponse(obj) {
  return ContentService
    .createTextOutput(JSON.stringify(obj))
    .setMimeType(ContentService.MimeType.JSON);
}
