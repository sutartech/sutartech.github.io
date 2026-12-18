/** Usage tracking module for the combined SutarTech backend, v12.0.
 * Append once; wire usageStatus/usagePulse/usageManager in doPost and
 * usageOwner_ in the existing st_withOwner_ callback. See private full Code.gs.
 * Usage is an estimate from the consenting client, not Google Play enrollment.
 */
const TU_HEADERS=['tester','campaign','date','session','feature','seconds','firstAt','lastAt'];
function tuSheet_(){
 const book=tmBook_();let sheet=book.getSheetByName('TM_Usage');
 if(!sheet){sheet=book.insertSheet('TM_Usage');sheet.getRange(1,1,1,TU_HEADERS.length).setValues([TU_HEADERS]);sheet.setFrozenRows(1)}
 if(sheet.getRange(1,1,1,TU_HEADERS.length).getDisplayValues()[0].join('|')!==TU_HEADERS.join('|'))throw Error('TM_Usage columns conflict. Existing data retained.');
 return sheet;
}
function tuRows_(){const s=tmBook_().getSheetByName('TM_Usage');return s&&s.getLastRow()>1?s.getRange(2,1,s.getLastRow()-1,TU_HEADERS.length).getDisplayValues():[]}
function tuMeta_(c){const conf=dailyConfig_(c);return {app:conf?.app||'',url:conf?.url||'',track:tmProps_().getProperty('TU_TRACK_'+c.id)||'unspecified'}}
function tuReport_(report){
 report.usageVersion=2;report.activityVersion=2;report.monitoring=tuMonitoring_();
 report.campaigns=report.campaigns.map(c=>Object.assign(c,tuMeta_(c)));
 if(!report.campaign)return report;
 Object.assign(report.campaign,tuMeta_(report.campaign));
 const rows=tuRows_().filter(r=>r[1]===report.campaign.id),dates=new Set(report.dates);
 for(const t of report.testers){
  t.active=tuActive_([t.id,report.campaign.id]);t.openedDates={};t.activeSeconds={};t.lastUsed='';t.totalSeconds=0;
  const own=rows.filter(r=>r[0]===t.id&&dates.has(r[2]));
  // Existing section-selection evidence is retained separately.
  t.legacyUsage=t.usage||{};t.usage={};
  for(const r of own){
   t.openedDates[r[2]]=true;
   if(r[7]>t.lastUsed)t.lastUsed=r[7];
   const seconds=Math.max(0,Number(r[5])||0);if(!seconds)continue;
   t.activeSeconds[r[2]]=(t.activeSeconds[r[2]]||0)+seconds;t.totalSeconds+=seconds;
   if(r[7]>t.lastUsed)t.lastUsed=r[7];
   const entries=t.usage[r[2]]||(t.usage[r[2]]=[]),entry=entries.find(e=>e.feature===r[4]);
   if(entry){entry.seconds+=seconds;if(r[6]<entry.firstAt)entry.firstAt=r[6];if(r[7]>entry.lastAt)entry.lastAt=r[7]}
   else entries.push({feature:r[4],seconds,firstAt:r[6],lastAt:r[7],time:Utilities.formatDate(new Date(r[6]),TM_TZ,'HH:mm:ss')});
  }
 }
 return report;
}
function tuClient_(p){
 try{
  const tester=tmTester_(p.token);if(!tuActive_(tester))throw Error('You are not selected for the current test. Contact the coordinator.');
  const c=tmCampaign_(tester[1]),meta=tuMeta_(c),today=tmToday_();
  if(!['internal','closed'].includes(meta.track))throw Error('This is a private review register. Ask the coordinator to select you for Internal or Closed testing.');
  if(!meta.app||meta.app!==p.app)throw Error('Use your personal app link.');
  tuRequireMonitoring_(c);const open=tmDates_(c.start,c.days).includes(today);
  if(p.action==='usageStatus')return st_json_({ok:true,service:'usage',version:2,name:tester[2],campaign:c.name,track:meta.track,date:today,open});
  if(!open||p.date!==today)throw Error('Campaign dates changed. Reconnect testing.');
  if(p.consent!==true||!/^[a-zA-Z0-9_-]{16,80}$/.test(String(p.session||''))||!Array.isArray(p.entries)||p.entries.length<1||p.entries.length>20)throw Error('Invalid usage request.');
  const entries=p.entries,features=new Set();
  if(entries.some(e=>!e||!['app','overview','expenses','people','itinerary','photos','places','experiences','checklist','print','help','demo','other'].includes(e.feature)||features.has(e.feature)||!features.add(e.feature)||!Number.isInteger(e.seconds)||e.seconds<0||e.seconds>86400))throw Error('Invalid usage values.');
  return tmLock_(()=>{
   if(tmToday_()!==today)throw Error('Date changed. Reconnect testing.');
   if(!tuMonitoringEnabled_(c))throw Error('You are not selected while monitoring is off. Reconnect after the administrator activates this section.');
   const sheet=tuSheet_(),all=tuRows_(),now=new Date(),iso=now.toISOString();
   const own=all.filter(r=>r[0]===tester[0]&&r[1]===c.id&&r[2]===today&&r[3]===p.session);
   const first=own.length?own.reduce((a,r)=>r[6]<a?r[6]:a,own[0][6]):iso;
   const total=entries.reduce((sum,e)=>sum+e.seconds,0),oldTotal=own.reduce((sum,r)=>sum+(Number(r[5])||0),0);
   if(own.length&&Date.parse(first)<Number(tmProps_().getProperty('TU_EPOCH_'+meta.track)||0))throw Error('You are not selected for this old monitoring session. Reconnect testing.');
   if(!own.length&&total!==0)throw Error('Start a new usage session.');
   // Limit cumulative increments to the elapsed lifetime of this server session.
   const maxSeconds=Math.max(oldTotal,Math.floor((now.getTime()-Date.parse(first))/1000)+5);
   if(total>maxSeconds||total<oldTotal||own.some(r=>!entries.some(e=>e.feature===r[4]&&e.seconds>=Number(r[5]))))throw Error('Usage session out of sequence.');
   for(const e of entries){
    const index=all.findIndex(r=>r[0]===tester[0]&&r[1]===c.id&&r[2]===today&&r[3]===p.session&&r[4]===e.feature);
    const old=index>=0?all[index]:null;
    const row=[tester[0],c.id,today,p.session,e.feature,e.seconds,old?old[6]:iso,old&&Number(old[5])===e.seconds?old[7]:iso];
    sheet.getRange(index<0?sheet.getLastRow()+1:index+2,1,1,row.length).setNumberFormat('@').setValues([row]);
   }
   SpreadsheetApp.flush();return st_json_({ok:true,service:'usage',date:today,seconds:total});
  });
 }catch(e){return st_json_({ok:false,service:'usage',error:String(e.message||'Usage unavailable.')})}
}
function usageOwner_(req){
 const p=req.params||{},op=req.operation;
 if(op==='monitoringSet')return tuMonitoringSet_(p);
 if(op==='usageRoster')return tuSaveRoster_(p);
 if(op==='usageOverview')return tuOverview_();
 if(op==='create')return tmLock_(()=>{
  const name=tmText_(p.name,80),start=String(p.start||''),days=Number(p.days),track=String(p.track||'');
  if(!name||!tmValidDate_(start)||!['private-review','internal','closed'].includes(track)||!Number.isInteger(days)||days<(track==='closed'?14:1)||days>60)throw Error('Choose Private Review or Internal (1–60 days), or Closed (14–60 days), a name and start date.');
  const id=tmId_();tmAppend_('TM_Campaigns',[id,name,start,days]);tmProps_().setProperty('TU_TRACK_'+id,track);
  return {ok:true,result:{id}};
 });
 const c=tmCampaign_(p.id);
 if(op==='usageConfigure'){
  if(!['internal','closed'].includes(p.track))throw Error('Choose Internal or Closed testing.');
  const previous=tuMeta_(c).track;
  if(previous!=='unspecified'&&previous!==p.track&&tuRows_().some(r=>r[1]===c.id&&Number(r[5])>0))throw Error('Usage already recorded. Create a separate campaign for the other testing type.');
  if(p.track==='closed'&&c.days<14)throw Error('Use a campaign of at least 14 days for Closed testing.');
  tmProps_().setProperty('TU_TRACK_'+c.id,p.track);return {ok:true,result:true};
 }
 if(op==='usageGrant'){
  const token=tmId_(),hash=st_hash_(token,'usage-manager'),expires=Date.now()+30*86400000;
  tmProps_().setProperty('TU_MANAGER_'+c.id,JSON.stringify({hash,expires}));
  return {ok:true,result:{link:'https://sutartech.github.io/admin/testing/monitor.html#manager='+c.id+'.'+token,expires:new Date(expires).toISOString()}};
 }
 if(op==='usageRevoke'){tmProps_().deleteProperty('TU_MANAGER_'+c.id);return {ok:true,result:true}}
 throw Error('Unsupported usage action.');
}
function tuManager_(p){
 try{
  const c=tmCampaign_(p.id),grant=JSON.parse(tmProps_().getProperty('TU_MANAGER_'+c.id)||'null');
  if(!grant||grant.expires<Date.now()||!p.token||grant.hash!==st_hash_(String(p.token),'usage-manager'))throw Error('Monitor link expired or revoked. Ask the owner for a new link.');
  const report=tuReport_(testingApi('admin',{id:c.id,key:tmOwnerGrant_}));
  return st_json_({ok:true,service:'usageMonitor',campaign:report.campaign,dates:report.dates,today:report.today,testers:report.testers.filter(t=>t.active).map(t=>({id:t.id,name:t.name,email:t.email,openedDates:t.openedDates,activeSeconds:t.activeSeconds,totalSeconds:t.totalSeconds,lastUsed:t.lastUsed,usage:t.usage}))});
 }catch(e){return st_json_({ok:false,service:'usageMonitor',error:String(e.message||'Monitor unavailable.')})}
}
