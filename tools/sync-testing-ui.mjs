// The Apps Script deployment must be self-contained: embed tracker assets in TM_HTML.
import {readFileSync,writeFileSync} from 'node:fs';
const file='admin/testing/Code.gs',source=readFileSync(file,'utf8');
const match=source.match(/const TM_HTML=(".*");/);
let html=JSON.parse(match[1]);
html=html.replace(/<style>([\s\S]*?)<\/style>/,(_,css)=>'<style>'+css.replace(/\/\* TRACKER V11\.3 \*\/[\s\S]*/,()=>readFileSync('tools/testing-tracker.css','utf8')+'\n')+'</style>');
html=html.replace(/<script>([\s\S]*?)<\/script>/,(_,js)=>'<script>'+js.replace(/\/\* TRACKER V11\.3 \*\/[\s\S]*?(?=if\(token\)run\(testerLoad\);)/,()=>readFileSync('tools/testing-tracker-ui.js','utf8')+'\n')+'</script>');
html=html.replace("map(t=>t.name).join('\\n')||'All checked in.'","map(t=>t.email).filter(Boolean).join('\\n')||'No pending email addresses available.'");
// Preserve the remainder, including template markers and Apps Script handlers.
writeFileSync(file,source.slice(0,match.index)+'const TM_HTML='+JSON.stringify(html)+';'+source.slice(match.index+match[0].length));
console.log('Embedded tracker assets updated.');
