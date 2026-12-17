/* Campaign-scoped people management. Saved reviewers never become testers automatically. */
(()=>{
 const card=document.createElement('section');card.className='card people-card';card.id='currentTesters';
 card.innerHTML=`<div class="people-header"><div><h2 id="peopleTitle">Current testers</h2><p id="peopleDescription"></p></div><div class="people-actions"><button id="addTesterEmails" type="button">Add testers</button></div></div>
 <div class="people-search"><label>Find email<input id="rosterSearch" type="search" placeholder="Search email or name" autocomplete="off"></label><span id="peopleCount" class="people-count"></span></div>
 <p id="peopleEmpty" class="people-empty" hidden></p>
 <div id="peopleTable" class="scroll people-scroll"><table class="people-table"><thead><tr><th id="peopleChoiceHeading" class="people-choice">Select</th><th>Email / name</th><th id="peopleActivityHeading" class="people-activity">Last recorded use</th><th class="people-remove">Action</th></tr></thead><tbody id="rosterRows"></tbody></table></div>
 <div id="rosterSelection" class="people-footer"><button id="saveCurrentTesters" type="button">Save current testers</button><span id="rosterCount" role="status" aria-live="polite"></span></div>
 <details id="addCurrentTesterEmails"><summary>Add current testers by email</summary><p>Add email addresses separated by commas or new lines. Your current selection is kept.</p><form id="rosterEmailsForm"><label>Tester emails<textarea id="rosterEmails" rows="3" placeholder="person@example.com" required></textarea></label><p><button>Add &amp; save testers</button></p></form></details>`;
 $('usageControls').after(card);
 const label=document.createElement('label');label.className='tracker-toggle';label.innerHTML='<input type="checkbox" id="showInactive"> Show inactive history';document.querySelector('.tracker-tools').append(label);
 let campaign='',draft=new Set(),dirty=false;
 const reviewMode=()=>$('trackerView').value==='reviews';
 function activity(t,review){
  if(review){const count=(data.reviews?.rows||[]).filter(r=>r.testerId===t.id).length;return count?count+(count===1?' review':' reviews'):'No review yet'}
  return t.lastUsed?new Date(t.lastUsed).toLocaleString('en-IN',{timeZone:'Asia/Kolkata'}):'No usage recorded';
 }
 function roster(){
  const id=data?.campaign?.id||'',review=reviewMode(),people=data?.testers||[];card.hidden=!id;
  if(id!==campaign){campaign=id;dirty=false;$('rosterSearch').value='';$('rosterEmails').value='';$('addCurrentTesterEmails').open=false}
  if(!dirty)draft=new Set(people.filter(t=>t.active).map(t=>t.id));
  else draft=new Set([...draft].filter(id=>people.some(t=>t.id===id)));
  $('peopleTitle').textContent=review?'Reviewers':'Current testers';
  $('peopleDescription').textContent=review?'Manage this review campaign’s email list. Other sections have their own people.':'Tick the people testing now, then save. Unticked people keep their history and cannot record new usage.';
  for(const id of ['peopleChoiceHeading','rosterSelection','addCurrentTesterEmails','addTesterEmails'])$(id).hidden=review;
  $('peopleActivityHeading').textContent=review?'Review activity':'Last recorded use';
  const query=$('rosterSearch').value.trim().toLowerCase(),body=$('rosterRows');body.replaceChildren();let shown=0;
  for(const t of people){
   if(query&&!(t.email+' '+t.name).toLowerCase().includes(query))continue;shown++;
   const row=body.insertRow(),choice=row.insertCell(),check=document.createElement('input');choice.className='people-choice';choice.hidden=review;
   check.type='checkbox';check.checked=draft.has(t.id);check.disabled=!t.email;check.setAttribute('aria-label','Current tester '+(t.email||t.name));choice.append(check);
   const identity=row.insertCell(),email=document.createElement('strong'),name=document.createElement('small'),badge=document.createElement('span');identity.className='person-identity';email.className='person-email';email.textContent=t.email||t.name;identity.append(email);
   if(t.name&&t.name!==t.email){name.className='person-name';name.textContent=t.name;identity.append(name)}
   const updateBadge=()=>{badge.className='person-state '+(check.checked?'selected':'inactive');badge.textContent=check.checked?'Selected':'Not selected'};
   if(!review){updateBadge();identity.append(badge)}
   check.onchange=()=>{check.checked?draft.add(t.id):draft.delete(t.id);dirty=true;updateBadge();count()};
   const status=activity(t,review),last=row.insertCell();last.className='people-activity';last.textContent=status;
   const mobile=document.createElement('small');mobile.className='person-mobile-activity';mobile.textContent=status;identity.append(mobile);
   const action=row.insertCell(),remove=button('Delete',()=>editRegister('Delete',t));action.className='people-remove';remove.className='tester-delete';remove.disabled=!data.registerTools;remove.setAttribute('aria-label','Delete '+(t.email||t.name)+' from '+data.campaign.name);action.append(remove);
  }
  $('peopleCount').textContent=(query?shown+' of ':'')+people.length+(review?' reviewers':' saved emails');
  $('peopleEmpty').hidden=shown>0;$('peopleTable').hidden=shown===0;
  $('peopleEmpty').textContent=query?'No matching emails. Try another name or address.':review?'No reviewers yet. Use Add reviewer to start.':'No testers yet. Add their email addresses below.';
  if(!people.length&&!review)$('addCurrentTesterEmails').open=true;
  count();
 }
 function count(){$('rosterCount').textContent=draft.size+' selected · '+(dirty?'Unsaved changes':'Selection saved');$('rosterCount').className=dirty?'selection-dirty':'selection-saved';$('saveCurrentTesters').disabled=!data?.campaign||data.usageVersion!==2}
 async function save(emails){const result=await rpc('usageRoster',{id:data.campaign.id,emails});dirty=false;await load();msg(result.active+' current testers saved for this campaign.')}
 $('rosterSearch').oninput=roster;
 $('addTesterEmails').onclick=()=>{$('addCurrentTesterEmails').open=true;$('rosterEmails').focus()};
 $('saveCurrentTesters').onclick=()=>run(()=>save(data.testers.filter(t=>draft.has(t.id)).map(t=>t.email).join('\n')));
 $('rosterEmailsForm').onsubmit=e=>{e.preventDefault();run(async()=>{await save([...data.testers.filter(t=>draft.has(t.id)).map(t=>t.email),$('rosterEmails').value].join('\n'));$('rosterEmails').value=''})};
 const dialog=document.createElement('dialog');dialog.id='testerDeleteDialog';dialog.className='tester-delete-dialog';dialog.setAttribute('aria-labelledby','testerDeleteTitle');dialog.setAttribute('aria-describedby','testerDeleteExplanation');
 dialog.innerHTML='<span class="delete-symbol" aria-hidden="true">×</span><h2 id="testerDeleteTitle">Delete this email?</h2><strong id="testerDeleteEmail"></strong><p id="testerDeleteCampaign"></p><p id="testerDeleteExplanation">Only this campaign’s tester entry and personal link will be removed. Other sections are unaffected. Past feedback stays in the sheet. This removal cannot be undone.</p><div class="delete-dialog-actions"><button id="testerDeleteCancel" class="secondary" type="button" autofocus>Cancel</button><button id="testerDeleteConfirm" class="tester-delete" type="button">Delete email</button></div>';
 document.body.append(dialog);
 window.confirmTesterRemoval=(tester,selectedCampaign)=>new Promise(resolve=>{
  $('testerDeleteEmail').textContent=tester.email||tester.name;$('testerDeleteCampaign').textContent='From: '+selectedCampaign.name;
  const finish=accepted=>{dialog.close();dialog.oncancel=null;resolve(accepted)};
  $('testerDeleteCancel').disabled=false;$('testerDeleteConfirm').disabled=false;
  $('testerDeleteCancel').onclick=()=>finish(false);$('testerDeleteConfirm').onclick=()=>finish(true);dialog.oncancel=e=>{e.preventDefault();finish(false)};dialog.showModal();
 });
 $('showInactive').onchange=renderTracker;
 const beforeTracker=renderTracker;
 renderTracker=function(){if(!data)return beforeTracker();const all=data.testers;try{data.testers=all.filter(t=>reviewMode()||t.active||$('showInactive').checked);beforeTracker()}finally{data.testers=all}};
 const beforeRender=render;
 render=function(quiet=false){beforeRender(quiet);roster();const current=data.testers.filter(t=>t.active),opened=current.filter(t=>t.openedDates?.[data.today]),seconds=current.reduce((n,t)=>n+(t.activeSeconds?.[data.today]||0),0);$('usageTotals').textContent=current.length+' current testers · '+opened.length+' opened today · '+Math.floor(seconds/60)+' active minutes today.';$('stats').replaceChildren();for(const [label,value]of [['Current testers',current.length],['Opened today',opened.length],['Active minutes today',Math.floor(seconds/60)],['Saved emails',data.testers.length]]){const box=document.createElement('div');box.className='stat';const strong=document.createElement('strong');strong.textContent=value;box.append(strong,document.createTextNode(label));$('stats').append(box)}};
 const beforeStatus=trackerStatus;
 trackerStatus=function(t,date,day,view,report,today){if(view==='usage'&&t.openedDates?.[date]&&!t.activeSeconds?.[date])return {state:'done',label:'App opened; less than one second synced',mark:'Open'};return beforeStatus(t,date,day,view,report,today)};
 const oldRows=registerRows;registerRows=function(){return oldRows().filter(t=>reviewMode()||t.active||$('showInactive').checked)};
 $('missing').onclick=()=>run(()=>copy(data.testers.filter(t=>t.active&&!t.openedDates?.[data.today]).map(t=>t.email).filter(Boolean).join('\n')||'No pending current testers.'));
 if(data)render();
})();
