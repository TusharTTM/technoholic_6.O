'use strict';
if (window.self !== window.top) document.documentElement.classList.add('embedded');

/*
 * TECHNOHOLIC 6.O registration chat.
 *
 * Follows the organisers' chatbot instructions:
 *  - one question at a time, remembering earlier answers and never asking twice;
 *  - never asks Student/Teacher;
 *  - shows the official college list as one dropdown, with no degree/junior
 *    question: the college type is recorded from the list automatically;
 *  - allows several events at once, or "No Event" for attendees;
 *  - collects Project Expo team details only from the Team Head;
 *  - shows a full summary and saves only after explicit confirmation;
 *  - displays only event IDs returned by the backend (D1, P1, E1...);
 *  - never claims success when the backend fails.
 *
 * Rule questions are answered only from the uploaded rulebooks in
 * public/event-rules.js; nothing about events is invented.
 */

const url = window.TECHNOHOLIC_SHEETS_CONFIG.WEB_APP_URL;
const rulebook = window.TECHNOHOLIC_EVENT_RULES;
const ruleSearch = window.TECHNOHOLIC_RULES_SEARCH;
const collegeData = window.TECHNOHOLIC_COLLEGES;
const collegeList = (collegeData && collegeData.list) || [];
const OTHER_COLLEGE = (collegeData && collegeData.otherLabel) || 'Other College — Please enter your college name';
const OTHER_COLLEGE_TYPE = (collegeData && collegeData.otherType) || 'Other College';
const EVENT_LIST = ['Devibes AI', 'Prompt4Planet', 'EcoHype', 'Project Expo'];
const ATTEND_ONLY = 'No Event — Attending the fest only';
const MAIN_MENU = ['Register for the Fest', 'Event Information', 'FAQ / Help'];
const WELCOME = [
  'Welcome to TECHNOHOLIC 6.O! 🎉',
  'Sankalp: Recode the Future, Rebuild the Planet 🌍',
  "Let's get you registered for TECHNOHOLIC 6.O.",
  'How can I help you today?',
].join('\n');

const messages = document.querySelector('#chat-messages'), form = document.querySelector('#chat-form'), input = document.querySelector('#chat-input'), quick = document.querySelector('#quick-replies'), status = document.querySelector('#bot-status');
const collegeSelect = document.querySelector('#college-select');
const ruleConfig = (rulebook && rulebook.config) || [];
const ruleLabels = ruleConfig.map(row => row.buttonLabel);
const RULE_NAMES = ruleLabels.length ? ruleLabels : EVENT_LIST;
const ruleSummary = ruleConfig.map(row => row.shortName + ' — ' + row.event + ' (' + row.rulebook + ')').join('; ');
let state, data, mode, code, events = [], busy = false, skipCollegeSelect = false;

const labels = { name: 'full name', email: 'email address', college: 'college name', year: 'class / year', stream: 'department / stream' };

/* ------------------------------------------------------------------ output */

function say(message, outgoing = false) {
  const row = document.createElement('div');
  row.className = 'message-row ' + (outgoing ? 'user' : 'bot');
  const bubble = document.createElement('div');
  bubble.className = 'bubble';
  bubble.textContent = message;
  row.appendChild(bubble);
  messages.appendChild(row);
  messages.scrollTop = messages.scrollHeight;
}
function buttons(values) {
  quick.replaceChildren();
  values.forEach(value => {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'quick-reply';
    button.textContent = value;
    button.onclick = () => handle(value);
    quick.appendChild(button);
  });
}
function showReview() {
  const row = document.createElement('div');
  row.className = 'message-row bot';
  const bubble = document.createElement('div');
  bubble.className = 'bubble review-bubble';
  const title = document.createElement('strong');
  title.className = 'review-title';
  title.textContent = 'Please check your details. Would you like to confirm your registration or edit anything?';
  bubble.appendChild(title);
  const list = document.createElement('dl');
  list.className = 'review-list';
  const reviewLabels = { name: 'Full name', email: 'Email address', collegeType: 'College type', college: 'College name', year: 'Class / year', stream: 'Department / stream', events: 'Selected events', expo: 'Project Expo team' };
  // The college type is not asked about: it comes from the college that was picked.
  const values = {
    name: data.name, email: data.email, college: data.college,
    collegeType: data.collegeType && data.collegeType !== OTHER_COLLEGE_TYPE ? data.collegeType : null,
    year: data.year, stream: data.stream,
    events: data.events.length ? data.events.join(', ') : 'No Event — Attending the fest only',
    expo: data.expo ? data.expo.project + ' · ' + data.expo.members.length + ' member(s): ' + data.expo.members.join(', ') : null,
  };
  Object.keys(values).forEach(key => {
    if (values[key] === null || values[key] === undefined) return;
    const item = document.createElement('div');
    item.className = 'review-item';
    const term = document.createElement('dt');
    term.textContent = reviewLabels[key];
    const value = document.createElement('dd');
    value.textContent = values[key];
    item.appendChild(term);
    item.appendChild(value);
    list.appendChild(item);
  });
  bubble.appendChild(list);
  const hint = document.createElement('p');
  hint.className = 'review-hint';
  hint.textContent = 'To change something, type a correction such as "year: Second year" or "email: you@example.com", or choose Edit details. Nothing is saved until you confirm.';
  bubble.appendChild(hint);
  row.appendChild(bubble);
  messages.appendChild(row);
  messages.scrollTop = messages.scrollHeight;
}

/* -------------------------------------------------------------- college UI */

function showCollegePicker(options) {
  skipCollegeSelect = false;
  collegeSelect.replaceChildren();
  const placeholder = document.createElement('option');
  placeholder.value = '';
  placeholder.textContent = options.length ? 'Select your college' : 'No more colleges in this list';
  collegeSelect.appendChild(placeholder);
  options.forEach(name => {
    const option = document.createElement('option');
    option.value = name;
    const college = collegeData ? collegeData.match(name) : null;
    option.textContent = college && collegeData && collegeData.label ? collegeData.label(college) : name;
    collegeSelect.appendChild(option);
  });
  input.hidden = true;
  input.disabled = true;
  input.required = false;
  collegeSelect.hidden = false;
  collegeSelect.disabled = false;
  collegeSelect.required = true;
  collegeSelect.value = '';
}
function showCollegeTyping() {
  skipCollegeSelect = true;
  collegeSelect.hidden = true;
  collegeSelect.disabled = true;
  collegeSelect.required = false;
  input.hidden = false;
  input.disabled = false;
  input.required = true;
  input.focus();
  input.placeholder = 'Type your college name';
}
function hideCollegePicker() {
  skipCollegeSelect = false;
  collegeSelect.hidden = true;
  collegeSelect.disabled = true;
  collegeSelect.required = false;
  input.hidden = false;
  input.disabled = false;
  input.required = true;
  input.placeholder = 'Type a message';
}

/* ------------------------------------------------------------------- menus */

const menuItems = () => MAIN_MENU.slice();
function reset() {
  hideCollegePicker();
  state = 'menu';
  mode = '';
  code = '';
  data = {};
  messages.replaceChildren();
  say(WELCOME);
  buttons(menuItems());
}
function fail(message) { say(message); }
function backToMenu() {
  state = 'menu';
  say('Is there anything else I can help you with?');
  buttons(menuItems());
}

/* -------------------------------------------------------------- regulation */

function ruleEventNames() { return RULE_NAMES.slice(); }
function ruleEvent(name) { return rulebook ? rulebook.find(String(name)) : null; }
function ruleLine(event) { return event.name + (event.shortName ? ' · ' + event.shortName : '') + ' — ' + event.rulesTitle; }
function ruleDetails(event) {
  return [ruleLine(event), '', event.summary, '', ...event.meta.map(meta => meta.label + ': ' + meta.value)].join('\n');
}
function ruleDocument(event) {
  const lines = [ruleLine(event), '', event.summary, ''];
  event.sections.forEach((section, index) => {
    lines.push(index + 1 + '. ' + section.title);
    section.lines.forEach(line => lines.push('   • ' + line));
    lines.push('');
  });
  if (event.notes && event.notes.length) lines.push(...event.notes, '');
  lines.push("The organisers' decision is final.");
  return lines.join('\n').replace(/\n+$/, '');
}
function ruleAnswer(query) {
  const results = typeof ruleSearch === 'function' ? ruleSearch(query, 4) : [];
  if (!results.length) {
    say("I'm sorry, I don't have confirmed information about that yet. Please contact the TECHNOHOLIC 6.O organizing team.");
    state = 'rulesView';
    buttons([...ruleEventNames(), 'Main menu']);
    return false;
  }
  const lines = ['Here is what the official rulebook says:'];
  results.forEach((result, index) => {
    const owner = ruleEvent(result.eventName);
    lines.push('', index + 1 + '. ' + (owner ? owner.shortName + ' — ' : '') + result.eventName + ' · ' + result.sectionTitle, '   ' + result.line);
  });
  lines.push('', "This is a direct quotation from the uploaded rulebook. The organisers' decision is final.");
  say(lines.join('\n'));
  state = 'rulesView';
  buttons(['Ask another question', 'Main menu']);
  return true;
}
function rulePrompt() {
  state = 'rulesView';
  say("These events each have an official rulebook: " + (ruleSummary || 'Devibes AI, Prompt4Planet and EcoHype') + '. Which one would you like? You can also type a question, such as "how long should the reel be?"');
  buttons([...ruleEventNames(), 'Main menu']);
}

/* ---------------------------------------------------------- registration flow */

function requiredFields() {
  const fields = ['name', 'email', 'college', 'year', 'stream'];
  return fields;
}
function nextMissing() {
  const fields = requiredFields();
  return fields.find(key => !data[key]);
}
function askNext() {
  const missing = nextMissing();
  if (!missing) {
    if (!data.events) return askEvents();
    if (data.events.indexOf('Project Expo') !== -1 && !data.expo) return askExpo();
    return showSummary();
  }
  state = missing;
  hideCollegePicker();
  const questions = {
    name: 'What is your full name?',
    email: 'What is your email address?',
    year: 'Which class or year are you in?',
    stream: 'What is your department or stream?',
  };
  if (missing === 'college') {
    say('Please select your college from the list below, or choose “' + OTHER_COLLEGE + '”.');
    showCollegePicker(collegeList.map(college => college.name).concat([OTHER_COLLEGE]));
    buttons([]);
    return;
  }
  say(questions[missing]);
  buttons([]);
}
function askEvents() {
  state = 'events';
  say('Which events would you like to participate in? You can select more than one event.');
  buttons(EVENT_LIST.concat([ATTEND_ONLY]));
}
function askExpo() {
  state = 'expoHead';
  say('For Project Expo, only the Team Head should register the team. Are you the Team Head?');
  buttons(['Yes, I am the Team Head', 'No']);
}
function startExpoTeam() {
  data.expo = { project: '', size: null, members: [] };
  state = 'expoProject';
  say('What is your project name?');
  buttons([]);
}
function askExpoSize() {
  state = 'expoSize';
  say('How many members are in the team, including the Team Head? The maximum is 4.');
  buttons(['1', '2', '3', '4']);
}
function askExpoMembers(count) {
  data.expo.members = data.expo.members.slice(0, count);
  const index = data.expo.members.length;
  if (index >= count) return showSummary();
  if (index === 0) {
    data.expo.members[0] = data.name;
    return askExpoMembers(count);
  }
  state = 'expoMember';
  say('Please enter the name of team member ' + (index + 1) + '.');
  buttons([]);
}
function showSummary() {
  state = 'confirm';
  hideCollegePicker();
  showReview();
  buttons(['Confirm registration', 'Edit details', 'Start over']);
}

/* ---------------------------------------------------------------- validation */

function clean(value) { return String(value == null ? '' : value).trim(); }
function validate(key, raw) {
  const value = clean(raw);
  if (!value) throw Error('Please provide your ' + labels[key] + '.');
  if (value.length > 200) throw Error('Please keep your ' + labels[key] + ' under 200 characters.');
  if (key === 'email' && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value)) throw Error('Please provide a valid email address.');
  return value;
}

function parseEvents(raw) {
  const value = clean(raw).toLowerCase();
  if (!value || /^no event|attend|none|only attend/.test(value)) return [];
  const parts = value.split(/,|\+|\band\b|;|\//).map(part => clean(part)).filter(Boolean);
  const picked = [];
  parts.forEach(part => {
    const match = EVENT_LIST.find(name => name.toLowerCase() === part) ||
      EVENT_LIST.find(name => part === name.toLowerCase().replace(/\s+/g, '') ) ||
      EVENT_LIST.find(name => part.indexOf(name.toLowerCase()) === 0);
    if (!match) throw Error('Please choose from: ' + EVENT_LIST.join(', ') + ', or ' + ATTEND_ONLY + '.');
    if (picked.indexOf(match) === -1) picked.push(match);
  });
  return picked;
}

/* -------------------------------------------------------------- corrections */

const ALIASES = {
  name: 'name', 'full name': 'name', email: 'email', 'email address': 'email',
  college: 'college', 'college name': 'college',
  year: 'year', class: 'year', 'class/year': 'year',
  stream: 'stream', department: 'stream', 'department / stream': 'stream',
  events: 'events', event: 'events', project: 'project',
};
function applyPairs(message) {
  const pairs = message.split(/[;\n]/).map(item => item.trim()).filter(Boolean);
  if (!pairs.length || !pairs.every(pair => pair.indexOf(':') > 0)) return false;
  const parsed = pairs.map(pair => {
    const at = pair.indexOf(':');
    const label = pair.slice(0, at).trim().toLowerCase();
    if (label === 'college type' || label === 'collegetype') {
      throw Error('The college type now comes from the college you pick. Just say "college: <name>" instead.');
    }
    const key = ALIASES[label];
    if (!key) throw Error('Unknown detail: ' + pair.slice(0, at).trim());
    return [key, pair.slice(at + 1)];
  });
  const previous = JSON.parse(JSON.stringify(data));
  try {
    parsed.forEach(([key, value]) => {
      if (key === 'events') {
        data.events = parseEvents(value);
        if (data.events.indexOf('Project Expo') === -1) data.expo = null;
      } else if (key === 'project') {
        if (!data.expo) throw Error('Add Project Expo to your events first.');
        data.expo.project = validate('name', value);
      } else if (key === 'college') {
        const matched = collegeData ? collegeData.match(value) : null;
        data.college = validate('college', matched ? matched.name : value);
        data.collegeType = collegeTypeOf(data.college);
      } else {
        data[key] = validate(key, value);
      }
    });
  } catch (error) {
    data = previous;
    throw error;
  }
  return true;
}

/* -------------------------------------------------------------------- submit */

const NOT_CONNECTED = 'Registration is not connected yet, so nothing can be saved. Please contact the TECHNOHOLIC 6.O organizing team.';
async function request(payload) {
  if (!url) throw Error(NOT_CONNECTED);
  const response = await fetch(url, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify(payload), redirect: 'follow' });
  if (!response.ok) throw Error('The service could not be reached. Please contact the organisers.');
  const result = await response.json();
  if (!result.ok) {
    const error = result.error || '';
    // The old API asked for a college type. It is not asked for any more, so the
    // request only fails this way for a college that is not on the official list.
    if (/degree college or junior college/i.test(error)) {
      // The college is not on the official list, so there is no type to derive.
      throw Error('Nothing was saved: your college is not on the official list, so the registration system could not record it. Please contact the TECHNOHOLIC 6.O organizing team with your email address and they will register you.');
    }
    throw Error(error || 'Request failed.');
  }
  return result.result;
}
async function loadEvents() {
  if (!url) { status.textContent = 'Not connected'; return; }
  try {
    const response = await fetch(url);
    const payload = await response.json();
    if (!payload.ok) throw Error();
    events = payload.events || [];
    status.textContent = 'Connected';
  } catch (_) {
    status.textContent = 'Connection unavailable';
  }
}
function submitPayload() {
  const payload = {
    name: data.name, email: data.email, collegeType: data.collegeType, college: data.college,
    year: data.year, stream: data.stream, events: data.events,
  };
  if (data.events.indexOf('Project Expo') !== -1 && data.expo) payload.expo = { head: true, project: data.expo.project, size: data.expo.members.length, members: data.expo.members };
  return payload;
}
function confirmation(result) {
  const lines = ['Your registration for TECHNOHOLIC 6.O is confirmed! 🎉', ''];
  if (!result.events || !result.events.length) {
    lines.push('You are registered as attending the fest only, so no event ID was issued.');
  } else {
    lines.push('Your Event IDs:');
    result.events.forEach(entry => lines.push('• ' + entry.event + ': ' + entry.id));
  }
  // The private access code is deliberately NOT shown: it identifies the entry,
  // so it lives in the organisers' sheet and is only handed over on request.
  lines.push('', 'Your details are saved under your email address.');
  lines.push('Keep your event IDs safe — you will need them on the day. To change or cancel your entry, contact the TECHNOHOLIC 6.O organizing team and quote your email address.');
  lines.push('', 'We look forward to seeing you at TECHNOHOLIC 6.O! 🌍');
  return lines.join('\n');
}
function describeRegistration(result) {
  const type = result.collegeType && result.collegeType !== OTHER_COLLEGE_TYPE ? ' (' + result.collegeType + ')' : '';
  const lines = ['Here is your registration:', 'Name: ' + result.name, 'Email: ' + result.email, 'College: ' + result.college + type, 'Class / year: ' + result.year, 'Department: ' + result.stream, 'Status: ' + result.status];
  if (!result.events.length) lines.push('Events: no event — attending the fest only');
  else lines.push('Events & IDs: ' + result.events.map(entry => entry.event + ' ' + entry.id).join(', '));
  if (result.expo) lines.push('Project Expo team: ' + result.expo.project + ' (' + result.expo.members.join(', ') + ')');
  return lines.join('\n');
}

/* ------------------------------------------------------------------ handler */

async function handle(raw) {
  if (busy) return;
  const value = clean(raw);
  if (!value) return;
  say(value, true);
  input.value = '';
  buttons([]);
  try {
    if (value.toLowerCase() === 'start over') { reset(); return; }

    if (state === 'menu') {
      const lower = value.toLowerCase();
      if (lower === 'register' || lower === 'register for the fest' || lower === '1') {
        mode = 'register';
        data = { events: null, expo: null };
        hideCollegePicker();
        if (!url) say('Registration is not connected yet, so I can show you the steps but I cannot save anything. The organizing team will announce when registration opens.');
        say("Let's collect your details. You can also send several at once, like name: ...; email: ...");
        askNext();
      } else if (lower === 'event information' || lower === '2') {
        state = 'info';
        say('Which event would you like to know about?');
        buttons(EVENT_LIST);
      } else if (lower === 'faq' || lower === 'faq / help' || lower === 'help' || lower === '3') {
        say('I can help with registration, college selection, event IDs and the official event rules. For anything else: "I\'m sorry, I don\'t have confirmed information about that yet. Please contact the TECHNOHOLIC 6.O organizing team."');
        rulePrompt();
      } else if (lower === 'check registration' || lower === 'edit registration' || lower === 'cancel registration' || lower === 'update registration') {
        mode = lower.split(' ')[0];
        state = 'id';
        say('Please enter the private access code you received from the TECHNOHOLIC 6.O organizing team. If you were not given one, contact them with your email address and they will help.');
      } else if (value.length > 3 && typeof ruleSearch === 'function' && ruleSearch(value, 1).length) {
        ruleAnswer(value);
      } else {
        say('Please choose an option.');
        buttons(menuItems());
      }
      return;
    }

    if (state === 'info') {
      const name = EVENT_LIST.find(item => item.toLowerCase() === value.toLowerCase());
      if (!name) {
        const ruled = ruleEvent(value);
        if (!ruled) { say('Please choose a listed event.'); buttons(EVENT_LIST); return; }
      }
      const chosen = name || (ruleEvent(value) || {}).name;
      const official = events.find(entry => entry.name === chosen);
      const ruled = ruleEvent(chosen);
      infoEventName = chosen;
      if (!url) say('The live event status is not connected yet, so I can only show the official rulebook details below.');
      if (official && (official.description || official.date || official.venue)) {
        say([chosen, ...['description', 'date', 'time', 'venue', 'eligibility', 'status', 'deadline'].map(key => key + ': ' + (official[key] || 'not provided'))].join('\n'));
      }
      if (ruled) {
        say(ruleDetails(ruled));
        state = 'infoRules';
        buttons(['Read full rules', 'Register for the Fest', 'Main menu']);
      } else {
        say("I'm sorry, I don't have confirmed information about that yet. Please contact the TECHNOHOLIC 6.O organizing team.");
        state = 'menu';
        buttons(menuItems());
      }
      return;
    }

    if (state === 'infoRules') {
      const lower = value.toLowerCase();
      if (lower === 'main menu') { state = 'menu'; say('How can I help you today?'); buttons(menuItems()); return; }
      if (lower === 'register for the fest') { state = 'menu'; mode = 'register'; data = { events: null, expo: null }; askNext(); return; }
      if (lower === 'read full rules') {
        const ruled = infoEventName ? ruleEvent(infoEventName) : null;
        if (ruled) { say(ruleDocument(ruled)); state = 'rulesView'; buttons(['Ask another question', 'Main menu']); return; }
      }
      ruleAnswer(value);
      return;
    }

    if (state === 'rulesMenu' || state === 'rulesView') {
      const lower = value.toLowerCase();
      if (lower === 'main menu') { state = 'menu'; say('How can I help you today?'); buttons(menuItems()); return; }
      const chosen = ruleEvent(value);
      if (chosen) { say(ruleDocument(chosen)); state = 'rulesView'; buttons(['Ask another question', 'Main menu']); return; }
      if (lower === 'ask another question') { rulePrompt(); return; }
      ruleAnswer(value);
      return;
    }

    if (state === 'id') {
      if (!url) { say(NOT_CONNECTED + ' Nothing has been changed.'); backToMenu(); return; }
      busy = true;
      code = value;
      const result = await request({ action: 'lookup', id: code });
      busy = false;
      if (mode === 'check') {
        say(describeRegistration(result));
        backToMenu();
      } else if (mode === 'cancel') {
        state = 'cancelConfirm';
        say('Cancel your TECHNOHOLIC 6.O registration' + (result.events.length ? ' for ' + result.events.map(entry => entry.event).join(', ') : '') + '?');
        buttons(['Confirm cancellation', 'Main menu']);
      } else {
        if (result.status !== 'Confirmed') throw Error('This registration is not active.');
        data = {
          // Keep the type already on record; it is re-derived only if the
          // student changes their college.
          name: result.name, email: result.email, collegeType: result.collegeType || collegeTypeOf(result.college), college: result.college,
          year: result.year, stream: result.stream,
          events: result.events.map(entry => entry.event),
          expo: result.expo ? { project: result.expo.project, members: result.expo.members.slice() } : null,
        };
        mode = 'update';
        say('You can correct any detail before confirming. Type a correction such as "stream: Computer Science", or choose Edit details.');
        showSummary();
      }
      return;
    }

    if (state === 'cancelConfirm') {
      if (value.toLowerCase() !== 'confirm cancellation') {
        say('Please confirm the cancellation or choose Main menu. Nothing has been cancelled.');
        buttons(['Confirm cancellation', 'Main menu']);
        return;
      }
      busy = true;
      await request({ action: 'cancel', id: code });
      busy = false;
      say('Your registration has been cancelled. No event IDs are active for this entry.');
      backToMenu();
      return;
    }

    if (state === 'events') {
      const picked = parseEvents(value);
      data.events = picked;
      if (picked.indexOf('Project Expo') === -1) data.expo = null;
      if (picked.indexOf('Project Expo') !== -1 && !data.expo) return askExpo();
      return showSummary();
    }

    if (state === 'expoHead') {
      if (/^yes/i.test(value)) { startExpoTeam(); return; }
      if (/^no/i.test(value)) {
        data.events = data.events.filter(name => name !== 'Project Expo');
        say('Only the Team Head can register a Project Expo team, so Project Expo was removed from your selection.');
        return showSummary();
      }
      say('Please answer Yes or No.');
      buttons(['Yes, I am the Team Head', 'No']);
      return;
    }

    if (state === 'expoProject') {
      data.expo.project = validate('name', value);
      return askExpoSize();
    }

    if (state === 'expoSize') {
      const count = Number(value.replace(/[^0-9]/g, ''));
      if (!count || count < 1) throw Error('Please enter the number of team members, including the Team Head.');
      if (count > 4) throw Error('A Project Expo team can have a maximum of 4 members, including the Team Head. Please provide a valid team size.');
      data.expo.size = count;
      data.expo.members = [];
      return askExpoMembers(count);
    }

    if (state === 'expoMember') {
      const name = validate('name', value);
      if (data.expo.members.some(member => member.toLowerCase() === name.toLowerCase())) throw Error('Please provide each team member only once.');
      data.expo.members.push(name);
      return askExpoMembers(data.expo.size);
    }

    if (state === 'confirm') {
      const lower = value.toLowerCase();
      if (lower === 'edit details') {
        say('Which detail would you like to change? Type it as "field: value", for example "year: Second year" or "years: Second year". You can also type "events: EcoHype" to change your events.');
        buttons(['Name', 'Email', 'College', 'Class / year', 'Department / stream', 'Events', 'Project Expo', 'Back to summary']);
        state = 'editPick';
        return;
      }
      if (lower === 'confirm registration' || lower === 'confirm') {
        if (!url) {
          say('I can\'t save your registration yet because the registration system is not connected. Nothing has been saved and no event ID has been issued. Please contact the TECHNOHOLIC 6.O organizing team, or come back once registration opens.');
          buttons(['Main menu']);
          state = 'menu';
          return;
        }
        busy = true;
        const result = await request({ action: mode === 'update' ? 'update' : 'register', id: code, data: submitPayload() });
        busy = false;
        if (mode === 'update') {
          say('Your registration has been updated. Your event IDs are unchanged:' + (result.events.length ? '\n' + result.events.map(entry => '• ' + entry.event + ': ' + entry.id).join('\n') : ' attending the fest only.'));
        } else {
          say(confirmation(result));
        }
        backToMenu();
        return;
      }
      // Type-in corrections at the summary step: "year: Third year".
      if (applyPairs(value)) {
        say('Updated. Here is your revised summary.');
        return showSummary();
      }
      say('Please confirm your registration, edit your details, or start over. Nothing has been saved yet.');
      buttons(['Confirm registration', 'Edit details', 'Start over']);
      return;
    }

    if (state === 'editPick') {
      const lower = value.toLowerCase();
      if (lower === 'back to summary' || lower === 'main menu') return showSummary();
      const keys = { name: 'name', email: 'email', college: 'college', 'class / year': 'year', 'class/year': 'year', year: 'year', 'department / stream': 'stream', stream: 'stream', events: 'events', 'project expo': 'expo' };
      const key = keys[lower];
      if (!key) { say('Please choose one of the listed details, or type a correction like "year: Second year".'); return; }
      if (key === 'expo') {
        if (data.events.indexOf('Project Expo') === -1) { say('Project Expo is not in your selected events. Choose Events to change your selection.'); buttons(['Back to summary']); return; }
        data.expo = null;
        return askExpo();
      }
      if (key === 'events') return askEvents();
      data[key] = '';
      return askNext();
    }

    if (state === 'college' || state === 'collegeTyping') {
      return saveCollege(value);
    }

    /* One question at a time: the answer goes to the field currently asked. */
    if (['name', 'email', 'year', 'stream'].indexOf(state) !== -1) {
      data[state] = validate(state, value);
      return askNext();
    }

    if (applyPairs(value)) return askNext();
    throw Error('I did not understand that. Please answer the question, or type it as "field: value".');
  } catch (error) {
    busy = false;
    fail(error.message || 'Something went wrong. Please try again.');
    restoreButtons();
  }
}

let infoEventName = '';

/** The college type that goes with a college name: from the list, or Other. */
function collegeTypeOf(name) {
  const matched = collegeData ? collegeData.match(name) : null;
  return collegeData && collegeData.typeFor ? collegeData.typeFor(matched) : OTHER_COLLEGE_TYPE;
}

function saveCollege(value) {
  let college = value;
  if (college === OTHER_COLLEGE) {
    state = 'collegeTyping';
    showCollegeTyping();
    say('Please type your college name.');
    buttons([]);
    return;
  }
  const matched = collegeData ? collegeData.match(college) : null;
  if (matched) college = matched.name;
  else if (!skipCollegeSelect && state !== 'collegeTyping') {
    // A typed name that is not listed is still allowed, but say so once.
    say('This college is not in the official list. I will record it exactly as you typed it: ' + college);
  }
  data.college = validate('college', college);
  data.collegeType = collegeTypeOf(data.college);
  hideCollegePicker();
  return askNext();
}

function restoreButtons() {
  if (state === 'confirm') buttons(['Confirm registration', 'Edit details', 'Start over']);
  else if (state === 'menu') buttons(menuItems());
  else if (state === 'events') buttons(EVENT_LIST.concat([ATTEND_ONLY]));
  else if (state === 'expoHead') buttons(['Yes, I am the Team Head', 'No']);
  else if (state === 'expoSize') buttons(['1', '2', '3', '4']);
  else if (state === 'editPick') buttons(['Back to summary']);
  else if (state === 'rulesView' || state === 'rulesMenu') buttons(['Ask another question', 'Main menu']);
  else if (state === 'infoRules') buttons(['Read full rules', 'Register for the Fest', 'Main menu']);
  else if (state === 'cancelConfirm') buttons(['Confirm cancellation', 'Main menu']);
  else if (state === 'id') buttons(['Main menu']);
  else buttons([]);
}

/* ------------------------------------------------------------------ wiring */

form.addEventListener('submit', event => {
  event.preventDefault();
  if (state === 'college' && !skipCollegeSelect) {
    const picked = collegeSelect.value;
    if (!picked) { say('Please select your college from the list.'); buttons(['Start over']); return; }
    handle(picked);
    return;
  }
  handle(input.value);
});
collegeSelect.addEventListener('change', () => {
  if (!collegeSelect.value) return;
  const picked = collegeSelect.value;
  collegeSelect.value = '';
  handle(picked);
});
document.querySelector('#reset-chat').onclick = reset;
document.querySelector('#theme-toggle').onclick = () => {
  document.documentElement.dataset.theme = document.documentElement.dataset.theme === 'light' ? 'dark' : 'light';
};
reset();
loadEvents();
