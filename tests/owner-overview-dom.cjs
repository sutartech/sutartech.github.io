const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const {JSDOM}=require('jsdom');
(async()=>{
 const w=new JSDOM('<div id="app"><section id="ownerTestingUsage"></section></div>',{runScripts:'outside-only',url:'https://sutartech.github.io/admin/'}).window;
 w.setInterval=()=>1;let token='owner',fail=false,states={'private-review':false,internal:false,closed:true};const requests=[];
 const campaigns=[{name:'<img src=x onerror=alert(1)>',track:'internal',currentTesters:6,openedToday:2,secondsToday:185},{name:'Closed sample',track:'closed',currentTesters:12,openedToday:5,secondsToday:660},{name:'Private review',track:'private-review',currentTesters:20}];
 w.API={token:()=>token,call:async(a,p)=>{requests.push(p);if(fail)throw Error('Synthetic failure');if(p.operation==='monitoringSet')states[p.params.section]=p.params.enabled;return {result:{today:'2026-12-18',monitoring:{...states},campaigns:structuredClone(campaigns)}}}};
 for(const file of ['testing-monitoring.js','testing-overview.js'])w.eval(fs.readFileSync(path.join(__dirname,'..','assets',file),'utf8'));
 const flush=async()=>{for(let i=0;i<50;i++)await Promise.resolve()};await flush();const d=w.document,rows=()=>[...d.querySelectorAll('.testing-table tbody tr')];
 assert.equal(rows().length,2);assert.equal(rows()[0].cells[4].textContent,'3');assert.equal(rows()[1].cells[4].textContent,'11');assert.equal(rows()[0].cells[1].textContent,'Off');assert.equal(d.querySelectorAll('img').length,0,'Campaign names are text only');assert.equal(d.querySelectorAll('[role=switch]').length,3);
 d.querySelector('[aria-label="Internal Testing monitoring"]').click();await flush();assert.equal(states.internal,true);assert.equal(rows()[0].cells[1].textContent,'On');assert.equal(requests.filter(p=>p.operation==='monitoringSet').length,1);
 fail=true;d.querySelector('.owner-section-heading button').click();await flush();assert(d.getElementById('ownerTestingUsage').textContent.includes('unavailable'));assert.equal(d.querySelector('a').getAttribute('href'),'/admin/testing/register.html');
 fail=false;campaigns.length=0;[...d.querySelectorAll('button')].find(b=>b.textContent==='Retry').click();await flush();assert(d.getElementById('ownerTestingUsage').textContent.includes('No internal or closed campaigns yet'));assert.equal(d.querySelectorAll('[role=switch]').length,3);
 token='';const calls=requests.length;d.querySelector('.owner-section-heading button').click();await flush();assert.equal(requests.length,calls,'No summary calls after logout');w.close();console.log('PASS owner overview: metrics, section switches, text safety, unavailable/retry, empty campaigns and signed-out requests.');
})().catch(e=>{console.error(e);process.exitCode=1});
