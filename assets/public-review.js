/* Review the current public draft without sending it to the server. */
(()=>{'use strict';
 const names={products:'Creations',notices:'Announcements',contacts:'Contact',homepage:'Homepage'};
 const parts=l=>{const a=String(l.label||'').split(' | ');return a.length===1?['General',a[0],'']:[a.shift(),a.shift(),a.join(' | ')]};
 const kind=l=>({'Public announcement':'notices','Public contact':'contacts','Homepage text':'homepage'}[parts(l)[0].trim()]||'products');
 const key=l=>JSON.stringify([l.label,l.url]);
 const normalized=p=>({...p,links:(p?.links||[]).map(l=>({label:l.label,url:l.url}))});
 function compare(before,after){
  const old=(before?.links||[]).map((entry,index)=>({entry,index,used:false})),fresh=(after.links||[]).map((entry,index)=>({entry,index,used:false})),changes=[];
  // Match unchanged entries first, including repeated entries, before pairing edits.
  for(const n of fresh){const o=old.find(o=>!o.used&&key(o.entry)===key(n.entry));if(o){o.used=n.used=true}}
  for(const n of fresh.filter(n=>!n.used)){const o=old.find(o=>!o.used&&kind(o.entry)===kind(n.entry)&&(o.entry.url===n.entry.url||parts(o.entry)[1]===parts(n.entry)[1]));if(o){o.used=n.used=true;changes.push({type:'Updated',before:o.entry,after:n.entry,index:n.index})}}
  for(const n of fresh.filter(n=>!n.used)){const o=old.find(o=>!o.used&&o.index===n.index&&kind(o.entry)===kind(n.entry));if(o){o.used=n.used=true;changes.push({type:'Updated',before:o.entry,after:n.entry,index:n.index})}}
  for(const n of fresh.filter(n=>!n.used))changes.push({type:'Added',after:n.entry,index:n.index});
  for(const o of old.filter(o=>!o.used))changes.push({type:'Removed',before:o.entry,index:o.index});
  const order=Object.keys(names).filter(k=>{const a=old.filter(o=>kind(o.entry)===k).map(o=>key(o.entry)),b=fresh.filter(n=>kind(n.entry)===k).map(n=>key(n.entry));return JSON.stringify(a)!==JSON.stringify(b)&&JSON.stringify([...a].sort())===JSON.stringify([...b].sort())});
  const settings=['profile','pages','channels'].filter(k=>JSON.stringify(before?.[k]||{})!==JSON.stringify(after[k]||{}));
  return {changes,order,settings,changed:JSON.stringify(normalized(before||{}))!==JSON.stringify(normalized(after))};
 }
 const el=(tag,text,cls)=>{const n=document.createElement(tag);if(text!==undefined)n.textContent=text;if(cls)n.className=cls;return n};
 function entry(l){const p=parts(l),box=el('div',undefined,'review-entry');box.append(el('strong',p[1]||'Untitled entry'));if(p[2])box.append(el('p',p[2]));if(kind(l)!=='homepage')box.append(el('p',l.url,'review-address'));return box}
 function pair(title,before,after){const box=el('div',undefined,'review-pair');if(before){const side=el('div');side.append(el('span','Before','review-label'),entry(before));box.append(side)}if(after){const side=el('div');side.append(el('span','After','review-label'),entry(after));box.append(side)}return box}
 const settingNames={profile:'Profile',pages:'Pages',channels:'Channels'},fieldNames={name:'Display name',location:'Location',headline:'Headline',bio:'About',phone:'Phone',theme:'Colour theme'};
 function settingText(key,value){if(key==='pages')return (value||[]).map(p=>[p.title||'Untitled page','Address: '+(p.path||'Home'),p.live?'Public':'Hidden',p.body||''].filter(Boolean).join('\n')).join('\n\n')||'No pages';if(key==='channels')return (value||[]).map(c=>[c.network,c.handle,c.followers?'Followers: '+c.followers:'',c.show?'Shown':'Hidden'].filter(Boolean).join(' · ')).join('\n')||'No channels';return Object.entries(value||{}).map(([k,v])=>(fieldNames[k]||k)+': '+(typeof v==='object'?JSON.stringify(v):String(v??''))).join('\n')||'No profile details'}
 function open(config){
  if(!config.valid())return;if(document.getElementById('publicReviewDialog'))return;
  const diff=compare(config.before,config.after),dialog=el('dialog',undefined,'public-review');dialog.id='publicReviewDialog';dialog.setAttribute('aria-labelledby','publicReviewTitle');
  const head=el('div',undefined,'review-header'),intro=el('div'),h=el('h2','Review public changes');h.id='publicReviewTitle';intro.append(h,el('p','Check this draft before applying it to your public website.'));const close=el('button','Keep editing','btn');close.type='button';close.onclick=()=>dialog.close();head.append(intro,close);dialog.append(head);
  const counts=el('div',undefined,'review-counts');for(const k of Object.keys(names)){const cell=el('div');cell.append(el('strong',String(config.after.links.filter(l=>kind(l)===k).length)),el('span',names[k]));counts.append(cell)}dialog.append(counts);
  const issueBox=el('section',undefined,'review-issues');if(config.issues.length){issueBox.setAttribute('aria-labelledby','reviewIssuesTitle');const title=el('h3','Fix '+config.issues.length+' formatting issue'+(config.issues.length===1?'':'s'));title.id='reviewIssuesTitle';issueBox.append(title);for(const issue of config.issues){const b=el('button',issue.message,'review-fix');b.type='button';b.onclick=()=>{if(!config.valid()){status.textContent='The draft changed. Close this review and open it again.';return}dialog.close();config.locate(issue)};issueBox.append(b)}dialog.append(issueBox)}
  const summary=el('p',diff.changed?'These changes are waiting to be published.':'No content changes. This draft matches the saved version.','review-summary');dialog.append(summary);
  const currentFeatured=config.after.links.find(l=>kind(l)==='products');if(currentFeatured)dialog.append(el('p','Featured creation after publication: '+(parts(currentFeatured)[1]||'Untitled'),'review-featured'));
  if(diff.changes.length){const list=el('div',undefined,'review-changes');for(const change of diff.changes){const card=el('section',undefined,'review-change'),section=kind(change.after||change.before);card.append(el('h3',change.type+' · '+names[section]));card.dataset.changeType=change.type.toLowerCase();card.append(pair('',change.before,change.after));list.append(card)}dialog.append(list)}
  for(const k of diff.order)dialog.append(el('p','Display order changed · '+names[k],'review-order'));
  for(const k of diff.settings){const card=el('details',undefined,'review-setting'),label=el('summary',settingNames[k]+' settings changed'),body=el('div',undefined,'review-pair');for(const [title,value] of [['Before',config.before?.[k]],['After',config.after[k]]]){const c=el('div');c.append(el('span',title,'review-label'),el('p',settingText(k,value),'review-setting-text'));body.append(c)}card.append(label,body);dialog.append(card)}
  const footer=el('div',undefined,'review-footer'),status=el('p',undefined,'review-status');status.setAttribute('role','status');const publish=el('button','Publish now','btn p');publish.type='button';publish.id='confirmPublicPublish';publish.disabled=!!config.issues.length||!diff.changed;
  publish.onclick=()=>{if(!config.valid()){publish.disabled=true;status.textContent='The draft changed. Close this review and open it again.';return}publish.disabled=true;dialog.close();config.publish()};footer.append(status,publish);dialog.append(footer);dialog.addEventListener('close',()=>dialog.remove());document.body.append(dialog);dialog.showModal();close.focus();
 }
 window.STPublicReview={open,compare};
})();
