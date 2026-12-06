'use strict';
if (window.self !== window.top) document.documentElement.classList.add('embedded');
const url = window.TECHNOHOLIC_SHEETS_CONFIG.WEB_APP_URL;
const rulebook = window.TECHNOHOLIC_EVENT_RULES;
const ruleSearch = window.TECHNOHOLIC_RULES_SEARCH;
const MENU = ['Register','Event information','Rules help','Check registration','Update registration','Cancel registration'];
const messages = document.querySelector('#chat-messages'), form = document.querySelector('#chat-form'), input = document.querySelector('#chat-input'), quick = document.querySelector('#quick-replies'), status = document.querySelector('#bot-status');
const collegeSelect = document.querySelector('#college-select');
const colleges = [
  'New Girls School & Jr. College',
  'St. John The Baptist High School and Jr. College',
  'Navodaya English High School & Junior College',
  'Smt. Savitridevi Thirani Highschool',
  'Sheth N.KT.T College Of Commerce And Sheth J.T.T College Of Science And Arts',
  'Gyanodaya Vidya Mandir and Jr.College',
  'R J Thakur Jr College',
  'St Lawrence High School',
  'G.E.I.S,M.H. High school and junior college',
  "St. Xaviers' English High School & Jr. College",
  'Shivai Vidyalaya English Medium School and Jr college of science and commerce',
  'Royal College of Science & Commerce',
  'Pragati College of Artsand Commerce',
  'K.V.Pendharkar College of Arts, Science and Commerce',
  "Keraleeya Samajam's Model Jr College",
  'G.R. Patil College Of Arts, Science & Commerce,bms & Junior College',
  'A. E. Kalsekar Jr College',
  'Manisha Vidyalaya Jr. College Of Commerce, Science And Arts',
  'New Kalwa High School & Junior College Kalwa',
  "Jnan Vikas Mandal's Mehta Degree College",
  'Arya Gurukul International College'
];
colleges.forEach(name => { const option = document.createElement('option'); option.value = name; option.textContent = name; collegeSelect.appendChild(option); });
function showCollegeSelect(show) { input.hidden = show; input.disabled = show; input.required = !show; collegeSelect.hidden = !show; collegeSelect.disabled = !show; collegeSelect.required = show; if (show) collegeSelect.value = ''; }
const names = ['Devibes AI','Prompt4Planet','EcoHype','Project Expo'];
const labels = {name:'full name',email:'email address',college:'college name',year:'class or academic year',stream:'academic stream',event:'selected event',expo:'Project Expo participation (Yes/No)',head:'confirmation that you are the Team Head (Yes/No)',project:'project name',size:'total team size, including you',member2:'Member 2 name',member3:'Member 3 name',member4:'Member 4 name'};
let state, data, mode, id, infoEventName = '', events = [], busy = false;
function say(message, outgoing = false) { const el = document.createElement('div'); el.className = 'message-row ' + (outgoing ? 'user' : 'bot'); const bubble=document.createElement('div'); bubble.className = message.indexOf('\n') === -1 ? 'bubble' : 'bubble bubble--block'; bubble.textContent=message; el.appendChild(bubble); messages.appendChild(el); messages.scrollTop = messages.scrollHeight; }
function showReview() {
  const row = document.createElement('div'); row.className = 'message-row bot';
  const bubble = document.createElement('div'); bubble.className = 'bubble review-bubble';
  const title = document.createElement('strong'); title.className = 'review-title'; title.textContent = 'Please review your details'; bubble.appendChild(title);
  const list = document.createElement('dl'); list.className = 'review-list';
  const reviewLabels = {name:'Full name', email:'Email address', college:'College', year:'Class / academic year', stream:'Academic stream', event:'Selected event', expo:'Project Expo', head:'Team Head', project:'Project name', size:'Team size', member2:'Member 2', member3:'Member 3', member4:'Member 4'};
  fields().forEach(key => {
    const item = document.createElement('div'); item.className = 'review-item';
    const term = document.createElement('dt'); term.textContent = reviewLabels[key];
    const value = document.createElement('dd'); value.textContent = key === 'head' ? data.name : key === 'expo' ? (data.expo ? 'Yes' : 'No') : String(data[key]);
    item.appendChild(term); item.appendChild(value); list.appendChild(item);
  });
  bubble.appendChild(list);
  const hint = document.createElement('p'); hint.className = 'review-hint'; hint.textContent = 'Confirm if everything is correct. To make a change, use the buttons below or type a correction, such as year: Second year.'; bubble.appendChild(hint);
  row.appendChild(bubble); messages.appendChild(row); messages.scrollTop = messages.scrollHeight;
}
function buttons(values) { quick.replaceChildren(); values.forEach(v => { const b = document.createElement('button'); b.type='button'; b.className='quick-reply'; b.textContent=v; b.onclick=()=>handle(v); quick.appendChild(b); }); }
function reset() { showCollegeSelect(false); state='menu'; mode=''; id=''; data={}; messages.replaceChildren(); say('Hi! What would you like to do?'); buttons(MENU); }
function fail(message) { say(message); }
async function request(payload) { if (!url) throw Error('Registration is not connected yet. Please contact the organisers.'); const r = await fetch(url, {method:'POST', headers:{'Content-Type':'text/plain;charset=utf-8'}, body:JSON.stringify(payload), redirect:'follow'}); if (!r.ok) throw Error('The service could not be reached. Please contact the organisers.'); const result = await r.json(); if (!result.ok) throw Error(result.error || 'Request failed.'); return result.result; }
async function loadEvents() { if (!url) { status.textContent='Not connected'; return; } try { const r=await fetch(url); const j=await r.json(); if(!j.ok) throw Error(); events=j.events; status.textContent='Connected'; } catch (_) { status.textContent='Connection unavailable'; } }
function fields() { const a=['name','email','college','year','stream','event','expo']; if(data.expo === true) { a.push('head','project'); if(data.size !== undefined) { a.push('size'); if(data.size>1) a.push('member2'); if(data.size>2) a.push('member3'); if(data.size>3) a.push('member4'); } } return a; }
function memberPrompt() { return [2,3,4].find(i => !data['member'+i]); }
function memberCount() { return 1 + [2,3,4].filter(i => data['member'+i]).length; }
function reviewButtons() { return data.expo ? ['Confirm','Change college','Change team','Start over'] : ['Confirm','Change college','Start over']; }
function validate(key, raw) { const v=String(raw).trim(); if(!v || v.length>200) throw Error('Please provide a valid '+labels[key]+'.');
  if(key==='college') { const match = colleges.find(name => name.toLowerCase() === v.toLowerCase()); if (!match) throw Error('Please select a college from the list.'); return match; }
  if(key==='email' && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v)) throw Error('Please provide a valid email address.');
  if(key==='event') { const match=names.find(n=>n.toLowerCase()===v.toLowerCase()); if(!match) throw Error('Please choose Devibes AI, Prompt4Planet, EcoHype, or Project Expo.'); return match; }
  if(key==='head') { if(!/^yes$/i.test(v)) throw Error('Project Expo registration must be submitted by the Team Head.'); return true; }
  if(key==='expo') { if(!/^(yes|no)$/i.test(v)) throw Error('Please answer Yes or No.'); if(data.event==='Project Expo' && /^no$/i.test(v)) throw Error('Project Expo participation must be Yes when Project Expo is selected.'); return /^yes$/i.test(v); }
  if(key==='size') { if(!/^[1-4]$/.test(v)) throw Error('Project Expo allows a maximum of 4 members per team, including the Team Head. Please provide the correct team details.'); return Number(v); } return v;
}
const ruleConfig = window.TECHNOHOLIC_EVENT_RULES && window.TECHNOHOLIC_EVENT_RULES.config ? window.TECHNOHOLIC_EVENT_RULES.config : [];
// Event -> rulebook mapping used by the bot: Devibes AI is the vibe coding / AI-agent
// competition, Prompt4Planet is the poster (AI image generation) competition and
// EcoHype is the reel making competition. Labels come from public/event-rules.js.
const ruleLabels = ruleConfig.map(row => row.buttonLabel);
const RULE_NAMES = ruleLabels.length ? ruleLabels : ['Devibes AI', 'Prompt4Planet', 'EcoHype'];
const ruleSummary = ruleConfig.map(row => row.shortName + ' — ' + row.event + ' (' + row.rulebook + ')').join('; ');
function ruleEventNames() { return RULE_NAMES.slice(); }
function ruleEvent(name) { if (!rulebook) return null; return rulebook.find(String(name)); }
function ruleLine(e) { return e.name + (e.shortName ? ' · ' + e.shortName : '') + ' — ' + e.rulesTitle; }
function ruleDetails(e) { return [ruleLine(e), '', e.summary, '', ...e.meta.map(m => m.label + ': ' + m.value)].join('\n'); }
function ruleDocument(e) {
  const lines = [ruleLine(e), '', e.summary, ''];
  e.sections.forEach((section, i) => {
    lines.push((i + 1) + '. ' + section.title);
    section.lines.forEach(line => lines.push('   • ' + line));
    lines.push('');
  });
  if (e.notes && e.notes.length) lines.push(...e.notes, '');
  lines.push('The organisers\' decision is final.');
  return lines.join('\n').replace(/\n+$/, '');
}
function ruleAnswer(query, eventName) {
  const scope = eventName ? eventName + ' ' + query : query;
  const results = typeof ruleSearch === 'function' ? ruleSearch(scope, 4) : [];
  if (!results.length) {
    say('I could not find a rule that matches that. Try other words, or choose an event below to read its full rulebook. The organisers can confirm anything the rulebook does not cover.');
    state = 'rulesMenu';
    buttons([...ruleEventNames(), 'Main menu']);
    return false;
  }
  const lines = ['Here is what the rulebook says:'];
  results.forEach((result, i) => {
    const owner = ruleEvent(result.eventName);
    lines.push('', (i + 1) + '. ' + (owner ? owner.shortName + ' — ' : '') + result.eventName + ' · ' + result.sectionTitle, '   ' + result.line);
  });
  lines.push('', 'This is a direct quotation from the official rulebook. The organisers\' decision is final.');
  say(lines.join('\n'));
  state = 'rulesView';
  buttons(['Ask another question', 'Main menu']);
  return true;
}
function rulePrompt() {
  state = 'rulesView';
  say('Which event\'s rules do you need? Choose an event to read its full rulebook, or type your question — for example: how long should the reel be?');
  buttons([...ruleEventNames(), 'Main menu']);
}
function next() {
  let missing=fields().find(k=>data[k] === undefined || data[k] === '');
  if (!missing && data.expo && data.size === undefined) { const member = memberPrompt(); if (member) missing = 'member'+member; else data.size=memberCount(); }
  if(missing) {
    state=missing; showCollegeSelect(missing==='college');
    const questions = {expo:'Would you like to participate in Project Expo?', head:'Are you the Team Head?', project:'What is the name of your project?'};
    if (/^member[234]$/.test(missing)) {
      say('Please enter the name of Member '+missing.slice(-1)+', or choose Done if there are no more members. The Team Head is Member 1; the maximum is 4 members.');
      buttons(['Done','Start over']);
    } else {
      say(missing==='college' ? 'Please select your college from the list.' : questions[missing] || 'What is your '+labels[missing]+'?');
      buttons(missing==='event'?names:(missing==='expo'||missing==='head')?['Yes','No']:missing==='college'?['Start over']:[]);
    }
    return;
  }
  showCollegeSelect(false); state='confirm'; showReview(); buttons(reviewButtons());
}
function applyPairs(message) { const pairs=message.split(/[;\n]/).map(x=>x.trim()).filter(Boolean); if(!pairs.length || !pairs.every(x=>x.includes(':'))) return false; const aliases={name:'name','full name':'name',email:'email','email address':'email',college:'college','college name':'college',year:'year','class':'year','class year':'year',stream:'stream','academic stream':'stream',event:'event','selected event':'event',expo:'expo','project expo participation':'expo',head:'head','team head':'head',project:'project','project name':'project',member2:'member2','member 2':'member2',member3:'member3','member 3':'member3',member4:'member4','member 4':'member4'};
  const parsed=pairs.map(p=>{const i=p.indexOf(':'); const k=aliases[p.slice(0,i).trim().toLowerCase()]; if(!k) throw Error('Unknown detail: '+p.slice(0,i)); return [k,p.slice(i+1)];});
  const previous={...data}; try { for(const [k,v] of parsed) { if(mode==='update' && (k==='event'||k==='expo')) throw Error('To change events, cancel this registration and register again.'); data[k]=validate(k,v); } if(data.event==='Project Expo' && data.expo===false) throw Error('Project Expo participation must be Yes when Project Expo is selected.'); } catch(e) { data=previous; throw e; } return true; }
function submitData() { return {...data, members: data.expo ? [data.name,...[2,3,4].slice(0,data.size-1).map(i=>data['member'+i])] : []}; }
async function handle(raw) { if(busy) return; const value=raw.trim(); if(!value) return; say(value, true); input.value=''; buttons([]);
 try {
  if(value.toLowerCase()==='start over') { reset(); return; }
  if(state==='menu') { const v=value.toLowerCase(); if(v==='register') {mode='register'; data={}; say('You can also provide several details as name: ...; email: ...; college: ...'); next();} else if(v==='event information') { state='info'; say('Which event would you like to know about?'); buttons(names); } else if(v==='rules help' || v==='rules' || v==='rulebook' || v==='rulebooks') { say('These events each have an official rulebook: ' + (ruleSummary || 'Devibes AI (vibe coding), Prompt4Planet (poster) and EcoHype (reel making)') + '.'); rulePrompt(); } else if(['check registration','update registration','cancel registration'].includes(v)) { mode=v.split(' ')[0]; state='id'; say('Please enter your private access code. Anyone with this code can manage your registration, so keep it secret.'); } else if(value.length>3 && ruleSearch && ruleSearch(value, 1).length) { ruleAnswer(value); } else {say('Please choose an option.'); buttons(MENU);} return; }
  if(state==='rulesMenu' || state==='rulesView') {
    const chosen = ruleEvent(value);
    if(value.toLowerCase()==='main menu') { state='menu'; say('What would you like to do?'); buttons(MENU); return; }
    if(chosen) { say(ruleDocument(chosen)); state='rulesView'; buttons(['Ask another question', 'Main menu']); return; }
    if(value.toLowerCase()==='ask another question') { rulePrompt(); return; }
    ruleAnswer(value);
    return;
  }
  if(state==='info') { const n=names.find(x=>x.toLowerCase()===value.toLowerCase()); if(!n) {say('Please choose a listed event.'); buttons(names); return;} const e=events.find(x=>x.name===n), ruled=ruleEvent(n); infoEventName=n; if(e) say([e.name, ...['description','date','time','venue','eligibility','status','deadline'].map(k=>k+': '+(e[k]||'not provided'))].join(' | ')); if(ruled) { if(!e) say(ruled.name + ' — ' + ruled.rulesTitle); say(ruleDetails(ruled)); state='infoRules'; buttons(['Read full rules','Main menu']); } else { if(!e) say('Official event information is not available yet.'); state='menu'; buttons(MENU); } return; }
  if(state==='infoRules') { const v=value.toLowerCase(); if(v==='read full rules') { const ruled=infoEventName ? ruleEvent(infoEventName) : null; if(ruled) { say(ruleDocument(ruled)); state='rulesView'; buttons(['Ask another question','Main menu']); return; } say('That rulebook is not available here. Please ask the organisers.'); state='menu'; buttons(MENU); return; } if(v==='main menu') { state='menu'; say('What would you like to do?'); buttons(MENU); return; } ruleAnswer(value); return; }
  if(state==='id') { busy=true; id=value; const r=await request({action:'lookup',id}); busy=false; if(mode==='check') {say('Registration: '+JSON.stringify(r)+'. Keep your access code private.'); state='menu'; buttons(MENU);} else if(mode==='cancel') {state='cancelConfirm'; say('Cancel your '+r.event+' registration'+(r.expo?' and Project Expo entry':'')+'?'); buttons(['Confirm cancellation','Start over']);} else {if(r.status!=='Confirmed') throw Error('This registration is not active.'); data={...r, head:r.expo ? true : undefined, size:r.members.length, member2:r.members[1], member3:r.members[2], member4:r.members[3]}; say('You can correct details before confirming. To change events, cancel and register again.'); next();} return; }
  if(state==='cancelConfirm') {if(value.toLowerCase()!=='confirm cancellation') {say('Please confirm cancellation or start over.'); buttons(['Confirm cancellation','Start over']); return;} busy=true; await request({action:'cancel',id}); busy=false; say('Your registration has been cancelled.'); state='menu'; buttons(MENU); return;}
  if(state==='confirm' && value.toLowerCase()==='change college') { state='college'; showCollegeSelect(true); say('Please select your college from the list.'); buttons(['Start over']); return; }
  if(state==='confirm' && value.toLowerCase()==='change team') { delete data.size; delete data.member2; delete data.member3; delete data.member4; say('Let’s update your team members.'); next(); return; }
  if(/^member[234]$/.test(state) && value.toLowerCase()==='done') { data.size=memberCount(); next(); return; }
  if(state==='confirm' && value.toLowerCase()==='confirm') { busy=true; const r=await request({action:mode==='update'?'update':'register', id, data:submitData()}); busy=false; say(mode==='update'?'Your update was saved.':'Registration confirmed. Registration ID: '+r.id+'. '+(r.accessCode ? 'Private access code: '+r.accessCode+'. Keep it safe; you need it to check, update or cancel your registration.' : 'Keep this ID private; you need it to check, update or cancel your registration.')); state='menu'; buttons(MENU); return; }
  if(!applyPairs(value)) { if(state==='confirm') {say('Use a correction like "year: Second year", choose Change college, or choose Confirm.'); buttons(reviewButtons()); return;} data[state]=validate(state,value); } if(data.expo && data.size===undefined && !memberPrompt()) data.size=memberCount(); next();
 } catch(e) {busy=false; fail(e.message || 'Something went wrong. Please try again.'); if(state==='confirm') buttons(reviewButtons()); else if(state==='menu') buttons(MENU); else if(state==='id') buttons(['Start over']); else if(state==='cancelConfirm') buttons(['Confirm cancellation','Start over']); else if(state==='rulesView'||state==='rulesMenu') buttons(['Ask another question','Main menu']); else if(state==='infoRules') buttons(['Read full rules','Main menu']); else buttons(state==='event'?names:(state==='expo'||state==='head')?['Yes','No']:/^member[234]$/.test(state)?['Done','Start over']:[]); }
}
form.addEventListener('submit', e=>{e.preventDefault(); handle(state === 'college' ? collegeSelect.value : input.value);}); document.querySelector('#reset-chat').onclick=reset; document.querySelector('#theme-toggle').onclick=()=>{document.documentElement.dataset.theme=document.documentElement.dataset.theme==='light'?'dark':'light';}; reset(); loadEvents();
