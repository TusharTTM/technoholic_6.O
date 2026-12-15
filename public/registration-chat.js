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
// Project Expo is selected in the same multi-select list as the other events.
const EXPO_EVENT = 'Project Expo';
const TECH_EVENTS = ['Devibes AI', 'Prompt4Planet', 'EcoHype', EXPO_EVENT];
const EVENT_LIST = TECH_EVENTS.slice();
const MAIN_MENU = ['Register for the Fest', 'Event Information', 'Check Registration IDs'];
const UNKNOWN = "I'm sorry, I don't have confirmed information about that yet. Please contact the TECHNOHOLIC 6.O organizing team.";
const messages = document.querySelector('#chat-messages'), form = document.querySelector('#chat-form'), input = document.querySelector('#chat-input'), quick = document.querySelector('#quick-replies'), secondaryQuick = document.querySelector('#secondary-replies');
const collegeSelect = document.querySelector('#college-select');
let state, data, events = [], busy = false;

const labels = { name: 'full name', email: 'email address', contactNumber: 'contact number', college: 'college name' };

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
function sayCompetitionWhatsAppInvite() {
  const row = document.createElement('div');
  row.className = 'message-row bot';
  const bubble = document.createElement('div');
  bubble.className = 'bubble';
  bubble.textContent = 'Join the competition participants WhatsApp group: ';
  const link = document.createElement('a');
  link.className = 'whatsapp-invite-link';
  link.href = 'https://chat.whatsapp.com/FYUk0qscP7EK3hvNKSLmHb?s=sh&p=a&iam=2';
  link.target = '_blank';
  link.rel = 'noopener noreferrer';
  link.textContent = 'Join WhatsApp group';
  bubble.appendChild(link);
  row.appendChild(bubble);
  messages.appendChild(row);
  messages.scrollTop = messages.scrollHeight;
}
/* A "working on it" bubble. It stays on screen while a slow request runs and
 * is replaced by the real answer, so a student never has to wonder whether the
 * tap registered. */
function pending(message) {
  const row = document.createElement('div');
  row.className = 'message-row bot is-pending';
  row.setAttribute('role', 'status');
  const bubble = document.createElement('div');
  bubble.className = 'bubble pending-bubble';
  bubble.textContent = message;
  row.appendChild(bubble);
  messages.appendChild(row);
  messages.scrollTop = messages.scrollHeight;
  return {
    replace(text) {
      row.classList.remove('is-pending');
      row.removeAttribute('role');
      bubble.classList.remove('pending-bubble');
      const body = document.createElement('div');
      body.className = 'bubble';
      body.textContent = text;
      row.replaceChildren(body);
      messages.scrollTop = messages.scrollHeight;
    },
    remove() { row.remove(); },
  };
}
/* The composer textbox exists only when a typed answer is expected. When the
 * next answer is a button, a radio choice or the college list, typing is not a
 * valid way in, so the textbox and its send button are taken away. */
function showTypingBox() {
  input.hidden = false;
  input.disabled = false;
  input.required = true;
  input.placeholder = 'Type a message';
  form.className = (form.className || '').replace(/ ?is-choice/g, '').trim();
}
function hideTypingBox() {
  input.hidden = true;
  input.disabled = true;
  input.required = false;
  input.value = '';
  form.className = ((form.className || '').replace(/ ?is-choice/g, '') + ' is-choice').trim();
}
/* A button is either a plain label or an object: {text, selected, onClick}. */
function buttons(items) {
  if (items.length) hideTypingBox(); else showTypingBox();
  quick.replaceChildren();
  if (secondaryQuick) secondaryQuick.replaceChildren();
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
  hideTypingBox();
  quick.replaceChildren();
  if (secondaryQuick) secondaryQuick.replaceChildren();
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
  const reviewLabels = { registrationType: 'Registration type', name: 'Full name', email: 'Email address', contactNumber: 'Contact number', collegeType: 'College type', college: 'College name', events: 'Selected events', expo: 'Project Expo team' };
  // The college type is not asked about: it comes from the college that was picked.
  const values = {
    registrationType: data.registrationType,
    name: data.name, contactNumber: data.contactNumber, email: data.email, college: data.college,
    collegeType: data.collegeType && data.collegeType !== OTHER_COLLEGE_TYPE ? data.collegeType : null,
    events: selectedEvents().length ? selectedEvents().join(', ') : (data.registrationType === 'Visitor' ? 'Visitor — attending the fest' : 'Attending the fest only'),
    expo: data.events && data.events.indexOf(EXPO_EVENT) !== -1 && expoComplete() ? data.expo.head + ' (Team Head) · ' + data.expo.project + ' · ' + data.expo.members.length + ' member(s): ' + data.expo.members.join(', ') : null,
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
  hint.textContent = data.updateId
    ? 'To change your name, email address, contact number, college, or event choices, choose Edit details. You can add events that are still open or remove events from this registration. Existing event IDs stay the same; newly added events receive the next ID. Nothing is updated until you confirm.'
    : 'To change something, type a correction such as "email: you@example.com", or choose Edit details. Nothing is saved until you confirm.';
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
  const otherOption = document.createElement('option');
  otherOption.value = OTHER_COLLEGE_TYPE;
  otherOption.textContent = collegeData && collegeData.otherLabel ? collegeData.otherLabel : OTHER_COLLEGE_TYPE;
  collegeSelect.appendChild(otherOption);
  hideTypingBox();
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
  // Keep the "no textbox" class when a choice prompt follows the picker.
  if ((form.className || '').indexOf('is-choice') === -1) form.className = 'chat-compose';
}

/* ------------------------------------------------------------------- menus */

const menuItems = () => MAIN_MENU.slice();
function reset() {
  hideCollegePicker();
  data = {};
  messages.replaceChildren();
  // The very first thing on screen is the pass choice: visitor or competition
  // participant. No welcome text sits above it; the intro line explains the
  // fest as the question is asked.
  askRegistrationType({ start: true });
}
function fail(message) { say(message); }
function backToMenu() {
  state = 'menu';
  say('Is there anything else I can help you with?');
  buttons(menuItems());
}

function checkRegistrationIds() {
  state = 'lookupEmail';
  say('Enter the email address you used to register, and I will check your active registration and event IDs.');
  buttons([]);
  showTypingBox();
}
function registrationLookupMessage(result) {
  const records = result && Array.isArray(result.registrations) ? result.registrations : [];
  if (!records.length) return 'No active registration was found for that email address. Please register for TECHNOHOLIC 6.O first.';
  const lines = ['Your active registration IDs:'];
  records.forEach((record, index) => {
    if (records.length > 1) lines.push('', 'Registration ' + (index + 1) + ':');
    if (record.registrationId) lines.push('Registration ID: ' + record.registrationId);
    if (record.events && record.events.length) {
      lines.push('Event IDs:');
      record.events.forEach(entry => lines.push('• ' + entry.event + ': ' + entry.id));
    } else {
      lines.push('No competition event IDs are attached to this visitor registration.');
    }
  });
  return lines.join('\n');
}

/* ---------------------------------------------------------- event information */

function ruleEvent(name) { return rulebook ? rulebook.find(String(name)) : null; }
function eventDetails(name) {
  return name + ': The rules for the four events will be disclosed soon.';
}
function askEvent() {
  state = 'info';
  say('Which event would you like to know about?');
  buttons(EVENT_LIST);
  showTypingBox();
}

/* ---------------------------------------------------------- registration flow */

function requiredFields() {
  const fields = ['name', 'contactNumber', 'email', 'college'];
  return fields;
}
function nextMissing() {
  const fields = requiredFields();
  return fields.find(key => !data[key]);
}
function askNext() {
  // The very first question of a registration is the kind of pass the student
  // wants: a visitor pass or a competition participant pass.
  if (!data.registrationType) return askRegistrationType();
  const missing = nextMissing();
  if (!missing) {
    if (data.registrationType === 'Visitor') return showSummary();
    if (!Array.isArray(data.events)) return askEvents();
    if (data.events.indexOf(EXPO_EVENT) !== -1 && data.isTeamHead !== true) return askExpoHead();
    if (data.events.indexOf(EXPO_EVENT) !== -1 && !expoComplete()) return askExpoProject();
    return showSummary();
  }
  state = missing;
  hideCollegePicker();
  showTypingBox();
  const questions = {
    name: 'What is your full name?',
    email: 'What is your email address?',
    contactNumber: 'What is your contact number?',
  };
  if (missing === 'college') {
    say('Please select your college from the list below.');
    buttons([]);
    // The picker is shown last: it is what switches the textbox off.
    showCollegePicker(collegeList.map(college => college.name));
    return;
  }
  say(questions[missing]);
  buttons([]);
}

/* ----------------------------------------------------------- attendee type */

function askRegistrationType(options = {}) {
  state = 'registrationType';
  if (options.start) {
    say([
      'Welcome to TECHNOHOLIC 6.O! 🎉',
      'Sankalp: Recode the Future, Rebuild the Planet 🌍',
      '',
      'How would you like to attend? Choose Visitor or Competition Participant to begin your registration.',
    ].join('\n'));
  } else {
    say('Are you a visitor or a competition participant?');
  }
  radioChoices(['Visitor', 'Competition Participant'], 'Registration type');
  if (options.start && secondaryQuick) {
    const lookup = document.createElement('button');
    lookup.type = 'button';
    lookup.className = 'quick-reply';
    lookup.textContent = 'Check Registration IDs';
    lookup.onclick = checkRegistrationIds;
    secondaryQuick.appendChild(lookup);
  }
}
function chooseRegistrationType(type) {
  data = data || {};
  data.registrationType = type;
  say(type === 'Visitor'
    ? 'Visitor pass it is. You are attending the fest; no competition event is needed.'
    : 'Competition Participant - You can select your events after completing your registration details.');
  if (type === 'Visitor') {
    data.events = [];
    data.attendOnly = true;
    data.expoParticipating = false;
    data.isTeamHead = false;
  } else {
    data.events = null;
    data.attendOnly = false;
    data.expoParticipating = false;
    data.isTeamHead = null;
  }
  // A registration started from the opening radio has no backend warning yet.
  if (!url && !data.warnedOffline) {
    data.warnedOffline = true;
    say('Registration is not connected yet, so I can show you the steps but I cannot save anything. The organizing team will announce when registration opens.');
  }
  // Participants identify an existing active registration by email before any
  // other registration details are requested.
  if (type === 'Competition Participant') return askParticipantEmail();
  return askNext();
}

function askParticipantEmail() {
  state = 'participantEmail';
  say('Already registered? Enter the same email address you used before and you can update your existing registration. Please do not register a second time with a different email.');
  say('What is your email address?');
  buttons([]);
  showTypingBox();
}
function continueAsNewRegistration() {
  data.updateId = null;
  data.existingRegistrations = null;
  data.events = null;
  data.attendOnly = false;
  return askNext();
}
async function loadUpdateRecord(record) {
  if (!url) throw Error(NOT_CONNECTED);
  busy = true;
  const waiting = pending('Loading your active registration — please wait a moment.');
  buttons([]);
  let details;
  try { details = await request({ action: 'lookup', id: record.registrationId }); }
  catch (error) { waiting.remove(); busy = false; throw error; }
  busy = false;
  waiting.remove();
  return beginUpdate(details);
}
function beginUpdate(record) {
  data.updateId = record.registrationId;
  data.name = record.name;
  data.email = record.email;
  data.contactNumber = record.contactNumber;
  data.college = record.college;
  data.collegeType = record.collegeType;
  data.events = (record.events || []).map(entry => entry.event);
  data.attendOnly = Boolean(record.attendingOnly);
  data.expoParticipating = data.events.indexOf(EXPO_EVENT) !== -1;
  data.isTeamHead = data.expoParticipating;
  data.expo = record.expo ? {
    head: record.expo.head,
    project: record.expo.project,
    size: record.expo.members.length,
    members: record.expo.members.slice(),
  } : null;
  say('Your active registration ' + record.registrationId + ' is ready to update. Review your details and choose Edit details.');
  if (!data.contactNumber) return askNext();
  showSummary();
}
function offerExistingRegistration(records) {
  data.existingRegistrations = records;
  state = 'existingRegistrationDecision';
  say('You have already registered for this competition. Would you like to update any of your details?');
  buttons(['Yes', 'No']);
}

/* ---------------------------------------------------------------- the events */

function askEvents() {
  state = 'events';
  if (!Array.isArray(data.events)) data.events = [];
  say(data.updateId
    ? 'Choose the events you want to keep. Tap a selected event to remove it, or tap another event to add it. Current event IDs will not change; new entries get the next ID. If you have no event left, or this is your first event, your Registration ID is reissued from the next number of the V (visitor) or T (participant) series and the old ID is retired. Choose Done when finished.'
    : 'Which events would you like to participate in? Tap each event you want — you can choose more than one — and then choose Done.');
  say('Selected events: ' + (data.events.length ? data.events.join(', ') : 'none'));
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
  if (name === EXPO_EVENT) {
    data.expoParticipating = index === -1;
    data.isTeamHead = index === -1 ? null : false;
    if (index !== -1) data.expo = null;
  }
  data.attendOnly = data.events.length === 0;
  say('Selected events: ' + (data.events.length ? data.events.join(', ') : 'none'));
  renderEventChoices();
}
function doneChoosingEvents() {
  if (data.events.indexOf(EXPO_EVENT) !== -1) {
    if (data.isTeamHead === true && expoComplete()) return showSummary();
    return askExpoHead();
  }
  data.expoParticipating = false;
  data.isTeamHead = false;
  data.expo = null;
  return showSummary();
}

/* ------------------------------------------------------ Project Expo team */

function askExpoHead() {
  state = 'expoHeadAsk';
  say('Are you the Team Head? Only the Team Head can register the team for Project Expo.');
  radioChoices(['Yes', 'No'], 'Are you the Team Head?');
}
function noExpoHead() {
  data.expoParticipating = false;
  data.isTeamHead = false;
  data.expo = null;
  data.events = (data.events || []).filter(name => name !== EXPO_EVENT);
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
  showTypingBox();
}
function askExpoSize() {
  state = 'expoSize';
  say('How many members are in the team, including the Team Head? Choose a number or type it. The maximum is 4.');
  buttons(['1', '2', '3', '4']);
  showTypingBox();
}
function askExpoMembers(count) {
  data.expo.members = data.expo.members.slice(0, count);
  if (!data.expo.members.length) data.expo.members.push(data.expo.head);
  if (data.expo.members.length >= count) return showSummary();
  state = 'expoMember';
  say('Please enter the name of team member ' + (data.expo.members.length + 1) + '.');
  buttons([]);
  showTypingBox();
}
function showSummary() {
  state = 'confirm';
  hideCollegePicker();
  showReview();
  buttons([data.updateId ? 'Save updated details' : 'Confirm registration', 'Edit details', 'Start over']);
}

/* ---------------------------------------------------------------- validation */

function clean(value) { return String(value == null ? '' : value).trim(); }
function validate(key, raw) {
  const value = clean(raw);
  if (!value) throw Error('Please provide your ' + labels[key] + '.');
  if (value.length > 200) throw Error('Please keep your ' + labels[key] + ' under 200 characters.');
  if (key === 'email' && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value)) throw Error('Please provide a valid email address.');
  if (key === 'contactNumber' && (!/^\+?[\d\s().-]+$/.test(value) || value.replace(/\D/g, '').length < 7 || value.replace(/\D/g, '').length > 15)) {
    throw Error('Please provide a valid contact number with 7 to 15 digits.');
  }
  return value;
}

/* Parse event names from text as well as the multi-select buttons. */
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
  phone: 'contactNumber', 'phone number': 'contactNumber', 'contact number': 'contactNumber',
  college: 'college', 'college name': 'college',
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
        data.expoParticipating = parsed.events.indexOf(EXPO_EVENT) !== -1;
        if (!data.expoParticipating) { data.expo = null; data.isTeamHead = false; }
        else if (!data.expo) data.isTeamHead = null;
      } else if (key === 'project') {
        if (!data.expoParticipating) throw Error('You are not participating in project expo, so there is no project to correct.');
        if (!data.expo) data.expo = { head: data.name, project: '', size: null, members: [data.name] };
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
/**
 * Asks the registration service whether an active registration already uses this
 * phone number. If the service cannot be reached the answer is "no": the number
 * is checked again, for good, when the registration is saved.
 */
async function phoneAlreadyRegistered(phone) {
  if (!url) return false;
  busy = true;
  const waiting = pending('Checking your contact number — please wait a moment.');
  buttons([]);
  let result = null;
  try { result = await request({ action: 'checkPhone', phone }); }
  catch (error) { result = null; }
  busy = false;
  waiting.remove();
  return Boolean(result && result.exists);
}
async function loadEvents() {
  for (const endpoint of urls) {
    try {
      const response = await fetch(endpoint);
      const payload = await response.json();
      if (payload && payload.ok) {
        events = payload.events || [];
        return;
      }
    } catch (_) {
      // Live event details are optional; official rulebook details remain available.
    }
  }
}
/* Events selected from the shared multi-select list. */
function selectedEvents() {
  return Array.isArray(data.events) ? data.events.slice() : [];
}
/* True when the team details are complete enough to be sent to the backend. */
function expoComplete() {
  if (!data.expo) return false;
  if (!data.expo.head || !data.expo.project) return false;
  return Array.isArray(data.expo.members) && data.expo.members.length > 0;
}
function submitPayload() {
  const payload = {
    name: data.name, email: data.email, contactNumber: data.contactNumber,
    collegeType: data.collegeType, college: data.college,
    events: selectedEvents(),
  };
  if (selectedEvents().indexOf(EXPO_EVENT) !== -1 && data.expo) {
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
  lines.push('', 'Your details are saved under your email address.');
  lines.push('Keep your IDs safe — you will need them on the day. To change or cancel your entry, contact the TECHNOHOLIC 6.O organizing team and quote your email address.');
  lines.push('', 'We look forward to seeing you at TECHNOHOLIC 6.O! 🌍');
  return lines.join('\n');
}
function updateConfirmation(result) {
  const previous = data.updateId;
  const current = result.registrationId || previous;
  // A visitor's ID starts with V and a participant's with T. When the edit
  // changes which of the two the student is, the backend issues a new ID from
  // the other series and retires the old one, so the confirmation says so.
  const lines = current !== previous
    ? ['Your registration details have been updated successfully. Your Registration ID has changed from ' + previous + ' to ' + current + '. The old ID, ' + previous + ', is retired and will not be used again. Please use ' + current + ' from now on.']
    : ['Your registration details have been updated successfully. Your registration ID remains ' + current + '.'];
  if (result.events && result.events.length) {
    lines.push('Your current Event IDs: ' + result.events.map(entry => entry.event + ': ' + entry.id).join(', ') + '.');
  } else {
    lines.push('No competition event entries remain on this registration.');
  }
  return lines.join('\n');
}
/* ------------------------------------------------------------- registration */

function startRegistration() {
  // The page already opened with the pass radio; tapping "Register for the
  // Fest" must not reset a choice that was made there.
  const waitingForPass = state === 'registrationType' && data && !data.registrationType;
  if (waitingForPass) {
    if (!url) say('Registration is not connected yet, so I can show you the steps but I cannot save anything. The organizing team will announce when registration opens.');
    say("You can also send several details at once, like name: ...; email: ...");
    return;
  }
  data = { registrationType: null, events: null, attendOnly: false, expo: null, expoParticipating: null, isTeamHead: null };
  hideCollegePicker();
  if (!url) say('Registration is not connected yet, so I can show you the steps but I cannot save anything. The organizing team will announce when registration opens.');
  say("You can also send several details at once, like name: ...; email: ...");
  askRegistrationType();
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

    if (state === 'participantEmail') {
      const email = validate('email', value);
      data.email = email;
      if (!url) return askNext();
      busy = true;
      const waiting = pending('Checking for an active registration — please wait a moment.');
      buttons([]);
      let result;
      try { result = await request({ action: 'lookupEmail', email }); }
      catch (error) { waiting.remove(); busy = false; throw error; }
      busy = false;
      const records = result && Array.isArray(result.registrations) ? result.registrations : [];
      waiting.remove();
      if (records.length) return offerExistingRegistration(records);
      return continueAsNewRegistration();
    }

    if (state === 'existingRegistrationDecision') {
      const lower = value.toLowerCase();
      if (lower === 'no' || lower === 'n') return continueAsNewRegistration();
      if (lower === 'yes' || lower === 'y') {
        const records = data.existingRegistrations || [];
        if (records.length === 1) return loadUpdateRecord(records[0]);
        state = 'chooseUpdateRegistration';
        say('This email has more than one active registration. Choose the registration you want to update.');
        buttons(records.map(record => ({ text: 'Registration ' + record.registrationId, value: record.registrationId })));
        return;
      }
      say('Please choose Yes to update an existing registration, or No to continue as before.');
      buttons(['Yes', 'No']);
      return;
    }

    if (state === 'chooseUpdateRegistration') {
      const record = (data.existingRegistrations || []).find(item => item.registrationId.toLowerCase() === value.toLowerCase());
      if (!record) throw Error('Please choose one of the registrations shown.');
      return loadUpdateRecord(record);
    }

    if (state === 'lookupEmail') {
      const email = validate('email', value);
      if (!url) throw Error(NOT_CONNECTED);
      busy = true;
      const waiting = pending('Checking your registration — please wait a moment.');
      buttons([]);
      let result;
      try { result = await request({ action: 'lookupEmail', email }); }
      catch (error) { waiting.remove(); busy = false; throw error; }
      busy = false;
      waiting.replace(registrationLookupMessage(result));
      backToMenu();
      return;
    }

    if (state === 'menu') {
      const lower = value.toLowerCase();
      if (lower === 'register' || lower === 'register for the fest' || lower === '1') {
        startRegistration();
      } else if (lower === 'event information' || lower === '2') {
        askEvent();
      } else if (lower === 'check registration ids' || lower === 'check my registration' || lower === 'registered ids' || lower === '3') {
        checkRegistrationIds();
      } else {
        say(UNKNOWN + ' You can register, ask about an event, or check your registration IDs.');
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

    if (state === 'registrationType') {
      const lower = value.toLowerCase();
      if (lower === 'visitor') return chooseRegistrationType('Visitor');
      if (lower === 'competition participant' || lower === 'participant') return chooseRegistrationType('Competition Participant');
      // The pass question comes first, but the event details stay reachable
      // without choosing one: the student can ask about an event instead.
      if (lower === 'event information' || lower === 'events' || lower === '2') return askEvent();
      if (lower === 'check registration ids' || lower === 'check my registration' || lower === '3') return checkRegistrationIds();
      if (lower === 'main menu' || lower === 'menu') return backToMenu();
      say('Please choose Visitor or Competition Participant.');
      radioChoices(['Visitor', 'Competition Participant'], 'Registration type');
      return;
    }

    if (state === 'events') {
      if (/^done$/i.test(value)) { return doneChoosingEvents(); }
      const parsed = parseEvents(value);
      parsed.events.forEach(name => { if (data.events.indexOf(name) === -1) data.events.push(name); });
      data.attendOnly = false;
      data.expoParticipating = data.events.indexOf(EXPO_EVENT) !== -1;
      if (data.expoParticipating && !data.expo) data.isTeamHead = null;
      if (!data.expoParticipating) { data.expo = null; data.isTeamHead = false; }
      const chosen = data.events.slice();
      say('Selected: ' + (chosen.length ? chosen.join(', ') : 'no events selected yet') + '. Choose Done when you are ready, or tap another event.');
      renderEventChoices();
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
        say(data.updateId
          ? 'Which detail would you like to change? You can edit your name, email address, contact number, college, or event selections.'
          : 'Which detail would you like to change? Type it as "field: value", for example "email: you@example.com". You can also type "events: EcoHype" to change your selection.');
        buttons(data.updateId
          ? ['Name', 'Email', 'Contact number', 'College', 'Events'].concat(data.expoParticipating ? ['Project Expo'] : [], ['Back to summary'])
          : ['Pass type', 'Name', 'Email', 'Contact number', 'College', 'Events', 'Project Expo', 'Back to summary']);
        state = 'editPick';
        return;
      }
      if (data.updateId && (lower === 'save updated details' || lower === 'confirm')) {
        if (!url) throw Error(NOT_CONNECTED);
        busy = true;
        const waiting = pending('Your details are being updated — please wait a moment.');
        buttons([]);
        let result;
        try {
          result = await request({ action: 'update', id: data.updateId, data: submitPayload() });
        } catch (error) {
          waiting.remove();
          throw error;
        }
        busy = false;
        const message = updateConfirmation(result);
        if (result && result.registrationId) data.updateId = result.registrationId;
        waiting.replace(message);
        backToMenu();
        return;
      }
      if (!data.updateId && (lower === 'confirm registration' || lower === 'confirm')) {
        if (!url) {
          say('I can\'t save your registration yet because the registration system is not connected. Nothing has been saved and no ID has been issued. Please contact the TECHNOHOLIC 6.O organizing team, or come back once registration opens.');
          buttons(['Main menu']);
          state = 'menu';
          return;
        }
        busy = true;
        // The registration is written to the spreadsheet row by row, so it can
        // take a few seconds. Say so, and take the buttons away so the tap
        // cannot be repeated while it runs.
        const waiting = pending('Your registration is being processed — please wait a moment. Do not close this page.');
        buttons([]);
        let result;
        try {
          result = await request({ action: 'register', data: submitPayload() });
        } catch (error) {
          waiting.remove();
          throw error;
        }
        busy = false;
        waiting.replace(confirmation(result));
        if (result.events && result.events.length) sayCompetitionWhatsAppInvite();
        backToMenu();
        return;
      }
      // Type-in corrections at the summary step.
      if (applyPairs(value)) {
        say('Updated. Here is your revised summary.');
        // A correction that turned project expo on still needs the team.
        if (data.events && data.events.indexOf(EXPO_EVENT) !== -1 && !expoComplete()) return askExpoHead();
        return showSummary();
      }
      say(data.updateId
        ? 'Please save your updated details, edit them, or start over. Nothing has been updated yet.'
        : 'Please confirm your registration, edit your details, or start over. Nothing has been saved yet.');
      buttons([data.updateId ? 'Save updated details' : 'Confirm registration', 'Edit details', 'Start over']);
      return;
    }

    if (state === 'editPick') {
      const lower = value.toLowerCase();
      if (lower === 'back to summary' || lower === 'main menu') return showSummary();
      const keys = { 'pass type': 'registrationType', 'pass': 'registrationType', 'registration type': 'registrationType', name: 'name', email: 'email', 'contact number': 'contactNumber', phone: 'contactNumber', college: 'college', events: 'events', 'project expo': data.updateId ? 'project' : 'events' };
      const key = keys[lower];
      const updateFieldAllowed = key === 'name' || key === 'email' || key === 'contactNumber' || key === 'college' || key === 'events' || (key === 'project' && data.expoParticipating);
      if (!key || (data.updateId && !updateFieldAllowed)) {
        say('Please choose one of the listed details, or type a correction like "email: you@example.com".');
        return;
      }
      if (key === 'registrationType') return askRegistrationType();
      if (key === 'events') return askEvents();
      if (data.updateId && key === 'project') {
        state = 'updateProject';
        say('What is the updated Project Expo project name?');
        buttons([]);
        showTypingBox();
        return;
      }
      data[key] = '';
      return askNext();
    }

      if (state === 'college') {
      return saveCollege(value);
    }

    if (state === 'updateProject') {
      data.expo.project = validate('name', value);
      return showSummary();
    }

    if (state === 'collegeOther') {
      data.college = validate('college', value);
      data.collegeType = OTHER_COLLEGE_TYPE;
      hideCollegePicker();
      return askNext();
    }

    /* One question at a time: the answer goes to the field currently asked. */
    if (state === 'contactNumber') {
      const phone = validate(state, value);
      if (!data.updateId && await phoneAlreadyRegistered(phone)) {
        say('A registration with this contact number already exists. If that is you, please do not register again: choose Start over, pick Register, enter the email address you used the first time and choose Yes to update your existing registration. If it is someone else, please enter a different contact number or contact the organisers.');
        buttons(['Start over']);
        return;
      }
      data.contactNumber = phone;
      return askNext();
    }

    if (['name', 'email'].indexOf(state) !== -1) {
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
  if (value === OTHER_COLLEGE_TYPE) {
    state = 'collegeOther';
    hideCollegePicker();
    say('Please type your college name.');
    buttons([]);
    showTypingBox();
    input.placeholder = 'Type your college name';
    return;
  }
  const matched = collegeData ? collegeData.match(value) : null;
  if (!matched) throw Error('Please select a college from the list, or choose Other College to type it.');
  const college = matched.name;
  data.college = validate('college', college);
  data.collegeType = collegeTypeOf(data.college);
  hideCollegePicker();
  return askNext();
}

function restoreButtons() {
  if (state === 'confirm') buttons([data.updateId ? 'Save updated details' : 'Confirm registration', 'Edit details', 'Start over']);
  else if (state === 'menu') buttons(menuItems());
  else if (state === 'registrationType') radioChoices(['Visitor', 'Competition Participant'], 'Registration type');
  else if (state === 'events') renderEventChoices();
  else if (state === 'expoHeadAsk') radioChoices(['Yes', 'No'], 'Are you the Team Head?');
  else if (state === 'expoSize') { buttons(['1', '2', '3', '4']); showTypingBox(); }
  else if (state === 'editPick') buttons(['Back to summary']);
  else if (state === 'info') { buttons(['Register for the Fest', 'Main menu']); showTypingBox(); }
  else if (state === 'lookupEmail' || state === 'participantEmail') showTypingBox();
  else if (state === 'existingRegistrationDecision') buttons(['Yes', 'No']);
  else if (state === 'chooseUpdateRegistration') {
    buttons((data.existingRegistrations || []).map(record => ({ text: 'Registration ' + record.registrationId, value: record.registrationId })));
  }
  else {
    // A detail question (name, email, college, project, member)
    // is answered by typing, so the textbox is the only way in.
    buttons([]);
    showTypingBox();
  }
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
