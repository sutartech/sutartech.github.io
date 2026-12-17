/** Run once in the existing project after V12.2 is saved. Safe to run again.
 * Retains the 13 December review register and creates two empty usage campaigns.
 * No testers are enrolled, copied, emailed or deleted by this setup.
 */
function setupSeparateTestingSections(){
 return tmLock_(()=>{
  const props=tmProps_(),all=tmCampaigns_(),saved=props.getProperty('TU_PRIVATE_REVIEW_REGISTER');
  const matches=all.filter(c=>saved?c.id===saved:c.start==='2026-12-13'&&c.name.replace(/[–—]/g,'-').trim()==='MyTrip - Closed Testing');
  if(matches.length!==1)throw Error('Expected exactly one existing 13 December MyTrip review register. No setup changes made.');
  const review=matches[0],rows=tmRows_('TM_Campaigns'),rowIndex=rows.findIndex(r=>r[0]===review.id);
  if(rowIndex<0)throw Error('Review register could not be located. No setup changes made.');
  for(const track of ['internal','closed']){
   const id=props.getProperty('TU_SECTION_CAMPAIGN_'+track);
   if(id&&!all.some(c=>c.id===id&&c.id!==review.id&&tuMeta_(c).track===track))throw Error('A saved testing campaign has changed. No setup changes made.');
  }
  if(!props.getProperty('TU_ORIGINAL_NAME_'+review.id))props.setProperty('TU_ORIGINAL_NAME_'+review.id,review.name);
  tmSheet_('TM_Campaigns').getRange(rowIndex+2,2).setNumberFormat('@').setValue('MyTrip – Private Review');
  props.setProperty('TU_TRACK_'+review.id,'private-review');props.setProperty('TU_PRIVATE_REVIEW_REGISTER',review.id);
  const result={privateReview:{id:review.id,name:'MyTrip – Private Review'}};
  for(const track of ['internal','closed']){
   let id=props.getProperty('TU_SECTION_CAMPAIGN_'+track);
   const name='MyTrip – '+(track==='internal'?'Internal':'Closed')+' Testing';
   if(!id){id=tmId_();tmAppend_('TM_Campaigns',[id,name,track==='internal'?tmToday_():review.start,track==='internal'?7:Math.max(14,review.days)]);props.setProperty('TU_TRACK_'+id,track);props.setProperty('DAILY_APP_'+id,JSON.stringify({app:'mytrip',url:'https://sutartech.github.io/MyTrip/'}));props.setProperty('TU_SECTION_CAMPAIGN_'+track,id)}
   result[track]={id,name};
  }
  SpreadsheetApp.flush();Logger.log(JSON.stringify(result));return result;
 });
}
