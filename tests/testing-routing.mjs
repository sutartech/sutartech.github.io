import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createContext,runInContext} from 'node:vm';
import {createHash,createHmac,randomUUID} from 'node:crypto';
import {combineTesting} from '../tools/build-testing-combined.mjs';

const testing=readFileSync('admin/testing/Code.gs','utf8');
const parse=out=>JSON.parse(out.content);
const html=content=>({content,title:'',setTitle(x){this.title=x;return this},addMetaTag(){return this}});
const properties={PEPPER:'fixture-pepper-'.repeat(4),TOKEN_KEY:'fixture-token-key-'.repeat(3),TESTING_ADMIN_KEY:'fixture private testing passphrase',TESTING_SHEET_ID:'existing-testing-sheet',TM_REVIEW_DAYS_campaign:'[3,7,14]'};
function sheet(grid){return {grid,getLastRow(){return grid.length},getMaxColumns(){return grid[0]?.length||26},getMaxRows(){return 1000},setFrozenRows(){},insertColumnsAfter(){},getDataRange(){return {getValues:()=>structuredClone(grid)}},getRange(row,col,count=1,width=1){return {setNumberFormat(){return this},setFontWeight(){return this},getValues:()=>Array.from({length:count},(_,i)=>Array.from({length:width},(_,j)=>grid[row+i-1]?.[col+j-1]??'')),getDisplayValues(){return this.getValues().map(r=>r.map(v=>String(v)))},setValues(values){values.forEach((r,i)=>{grid[row+i-1]??=[];r.forEach((v,j)=>grid[row+i-1][col+j-1]=v)});return this},setValue(v){return this.setValues([[v]])}}},appendRow(row){grid.push(row)},deleteRow(row){grid.splice(row-1,1)}}}
function book(tables){return {tables,getSheetByName:n=>tables[n]||null,insertSheet(n){assert(!tables[n]);return tables[n]=sheet([])}}}
const token='a'.repeat(64);
const testingBook=book({
 TM_Campaigns:sheet([['id','name','start','days'],['campaign','Existing campaign','2026-12-01','14']]),
 TM_Testers:sheet([['id','campaign','name','email','consent','token','lastReminder'],['tester','campaign','Fixture Tester','tester@example.test','no',token,'']]),
 TM_Checks:sheet([['tester','campaign','date','timestamp','activity','feedback'],['tester','campaign','2026-12-12','2026-12-12T10:00:00Z','Add or edit expenses','Existing feedback']]),
 TM_Reviews:sheet([['tester','campaign','day','dueDate','submittedDate','timestamp','overall','ease','design','stability','issues','suggestions'],['tester','campaign','3','2026-12-03','2026-12-03','2026-12-03T10:00:00Z','4','4','4','4','Existing review','']])
});
const mainBook=book({
 users:sheet([['user_id','name','slug','pw_hash','salt','role','status','created','last_login'],['owner','Fixture Owner','owner','fixturehash','owner-salt','owner','active','',''],['member','Fixture Member','member','fixturehash','member-salt','member','active','','']]),
 profile:sheet([['slug','field','value'],['member','name','Fixture Member']]),
 pages:sheet([['slug','path','title','live','body','sort','updated']]),
 links:sheet([['slug','label','url','sort','taps']]),
 channels:sheet([['slug','network','handle','followers','show','sort']]),
 visits:sheet([['ts','slug','path','ref']])
});
const prop={getProperty:k=>properties[k]??null,setProperty(k,v){properties[k]=v},setProperties(x){Object.assign(properties,x)}};
const ContentService={MimeType:{JSON:'json'},createTextOutput:content=>({content,setMimeType(){return this}})};
let activeEmail='',emails=0;
const harness={console,PropertiesService:{getScriptProperties:()=>prop},ContentService,HtmlService:{createHtmlOutput:html},
 SpreadsheetApp:{openById:id=>id==='existing-testing-sheet'?testingBook:mainBook,flush(){}},
 LockService:{getScriptLock:()=>({waitLock(){},releaseLock(){}})},
 Session:{getActiveUser:()=>({getEmail:()=>activeEmail}),getEffectiveUser:()=>({getEmail:()=> 'owner@example.test'})},
 Logger:{log(){}},CacheService:{getScriptCache:()=>({get:()=>null,put(){},remove(){}})},
 Utilities:{getUuid:randomUUID,formatDate:()=> '2026-12-13',DigestAlgorithm:{SHA_256:'sha256'},computeDigest:(_,x)=>[...createHash('sha256').update(x).digest()],computeHmacSha256Signature:(x,k)=>[...createHmac('sha256',k).update(x).digest()],base64Encode:x=>Buffer.from(typeof x==='string'?x:Uint8Array.from(x)).toString('base64'),base64EncodeWebSafe:x=>Buffer.from(typeof x==='string'?x:Uint8Array.from(x)).toString('base64url'),base64DecodeWebSafe:x=>[...Buffer.from(x,'base64url')],base64Decode:x=>[...Buffer.from(x,'base64')],newBlob:x=>({getDataAsString:()=>Buffer.from(x).toString()})},
 ScriptApp:{getService:()=>({getUrl:()=> 'https://script.google.com/macros/s/FIXTURE_TESTING_DEPLOYMENT/exec'})},MailApp:{sendEmail(){emails++},getRemainingDailyQuota:()=>100}
};
const ctx=createContext(harness);runInContext(testing,ctx);
assert.equal(parse(ctx.doGet({parameter:{health:'testingManager'}})).service,'sutartechTestingManager');
assert.equal(parse(ctx.doGet({parameter:{health:'mytripFeedback'}})).service,'mytripFeedback');
assert.equal(ctx.doGet({parameter:{}}).title,'SutarTech App Testing Manager');
assert.equal(ctx.doGet({parameter:{t:'invalid'}}).content,'Invalid tester link.');
assert.throws(()=>ctx.setupTesting(),/owner Apps Script editor/);
assert.throws(()=>ctx.testingApi('admin',{key:'wrong'}),/Invalid admin key/);
const before=JSON.stringify(testingBook.tables);
activeEmail='owner@example.test';ctx.setupTesting();activeEmail='';
assert.equal(JSON.stringify(testingBook.tables),before,'Setup must retain all existing rows');
const admin=ctx.testingApi('admin',{key:properties.TESTING_ADMIN_KEY,id:'campaign'});
assert.equal(admin.testers[0].name,'Fixture Tester');
assert.equal(admin.testers[0].email,'tester@example.test');
assert.equal(admin.testers[0].id,'tester');
assert.equal(admin.feedback[0].testerId,'tester');
assert.equal(admin.reviews.testers[0].id,'tester');
assert.equal(admin.reviews.rows[0].testerId,'tester');
assert.deepEqual([...admin.reviews.days],[3,7,14]);
assert.equal(admin.reviews.rows[0].issues,'Existing review');
assert.equal(admin.testers[0].link.split('?t=')[1],token);
assert.equal(emails,0,'Opening/setup must not send reminders');
console.log('PASS: standalone health, register, tester tokens, setup alias, existing attendance/reviews and admin-key checks.');

if(process.argv[2]){
 const main=readFileSync(process.argv[2],'utf8'),combined=combineTesting(main,testing),merged=createContext({...harness});
 runInContext(combined,merged);
 assert.equal(parse(merged.doGet({parameter:{ping:'1'}})).pong,true);
 assert.equal(parse(merged.doGet({parameter:{ping:'1'}})).version,'11.3');
 assert.equal(parse(merged.doGet({parameter:{health:'testingManager'}})).service,'sutartechTestingManager');
 assert.equal(parse(merged.doGet({parameter:{health:'mytripFeedback'}})).service,'mytripFeedback');
 assert.equal(merged.doGet({parameter:{}}).title,'SutarTech App Testing Manager');
 assert.equal(merged.doGet({parameter:{app:'testing'}}).title,'SutarTech App Testing Manager');
 assert.equal(merged.doGet({parameter:{t:token}}).title,'SutarTech App Testing Manager','Old tester URLs must keep working');
 assert.equal(merged.doGet({parameter:{t:'invalid'}}).content,'Invalid tester link.');
 assert.throws(()=>merged.resetPassword('member','not an authorised reset'),/owner Apps Script editor/);
 const allowed=new Set(['doGet','doPost','testingApi','setupTesting','setupPublicFeedback','UPGRADE_V11_3','UPGRADE_V11_2','UPGRADE_V11','UPGRADE_V7','RUN_ALL_SETUP','resetPassword']);
 const exposed=Object.keys(merged).filter(k=>typeof merged[k]==='function'&&!k.endsWith('_'));
 assert.deepEqual(exposed.filter(k=>!allowed.has(k)),[],'Member helpers must be private to google.script.run');
 for(const name of ['login','route','rows','listMembers','savePage','invite','setStatus','sign','verify','vaultPut'])assert.equal(typeof merged[name],'undefined',name+' must not become an unauthenticated RPC');
 const payload={v:7,slug:'member',salt:'member-salt',epoch:'',exp:Date.now()+3600000};
 const body=Buffer.from(JSON.stringify(payload)).toString('base64url');
 const legacyToken=body+'.'+createHmac('sha256',properties.TOKEN_KEY).update(body).digest('base64url');
 const post=p=>parse(merged.doPost({postData:{contents:JSON.stringify(p)}}));
 assert.equal(post({action:'me',token:legacyToken}).me.slug,'member','Existing V7 session tokens must remain valid');
 assert.equal(post({action:'getPage',token:legacyToken}).page.profile.name,'Fixture Member');
 assert.equal(post({action:'listMembers',token:legacyToken}).ok,false,'Members must not gain owner access');
 assert.equal(post({action:'setStatus',userId:'member',status:'paused'}).ok,false,'Direct admin POST must require authentication');
 assert.equal(mainBook.tables.users.grid[2][6],'active');
 assert.equal(merged.testingApi('admin',{key:properties.TESTING_ADMIN_KEY}).testers[0].name,'Fixture Tester');
 assert.throws(()=>merged.testingApi('admin',{key:'wrong'}),/Invalid admin key/);
 assert.equal(JSON.stringify(testingBook.tables),before,'Routing must not rewrite records or schedules');
 const snapshot=JSON.stringify(properties);activeEmail='owner@example.test';merged.setupTesting();activeEmail='';assert.equal(JSON.stringify(properties),snapshot,'No keys, passwords or sheet settings may be reset');
 console.log('PASS: shared routing, legacy member sessions and tester links, record preservation, owner separation and private helper isolation.');
}
