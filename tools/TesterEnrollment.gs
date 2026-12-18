/** Active tester roster and one-time email verification. Internal helpers only. */
function tuRoster_(id){const raw=tmProps_().getProperty('TU_ROSTER_'+id);return raw?JSON.parse(raw):[]}
function tuActive_(tester){return tuRoster_(tester[1]).includes(tester[0])}
function tuCandidates_(email,app,track){
 const today=tmToday_(),campaigns=tmCampaigns_().filter(c=>{const meta=tuMeta_(c);return tuMonitoringEnabled_(c)&&['internal','closed'].includes(meta.track)&&meta.app===app&&(!track||track==='any'||meta.track===track)&&tmDates_(c.start,c.days).includes(today)});
 return tmRows_('TM_Testers').filter(t=>t[3].toLowerCase()===email&&tuActive_(t)&&campaigns.some(c=>c.id===t[1]));
}
function tuSaveRoster_(p){
 return tmLock_(()=>{
  const c=tmCampaign_(p.id),emails=String(p.emails||'').trim().split(/[\s,;]+/).filter(Boolean).map(e=>e.toLowerCase());
  if(emails.length>200||emails.some(e=>!/^([^\s@]+)@[^\s@]+\.[^\s@]+$/.test(e)||e.length>150))throw Error('Paste up to 200 valid current tester emails.');
  const wanted=[...new Set(emails)],testers=tmRows_('TM_Testers').filter(t=>t[1]===c.id);
  if(wanted.some(email=>testers.filter(t=>t[3].toLowerCase()===email).length>1))throw Error('Duplicate tester emails exist in this campaign. Resolve them in the register first.');
  const ids=[];let added=0;
  for(const email of wanted){let t=testers.find(t=>t[3].toLowerCase()===email);if(!t){t=[tmId_(),c.id,email.split('@')[0],email,'no',tmId_(),''];tmAppend_('TM_Testers',t);added++}ids.push(t[0])}
  tmProps_().setProperty('TU_ROSTER_'+c.id,JSON.stringify(ids));SpreadsheetApp.flush();
  return {ok:true,result:{active:ids.length,added}};
 });
}
function tuOverview_(){
 const today=tmToday_(),testers=tmRows_('TM_Testers'),usage=tuRows_();
 return {ok:true,result:{today,monitoring:tuMonitoring_(),campaigns:tmCampaigns_().map(c=>{
  const ids=new Set(testers.filter(t=>t[1]===c.id&&tuActive_(t)).map(t=>t[0])),dates=new Set(tmDates_(c.start,c.days)),rows=usage.filter(r=>r[1]===c.id&&ids.has(r[0])&&dates.has(r[2]));
  const recent=rows.filter(r=>r[2]===today);
  return {id:c.id,name:c.name,...tuMeta_(c),currentTesters:ids.size,openedToday:new Set(recent.map(r=>r[0])).size,activeToday:new Set(recent.filter(r=>Number(r[5])>0).map(r=>r[0])).size,secondsToday:recent.reduce((n,r)=>n+(Number(r[5])||0),0),totalSeconds:rows.reduce((n,r)=>n+(Number(r[5])||0),0)};
 })}};
}
function tuOtpMail_(email,code){MailApp.sendEmail({to:email,subject:'SutarTech app testing verification code',body:'Your app testing verification code is '+code+'.\n\nIt expires in 10 minutes. Enter it only in the app where you requested it. This verifies your tester email; it does not confirm Google Play enrollment. If you did not request this code, ignore this message.'})}
function tuEnrollment_(p){
 try{
  const cache=CacheService.getScriptCache(),app=String(p.app||''),track=String(p.track||'any');
  if(!/^[a-z0-9-]{2,48}$/.test(app)||!['any','internal','closed'].includes(track))throw Error('Choose the app and testing type.');
  if(p.action==='usageEnrollRequest')return tmLock_(()=>{
   const email=String(p.email||'').trim().toLowerCase();
   if(p.consent!==true||email.length>150||!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email))throw Error('Enter your tester email and agree to usage sharing.');
   const rate='TU_RATE_'+st_hash_(app+'|'+email,'otp-rate'),last=Number(cache.get(rate)||0);
   if(Date.now()-last<60000)throw Error('Wait one minute before requesting another code.');
   cache.put(rate,String(Date.now()),60);
   const challenge=tmId_(),candidates=tuCandidates_(email,app,track);
   // Same response for registered and unregistered addresses; no public roster lookup.
   if(candidates.length){
    if(MailApp.getRemainingDailyQuota()<1)throw Error('Verification email is temporarily unavailable. Use your private tester app link or contact the coordinator.');
    const code=String(parseInt(Utilities.getUuid().replace(/-/g,'').slice(0,8),16)%1000000).padStart(6,'0');
    cache.put('TU_OTP_'+challenge,JSON.stringify({email,app,track,hash:st_hash_(code,challenge),expires:Date.now()+600000,attempts:0}),600);
    try{tuOtpMail_(email,code)}catch(e){cache.remove('TU_OTP_'+challenge);throw Error('Verification email could not be sent. Use your private app link or contact the coordinator.')}
   }
   return st_json_({ok:true,service:'usage',challenge,message:'If this email is selected for an active test, a code has been sent. Check your inbox and spam folder.'});
  });
  if(p.action==='usageEnrollVerify')return tmLock_(()=>{
   const challenge=String(p.challenge||'');if(!/^[a-f0-9]{64}$/.test(challenge))throw Error('Request a fresh verification code.');
   const key='TU_OTP_'+challenge,value=JSON.parse(cache.get(key)||'null');
   if(!value||value.expires<Date.now()||value.app!==app||value.attempts>=5)throw Error('Code invalid or expired. Check your current tester email or request a new code.');
   const failKey='TU_FAIL_'+st_hash_(app+'|'+value.email,'otp-fail');
   if(Number(cache.get(failKey)||0)>=5)throw Error('Too many incorrect codes. Wait 10 minutes before trying again.');
   value.attempts++;cache.put(key,JSON.stringify(value),Math.max(1,Math.ceil((value.expires-Date.now())/1000)));
   if(!/^\d{6}$/.test(String(p.code||''))||st_hash_(String(p.code),challenge)!==value.hash){cache.put(failKey,String(Number(cache.get(failKey)||0)+1),600);throw Error('Code invalid or expired.')}
   cache.remove(failKey);
   const candidates=tuCandidates_(value.email,app,value.track);if(!candidates.length){cache.remove(key);throw Error('Your current testing access has changed. Contact the coordinator.')}
   cache.remove(key);
   if(candidates.length===1)return tuEnrollmentResult_(candidates[0]);
   const proof=tmId_();cache.put('TU_CHOICE_'+proof,JSON.stringify({email:value.email,app,track:value.track}),300);
   return st_json_({ok:true,service:'usage',proof,campaigns:candidates.map(t=>{const c=tmCampaign_(t[1]);return {id:c.id,name:c.name,track:tuMeta_(c).track}})});
  });
  if(p.action==='usageEnrollChoose')return tmLock_(()=>{
   const proof=String(p.proof||'');if(!/^[a-f0-9]{64}$/.test(proof))throw Error('Verify your email again.');
   const key='TU_CHOICE_'+proof,value=JSON.parse(cache.get(key)||'null');
   if(!value||value.app!==app)throw Error('Verify your email again.');
   const tester=tuCandidates_(value.email,app,value.track).find(t=>t[1]===p.campaign);
   if(!tester)throw Error('Choose a current testing campaign.');cache.remove(key);return tuEnrollmentResult_(tester);
  });
  throw Error('Unknown enrollment action.');
 }catch(e){return st_json_({ok:false,service:'usage',error:String(e.message||'Verification unavailable.')})}
}
function tuEnrollmentResult_(tester){return st_json_({ok:true,service:'usage',token:tester[5],name:tester[2],campaign:tmCampaign_(tester[1]).name})}
