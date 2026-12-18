import {test,expect} from '@playwright/test';
import {createRequire} from 'node:module';
import {mkdirSync,writeFileSync} from 'node:fs';
const require=createRequire(import.meta.url);
const axePath=require.resolve('axe-core/axe.min.js');
const routes=[["product","/in/product/?app=https%3A%2F%2Fexample.com%2Ftravel"],["home","/"],["catalogue","/in/"],["about","/in/about/"],["help","/in/help/"],["demo","/in/demo/"],["labs","/in/labs/"],["status","/in/status/"],["privacy","/in/privacy/"],["updates","/in/updates/"],["sign-in","/admin/"],["workspace-gate","/workspace/"]];
const base='http://127.0.0.1:4173';
test.use({reducedMotion:'reduce',serviceWorkers:'block'});
for(const [name,route] of routes){
 for(const viewport of [{width:360,height:800},{width:768,height:1024},{width:1440,height:900}]){
  for(const theme of ['light','dark']){
   test(name+' · '+viewport.width+' · '+theme,async({page},info)=>{
    await page.setViewportSize(viewport);await page.emulateMedia({colorScheme:theme});
    await page.addInitScript(v=>{localStorage.setItem('st_showcase_theme',v);localStorage.setItem('st_workspace_theme',v)},theme);
    await page.route('https://script.google.com/**',r=>r.fulfill({status:200,contentType:'application/json',headers:{'access-control-allow-origin':'*'},body:JSON.stringify({ok:true,page:{links:[{label:'Travel | Example creation | Synthetic public catalogue entry',url:'https://example.com/travel'},{label:'Productivity | Sample notes | Synthetic public catalogue entry',url:'https://example.com/notes'}]}})}));
    await page.route('https://fonts.googleapis.com/**',r=>r.fulfill({status:200,contentType:'text/css',body:''}));
    const response=await page.goto(base+route);expect(response.status()).toBe(200);
    if(name==='product'){await expect(page.locator('#productTitle')).toHaveText('Example creation');await expect(page.locator('#productArticle')).toBeVisible();}
    if(name==='catalogue')await expect(page.locator('#grid article')).toHaveCount(2);
    if(name==='home')await expect(page.locator('#homeProjects article')).toHaveCount(2);
    if(name==='sign-in')await expect(page.locator('#loginBtn')).toBeVisible();
    if(name==='workspace-gate')await expect(page.locator('#signin')).toBeVisible();
    await expect(page.locator('html')).toHaveAttribute('lang',/en/i);
    await expect(page).toHaveTitle(/SutarTech/i);
    expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1)).toBeTruthy();
    const visibleBroken=await page.locator('img:visible').evaluateAll(images=>images.filter(i=>i.complete&&!i.naturalWidth).map(i=>i.getAttribute('src')));
    expect(visibleBroken).toEqual([]);
    mkdirSync('quality-artifacts',{recursive:true});
    const key=name+'-'+viewport.width+'-'+theme;
    await page.screenshot({path:'quality-artifacts/'+key+'.png',fullPage:true,animations:'disabled'});
    await page.addScriptTag({path:axePath});
    const audit=await page.evaluate(async()=>{const result=await window.axe.run(document,{runOnly:{type:'tag',values:['wcag2a','wcag2aa','wcag21a','wcag21aa','wcag22aa']}});return {violations:result.violations.map(v=>({id:v.id,impact:v.impact,description:v.description,nodes:v.nodes.map(n=>({target:n.target,summary:n.failureSummary}))})),passed:result.passes.length,incomplete:result.incomplete.length}});
    writeFileSync('quality-artifacts/'+key+'.json',JSON.stringify({route,viewport,theme,...audit},null,2));
    expect(audit.violations, 'Automated accessibility violations; see JSON report').toEqual([]);
   });
  }
 }
}

for(const width of [360,1440])test('public publication review · '+width,async({page})=>{
 const {openPublicEditor}=await import('./public-editor-fixture.mjs');await page.setViewportSize({width,height:900});await page.emulateMedia({reducedMotion:'reduce'});await openPublicEditor(page);await page.locator('[data-public-row="0"] textarea').fill('A clearer description.\nA second readable line.');await page.getByRole('button',{name:'Review & publish',exact:true}).click();await expect(page.locator('#publicReviewDialog')).toBeVisible();mkdirSync('quality-artifacts',{recursive:true});await page.screenshot({path:'quality-artifacts/public-review-'+width+'.png',fullPage:true,animations:'disabled'});await page.addScriptTag({path:axePath});const violations=await page.evaluate(async()=>{const r=await axe.run(document.querySelector('#publicReviewDialog'),{runOnly:{type:'tag',values:['wcag2a','wcag2aa','wcag21a','wcag21aa','wcag22aa']}});return r.violations.map(v=>({id:v.id,nodes:v.nodes.map(n=>n.target)}))});expect(violations).toEqual([]);
});
