const { test } = require('node:test');
const assert = require('node:assert/strict');
const vm = require('node:vm');
const fs = require('node:fs');

/* Drives the browser chat with a small DOM and a scripted Apps Script API. */
function setup(backend = {}, options = {}) {
  function element() {
    return {
      children: [], value: '', hidden: false, disabled: false, required: false,
      appendChild(child) { this.children.push(child); },
      replaceChildren(child) { this.children = child ? [child] : []; },
      remove() { this.removed = true; },
      classList: { add() {}, remove() {} },
      addEventListener(type, fn) { this.handlers = this.handlers || {}; this.handlers[type] = fn; },
      attributes: {},
      setAttribute(name, value) { this.attributes[name] = value; },
      removeAttribute(name) { delete this.attributes[name]; },
      focus() {},
    };
  }
  const elements = Object.fromEntries(
    ['#chat-messages', '#chat-form', '#chat-input', '#quick-replies', '#secondary-replies', '#college-select', '#theme-toggle']
      .map(key => [key, element()]),
  );
  const document = {
    querySelector: key => elements[key],
    createElement: element,
    documentElement: { classList: { add() {} }, dataset: {} },
  };
  const calls = [];
  const fetch = async (endpoint, request) => {
    const payload = request && request.body ? JSON.parse(request.body) : null;
    calls.push(payload || { action: 'GET' });
    if (!payload) return { ok: true, json: async () => ({ ok: true, events: [] }) };
    const handler = backend[payload.action];
    const result = handler ? await handler(payload) : { ok: true, result: {} };
    return { ok: true, json: async () => result };
  };
  const window = {
    TECHNOHOLIC_SHEETS_CONFIG: { WEB_APP_URL: options.offline ? '' : 'https://example.test/exec' },
    fetch,
  };
  window.self = window.top = window;
  const context = vm.createContext({ window, document, console, fetch });
  for (const file of ['public/event-rules.js', 'public/colleges.js', 'public/registration-chat.js']) {
    vm.runInContext(fs.readFileSync(file, 'utf8'), context);
  }
  const textOf = node => {
    if (!node) return '';
    if (node.className === 'review-bubble') {
      const parts = [];
      const walk = child => {
        if (!child) return;
        if (child.textContent) parts.push(child.textContent);
        (child.children || []).forEach(walk);
      };
      walk(node);
      return parts.join(' ');
    }
    return node.textContent || '';
  };
  const transcript = () => elements['#chat-messages'].children.map(row => textOf(row.children[0])).join('\n');
  const replies = () => elements['#quick-replies'].children.map(button => button.textContent);
  const send = text => vm.runInContext('handle(' + JSON.stringify(text) + ')', context);
  const tap = index => elements['#quick-replies'].children[index].onclick();
  return { context, elements, calls, transcript, replies, send, tap };
}

const confirmed = (events = [{ event: 'EcoHype', id: 'E7' }]) => ({
  ok: true,
  result: { status: 'Confirmed', registrationId: 'T1', attendingOnly: events.length === 0, events },
});

async function participantToEvents(chat, name = 'Alice Smith', email = 'alice@example.com') {
  await chat.send('Competition Participant');
  await chat.send(email);
  await chat.send(name);
  await chat.send('+91 98765 43210');
  await chat.send('Royal College of Science & Commerce');
}

async function visitorToSummary(chat) {
  await chat.send('Visitor');
  await chat.send('Alice Smith');
  await chat.send('+91 98765 43210');
  await chat.send('alice@example.com');
  await chat.send('Royal College of Science & Commerce');
}

test('opening starts with Visitor/Competition Participant radios; exact participant copy is shown', async () => {
  const chat = setup();
  assert.deepEqual(Array.from(chat.replies()), ['Visitor', 'Competition Participant']);
  assert.deepEqual(chat.elements['#secondary-replies'].children.map(button => button.textContent), ['Check Registration IDs']);
  assert.equal(vm.runInContext('state', chat.context), 'registrationType');
  await chat.send('Competition Participant');
  assert.match(chat.transcript(), /Competition Participant - You can select your events after completing your registration details\./);
  assert.match(chat.transcript(), /What is your email address\?/);
  assert.match(chat.transcript(), /same email address you used before and you can update your existing registration/);
  assert.equal(vm.runInContext('state', chat.context), 'participantEmail');
});

test('registration requests name, email, contact number, and college; it never asks class or department', async () => {
  const chat = setup();
  await chat.send('Competition Participant');
  assert.match(chat.transcript(), /What is your email address\?/);
  await chat.send('alice@example.com');
  assert.match(chat.transcript(), /What is your full name\?/);
  await chat.send('Alice Smith');
  assert.match(chat.transcript(), /What is your contact number\?/);
  await chat.send('+91 98765 43210');
  assert.match(chat.transcript(), /select your college/i);
  await chat.send('Royal College of Science & Commerce');
  assert.match(chat.transcript(), /Which events would you like to participate in\?/);
  assert.equal(vm.runInContext('data.contactNumber', chat.context), '+91 98765 43210');
  assert.deepEqual(Array.from(chat.replies()), ['Devibes AI', 'Prompt4Planet', 'EcoHype', 'Project Expo', 'Done']);
  assert.doesNotMatch(chat.transcript(), /class|year|department|stream/i);
  assert.equal(chat.calls.filter(call => call.action === 'register').length, 0, 'nothing saves before confirmation');
});

test('the college chooser retains its official list', async () => {
  const chat = setup();
  await chat.send('Competition Participant');
  await chat.send('a@b.co');
  await chat.send('Alice');
  await chat.send('9876543210');
  const colleges = chat.elements['#college-select'].children.map(option => option.value);
  assert.equal(colleges.length, 52);
  assert.ok(colleges.includes('Royal College of Science & Commerce'));
  assert.ok(colleges.includes('St Lawrence High School'));
  assert.ok(colleges.includes('Other College'));
});

test('Other College opens a text prompt and stores the typed college as Other College', async () => {
  const chat = setup();
  await chat.send('Competition Participant');
  await chat.send('alice@example.com');
  await chat.send('Alice Smith');
  await chat.send('9876543210');
  await chat.send('Other College');
  assert.equal(vm.runInContext('state', chat.context), 'collegeOther');
  assert.match(chat.transcript(), /Please type your college name/);
  await chat.send('Independent University');
  assert.equal(vm.runInContext('data.college', chat.context), 'Independent University');
  assert.equal(vm.runInContext('data.collegeType', chat.context), 'Other College');
  assert.equal(vm.runInContext('state', chat.context), 'events');
});

test('unregistered participant email continues the new registration flow', async () => {
  const chat = setup({ lookupEmail: () => ({ ok: true, result: { registrations: [] } }) });
  await chat.send('Competition Participant');
  await chat.send('new@example.com');
  assert.match(chat.transcript(), /What is your full name\?/);
  await chat.send('New Student');
  assert.match(chat.transcript(), /What is your contact number\?/);
  assert.equal(vm.runInContext('data.email', chat.context), 'new@example.com');
  assert.equal(chat.calls.find(call => call.action === 'lookupEmail').email, 'new@example.com');
});

test('invalid contact numbers are rejected while keeping the contact-number question active', async () => {
  const chat = setup({ lookupEmail: () => ({ ok: true, result: { registrations: [] } }) });
  await chat.send('Competition Participant');
  await chat.send('new@example.com');
  await chat.send('New Student');
  await chat.send('123');
  assert.match(chat.transcript(), /Please provide a valid contact number/);
  assert.equal(vm.runInContext('state', chat.context), 'contactNumber');
});

test('an active email match offers update and Yes saves edits through the update API', async () => {
  const existing = {
    registrationId: 'T9', name: 'Alice Smith', email: 'alice@example.com', contactNumber: '+91 98765 43210',
    collegeType: 'Degree College', college: 'Royal College of Science & Commerce',
    attendingOnly: false, events: [{ event: 'EcoHype', id: 'E9' }], expo: null,
  };
  const chat = setup({
    lookupEmail: () => ({ ok: true, result: { registrations: [{ registrationId: 'T9', events: [{ event: 'EcoHype', id: 'E9' }] }] } }),
    lookup: () => ({ ok: true, result: existing }),
    update: payload => ({ ok: true, result: { registrationId: payload.id } }),
  });
  await chat.send('Competition Participant');
  await chat.send('alice@example.com');
  assert.match(chat.transcript(), /You have already registered for this competition\. Would you like to update any of your details\?/);
  assert.deepEqual(Array.from(chat.replies()), ['Yes', 'No']);
  await chat.tap(0);
  assert.equal(vm.runInContext('state', chat.context), 'confirm');
  assert.ok(chat.replies().includes('Save updated details'));
  await chat.tap(1);
  assert.ok(chat.replies().includes('Contact number'));
  await chat.tap(2);
  await chat.send('+91 90000 11111');
  await chat.tap(0);
  const update = chat.calls.find(call => call.action === 'update');
  assert.equal(update.id, 'T9');
  assert.equal(update.data.contactNumber, '+91 90000 11111');
  assert.match(chat.transcript(), /details have been updated successfully/);
});

test('an update can add and remove events, and selected events are stated before saving', async () => {
  const existing = {
    registrationId: 'T9', name: 'Alice Smith', email: 'alice@example.com', contactNumber: '+91 98765 43210',
    collegeType: 'Degree College', college: 'Royal College of Science & Commerce',
    attendingOnly: false, events: [{ event: 'EcoHype', id: 'E9' }], expo: null,
  };
  const chat = setup({
    lookupEmail: () => ({ ok: true, result: { registrations: [{ registrationId: 'T9', events: existing.events }] } }),
    lookup: () => ({ ok: true, result: existing }),
    update: payload => ({ ok: true, result: { registrationId: payload.id, events: [{ event: 'Devibes AI', id: 'D10' }] } }),
  });
  await chat.send('Competition Participant');
  await chat.send('alice@example.com');
  await chat.tap(0);
  await chat.tap(1);
  await chat.tap(4);
  assert.equal(vm.runInContext('state', chat.context), 'events');
  await chat.tap(0);
  assert.match(chat.transcript(), /Selected events: EcoHype, Devibes AI/);
  await chat.tap(2);
  assert.match(chat.transcript(), /Selected events: Devibes AI/);
  await chat.tap(4);
  assert.equal(vm.runInContext('state', chat.context), 'confirm');
  await chat.tap(0);
  const update = chat.calls.find(call => call.action === 'update');
  assert.deepEqual(Array.from(update.data.events), ['Devibes AI']);
  assert.match(chat.transcript(), /Devibes AI: D10/);
});

test('an update that switches visitor to participant shows the new T ID and keeps using it', async () => {
  const existing = {
    registrationId: 'V1', name: 'Alice Smith', email: 'alice@example.com', contactNumber: '+91 98765 43210',
    collegeType: 'Degree College', college: 'Royal College of Science & Commerce',
    attendingOnly: true, events: [], expo: null,
  };
  const chat = setup({
    lookupEmail: () => ({ ok: true, result: { registrations: [{ registrationId: 'V1', events: [] }] } }),
    lookup: () => ({ ok: true, result: existing }),
    update: payload => ({ ok: true, result: { registrationId: 'T29', events: [{ event: 'Devibes AI', id: 'D11' }] } }),
  });
  await chat.send('Competition Participant');
  await chat.send('alice@example.com');
  await chat.tap(0);
  assert.equal(vm.runInContext('data.updateId', chat.context), 'V1');
  await chat.tap(1);
  await chat.tap(4);
  await chat.tap(0);
  await chat.tap(4);
  assert.equal(vm.runInContext('state', chat.context), 'confirm');
  await chat.tap(0);
  const update = chat.calls.find(call => call.action === 'update');
  assert.equal(update.id, 'V1');
  assert.deepEqual(Array.from(update.data.events), ['Devibes AI']);
  assert.match(chat.transcript(), /Registration ID has changed from V1 to T29/);
  assert.match(chat.transcript(), /old ID, V1, is retired/);
  assert.equal(vm.runInContext('data.updateId', chat.context), 'T29', 'later edits use the new ID');
});

test('an update that removes the last event shows the new V ID in place of the old T ID', async () => {
  const existing = {
    registrationId: 'T9', name: 'Alice Smith', email: 'alice@example.com', contactNumber: '+91 98765 43210',
    collegeType: 'Degree College', college: 'Royal College of Science & Commerce',
    attendingOnly: false, events: [{ event: 'EcoHype', id: 'E9' }], expo: null,
  };
  const chat = setup({
    lookupEmail: () => ({ ok: true, result: { registrations: [{ registrationId: 'T9', events: [{ event: 'EcoHype', id: 'E9' }] }] } }),
    lookup: () => ({ ok: true, result: existing }),
    update: payload => ({ ok: true, result: { registrationId: 'V4', events: [] } }),
  });
  await chat.send('Competition Participant');
  await chat.send('alice@example.com');
  await chat.tap(0);
  await chat.tap(1);
  await chat.tap(4);
  await chat.tap(0);
  await chat.tap(4);
  await chat.tap(0);
  assert.match(chat.transcript(), /Registration ID has changed from T9 to V4/);
  assert.match(chat.transcript(), /No competition event entries remain/);
  assert.equal(vm.runInContext('data.updateId', chat.context), 'V4');
});

test('an update that does not change participation keeps the same Registration_ID', async () => {
  const existing = {
    registrationId: 'T9', name: 'Alice Smith', email: 'alice@example.com', contactNumber: '+91 98765 43210',
    collegeType: 'Degree College', college: 'Royal College of Science & Commerce',
    attendingOnly: false, events: [{ event: 'EcoHype', id: 'E9' }], expo: null,
  };
  const chat = setup({
    lookupEmail: () => ({ ok: true, result: { registrations: [{ registrationId: 'T9', events: [{ event: 'EcoHype', id: 'E9' }] }] } }),
    lookup: () => ({ ok: true, result: existing }),
    update: payload => ({ ok: true, result: { registrationId: payload.id, events: existing.events } }),
  });
  await chat.send('Competition Participant');
  await chat.send('alice@example.com');
  await chat.tap(0);
  await chat.tap(1);
  await chat.tap(2);
  await chat.send('+91 90000 11111');
  await chat.tap(0);
  assert.match(chat.transcript(), /registration ID remains T9/);
  assert.equal(vm.runInContext('data.updateId', chat.context), 'T9');
});

test('an active email match with No continues the new registration flow', async () => {
  const chat = setup({
    lookupEmail: () => ({ ok: true, result: { registrations: [{ registrationId: 'T9', name: 'Alice', email: 'alice@example.com', events: [] }] } }),
  });
  await chat.send('Competition Participant');
  await chat.send('alice@example.com');
  await chat.tap(1);
  assert.match(chat.transcript(), /What is your full name\?/);
  assert.equal(vm.runInContext('data.email', chat.context), 'alice@example.com');
  assert.equal(vm.runInContext('data.updateId', chat.context), null);
});

test('event buttons multi-select four events including Project Expo', async () => {
  const chat = setup();
  await participantToEvents(chat);
  await chat.tap(0);
  await chat.tap(2);
  assert.deepEqual(Array.from(vm.runInContext('data.events', chat.context)).sort(), ['Devibes AI', 'EcoHype']);
  await chat.tap(3);
  assert.deepEqual(Array.from(vm.runInContext('data.events', chat.context)).sort(), ['Devibes AI', 'EcoHype', 'Project Expo']);
  assert.equal(vm.runInContext('state', chat.context), 'events');
  await chat.tap(4);
  assert.equal(vm.runInContext('state', chat.context), 'expoHeadAsk');
  assert.match(chat.transcript(), /Are you the Team Head\?/);
});

test('Project Expo selected from events gathers Team Head project and member details', async () => {
  const chat = setup({ register: () => confirmed([{ event: 'Project Expo', id: 'H1' }]) });
  await participantToEvents(chat);
  await chat.tap(3);
  await chat.tap(4);
  await chat.send('Yes');
  await chat.send('Solar tracker');
  await chat.send('2');
  await chat.send('Bob Jones');
  assert.equal(vm.runInContext('state', chat.context), 'confirm');
  assert.match(chat.transcript(), /Project Expo/);
  await chat.send('Confirm registration');
  const payload = chat.calls.find(call => call.action === 'register');
  assert.deepEqual(Array.from(payload.data.events), ['Project Expo']);
  assert.equal(payload.data.expo.head, 'Alice Smith');
  assert.deepEqual(Array.from(payload.data.expo.members), ['Alice Smith', 'Bob Jones']);
  assert.match(chat.transcript(), /Project Expo: H1/);
});

test('a non-Team Head cannot submit Project Expo and Expo is removed from their selection', async () => {
  const chat = setup({ register: () => confirmed([{ event: 'EcoHype', id: 'E1' }]) });
  await participantToEvents(chat);
  await chat.tap(2);
  await chat.tap(3);
  await chat.tap(4);
  await chat.send('No');
  assert.match(chat.transcript(), /Only the Team Head can register a Project Expo team/);
  assert.equal(vm.runInContext('state', chat.context), 'confirm');
  await chat.send('Confirm registration');
  const payload = chat.calls.find(call => call.action === 'register');
  assert.deepEqual(Array.from(payload.data.events), ['EcoHype']);
  assert.equal(payload.data.contactNumber, '+91 98765 43210');
  assert.equal(payload.data.expo, undefined);
});

test('visitor gets attendee-only summary and does not see event selection', async () => {
  const chat = setup({ register: () => ({ ok: true, result: { status: 'Confirmed', registrationId: 'V1', attendingOnly: true, events: [] } }) });
  await visitorToSummary(chat);
  assert.equal(vm.runInContext('state', chat.context), 'confirm');
  assert.equal(vm.runInContext('data.registrationType', chat.context), 'Visitor');
  assert.deepEqual(Array.from(vm.runInContext('data.events', chat.context)), []);
  assert.doesNotMatch(chat.transcript(), /Which events would you like/);
  await chat.send('Confirm registration');
  assert.match(chat.transcript(), /Your registration ID: V1/);
  assert.match(chat.transcript(), /no competition event ID was issued/i);
  assert.equal(chat.elements['#chat-messages'].children.some(row => row.children[0].children.some(child => child.className === 'whatsapp-invite-link')), false);
});

test('nothing is saved until confirmation and event IDs are printed after success', async () => {
  const chat = setup({ register: () => confirmed([{ event: 'EcoHype', id: 'E7' }]) });
  await participantToEvents(chat);
  await chat.tap(2);
  await chat.tap(4);
  assert.equal(chat.calls.filter(call => call.action === 'register').length, 0);
  await chat.send('Confirm registration');
  assert.equal(chat.calls.filter(call => call.action === 'register').length, 1);
  assert.match(chat.transcript(), /Your registration for TECHNOHOLIC 6\.O is confirmed/);
  assert.match(chat.transcript(), /EcoHype: E7/);
  const invite = chat.elements['#chat-messages'].children
    .flatMap(row => row.children[0].children || [])
    .find(child => child.className === 'whatsapp-invite-link');
  assert.equal(invite.href, 'https://chat.whatsapp.com/FYUk0qscP7EK3hvNKSLmHb?s=sh&p=a&iam=2');
  assert.equal(invite.target, '_blank');
  assert.equal(invite.rel, 'noopener noreferrer');
});

test('email lookup is offered from the opening screen and returns registration plus event IDs', async () => {
  const chat = setup({
    lookupEmail: () => ({ ok: true, result: { registrations: [{ registrationId: 'T12', events: [{ event: 'Devibes AI', id: 'D4' }, { event: 'Project Expo', id: 'H2' }] }] } }),
  });
  await chat.send('Check Registration IDs');
  assert.match(chat.transcript(), /Enter the email address you used to register/);
  await chat.send('alice@example.com');
  const lookup = chat.calls.find(call => call.action === 'lookupEmail');
  assert.equal(lookup.email, 'alice@example.com');
  assert.match(chat.transcript(), /Registration ID: T12/);
  assert.match(chat.transcript(), /Devibes AI: D4/);
  assert.match(chat.transcript(), /Project Expo: H2/);
});

test('unregistered email is told to register first', async () => {
  const chat = setup({ lookupEmail: () => ({ ok: true, result: { registrations: [] } }) });
  await chat.send('Check Registration IDs');
  await chat.send('new@example.com');
  assert.match(chat.transcript(), /No active registration was found/);
  assert.match(chat.transcript(), /Please register for TECHNOHOLIC 6\.O first/);
});

test('invalid lookup email is rejected and the email prompt remains available', async () => {
  const chat = setup();
  await chat.send('Check Registration IDs');
  await chat.send('not-an-email');
  assert.match(chat.transcript(), /Please provide a valid email address/);
  assert.equal(vm.runInContext('state', chat.context), 'lookupEmail');
});

test('event information lists all four events and does not disclose their rules', async () => {
  const names = ['Devibes AI', 'Prompt4Planet', 'EcoHype', 'Project Expo'];
  const menu = setup();
  await menu.send('Event Information');
  assert.deepEqual(Array.from(menu.replies()), names);
  for (const name of names) {
    const chat = setup();
    await chat.send('Event Information');
    await chat.send(name);
    assert.match(chat.transcript(), new RegExp(name + ': The rules for the four events will be disclosed soon\\.'));
    assert.doesNotMatch(chat.transcript(), /3 Minute Presentation|PPT presentation mandatory|SANKALP theme|Vibe Coding Competition/);
  }
});

test('a backend refusal never claims registration succeeded', async () => {
  const chat = setup({ register: () => ({ ok: false, error: 'Registration could not be completed.' }) });
  await participantToEvents(chat);
  await chat.tap(2);
  await chat.tap(4);
  await chat.send('Confirm registration');
  assert.match(chat.transcript(), /could not be completed/i);
  assert.doesNotMatch(chat.transcript(), /registration for TECHNOHOLIC 6\.O is confirmed/i);
});

test('registration request payload contains neither class nor department fields', async () => {
  const chat = setup({ register: () => confirmed([{ event: 'EcoHype', id: 'E7' }]) });
  await participantToEvents(chat);
  await chat.tap(2);
  await chat.tap(4);
  await chat.send('Confirm registration');
  const payload = chat.calls.find(call => call.action === 'register').data;
  assert.ok(!('year' in payload));
  assert.ok(!('stream' in payload));
  assert.ok(!('class' in payload));
  assert.ok(!('department' in payload));
});

test('a phone number that is already registered is refused as soon as it is typed', async () => {
  const chat = setup({
    lookupEmail: () => ({ ok: true, result: { registrations: [] } }),
    checkPhone: payload => ({ ok: true, result: { exists: payload.phone === '9833099331' } }),
  });
  await chat.send('Competition Participant');
  await chat.send('tushar@example.com');
  await chat.send('Tushar');
  await chat.send('9833099331');
  assert.match(chat.transcript(), /A registration with this contact number already exists/);
  assert.match(chat.transcript(), /enter the email address you used the first time/);
  assert.equal(vm.runInContext('state', chat.context), 'contactNumber');
  assert.equal(chat.calls.find(call => call.action === 'checkPhone').phone, '9833099331');
  assert.doesNotMatch(chat.transcript(), /select your college/);
  await chat.send('9000011111');
  assert.match(chat.transcript(), /select your college/);
});

test('if the phone check cannot be reached the chat carries on and the save still decides', async () => {
  const chat = setup({
    lookupEmail: () => ({ ok: true, result: { registrations: [] } }),
    checkPhone: () => ({ ok: false, error: 'Unknown request.' }),
  });
  await chat.send('Competition Participant');
  await chat.send('tushar@example.com');
  await chat.send('Tushar');
  await chat.send('9833099331');
  assert.match(chat.transcript(), /select your college/);
});
