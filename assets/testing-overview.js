/* Owner-only usage summary on the main admin page. */
(()=>{
 let sequence=0;
 async function refresh(){
  const card=document.getElementById('ownerTestingUsage');if(!card||!API.token())return;const token=API.token(),id=++sequence;card.textContent='Loading current tester usage…';
  try{const response=await API.call('testingOwner',{operation:'usageOverview',params:{}});if(id!==sequence||API.token()!==token||!card.isConnected)return;card.replaceChildren();const heading=document.createElement('h3');heading.textContent='Current app testing usage';card.append(heading);const table=document.createElement('table');table.style.width='100%';const head=table.createTHead().insertRow();for(const label of ['App / campaign','Type','Current testers','Opened today','Minutes today']){const th=document.createElement('th');th.textContent=label;head.append(th)}for(const c of response.result.campaigns.filter(c=>['internal','closed'].includes(c.track))){const row=table.createTBody().insertRow();for(const text of [c.name,c.track,c.currentTesters,c.openedToday,Math.floor(c.secondsToday/60)])row.insertCell().textContent=text}card.append(table);const link=document.createElement('a');link.href='/admin/testing/register.html';link.className='btn p';link.textContent='Select testers & view daily usage';card.append(link);if(!response.result.campaigns.some(c=>['internal','closed'].includes(c.track))){const p=document.createElement('p');p.textContent='Create a campaign in App Testing Manager to start.';card.append(p)}}catch(e){if(card.isConnected&&API.token()===token&&id===sequence){card.textContent='Testing usage unavailable. ';const link=document.createElement('a');link.href='/admin/testing/register.html';link.textContent='Open App Testing Manager';card.append(link)}}
 }
 new MutationObserver(()=>{const card=document.getElementById('ownerTestingUsage');if(card&&!card.dataset.loaded){card.dataset.loaded='1';refresh()}}).observe(document.getElementById('app')||document.body,{childList:true,subtree:true});
 const initial=document.getElementById('ownerTestingUsage');if(initial){initial.dataset.loaded='1';refresh()}
 setInterval(()=>{if(!document.hidden)refresh()},60000);
})();
