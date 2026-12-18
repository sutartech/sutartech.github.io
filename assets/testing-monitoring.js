/* Shared owner-only controls. No tester tokens or enrollment changes. */
window.renderTestingMonitoring=(container,states,save)=>{
 const names={'private-review':'Private Review',internal:'Internal Testing',closed:'Closed Testing'};
 container.replaceChildren();container.className='card monitoring-controls';
 const title=document.createElement('h3');title.textContent='Monitoring controls';
 const note=document.createElement('p');note.textContent='Choose which sections accept new records. Off keeps saved history. Your choice applies to every campaign in that section.';
 const choices=document.createElement('div');choices.className='monitoring-choices';
 const status=document.createElement('p');status.setAttribute('role','status');status.className='monitoring-status';
 for(const [id,name]of Object.entries(names)){
  const label=document.createElement('div');label.className='monitoring-choice';
  const text=document.createElement('strong');text.textContent=name;
  const button=document.createElement('button'),enabled=states?.[id]===true;button.type='button';button.className='monitoring-toggle '+(enabled?'on':'off');button.setAttribute('role','switch');button.setAttribute('aria-label',name+' monitoring');button.setAttribute('aria-checked',String(enabled));button.textContent=enabled?'On':'Off';button.disabled=!states;
  button.onclick=async()=>{button.disabled=true;status.textContent='Saving…';try{await save(id,!enabled);if(status.isConnected)status.textContent='Monitoring '+(!enabled?'on':'off')+'.'}catch(e){status.textContent=e.message||'Could not save. Try again.'}finally{if(button.isConnected)button.disabled=false}};
  label.append(text,button);choices.append(label);
 }
 container.append(title,note,choices,status);
};
