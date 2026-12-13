/* TRACKER V11.3 */
let trackerStart=0;
const trackerMobile=matchMedia('(max-width:1000px)');
function trackerStatus(t,date,day,view,report,today){
  if(view==='reviews'){
    if(!report?.days?.includes(day))return {state:'none',label:'No review scheduled',mark:'—'};
    const person=report.testers?.find(p=>p.id===t.id);
    const milestone=person?.milestones?.find(m=>m.day===day);
    if(milestone?.done)return {state:'done',label:'Review submitted',mark:'✓'};
    if(date>today)return {state:'future',label:'Review not yet due',mark:'·'};
    return {state:'pending',label:milestone?.open===false?'Review missing; submission window closed':'Review pending',mark:'!'};
  }
  if(t.checks?.[date])return {state:'done',label:'Daily testing confirmed',mark:'✓'};
  return date>today?{state:'future',label:'Testing not yet due',mark:'·'}:{state:'pending',label:'Daily confirmation pending',mark:'!'};
}
function trackerDetail(t,date,day,view,status){
  const dialog=$('trackerDetail'),details=$('trackerDetails');
  $('trackerDetailTitle').textContent=(t.email||t.name)+' · Day '+day;
  details.replaceChildren();
  const add=(label,value)=>{const dt=document.createElement('dt'),dd=document.createElement('dd');dt.textContent=label;dd.textContent=value||'—';details.append(dt,dd)};
  add('Tester',t.name);add('Email',t.email||'Not provided');add('Date',date);add('Status',status.label);
  if(view==='reviews'){
    const review=data.reviews?.rows?.find(r=>r.testerId===t.id&&r.day===day);
    if(review){add('Submitted',review.date);add('Ratings','Overall '+review.overall+'/5 · Ease '+review.ease+'/5 · Design '+review.design+'/5 · Stability '+review.stability+'/5');add('Issues',review.issues);add('Suggestions',review.suggestions)}
  }else{
    const entry=data.feedback.find(f=>f.testerId===t.id&&f.date===date);
    if(entry){add('Activity',entry.activity);add('Feedback',entry.feedback)}
  }
  dialog.showModal();
}
function trackerControls(){
  const length=data?.dates?.length||0,span=trackerMobile.matches?4:14;
  $('trackerPrevious').disabled=!data?.campaign||trackerStart===0;
  $('trackerNext').disabled=!data?.campaign||trackerStart+span>=length;
}
function renderTracker(){
  const table=$('matrix');table.replaceChildren();
  if(!data?.campaign){$('trackerCount').textContent='Create a testing campaign to begin.';$('trackerRange').textContent='No campaign';$('trackerPrevious').disabled=true;$('trackerNext').disabled=true;return}
  const view=$('trackerView').value,span=trackerMobile.matches?4:14,dates=data.dates;
  trackerStart=Math.min(Math.max(0,trackerStart),Math.max(0,Math.floor((dates.length-1)/span)*span));
  const visible=dates.slice(trackerStart,trackerStart+span),query=$('testerSearch').value.trim().toLowerCase(),pendingOnly=$('trackerPending').checked;
  const rows=data.testers.filter(t=>(!query||(t.name+' '+(t.email||'')).toLowerCase().includes(query))&&(!pendingOnly||dates.some((d,i)=>trackerStatus(t,d,i+1,view,data.reviews,data.today).state==='pending')));
  $('trackerRange').textContent='Days '+(trackerStart+1)+'–'+(trackerStart+visible.length)+' of '+dates.length;
  trackerControls();
  $('trackerCount').textContent=rows.length+' of '+data.testers.length+' testers · '+(view==='reviews'?'Detailed reviews follow the saved campaign schedule.':'Daily confirmations are separate from detailed reviews.');
  const caption=document.createElement('caption');caption.className='tracker-sr';caption.textContent=(view==='reviews'?'Detailed reviews':'Daily testing')+' by tester email and campaign day';table.append(caption);
  const head=table.createTHead().insertRow();
  function th(label,date){const el=document.createElement('th');el.scope='col';el.textContent=label;if(date){el.textContent='';const full=document.createElement('span'),short=document.createElement('span'),small=document.createElement('small');full.className='day-full';full.textContent=label;short.className='day-short';short.textContent=label.replace('Day ','D');small.textContent=date.slice(8)+'/'+date.slice(5,7);el.append(full,short,small);if(date===data.today)el.className='tracker-today'}head.append(el)}
  th('Tester email');visible.forEach((date,i)=>th('Day '+(trackerStart+i+1),date));th('Done');
  const body=table.createTBody();
  rows.forEach(t=>{
    const row=body.insertRow(),identity=cell(row,'');
    const email=document.createElement('span'),name=document.createElement('span');email.className='tester-email';email.textContent=t.email||t.name;name.className='tester-name';name.textContent=t.email?t.name:'Email not provided';
    const link=button('Copy link',()=>copy(t.link));link.classList.add('tester-link');link.setAttribute('aria-label','Copy tester link for '+(t.email||t.name));identity.append(email,name,link);
    visible.forEach((date,index)=>{const day=trackerStart+index+1,status=trackerStatus(t,date,day,view,data.reviews,data.today),td=cell(row,''),b=document.createElement('button');b.type='button';b.className='tracker-cell '+status.state;b.textContent=status.mark;b.setAttribute('aria-label',(t.email||t.name)+' · Day '+day+' · '+date+' · '+status.label);b.title=status.label;b.onclick=()=>trackerDetail(t,date,day,view,status);td.append(b)});
    const done=dates.filter((date,i)=>trackerStatus(t,date,i+1,view,data.reviews,data.today).state==='done').length,total=view==='reviews'?(data.reviews?.days?.length||0):dates.length;
    cell(row,done+'/'+total,'tracker-total');
  });
  if(!rows.length){const td=body.insertRow().insertCell();td.colSpan=visible.length+2;td.className='tracker-empty';td.textContent=query||pendingOnly?'No testers match these filters.':'No testers added to this campaign yet.'}
}
$('testerSearch').oninput=renderTracker;
$('trackerPending').onchange=renderTracker;
$('trackerView').onchange=()=>{trackerStart=0;renderTracker()};
$('trackerPrevious').onclick=()=>{trackerStart-=trackerMobile.matches?4:14;renderTracker()};
$('trackerNext').onclick=()=>{trackerStart+=trackerMobile.matches?4:14;renderTracker()};
$('trackerDetailClose').onclick=()=>$('trackerDetail').close();
trackerMobile.addEventListener('change',()=>{trackerStart=0;if(data)renderTracker()});
