import {test,expect} from '@playwright/test';
import {mkdirSync,writeFileSync} from 'node:fs';
const base='http://127.0.0.1:4173',routes=[['product','/in/product/?app=https%3A%2F%2Fexample.com%2F'],['home','/'],['catalogue','/in/'],['help','/in/help/'],['sign-in','/admin/'],['workspace','/workspace/']];
test.use({serviceWorkers:'block',reducedMotion:'reduce'});
for(const [name,path] of routes)for(const mobile of [true,false])test(name+' '+(mobile?'mobile':'desktop')+' performance baseline',async({page})=>{
 await page.setViewportSize(mobile?{width:360,height:800}:{width:1440,height:900});
 await page.route('https://script.google.com/**',r=>r.fulfill({status:200,contentType:'application/json',headers:{'access-control-allow-origin':'*'},body:JSON.stringify({ok:true,page:{links:[{label:'Tools | Example creation | Synthetic product',url:'https://example.com/'}]}})}));
 await page.route('https://fonts.googleapis.com/**',r=>r.fulfill({status:200,contentType:'text/css',body:''}));
 await page.addInitScript(()=>{window.__perf={lcp:null,cls:0};try{new PerformanceObserver(l=>{for(const e of l.getEntries())window.__perf.lcp=e.startTime}).observe({type:'largest-contentful-paint',buffered:true});let start=0,last=0,current=0;new PerformanceObserver(l=>{for(const e of l.getEntries()){if(e.hadRecentInput)continue;if(current&&e.startTime-last<1000&&e.startTime-start<5000)current+=e.value;else{start=e.startTime;current=e.value}last=e.startTime;window.__perf.cls=Math.max(window.__perf.cls,current)}}).observe({type:'layout-shift',buffered:true})}catch(e){}});
 const session=await page.context().newCDPSession(page);await session.send('Network.enable');await session.send('Network.setCacheDisabled',{cacheDisabled:true});if(mobile){await session.send('Emulation.setCPUThrottlingRate',{rate:4});await session.send('Network.emulateNetworkConditions',{offline:false,latency:100,downloadThroughput:200000,uploadThroughput:90000})}
 const response=await page.goto(base+path,{waitUntil:'load'});expect(response.status()).toBe(200);
 if(name==='home')await expect(page.locator('#homeProjects article')).toHaveCount(1);
 if(name==='product'){await expect(page.locator('#productTitle')).toHaveText('Example creation');await expect(page.locator('#productArticle')).toBeVisible();}
 if(name==='catalogue')await expect(page.locator('#grid article')).toHaveCount(1);
 if(name==='sign-in')await expect(page.locator('#loginBtn')).toBeVisible();
 if(name==='workspace')await expect(page.locator('#signin')).toBeVisible();
 await page.waitForTimeout(500);
 const metrics=await page.evaluate(()=>{const n=performance.getEntriesByType('navigation')[0],r=performance.getEntriesByType('resource').filter(x=>x.name.startsWith(location.origin+'/'));return {lcpMs:window.__perf.lcp,cls:window.__perf.cls,domContentLoadedMs:n.domContentLoadedEventEnd,loadMs:n.loadEventEnd,localRequests:r.length+1,localTransferBytes:n.transferSize+r.reduce((a,x)=>a+x.transferSize,0),localDecodedBytes:n.decodedBodySize+r.reduce((a,x)=>a+x.decodedBodySize,0)}});
 mkdirSync('performance-artifacts',{recursive:true});writeFileSync('performance-artifacts/'+name+'-'+(mobile?'mobile':'desktop')+'.json',JSON.stringify({route:path,mode:mobile?'emulated mobile':'desktop',mockBackend:true,externalFontsBlocked:true,...metrics},null,2));
 expect(metrics.localDecodedBytes,'Initial first-party decoded byte budget').toBeLessThan(600000);expect(metrics.localRequests,'Initial first-party request budget').toBeLessThan(30);
 if(name==='product')expect(metrics.cls,'Product page layout shift').toBeLessThan(0.1);
 console.log(name,mobile?'mobile':'desktop',JSON.stringify(metrics));
});
