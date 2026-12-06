const { test } = require('node:test');
const assert = require('node:assert/strict');
const vm = require('node:vm');
const fs = require('node:fs');

function load() {
  const window = {};
  const context = vm.createContext({ window });
  vm.runInContext(fs.readFileSync('public/colleges.js', 'utf8'), context);
  return window.TECHNOHOLIC_COLLEGES;
}

test('the official college list is complete and unedited', () => {
  const colleges = load();
  assert.equal(colleges.list.length, 21);
  const names = colleges.list.map(c => c.name);
  for (const expected of [
    'New Girls School & Jr. College',
    'Sheth N.KT.T College Of Commerce And Sheth J.T.T College Of Science And Arts',
    'G.R. Patil College Of Arts, Science & Commerce,bms & Junior College',
    "St. Xaviers' English High School & Jr. College",
    'Pragati College of Artsand Commerce',
    'Arya Gurukul International College',
  ]) {
    assert.ok(names.includes(expected), expected);
  }
  assert.equal(new Set(names).size, names.length, 'no duplicates');
});

test('both categories show every college and other college is offered', () => {
  const colleges = load();
  for (const level of ['Degree College', 'Junior College']) {
    const shown = colleges.forLevel(level === 'Degree College' ? 'degree' : 'junior').map(c => c.name);
    assert.equal(shown.length, 21, level + ' shows all 21 colleges so nobody is blocked');
  }
  const degree = colleges.forLevel('degree').map(c => c.name);
  assert.equal(degree[0], 'Sheth N.KT.T College Of Commerce And Sheth J.T.T College Of Science And Arts');
  assert.match(colleges.otherLabel, /Other College/);
});

test('a listed college matches case-insensitively; an unlisted one is not rejected', () => {
  const colleges = load();
  assert.equal(colleges.match('royal college of science & commerce').name, 'Royal College of Science & Commerce');
  assert.equal(colleges.match('Some College That Is Not Listed'), null);
});
