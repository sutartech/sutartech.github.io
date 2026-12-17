/* Current roster controls; legacy saved emails remain inactive until selected. */
(()=>{
 const card=document.createElement('section');card.className='card';card.id='currentTesters';
 card.innerHTML='<h2>Select current testers</h2><p>Saved emails are not automatically active testers. Tick the people testing now, then save. Unticked people retain their history and cannot record new usage for this campaign.</p><label>Find saved email<input id="rosterSearch" type="search" placeholder="Email or name"></label><div class="scroll" style="max-height:340px"><table><thead><tr><th>Current tester</th><th>Email / name</th><th>Last recorded use</th></tr></thead><tbody id="rosterRows"></tbody></table></div><p><button id="saveCurrentTesters">Save current testers</button> <span id="rosterCount" role="status"></span></p><details id="addCurrentTesterEmails"><summary>Add current testers by email</summary><p>Add email addresses separated by commas or new lines. Your current selection is kept. Only selected people can record usage for this campaign.</p><form id="rosterEmailsForm"><label>Current tester emails<textarea id="rosterEmails" rows="3"></textarea></label><p><button>Add &amp; save testers</button></p></form></details>';
 $('usageControls').after(card);
 const label=document.createElement('label');label.className='tracker-toggle';label.innerHTML='<input type="checkbox" id="showInactive"> Show inactive history';document.querySelector('.tracker-tools').append(label);
 let campaign='',draft=new Set(),dirty=false;
 function roster(){
  const id=data?.campaign?.id||'';card.hidden=!id;
  if(id!==campaign){campaign=id;dirty=false;$('rosterSearch').value=''}
  if(!dirty)draft=new Set((data?.testers||[]).filter(t=>t.active).map(t=>t.id));
  const query=$('rosterSearch').value.toLowerCase(),body=$('rosterRows');body.replaceChildren();
  for(const t of data?.testers||[]){if(query&&!(t.email+' '+t.name).toLowerCase().includes(query))continue;const row=body.insertRow(),check=document.createElement('input');check.type='checkbox';check.style.width='auto';check.checked=draft.has(t.id);check.disabled=!t.email;check.setAttribute('aria-label','Current tester '+(t.email||t.name));check.onchange=()=>{check.checked?draft.add(t.id):draft.delete(t.id);dirty=true;count()};row.insertCell().append(check);row.insertCell().textContent=(t.email||t.name)+(t.active?' · active':' · inactive');row.insertCell().textContent=t.lastUsed?new Date(t.lastUsed).toLocaleString('en-IN',{timeZone:'Asia/Kolkata'}):'No usage recorded'}
  if(!data?.testers?.length)$('addCurrentTesterEmails').open=true;
  count();
 }
 function count(){$('rosterCount').textContent=draft.size+' selected'+(dirty?' · unsaved':'');$('saveCurrentTesters').disabled=!data?.campaign||data.usageVersion!==2}
 async function save(emails){const result=await rpc('usageRoster',{id:data.campaign.id,emails});dirty=false;await load();msg(result.active+' current testers saved. Only selected people can record new usage.')}
 $('rosterSearch').oninput=roster;
 $('saveCurrentTesters').onclick=()=>run(()=>save(data.testers.filter(t=>draft.has(t.id)).map(t=>t.email).join('\n')));
 $('rosterEmailsForm').onsubmit=e=>{e.preventDefault();run(async()=>{await save([...data.testers.filter(t=>draft.has(t.id)).map(t=>t.email),$('rosterEmails').value].join('\n'));$('rosterEmails').value=''})};
 $('showInactive').onchange=renderTracker;
 const beforeTracker=renderTracker;
 renderTracker=function(){if(!data)return beforeTracker();const all=data.testers;try{data.testers=all.filter(t=>$('trackerView').value==='reviews'||t.active||$('showInactive').checked);beforeTracker()}finally{data.testers=all}};
 const beforeRender=render;
 render=function(quiet=false){beforeRender(quiet);roster();const current=data.testers.filter(t=>t.active),opened=current.filter(t=>t.openedDates?.[data.today]),seconds=current.reduce((n,t)=>n+(t.activeSeconds?.[data.today]||0),0);$('usageTotals').textContent=current.length+' current testers · '+opened.length+' opened today · '+Math.floor(seconds/60)+' active minutes today. Select current testers below before collecting usage.';$('stats').replaceChildren();for(const [label,value]of [['Current testers',current.length],['Opened today',opened.length],['Active minutes today',Math.floor(seconds/60)],['Saved emails',data.testers.length]]){const box=document.createElement('div');box.className='stat';const strong=document.createElement('strong');strong.textContent=value;box.append(strong,document.createTextNode(label));$('stats').append(box)}};
 const beforeStatus=trackerStatus;
 trackerStatus=function(t,date,day,view,report,today){if(view==='usage'&&t.openedDates?.[date]&&!t.activeSeconds?.[date])return {state:'done',label:'App opened; less than one second synced',mark:'Open'};return beforeStatus(t,date,day,view,report,today)};
 const oldRows=registerRows;registerRows=function(){return oldRows().filter(t=>$('trackerView').value==='reviews'||t.active||$('showInactive').checked)};
 $('missing').onclick=()=>run(()=>copy(data.testers.filter(t=>t.active&&!t.openedDates?.[data.today]).map(t=>t.email).filter(Boolean).join('\n')||'No pending current testers.'));
 if(data)render();
})();
