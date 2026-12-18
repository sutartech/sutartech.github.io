/* Owner-only summary. Existing usageOverview supplies all data; no additional requests. */
(()=>{
 let sequence=0;
 const names={'private-review':'Private Review',internal:'Internal Testing',closed:'Closed Testing'};
 const el=(tag,text,className)=>{const n=document.createElement(tag);if(text!==undefined)n.textContent=text;if(className)n.className=className;return n};
 const managerLink=()=>{const a=el('a','Select testers & view daily usage','btn p');a.href='/admin/testing/register.html';return a};
 const count=value=>Math.max(0,Number(value)||0);
 async function refresh(manual=false){
  const card=document.getElementById('ownerTestingUsage');if(!card||!API.token())return;
  // Do not replace monitoring controls while a save is in flight.
  if(card.dataset.monitoringSaving==='1')return;
  const token=API.token(),id=++sequence;
  if(!card.dataset.ready)card.replaceChildren(el('p','Loading current tester usage…'));
  try{
   const response=await API.call('testingOwner',{operation:'usageOverview',params:{}});
   if(id!==sequence||API.token()!==token||!card.isConnected||card.dataset.monitoringSaving==='1')return;
   if(!response.result||!Array.isArray(response.result.campaigns))throw Error('Testing summary unavailable');
   const data=response.result;card.replaceChildren();card.dataset.ready='1';
   const header=el('div',undefined,'owner-section-heading'),intro=el('div');intro.append(el('h3','Testing activity'),el('p','Today’s app usage and your monitoring choices.'));
   const actions=el('div',undefined,'owner-actions'),updated=el('span','Updated '+new Date().toLocaleTimeString([],{hour:'2-digit',minute:'2-digit'})+' · refreshes every minute','testing-updated'),button=el('button','Refresh','btn');button.type='button';button.onclick=()=>{button.disabled=true;refresh(true).finally(()=>{if(button.isConnected)button.disabled=false})};actions.append(updated,button);header.append(intro,actions);card.append(header);
   const switches=el('section');card.append(switches);
   renderTestingMonitoring(switches,data.monitoring,async(section,enabled)=>{
    card.dataset.monitoringSaving='1';
    try{await API.call('testingOwner',{operation:'monitoringSet',params:{section,enabled}});delete card.dataset.monitoringSaving;await refresh(true)}finally{delete card.dataset.monitoringSaving}
   });
   const campaigns=data.campaigns.filter(c=>['internal','closed'].includes(c.track));
   if(campaigns.length){
    const wrap=el('div',undefined,'testing-table-wrap'),table=el('table',undefined,'testing-table');table.append(el('caption','App usage · '+(data.today||'today')));
    const head=table.createTHead().insertRow();
    for(const label of ['App / campaign','Monitoring','Current testers','Opened today','Active minutes']){const th=el('th',label);th.scope='col';head.append(th)}
    const body=table.createTBody();
    for(const c of campaigns){const row=body.insertRow(),name=row.insertCell();name.append(el('strong',c.name||c.app||'Untitled campaign'),el('span',names[c.track],'testing-track'));const monitoring=row.insertCell(),enabled=data.monitoring?.[c.track];monitoring.dataset.label='Monitoring';monitoring.append(el('span',enabled===true?'On':enabled===false?'Off':'Unavailable','testing-badge'+(enabled===true?' on':'')));[c.currentTesters,c.openedToday,Math.floor(count(c.secondsToday)/60)].forEach((value,i)=>{const cell=row.insertCell();cell.dataset.label=['Current testers','Opened today','Active minutes'][i];cell.textContent=count(value)})}
    wrap.append(table);card.append(wrap);
   }else card.append(el('p','No internal or closed campaigns yet. Open Testing Manager to create a campaign and select its testers.','testing-empty'));
   card.append(managerLink(),el('p','Usage reflects records received from connected apps. Private Review feedback stays in its own section.','owner-note'));
  }catch(e){if(card.isConnected&&API.token()===token&&id===sequence){if(card.dataset.ready&&!manual){let note=card.querySelector('[data-refresh-error]');if(!note){note=el('p');note.dataset.refreshError='1';note.setAttribute('role','status');card.append(note)}note.textContent='Refresh failed. The displayed data may be older.'}else{card.replaceChildren(el('h3','Testing activity'),el('p','Testing usage unavailable. Open Testing Manager or retry.'));const retry=el('button','Retry','btn');retry.type='button';retry.onclick=()=>refresh(true);const actions=el('div',undefined,'owner-actions');actions.append(managerLink(),retry);card.append(actions)}}}
 }
 new MutationObserver(()=>{const card=document.getElementById('ownerTestingUsage');if(card&&!card.dataset.loaded){card.dataset.loaded='1';refresh()}}).observe(document.getElementById('app')||document.body,{childList:true,subtree:true});
 const initial=document.getElementById('ownerTestingUsage');if(initial){initial.dataset.loaded='1';refresh()}
 setInterval(()=>{if(!document.hidden)refresh()},60000);
})();
