import { test, expect } from '@playwright/test';
const base='http://127.0.0.1:4173';
test.beforeEach(async({page})=>{
 await page.route('https://script.google.com/**',route=>route.fulfill({status:200,contentType:'application/json',headers:{'access-control-allow-origin':'*'},body:JSON.stringify({ok:true,page:{links:[{label:'Travel | Sample project | Example description',url:'https://example.com/'}]}})}));
});
test('public catalogue search and product details',async({page})=>{
 await page.goto(base+'/in/');
 await expect(page.getByRole('heading',{name:'Sample project',exact:true}).last()).toBeVisible();
 await page.getByRole('button',{name:'Details',exact:true}).click();
 await expect(page.getByRole('dialog')).toBeVisible();
 await expect(page.getByRole('dialog')).toContainText('Example description');
 await page.getByRole('button',{name:'Close',exact:true}).click();
 await page.getByRole('searchbox').fill('no matching app');
 await expect(page.getByRole('status')).toContainText('No matching');
});
test('mobile layout and login visibility',async({page})=>{
 await page.setViewportSize({width:360,height:800});
 await page.goto(base+'/admin/');
 await expect(page.getByRole('heading',{name:'Welcome back'})).toBeVisible();
 await page.locator('#showPw').click();
 await expect(page.locator('#pw')).toHaveAttribute('type','text');
 expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBeTruthy();
});
test('signed-out workspace gate',async({page})=>{
 await page.goto(base+'/workspace/');
 await expect(page.getByRole('link',{name:'Sign in to continue'})).toBeVisible();
 await expect(page.locator('#workspace')).toBeHidden();
});

test('public showcase remains compact on mobile',async({page})=>{
 await page.setViewportSize({width:360,height:800});
 await page.goto(base+'/in/');
 await expect(page.getByRole('heading',{name:'Explore our creations'})).toBeVisible();
 expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBeTruthy();
 const heading=await page.getByRole('heading',{name:'Explore our creations'}).boundingBox();
 expect(heading.y).toBeLessThan(750);
});

test('public homepage and help navigation',async({page})=>{await page.goto(base+'/');await expect(page.getByRole('heading',{level:1})).toContainText('Simple innovations');await page.getByRole('link',{name:'Sign in',exact:true}).click();await expect(page.getByRole('heading',{name:'Welcome back'})).toBeVisible();await page.goto(base+'/in/help/');await expect(page.getByRole('heading',{name:'Help centre'})).toBeVisible();});

test('cloud controls do not expose vault to signed-out visitors',async({page})=>{await page.goto(base+'/workspace/');await expect(page.locator('#cloudUpload')).toBeHidden();await expect(page.locator('#cloudGate')).toBeHidden();});

test('premium homepage, catalogue and login fit narrow mobile widths',async({page})=>{await page.setViewportSize({width:360,height:800});for(const route of ['/','/in/','/admin/']){await page.goto(base+route);expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBeTruthy();}await expect(page.locator('#loginBtn')).toBeVisible();});

test('site search opens and filters destinations',async({page})=>{await page.goto(base+'/');await page.getByRole('button',{name:'Search site',exact:true}).click();await page.getByRole('searchbox',{name:'Search site pages'}).fill('privacy');await expect(page.getByRole('dialog').getByRole('link',{name:/Privacy/})).toBeVisible();await page.keyboard.press('Escape');await expect(page.getByRole('dialog')).toBeHidden();});
test('catalogue query link and reset',async({page})=>{await page.goto(base+'/in/?q=notfound');await expect(page.getByRole('heading',{name:'No matching creations'})).toBeVisible();await page.getByRole('button',{name:'Clear filters'}).click();await expect(page.getByRole('heading',{name:'Sample project',exact:true}).last()).toBeVisible();});
test('private bulk tools hidden before sign in',async({page})=>{await page.goto(base+'/workspace/');await expect(page.locator('#bulkAdd')).toBeHidden();await expect(page.locator('#archiveSelected')).toBeHidden();});
