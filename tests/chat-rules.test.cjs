const { test } = require('node:test');
const assert = require('node:assert/strict');
const vm = require('node:vm');
const fs = require('node:fs');

function setup() {
  function element() {
    return {
      children: [], value: '', hidden: false, disabled: false, required: false,
      appendChild(x) { this.children.push(x); },
      replaceChildren() { this.children = []; },
      addEventListener() {},
      classList: { add() {} },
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
  const window = { TECHNOHOLIC_SHEETS_CONFIG: { WEB_APP_URL: '' } };
  window.self = window.top = window;
  const context = vm.createContext({ window, document, console });
  vm.runInContext(fs.readFileSync('public/event-rules.js', 'utf8'), context);
  vm.runInContext(fs.readFileSync('public/registration-chat.js', 'utf8'), context);
  const transcript = () => elements['#chat-messages'].children.map(row => row.children[0]?.textContent || '').join('\n');
  const quickReplies = () => elements['#quick-replies'].children.map(button => button.textContent);
  return { context, elements, transcript, quickReplies };
}

test('the menu offers rules help and the rulebooks are reachable', async () => {
  const { context, quickReplies } = setup();
  assert.deepEqual(Array.from(quickReplies()), [
    'Register', 'Event information', 'Rules help', 'Check registration', 'Update registration', 'Cancel registration',
  ]);

  await vm.runInContext("handle('Rules help')", context);
  assert.equal(vm.runInContext('state', context), 'rulesView');
  assert.deepEqual(Array.from(quickReplies()), [
    'Devibes AI · Vibe coding', 'Prompt4Planet · Poster', 'EcoHype · Reel', 'Main menu',
  ]);

  await vm.runInContext("handle('EcoHype · Reel')", context);
  const text = (await vm.runInContext('messages.children.map(r => r.children[0].textContent).join("\\n")', context));
  assert.match(text, /Reel Making Competition/);
  assert.match(text, /30–50 seconds/);
  assert.match(text, /RegistrationNo_CollegeName/);
});

test('an event can be named the way students say it: vibe coding, poster, reel', async () => {
  const { context } = setup();
  for (const [said, expected] of [
    ['vibe coding', /Vibe Coding Competition/],
    ['poster', /AI Image Generation Competition/],
    ['reel', /Reel Making Competition/],
    ['Devibes AI · Vibe coding', /Vibe Coding Competition/],
  ]) {
    await vm.runInContext("handle('Rules help')", context);
    await vm.runInContext('handle(' + JSON.stringify(said) + ')', context);
    const text = await vm.runInContext('messages.children.at(-1).children[0].textContent', context);
    assert.match(text, expected, said);
    assert.equal(vm.runInContext('state', context), 'rulesView');
    await vm.runInContext("handle('Main menu')", context);
  }
});

test('a free-text rule question is answered from the rulebook', async () => {
  const { context } = setup();
  await vm.runInContext("handle('how long should the reel be')", context);
  const answer = await vm.runInContext('messages.children.at(-1).children[0].textContent', context);
  assert.match(answer, /Reel duration/);
  assert.match(answer, /30–50 seconds long/);
  assert.equal(vm.runInContext('state', context), 'rulesView');

  await vm.runInContext("handle('Ask another question')", context);
  assert.equal(vm.runInContext('state', context), 'rulesView');
  await vm.runInContext("handle('Main menu')", context);
  assert.equal(vm.runInContext('state', context), 'menu');
});

test('event information still registers and now links to the rulebook', async () => {
  const { context } = setup();
  await vm.runInContext("handle('Event information')", context);
  await vm.runInContext("handle('Prompt4Planet')", context);
  assert.equal(vm.runInContext('state', context), 'infoRules');
  const text = await vm.runInContext('messages.children.map(r => r.children[0].textContent).join("\\n")', context);
  assert.match(text, /AI Image Generation Competition/);
  assert.doesNotMatch(text, /Official event information is not available yet/);
  await vm.runInContext("handle('Read full rules')", context);
  const rules = await vm.runInContext('messages.children.at(-1).children[0].textContent', context);
  assert.match(rules, /Name_RegistrationNo_EventIDNo/);
  assert.equal(vm.runInContext('state', context), 'rulesView');
});

test('registration is unchanged by the rules features', async () => {
  const { context } = setup();
  for (const value of ['Register', 'Student Name', 'student@example.com', 'New Girls School & Jr. College', 'First year', 'Science', 'Devibes AI', 'No']) {
    await vm.runInContext('handle(' + JSON.stringify(value) + ')', context);
  }
  assert.equal(vm.runInContext('state', context), 'confirm');
});
