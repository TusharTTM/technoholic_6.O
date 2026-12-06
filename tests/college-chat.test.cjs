const { test } = require('node:test');
const assert = require('node:assert/strict');
const vm = require('node:vm');
const fs = require('node:fs');

test('college question uses the supplied list and supports corrections', async () => {
  function element() { return {children:[], value:'', hidden:false, disabled:false, required:false, appendChild(x){this.children.push(x)}, replaceChildren(){this.children=[]}, addEventListener(){}, classList:{add(){}}}; }
  const elements = Object.fromEntries(['#chat-messages','#chat-form','#chat-input','#quick-replies','#bot-status','#college-select','#reset-chat','#theme-toggle'].map(key=>[key,element()]));
  const document = {querySelector:key=>elements[key], createElement:element, documentElement:{classList:{add(){}},dataset:{}}};
  const window = {TECHNOHOLIC_SHEETS_CONFIG:{WEB_APP_URL:''}}; window.self=window.top=window;
  const context=vm.createContext({window,document,console});
  vm.runInContext(fs.readFileSync('public/registration-chat.js','utf8'),context);
  assert.equal(elements['#college-select'].children.length,21);
  await vm.runInContext("handle('Register')",context);
  await vm.runInContext("handle('Student Name')",context);
  await vm.runInContext("handle('student@example.com')",context);
  assert.equal(elements['#college-select'].hidden,false);
  assert.equal(elements['#chat-input'].disabled,true);
  await vm.runInContext("handle('Not a listed college')",context);
  assert.equal(elements['#college-select'].hidden,false);
  await vm.runInContext("handle('New Girls School & Jr. College')",context);
  assert.equal(elements['#college-select'].hidden,true);
  await vm.runInContext("handle('First year')",context);
  await vm.runInContext("handle('Science')",context);
  await vm.runInContext("handle('Devibes AI')",context);
  await vm.runInContext("handle('No')",context);
  const reviewRow = elements['#chat-messages'].children.at(-1);
  const review = reviewRow.children[0];
  assert.equal(review.children[0].textContent, 'Please review your details');
  assert.equal(review.children[1].children.length, 7);
  assert.equal(review.children[1].children[2].children[0].textContent, 'College');
  assert.equal(review.children[1].children[2].children[1].textContent, 'New Girls School & Jr. College');
  await vm.runInContext("handle('Change college')",context);
  assert.equal(elements['#college-select'].hidden,false);
  await vm.runInContext("handle('Royal College of Science & Commerce')",context);
  assert.equal(vm.runInContext('data.college',context),'Royal College of Science & Commerce');
});
