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
      replaceChildren(x) { this.children = x ? [x] : []; },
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
  const sendRaw = text => vm.runInContext('handle(' + JSON.stringify(text) + ')', context);
  // Existing scenario tests begin with the first personal detail; treat that
  // as an implicit participant choice. Dedicated tests exercise the new role
  // radio prompt explicitly.
  const send = async text => {
    const state = vm.runInContext('state', context);
    const answer = String(text).toLowerCase();
    // The page opens on the pass radio. Scenario tests that start with a
    // personal detail answer it implicitly; anything that is a navigation
    // command is left to the chat itself.
    const commands = ['visitor', 'competition participant', 'event information', 'main menu', 'start over', 'check my registration'];
    if (state === 'registrationType' && !commands.includes(answer)) {
      await sendRaw('Competition Participant');
    }
    return sendRaw(text);
  };
  // Tap a quick reply by its position in the row.
  const tap = index => elements['#quick-replies'].children[index].onclick();
  return { context, elements, calls, transcript, lastSaid, replies, send, sendRaw, tap };
}

const registration = (overrides = {}) => ({
  ok: true,
  result: {
    status: 'Confirmed', attendingOnly: false,
    events: [{ event: 'EcoHype', id: 'E7' }], ...overrides,
  },
});

test('the very first thing on screen is the pass radio, above the menu', async () => {
  const { transcript, replies, context, elements } = setup();
  assert.match(transcript(), /Welcome to TECHNOHOLIC 6\.O! 🎉/);
  assert.match(transcript(), /Sankalp: Recode the Future, Rebuild the Planet 🌍/);
  assert.match(transcript(), /How would you like to attend\?/);
  // One opening bubble, and the radios sit directly under it.
  assert.equal(elements['#chat-messages'].children.length, 1, 'no welcome bubble stacks above the question');
  assert.deepEqual(Array.from(replies()), ['Visitor', 'Competition Participant'], 'the radio, not the menu, is shown first');
  assert.equal(vm.runInContext('state', context), 'registrationType');
  assert.equal(vm.runInContext("document.querySelector('#quick-replies').attributes.role", context), 'radiogroup');
  assert.equal(vm.runInContext("document.querySelector('#quick-replies').children[0].attributes.role", context), 'radio');
});

test('event information stays reachable from the opening pass question', async () => {
  const { send, sendRaw, replies, transcript } = setup();
  // Typed straight away: no pass type is picked first.
  await sendRaw('Event Information');
  assert.match(transcript(), /Which event would you like to know about\?/);
  assert.deepEqual(Array.from(replies()), ['Devibes AI', 'Prompt4Planet', 'EcoHype', 'Project Expo']);
  await send('EcoHype');
  assert.match(transcript(), /EcoHype/);
  assert.deepEqual(Array.from(replies()), ['Register for the Fest', 'Main menu']);
  // The menu offers just the two actions, with no FAQ or rules option.
  await send('Main menu');
  assert.deepEqual(Array.from(replies()), ['Register for the Fest', 'Event Information']);
});

test('registration asks one question at a time and never asks Student or Teacher', async () => {
  const { send, transcript, context, calls, replies } = setup({ register: () => registration({ events: [{ event: 'Devibes AI', id: 'D3' }] }) });
  await send('Competition Participant');
  assert.match(transcript(), /Competition participant it is/);
  assert.match(transcript(), /What is your full name\?/, 'choosing a pass starts the registration');
  // The event details are still only an answer away, never a question.
  assert.ok(!/how long should the reel be/i.test(transcript()));
  assert.doesNotMatch(transcript().toLowerCase(), /student or teacher/);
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

test('the pass radio comes first: visitor or competition participant before any detail', async () => {
  const { context, transcript, replies } = setup();
  // Nothing is tapped: the radio is already the opening question.
  assert.equal(vm.runInContext('state', context), 'registrationType');
  assert.deepEqual(Array.from(replies()), ['Visitor', 'Competition Participant']);
  assert.equal(vm.runInContext("document.querySelector('#quick-replies').attributes.role", context), 'radiogroup');
  assert.ok(!/full name|email address|select your college/i.test(transcript()), 'no personal detail is asked before the pass');
});

test('the pass type can be switched from the summary before confirming', async () => {
  const { send, context, transcript, replies, calls } = setup({ register: () => registration() });
  await send('Visitor');
  for (const answer of ['Alice', 'a@b.co', 'R J Thakur Jr College', 'First year', 'Commerce']) await send(answer);
  assert.equal(vm.runInContext('state', context), 'confirm');
  assert.match(transcript(), /Registration type[\s\S]*Visitor/);

  // Edit details now offers the pass type, and choosing it re-opens the radio.
  await send('Edit details');
  assert.ok(Array.from(replies()).includes('Pass type'));
  await send('Pass type');
  assert.equal(vm.runInContext('state', context), 'registrationType');
  assert.deepEqual(Array.from(replies()), ['Visitor', 'Competition Participant']);
  await send('Competition Participant');
  // Back on the summary, as a participant who still has to pick events.
  assert.match(transcript(), /Competition participant it is/);
  assert.equal(vm.runInContext('state', context), 'events');
  assert.equal(calls.filter(call => call.action === 'register').length, 0, 'nothing saved yet');
});

test('the textbox exists only when a typed answer is expected', async () => {
  const { send, elements, context } = setup();
  const box = elements['#chat-input'];
  const listed = elements['#college-select'];
  // The opening pass question is a radio: no textbox.
  assert.equal(box.hidden, true, 'no textbox while the pass radio is showing');
  assert.equal(box.disabled, true);
  await send('Competition Participant');
  assert.equal(box.hidden, false, 'the full name is typed');
  assert.equal(box.disabled, false);
  await send('Alice');
  await send('a@b.co');
  assert.equal(vm.runInContext('state', context), 'college');
  assert.equal(box.hidden, true, 'the college list replaces the textbox');
  assert.equal(listed.hidden, false);
  await send('DAV College');
  assert.equal(box.hidden, false, 'the year is typed again');
  assert.equal(listed.hidden, true);
  await send('Third year');
  await send('CS');
  assert.equal(box.hidden, true, 'the events are chosen from buttons');
  assert.equal(elements['#quick-replies'].children.length > 0, true);
  await send('EcoHype');
  await send('Done');
  assert.equal(box.hidden, true, 'Project Expo is a yes/no radio');
  await send('No');
  assert.equal(vm.runInContext('state', context), 'confirm');
  assert.equal(box.hidden, true, 'the summary is answered with buttons');
});

test('the college list offers every official name and nothing else', async () => {
  const { send, elements } = setup();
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
  assert.equal(elements['#chat-input'].hidden, true, 'the text input is hidden while choosing a college');
});

test('the dropdown shows the location next to each college', async () => {
  const { send, elements } = setup();
  await send('Alice');
  await send('a@b.co');
  const options = elements['#college-select'].children;
  const labelled = options.find(option => option.value === 'Datta Meghe College Of Engineering');
  assert.match(labelled.textContent, /Datta Meghe College Of Engineering — Airoli/);
});

test('an unlisted college is rejected', async () => {
  const { send, context, transcript } = setup();
  for (const answer of ['Register for the Fest', 'Alice', 'a@b.co', 'Vivekanand College, Chembur']) await send(answer);
  assert.equal(vm.runInContext('state', context), 'college');
  assert.match(transcript(), /Please select a college from the list/);
});

test('several events can be selected at once in one registration', async () => {
  const { send, context, replies, tap } = setup();
  for (const answer of ['Alice', 'a@b.co', 'Royal College of Science & Commerce', 'Third year', 'BSc IT']) await send(answer);
  assert.deepEqual(Array.from(replies()), ['Devibes AI', 'Prompt4Planet', 'EcoHype', 'Done']);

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
  await tap(3);
  assert.deepEqual(Array.from(vm.runInContext('data.events', context)).sort(), ['Devibes AI', 'EcoHype']);
  assert.equal(vm.runInContext('state', context), 'expoAsk');
  assert.deepEqual(Array.from(replies()), ['Yes', 'No']);
});

test('events can also be typed, and the selection is kept until Done', async () => {
  const { send, context } = setup();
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

test('visitors can register for the fest without being shown event or Expo choices', async () => {
  const { send, context, transcript, replies, calls } = setup({ register: () => ({ ok: true, result: { status: 'Confirmed', registrationId: 'V1', attendingOnly: true, events: [] } }) });
  assert.deepEqual(Array.from(replies()), ['Visitor', 'Competition Participant']);
  await send('Visitor');
  for (const answer of ['Alice', 'a@b.co', 'R J Thakur Jr College', 'First year', 'Commerce']) await send(answer);
  assert.equal(vm.runInContext('state', context), 'confirm');
  assert.match(transcript(), /Visitor — attending the fest/);
  assert.doesNotMatch(Array.from(replies()).join(' '), /No Event/i);
  await send('Confirm registration');
  const payload = calls.find(call => call.action === 'register');
  assert.deepEqual(Array.from(payload.data.events), []);
  assert.match(transcript(), /Your registration ID: V1/);
  assert.match(transcript(), /no competition event ID was issued/);
  assert.doesNotMatch(transcript(), /• .*: [DPEH]\d/);
});

test('Project Expo asks if the participant is the Team Head before collecting team details', async () => {
  const { send, context, transcript, replies } = setup();
  for (const answer of ['Alice', 'a@b.co', 'Royal College of Science & Commerce', 'Final year', 'CS']) await send(answer);
  await send('Done');
  assert.equal(vm.runInContext('state', context), 'expoAsk');
  assert.match(transcript(), /Are you participating in Project Expo\?/);
  assert.deepEqual(Array.from(replies()), ['Yes', 'No']);
  await send('Yes');
  assert.match(transcript(), /Are you the Team Head\?/);
  assert.deepEqual(Array.from(replies()), ['Yes', 'No']);
  await send('Yes');
  assert.match(transcript(), /What is your project name\?/);
  await send('Solar tracker');
  assert.match(transcript(), /How many members/);
  assert.deepEqual(Array.from(replies()), ['1', '2', '3', '4']);
  await send('3');
  await send('Cara Lee');
  await send('Dan Ray');
  assert.equal(vm.runInContext('data.expo.head', context), 'Alice');
  assert.deepEqual(Array.from(vm.runInContext('data.expo.members', context)), ['Alice', 'Cara Lee', 'Dan Ray']);
  assert.equal(vm.runInContext('state', context), 'confirm');

  const size = vm.runInContext('(async () => { state = "expoSize"; data.expo = { head: "Bob Jones", project: "x", members: [] }; try { await handle("5"); } catch (e) {} return state; })()', context);
  assert.equal(await size, 'expoSize', 'more than four members is refused');
});

test('only the Team Head is submitted for Project Expo registration', async () => {
  const { send, calls } = setup({ register: () => registration() });
  for (const answer of ['Alice', 'a@b.co', 'Royal College of Science & Commerce', 'Final year', 'CS']) await send(answer);
  await send('Done');
  await send('Yes');
  await send('Yes');
  for (const answer of ['Solar tracker', '2', 'Cara Lee']) await send(answer);
  await send('Confirm registration');
  const payload = calls.find(call => call.action === 'register');
  assert.equal(payload.data.expo.head, 'Alice');
  assert.deepEqual(Array.from(payload.data.expo.members), ['Alice', 'Cara Lee']);
  assert.equal(payload.data.expo.size, 2);
  assert.ok(Array.from(payload.data.events).includes('Project Expo'), 'Project Expo is one of the registered events');
});

test('a team member gets the Team Head message and cannot submit Project Expo', async () => {
  const { send, context, transcript, calls } = setup({ register: () => registration() });
  for (const answer of ['Alice', 'a@b.co', 'Royal College of Science & Commerce', 'Final year', 'CS', 'EcoHype']) await send(answer);
  await send('Done');
  await send('Yes');
  await send('No');
  assert.match(transcript(), /Only the Team Head can register a Project Expo team/);
  assert.equal(vm.runInContext('state', context), 'confirm');
  await send('Confirm registration');
  const payload = calls.find(call => call.action === 'register');
  assert.deepEqual(Array.from(payload.data.events), ['EcoHype']);
  assert.equal(payload.data.expo, undefined);
});

test('answering no to Project Expo skips the Team Head question and submits no Expo event', async () => {
  const { send, context, calls } = setup({ register: () => registration() });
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
  for (const answer of ['Alice', 'a@b.co', 'Royal College of Science & Commerce', 'Final year', 'CS', 'EcoHype']) await send(answer);
  await send('Done');
  await send('maybe');
  assert.match(transcript(), /Please answer Yes or No for Project Expo participation\./);
  assert.equal(vm.runInContext('state', context), 'expoAsk');
  assert.deepEqual(Array.from(replies()), ['Yes', 'No']);
});

test('a student can join project expo without joining any technoholic event', async () => {
  const { send, context, calls, tap } = setup({ register: () => registration() });
  for (const answer of ['Alice', 'a@b.co', 'Royal College of Science & Commerce', 'Final year', 'CS']) await send(answer);
  await send('Done');
  assert.equal(vm.runInContext('state', context), 'expoAsk');
  await send('Yes');
  await send('Yes');
  for (const answer of ['Solar tracker', '2', 'Cara Lee']) await send(answer);
  await send('Confirm registration');
  const payload = calls.find(call => call.action === 'register');
  assert.deepEqual(Array.from(payload.data.events), ['Project Expo']);
  assert.equal(payload.data.expo.head, 'Alice');
});

test('Project Expo yes/no questions use radio choices and show no change-event option', async () => {
  const { send, context, replies } = setup();
  for (const answer of ['Alice', 'a@b.co', 'Royal College of Science & Commerce', 'Final year', 'CS']) await send(answer);
  await send('Done');
  assert.equal(vm.runInContext('state', context), 'expoAsk');
  assert.deepEqual(Array.from(replies()), ['Yes', 'No']);
  assert.equal(vm.runInContext("document.querySelector('#quick-replies').attributes.role", context), 'radiogroup');
});

test('the summary is shown and nothing saves until the student confirms', async () => {
  const { send, transcript, replies, calls, lastSaid } = setup({ register: () => registration({ registrationId: 'T1' }) });
  for (const answer of ['Alice Smith', 'alice@example.com', 'DAV College', 'Second year', 'Computer Science', 'EcoHype']) await send(answer);
  await send('Done');
  await send('No');
  assert.match(transcript(), /Please check your details\. Would you like to confirm your registration or edit anything\?/);
  for (const expected of ['Alice Smith', 'alice@example.com', 'DAV College', 'Second year', 'Computer Science', 'EcoHype']) {
    assert.ok(transcript().includes(expected), expected);
  }
  assert.match(transcript(), /Degree College/, 'the derived college type is shown in the summary');
  assert.deepEqual(Array.from(replies()), ['Confirm registration', 'Edit details', 'Start over']);
  assert.equal(calls.filter(call => call.action === 'register').length, 0);

  await send('Confirm registration');
  assert.equal(calls.filter(call => call.action === 'register').length, 1);
  assert.match(transcript(), /Your registration for TECHNOHOLIC 6\.O is confirmed! 🎉/);
  assert.match(transcript(), /EcoHype: E7/);
  assert.match(transcript(), /Your registration ID: T1/, 'the participant sees their own Registration_ID');
  assert.doesNotMatch(transcript(), /no competition event ID was issued/);
  assert.doesNotMatch(transcript(), /[a-f0-9]{32}/, 'no internal key is ever shown to the student');
  assert.match(transcript(), /contact the TECHNOHOLIC 6\.O organizing team/);
});

test('details can be corrected before confirming', async () => {
  const { send, context, transcript } = setup();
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

test('confirming shows a processing message while the slow request runs', async () => {
  const chat = require('node:fs').readFileSync('public/registration-chat.js', 'utf8');
  assert.match(chat, /Your registration is being processed/, 'the student is told the registration is running');
  assert.match(chat, /Do not close this page/, 'and told not to close the page');
  const confirm = chat.slice(chat.indexOf("lower === 'confirm registration'")).slice(0, 2000);
  assert.ok(confirm.indexOf('pending(') !== -1, 'the message is shown before the backend is called');
  assert.ok(confirm.indexOf('waiting.replace(confirmation') !== -1, 'and is replaced by the confirmation');
});

test('a failed save is never reported as success', async () => {
  const { send, lastSaid } = setup({ register: () => ({ ok: false, error: 'Registration could not be completed. No confirmation was saved for you — please contact the organisers before trying again.' }) });
  for (const answer of ['Alice', 'a@b.co', 'Royal College of Science & Commerce', 'Second year', 'CS', 'EcoHype']) await send(answer);
  await send('Done');
  await send('No');
  await send('Confirm registration');
  const said = lastSaid();
  assert.doesNotMatch(said, /confirmed! 🎉/);
  assert.match(said, /could not be completed/i);
});

test('registration lookup is not accessible from the menu', async () => {
  const { sendRaw, calls, replies } = setup();
  await sendRaw('Check my registration');
  assert.deepEqual(Array.from(replies()), ['Visitor', 'Competition Participant'], 'the chat is still waiting for a pass type');
  assert.equal(calls.filter(call => call.action === 'lookup').length, 0);
  assert.equal(calls.filter(call => call.action === 'lookup').length, 0);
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
  const { sendRaw, lastSaid } = setup();
  // At the opening pass question the chat asks for a pass type...
  await sendRaw('xyzzy plugh');
  assert.match(lastSaid(), /Please choose Visitor or Competition Participant\./);
  // ...and an unknown event name gets the confirmed-information fallback.
  await sendRaw('Event Information');
  await sendRaw('xyzzy plugh');
  assert.match(lastSaid(), /I'm sorry, I don't have confirmed information about that yet\. Please contact the TECHNOHOLIC 6\.O organizing team\./);
});

test('without the sheets backend the bot shows steps but never saves or invents IDs', async () => {
  const { send, context, transcript, elements } = setup({}, { offline: true });
  await send('Competition Participant');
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
  for (const answer of ['Alice', 'a@b.co', 'DAV College', 'Third year', 'CS', 'EcoHype']) await send(answer);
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
  for (const answer of ['Alice', 'a@b.co', 'St Lawrence High School', 'First year', 'Commerce', 'EcoHype']) await send(answer);
  await send('Done');
  await send('No');
  assert.equal(vm.runInContext('data.collegeType', context), 'Junior College');
  await send('Confirm registration');
  assert.equal(calls.find(call => call.action === 'register').data.collegeType, 'Junior College');
});

test('the college type follows a correction to the college', async () => {
  const { send, context } = setup({ register: () => registration() });
  for (const answer of ['Alice', 'a@b.co', 'DAV College', 'Third year', 'CS', 'EcoHype']) await send(answer);
  await send('Done');
  await send('No');
  assert.equal(vm.runInContext('data.collegeType', context), 'Degree College');
  await send('college: St Lawrence High School');
  assert.equal(vm.runInContext('data.college', context), 'St Lawrence High School');
  assert.equal(vm.runInContext('data.collegeType', context), 'Junior College');
});

test('a backend refusal for Project Expo is reported without claiming success', async () => {
  const { send, transcript, calls } = setup({
    register: () => ({ ok: false, error: 'Only the Team Head can register a Project Expo team.' }),
  });
  for (const answer of ['Alice', 'a@b.co', 'Royal College of Science & Commerce', 'Second year', 'CS']) await send(answer);
  await send('Done');
  await send('Yes');
  await send('Yes');
  for (const answer of ['Solar tracker', '1']) await send(answer);
  await send('Confirm registration');
  assert.match(transcript(), /Nothing was saved/);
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
  for (const answer of ['Alice Smith', 'alice@example.com', 'Royal College of Science & Commerce', 'Second year', 'Computer Science', 'Devibes AI']) await send(answer);
  await send('Done');
  await send('No');
  await send('Confirm registration');
  assert.equal(calls.filter(call => call.action === 'register').length, 1, 'the refusal was reported once, not retried');
  assert.match(transcript(), /could not be completed/i);
});
