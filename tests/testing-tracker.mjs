import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createContext,runInContext,Script} from 'node:vm';
class Element {
 constructor(){this.children=[];this.value='';this.checked=false;this.disabled=false;this.textContent='';this.style={};this.classList={add(){}};this.attrs={}}
 append(...x){this.children.push(...x)}
 replaceChildren(...x){this.children=x}
 setAttribute(k,v){this.attrs[k]=v}
 createTHead(){const x=new Element;this.append(x);return x}
 createTBody(){const x=new Element;this.append(x);return x}
 insertRow(){const x=new Element;this.append(x);return x}
 insertCell(){const x=new Element;this.append(x);return x}
 showModal(){this.open=true} close(){this.open=false}
}
const elements=new Map, $=id=>{if(!elements.has(id))elements.set(id,new Element);return elements.get(id)};
const media={matches:false,addEventListener(){}};
const dates=Array.from({length:14},(_,i)=>'2026-12-'+String(i+1).padStart(2,'0'));
const data={campaign:{id:'campaign'},dates,today:'2026-12-13',testers:[
 {id:'one',name:'Same Name',email:'one@example.test',link:'private-one',checks:{'2026-12-01':true}},
 {id:'two',name:'Same Name',email:'two@example.test',link:'private-two',checks:{'2026-12-03':true}}
],feedback:[{testerId:'two',date:'2026-12-03',activity:'Correct activity',feedback:'Correct feedback'}],reviews:{days:[3,14],testers:[{id:'one',milestones:[{day:3,done:true}]},{id:'two',milestones:[]}],rows:[]}};
const ctx=createContext({data,$,matchMedia:()=>media,document:{createElement:()=>new Element},cell(row,text,cls){const c=row.insertCell();c.textContent=text;c.className=cls;return c},button(text,fn){const b=new Element;b.textContent=text;b.onclick=fn;return b},copy(){}});
const source=readFileSync('tools/testing-tracker-ui.js','utf8');runInContext(source,ctx);
const status=(tester,day,view='daily')=>ctx.trackerStatus(data.testers[tester],dates[day-1],day,view,data.reviews,data.today).state;
assert.equal(status(0,1),'done');assert.equal(status(0,2),'pending');assert.equal(status(0,13),'pending');assert.equal(status(0,14),'future');
assert.equal(status(0,3,'reviews'),'done');assert.equal(status(1,3,'reviews'),'pending','Same names must not merge review records');assert.equal(status(0,2,'reviews'),'none');assert.equal(status(0,14,'reviews'),'future');assert.equal(status(0,3),'pending','Detailed review must not turn a daily check green');
$('trackerView').value='daily';ctx.renderTracker();
let body=$('matrix').children[2];assert.equal(body.children.length,2);assert.equal(body.children[0].children.length,16);assert.equal(body.children[0].children[0].children[0].textContent,'one@example.test');
$('testerSearch').value='TWO@EXAMPLE';ctx.renderTracker();assert.equal($('matrix').children[2].children.length,1);assert.equal($('matrix').children[2].children[0].children[0].children[0].textContent,'two@example.test');
media.matches=true;$('testerSearch').value='';ctx.renderTracker();assert.equal($('matrix').children[2].children[0].children.length,6);assert.equal($('trackerPrevious').disabled,true);assert.equal($('trackerNext').disabled,false);
$('trackerNext').onclick();assert.equal($('trackerRange').textContent,'Days 5–8 of 14');
$('trackerNext').onclick();$('trackerNext').onclick();assert.equal($('trackerRange').textContent,'Days 13–14 of 14');assert.equal($('trackerNext').disabled,true);
ctx.trackerDetail(data.testers[1],dates[2],3,'daily',{label:'Daily testing confirmed'});assert($('trackerDetails').children.some(x=>x.textContent==='Correct feedback'));assert.equal($('trackerDetail').open,true);
$('trackerDetailClose').onclick();assert.equal($('trackerDetail').open,false);
const embedded=JSON.parse(readFileSync('admin/testing/Code.gs','utf8').match(/const TM_HTML=(".*");/)[1]);assert(embedded.includes(source),'Self-contained Apps Script must embed current tracker source');assert(embedded.includes(readFileSync('tools/testing-tracker.css','utf8')));
assert(embedded.includes('</style>')&&embedded.includes('<dialog')&&embedded.includes('id=\"login\"'));
new Script(embedded.match(/<script>([\s\S]*?)<\/script>/)[1].replace('__TOKEN__','\"\"'));
console.log('PASS: email rows, 14 day columns, status semantics, duplicate names, email search, mobile paging, feedback details and embedded asset parity.');
