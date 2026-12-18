import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createContext,runInContext} from 'node:vm';
import {createHash} from 'node:crypto';
let now=Date.parse('2026-12-17T06:00:00Z');
class Clock extends Date{constructor(...a){super(...(a.length?a:[now]))}static now(){return now}}
const props={TU_TRACK_c:'internal',TU_ENABLED_internal:'on',TU_ENABLED_closed:'on'},tables={};
function sheet(){const grid=[];return {grid,getLastRow:()=>grid.length,setFrozenRows(){},getRange(row,col,count=1,width=1){return {setNumberFormat(){return this},getDisplayValues:()=>Array.from({length:count},(_,i)=>Array.from({length:width},(_,j)=>String(grid[row+i-1]?.[col+j-1]??''))),setValues(rows){rows.forEach((r,i)=>{grid[row+i-1]??=[];r.forEach((v,j)=>grid[row+i-1][col+j-1]=v)});return this}}}}}
const tester=['t','c','Tester','test@example.test','no','a'.repeat(64),''];
const campaigns=[{id:'c',name:'MyTrip internal',start:'2026-12-17',days:1}];
const property={getProperty:k=>props[k]??null,setProperty(k,v){props[k]=v},deleteProperty(k){delete props[k]}};
const ctx=createContext({tuActive_:()=>true,Date:Clock,Set,console,tmProps_:()=>property,tmBook_:()=>({getSheetByName:n=>tables[n]||null,insertSheet:n=>tables[n]=sheet()}),tmTester_:token=>{if(token!==tester[5])throw Error('Invalid tester');return tester},tmCampaign_:id=>{const c=campaigns.find(c=>c.id===id);if(!c)throw Error('Campaign not found');return c},dailyConfig_:()=>({app:'mytrip',url:'https://sutartech.github.io/MyTrip/'}),tmToday_:()=>new Clock().toISOString().slice(0,10),tmDates_:(start,days)=>Array.from({length:days},(_,i)=>new Clock(Date.parse(start)+i*86400000).toISOString().slice(0,10)),tmLock_:fn=>fn(),st_json_:v=>v,st_hash_:x=>createHash('sha256').update(x).digest('hex'),tmText_:(v,n)=>String(v||'').slice(0,n),tmValidDate_:v=>/^\d{4}-\d{2}-\d{2}$/.test(v),tmId_:()=> 'b'.repeat(64),tmAppend_:(name,r)=>campaigns.push({id:r[0],name:r[1],start:r[2],days:r[3]}),TM_TZ:'Asia/Kolkata',Utilities:{formatDate:d=>new Clock(d).toISOString().slice(11,19)},SpreadsheetApp:{flush(){}},tmOwnerGrant_:{},testingApi:()=>({campaigns:structuredClone(campaigns),campaign:{...campaigns[0]},dates:['2026-12-17'],today:'2026-12-17',testers:[{id:'t',name:'Tester',email:tester[3],link:'SECRET PERSONAL LINK',appLink:'SECRET APP LINK',checks:{}}]})});
runInContext(readFileSync(new URL('../tools/MonitoringControls.gs',import.meta.url),'utf8'),ctx);
runInContext(readFileSync(new URL('../tools/UsageTracking.gs',import.meta.url),'utf8'),ctx);
const pulse=extra=>ctx.tuClient_({action:'usagePulse',app:'mytrip',token:tester[5],consent:true,date:'2026-12-17',session:'session123456789012',entries:[{feature:'app',seconds:0}],...extra});
assert.equal(pulse({token:'invalid'}).ok,false);assert.equal(pulse({app:'wrong'}).ok,false);assert.equal(pulse({consent:false}).ok,false);
assert.equal(pulse({entries:[{feature:'app',seconds:60}]}).ok,false);assert.equal(pulse().ok,true);now+=60000;
const entries=[{feature:'app',seconds:10},{feature:'expenses',seconds:50}];assert.equal(pulse({entries}).seconds,60);assert.equal(pulse({entries}).seconds,60);assert.equal(tables.TM_Usage.grid.length,3);
assert.equal(pulse({entries:[{feature:'app',seconds:1000}]}).ok,false);assert.equal(pulse({entries:[{feature:'app',seconds:10}]}).ok,false);assert.equal(pulse({date:'2026-12-16'}).ok,false);
props.TU_TRACK_c='private-review';assert.equal(pulse().ok,false,'Private review links cannot record test usage');props.TU_TRACK_c='internal';
const report=ctx.tuReport_(ctx.testingApi());assert.equal(report.testers[0].totalSeconds,60);assert.equal(report.testers[0].activeSeconds['2026-12-17'],60);assert.equal(report.campaign.track,'internal');
assert.throws(()=>ctx.usageOwner_({operation:'create',params:{name:'Closed',start:'2026-12-17',days:1,track:'closed'}}),/14/);assert.equal(ctx.usageOwner_({operation:'create',params:{name:'Internal',start:'2026-12-17',days:1,track:'internal'}}).ok,true);
assert.equal(ctx.usageOwner_({operation:'create',params:{name:'Private Review',start:'2026-12-17',days:14,track:'private-review'}}).ok,true);
const grant=ctx.usageOwner_({operation:'usageGrant',params:{id:'c'}}),token=grant.result.link.split('.').at(-1),monitored=ctx.tuManager_({id:'c',token});assert.equal(monitored.ok,true);for(const field of ['link','appLink','checks'])assert.equal(field in monitored.testers[0],false);
assert.equal(ctx.tuManager_({id:'c',token:'wrong'}).ok,false);ctx.usageOwner_({operation:'usageRevoke',params:{id:'c'}});assert.equal(ctx.tuManager_({id:'c',token}).ok,false);
const retained=JSON.stringify(tables.TM_Usage.grid);ctx.usageOwner_({operation:'monitoringSet',params:{section:'internal',enabled:false}});assert.equal(pulse({entries}).ok,false,'Off rejects pulses');assert.equal(JSON.stringify(tables.TM_Usage.grid),retained,'History remains');now+=1000;ctx.usageOwner_({operation:'monitoringSet',params:{section:'internal',enabled:true}});assert.equal(pulse({entries}).ok,false,'An old session cannot bridge an Off period');assert.equal(pulse({session:'newsession1234567890'}).ok,true,'A new session starts after activation');
console.log('PASS: tracks, dates, token rejection, retries, time bounds, reports, restricted monitor and revocation.');
