const {test} = require('node:test');
const assert = require('node:assert/strict');
const vm = require('node:vm');
const fs = require('node:fs');
const crypto = require('node:crypto');
function setup() {
  class Sheet {
    constructor(rows) { this.rows=rows; }
    getLastRow() { return this.rows.length; }
    getLastColumn() { return Math.max(...this.rows.map(r=>r.length)); }
    getRange(row,col,height=1,width=1) { const self=this; return {getValues() { return Array.from({length:height},(_,i)=>Array.from({length:width},(_,j)=>self.rows[row-1+i]?.[col-1+j] ?? '')); },getValue() {return this.getValues()[0][0];}, setValues(values) { for(let i=0;i<height;i++) { self.rows[row-1+i] ||= []; for(let j=0;j<width;j++) self.rows[row-1+i][col-1+j]=values[i][j]; } return this; },setValue(value) {return this.setValues([[value]]);} }; }
  }
  const ctx={ContentService:{MimeType:{JSON:'JSON'},createTextOutput:(str)=>({setMimeType(){return JSON.parse(str)}})},Utilities:{getUuid:crypto.randomUUID},SpreadsheetApp:{getActiveSpreadsheet:()=>({getSheetByName:n=>sheets[n]}),flush(){}},LockService:{getScriptLock:()=>({waitLock(){},hasLock(){return true},releaseLock(){}})},console};
  vm.createContext(ctx); vm.runInContext(fs.readFileSync('google-apps-script/Code.gs','utf8'),ctx);
  const sheets={}; for(const name of Object.keys(ctx.HEADERS)) sheets[name]=new Sheet([Array.from(ctx.HEADERS[name])]);
  for(const n of ctx.EVENT_NAMES) sheets.Events.rows.push(['',n,'','','','','Individual projects permitted','Open',2,'','','2099-12-31T23:59:59Z']);
  const post=(action, data={})=>ctx.doPost({postData:{contents:JSON.stringify({action,...data})}});
  return {ctx,sheets,post};
}
const student=(email='alice@example.com',event='Devibes AI',expo=false)=>({name:'Alice Smith',email,college:'College',year:'Second',stream:'Science',event,expo,head:true,project:'A project',members:['Alice Smith','Bob']});
test('registration, duplicate, lookup, update, cancel and counts',()=>{
  const {post,sheets}=setup(); const a=post('register',{data:student()}); assert.equal(a.ok,true); assert.equal(a.result.status,'Confirmed'); const id=a.result.accessCode; assert.equal(a.result.id,'D6001'); assert.equal(id.length,64); assert.equal(sheets.Events.rows[1][9],1); assert.equal(sheets.Events.rows[1][10],1);
  assert.equal(post('register',{data:student()}).ok,false); assert.equal(post('lookup',{id}).result.name,'Alice Smith'); assert.equal(post('lookup',{id:'bad'}).ok,false);
  assert.equal(post('update',{id,data:{college:'New College'}}).ok,true); assert.equal(post('lookup',{id}).result.college,'New College');
  assert.equal(post('cancel',{id}).ok,true); assert.equal(post('lookup',{id}).result.status,'Cancelled'); assert.equal(sheets.Events.rows[1][9],0); assert.equal(post('cancel',{id}).ok,false);
});
test('expo team limits, head, linked rows and counts',()=>{
  const {post,sheets}=setup(); const d=student('a@b.co','EcoHype',true);
  assert.equal(post('register',{data:{...d,head:false}}).ok,false); assert.equal(post('register',{data:{...d,members:['Alice Smith','B','C','D','E']}}).ok,false); assert.equal(post('register',{data:{...d,members:['Alice Smith','Alice Smith']}}).ok,false);
  const a=post('register',{data:d}); assert.equal(a.ok,true); assert.equal(sheets['Project Expo'].rows[1][1],a.result.id); assert.equal(sheets['Project Expo'].rows[1][6],2); assert.equal(sheets['Project Expo'].rows[1][7],'Alice Smith'); assert.equal(sheets['Project Expo'].rows[1][9],''); assert.equal(sheets.Events.rows[3][9],1); assert.equal(sheets.Events.rows[4][9],1);
  assert.equal(post('register',{data:{...d,event:'Project Expo'}}).ok,false); assert.equal(post('cancel',{id:a.result.accessCode}).ok,true); assert.equal(sheets.Events.rows[4][9],0);
});
test('blank capacity allows registrations but invalid limits fail closed',()=>{
  const {post,sheets}=setup(); const event=sheets.Events.rows[1]; event[8]='';
  assert.equal(post('register',{data:student()}).ok,true);
  event[8]='invalid'; assert.equal(post('register',{data:student('second@example.com')}).ok,false);
});
test('unconfigured, closed, expired, full, and individual restrictions fail closed',()=>{
  const {post,sheets}=setup(); const e=sheets.Events.rows[1]; e[7]=''; assert.equal(post('register',{data:student()}).ok,false); e[7]='Open'; e[11]='2020-01-01'; assert.equal(post('register',{data:student()}).ok,false); e[11]='2099-01-01'; e[8]=1; assert.equal(post('register',{data:student()}).ok,true); assert.equal(post('register',{data:student('other@example.com')}).ok,false);
  sheets.Events.rows[4][6]='Individual projects not permitted'; assert.equal(post('register',{data:{...student('expo@b.co','Project Expo',true),members:['Alice Smith']}}).ok,false);
});
test('legacy registrations are preserved and counted for matching events',()=>{
 const {post,sheets}=setup(); sheets.Registrations.rows.push(['T6001','Legacy','old@example.com','College','Project Expo','','','','']);
 assert.equal(post('register',{data:student('old@example.com','Project Expo',true)}).ok,false);
 const result=post('register',{data:student('new@example.com','Project Expo',true)}); assert.equal(result.ok,true);
 assert.equal(sheets.Events.rows[4][9],2); assert.equal(post('register',{data:student('third@example.com','Project Expo',true)}).ok,false);
 assert.equal(sheets.Registrations.rows.length,2);
});

test('short IDs use event prefixes and never grant access',()=>{
 const {post,sheets}=setup(); sheets.Events.rows[2][8]=''; sheets.Events.rows[4][8]='';
 const a=post('register',{data:student('one@b.co','Prompt4Planet')}); const b=post('register',{data:student('two@b.co','Project Expo',true)});
 assert.equal(a.result.id,'P6001'); assert.equal(b.result.id,'T6001'); assert.equal(post('lookup',{id:a.result.id}).ok,false); assert.equal(post('lookup',{id:a.result.accessCode}).ok,true);
});
