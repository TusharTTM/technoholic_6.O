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
  const names = colleges.list.map(c => c.name);
  // The Degree College List supplied by the organisers, verbatim.
  for (const expected of [
    'Anand Vishwa Gurukul Senior Night College',
    'Satish Pradhan Dnyanasadhana College',
    'Sheth N.KT.T College Of Commerce And Sheth J.T.T College Of Science And Arts',
    'Vidya Prasarak Mandal’s B. N. Bandodkar College of Science',
    'Sahyog College of Management Studies',
    'Gyanodaya B.Sc.IT College',
    'A. P. Shah Institute of Technology',
    'Muchhala Polytechnic College',
    "Dnyan Ganga Education Trust's College",
    "VPM's Polytechnic, Thane",
    'Ramniranjan Jhunjhunwala College of Arts. Science & Commerce',
    'Universal MSG-SGKM College of Arts, Science & Commerce',
    "Keraleeya Samajam's Model College",
    'Guardian Degree College of Arts, Commerce & Science',
    'Vande Mataram College of Arts, Commerce and Science',
    'EB Madhavi College',
    'K.V.Pendharkar College of Arts, Science and Commerce',
    'G.R. Patil College Of Arts, Science & Commerce,bms & Junior College',
    'K. M. Agrawal College',
    'Kirti M. Doongursee College of Arts, Science and Commerce',
    'Mahatma Phule College',
    'Mulund College of Commerce',
    "V.P.M's R. Z. Shah College Mulund",
    'V K Krishna Menon College',
    'DAV College',
    'Jai Bharat College Of Commerce',
    'Shri Ram college of commerce and science',
    'Guru Nanak College',
    'Chandrabhan Sharma College of Arts, Science and Commerce',
    'A. E. Kalsekar Jr College',
    'Smt. Janakibai Rama Salvi College',
    "Jnan Vikas Mandal's Mehta Degree College",
    'Datta Meghe College Of Engineering',
    'S.K. College of Science and Commerce',
  ]) {
    assert.ok(names.includes(expected), expected);
  }
  // The junior schools from the earlier list, which the Degree College List does not cover.
  for (const expected of [
    'New Girls School & Jr. College',
    'St. John The Baptist High School and Jr. College',
    'Navodaya English High School & Junior College',
    'Smt. Savitridevi Thirani Highschool',
    'Gyanodaya Vidya Mandir and Jr.College',
    'R J Thakur Jr College',
    'St Lawrence High School',
    'G.E.I.S,M.H. High school and junior college',
    "St. Xaviers' English High School & Jr. College",
    'Shivai Vidyalaya English Medium School and Jr college of science and commerce',
    "Keraleeya Samajam's Model Jr College",
    'Manisha Vidyalaya Jr. College Of Commerce, Science And Arts',
    'New Kalwa High School & Junior College Kalwa',
    // degree colleges from the earlier list that the Degree College List does not repeat
    'Royal College of Science & Commerce',
    'Pragati College of Artsand Commerce',
    'Arya Gurukul International College',
  ]) {
    assert.ok(names.includes(expected), expected);
  }
  assert.equal(new Set(names).size, names.length, 'no duplicates');
});

test('the locations from the Degree College List are kept', () => {
  const colleges = load();
  const location = name => (colleges.match(name) || {}).location;
  assert.equal(location('Datta Meghe College Of Engineering'), 'Airoli');
  assert.equal(location('Anand Vishwa Gurukul Senior Night College'), 'Thane');
  assert.equal(location('G.R. Patil College Of Arts, Science & Commerce,bms & Junior College'), 'Dombivli');
  assert.equal(location('Kirti M. Doongursee College of Arts, Science and Commerce'), 'Dadar');
  assert.equal(location('Mahatma Phule College'), 'Parel');
  assert.equal(location('Guru Nanak College'), 'Bhandup');
  assert.equal(location('Chandrabhan Sharma College of Arts, Science and Commerce'), 'Powai');
  assert.equal(location('A. E. Kalsekar Jr College'), 'Mumbra');
  assert.equal(location('Smt. Janakibai Rama Salvi College'), 'Kalwa');
  assert.equal(location('S.K. College of Science and Commerce'), 'Nerul');
  assert.equal(location('Ramniranjan Jhunjhunwala College of Arts. Science & Commerce'), 'Ghatkopar');
});

test('the label shows the location next to the college name', () => {
  const colleges = load();
  assert.equal(colleges.label(colleges.match('DAV College')), 'DAV College — Bhandup');
  assert.equal(colleges.label(colleges.match('New Kalwa High School & Junior College Kalwa')), 'New Kalwa High School & Junior College Kalwa — Kalwa');
});

test('the college type comes from the list, and Other College for anything else', () => {
  const colleges = load();
  assert.equal(colleges.typeFor(colleges.match('DAV College')), 'Degree College');
  assert.equal(colleges.typeFor(colleges.match('St Lawrence High School')), 'Junior College');
  assert.equal(colleges.typeFor(null), 'Other College');
  assert.equal(colleges.otherType, 'Other College');
});

test('a listed college matches case-insensitively; an unlisted one is not rejected', () => {
  const colleges = load();
  assert.equal(colleges.match('royal college of science & commerce').name, 'Royal College of Science & Commerce');
  assert.equal(colleges.match('Some College That Is Not Listed'), null);
  assert.equal(colleges.match(''), null);
});

test('Other College is offered for a college that is not on the list', () => {
  const colleges = load();
  assert.match(colleges.otherLabel, /Other College/);
});
