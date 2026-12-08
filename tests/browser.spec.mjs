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

test('authenticated encrypted workspace import, bulk archive and undo',async({page})=>{
 await page.addInitScript(()=>{sessionStorage.setItem('st_token','synthetic-test-token');sessionStorage.setItem('st_me',JSON.stringify({slug:'testmember',role:'member',name:'Test member'}));});
 await page.route('https://script.google.com/**',async route=>{let action='';try{action=JSON.parse(route.request().postData()||'{}').action}catch(e){}const result=action==='vaultMeta'?{ok:true,exists:false,revision:''}:{ok:true,page:{slug:'testmember',links:[]}};await route.fulfill({status:200,contentType:'application/json',headers:{'access-control-allow-origin':'*'},body:JSON.stringify(result)});});
 await page.goto(base+'/workspace/');await expect(page.locator('#unlock')).toBeVisible();await page.locator('#pass').fill('Test passphrase only 2026');await page.locator('#unlockBtn').click();await expect(page.locator('#workspace')).toBeVisible();
 await page.locator('#bulkAdd').click();await page.locator('#bulkText').fill('Synthetic Travel | https://example.com/travel | Travel\\nSynthetic Notes | https://example.com/notes | Personal'.replace('\\n','\n'));await page.getByRole('button',{name:'Import applications',exact:true}).click();await expect(page.locator('#total')).toHaveText('2');
 expect(await page.evaluate(()=>localStorage.getItem('st_vault_v1_testmember').includes('Synthetic Travel'))).toBeFalsy();
 await page.locator('#sort').selectOption('custom');await expect(page.locator('#cards article h3').first()).toHaveText('Synthetic Travel');await page.getByRole('button',{name:'Move Synthetic Notes earlier'}).click();await expect(page.locator('#cards article h3').first()).toHaveText('Synthetic Notes');
 await page.locator('#displaySettings').click();await page.locator('#settingAccent').selectOption('teal');await page.locator('#settingColumns').selectOption('2');await page.locator('#settingStats').uncheck();await page.getByRole('button',{name:'Apply preferences'}).click();await expect(page.locator('html')).toHaveAttribute('data-accent','teal');await expect(page.locator('#workspaceStats')).toBeHidden();await page.locator('#displaySettings').click();await page.locator('#settingsReset').click();await page.locator('#settingsClose').click();await expect(page.locator('#workspaceStats')).toBeVisible();
 await page.locator('#selectVisible').click();await expect(page.locator('#selectionCount')).toHaveText('2 selected');await page.locator('#categorySelected').click();await page.locator('#newCategory').fill('Synthetic group');await page.getByRole('button',{name:'Save category',exact:true}).click();await expect(page.locator('#category').locator('option[value="Synthetic group"]')).toHaveCount(1);await page.locator('#selectVisible').click();await expect(page.locator('#selectionCount')).toHaveText('2 selected');page.once('dialog',d=>d.accept());await page.locator('#archiveSelected').click();await expect(page.locator('#total')).toHaveText('0');await expect(page.locator('#archCount')).toHaveText('2');
 page.once('dialog',d=>d.accept());await page.locator('#undoAction').click();await expect(page.locator('#total')).toHaveText('2');await page.locator('#lock').click();await expect(page.locator('#workspace')).toBeHidden();await expect(page.getByText('Synthetic Travel',{exact:true})).toHaveCount(0);
});

test('signature identity appears consistently in light and dark public pages',async({page})=>{await page.setViewportSize({width:360,height:800});for(const theme of ['light','dark']){await page.addInitScript(v=>localStorage.setItem('st_showcase_theme',v),theme);for(const route of ['/','/in/','/in/about/','/in/help/','/in/updates/']){await page.goto(base+route);const brand=page.getByRole('link',{name:'SutarTech Innovations — home',exact:true});await expect(brand).toBeVisible();await expect(brand.locator('.signature-name')).toContainText('SutarTech');await expect(brand.locator('img')).toBeVisible();expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBeTruthy();}}});

test('signature brand extends to sign in and workspace without template placeholders',async({page})=>{await page.goto(base+'/');await expect(page.locator('.feature-icon svg')).toHaveCount(3);await page.goto(base+'/admin/');await expect(page.getByRole('link',{name:'SutarTech Innovations — home',exact:true})).toBeVisible();await expect(page.locator('#loginBtn')).toBeVisible();await page.goto(base+'/workspace/');await expect(page.getByRole('link',{name:'SutarTech One — home',exact:true})).toBeVisible();await expect(page.locator('#workspace')).toBeHidden();});

test('catalogue gallery and list view retain preference',async({page})=>{await page.goto(base+'/in/');await expect(page.locator('.gallery-cover')).toBeVisible();await page.getByRole('button',{name:'List view',exact:true}).click();await expect(page.locator('#grid')).toHaveClass(/gallery-list/);await page.reload();await expect(page.locator('#grid')).toHaveClass(/gallery-list/);});
test('public theme controls offer explicit system light and dark modes',async({page})=>{await page.goto(base+'/');await expect(page.locator('#siteTheme')).toHaveText('Theme: System');await page.locator('#siteTheme').click();await expect(page.locator('html')).toHaveAttribute('data-theme','light');await page.locator('#siteTheme').click();await expect(page.locator('html')).toHaveAttribute('data-theme','dark');await page.goto(base+'/in/');await expect(page.locator('html')).toHaveAttribute('data-theme','dark');await page.locator('#theme').click();await expect(page.locator('#theme')).toHaveText('Theme: System');});

test('sample workspace demo is interactive and resets',async({page})=>{await page.goto(base+'/in/demo/');await expect(page.locator('#demoTotal')).toHaveText('6');await page.locator('#demoSearch').fill('journey');await expect(page.locator('#demoGrid article')).toHaveCount(1);await page.getByRole('button',{name:'☆ Pin',exact:true}).click();await expect(page.locator('#demoFavourites')).toHaveText('1');await page.getByRole('button',{name:'Simulate launch',exact:true}).click();await expect(page.locator('#demoLaunches')).toHaveText('1');await page.locator('#demoReset').click();await expect(page.locator('#demoFavourites')).toHaveText('0');await expect(page.locator('#demoGrid article')).toHaveCount(6);});
test('mobile navigation opens and collapses',async({page})=>{await page.setViewportSize({width:360,height:800});await page.goto(base+'/');const menu=page.getByRole('button',{name:'Menu',exact:true});await expect(menu).toBeVisible();await menu.click();await expect(page.locator('#mobileNavLinks')).toBeVisible();await page.getByRole('button',{name:'Close menu',exact:true}).click();await expect(page.locator('#mobileNavLinks')).toBeHidden();expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBeTruthy();});
test('public product category chips filter the collection',async({page})=>{await page.goto(base+'/in/');await page.getByRole('button',{name:'Travel · 1',exact:true}).click();await expect(page.locator('#category')).toHaveValue('Travel');await expect(page.locator('#grid article')).toHaveCount(1);});

test('workspace display settings remain protected before sign in',async({page})=>{await page.goto(base+'/workspace/');await expect(page.locator('#displaySettings')).toBeHidden();await expect(page.locator('#settingsDialog')).toBeHidden();});

test('home shows only approved product metadata and separate notices',async({page})=>{await page.route('https://script.google.com/**',r=>r.fulfill({status:200,contentType:'application/json',headers:{'access-control-allow-origin':'*'},body:JSON.stringify({ok:true,page:{links:[{label:'Travel | Sample project | Public description',url:'https://example.com/'},{label:'Public announcement | Release announcement | Public news',url:'https://example.com/news'}],profile:{bio:'not for homepage'}}})}));await page.goto(base+'/');await expect(page.locator('#homeProjects article')).toHaveCount(1);await expect(page.locator('#homeNotices')).toContainText('Release announcement');await expect(page.getByText('not for homepage')).toHaveCount(0);await page.goto(base+'/in/');await expect(page.locator('#catalogueNotices')).toContainText('Release announcement');await expect(page.locator('#grid article')).toHaveCount(1);});
test('public saved products and help search',async({page})=>{await page.goto(base+'/in/');await page.getByRole('button',{name:'Save Sample project',exact:true}).click();await page.getByRole('button',{name:'Saved products',exact:true}).click();await expect(page.locator('#grid article')).toHaveCount(1);await page.reload();await expect(page.getByRole('button',{name:'Remove saved Sample project',exact:true})).toBeVisible();await page.goto(base+'/in/help/');await page.locator('#helpSearch').fill('announcement');await expect(page.locator('main details:visible')).toHaveCount(1);await page.getByRole('button',{name:'Expand all',exact:true}).click();await expect(page.locator('main details:visible')).toHaveAttribute('open','');});

test('compare two current public products without inferring missing metadata',async({page})=>{await page.route('https://script.google.com/**',r=>r.fulfill({status:200,contentType:'application/json',headers:{'access-control-allow-origin':'*'},body:JSON.stringify({ok:true,page:{links:[{label:'Travel | Example trip | Published travel description',url:'https://example.com/trip'},{label:'Tools | Example notes',url:'https://example.com/notes'}]}})}));await page.goto(base+'/in/');await page.getByRole('button',{name:'Compare Example trip',exact:true}).click();await page.getByRole('button',{name:'Compare Example notes',exact:true}).click();await page.locator('#compareOpen').click();await expect(page.locator('#compareGrid article')).toHaveCount(2);await expect(page.locator('#compareGrid')).toContainText('Description not supplied.');await page.getByRole('button',{name:'Close comparison',exact:true}).click();await page.locator('#compareClear').click();await expect(page.locator('#compareBar')).toBeHidden();});

test('approved local screenshot gallery rejects external media and hides on close',async({page})=>{await page.route('**/in/media/catalogue.json',r=>r.fulfill({json:{version:1,products:[{url:'https://example.com/',screenshots:[{src:'/in/media/example.png',alt:'Fictional sample interface',width:1,height:1},{src:'https://example.com/private.png',alt:'External image',width:1,height:1}]}]}}));await page.route('**/in/media/example.png',r=>r.fulfill({contentType:'image/png',body:Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+jRZkAAAAASUVORK5CYII=','base64')}));await page.goto(base+'/in/');await page.getByRole('button',{name:'Details',exact:true}).click();await expect(page.locator('#detailMedia img')).toHaveCount(1);await expect(page.getByAltText('Fictional sample interface')).toBeVisible();await page.getByRole('button',{name:'Close',exact:true}).click();await expect(page.locator('#detailMedia')).toBeHidden();await expect(page.locator('#detailMedia img')).toHaveCount(0);});

test('media preparation is not exposed on signed-out admin page',async({page})=>{await page.goto(base+'/admin/');await expect(page.getByRole('button',{name:'Prepare product media'})).toHaveCount(0);await expect(page.locator('#mediaStudio')).toHaveCount(0);});
test('cloud comparison controls are not visible before unlock',async({page})=>{await page.goto(base+'/workspace/');await expect(page.locator('#cloudVerify')).toBeHidden();});

test('Orbit homepage and matching scalable brand icon',async({page})=>{await page.setViewportSize({width:1440,height:900});await page.goto(base+'/');await expect(page.locator('.brand-device')).toBeVisible();await expect(page.locator('.device-logo')).toBeVisible();await expect(page.locator('.hero-benefits')).toContainText('Private workspace');await expect(page.locator('.orbit-destinations article')).toHaveCount(4);const icon=await page.request.get(base+'/in/icon.svg');expect(icon.ok()).toBeTruthy();expect(await icon.text()).toContain('viewBox="0 0 64 64"');const manifest=await (await page.request.get(base+'/in/manifest.webmanifest')).json();expect(manifest.icons.some(x=>x.purpose==='maskable')).toBeTruthy();await page.setViewportSize({width:360,height:800});await expect(page.locator('.brand-device')).toBeHidden();expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBeTruthy();});
