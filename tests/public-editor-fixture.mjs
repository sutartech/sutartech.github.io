// Synthetic owner data. No requests reach the actual service.
export async function openPublicEditor(page,handleSave){
 const writes=[];let catalogue={slug:'innovations',profile:{name:'Public catalogue',theme:'cream'},pages:[],channels:[],visits:0,links:[{label:'Tools | First App | Original first description',url:'https://example.com/first',taps:0},{label:'Tools | Second App | Original second description',url:'https://example.com/second',taps:0},{label:'Public announcement | Original notice | Original notice description',url:'https://example.com/news',taps:0}]};
 await page.addInitScript(()=>{sessionStorage.setItem('st_token','synthetic-owner-token');sessionStorage.setItem('st_me',JSON.stringify({slug:'owner',userId:'owner',role:'owner',name:'Synthetic owner'}))});
 await page.route('https://script.google.com/**',async route=>{
  let p={};try{p=JSON.parse(route.request().postData()||'{}')}catch{}
  let response={ok:true,page:{slug:'owner',profile:{name:'Owner',theme:'cream'},pages:[],links:[],channels:[]}};
  if(p.action==='listMembers')response={ok:true,members:[{slug:'innovations',name:'Public catalogue',userId:'innovations',visits:0,pages:0,channels:0,status:'active'}]};
  if(p.action==='adminPage')response={ok:true,page:catalogue};
  if(p.action==='testingOwner')response={ok:true,result:{monitoring:{'private-review':false,internal:false,closed:false},campaigns:[]}};
  if(p.action==='adminSave'){
   writes.push(structuredClone(p));response=handleSave?await handleSave(p,structuredClone(catalogue)):{ok:true,page:{...catalogue,...p.patch}};
   if(response.ok&&response.page)catalogue=structuredClone(response.page);
  }
  await route.fulfill({json:response,headers:{'access-control-allow-origin':'*'}});
 });
 await page.goto('http://127.0.0.1:4173/admin/');await page.getByRole('button',{name:'Manage public content',exact:true}).click();
 return {writes};
}
