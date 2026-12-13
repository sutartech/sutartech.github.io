import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createContext,runInContext} from 'node:vm';
const source=readFileSync('assets/testing-launcher.js','utf8');
const base='https://script.google.com/macros/s/FIXTURE_BACKEND/exec',key='st_testing_deployment_v1';
const settle=async()=>{for(let i=0;i<8;i++)await new Promise(r=>setImmediate(r))};
function environment({saved=base,response={ok:true,service:'sutartechTestingManager',version:'11.2'},role='owner',fetcher}={}){
 const elements=new Map();const el=id=>{if(!elements.has(id))elements.set(id,{hidden:['panel','open'].includes(id),disabled:false,value:'',textContent:'',attributes:{},handlers:{},addEventListener(n,f){this.handlers[n]=f},removeAttribute(n){delete this[n];delete this.attributes[n]},append(){}});return elements.get(id)};
 const storage=new Map(saved?[[key,saved]]:[]),calls=[];let token='fixture-owner-token';
 const api={token:()=>token,me:()=>({role}),URL:base,call:async action=>{assert.equal(action,'listMembers');return {ok:true,members:[]}}};
 const fetch=async(url,options)=>{calls.push({url,options});return fetcher?fetcher(url,options):{ok:true,text:async()=>JSON.stringify(response)}};
 const context=createContext({document:{getElementById:el,createElement:()=>({})},API:api,URL,AbortController,setTimeout,clearTimeout,fetch,localStorage:{getItem:k=>storage.get(k)||null,setItem:(k,v)=>storage.set(k,v)}});
 runInContext(source,context);return {el,storage,calls,api,setToken:v=>token=v};
}
let e=environment({response:{ok:false,error:'slug required'}});await settle();assert.equal(e.el('open').hidden,true);assert.match(e.el('state').textContent,/member backend without the Testing Manager/);assert.equal(e.storage.get(key),base);
e=environment();await settle();assert.equal(e.el('open').hidden,false);assert.equal(e.el('open').href,base+'?app=testing');assert.match(e.calls[0].url,/\?health=testingManager$/);assert(!('body'in e.calls[0].options),'Health check must not send owner credentials');
e=environment({response:{ok:true,service:'mytripFeedback'}});await settle();assert.equal(e.el('open').hidden,true);assert.match(e.el('state').textContent,/different service/);
e=environment({saved:'https://script.googleusercontent.com/macros/echo?user_content_key=temporary'});await settle();assert.equal(e.calls.length,0);assert.equal(e.el('open').hidden,true);assert.match(e.el('state').textContent,/permanent/);
e=environment({saved:base+'?app=testing'});await settle();assert.equal(e.el('open').href,base+'?app=testing');assert.equal(e.el('url').value,base);
e=environment({saved:base+'?token=must-not-send'});await settle();assert.equal(e.calls.length,0);
e=environment({role:'member'});await settle();assert.equal(e.el('panel').hidden,true);assert.equal(e.calls.length,0);
let resolveResponse;e=environment({fetcher:()=>new Promise(r=>resolveResponse=r)});await settle();e.el('url').value='https://script.google.com/macros/s/OTHER_FIXTURE/exec';e.el('url').handlers.input();resolveResponse({ok:true,text:async()=>JSON.stringify({ok:true,service:'sutartechTestingManager'})});await settle();assert.equal(e.el('open').hidden,true,'Stale checks must not enable a changed URL');
e=environment();await settle();e.setToken('different-session');let prevented=false;e.el('open').handlers.click({preventDefault(){prevented=true}});assert(prevented);assert.equal(e.el('open').hidden,true);
e=environment({fetcher:async()=>{throw new TypeError('network unavailable')}});await settle();assert.equal(e.el('open').hidden,true);assert.equal(e.storage.get(key),base);
console.log('PASS: launcher service verification, explicit testing route, safe URL handling, owner gate, stale-response rejection and saved-URL preservation.');
e=environment({response:{ok:true,service:'sutartechTestingManager',ownerRegister:true}});await settle();
assert.equal(e.el('open').href,'/admin/testing/register.html');
assert.equal(e.el('open').target,'_self');
