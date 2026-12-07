const { test } = require('node:test');
const assert = require('node:assert/strict');
const vm = require('node:vm');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { spawn, spawnSync } = require('node:child_process');

/**
 * The organisers paste the API into the Apps Script editor by hand, so the
 * repository keeps a comment-free copy they can paste as it is. These tests
 * prove that copy is the same program as the commented source: the whole
 * backend suite has to pass against it, and the stripper must not touch a
 * slash that belongs to a string or to a regular expression.
 */

const ROOT = path.join(__dirname, '..');
const SOURCE = path.join(ROOT, 'google-apps-script', 'Code.gs');

/** The stripped copy the organisers paste, written to a temporary file. */
function strippedCopy(t) {
  const out = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'code-')), 'Code.stripped.js');
  const result = spawnSync('node', ['scripts/strip-comments.mjs', SOURCE, out], { cwd: ROOT, encoding: 'utf8' });
  assert.equal(result.status, 0, result.stderr);
  t.diagnostic(result.stdout.trim());
  return out;
}

/** Runs the backend suite against a given copy of the API. */
function runBackendSuite(codePath) {
  return new Promise(resolve => {
    // Run as a plain script, not through `node --test`: the runner refuses to
    // start a second run from inside a test file. The inherited test context
    // is dropped so the child writes plain TAP instead of the runner's
    // internal format.
    const env = { ...process.env, CODE_PATH: codePath };
    delete env.NODE_TEST_CONTEXT;
    const child = spawn('node', ['--test-reporter=tap', 'tests/registration.test.cjs'], {
      cwd: ROOT,
      env,
    });
    let output = '';
    child.stdout.on('data', d => { output += d; });
    child.stderr.on('data', d => { output += d; });
    child.on('close', code => resolve({ code, output }));
  });
}

test('the paste-ready copy in the repository matches the source it was made from', async () => {
  const { stripCommentsToLines } = await import('../scripts/strip-comments.mjs');
  const expected = stripCommentsToLines(fs.readFileSync(SOURCE, 'utf8'));
  const committed = fs.readFileSync(path.join(ROOT, 'google-apps-script', 'Code.paste.gs'), 'utf8');
  assert.equal(committed.trimEnd(), expected.trimEnd(), 'run `npm run strip:comments` to refresh it');
});

test('the stripped API is valid JavaScript with no comment markers left', t => {
  const file = strippedCopy(t);
  const source = fs.readFileSync(file, 'utf8');
  assert.doesNotThrow(() => new vm.Script(source), 'the stripped copy must parse');

  // A comment marker inside a string is fine; one outside a string is not.
  const withoutStrings = source.replace(/'[^'\n]*'/g, "''").replace(/"[^"\n]*"/g, '""');
  assert.doesNotMatch(withoutStrings, /\/\//, 'no line comment is left');
  assert.doesNotMatch(withoutStrings, /\/\*/, 'no block comment is left');
});

test('the stripped API keeps every function the commented one has', t => {
  const file = strippedCopy(t);
  const names = source => [...source.matchAll(/^function\s+([A-Za-z0-9_$]+)/gm)].map(m => m[1]).sort();
  const original = names(fs.readFileSync(SOURCE, 'utf8'));
  const stripped = names(fs.readFileSync(file, 'utf8'));
  assert.ok(original.length > 30, 'the API has plenty of functions');
  assert.deepEqual(stripped, original);
});

test('stripping the stripped copy changes nothing', t => {
  const file = strippedCopy(t);
  const once = fs.readFileSync(file, 'utf8');
  const twice = path.join(path.dirname(file), 'twice.js');
  const result = spawnSync('node', ['scripts/strip-comments.mjs', file, twice], { cwd: ROOT, encoding: 'utf8' });
  assert.equal(result.status, 0, result.stderr);
  assert.equal(fs.readFileSync(twice, 'utf8'), once);
});

test('the whole backend suite passes against the stripped API', async t => {
  const file = strippedCopy(t);
  const { code, output } = await runBackendSuite(file);
  assert.equal(code, 0, output);
  assert.match(output, /# fail 0/);
});

test('a slash inside a string or a pattern is not mistaken for a comment', async () => {
  const { stripCommentsToLines } = await import('../scripts/strip-comments.mjs');
  const source = [
    "var a = 'https://example.com/path'; // a line comment",
    'var b = /^[a-f0-9]{64}$/i; /* a block comment */',
    'var c = /\\/\\*not a comment\\*\\//;',
    'var d = 10 / 2 / 1;',
  ].join('\n');
  const stripped = stripCommentsToLines(source);
  assert.match(stripped, /https:\/\/example\.com\/path/);
  assert.match(stripped, /\/\^\[a-f0-9\]\{64\}\$\/i/);
  assert.match(stripped, /10 \/ 2 \/ 1/);
  assert.doesNotMatch(stripped, /a line comment/);
  assert.doesNotMatch(stripped, /a block comment/);
});
