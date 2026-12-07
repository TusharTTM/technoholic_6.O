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
 *  - asks whether the person is a visitor or competition participant;
 *  - lets competition participants pick several technoholic events, without a
 *    "No Event" option;
 *  - asks about Project Expo and accepts a team entry only from its Team Head;
 *  - shows a full summary and saves only after explicit confirmation;
 *  - shows only the IDs the backend issues: a Registration_ID of V1, V2... for
 *    a visitor or T1, T2... for a competition participant, plus D1 (Devibes
 *    AI), P1 (Prompt4Planet), E1 (EcoHype) and H1 (Project Expo) per event;
 *  - never claims success when the backend fails.
 *
 * The chat covers three things: registering, the official details of an event
 * and a student's own registration IDs. It does not answer questions about
 * the rulebooks — the organising team handles those.
 */

const config = window.TECHNOHOLIC_SHEETS_CONFIG || {};
// The primary backend, and an optional fallback used only when the primary
// cannot be reached. This keeps the site saving registrations across the move
// of the database to the new Google account.
const urls = [config.WEB_APP_URL, config.FALLBACK_WEB_APP_URL].filter(Boolean);
const url = urls[0] || '';
const rulebook = window.TECHNOHOLIC_EVENT_RULES;
const collegeData = window.TECHNOHOLIC_COLLEGES;
const collegeList = (collegeData && collegeData.list) || [];
const OTHER_COLLEGE_TYPE = (collegeData && collegeData.otherType) || 'Other College';
// The three technoholic events a student picks from. Project Expo is a
// separate yes/no question, so it is not part of this list.
const TECH_EVENTS = ['Devibes AI', 'Prompt4Planet', 'EcoHype'];
const EXPO_EVENT = 'Project Expo';
const EVENT_LIST = TECH_EVENTS.concat([EXPO_EVENT]);
const MAIN_MENU = ['Register for the Fest', 'Event Information'];
const UNKNOWN = "I'm sorry, I don't have confirmed information about that yet. Please contact the TECHNOHOLIC 6.O organizing team.";
const WELCOME = [
  'Welcome to TECHNOHOLIC 6.O! 🎉',
  'Sankalp: Recode the Future, Rebuild the Planet 🌍',
  "Let's get you registered for TECHNOHOLIC 6.O.",
  'How can I help you today?',
].join('\n');

const messages = document.querySelector('#chat-messages'), form = document.querySelector('#chat-form'), input = document.querySelector('#chat-input'), quick = document.querySelector('#quick-replies'), status = document.querySelector('#bot-status');
const collegeSelect = document.querySelector('#college-select');
let state, data, mode, code, events = [], busy = false, current = null;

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
/* A button is either a plain label or an object: {text, selected, onClick}. */
function buttons(items) {
  quick.replaceChildren();
  quick.removeAttribute('role');
  quick.setAttribute('aria-label', 'Suggested replies');
  items.forEach(item => {
    const spec = typeof item === 'string' ? { text: item, value: item } : item;
    const button = document.createElement('button');
    button.type = 'button';
    button.className = spec.className || (spec.selected ? 'quick-reply is-selected' : 'quick-reply');
    button.textContent = spec.text;
    if (spec.selected) button.setAttribute('aria-pressed', 'true');
    button.onclick = () => (spec.onClick ? spec.onClick() : handle(spec.value));
    quick.appendChild(button);
  });
}
function radioChoices(items, label) {
  quick.replaceChildren();
  quick.setAttribute('role', 'radiogroup');
  quick.setAttribute('aria-label', label);
  items.forEach((item, index) => {
    const spec = typeof item === 'string' ? { text: item, value: item } : item;
    const radio = document.createElement('button');
    radio.type = 'button';
    radio.className = 'quick-reply radio-option';
    radio.setAttribute('role', 'radio');
    radio.setAttribute('aria-checked', 'false');
    radio.setAttribute('aria-label', spec.text);
    radio.tabIndex = index === 0 ? 0 : -1;
    radio.textContent = spec.text;
    radio.onclick = () => handle(spec.value);
    radio.onkeydown = event => {
      const direction = event.key === 'ArrowRight' || event.key === 'ArrowDown' ? 1 :
        event.key === 'ArrowLeft' || event.key === 'ArrowUp' ? -1 : 0;
      if (!direction) return;
      event.preventDefault();
      const next = (index + direction + items.length) % items.length;
      quick.children.forEach((choice, choiceIndex) => { choice.tabIndex = choiceIndex === next ? 0 : -1; });
      quick.children[next].focus();
    };
    quick.appendChild(radio);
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
  const reviewLabels = { registrationType: 'Registration type', name: 'Full name', email: 'Email address', collegeType: 'College type', college: 'College name', year: 'Class / year', stream: 'Department / stream', events: 'Selected events', expo: 'Project Expo team' };
  // The college type is not asked about: it comes from the college that was picked.
  const values = {
    registrationType: data.registrationType,
    name: data.name, email: data.email, college: data.college,
    collegeType: data.collegeType && data.collegeType !== OTHER_COLLEGE_TYPE ? data.collegeType : null,
    year: data.year, stream: data.stream,
    events: selectedEvents().length ? selectedEvents().join(', ') : (data.registrationType === 'Visitor' ? 'Visitor — attending the fest' : 'Attending the fest only'),
    expo: expoComplete() ? data.expo.head + ' (Team Head) · ' + data.expo.project + ' · ' + data.expo.members.length + ' member(s): ' + data.expo.members.join(', ') : null,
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
  collegeSelect.replaceChildren();
  const placeholder = document.createElement('option');
  placeholder.value = '';
  placeholder.textContent = 'Select your college';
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
  collegeSelect.setAttribute('aria-required', 'true');
  collegeSelect.value = '';
  form.className = 'chat-compose has-picker';
}
function hideCollegePicker() {
  collegeSelect.hidden = true;
  collegeSelect.disabled = true;
  collegeSelect.required = false;
  input.hidden = false;
  input.disabled = false;
  input.required = true;
  input.placeholder = 'Type a message';
  form.className = 'chat-compose';
}

/* ------------------------------------------------------------------- menus */

const menuItems = () => MAIN_MENU.slice();
function reset() {
  hideCollegePicker();
  state = 'menu';
  mode = '';
  code = '';
  current = null;
  data = {};
  messages.replaceChildren();
  say(WELCOME);
  buttons(menuItems());
}
function fail(message) { say(message); }
function backToMenu() {
  state = 'menu';
  current = null;
  say('Is there anything else I can help you with?');
  buttons(menuItems());
}

/* ---------------------------------------------------------- event information */

function ruleEvent(name) { return rulebook ? rulebook.find(String(name)) : null; }
function eventDetails(name) {
  const ruled = ruleEvent(name);
  const official = events.find(entry => entry.name === name);
  const lines = [ruled ? name + ' — ' + ruled.rulesTitle : name];
  if (official) {
    lines.push('Status: ' + (official.status || 'not provided'));
    lines.push('Registration deadline: ' + (official.deadline || 'not provided'));
    if (official.description) lines.push('About: ' + official.description);
    if (official.date) lines.push('Date: ' + official.date);
    if (official.time) lines.push('Time: ' + official.time);
    if (official.venue) lines.push('Venue: ' + official.venue);
    if (official.eligibility) lines.push('Eligibility: ' + official.eligibility);
  }
  if (ruled) {
    lines.push('', ruled.summary);
    ruled.meta.forEach(meta => lines.push(meta.label + ': ' + meta.value));
  }
  return lines.join('\n');
}
function askEvent() {
  state = 'info';
  say('Which event would you like to know about?');
  buttons(EVENT_LIST);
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
    if (!data.registrationType) return askRegistrationType();
    if (data.registrationType === 'Visitor') return showSummary();
    if (!Array.isArray(data.events)) return askEvents();
    if (data.expoParticipating === null || data.expoParticipating === undefined) return askExpoParticipation();
    if (data.expoParticipating && data.isTeamHead === null) return askExpoHead();
    if (data.expoParticipating && !expoComplete()) return askExpoProject();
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
    say('Please select your college from the list below.');
    showCollegePicker(collegeList.map(college => college.name));
    buttons([]);
    return;
  }
  say(questions[missing]);
  buttons([]);
}

/* ----------------------------------------------------------- attendee type */

function askRegistrationType() {
  state = 'registrationType';
  say('Are you a visitor or a competition participant?');
  radioChoices(['Visitor', 'Competition Participant'], 'Registration type');
}
function chooseRegistrationType(type) {
  data.registrationType = type;
  if (type === 'Visitor') {
    data.events = [];
    data.attendOnly = true;
    data.expoParticipating = false;
    data.isTeamHead = false;
    return askNext();
  }
  data.events = null;
  data.attendOnly = false;
  data.expoParticipating = null;
  data.isTeamHead = null;
  return askNext();
}

/* ---------------------------------------------------------------- the events */

function askEvents() {
  state = 'events';
  if (!Array.isArray(data.events)) data.events = [];
  say('Which events would you like to participate in? Tap each event you want — you can choose more than one — and then choose Done.');
  renderEventChoices();
}
function renderEventChoices() {
  const picked = data.events || [];
  const items = TECH_EVENTS.map(name => ({
    text: (picked.indexOf(name) !== -1 ? '✓ ' : '') + name,
    selected: picked.indexOf(name) !== -1,
    onClick: () => toggleEvent(name),
  }));
  items.push({ text: 'Done', className: 'quick-reply is-action', onClick: () => doneChoosingEvents() });
  buttons(items);
}
function toggleEvent(name) {
  const picked = data.events;
  const index = picked.indexOf(name);
  if (index === -1) picked.push(name); else picked.splice(index, 1);
  data.attendOnly = false;
  renderEventChoices();
}
function doneChoosingEvents() {
  if (data.expoParticipating === true) {
    if (data.isTeamHead === true && expoComplete()) return showSummary();
    return askExpoHead();
  }
  return askExpoParticipation();
}

/* ------------------------------------------------------- project expo question */

function askExpoParticipation() {
  state = 'expoAsk';
  say('Are you participating in Project Expo?');
  radioChoices(['Yes', 'No'], 'Project Expo participation');
}
function noExpo() {
  data.expoParticipating = false;
  data.isTeamHead = false;
  data.expo = null;
  data.attendOnly = !data.events.length;
  if (data.attendOnly) data.registrationType = 'Visitor';
  return showSummary();
}
function yesExpo() {
  data.expoParticipating = true;
  data.attendOnly = false;
  if (expoComplete()) return showSummary();
  return askExpoHead();
}
function askExpoHead() {
  state = 'expoHeadAsk';
  say('Are you the Team Head? Only the Team Head can register the team for Project Expo.');
  radioChoices(['Yes', 'No'], 'Are you the Team Head?');
}
function noExpoHead() {
  data.expoParticipating = false;
  data.isTeamHead = false;
  data.expo = null;
  data.attendOnly = !data.events.length;
  if (data.attendOnly) data.registrationType = 'Visitor';
  say('Only the Team Head can register a Project Expo team. Please ask your Team Head to submit the team registration. We will continue without Project Expo.');
  return showSummary();
}
function yesExpoHead() {
  data.isTeamHead = true;
  data.expo = { head: data.name, project: '', size: null, members: [data.name] };
  return askExpoProject();
}

/* -------------------------------------------------------------- project expo */

function askExpoProject() {
  state = 'expoProject';
  if (!data.expo || !data.isTeamHead) return askExpoHead();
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
  if (!data.expo.members.length) data.expo.members.push(data.expo.head);
  if (data.expo.members.length >= count) return showSummary();
  state = 'expoMember';
  say('Please enter the name of team member ' + (data.expo.members.length + 1) + '.');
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

/* Parses the events a student names. Project Expo is not part of this list:
 * it is answered by its own yes/no question, so naming it here only turns the
 * project expo question on. */
function parseEvents(raw) {
  const value = clean(raw).toLowerCase();
  if (!value) return { events: [] };
  const parts = value.split(/,|\+|\band\b|;|\//).map(part => clean(part)).filter(Boolean);
  const picked = [];
  parts.forEach(part => {
    const match = TECH_EVENTS.find(name => name.toLowerCase() === part) ||
      TECH_EVENTS.find(name => part === name.toLowerCase().replace(/\s+/g, '') ) ||
      TECH_EVENTS.find(name => part.indexOf(name.toLowerCase()) === 0);
    if (!match) throw Error('Please choose from: ' + TECH_EVENTS.join(', ') + '.');
    if (picked.indexOf(match) === -1) picked.push(match);
  });
  return { events: picked };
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
        const parsed = parseEvents(value);
        data.events = parsed.events;
        data.attendOnly = !parsed.events.length;
        // Project Expo remains separate from the technoholic event selection.
      } else if (key === 'project') {
        if (!data.expoParticipating) throw Error('You are not participating in project expo, so there is no project to correct.');
        if (!data.expo) data.expo = { head: data.name, project: '', size: null, members: [data.name] };
        data.expo.project = validate('name', value);
      } else if (key === 'college') {
        const matched = collegeData ? collegeData.match(value) : null;
        if (!matched) throw Error('Please select a college from the list.');
        data.college = validate('college', matched.name);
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
  if (!urls.length) throw Error(NOT_CONNECTED);
  let lastError = null;
  for (const endpoint of urls) {
    let response;
    try {
      response = await fetch(endpoint, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify(payload), redirect: 'follow' });
    } catch (err) {
      // This endpoint could not be reached at all; try the next one.
      lastError = err;
      continue;
    }
    if (!response.ok) {
      lastError = Error('The service could not be reached. Please contact the organisers.');
      continue;
    }
    const result = await response.json();
    if (!result.ok) {
      const error = result.error || '';
      // The old API asked for a college type. It is not asked for any more, so the
      // request only fails this way for a college that is not on the official list.
      if (/degree college or junior college/i.test(error)) {
        // The college is not on the official list, so there is no type to derive.
        throw Error('Nothing was saved: your college is not on the official list, so the registration system could not record it. Please contact the TECHNOHOLIC 6.O organizing team with your email address and they will register you.');
      }
      if (/only the team head can register|member 1 must be the team head/i.test(error)) {
        throw Error('Nothing was saved: only the Team Head can register a Project Expo team. Please ask your Team Head to submit it, or contact the TECHNOHOLIC 6.O organizing team for help.');
      }
      throw Error(error || 'Request failed.');
    }
    return result.result;
  }
  throw lastError || Error('The service could not be reached. Please contact the organisers.');
}
async function loadEvents() {
  if (!urls.length) { status.textContent = 'Not connected'; return; }
  try {
    let payload = null;
    for (const endpoint of urls) {
      try {
        const response = await fetch(endpoint);
        const candidate = await response.json();
        if (candidate && candidate.ok) { payload = candidate; break; }
      } catch (err) {
        // Try the next endpoint.
      }
    }
    if (!payload) throw Error();
    if (!payload.ok) throw Error();
    events = payload.events || [];
    status.textContent = 'Connected';
  } catch (_) {
    status.textContent = 'Connection unavailable';
  }
}
/* The events the student ends up with: the technoholic ones they ticked, plus
 * Project Expo when they answered yes to the project expo question. */
function selectedEvents() {
  const picked = Array.isArray(data.events) ? data.events.slice() : [];
  if (data.expoParticipating && picked.indexOf(EXPO_EVENT) === -1) picked.push(EXPO_EVENT);
  return picked;
}
/* True when the team details are complete enough to be sent to the backend. */
function expoComplete() {
  if (!data.expo) return false;
  if (!data.expo.head || !data.expo.project) return false;
  return Array.isArray(data.expo.members) && data.expo.members.length > 0;
}
function submitPayload() {
  const payload = {
    name: data.name, email: data.email, collegeType: data.collegeType, college: data.college,
    year: data.year, stream: data.stream, events: selectedEvents(),
  };
  if (data.expoParticipating && data.expo) {
    payload.expo = { head: data.expo.head, project: data.expo.project, size: data.expo.members.length, members: data.expo.members };
  }
  return payload;
}
function idLines(result) {
  const lines = [];
  // A visitor's Registration_ID is the fest ticket; a participant's is theirs
  // alongside one ID per event they entered.
  if (result.registrationId) lines.push('Your registration ID: ' + result.registrationId);
  if (result.events && result.events.length) {
    lines.push('Your Event IDs:');
    result.events.forEach(entry => lines.push('• ' + entry.event + ': ' + entry.id));
  } else {
    lines.push('You are registered as a visitor attending the fest only; no competition event ID was issued.');
  }
  return lines;
}
function confirmation(result) {
  const lines = ['Your registration for TECHNOHOLIC 6.O is confirmed! 🎉', ''];
  lines.push(...idLines(result));
  // The private access code is deliberately NOT shown: it identifies the entry,
  // so it lives in the organisers' sheet and is only handed over on request.
  lines.push('', 'Your details are saved under your email address.');
  lines.push('Keep your IDs safe — you will need them on the day. To change or cancel your entry, contact the TECHNOHOLIC 6.O organizing team and quote your email address.');
  lines.push('', 'We look forward to seeing you at TECHNOHOLIC 6.O! 🌍');
  return lines.join('\n');
}
function describeRegistration(result) {
  const type = result.collegeType && result.collegeType !== OTHER_COLLEGE_TYPE ? ' (' + result.collegeType + ')' : '';
  const lines = ['Here is your registration:', 'Name: ' + result.name, 'Email: ' + result.email, 'College: ' + result.college + type, 'Class / year: ' + result.year, 'Department: ' + result.stream, 'Status: ' + result.status];
  if (result.registrationId) lines.push('Registration ID: ' + result.registrationId);
  if (!result.events.length) lines.push('Registration type: visitor attendance only');
  else lines.push('Events & IDs: ' + result.events.map(entry => entry.event + ' ' + entry.id).join(', '));
  if (result.expo) lines.push('Project Expo team: ' + (result.expo.head || result.expo.members[0]) + ' (Team Head) · ' + result.expo.project + ' (' + result.expo.members.join(', ') + ')');
  return lines.join('\n');
}

/* ------------------------------------------------------------- registration */

function startRegistration() {
  mode = 'register';
  data = { registrationType: null, events: null, attendOnly: false, expo: null, expoParticipating: null, isTeamHead: null };
  hideCollegePicker();
  if (!url) say('Registration is not connected yet, so I can show you the steps but I cannot save anything. The organizing team will announce when registration opens.');
  say("Let's collect your details. You can also send several at once, like name: ...; email: ...");
  askRegistrationType();
}
function startLookup(kind) {
  mode = kind;
  state = 'id';
  say('Please enter the private access code you received from the TECHNOHOLIC 6.O organizing team. If you were not given one, contact them with your email address and they will help.');
}
function startUpdate(result) {
  if (result.status !== 'Confirmed') throw Error('This registration is not active.');
  const names = result.events.map(entry => entry.event);
  const expoParticipating = names.indexOf(EXPO_EVENT) !== -1;
  if (expoParticipating && !result.expo) {
    throw Error('Your Project Expo team record is missing from the registration system. Please contact the TECHNOHOLIC 6.O organizing team.');
  }
  data = {
    registrationType: names.length ? 'Competition Participant' : 'Visitor',
    isTeamHead: expoParticipating,
    // Keep the type already on record; it is re-derived only if the
    // student changes their college.
    name: result.name, email: result.email, collegeType: result.collegeType || collegeTypeOf(result.college), college: result.college,
    year: result.year, stream: result.stream,
    // Project Expo is kept apart from the technoholic events, because it is
    // answered by its own yes/no question.
    events: names.filter(name => name !== EXPO_EVENT),
    attendOnly: !!result.attendingOnly,
    expoParticipating: expoParticipating,
    expo: result.expo ? { head: result.expo.head || result.expo.members[0] || result.name, project: result.expo.project, size: null, members: result.expo.members.slice() } : null,
  };
  mode = 'update';
  say('You can correct any detail before confirming. Type a correction such as "stream: Computer Science", or choose Edit details.');
  showSummary();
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
        startRegistration();
      } else if (lower === 'event information' || lower === '2') {
        askEvent();
      } else {
        say(UNKNOWN + ' You can register for the fest or look up an event’s details.');
        buttons(menuItems());
      }
      return;
    }

    if (state === 'info') {
      const lower = value.toLowerCase();
      if (lower === 'main menu') { backToMenu(); return; }
      if (lower === 'register for the fest') { startRegistration(); return; }
      const name = EVENT_LIST.find(item => item.toLowerCase() === lower);
      const ruled = name ? ruleEvent(name) : ruleEvent(value);
      if (!ruled) {
        say(UNKNOWN);
        buttons(EVENT_LIST.concat(['Main menu']));
        return;
      }
      if (!url) say('The live event status is not connected yet, so I can only show the official details below.');
      say(eventDetails(ruled.name));
      buttons(['Register for the Fest', 'Main menu']);
      return;
    }

    if (state === 'id') {
      if (!url) { say(NOT_CONNECTED + ' Nothing has been changed.'); backToMenu(); return; }
      busy = true;
      code = value;
      const result = await request({ action: 'lookup', id: code });
      busy = false;
      current = result;
      if (mode === 'cancel') {
        state = 'cancelConfirm';
        say('Cancel your TECHNOHOLIC 6.O registration' + (result.events.length ? ' for ' + result.events.map(entry => entry.event).join(', ') : '') + '?');
        buttons(['Confirm cancellation', 'Main menu']);
      } else if (mode === 'check') {
        say(describeRegistration(result));
        state = 'found';
        buttons(['Edit registration', 'Cancel registration', 'Main menu']);
      } else {
        startUpdate(result);
      }
      return;
    }

    if (state === 'found') {
      const lower = value.toLowerCase();
      if (lower === 'main menu') { backToMenu(); return; }
      if (lower === 'edit registration') { startUpdate(current); return; }
      if (lower === 'cancel registration') {
        state = 'cancelConfirm';
        say('Cancel your TECHNOHOLIC 6.O registration' + (current.events.length ? ' for ' + current.events.map(entry => entry.event).join(', ') : '') + '?');
        buttons(['Confirm cancellation', 'Main menu']);
        return;
      }
      say('Please choose Edit registration, Cancel registration, or Main menu.');
      buttons(['Edit registration', 'Cancel registration', 'Main menu']);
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
      say('Your registration has been cancelled. No IDs are active for this entry.');
      backToMenu();
      return;
    }

    if (state === 'registrationType') {
      const lower = value.toLowerCase();
      if (lower === 'visitor') return chooseRegistrationType('Visitor');
      if (lower === 'competition participant' || lower === 'participant') return chooseRegistrationType('Competition Participant');
      say('Please choose Visitor or Competition Participant.');
      radioChoices(['Visitor', 'Competition Participant'], 'Registration type');
      return;
    }

    if (state === 'events') {
      if (/^done$/i.test(value)) { return doneChoosingEvents(); }
      const parsed = parseEvents(value);
      parsed.events.forEach(name => { if (data.events.indexOf(name) === -1) data.events.push(name); });
      data.attendOnly = false;
      const chosen = data.events.slice();
      if (data.expoParticipating && chosen.indexOf(EXPO_EVENT) === -1) chosen.push(EXPO_EVENT);
      say('Selected: ' + (chosen.length ? chosen.join(', ') : 'no events selected yet') + '. Choose Done when you are ready, or tap another event.');
      renderEventChoices();
      return;
    }

    if (state === 'expoAsk') {
      const lower = value.toLowerCase();
      if (lower === 'yes' || lower === 'y') return yesExpo();
      if (lower === 'no' || lower === 'n') return noExpo();
      say('Please answer Yes or No for Project Expo participation.');
      radioChoices(['Yes', 'No'], 'Project Expo participation');
      return;
    }

    if (state === 'expoHeadAsk') {
      const lower = value.toLowerCase();
      if (lower === 'yes' || lower === 'y') return yesExpoHead();
      if (lower === 'no' || lower === 'n') return noExpoHead();
      say('Please answer Yes or No to confirm whether you are the Team Head.');
      radioChoices(['Yes', 'No'], 'Are you the Team Head?');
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
        say('Which detail would you like to change? Type it as "field: value", for example "year: Second year" or "year: Second year". You can also type "events: EcoHype" to change your events.');
        buttons(['Name', 'Email', 'College', 'Class / year', 'Department / stream', 'Events', 'Project Expo', 'Back to summary']);
        state = 'editPick';
        return;
      }
      if (lower === 'confirm registration' || lower === 'confirm') {
        if (!url) {
          say('I can\'t save your registration yet because the registration system is not connected. Nothing has been saved and no ID has been issued. Please contact the TECHNOHOLIC 6.O organizing team, or come back once registration opens.');
          buttons(['Main menu']);
          state = 'menu';
          return;
        }
        busy = true;
        const result = await request({ action: mode === 'update' ? 'update' : 'register', id: code, data: submitPayload() });
        busy = false;
        if (mode === 'update') {
          say('Your registration has been updated. Your IDs are unchanged:' + (idLines(result).length ? '\n' + idLines(result).join('\n') : ' none.'));
        } else {
          say(confirmation(result));
        }
        backToMenu();
        return;
      }
      // Type-in corrections at the summary step: "year: Third year".
      if (applyPairs(value)) {
        say('Updated. Here is your revised summary.');
        // A correction that turned project expo on still needs the team.
        if (data.expoParticipating && !expoComplete()) return askExpoHead();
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
        if (!data.expoParticipating) { say('You are not participating in project expo. Choose Events to change your selection.'); buttons(['Back to summary']); return; }
        return askExpoHead();
      }
      if (key === 'events') return askEvents();
      data[key] = '';
      return askNext();
    }

    if (state === 'college') {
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

/** The college type that goes with a college name: from the list, or Other. */
function collegeTypeOf(name) {
  const matched = collegeData ? collegeData.match(name) : null;
  return collegeData && collegeData.typeFor ? collegeData.typeFor(matched) : OTHER_COLLEGE_TYPE;
}

function saveCollege(value) {
  const matched = collegeData ? collegeData.match(value) : null;
  if (!matched) throw Error('Please select a college from the list.');
  const college = matched.name;
  data.college = validate('college', college);
  data.collegeType = collegeTypeOf(data.college);
  hideCollegePicker();
  return askNext();
}

function restoreButtons() {
  if (state === 'confirm') buttons(['Confirm registration', 'Edit details', 'Start over']);
  else if (state === 'menu') buttons(menuItems());
  else if (state === 'registrationType') radioChoices(['Visitor', 'Competition Participant'], 'Registration type');
  else if (state === 'events') renderEventChoices();
  else if (state === 'expoAsk') radioChoices(['Yes', 'No'], 'Project Expo participation');
  else if (state === 'expoHeadAsk') radioChoices(['Yes', 'No'], 'Are you the Team Head?');
  else if (state === 'expoSize') buttons(['1', '2', '3', '4']);
  else if (state === 'editPick') buttons(['Back to summary']);
  else if (state === 'found') buttons(['Edit registration', 'Cancel registration', 'Main menu']);
  else if (state === 'cancelConfirm') buttons(['Confirm cancellation', 'Main menu']);
  else if (state === 'id') buttons(['Main menu']);
  else if (state === 'info') buttons(['Register for the Fest', 'Main menu']);
  else buttons([]);
}

/* ------------------------------------------------------------------ wiring */

form.addEventListener('submit', event => {
  event.preventDefault();
  if (state === 'college') {
    const picked = collegeSelect.value;
    if (!picked) { say('Please select your college from the list.'); return; }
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
const themeToggle = document.querySelector('#theme-toggle');
themeToggle.onclick = () => {
  const nextTheme = document.documentElement.dataset.theme === 'light' ? 'dark' : 'light';
  document.documentElement.dataset.theme = nextTheme;
  const label = nextTheme === 'light' ? 'Switch to dark mode' : 'Switch to light mode';
  themeToggle.setAttribute('aria-label', label);
  themeToggle.setAttribute('title', label);
};
reset();
loadEvents();
