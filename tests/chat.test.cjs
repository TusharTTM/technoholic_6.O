const { test } = require('node:test');
const assert = require('node:assert/strict');
const vm = require('node:vm');
const fs = require('node:fs');

/* Drives public/registration-chat.js with a stub DOM and a scripted backend. */
function setup(backend = {}, options = {}) {
  function element() {
    return {
      children: [], value: '', hidden: false, disabled: false, required: false,
      appendChild(x) { this.children.push(x); if (x.tagName === 'OPTION') this.children = this.children; },
      replaceChildren() { this.children = []; },
      addEventListener(type, fn) { this.handlers = this.handlers || {}; this.handlers[type] = fn; },
      setAttribute() {},
      classList: { add() {} },
      focus() {},
    };
  }
  const elements = Object.fromEntries(
    ['#chat-messages', '#chat-form', '#chat-input', '#quick-replies', '#bot-status', '#college-select', '#reset-chat', '#theme-toggle']
      .map(key => [key, element()]),
  );
  const document = {
    querySelector: key => elements[key],
    createElement: element,
    documentElement: { classList: { add() {} }, dataset: {} },
  };
  const calls = [];
  const fetch = async (url, options) => {
    const payload = options && options.body ? JSON.parse(options.body) : null;
    calls.push(payload || { action: 'GET' });
    // An endpoint can be made unreachable, to model the cutover to the
    // deployment in the new Google account.
    if (options.deadUrl && String(url).includes(options.deadUrl)) throw Error('network down');
    if (!payload) return { ok: true, json: async () => ({ ok: true, events: [] }) };
    const handler = backend[payload.action];
    const result = handler ? handler(payload) : { ok: true, result: {} };
    return { ok: true, json: async () => result };
  };
  const config = { WEB_APP_URL: options.offline ? '' : 'https://example.test/exec' };
  if (options.fallback) config.FALLBACK_WEB_APP_URL = 'https://fallback.test/exec';
  const window = { TECHNOHOLIC_SHEETS_CONFIG: config, fetch };
  window.self = window.top = window;
  const context = vm.createContext({ window, document, console, fetch });
  for (const file of ['public/event-rules.js', 'public/colleges.js', 'public/registration-chat.js']) {
    vm.runInContext(fs.readFileSync(file, 'utf8'), context);
  }
  // Text of one bubble: plain messages use textContent, the review bubble builds
  // a title, a definition list and a hint.
  const bubbleText = row => {
    if (!row) return '';
    const bubble = row.children[0];
    if (!bubble) return '';
    if (typeof bubble.textContent === 'string' && bubble.textContent) return bubble.textContent;
    const parts = [];
    const walk = node => {
      if (!node) return;
      if (typeof node.textContent === 'string' && node.textContent) parts.push(node.textContent);
      (node.children || []).forEach(walk);
    };
    walk(bubble);
    return parts.join(' ');
  };
  const transcript = () => elements['#chat-messages'].children.map(bubbleText).join('\n');
  const lastSaid = () => bubbleText(elements['#chat-messages'].children.at(-1));
  const replies = () => elements['#quick-replies'].children.map(button => button.textContent);
  // The quick replies are the only clickable answers; feed them in one at a time.
  const send = text => vm.runInContext('handle(' + JSON.stringify(text) + ')', context);
  // Tap a quick reply by its position in the row.
  const tap = index => elements['#quick-replies'].children[index].onclick();
  return { context, elements, calls, transcript, lastSaid, replies, send, tap };
}

const registration = (overrides = {}) => ({
  ok: true,
  result: {
    accessCode: 'a'.repeat(64), status: 'Confirmed', attendingOnly: false,
    events: [{ event: 'EcoHype', id: 'E7' }], ...overrides,
  },
});

test('first message and menu follow the organisers\' instructions', async () => {
  const { transcript, replies } = setup();
  assert.match(transcript(), /Welcome to TECHNOHOLIC 6\.O! 🎉/);
  assert.match(transcript(), /Sankalp: Recode the Future, Rebuild the Planet 🌍/);
  assert.deepEqual(Array.from(replies()), ['Register for the Fest', 'Event Information', 'Check my registration']);
});

test('the menu offers registration, event information and the ID lookup, and nothing else', async () => {
  const { send, replies, transcript } = setup();
  const menu = Array.from(replies());
  assert.ok(!menu.some(label => /faq|rules|help/i.test(label)), 'no FAQ or rules option');
  assert.ok(!menu.some(label => /other college/i.test(label)), 'no Other College option');

  // Asking a question about the rulebooks is not answered any more.
  await send('how long should the reel be?');
  assert.match(transcript(), /I don't have confirmed information about that yet/);
});

test('registration asks one question at a time and never asks Student or Teacher', async () => {
  const { send, transcript, context, calls } = setup({ register: () => registration({ events: [{ event: 'Devibes AI', id: 'D3' }] }) });
  await send('Register for the Fest');
  assert.match(transcript(), /What is your full name\?/);
  await send('Alice Smith');
  assert.match(transcript(), /What is your email address\?/);
  await send('alice@example.com');
  assert.match(transcript(), /select your college from the list/);
  assert.equal(vm.runInContext('data.college', context), undefined);
  assert.doesNotMatch(transcript(), /Degree College or a Junior College/, 'the college type is never asked for');

  // Choosing from the list is the official path.
  await send('Royal College of Science & Commerce');
  assert.match(transcript(), /Which class or year are you in\?/);
  await send('Second year');
  assert.match(transcript(), /What is your department or stream\?/);
  await send('Computer Science');
  assert.match(transcript(), /Which events would you like to participate in\?/);

  const all = transcript().toLowerCase();
  assert.doesNotMatch(all, /student or teacher|are you a student|are you a teacher/);
  // nothing is written to the backend before confirmation
  assert.equal(calls.filter(call => call.action === 'register').length, 0);
});

test('the college list offers every official name and nothing else', async () => {
  const { send, elements } = setup();
  await send('Register for the Fest');
  await send('Alice');
  await send('a@b.co');
  const options = elements['#college-select'].children.map(option => option.value);
  // Every college is offered in one list: the Degree College List, the junior
  // schools, and the degree colleges the Degree College List does not repeat.
  for (const expected of [
    'Datta Meghe College Of Engineering',
    'Anand Vishwa Gurukul Senior Night College',
    'St Lawrence High School',
    'New Girls School & Jr. College',
    'Royal College of Science & Commerce',
    'Arya Gurukul International College',
  ]) {
    assert.ok(options.includes(expected), expected);
  }
  assert.equal(options.length, 51, 'the fifty colleges and the empty placeholder');
  assert.ok(!options.some(option => /other college/i.test(option)), 'no Other College in the list');
  assert.equal(elements['#chat-input'].hidden, false, 'a college that is not listed can still be typed');
});

test('the dropdown shows the location next to each college', async () => {
  const { send, elements } = setup();
  await send('Register for the Fest');
  await send('Alice');
  await send('a@b.co');
  const options = elements['#college-select'].children;
  const labelled = options.find(option => option.value === 'Datta Meghe College Of Engineering');
  assert.match(labelled.textContent, /Datta Meghe College Of Engineering — Airoli/);
});

test('a college that is not on the list can be typed and is recorded as it was typed', async () => {
  const { send, context, transcript } = setup();
  await send('Register for the Fest');
  await send('Alice');
  await send('a@b.co');
  await send('Vivekanand College, Chembur');
  assert.equal(vm.runInContext('data.college', context), 'Vivekanand College, Chembur');
  assert.equal(vm.runInContext('data.collegeType', context), 'Other College');
  assert.match(transcript(), /not in the official list/);
});

test('several events can be selected at once in one registration', async () => {
  const { send, context, replies, tap } = setup();
  await send('Register for the Fest');
  for (const answer of ['Alice', 'a@b.co', 'Royal College of Science & Commerce', 'Third year', 'BSc IT']) await send(answer);
  assert.deepEqual(Array.from(replies()), ['Devibes AI', 'Prompt4Planet', 'EcoHype', 'No Event — Not in any of these three', 'Done']);

  // Tapping an event selects it, and tapping another keeps the first one.
  await tap(0);
  await tap(2);
  assert.deepEqual(Array.from(vm.runInContext('data.events', context)).sort(), ['Devibes AI', 'EcoHype']);
  assert.match(Array.from(replies()).join(' '), /✓ Devibes AI/);
  assert.match(Array.from(replies()).join(' '), /✓ EcoHype/);
  assert.equal(vm.runInContext('state', context), 'events', 'the student is still choosing');

  // Tapping a selected event again takes it back out.
  await tap(0);
  assert.deepEqual(Array.from(vm.runInContext('data.events', context)), ['EcoHype']);

  // Done finishes the selection and moves on to the project expo question.
  await tap(0);
  await tap(4);
  assert.deepEqual(Array.from(vm.runInContext('data.events', context)).sort(), ['Devibes AI', 'EcoHype']);
  assert.equal(vm.runInContext('state', context), 'expoAsk');
  assert.deepEqual(Array.from(replies()), ['Yes', 'No', 'Change my events']);
});

test('events can also be typed, and the selection is kept until Done', async () => {
  const { send, context } = setup();
  await send('Register for the Fest');
  for (const answer of ['Alice', 'a@b.co', 'Royal College of Science & Commerce', 'Third year', 'BSc IT']) await send(answer);
  await send('Devibes AI');
  assert.equal(vm.runInContext('state', context), 'events');
  await send('EcoHype');
  assert.deepEqual(Array.from(vm.runInContext('data.events', context)), ['Devibes AI', 'EcoHype']);
  await send('Done');
  assert.equal(vm.runInContext('state', context), 'expoAsk');
  await send('No');
  assert.equal(vm.runInContext('state', context), 'confirm');
  assert.deepEqual(Array.from(vm.runInContext('data.events', context)), ['Devibes AI', 'EcoHype']);
});

test('attending only gets a registration ID of its own and no event ID', async () => {
  const { send, context, transcript, lastSaid, calls } = setup({ register: () => ({ ok: true, result: { status: 'Confirmed', attendingOnly: true, attendingId: 'T1', events: [] } }) });
  await send('Register for the Fest');
  for (const answer of ['Alice', 'a@b.co', 'R J Thakur Jr College', 'First year', 'Commerce']) await send(answer);
  await send('No Event — Not in any of these three');
  assert.deepEqual(Array.from(vm.runInContext('data.events', context)), []);
  assert.equal(vm.runInContext('state', context), 'events');
  await send('Done');
  assert.equal(vm.runInContext('state', context), 'expoAsk');
  await send('No');
  assert.equal(vm.runInContext('state', context), 'confirm');
  await send('Confirm registration');
  const payload = calls.find(call => call.action === 'register');
  assert.deepEqual(Array.from(payload.data.events), []);
  assert.match(transcript(), /Your registration ID: T1/);
  assert.doesNotMatch(transcript(), /• .*: [DPEH]\d/);
  assert.doesNotMatch(lastSaid(), /• .*: [DPEH]\d/);
});

test('Project Expo asks for the name of the Team Head and the team, maximum four', async () => {
  const { send, context, transcript, replies } = setup();
  await send('Register for the Fest');
  for (const answer of ['Alice', 'a@b.co', 'Royal College of Science & Commerce', 'Final year', 'CS']) await send(answer);
  await send('Done');
  assert.equal(vm.runInContext('state', context), 'expoAsk');
  assert.match(transcript(), /Are you participating in project expo\?/);
  await send('Yes');
  assert.match(transcript(), /who is the Team Head\?/);
  await send('Bob Jones');
  assert.match(transcript(), /What is your project name\?/);
  await send('Solar tracker');
  assert.match(transcript(), /How many members/);
  assert.deepEqual(Array.from(replies()), ['1', '2', '3', '4']);
  await send('3');
  await send('Cara Lee');
  await send('Dan Ray');
  assert.equal(vm.runInContext('data.expo.head', context), 'Bob Jones');
  assert.deepEqual(Array.from(vm.runInContext('data.expo.members', context)), ['Bob Jones', 'Cara Lee', 'Dan Ray']);
  assert.equal(vm.runInContext('state', context), 'confirm');

  const size = vm.runInContext('(async () => { state = "expoSize"; data.expo = { head: "Bob Jones", project: "x", members: [] }; try { await handle("5"); } catch (e) {} return state; })()', context);
  assert.equal(await size, 'expoSize', 'more than four members is refused');
});

test('the Team Head is sent to the backend with the team, and Project Expo is an event', async () => {
  const { send, calls } = setup({ register: () => registration() });
  await send('Register for the Fest');
  for (const answer of ['Alice', 'a@b.co', 'Royal College of Science & Commerce', 'Final year', 'CS']) await send(answer);
  await send('Done');
  await send('Yes');
  for (const answer of ['Bob Jones', 'Solar tracker', '2', 'Cara Lee']) await send(answer);
  await send('Confirm registration');
  const payload = calls.find(call => call.action === 'register');
  assert.equal(payload.data.expo.head, 'Bob Jones');
  assert.deepEqual(Array.from(payload.data.expo.members), ['Bob Jones', 'Cara Lee']);
  assert.equal(payload.data.expo.size, 2);
  assert.ok(Array.from(payload.data.events).includes('Project Expo'), 'Project Expo is one of the registered events');
});

test('answering no to project expo sends no team and no project expo event', async () => {
  const { send, context, calls } = setup({ register: () => registration() });
  await send('Register for the Fest');
  for (const answer of ['Alice', 'a@b.co', 'Royal College of Science & Commerce', 'Final year', 'CS', 'EcoHype']) await send(answer);
  await send('Done');
  assert.equal(vm.runInContext('state', context), 'expoAsk');
  await send('No');
  assert.equal(vm.runInContext('state', context), 'confirm');
  assert.equal(vm.runInContext('data.expoParticipating', context), false);
  await send('Confirm registration');
  const payload = calls.find(call => call.action === 'register');
  assert.deepEqual(Array.from(payload.data.events), ['EcoHype']);
  assert.equal(payload.data.expo, undefined, 'no team details are sent when the answer is no');
});

test('an answer to the project expo question that is neither yes nor no is refused', async () => {
  const { send, context, transcript, replies } = setup();
  await send('Register for the Fest');
  for (const answer of ['Alice', 'a@b.co', 'Royal College of Science & Commerce', 'Final year', 'CS', 'EcoHype']) await send(answer);
  await send('Done');
  await send('maybe');
  assert.match(transcript(), /Please answer Yes or No for project expo participation\./);
  assert.equal(vm.runInContext('state', context), 'expoAsk');
  assert.deepEqual(Array.from(replies()), ['Yes', 'No', 'Change my events']);
});

test('a student can join project expo without joining any technoholic event', async () => {
  const { send, context, calls, tap } = setup({ register: () => registration() });
  await send('Register for the Fest');
  for (const answer of ['Alice', 'a@b.co', 'Royal College of Science & Commerce', 'Final year', 'CS']) await send(answer);
  await tap(4);
  assert.equal(vm.runInContext('state', context), 'expoAsk');
  await send('Yes');
  for (const answer of ['Bob Jones', 'Solar tracker', '2', 'Cara Lee']) await send(answer);
  await send('Confirm registration');
  const payload = calls.find(call => call.action === 'register');
  assert.deepEqual(Array.from(payload.data.events), ['Project Expo']);
  assert.equal(payload.data.expo.head, 'Bob Jones');
});

test('the student can go back and change the events from the project expo question', async () => {
  const { send, context, replies, tap } = setup();
  await send('Register for the Fest');
  for (const answer of ['Alice', 'a@b.co', 'Royal College of Science & Commerce', 'Final year', 'CS']) await send(answer);
  await tap(4);
  assert.equal(vm.runInContext('state', context), 'expoAsk');
  await send('Change my events');
  assert.equal(vm.runInContext('state', context), 'events');
  assert.deepEqual(Array.from(replies()), ['Devibes AI', 'Prompt4Planet', 'EcoHype', 'No Event — Not in any of these three', 'Done']);
});

test('the summary is shown and nothing saves until the student confirms', async () => {
  const { send, transcript, replies, calls, lastSaid } = setup({ register: () => registration() });
  await send('Register for the Fest');
  for (const answer of ['Alice Smith', 'alice@example.com', 'Royal College of Science & Commerce', 'Second year', 'Computer Science', 'EcoHype']) await send(answer);
  await send('Done');
  await send('No');
  assert.match(transcript(), /Please check your details\. Would you like to confirm your registration or edit anything\?/);
  for (const expected of ['Alice Smith', 'alice@example.com', 'Royal College of Science & Commerce', 'Second year', 'Computer Science', 'EcoHype']) {
    assert.ok(transcript().includes(expected), expected);
  }
  assert.match(transcript(), /Degree College/, 'the derived college type is shown in the summary');
  assert.deepEqual(Array.from(replies()), ['Confirm registration', 'Edit details', 'Start over']);
  assert.equal(calls.filter(call => call.action === 'register').length, 0);

  await send('Confirm registration');
  assert.equal(calls.filter(call => call.action === 'register').length, 1);
  assert.match(transcript(), /Your registration for TECHNOHOLIC 6\.O is confirmed! 🎉/);
  assert.match(transcript(), /EcoHype: E7/);
  assert.doesNotMatch(transcript(), /a{8}/, 'the private access code must never be shown to the student');
  assert.doesNotMatch(transcript(), /Private access code/i);
  assert.match(transcript(), /contact the TECHNOHOLIC 6\.O organizing team/);
});

test('details can be corrected before confirming', async () => {
  const { send, context, transcript } = setup();
  await send('Register for the Fest');
  for (const answer of ['Alice', 'a@b.co', 'Royal College of Science & Commerce', 'Second year', 'CS', 'EcoHype']) await send(answer);
  await send('Done');
  await send('No');
  await send('stream: Information Technology');
  assert.equal(vm.runInContext('data.stream', context), 'Information Technology');
  await send('Edit details');
  await send('Class / year');
  await send('Third year');
  assert.equal(vm.runInContext('data.year', context), 'Third year');
  assert.match(transcript(), /Please check your details/);
});

test('a failed save is never reported as success', async () => {
  const { send, lastSaid } = setup({ register: () => ({ ok: false, error: 'Registration could not be completed. No confirmation was saved for you — please contact the organisers before trying again.' }) });
  await send('Register for the Fest');
  for (const answer of ['Alice', 'a@b.co', 'Royal College of Science & Commerce', 'Second year', 'CS', 'EcoHype']) await send(answer);
  await send('Done');
  await send('No');
  await send('Confirm registration');
  const said = lastSaid();
  assert.doesNotMatch(said, /confirmed! 🎉/);
  assert.match(said, /could not be completed/i);
});

test('check, edit and cancel are reachable from the menu and need an organiser code', async () => {
  const existing = {
    name: 'Alice', email: 'a@b.co', collegeType: 'Degree College', college: 'Royal College of Science & Commerce',
    year: 'Second year', stream: 'CS', attendingOnly: false, status: 'Confirmed',
    events: [{ event: 'Devibes AI', id: 'D4' }], expo: null,
  };
  const { send, calls, transcript, lastSaid, replies } = setup({
    lookup: () => ({ ok: true, result: existing }),
    update: () => ({ ok: true, result: existing }),
    cancel: () => ({ ok: true, result: { status: 'Cancelled' } }),
  });
  await send('Check my registration');
  await send('c'.repeat(64));
  assert.match(transcript(), /Devibes AI D4/);
  assert.deepEqual(Array.from(replies()), ['Edit registration', 'Cancel registration', 'Main menu']);

  await send('Edit registration');
  assert.match(transcript(), /You can correct any detail/);
  await send('year: Third year');
  await send('Confirm registration');
  const update = calls.find(call => call.action === 'update');
  assert.equal(update.data.year, 'Third year');
  assert.equal(update.id, 'c'.repeat(64));
});

test('a registration can be cancelled with the same code', async () => {
  const existing = {
    name: 'Alice', email: 'a@b.co', collegeType: 'Degree College', college: 'Royal College of Science & Commerce',
    year: 'Second year', stream: 'CS', attendingOnly: false, status: 'Confirmed',
    events: [{ event: 'Devibes AI', id: 'D4' }], expo: null,
  };
  const { send, calls, transcript } = setup({
    lookup: () => ({ ok: true, result: existing }),
    cancel: () => ({ ok: true, result: { status: 'Cancelled' } }),
  });
  await send('Check my registration');
  await send('c'.repeat(64));
  await send('Cancel registration');
  assert.match(transcript(), /Cancel your TECHNOHOLIC 6\.O registration/);
  await send('Confirm cancellation');
  assert.equal(calls.filter(call => call.action === 'cancel').length, 1);
  assert.match(transcript(), /has been cancelled/);
});

test('event information shows the official details of each event', async () => {
  const { send, lastSaid, transcript } = setup();
  await send('Event Information');
  await send('Prompt4Planet');
  assert.match(lastSaid(), /AI Image Generation Competition/);
  assert.match(lastSaid(), /Image ratio: 3:4/);
  assert.doesNotMatch(transcript(), /Read full rules/);
});

test('the Project Expo details come from the official rulebook', async () => {
  const { send, lastSaid } = setup();
  await send('Event Information');
  await send('Project Expo');
  assert.match(lastSaid(), /3 minutes per team/);
  assert.match(lastSaid(), /1 to 4 members/);
  assert.match(lastSaid(), /PPT presentation mandatory/);
  assert.match(lastSaid(), /KBP College, Thane/);
});

test('unknown answers get the confirmed-information fallback, never invented facts', async () => {
  const { send, lastSaid } = setup();
  await send('xyzzy plugh');
  assert.match(lastSaid(), /I'm sorry, I don't have confirmed information about that yet\. Please contact the TECHNOHOLIC 6\.O organizing team\./);
});

test('without the sheets backend the bot shows steps but never saves or invents IDs', async () => {
  const { send, context, transcript, elements } = setup({}, { offline: true });
  await send('Register for the Fest');
  assert.match(transcript(), /cannot save anything/);
  assert.match(elements['#bot-status'].textContent, /Not connected/);
  for (const answer of ['Alice', 'a@b.co', 'Royal College of Science & Commerce', 'Second year', 'CS', 'EcoHype']) await send(answer);
  await send('Done');
  await send('No');
  assert.equal(vm.runInContext('state', context), 'confirm');
  await send('Confirm registration');
  assert.match(transcript(), /not connected.*Nothing has been saved and no ID has been issued/s);
  assert.doesNotMatch(transcript(), /confirmed! 🎉/);
  assert.doesNotMatch(transcript(), /• EcoHype: E\d/);

  await send('Check my registration');
  await send('c'.repeat(64));
  assert.match(transcript(), /not connected yet, so nothing can be saved/);
  assert.match(transcript(), /Nothing has been changed/);
});

test('without the sheets backend the event details still show', async () => {
  const { send, transcript } = setup({}, { offline: true });
  await send('Event Information');
  await send('Prompt4Planet');
  assert.match(transcript(), /only show the official details below/);
  assert.match(transcript(), /AI Image Generation Competition/);
});

test('the college type is derived from the college that was picked, never asked', async () => {
  const { send, context, calls, transcript } = setup({ register: () => registration() });
  await send('Register for the Fest');
  for (const answer of ['Alice', 'a@b.co', 'Datta Meghe College Of Engineering', 'Third year', 'CS', 'EcoHype']) await send(answer);
  await send('Done');
  await send('No');
  assert.equal(vm.runInContext('data.collegeType', context), 'Degree College');
  await send('Confirm registration');
  const payload = calls.find(call => call.action === 'register');
  assert.equal(payload.data.collegeType, 'Degree College');
  assert.doesNotMatch(transcript(), /Are you studying in a Degree College/);
});

test('a junior college from the list records a Junior College type', async () => {
  const { send, context, calls } = setup({ register: () => registration() });
  await send('Register for the Fest');
  for (const answer of ['Alice', 'a@b.co', 'St Lawrence High School', 'First year', 'Commerce', 'EcoHype']) await send(answer);
  await send('Done');
  await send('No');
  assert.equal(vm.runInContext('data.collegeType', context), 'Junior College');
  await send('Confirm registration');
  assert.equal(calls.find(call => call.action === 'register').data.collegeType, 'Junior College');
});

test('the college type follows a correction to the college', async () => {
  const { send, context } = setup({ register: () => registration() });
  await send('Register for the Fest');
  for (const answer of ['Alice', 'a@b.co', 'Royal College of Science & Commerce', 'Third year', 'CS', 'EcoHype']) await send(answer);
  await send('Done');
  await send('No');
  assert.equal(vm.runInContext('data.collegeType', context), 'Degree College');
  await send('college: St Lawrence High School');
  assert.equal(vm.runInContext('data.college', context), 'St Lawrence High School');
  assert.equal(vm.runInContext('data.collegeType', context), 'Junior College');
});

test('an unlisted college against an API that still asks for a type explains itself', async () => {
  // The running deployment still carries the older code that demands a degree
  // or junior college type. That must not read as a generic failure.
  const { send, transcript, calls } = setup({
    register: () => ({ ok: false, error: 'Please choose Degree College or Junior College.' }),
  });
  await send('Register for the Fest');
  for (const answer of ['Alice', 'a@b.co', 'Vivekanand College, Chembur', 'Second year', 'CS', 'EcoHype']) await send(answer);
  await send('Done');
  await send('No');
  await send('Confirm registration');
  assert.match(transcript(), /Nothing was saved/);
  assert.match(transcript(), /not on the official list/);
  assert.match(transcript(), /contact the TECHNOHOLIC 6\.O organizing team/i);
  assert.doesNotMatch(transcript(), /confirmed! 🎉/);
  assert.equal(calls.filter(call => call.action === 'register').length, 1);
});

test('a team head the running deployment refuses explains itself too', async () => {
  // The running deployment insists that the student registering the team is
  // the Team Head, so it refuses a team with another head.
  const { send, transcript, calls } = setup({
    register: () => ({ ok: false, error: 'Member 1 must be the Team Head.' }),
  });
  await send('Register for the Fest');
  for (const answer of ['Alice', 'a@b.co', 'Royal College of Science & Commerce', 'Second year', 'CS', 'Project Expo']) await send(answer);
  await send('Done');
  for (const answer of ['Bob Jones', 'Solar tracker', '1']) await send(answer);
  await send('Confirm registration');
  assert.match(transcript(), /Nothing was saved/);
  assert.match(transcript(), /name of the Team Head/);
  assert.doesNotMatch(transcript(), /confirmed! 🎉/);
  assert.equal(calls.filter(call => call.action === 'register').length, 1);
});

test('the chat saves through the fallback endpoint when the primary one is unreachable', async () => {
  // The database is moving to a new Google account, so the site tries the
  // new deployment first and falls back to the old one while the cutover
  // happens. A registration must still be saved, never silently dropped.
  const saved = [];
  const backend = {
    register: payload => {
      saved.push(payload.data);
      return { ok: true, result: { status: 'Confirmed', events: [{ event: 'Devibes AI', id: 'D1' }] } };
    },
  };
  const { send, transcript } = setup(backend, { fallback: true, deadUrl: 'example.test' });
  await send('Register for the Fest');
  for (const answer of ['Asha Patil', 'asha@example.com', 'DAV College', 'Second year', 'Computer Science', 'Devibes AI']) await send(answer);
  await send('Done');
  await send('No');
  await send('Confirm registration');
  assert.equal(saved.length, 1, 'the registration was saved through the fallback');
  assert.equal(saved[0].email, 'asha@example.com');
  assert.match(transcript(), /D1/);
});

test('a rejected registration is not retried on the fallback endpoint', async () => {
  // The primary backend answered and refused the registration. Falling back
  // then could save the same entry to a second database, so the refusal is
  // reported as it is.
  const backend = {
    register: () => ({ ok: false, error: 'Registration could not be completed. No confirmation was saved for you — please contact the organisers before trying again.' }),
  };
  const { send, transcript, calls } = setup(backend, { fallback: true });
  await send('Register for the Fest');
  for (const answer of ['Alice Smith', 'alice@example.com', 'Royal College of Science & Commerce', 'Second year', 'Computer Science', 'Devibes AI']) await send(answer);
  await send('Done');
  await send('No');
  await send('Confirm registration');
  assert.equal(calls.filter(call => call.action === 'register').length, 1, 'the refusal was reported once, not retried');
  assert.match(transcript(), /could not be completed/i);
});
