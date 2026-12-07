const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');

/* Guards the shape of the published site: the registration bot and nothing else. */

const read = file => fs.readFileSync(file, 'utf8');

test('the site root is the registration bot', () => {
  const html = read('index.html');
  for (const id of [
    'chat-messages', 'chat-form', 'chat-input', 'college-select',
    'quick-replies', 'theme-toggle',
  ]) {
    assert.match(html, new RegExp(`id="${id}"`), `the root page is missing #${id}`);
  }
  for (const script of ['google-sheets-config.js', 'event-rules.js', 'colleges.js', 'registration-chat.js']) {
    assert.match(html, new RegExp(`src="\\./${script.replace(/\./g, '\\.')}"`), `the root page does not load ${script}`);
  }
  assert.match(html, /aria-label="Technoholic registration chat"/);
  assert.doesNotMatch(html, /Registration assistant|How would you like to attend TECHNOHOLIC|Choose Visitor or Competition Participant below|class="bot-title"|id="bot-status"|id="reset-chat"|class="chat-top"/);
  assert.doesNotMatch(html, /h1,\s*h2|h2,\s*h3|^\s*h2\s*\{/m, 'unused heading styles should not remain');
  assert.match(html, /max-width:\s*1200px/, 'the chat container width should be 20% larger');
  assert.match(html, /height:\s*528px/, 'the desktop chat box height should be 20% larger');
  assert.match(html, /height:\s*456px/, 'the tablet chat box height should be 20% larger');
  assert.match(html, /height:\s*432px/, 'the mobile chat box height should be 20% larger');
});

test('the chatbot keeps every dependency it loads', () => {
  for (const file of [
    'public/registration-chat.js', 'public/colleges.js',
    'public/event-rules.js', 'public/google-sheets-config.js',
  ]) {
    assert.ok(fs.existsSync(file), `${file} is missing`);
  }
  const chat = read('public/registration-chat.js');
  assert.doesNotMatch(chat, /const WELCOME\s*=/, 'unused welcome text should not remain');
  for (const global of ['TECHNOHOLIC_SHEETS_CONFIG', 'TECHNOHOLIC_EVENT_RULES', 'TECHNOHOLIC_COLLEGES']) {
    assert.match(chat, new RegExp(global), `the chat no longer reads ${global}`);
  }
  // The rules are not disclosed in chat; event questions get a short notice
  // that the rules will be announced soon.
  assert.doesNotMatch(chat, /TECHNOHOLIC_RULES_SEARCH/, 'the chat must not answer rule questions');
});

test('the old chatbot address still lands on the bot', () => {
  assert.match(read('public/registration-bot.html'), /location\.replace\('\.\/'\)/);
});

test('the marketing site is gone', () => {
  assert.ok(!fs.existsSync('src'), 'the React marketing app should be removed');
  const html = read('index.html');
  assert.doesNotMatch(html, /id="root"/, 'the root page should not boot a React app');
  assert.doesNotMatch(html, /<nav[\s>]/i, 'the navigation should be removed');
  const pkg = JSON.parse(read('package.json'));
  const deps = { ...pkg.dependencies, ...pkg.devDependencies };
  for (const gone of ['react', 'react-dom', '@vitejs/plugin-react', '@fontsource/ibm-plex-sans']) {
    assert.ok(!deps[gone], `${gone} is no longer needed`);
  }
});
