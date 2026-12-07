const { test } = require('node:test');
const assert = require('node:assert/strict');
const vm = require('node:vm');
const fs = require('node:fs');

function loadRules() {
  const window = {};
  const context = vm.createContext({ window });
  vm.runInContext(fs.readFileSync('public/event-rules.js', 'utf8'), context);
  return window;
}

test('every published rulebook is transcribed with its details', () => {
  const window = loadRules();
  const rules = window.TECHNOHOLIC_EVENT_RULES;
  assert.equal(rules.theme.name, 'SANKALP');
  assert.deepEqual(Array.from(rules.events, event => event.name), ['Devibes AI', 'Prompt4Planet', 'EcoHype', 'Project Expo']);

  const devibes = rules.find('Devibes AI');
  assert.equal(devibes.rulesTitle, 'Vibe Coding Competition');
  assert.equal(devibes.meta.find(item => item.label === 'Duration').value, '1 hour');
  assert.match(rules.allRuleLines(devibes).join(' '), /minimum of 3 prompts/);
  assert.match(rules.allRuleLines(devibes).join(' '), /Google Gemini/);

  const poster = rules.find('prompt4planet');
  assert.equal(poster.rulesTitle, 'AI Image Generation Competition');
  assert.match(rules.allRuleLines(poster).join(' '), /3:4 \(portrait\)/i);
  assert.match(rules.allRuleLines(poster).join(' '), /Name_RegistrationNo_EventIDNo/);

  const reel = rules.find('ecohype');
  assert.equal(reel.rulesTitle, 'Reel Making Competition');
  assert.match(rules.allRuleLines(reel).join(' '), /30–50 seconds/);
  assert.match(rules.allRuleLines(reel).join(' '), /RegistrationNo_CollegeName/);
  assert.ok(reel.sections.some(section => section.id === 'evaluation'));

  // The Project Expo rulebook, from the organisers' own PDF.
  const expo = rules.find('Project Expo');
  assert.equal(expo.rulesTitle, 'Project Expo — 3 Minute Presentation');
  assert.equal(expo.meta.find(item => item.label === 'Date').value, '19 December 2026');
  assert.equal(expo.meta.find(item => item.label === 'Venue').value, 'KBP College, Thane');
  assert.equal(expo.meta.find(item => item.label === 'Team size').value, '1 to 4 members, including the Team Head');
  assert.equal(expo.meta.find(item => item.label === 'Presentation time').value, '3 minutes per team');
  assert.match(expo.meta.find(item => item.label === 'Submission').value, /PPT presentation mandatory/);
  const expoLines = rules.allRuleLines(expo).join(' ');
  assert.match(expoLines, /only 3 minutes to present the project/);
  assert.match(expoLines, /A PowerPoint presentation \(PPT\) is mandatory/);
  assert.match(expoLines, /Each team may consist of 1 to 4 members/);
  assert.match(expoLines, /must align with the SANKALP theme/);
});

test('the bot maps each registration event to its rulebook', () => {
  const window = loadRules();
  const rules = window.TECHNOHOLIC_EVENT_RULES;
  assert.deepEqual(
    Array.from(rules.config, row => [row.event, row.ruleId, row.rulebook]),
    [
      ['Devibes AI', 'devibes-ai', 'Vibe Coding Competition'],
      ['Prompt4Planet', 'prompt4planet', 'AI Image Generation Competition'],
      ['EcoHype', 'ecohype', 'Reel Making Competition'],
      ['Project Expo', 'project-expo', 'Project Expo — 3 Minute Presentation'],
    ],
  );

  // The bot accepts the event name, the plain-language name and the chat label.
  for (const said of ['Devibes AI', 'vibe coding', 'Devibe', 'Devibes AI · Vibe coding']) {
    assert.equal(rules.find(said).id, 'devibes-ai', said);
  }
  for (const said of ['Prompt4Planet', 'poster', 'poster event', 'Prompt for planet', 'Prompt4Planet · Poster']) {
    assert.equal(rules.find(said).id, 'prompt4planet', said);
  }
  for (const said of ['EcoHype', 'reel', 'reel event', 'EcoHype · Reel']) {
    assert.equal(rules.find(said).id, 'ecohype', said);
  }
  assert.equal(rules.find('Project Expo').id, 'project-expo');
  assert.equal(rules.find('expo').id, 'project-expo');
});

test('rule questions return the matching rulebook line', () => {
  const window = loadRules();
  const search = window.TECHNOHOLIC_RULES_SEARCH;

  const reelLength = search('how long should the reel be?', 3);
  assert.ok(reelLength.length > 0);
  assert.ok(reelLength.some(result => /30–50 seconds long/.test(result.line)));

  const file = search('what is the file name for the poster', 3);
  assert.ok(file.some(result => result.eventName === 'Prompt4Planet' && /Name_RegistrationNo_EventIDNo/.test(result.line)));

  const ratio = search('poster ratio', 2);
  assert.ok(ratio.some(result => /3:4/.test(result.line)));

  // "ai" must not match inside unrelated words such as "said" or "maintain".
  const noise = search('said maintain', 3);
  assert.equal(noise.length, 0);

  const date = search('when is vibe coding', 3);
  assert.ok(date.some(result => /19 December 2026/.test(result.line)));
});
