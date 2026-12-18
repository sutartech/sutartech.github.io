// The same three-card manager with clearly labelled fictional records and no live API.
import {readFileSync,writeFileSync} from 'node:fs';
const page=readFileSync('admin/testing/register.html','utf8');
const dates=Array.from({length:14},(_,i)=>'2026-12-'+String(i+1).padStart(2,'0'));
const campaigns=[{id:'demo-review',name:'MyTrip · Private Review preview',track:'private-review',app:'mytrip',start:dates[0],days:14},{id:'demo-internal',name:'MyTrip · Internal preview',track:'internal',app:'mytrip',start:dates[0],days:14},{id:'demo-closed',name:'MyTrip · Closed preview',track:'closed',app:'mytrip',start:dates[0],days:14}];
const testers=Array.from({length:5},(_,i)=>{
 const days=dates.slice(0,10).filter((_,day)=>i===0||(i+day)%4!==0),seconds=90+i*30;
 return {id:'demo-'+i,name:'Tester '+(i+1),email:'email'+(i+1)+'@example.com',active:true,link:'Preview only; no live tester link',appLink:'Preview only; no live app link',checks:Object.fromEntries(days.map(date=>[date,true])),openedDates:Object.fromEntries(days.map(date=>[date,true])),activeSeconds:Object.fromEntries(days.map(date=>[date,seconds])),usage:Object.fromEntries(days.map(date=>[date,[{feature:'expenses',seconds,time:'11:00:00',firstAt:date+'T05:30:00Z',lastAt:date+'T05:32:00Z'}]])),totalSeconds:days.length*seconds,lastUsed:days.at(-1)+'T05:32:00Z'};
});
const reviewRows=testers.flatMap((t,i)=>[3,7].filter(day=>day===3||i%2===0).map(day=>({testerId:t.id,email:t.email,name:t.name,day,due:dates[day-1],date:dates[day-1],overall:4,ease:4,design:5,stability:4,issues:'Sample feedback: the tested flow worked.',suggestions:'Fictional preview feedback.'})));
const reviews={days:[3,7,14],rows:reviewRows,testers:testers.map(t=>({id:t.id,name:t.name,email:t.email,milestones:[3,7,14].map(day=>({day,date:dates[day-1],done:reviewRows.some(r=>r.testerId===t.id&&r.day===day),open:day<11&&!reviewRows.some(r=>r.testerId===t.id&&r.day===day)}))})),pending:2,average:4};
const report={monitoring:{'private-review':false,internal:false,closed:false},usageVersion:2,activityVersion:2,registerTools:true,inbox:[],campaigns,campaign:campaigns[0],dates,today:dates[9],testers,feedback:[],settings:{email:'',enabled:false},daily:{app:'mytrip',url:'https://example.com/preview-app/'},reviews};
const bootstrap='<script>window.API={token:()=>"fictional-preview-session",logout(){},async call(action,p){if(action!=="testingOwner"||p.operation!=="admin")throw Error("Preview only. No live records, emails or settings are changed.");const report='+JSON.stringify(report)+';report.campaign=report.campaigns.find(c=>c.id===p.params?.id)||report.campaigns[0];return {ok:true,result:report}}};</script>';
let demo=page.replace('<title>Testing register | SutarTech</title>','<title>Testing Manager preview | SutarTech</title>').replace('<script src="/assets/api.js"></script>',bootstrap);
demo=demo.replace('<body>','<body><aside style="background:#fff1c9;color:#513b00;padding:12px;text-align:center;font:600 14px system-ui">INTERACTIVE PREVIEW · Fictional sample data · No connection to your live register</aside>');
writeFileSync('admin/testing/demo.html',demo);
console.log('Built three-card manager preview with fictional data and no live API.');
