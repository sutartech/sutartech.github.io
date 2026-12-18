/* Three clear work areas over the existing testing records. No data migration. */
(()=>{
 'use strict';
 const definitions={
  'private-review':{title:'Private Review',description:'Saved reviewers, private feedback and review schedules.',action:'Open private reviews',icon:'✉'},
  internal:{title:'Internal Testing',description:'Choose internal testers and monitor their app usage.',action:'Manage internal testing',icon:'✓'},
  closed:{title:'Closed Testing',description:'Choose closed testers and monitor their app usage.',action:'Manage closed testing',icon:'▦'}
 };
 const admin=$('admin'),workspace=document.createElement('div');workspace.id='testingWorkspace';
 while(admin.firstChild)workspace.append(admin.firstChild);
 admin.append(workspace);
 const nav=document.createElement('div');nav.className='section-nav';
 nav.innerHTML='<a href="/admin/">← Main admin</a><div id="sectionActions"></div>';
 const actions=nav.querySelector('#sectionActions');actions.append($('refresh'),$('logout'));
 const hub=document.createElement('section');hub.id='testingSections';
 hub.innerHTML='<div class="section-intro"><h2>Choose what to manage</h2><p>Reviews, internal testing and closed testing each have their own space.</p></div><div class="testing-section-cards"></div><details id="unassignedCampaigns" class="campaign-assignment" hidden><summary id="assignmentSummary"></summary><p>Choose the testing type for an existing campaign. Its records and tester selections stay with it.</p><div id="assignmentRows"></div></details>';
 const cards=hub.querySelector('.testing-section-cards');
 for(const [id,section]of Object.entries(definitions)){
  const link=document.createElement('a');link.href='?section='+id;link.className='testing-section-card '+id;link.dataset.testingSection=id;
  const icon=document.createElement('span');icon.className='section-icon';icon.setAttribute('aria-hidden','true');icon.textContent=section.icon;
  const title=document.createElement('h3');title.textContent=section.title;
  const description=document.createElement('p');description.textContent=section.description;
  const count=document.createElement('small');count.dataset.sectionCount=id;
  const action=document.createElement('strong');action.textContent=section.action+' →';link.append(icon,title,description,count,action);cards.append(link);
 }
 const heading=document.createElement('div');heading.id='testingSectionHeading';heading.hidden=true;
 heading.innerHTML='<a id="backToTestingSections" href="register.html">← All three sections</a><h2 id="testingSectionTitle"></h2><p id="testingSectionDescription"></p>';
 const tabs=document.createElement('nav');tabs.id='testingSectionTabs';tabs.className='testing-section-tabs';tabs.setAttribute('aria-label','Testing sections');tabs.hidden=true;
 for(const [id,section]of Object.entries(definitions)){const link=document.createElement('a');link.href='?section='+id;link.dataset.testingMode=id;link.textContent=section.title;link.onclick=e=>{e.preventDefault();run(()=>enter(id))};tabs.append(link)}
 const empty=document.createElement('div');empty.id='testingSectionEmpty';empty.className='card';empty.hidden=true;
 const monitoring=document.createElement('section');monitoring.id='testingMonitoring';admin.append(nav,monitoring,hub,tabs,heading,empty,workspace);
 const blocks={toolbar:$('campaign').closest('.row'),progress:$('matrix').closest('.card'),add:$('addForm').closest('.card'),create:$('newForm').closest('.card'),feedback:$('feedbackTable').closest('.card'),reminders:$('settingsForm').closest('.card')};
 $('lastSync').after($('stats'));$('currentTesters').after(blocks.add);blocks.progress.after($('usageControls'));
 const addReviewer=button('Add reviewer',()=>{reviewAdding=!reviewAdding;apply();if(reviewAdding)$('name').focus()});addReviewer.id='addReviewerButton';addReviewer.setAttribute('aria-controls','addReviewerForm');blocks.add.id='addReviewerForm';$('currentTesters').querySelector('.people-actions').append(addReviewer);
 blocks.progress.id='testingProgress';blocks.create.id='createTestingCampaign';
 blocks.toolbar.classList.add('section-campaign-picker');
 const newCampaign=button('New campaign',()=>{creating=true;apply();$('appName').focus()});newCampaign.id='newTestingCampaign';newCampaign.setAttribute('aria-controls',blocks.create.id);blocks.toolbar.append(newCampaign);
 const createHelp=document.createElement('p');createHelp.className='muted';blocks.create.querySelector('h2').after(createHelp);
 const cancelCreate=button('Cancel',()=>{creating=false;apply()});cancelCreate.id='cancelTestingCampaign';$('newForm').append(cancelCreate);
 blocks.toolbar.after(blocks.create);
 $('newTrack').add(new Option('Private Review','private-review'));
 $('trackerView').closest('label').hidden=true;
 $('usageControls').querySelector('h2').textContent='Usage summary';
 $('reviewAdmin').querySelector('h2').textContent='Private review schedule';
 blocks.add.querySelector('h2').textContent='Add reviewer';
 blocks.add.querySelector('button').textContent='Add reviewer';blocks.add.querySelector('p').textContent='The reviewer and their private feedback link belong to this campaign.';
 blocks.feedback.querySelector('h2').textContent='Other saved feedback';
 $('appTools').querySelector('h2').textContent='App connection';
 $('appTools').querySelector('p').textContent='Selected testers verify their email once in the app. Later openings and active time are recorded automatically.';
 $('bulk').hidden=true;
 const originalRender=render;
 const stored=new URLSearchParams(location.search).get('section');let mode=definitions[stored]?stored:'',epoch=0;
 let campaigns=[],adapting=false,creating=false,reviewAdding=false;
 const busy=document.createElement('span');busy.id='testingBusy';busy.className='testing-busy';busy.hidden=true;busy.textContent='Working…';busy.setAttribute('role','status');actions.prepend(busy);
 const beforeRun=run;let pending=0;run=async function(fn){pending++;busy.hidden=false;workspace.setAttribute('aria-busy','true');try{return await beforeRun(fn)}finally{pending--;if(!pending){busy.hidden=true;workspace.setAttribute('aria-busy','false')}}};
 const names={'private-review':'MyTrip – Private Review',internal:'MyTrip – Internal Testing',closed:'MyTrip – Closed Testing'};
 const days={'private-review':14,internal:7,closed:14};
 const isPrivate=c=>c&&!['internal','closed'].includes(c.track);
 function eligible(list){return !mode?list:list.filter(c=>mode==='private-review'?isPrivate(c):c.track===mode)}
 function currentMatches(){return !mode||(mode==='private-review'?isPrivate(data?.campaign):data?.campaign?.track===mode)}
 function viewSettings(){
  $('trackerView').value=mode==='private-review'?'reviews':'usage';
  $('usageTrack').value=mode==='internal'||mode==='closed'?mode:'';
  $('usageApp').value='';
  if(mode){$('newTrack').value=mode;$('days').min=mode==='closed'?14:1}
 }
 function show(block,visible){block.hidden=!visible}
 function summaries(){
  for(const [id]of Object.entries(definitions)){const count=hub.querySelector('[data-section-count="'+id+'"]'),total=campaigns.filter(c=>id==='private-review'?isPrivate(c):c.track===id).length;count.textContent=total+(total===1?' campaign':' campaigns')}
  const unassigned=[]; // Legacy review registers remain in Private Review; new test campaigns are separate.
  $('unassignedCampaigns').hidden=!unassigned.length;$('assignmentSummary').textContent='Assign existing campaigns ('+unassigned.length+')';
  const rows=$('assignmentRows');rows.replaceChildren();
  for(const c of unassigned){const row=document.createElement('form');row.className='assignment-row';const title=document.createElement('span');title.textContent=c.name;const select=document.createElement('select');select.setAttribute('aria-label','Testing type for '+c.name);select.add(new Option('Choose testing type',''));select.add(new Option('Internal Testing','internal'));select.add(new Option('Closed Testing','closed'));select.required=true;const save=document.createElement('button');save.textContent='Save type';row.append(title,select,save);row.onsubmit=e=>{e.preventDefault();run(async()=>{await rpc('usageConfigure',{id:c.id,track:select.value});await load();msg('Campaign assigned. Open its testing card.')})};rows.append(row)}
 }
 function apply(){
  document.body.dataset.testingSection=mode||'home';
  renderTestingMonitoring(monitoring,data?.monitoring,async(section,enabled)=>{await rpc('monitoringSet',{section,enabled});await load(data?.campaign?.id);msg('Monitoring '+(enabled?'on':'off')+' for '+definitions[section].title+'.')});
  show(hub,!mode);show(tabs,!!mode);show(heading,!!mode);show(workspace,!!mode);summaries();
  for(const link of tabs.querySelectorAll('a')){if(link.dataset.testingMode===mode)link.setAttribute('aria-current','page');else link.removeAttribute('aria-current')}
  if(!mode){empty.hidden=true;return}
  $('testingSectionTitle').textContent=definitions[mode].title;$('testingSectionDescription').textContent=definitions[mode].description;
  const available=eligible(campaigns),selected=currentMatches()&&available.some(c=>c.id===data?.campaign?.id),privateReview=mode==='private-review';
  const select=$('campaign');select.replaceChildren();for(const c of available)select.add(new Option(c.name+' · '+c.start,c.id));
  if(selected)select.value=data.campaign.id;else select.add(new Option(privateReview?'No campaigns available':'No '+mode+' campaign yet',''),0);
  select.disabled=!available.length;
  const label=blocks.toolbar.querySelector('label');label.firstChild.textContent=privateReview?'Review campaign':'Testing campaign';
  const shortName=privateReview?'Private Review':mode==='internal'?'Internal':'Closed';
  newCampaign.textContent='New '+shortName+' campaign';newCampaign.setAttribute('aria-expanded',String(creating||!selected));
  show($('stats'),selected);show($('lastSync'),selected);show(blocks.progress,selected);
  show($('usageControls'),!privateReview&&selected);show($('currentTesters'),selected);show(addReviewer,privateReview);addReviewer.setAttribute('aria-expanded',String(reviewAdding));
  show($('appTools'),!privateReview&&selected);show($('reviewAdmin'),privateReview&&selected);
  show(blocks.add,privateReview&&selected&&reviewAdding);show(blocks.create,creating||!selected);show(cancelCreate,selected);
  show(blocks.feedback,false);show(blocks.reminders,false);show($('unmatched'),false);
  show($('missing'),!privateReview&&selected);show($('csv'),!privateReview&&selected);show($('shuffle'),!privateReview&&selected);
  $('showInactive').closest('label').hidden=privateReview;
  $('newTrack').closest('label').hidden=true;
  blocks.create.querySelector('h2').textContent='Create '+shortName+' campaign';
  createHelp.textContent=privateReview?'Keep reviewers and feedback in this section. App usage is managed in Internal Testing and Closed Testing.':'This creates a separate '+mode+' campaign. Choose its testers after creating it; reviewers and other testing campaigns are not copied.';
  $('newForm').querySelector('button').textContent='Create '+shortName+' campaign';
  const progressTitle=blocks.progress.querySelector('h2');progressTitle.textContent=privateReview?'Private reviews by tester':'Daily app usage by tester';
  const explanation=$('period').nextElementSibling;explanation.textContent=privateReview?'Select a review day to read its feedback.':'Select a day to see app openings, active time and sections used.';
  if(privateReview&&selected){
   $('stats').replaceChildren();const reviews=data.reviews;
   for(const [title,value]of [['Reviews received',reviews?.rows.length||0],['Reviews pending',reviews?.pending||0],['Average rating',reviews?.average==null?'—':reviews.average.toFixed(1)+' / 5']]){const box=document.createElement('div');box.className='stat';const strong=document.createElement('strong');strong.textContent=value;box.append(strong,document.createTextNode(title));$('stats').append(box)}
   $('trackerCount').textContent=data.testers.length+' reviewers · select a scheduled day for feedback.';
  }
  empty.hidden=selected;
  empty.replaceChildren();if(!selected){const p=document.createElement('p');p.textContent='No '+shortName+' campaign yet. Create one below. Each section keeps its own people and records.';empty.append(p)}
 }
 load=async function(id){
  const request=++epoch,requestedMode=mode;
  let fresh=await rpc('admin',{key,id:id||$('campaign').value||undefined});
  if(request!==epoch||mode!==requestedMode)return;
  const available=eligible(fresh.campaigns),wanted=available.find(c=>c.id===id)||available.find(c=>c.id===$('campaign').value)||available.find(c=>c.id===fresh.campaign?.id)||available[0];
  if(mode&&wanted&&fresh.campaign?.id!==wanted.id){fresh=await rpc('admin',{key,id:wanted.id});if(request!==epoch||mode!==requestedMode)return}
  if(fresh.campaign?.id!==data?.campaign?.id){reviewAdding=false;$('emails').value='';trackerStart=0;$('testerSearch').value='';$('trackerPending').checked=false}
  data=fresh;campaigns=fresh.campaigns;$('login').hidden=true;admin.hidden=false;viewSettings();render();
 };
 render=function(quiet=false){const start=creating?$('start').value:'';viewSettings();originalRender(quiet);if(start)$('start').value=start;campaigns=data?.campaigns||campaigns;apply();if(mode&&!currentMatches()&&eligible(campaigns).length&&!adapting){adapting=true;Promise.resolve().then(()=>run(()=>load())).finally(()=>{adapting=false})}};
 $('newForm').onsubmit=e=>{e.preventDefault();run(async()=>{const r=await rpc('create',{name:$('appName').value,start:$('start').value,days:Number($('days').value),track:mode});creating=false;await load(r.id);msg(definitions[mode].title+' campaign created. '+(mode==='private-review'?'Add your reviewers below.':'Add and select testers below.'))})};
 async function enter(next,push=true){
  if(mode){names[mode]=$('appName').value;days[mode]=Number($('days').value)}
  mode=definitions[next]?next:'';creating=false;reviewAdding=false;++epoch;if(data)data=Object.assign({},data);
  if(push){const url=new URL(location.href);mode?url.searchParams.set('section',mode):url.searchParams.delete('section');history.pushState(null,'',url.pathname+url.search)}
  if(mode){$('appName').value=names[mode];$('days').value=days[mode]}
  viewSettings();apply();if(!mode){$('backToTestingSections').blur();return}
  await load()
  $('testingSectionTitle').scrollIntoView?.({block:'nearest'});
 }
 for(const link of hub.querySelectorAll('[data-testing-section]'))link.onclick=e=>{e.preventDefault();run(()=>enter(link.dataset.testingSection))};
 $('backToTestingSections').onclick=e=>{e.preventDefault();run(()=>enter(''))};
 window.addEventListener('popstate',()=>{const next=new URLSearchParams(location.search).get('section');run(()=>enter(next,false))});
 // Never move existing records or update a testing type merely by opening a card.
 if(mode){$('appName').value=names[mode];$('days').value=days[mode]}
 viewSettings();if(data){campaigns=data.campaigns;render();if(mode&&!currentMatches())run(()=>load())}else apply();
})();
