import {readFileSync,readdirSync,statSync,existsSync} from 'node:fs';
import {join,resolve,dirname} from 'node:path';
import {Script} from 'node:vm';
import assert from 'node:assert/strict';
const root=process.cwd(), required=['in/product/index.html','assets/product-page.js','assets/product-links.js','assets/product-page.css','index.html','admin/index.html','in/index.html','workspace/index.html','404.html','assets/api.js','assets/common.js','assets/workspace.js','assets/workspace.css'];
for(const path of required)assert(existsSync(join(root,path)),'Missing '+path);
function walk(dir){return readdirSync(dir).flatMap(name=>{if(name.startsWith('.')||name==='node_modules')return [];const p=join(dir,name);return statSync(p).isDirectory()?walk(p):[p]})}
let scripts=0,pages=0,links=0;
for(const path of walk(root)){
 if(path.endsWith('.js')){new Script(readFileSync(path,'utf8'),{filename:path});scripts++}
 if(!path.endsWith('.html'))continue;
 const html=readFileSync(path,'utf8');pages++;
 assert(/<html\b[^>]*\blang=/i.test(html),path+' lacks language');
 assert(/<meta\b[^>]*name=["']viewport["']/i.test(html),path+' lacks viewport');
 assert(/<title>[^<]+<\/title>/i.test(html),path+' lacks title');
 for(const match of html.matchAll(/<script\b[^>]*>([\s\S]*?)<\/script>/gi)){if(match[1].trim()){new Script(match[1],{filename:path});scripts++}}
 const markup=html.replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi,m=>m.slice(0,m.indexOf('>')+1));
 for(const m of markup.matchAll(/\b(?:src|href)=["']([^"']+)["']/gi)){
 const url=m[1];if(!url.startsWith('/')||url.startsWith('//')||url.includes("'")||url.includes('+'))continue;
 if(/^\/(MyTrip)(\/|$)/i.test(url))continue;
 const target=resolve(root,'.'+url.split(/[?#]/)[0]);assert(target===root||target.startsWith(root+'/'),'Invalid path '+url);
 assert(existsSync(target),path+' missing local target '+url);links++;
 }
}
for(const p of ['admin/index.html','workspace/index.html'])assert(/name=["']robots["'][^>]*noindex/.test(readFileSync(join(root,p),'utf8')),p+' must not be indexed');
assert(!/name=["']robots["'][^>]*noindex/.test(readFileSync(join(root,'index.html'),'utf8')),'Public homepage must be indexable');
const publicCode=readFileSync(join(root,'in/index.html'),'utf8');
assert(publicCode.includes("API.publicPage('innovations')"),'Public catalogue must use dedicated public account');
assert(!publicCode.includes('API.call('),'Public showcase must not call authenticated methods');
assert(!publicCode.includes('st_vault_v1_'),'Public showcase must not reference private vault');
const ws=readFileSync(join(root,'assets/workspace.js'),'utf8');
assert(ws.includes('AES-GCM')&&ws.includes('PBKDF2'),'Workspace encryption primitives missing');
assert(ws.includes("API.call('getPage',{})"),'Workspace session verification missing');
console.log('PASS: '+pages+' HTML pages, '+scripts+' script syntax checks, '+links+' local references; privacy boundary assertions passed.');

const media=JSON.parse(readFileSync(join(root,'in/media/catalogue.json'),'utf8'));assert(media.version===1&&Array.isArray(media.products),'Invalid media manifest');for(const product of media.products){const u=new URL(product.url);assert(u.protocol==='https:'&&!u.username&&!u.password,'Invalid public product URL');assert(Array.isArray(product.screenshots)&&product.screenshots.length<=6,'Invalid screenshot list');for(const shot of product.screenshots){assert(/^\/in\/media\/[a-z0-9][a-z0-9_-]*\.(?:png|jpe?g|webp|avif)$/i.test(shot.src),'Only approved repository-local raster screenshots');assert(typeof shot.alt==='string'&&shot.alt.trim(),'Screenshot alt text required');assert(Number.isInteger(shot.width)&&Number.isInteger(shot.height)&&shot.width>0&&shot.height>0&&shot.width<=4096&&shot.height<=4096,'Invalid screenshot dimensions');assert(existsSync(join(root,shot.src.slice(1))),'Missing screenshot '+shot.src);assert(statSync(join(root,shot.src.slice(1))).size<=350*1024,'Screenshot exceeds 350 KiB budget');}}

const productCode=readFileSync(join(root,'assets/product-page.js'),'utf8');assert(productCode.includes("API.publicPage('innovations')"),'Product details must use the public catalogue');assert(!productCode.includes('API.call(')&&!productCode.includes('st_vault_v1_'),'Product details must stay separate from private workspace data');
