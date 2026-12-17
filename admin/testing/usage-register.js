/* Owner controls for internal and closed testing, v12. */
(()=>{
 const minutes=s=>s>0?(s<60?'<1m':Math.floor(s/60)+'m'):'—';
 const trackName=t=>t==='internal'?'Internal':t==='closed'?'Closed':'Choose track';
 const panel=document.createElement('div');panel.className='card';panel.id='usageControls';
 panel.innerHTML='<h2>App usage · Internal & Closed testing</h2><div class="row"><label>App<select id="usageApp"><option value="">All apps</option></select></label><label>Testing type<select id="usageTrack"><option value="">All types</option><option value="internal">Internal</option><option value="closed">Closed</option><option value="unspecified">Choose track</option></select></label><label>Selected campaign type<select id="campaignTrack"><option value="">Choose type</option><option value="internal">Internal</option><option value="closed">Closed</option></select></label><button id="saveTrack">Save type</button></div><p id="usageTotals" role="status"></p><p>Share each tester’s <b>Copy app link</b> privately. They connect and agree once; later app use is recorded automatically. In the installed Android app, tap Testing and paste that link once if needed. No daily form is required for usage.</p><details><summary>Delegate monitoring for this campaign</summary><p>The private monitor link shows tester identities and usage for this campaign only. It expires in 30 days. Creating a new link disables the previous one.</p><div class="row"><button id="grantMonitor">Create & copy monitor link</button><button id="revokeMonitor" class="secondary">Revoke monitor link</button></div><label id="monitorResult" hidden>Private monitor link<input id="monitorLink" readonly></label></details>';
 $('stats').before(panel);
 const newTrack=document.createElement('label');newTrack.innerHTML='Testing type<select id="newTrack"><option value="closed">Closed</option><option value="internal">Internal</option></select>';$('days').closest('label').before(newTrack);
 $('newTrack').onchange=()=>{$('days').min=$('newTrack').value==='closed'?14:1;if(Number($('days').value)<Number($('days').min))$('days').value=$('days').min};
 $('newForm').onsubmit=e=>{e.preventDefault();run(async()=>{const r=await rpc('create',{name:$('appName').value,start:$('start').value,days:Number($('days').value),track:$('newTrack').value});await load(r.id);msg('Campaign created. Connect its app and import testers.')})};
 $('saveTrack').onclick=()=>run(async()=>{await rpc('usageConfigure',{id:data.campaign.id,track:$('campaignTrack').value});await load();msg('Testing type saved.')});
 $('grantMonitor').onclick=()=>run(async()=>{const r=await rpc('usageGrant',{id:data.campaign.id});$('monitorResult').hidden=false;$('monitorLink').value=r.link;await copy(r.link);msg('Private monitor link created. Expires '+r.expires.slice(0,10)+'.')});
 $('revokeMonitor').onclick=()=>run(async()=>{await rpc('usageRevoke',{id:data.campaign.id});$('monitorResult').hidden=true;$('monitorLink').value='';msg('Monitor access revoked.')});
 function filterCampaigns(){
  const app=$('usageApp').value,track=$('usageTrack').value;
  const campaigns=data.campaigns.filter(c=>(!app||c.app===app)&&(!track||c.track===track));
  const select=$('campaign');select.replaceChildren();campaigns.forEach(c=>select.add(new Option((c.app||'Unconnected app')+' · '+trackName(c.track)+' · '+c.name,c.id)));
  if(campaigns.some(c=>c.id===data.campaign?.id))select.value=data.campaign.id;
  return campaigns;
 }
 for(const id of ['usageApp','usageTrack'])$(id).onchange=()=>run(async()=>{const choices=filterCampaigns();if(choices.length)await load(choices[0].id);else{msg('No matching campaigns. Change the filters or create a campaign.');$('campaign').disabled=true}});
 const oldRender=render;
 render=function(quiet=false){
  oldRender(quiet);$('campaign').disabled=false;
  const apps=[...new Set(data.campaigns.map(c=>c.app).filter(Boolean))],value=$('usageApp').value;
  $('usageApp').replaceChildren(new Option('All apps',''));apps.forEach(app=>$('usageApp').add(new Option(app,app)));$('usageApp').value=value;
  // Direct campaign selection and newly created campaigns must remain visible.
  if(data.campaign&&(($('usageApp').value&&$('usageApp').value!==data.campaign.app)||($('usageTrack').value&&$('usageTrack').value!==data.campaign.track))){$('usageApp').value='';$('usageTrack').value=''}
  filterCampaigns();if(!quiet){$('campaignTrack').value=data.campaign?.track||'';$('monitorResult').hidden=true;$('monitorLink').value=''}
  for(const id of ['saveTrack','grantMonitor','revokeMonitor'])$(id).disabled=!data.campaign||data.usageVersion!==2;
  const today=data.testers.filter(t=>(t.activeSeconds?.[data.today]||0)>0),total=data.testers.reduce((sum,t)=>sum+(t.totalSeconds||0),0);
  $('usageTotals').textContent=data.usageVersion===2?today.length+' / '+data.testers.length+' active today · '+minutes(today.reduce((sum,t)=>sum+(t.activeSeconds?.[data.today]||0),0))+' today · '+minutes(total)+' across this campaign.':'Backend update required: install the supplied consolidated Code.gs and deploy a new version.';
  $('stats').replaceChildren();for(const [label,value]of [['Testers',data.testers.length],['Active today',today.length],['Minutes today',Math.floor(today.reduce((sum,t)=>sum+(t.activeSeconds?.[data.today]||0),0)/60)],['Minutes total',Math.floor(total/60)]]){const box=document.createElement('div');box.className='stat';const strong=document.createElement('strong');strong.textContent=value;box.append(strong,document.createTextNode(label));$('stats').append(box)}
 };
 const oldStatus=trackerStatus;
 trackerStatus=function(t,date,day,view,report,today){if(view==='usage'&&data?.usageVersion===2){const seconds=t.activeSeconds?.[date]||0;return seconds?{state:'done',label:Math.round(seconds)+' active seconds recorded',mark:minutes(seconds)}:date>today?{state:'future',label:'Upcoming',mark:'·'}:{state:'pending',label:'No usage recorded',mark:'—'}}return oldStatus(t,date,day,view,report,today)};
 const oldTracker=renderTracker;
 renderTracker=function(){oldTracker();if($('trackerView').value!=='usage'||data?.usageVersion!==2)return;
  $('usageSummary').hidden=false;$('usageSummary').textContent='Cells show estimated active minutes, paused when hidden or idle. Select a cell for sections and times. A dash means no record. Play Console confirms enrollment separately.';
  for(const id of ['missing','csv'])$(id).hidden=false;
  // Use receipt times, not merely the latest calendar date.
  document.querySelectorAll('#matrix .tester-email').forEach(el=>{const t=data.testers.find(t=>(t.email||t.name)===el.textContent);if(t?.lastUsed){const row=el.parentElement;const line=[...row.querySelectorAll('small')].find(x=>x.textContent.startsWith('Last active'));if(line)line.textContent='Last used '+new Date(t.lastUsed).toLocaleString('en-IN',{timeZone:'Asia/Kolkata'})+' IST · '+minutes(t.totalSeconds)+' total'}});
 };
 const oldDetail=trackerDetail;
 trackerDetail=function(t,date,day,view,state){oldDetail(t,date,day,view,state);if(view!=='usage'||data?.usageVersion!==2)return;const details=$('trackerDetails');details.replaceChildren();for(const [label,value]of [['Tester',t.email||t.name],['Date',date+' IST'],['Active time',Math.round(t.activeSeconds?.[date]||0)+' seconds'],['Sections',(t.usage?.[date]||[]).map(e=>e.feature+': '+Math.round(e.seconds)+'s · last '+new Date(e.lastAt).toLocaleTimeString('en-IN',{timeZone:'Asia/Kolkata'})).join('\n')||'No usage recorded']]){const dt=document.createElement('dt'),dd=document.createElement('dd');dt.textContent=label;dd.textContent=value;dd.style.whiteSpace='pre-line';details.append(dt,dd)}};
 const oldCsv=$('csv').onclick;
 $('csv').onclick=()=>{if($('trackerView').value!=='usage'||data?.usageVersion!==2)return oldCsv();const safe=v=>'"'+String(v??'').replace(/^[\s]*[=+@-]/,"'$&").replace(/"/g,'""')+'"';const rows=[['App','Testing type','Campaign','Tester','Email','Date IST','Active seconds','Sections','Last used UTC']];data.testers.forEach(t=>data.dates.forEach(date=>rows.push([data.campaign.app,data.campaign.track,data.campaign.name,t.name,t.email,date,t.activeSeconds?.[date]||0,(t.usage?.[date]||[]).map(e=>e.feature+': '+e.seconds+'s').join(' | '),t.lastUsed||''])));const url=URL.createObjectURL(new Blob([rows.map(r=>r.map(safe).join(',')).join('\r\n')],{type:'text/csv;charset=utf-8'}));const a=document.createElement('a');a.href=url;a.download='app-testing-usage.csv';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000)};
 $('trackerView').value='usage';if(data)render();
})();
