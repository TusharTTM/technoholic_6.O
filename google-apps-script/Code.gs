/** TechnoHolic registration API. Bind to the registration database; deploy as a web app.
 * Only requests through this script are serialized. Restrict spreadsheet editing to organisers.
 * Registration IDs are bearer credentials: do not publish them or allow public sheet access.
 */
var STUDENTS = 'Student Registrations', PROJECTS = 'Project Expo', EVENTS = 'Events', LEGACY = 'Registrations';
var EVENT_NAMES = ['Devibes AI', 'Prompt4Planet', 'EcoHype', 'Project Expo'];
var HEADERS = {};
HEADERS[LEGACY] = ['Registration ID','Name / Team Leader','Email','College','Event','Phone Number','Team Members','Source','Registered At'];
HEADERS[STUDENTS] = ['Registration_ID','Full_Name','Email_Address','College_Name','Class_Year','Academic_Stream','Selected_Event','Project_Expo_Participation','Registration_Date','Registration_Status','Last_Updated','Private_Access_Code'];
HEADERS[PROJECTS] = ['Project_Registration_ID','Main_Registration_ID','Team_Head_Name','Team_Head_Email','College_Name','Project_Name','Number_Of_Members','Member_1_Name','Member_2_Name','Member_3_Name','Member_4_Name','Registration_Date','Registration_Status','Last_Updated'];
HEADERS[EVENTS] = ['Event_ID','Event_Name','Event_Description','Event_Date','Event_Time','Venue','Eligibility','Registration_Status','Maximum_Participants','Current_Registrations','Available_Seats','Registration_Deadline'];

function json(value) { return ContentService.createTextOutput(JSON.stringify(value)).setMimeType(ContentService.MimeType.JSON); }
function sheet(name) {
  var s = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(name);
  if (!s || s.getLastColumn() < HEADERS[name].length || s.getRange(1, 1, 1, HEADERS[name].length).getValues()[0].some(function(v, i) { return v !== HEADERS[name][i]; })) throw Error('Database schema is not configured.');
  return s;
}
function rows(s, width) { return s.getLastRow() < 2 ? [] : s.getRange(2, 1, s.getLastRow() - 1, width).getValues(); }
function text(v) { return String(v == null ? '' : v).trim(); }
function safe(v) { var s = text(v); return /^[=+\-@]/.test(s) ? "'" + s : s; }
function need(v, label) { var s = text(v); if (!s || s.length > 200) throw Error('Please provide a valid ' + label + '.'); return s; }
function cleanEmail(v) { var s = need(v, 'email').toLowerCase(); if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(s)) throw Error('Please provide a valid email address.'); return s; }
function iso(v) { return v instanceof Date ? v.toISOString() : text(v); }
function eventRows() { return rows(sheet(EVENTS), 12); }
function findEvent(name) { var found = eventRows().filter(function(r) { return text(r[1]) === name; }); if (found.length !== 1) throw Error('Event information is not configured. Please contact the organisers.'); return found[0]; }
function legacyRows() { return rows(sheet(LEGACY), 9); }
function legacyCount(name) { return legacyRows().filter(function(r) { return text(r[0]) && text(r[4]).toLowerCase() === name.toLowerCase(); }).length; }
function legacyDuplicate(email, targets) { return legacyRows().some(function(r) { return text(r[2]).toLowerCase() === email && targets.some(function(name) { return text(r[4]).toLowerCase() === name.toLowerCase(); }); }); }
function activeCounts(studentRows, projectRows, name) {
  var previous = legacyCount(name);
  if (name === 'Project Expo') return previous + projectRows.filter(function(r) { return text(r[12]).toLowerCase() === 'confirmed'; }).length;
  return previous + studentRows.filter(function(r) { return text(r[9]).toLowerCase() === 'confirmed' && text(r[6]) === name; }).length;
}
function availability(name, studentRows, projectRows) {
  var e = findEvent(name), max = Number(e[8]), count = activeCounts(studentRows, projectRows, name), deadline = e[11] instanceof Date ? e[11] : new Date(e[11]);
  var hasMax = text(e[8]) !== '';
  if (text(e[7]).toLowerCase() !== 'open' || (hasMax && (!Number.isInteger(max) || max < 1 || count >= max)) || !text(e[11]) || isNaN(deadline.getTime()) || deadline.getTime() < Date.now()) throw Error(name + ' registration is not currently available. Please contact the organisers.');
  return e;
}
function updateCounts() {
  var es = sheet(EVENTS), ss = rows(sheet(STUDENTS), 11), ps = rows(sheet(PROJECTS), 14), events = rows(es, 12);
  events.forEach(function(e, i) { var name = text(e[1]); if (EVENT_NAMES.indexOf(name) < 0) return; var count = activeCounts(ss, ps, name), max = Number(e[8]), seats = text(e[8]) !== '' && Number.isInteger(max) && max >= 0 ? Math.max(0, max - count) : ''; es.getRange(i + 2, 10, 1, 2).setValues([[count, seats]]); SpreadsheetApp.flush(); if (!sameRow(es.getRange(i + 2, 10, 1, 2).getValues()[0], [count, seats])) throw Error('Event counts could not be verified.'); });
}
function validateStudent(d) {
  var r = { name: need(d.name, 'full name'), email: cleanEmail(d.email), college: need(d.college, 'college name'), year: need(d.year, 'class or academic year'), stream: need(d.stream, 'academic stream'), event: need(d.event, 'event'), expo: d.expo };
  if (EVENT_NAMES.indexOf(r.event) < 0) throw Error('Please choose a listed event.');
  if (r.expo !== true && r.expo !== false) throw Error('Please answer Yes or No for Project Expo.');
  if (r.event === 'Project Expo' && !r.expo) throw Error('Project Expo participation must be Yes when Project Expo is selected.');
  if (r.expo) {
    if (d.head !== true) throw Error('Project Expo registration must be submitted by the Team Head.');
    r.project = need(d.project, 'project name'); r.members = d.members;
    if (!Array.isArray(r.members) || r.members.length < 1 || r.members.length > 4) throw Error('Project Expo allows a maximum of 4 members per team, including the Team Head. Please provide the correct team details.');
    r.members = r.members.map(function(n) { return need(n, 'team member name'); });
    if (r.members[0].toLowerCase() !== r.name.toLowerCase()) throw Error('Member 1 must be the Team Head.');
    if (new Set(r.members.map(function(n) { return n.toLowerCase(); })).size !== r.members.length) throw Error('Please provide each team member only once.');
    if (r.members.length === 1 && !text(findEvent('Project Expo')[6]).split(/\r?\n/).some(function(line) { return line.trim().toLowerCase() === 'individual projects permitted'; })) throw Error('Individual Project Expo eligibility has not been confirmed. Please contact the organisers.');
  }
  return r;
}
function publicEvents() { return eventRows().filter(function(r) { return EVENT_NAMES.indexOf(text(r[1])) !== -1; }).map(function(r) { return {name:text(r[1]), description:text(r[2]), date:iso(r[3]), time:iso(r[4]), venue:text(r[5]), eligibility:text(r[6]), status:text(r[7]), deadline:iso(r[11])}; }); }
function doGet() { try { return json({ok:true, events:publicEvents()}); } catch(e) { return json({ok:false, error:'Event information is unavailable.'}); } }
function doPost(e) {
  var lock = LockService.getScriptLock();
  try {
    var p = JSON.parse(e.postData.contents); lock.waitLock(20000);
    var result;
    if (p.action === 'register') result = register(p.data);
    else if (p.action === 'lookup') result = lookup(p.id);
    else if (p.action === 'cancel') result = cancel(p.id);
    else if (p.action === 'update') result = update(p.id, p.data);
    else throw Error('Unknown request.');
    return json({ok:true, result:result});
  } catch(err) { return json({ok:false, error:err.message || 'Request failed.'}); }
  finally { if (lock.hasLock()) lock.releaseLock(); }
}
function sameRow(actual, expected) { return expected.every(function(v, i) { return String(actual[i] == null ? '' : actual[i]) === String(v == null ? '' : v); }); }
function token() { return Utilities.getUuid().replace(/-/g, '') + Utilities.getUuid().replace(/-/g, ''); }
function registration(id) {
  id = text(id); if (!/^[a-f0-9]{64}$/i.test(id)) throw Error('Registration not found.');
  var s = sheet(STUDENTS), all = rows(s, 12), index = all.findIndex(function(r) { return text(r[11]) === id || (!text(r[11]) && text(r[0]) === id); });
  if (index < 0) throw Error('Registration not found.');
  var ps = sheet(PROJECTS), pr = rows(ps, 14), pi = pr.findIndex(function(r) { return text(r[1]) === text(all[index][0]); });
  return {s:s, row:all[index], index:index+2, ps:ps, project:pi < 0 ? null : pr[pi], projectIndex:pi+2};
}
function shortId(event, studentRows) {
  var prefix = event === 'Project Expo' ? 'T' : event.charAt(0).toUpperCase(), used = studentRows.concat(legacyRows());
  var max = 6000;
  used.forEach(function(r) { var match = text(r[0]).toUpperCase().match(/^([A-Z])(\d+)$/); if (match && match[1] === prefix) max = Math.max(max, Number(match[2])); });
  return prefix + (max + 1);
}
function register(data) {
  var d = validateStudent(data || {}), s = sheet(STUDENTS), ps = sheet(PROJECTS), sr = rows(s, 11), pr = rows(ps, 14);
  var targets = d.event === 'Project Expo' ? ['Project Expo'] : d.expo ? [d.event, 'Project Expo'] : [d.event];
  if (legacyDuplicate(d.email, targets)) throw Error('An existing registration may already exist for this email and event. Please contact the organisers.');
  if (sr.some(function(r) { return text(r[2]).toLowerCase() === d.email && text(r[9]).toLowerCase() === 'confirmed' && (text(r[6]) === d.event || (d.expo && text(r[7]).toLowerCase() === 'yes')); })) throw Error('An active registration already exists for this email and event.');
  targets.forEach(function(n) { availability(n, sr, pr); });
  var id = shortId(d.event, sr), accessCode = token(), now = new Date().toISOString(), student = [id,safe(d.name),safe(d.email),safe(d.college),safe(d.year),safe(d.stream),d.event,d.expo ? 'Yes':'No',now,'Confirmed',now,accessCode];
  var project = d.expo ? [token(),id,safe(d.name),safe(d.email),safe(d.college),safe(d.project),d.members.length,safe(d.members[0]),safe(d.members[1]),safe(d.members[2]),safe(d.members[3]),now,'Confirmed',now] : null;
  var studentRow = s.getLastRow()+1, projectRow = ps.getLastRow()+1;
  try {
    s.getRange(studentRow,1,1,12).setValues([student]); if (project) ps.getRange(projectRow,1,1,14).setValues([project]); SpreadsheetApp.flush();
    if (!sameRow(s.getRange(studentRow,1,1,12).getValues()[0], student) || (project && !sameRow(ps.getRange(projectRow,1,1,14).getValues()[0], project))) throw Error('Could not verify registration.');
    updateCounts(); SpreadsheetApp.flush();
  } catch (err) {
    // Keep a trace rather than deleting possibly-written rows. Never count incomplete submissions.
    try { if (text(s.getRange(studentRow,1).getValue()) === id) s.getRange(studentRow,10).setValue('Incomplete'); if (project && text(ps.getRange(projectRow,2).getValue()) === id) ps.getRange(projectRow,13).setValue('Incomplete'); updateCounts(); } catch (_) {}
    throw Error('Registration could not be confirmed. Please contact the organisers before retrying.');
  }
  return {id:id, accessCode:accessCode, status:'Confirmed'};
}
function lookup(id) {
  var x = registration(id), r = x.row, p = x.project;
  return {id:text(r[0]), name:text(r[1]), email:text(r[2]), college:text(r[3]), year:text(r[4]), stream:text(r[5]), event:text(r[6]), expo:text(r[7]) === 'Yes', status:text(r[9]), project:p ? text(p[5]) : '', members:p ? p.slice(7,7+Number(p[6])).map(text) : []};
}
function cancel(id) {
  var x = registration(id); if (text(x.row[9]) !== 'Confirmed') throw Error('This registration is not active.');
  var now = new Date().toISOString();
  try { x.s.getRange(x.index,10,1,2).setValues([['Cancelled',now]]); if (x.project) x.ps.getRange(x.projectIndex,13,1,2).setValues([['Cancelled',now]]); updateCounts(); SpreadsheetApp.flush(); }
  catch (e) { throw Error('Cancellation could not be verified. Please contact the organisers.'); }
  if (text(x.s.getRange(x.index,10).getValue()) !== 'Cancelled' || (x.project && text(x.ps.getRange(x.projectIndex,13).getValue()) !== 'Cancelled')) throw Error('Cancellation could not be verified. Please contact the organisers.');
  return {status:'Cancelled'};
}
function update(id, data) {
  var x = registration(id); if (text(x.row[9]) !== 'Confirmed') throw Error('This registration is not active.');
  var old = lookup(id), d = validateStudent(Object.assign({}, old, {head:old.expo}, data || {}, {event:old.event, expo:old.expo}));
  var targets = d.event === 'Project Expo' ? ['Project Expo'] : d.expo ? [d.event, 'Project Expo'] : [d.event];
  if (legacyDuplicate(d.email, targets)) throw Error('An existing registration may already exist for this email and event. Please contact the organisers.');
  var others = rows(x.s,11); if (others.some(function(r) { return text(r[0]) !== text(x.row[0]) && text(r[2]).toLowerCase() === d.email && text(r[9]).toLowerCase() === 'confirmed' && (text(r[6]) === d.event || (d.expo && text(r[7]) === 'Yes')); })) throw Error('An active registration already exists for this email and event.');
  var now = new Date().toISOString(), row = x.row.slice(); row[1]=safe(d.name); row[2]=safe(d.email); row[3]=safe(d.college); row[4]=safe(d.year); row[5]=safe(d.stream); row[10]=now;
  var project = x.project && x.project.slice(); if (d.expo && !project) throw Error('Project record is missing. Please contact the organisers.');
  if (project) { project[2]=safe(d.name); project[3]=safe(d.email); project[4]=safe(d.college); project[5]=safe(d.project); project[6]=d.members.length; for (var i=0;i<4;i++) project[7+i]=safe(d.members[i]); project[13]=now; }
  try { x.s.getRange(x.index,1,1,12).setValues([row]); if (project) x.ps.getRange(x.projectIndex,1,1,14).setValues([project]); SpreadsheetApp.flush(); if (!sameRow(x.s.getRange(x.index,1,1,12).getValues()[0], row) || (project && !sameRow(x.ps.getRange(x.projectIndex,1,1,14).getValues()[0], project))) throw Error('Verification failed'); }
  catch(e) { try { x.s.getRange(x.index,1,1,12).setValues([x.row]); if (x.project) x.ps.getRange(x.projectIndex,1,1,14).setValues([x.project]); SpreadsheetApp.flush(); } catch (_) {} throw Error('Update could not be verified. Please contact the organisers.'); }
  return lookup(id);
}
