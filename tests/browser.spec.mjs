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

test('Orbit homepage and matching scalable brand icon',async({page})=>{await page.setViewportSize({width:1440,height:900});await page.goto(base+'/');await expect(page.locator('.minimal-brand-art')).toBeVisible();await expect(page.locator('#what-we-do article')).toHaveCount(3);await expect(page.locator('#contact')).toBeVisible();const icon=await page.request.get(base+'/in/icon.svg');expect(icon.ok()).toBeTruthy();expect(await icon.text()).toContain('viewBox="0 0 64 64"');const manifest=await (await page.request.get(base+'/in/manifest.webmanifest')).json();expect(manifest.icons.some(x=>x.purpose==='maskable')).toBeTruthy();await page.setViewportSize({width:360,height:800});await expect(page.locator('.minimal-brand-art')).toBeHidden();expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBeTruthy();});

test('wordmark has no background rectangles in either theme',async({page})=>{await page.setViewportSize({width:360,height:800});for(const theme of ['light','dark']){await page.addInitScript(v=>localStorage.setItem('st_showcase_theme',v),theme);for(const route of ['/','/in/','/in/about/','/admin/','/workspace/']){await page.goto(base+route);const mark=page.locator('.signature-brand .signature-sutar:visible,.signature-brand .signature-tech:visible');expect(await mark.count()).toBeGreaterThan(0);const styles=await mark.evaluateAll(nodes=>nodes.map(n=>{const s=getComputedStyle(n);return {image:s.backgroundImage,background:s.backgroundColor,fill:s.webkitTextFillColor,color:s.color}}));for(const s of styles){expect(s.image).toBe('none');expect(s.background).toBe('rgba(0, 0, 0, 0)');expect(s.fill).toBe(s.color);}}}});
test('empty homepage collection displays its status without a blank placeholder area',async({page})=>{await page.route('https://script.google.com/**',r=>r.fulfill({json:{ok:true,page:{links:[]}},headers:{'access-control-allow-origin':'*'}}));await page.setViewportSize({width:360,height:800});await page.goto(base+'/');await expect(page.locator('#homeCollectionStatus')).toContainText('New creations will appear');await expect(page.locator('#homeProjects')).toBeHidden();});

test('public contact entries are separate from products and use approved HTTPS links',async({page})=>{await page.route('https://script.google.com/**',r=>r.fulfill({json:{ok:true,page:{links:[{label:'Travel | Sample project | Public description',url:'https://example.com/'},{label:'Public contact | Send feedback | Approved channel',url:'https://example.com/contact'},{label:'Public contact | Unsafe contact',url:'javascript:alert(1)'}]}},headers:{'access-control-allow-origin':'*'}}));await page.goto(base+'/');await expect(page.locator('#homeProjects article')).toHaveCount(1);await expect(page.locator('#publicContacts a')).toHaveCount(1);await expect(page.locator('#publicContacts a')).toHaveAttribute('href','https://example.com/contact');await expect(page.getByRole('link',{name:'Public feedback on GitHub'})).toBeVisible();await page.goto(base+'/in/');await expect(page.locator('#grid article')).toHaveCount(1);await expect(page.locator('#grid')).not.toContainText('Send feedback');});

test('minimal mobile homepage header and contact navigation',async({page})=>{await page.setViewportSize({width:360,height:800});await page.goto(base+'/');const nav=page.locator('header nav');expect((await nav.boundingBox()).height).toBeLessThan(80);await expect(page.getByRole('button',{name:'Search site',exact:true})).toBeHidden();await page.getByRole('button',{name:'Menu',exact:true}).click();await page.getByRole('button',{name:'Search site',exact:true}).click();await expect(page.getByRole('dialog')).toBeVisible();await page.keyboard.press('Escape');await expect(page.getByRole('button',{name:'Menu',exact:true})).toBeFocused();await page.getByRole('button',{name:'Menu',exact:true}).click();await page.locator('#mobileNavLinks').getByRole('link',{name:'Contact',exact:true}).click();await expect(page.locator('#mobileNavLinks')).toBeHidden();await expect(page).toHaveURL(/#contact$/);});
test('home creation opens approved destination and configured contact takes priority',async({page})=>{await page.route('https://script.google.com/**',r=>r.fulfill({json:{ok:true,page:{links:[{label:'Tools | Example creation | Approved tool',url:'https://example.com/tool'},{label:'Public contact | Contact form | Approved channel',url:'https://example.com/contact'}]}},headers:{'access-control-allow-origin':'*'}}));await page.goto(base+'/');await expect(page.getByRole('link',{name:'Open Example creation (opens in new tab)'})).toHaveAttribute('href','https://example.com/tool');await expect(page.locator('#contactFallback')).toHaveClass(/secondary-contact/);await expect(page.locator('#publicContacts')).toContainText('Contact form');});

test('owner public content tabs keep creations, notices and contacts separate',async({page})=>{const me={slug:'owner',role:'owner',name:'Synthetic owner',userId:'owner'},mk=(slug,links=[])=>({slug,profile:{name:slug,theme:'cream'},pages:[],links,channels:[],visits:0});const catalogue=mk('innovations',[{label:'Tools | Demo creation | Public sample',url:'https://example.com/tool'},{label:'Public announcement | Demo notice | Public news',url:'https://example.com/news'},{label:'Public contact | Demo contact | Public channel',url:'https://example.com/contact'}]);await page.addInitScript(m=>{sessionStorage.setItem('st_token','synthetic-owner-token');sessionStorage.setItem('st_me',JSON.stringify(m))},me);await page.route('https://script.google.com/**',async r=>{let action;try{action=JSON.parse(r.request().postData()||'{}').action}catch(e){}const d=action==='listMembers'?{ok:true,members:[{slug:'innovations',name:'Public catalogue',userId:'innovations',visits:0,pages:0,channels:0,status:'active'}]}:action==='adminPage'?{ok:true,page:catalogue}:{ok:true,page:mk('owner')};await r.fulfill({json:d,headers:{'access-control-allow-origin':'*'}})});await page.goto(base+'/admin/');await page.getByRole('button',{name:'Manage public content',exact:true}).click();await expect(page.locator('#panel input[data-product=name]')).toHaveValue('Demo creation');await page.getByRole('button',{name:'Announcements 1',exact:true}).click();await expect(page.locator('#panel input[data-product=name]')).toHaveValue('Demo notice');await page.getByRole('button',{name:'Contact 1',exact:true}).click();await expect(page.locator('#panel input[data-product=name]')).toHaveValue('Demo contact');await page.getByRole('button',{name:'Add public contact',exact:true}).click();await expect(page.locator('#panel input[data-product=name]')).toHaveCount(2);await expect(page.getByRole('button',{name:'Contact 2',exact:true})).toHaveAttribute('aria-pressed','true');await expect(page.locator('#chip')).toContainText('unpublished');await page.locator('#publicSearch').fill('Demo contact');await expect(page.locator('#panel [data-public-row]:visible')).toHaveCount(1);await page.getByRole('button',{name:'Clear',exact:true}).click();await expect(page.locator('#panel [data-public-row]:visible')).toHaveCount(2);await page.getByRole('button',{name:'Duplicate',exact:true}).first().click();await expect(page.locator('#panel input[data-product=name]')).toHaveCount(3);page.once('dialog',d=>d.accept());await page.getByRole('button',{name:'Remove',exact:true}).last().click();await expect(page.locator('#panel input[data-product=name]')).toHaveCount(2);await page.getByRole('button',{name:'Undo removal',exact:true}).click();await expect(page.locator('#panel input[data-product=name]')).toHaveCount(3);await page.getByRole('button',{name:'Homepage',exact:true}).click();await page.locator('#copy-headline').fill('Synthetic headline');await expect(page.locator('#chip')).toContainText('unpublished');await page.getByRole('button',{name:'Export encrypted draft',exact:true}).click();await page.locator('#draftPass').fill('synthetic-backup-password');await page.locator('#draftConfirm').fill('synthetic-backup-password');const downloadPromise=page.waitForEvent('download');await page.getByRole('button',{name:'Encrypt and download'}).click();const download=await downloadPromise;expect(download.suggestedFilename()).toMatch(/SutarTech-public-draft/);const path=await download.path();await page.locator('#draftClose').click();await page.locator('#copy-headline').fill('Changed after backup');await page.getByRole('button',{name:'Recover draft',exact:true}).click();await page.locator('#draftFile').setInputFiles(path);await page.locator('#draftPass').fill('synthetic-backup-password');page.once('dialog',d=>d.accept());await page.getByRole('button',{name:'Decrypt and review'}).click();await expect(page.locator('#copy-headline')).toHaveValue('Synthetic headline');});

test('published homepage copy is text-only and excluded from the catalogue',async({page})=>{await page.route('https://script.google.com/**',r=>r.fulfill({json:{ok:true,page:{links:[{label:'Homepage text | headline | Practical digital tools.',url:'https://sutartech.github.io/'},{label:'Homepage text | intro | <b>Text only</b>',url:'https://sutartech.github.io/'},{label:'Tools | Demo tool | Sample',url:'https://example.com/'}]}},headers:{'access-control-allow-origin':'*'}}));await page.goto(base+'/');await expect(page.locator('#homeHeadline')).toHaveText('Practical digital tools.');await expect(page.locator('#homeIntro')).toHaveText('<b>Text only</b>');await expect(page.locator('#homeIntro b')).toHaveCount(0);await expect(page.locator('#homeProjects article')).toHaveCount(1);await page.goto(base+'/in/');await expect(page.locator('#grid article')).toHaveCount(1);});

test('Signature Studio handles long approved content without horizontal overflow',async({page})=>{await page.route('https://script.google.com/**',r=>r.fulfill({json:{ok:true,page:{links:[{label:'Homepage text | headline | '+('W'.repeat(60)),url:'https://sutartech.github.io/'},{label:'Tools | '+('W'.repeat(95))+' | '+('Example description '.repeat(10)),url:'https://example.com/tool'}]}},headers:{'access-control-allow-origin':'*'}}));for(const width of [320,360,768,1440]){await page.setViewportSize({width,height:900});await page.goto(base+'/');await expect(page.locator('#homeHeadline')).toHaveText('W'.repeat(60));await expect(page.locator('#homeProjects article')).toHaveCount(1);expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBeTruthy();await expect(page.locator('#contact')).toBeVisible();}});

test('login rejects unrelated feedback endpoint without sending credentials',async({page})=>{let posts=0;await page.route('https://script.google.com/**',r=>{if(r.request().method()==='POST')posts++;return r.fulfill({json:{ok:true,service:'mytripFeedback'},headers:{'access-control-allow-origin':'*'}})});await page.goto(base+'/admin/');await page.locator('#uid').fill('synthetic-owner');await page.locator('#pw').fill('synthetic-test-passphrase');await page.locator('#loginBtn').click();await expect(page.locator('#loginErr')).toContainText('Your password was not sent');expect(posts).toBe(0);});
test('login checks the member-service ping then accepts a valid synthetic session',async({page})=>{let requests=[];await page.route('https://script.google.com/**',r=>{const method=r.request().method();requests.push(method);let payload={ok:true,pong:true};if(method==='POST')payload={ok:true,token:'synthetic-token',me:{slug:'testmember',role:'member',name:'Test member'},page:{slug:'testmember',profile:{name:'Test member',theme:'cream'},pages:[],links:[],channels:[],visits:0}};return r.fulfill({json:payload,headers:{'access-control-allow-origin':'*'}})});await page.goto(base+'/admin/');await page.locator('#uid').fill('synthetic-member');await page.locator('#pw').fill('synthetic-test-passphrase');await page.locator('#loginBtn').click();await expect(page.locator('#chip')).toContainText('Live');expect(requests.slice(0,2)).toEqual(['GET','POST']);});

test('testing tracker preview supports email search, status details and mobile days',async({page})=>{
 const errors=[];page.on('pageerror',e=>errors.push(e.message));
 await page.setViewportSize({width:1280,height:900});
 await page.goto(base+'/admin/testing/demo.html');
 await expect(page.locator('.testing-section-card')).toHaveCount(3);
 await expect(page.locator('#testingMonitoring [role=switch]')).toHaveCount(3);
 await page.locator('[data-testing-section=closed]').click();
 await expect(page.locator('#testingSectionTitle')).toHaveText('Closed Testing');
 await expect(page.locator('#reviewAdmin')).toBeHidden();
 await expect(page.locator('#matrix tbody tr')).toHaveCount(5);
 await expect(page.locator('#matrix thead th')).toHaveCount(16);
 await expect(page.locator('#matrix .tracker-cell.done').first()).toHaveCSS('background-color','rgb(222, 243, 230)');
 await expect(page.locator('#matrix .tracker-cell.pending').first()).toHaveCSS('background-color','rgb(253, 227, 229)');
 await page.locator('#rosterRows .tester-delete').first().click();
 await expect(page.locator('#testerDeleteDialog')).toBeVisible();
 await expect(page.locator('#testerDeleteEmail')).toHaveText('email1@example.com');
 await expect(page.locator('#testerDeleteCampaign')).toContainText('Closed preview');
 await page.locator('#testerDeleteCancel').click();
 await expect(page.locator('#testerDeleteDialog')).toBeHidden();
 await expect(page.locator('#rosterRows tr')).toHaveCount(5);
 await page.locator('#testerSearch').fill('email2@');
 await expect(page.locator('#matrix tbody tr')).toHaveCount(1);
 await page.locator('#matrix .tracker-cell.done').first().click();
 await expect(page.getByRole('dialog')).toContainText('email2@example.com');
 await expect(page.getByRole('dialog')).toContainText('expenses');
 await page.getByRole('button',{name:'Close',exact:true}).click();
 await page.setViewportSize({width:360,height:800});
 await expect(page.locator('#matrix thead th')).toHaveCount(6);
 await expect(page.locator('#trackerRange')).toHaveText('Days 1–4 of 14');
 await page.getByRole('button',{name:'Next days'}).click();
 await expect(page.locator('#trackerRange')).toHaveText('Days 5–8 of 14');
 expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBeTruthy();
 await page.locator('#backToTestingSections').click();
 await page.locator('[data-testing-section=private-review]').click();
 await expect(page.locator('#reviewAdmin')).toBeVisible();
 await expect(page.locator('#currentTesters')).toBeVisible();
 await expect(page.locator('#peopleTitle')).toHaveText('Reviewers');
 await expect(page.locator('#rosterSelection')).toBeHidden();
 expect(errors).toEqual([]);
});

test('owner overview navigation, monitoring choices and member controls fit mobile',async({page})=>{
 const errors=[];page.on('pageerror',e=>errors.push(e.message));
 await page.addInitScript(()=>{sessionStorage.setItem('st_token','synthetic-owner-token');sessionStorage.setItem('st_me',JSON.stringify({slug:'owner',role:'owner',name:'Synthetic owner'}))});
 const monitoring={'private-review':false,internal:false,closed:true};let overviewCalls=0;
 await page.route('https://script.google.com/**',async r=>{
  let p={};try{p=JSON.parse(r.request().postData()||'{}')}catch{}
  let d={ok:true,page:{slug:'owner',profile:{name:'Owner',theme:'cream'},pages:[],links:[],channels:[]}};
  if(p.action==='listMembers')d={ok:true,members:[{slug:'innovations',userId:'innovations',name:'Public catalogue',visits:4,pages:2,channels:1,status:'active'},{slug:'sample',userId:'sample',name:'Sample member',visits:1,pages:1,channels:0,status:'paused'}]};
  if(p.action==='testingOwner'){
   if(p.operation==='monitoringSet')monitoring[p.params.section]=p.params.enabled;
   if(p.operation==='usageOverview')overviewCalls++;
   d={ok:true,result:{today:'2026-12-18',monitoring:{...monitoring},campaigns:[{id:'i',name:'Internal sample',track:'internal',currentTesters:6,openedToday:2,secondsToday:185},{id:'c',name:'Closed sample',track:'closed',currentTesters:12,openedToday:5,secondsToday:660}]}};
  }
  await r.fulfill({json:d,headers:{'access-control-allow-origin':'*'}});
 });
 await page.goto(base+'/admin/');
 await expect(page.getByRole('heading',{name:'Your daily overview'})).toBeVisible();
 await expect(page.locator('.owner-stats')).toContainText('5Visits, 30 days');
 await expect(page.locator('.owner-nav a')).toHaveCount(5);
 await expect(page.locator('.testing-table tbody tr')).toHaveCount(2);
 await expect(page.locator('.testing-table tbody tr').first()).toContainText('Off');
 await page.getByRole('switch',{name:'Internal Testing monitoring',exact:true}).click();
 await expect(page.getByRole('switch',{name:'Internal Testing monitoring',exact:true})).toHaveAttribute('aria-checked','true');
 await expect(page.locator('.testing-table tbody tr').first()).toContainText('On');
 expect(overviewCalls).toBe(2);
 await expect(page.getByRole('link',{name:'Open MyTrip ↗',exact:true})).toHaveAttribute('href','/MyTrip/');
 await page.getByRole('link',{name:'Settings',exact:true}).click();
 await expect(page).toHaveURL(/#owner-settings$/);
 await page.locator('#memberSearch').fill('Sample member');await expect(page.locator('.member-entry:visible')).toHaveCount(1);
 await expect(page.getByRole('button',{name:'Reactivate',exact:true})).toBeVisible();
 await page.locator('#memberSearch').fill('');
 for(const width of [320,360,768,1440]){await page.setViewportSize({width,height:900});expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBeTruthy();}
 await page.getByRole('link',{name:'Applications',exact:true}).click();await expect(page).toHaveURL(/#owner-applications$/);
 await page.getByRole('button',{name:'Compact view',exact:true}).click();await expect(page.locator('body')).toHaveClass(/console-compact/);
 await page.getByRole('button',{name:'Sign out',exact:true}).click();await expect(page.locator('#loginBtn')).toBeVisible();await expect(page.locator('.owner-panel')).toHaveCount(0);
 expect(errors).toEqual([]);
});

test('application cards keep launch, manage and save feedback clear through encrypted reload',async({page})=>{
 const errors=[];page.on('pageerror',e=>errors.push(e.message));
 await page.addInitScript(()=>{sessionStorage.setItem('st_token','synthetic-test-token');sessionStorage.setItem('st_me',JSON.stringify({slug:'testmember',role:'member',name:'Test member'}))});
 await page.route('https://script.google.com/**',async route=>{let p={};try{p=JSON.parse(route.request().postData()||'{}')}catch{}await route.fulfill({json:p.action==='vaultMeta'?{ok:true,exists:false,revision:''}:{ok:true,page:{slug:'testmember',links:[]}},headers:{'access-control-allow-origin':'*'}})});
 await page.goto(base+'/workspace/');await page.locator('#pass').fill('Synthetic vault passphrase 2026');await page.locator('#unlockBtn').click();
 await expect(page.locator('#cards')).toContainText('Add your first application');
 await page.locator('#cards').getByRole('button',{name:'+ Add application',exact:true}).click();
 await page.locator('#name').fill('Synthetic Planner');await page.locator('#url').fill('https://example.com/planner');await page.locator('#group').fill('Travel');await page.locator('#desc').fill('<b>Plain text description</b>');await page.locator('#save').click();
 const card=page.locator('#cards article').first();await expect(card.locator('h3')).toHaveText('Synthetic Planner');await expect(card.locator('.app-address')).toHaveText('example.com');await expect(card.locator('.app-activity')).toHaveText('Not opened from this workspace');await expect(card.locator('.app-description')).toHaveText('<b>Plain text description</b>');await expect(card.locator('b')).toHaveCount(0);await expect(page.locator('#saveState')).toContainText('Saved on this device');
 await expect(card.getByRole('button',{name:'Edit',exact:true})).toBeHidden();await card.locator('summary').focus();await page.keyboard.press('Enter');await expect(card.getByRole('button',{name:'Edit',exact:true})).toBeVisible();
 await card.getByRole('button',{name:'Edit',exact:true}).click();await page.locator('#name').fill('Renamed Planner');await page.locator('#save').click();await expect(card.locator('h3')).toHaveText('Renamed Planner');
 await card.getByRole('button',{name:'Pin Renamed Planner',exact:true}).focus();await page.keyboard.press('Enter');await expect(card.getByRole('button',{name:'Unpin Renamed Planner',exact:true})).toBeFocused();await expect(page.locator('#favCount')).toHaveText('1');
 await page.context().route('https://example.com/**',r=>r.fulfill({contentType:'text/html',body:'<title>Synthetic application</title>'}));const popupPromise=page.waitForEvent('popup');await card.getByRole('link',{name:'Open Renamed Planner in new tab',exact:true}).click();const popup=await popupPromise;await popup.close();await expect(card.locator('.app-activity')).toContainText('Last opened');
 await page.locator('#search').fill('no such app');await expect(page.locator('#cards')).toContainText('No matching applications');await page.locator('#cards').getByRole('button',{name:'Reset filters',exact:true}).click();await expect(card.locator('h3')).toHaveText('Renamed Planner');
 await card.locator('summary').click();await card.getByRole('button',{name:'Duplicate',exact:true}).click();await expect(page.locator('#name')).toHaveValue('Renamed Planner copy');await page.locator('#cancel').click();await expect(page.locator('#total')).toHaveText('1');
 const raw=await page.evaluate(()=>localStorage.getItem('st_vault_v1_testmember'));expect(raw).not.toContain('Renamed Planner');expect(raw).not.toContain('example.com');
 await page.reload();await page.locator('#pass').fill('Synthetic vault passphrase 2026');await page.locator('#unlockBtn').click();await expect(page.locator('#cards h3')).toHaveText('Renamed Planner');await expect(page.locator('#favCount')).toHaveText('1');
 await page.locator('#cards summary').click();await page.locator('#cards').getByRole('button',{name:'Archive',exact:true}).click();await expect(page.locator('#total')).toHaveText('0');await page.locator('[data-view=archive]').click();await expect(page.locator('#appViewTitle')).toHaveText('Archive');await page.getByRole('button',{name:'Restore',exact:true}).click();await expect(page.locator('#cards')).toContainText('Archive is empty');await page.locator('[data-view=all]').click();
 // A failed write keeps the visible saved data and the encrypted vault intact.
 const beforeFailure=await page.evaluate(()=>localStorage.getItem('st_vault_v1_testmember'));
 await page.evaluate(()=>{const original=Storage.prototype.setItem;Storage.prototype.setItem=function(k,v){if(k.startsWith('st_vault_v1_'))throw new DOMException('Synthetic full storage','QuotaExceededError');return original.call(this,k,v)}});
 await page.getByRole('button',{name:'Unpin Renamed Planner',exact:true}).click();await expect(page.locator('#saveState')).toHaveText('Changes not saved');await expect(page.locator('#message')).toContainText('Not saved:');await expect(page.locator('#favCount')).toHaveText('1');expect(await page.evaluate(()=>localStorage.getItem('st_vault_v1_testmember'))).toBe(beforeFailure);
 for(const width of [320,360,768,1440]){await page.setViewportSize({width,height:900});expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBeTruthy();if(width<760){const apps=await page.locator('.content').boundingBox(),tools=await page.locator('#workspaceSide').boundingBox();expect(apps.y).toBeLessThan(tools.y)}}
 await page.locator('#lock').click();await expect(page.locator('#cards article')).toHaveCount(0);await expect(page.locator('#saveState')).toBeEmpty();await expect(page.locator('#workspace')).toBeHidden();expect(errors).toEqual([]);
});

test('published creations have direct product pages with shared saved preferences',async({page})=>{
 const errors=[];page.on('pageerror',e=>errors.push(e.message));
 await page.route('https://script.google.com/**',r=>r.fulfill({json:{ok:true,page:{links:[{label:'Travel | Travel Planner | Plan together.\nTrack shared expenses.',url:'https://example.com/travel'},{label:'Travel | Trip Notes | Keep travel notes together.',url:'https://example.com/notes'},{label:'Public contact | Contact | Public form',url:'https://example.com/contact'}]}},headers:{'access-control-allow-origin':'*'}}));
 await page.goto(base+'/in/');const title=page.locator('#grid h3').getByRole('link',{name:'Travel Planner',exact:true});await expect(title).toHaveAttribute('href',/\/in\/product\/\?app=/);await page.locator('#grid article').first().getByRole('button',{name:'Details',exact:true}).click();const full=page.getByRole('link',{name:'Full product page',exact:true});const address=await full.getAttribute('href');await full.click();
 await expect(page.locator('#productTitle')).toHaveText('Travel Planner');await expect(page.locator('#productDescription')).toContainText('Track shared expenses.');await expect(page.locator('#productOpen')).toHaveAttribute('href','https://example.com/travel');await expect(page).toHaveTitle('Travel Planner | SutarTech Innovations');await expect(page.locator('#productMedia')).toBeHidden();await expect(page.locator('#relatedGrid h3')).toHaveText('Trip Notes');
 await page.getByRole('button',{name:'Save Travel Planner',exact:true}).click();await expect(page.getByRole('button',{name:'Remove saved Travel Planner',exact:true})).toHaveAttribute('aria-pressed','true');
 await page.evaluate(()=>{Object.defineProperty(navigator,'share',{configurable:true,value:undefined});Object.defineProperty(navigator,'clipboard',{configurable:true,value:undefined})});await page.locator('#productShare').click();await expect(page.locator('#copyFallback')).toBeVisible();await expect(page.locator('#copyAddress')).toHaveValue(address);expect(new URL(address).searchParams.get('app')).toBe('https://example.com/travel');
 for(const width of [320,360,768,1440]){await page.setViewportSize({width,height:900});expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBeTruthy();}
 await page.locator('#relatedGrid').getByRole('link',{name:'Trip Notes',exact:true}).click();await expect(page.locator('#productTitle')).toHaveText('Trip Notes');await page.goto(base+'/in/');await page.getByRole('button',{name:'Saved products',exact:true}).click();await expect(page.locator('#grid article')).toHaveCount(1);await expect(page.locator('#grid h3')).toHaveText('Travel Planner');expect(errors).toEqual([]);
});

test('product links reject unpublished destinations and render publisher text safely',async({page})=>{
 const requests=[];await page.addInitScript(()=>{sessionStorage.setItem('st_token','synthetic-private-token')});
 await page.route('https://script.google.com/**',r=>{requests.push(r.request().url()+' '+r.request().postData());return r.fulfill({json:{ok:true,page:{links:[{label:'Tools | <img src=x> | <script>unsafe()</script>',url:'https://example.com/tool'},{label:'Public contact | Contact | Public form',url:'https://example.com/contact'}]}},headers:{'access-control-allow-origin':'*'}})});
 for(const url of ['https://unpublished.example/','https://example.com/contact','javascript:alert(1)','https://user:password@example.com/tool']){await page.goto(base+'/in/product/?app='+encodeURIComponent(url));await expect(page.locator('#productNotice')).toBeVisible();await expect(page.locator('#productArticle')).toBeHidden();await expect(page.locator('#productOpen')).not.toHaveAttribute('href',/.+/);expect(page.url()).toContain('/in/product/')}
 await page.goto(base+'/in/product/?app='+encodeURIComponent('https://example.com/tool'));await expect(page.locator('#productTitle')).toHaveText('<img src=x>');await expect(page.locator('#productDescription')).toHaveText('<script>unsafe()</script>');await expect(page.locator('#productArticle script')).toHaveCount(0);await expect(page.locator('#productTitle img')).toHaveCount(0);expect(requests.every(s=>!s.includes('synthetic-private-token'))).toBeTruthy();
});

test('product pages retry catalogue failures and show only approved screenshots',async({page})=>{
 let attempt=0;await page.route('https://script.google.com/**',r=>{attempt++;return r.fulfill({status:attempt===1?503:200,json:attempt===1?{ok:false,error:'Synthetic outage'}:{ok:true,page:{links:[{label:'Tools | Gallery tool | Published description',url:'https://example.com/tool'}]}},headers:{'access-control-allow-origin':'*'}})});
 await page.route('**/in/media/catalogue.json',r=>r.fulfill({json:{version:1,products:[{url:'https://example.com/tool',screenshots:[{src:'/in/media/example.png',alt:'Approved sample screen',width:1,height:1},{src:'https://example.com/unapproved.png',alt:'External screen',width:1,height:1}]}]}}));await page.route('**/in/media/example.png',r=>r.fulfill({contentType:'image/png',body:Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+jRZkAAAAASUVORK5CYII=','base64')}));
 await page.goto(base+'/in/product/?app='+encodeURIComponent('https://example.com/tool'));await expect(page.locator('#noticeTitle')).toHaveText('Unable to load application');await page.getByRole('button',{name:'Retry',exact:true}).click();await expect(page.locator('#productTitle')).toHaveText('Gallery tool');await expect(page.locator('#productMedia img')).toHaveCount(1);await expect(page.getByAltText('Approved sample screen')).toBeVisible();await expect(page.getByAltText('External screen')).toHaveCount(0);
});

test('a slow optional screenshot catalogue does not block application details',async({page})=>{
 await page.route('**/in/media/catalogue.json',()=>{});
 await page.goto(base+'/in/product/?app='+encodeURIComponent('https://example.com/'));
 await expect(page.locator('#productArticle')).toBeVisible();await expect(page.locator('#productTitle')).toHaveText('Sample project');await expect(page.locator('#productOpen')).toHaveAttribute('href','https://example.com/');await expect(page.locator('#productLoading')).toBeHidden();
});

test('public editing reviews changes, points to invalid fields and writes only after publication',async({page})=>{
 const {openPublicEditor}=await import('./public-editor-fixture.mjs'),{writes}=await openPublicEditor(page);
 const first=page.locator('[data-public-row="0"]');await first.locator('[data-product=name]').fill('Updated App');await first.locator('textarea[data-product=description]').fill('First line\nSecond line');await first.locator('[data-bind="links.0.url"]').fill('http://example.com/updated');
 await expect(first.locator('[data-bind="links.0.url"]')).toHaveAttribute('aria-invalid','true');await expect(page.locator('#publicValidationSummary')).toContainText('1 formatting issue');
 await page.getByRole('button',{name:'Review & publish',exact:true}).click();const dialog=page.locator('#publicReviewDialog');await expect(dialog).toBeVisible();await expect(page.locator('#confirmPublicPublish')).toBeDisabled();await dialog.getByRole('button',{name:/Creations entry 1: enter a valid HTTPS/}).click();await expect(dialog).toHaveCount(0);await expect(first.locator('[data-bind="links.0.url"]')).toBeFocused();
 await first.locator('[data-bind="links.0.url"]').fill('https://example.com/updated');await expect(first.locator('.public-row-feedback')).toHaveCount(0);await page.getByRole('button',{name:'Review & publish',exact:true}).click();await expect(dialog.locator('[data-change-type=updated]')).toHaveCount(1);await expect(dialog).toContainText('Original first description');await expect(dialog).toContainText('First line\nSecond line');await dialog.getByRole('button',{name:'Keep editing',exact:true}).click();expect(writes).toHaveLength(0);
 await page.getByRole('button',{name:'Review & publish',exact:true}).click();await page.locator('#confirmPublicPublish').click();await expect(page.locator('#publicationMessage')).toHaveText('Public website updated.');expect(writes).toHaveLength(1);expect(writes[0].patch.links[0]).toMatchObject({label:'Tools | Updated App | First line\nSecond line',url:'https://example.com/updated'});await expect(page.locator('#chip')).toHaveText('Live');
});

test('publication retains newer edits and failed or stale reviews cannot discard them',async({page})=>{
 const {openPublicEditor}=await import('./public-editor-fixture.mjs');let release,hold=true;
 const {writes}=await openPublicEditor(page,async(p,c)=>hold?await new Promise(resolve=>{release=()=>resolve({ok:true,page:{...c,...p.patch}})}):{ok:false,error:'Synthetic publication failure'});
 await page.locator('[data-public-row="0"] textarea').fill('First published edit');await page.getByRole('button',{name:'Review & publish',exact:true}).click();await page.locator('#confirmPublicPublish').click();await expect.poll(()=>writes.length).toBe(1);await page.locator('[data-public-row="0"] [data-product=name]').fill('Later unpublished name');release();
 await expect(page.locator('#publicationMessage')).toContainText('Newer edits remain');await expect(page.locator('[data-public-row="0"] [data-product=name]')).toHaveValue('Later unpublished name');await expect(page.locator('#chip')).toContainText('unpublished');
 hold=false;await page.getByRole('button',{name:'Review & publish',exact:true}).click();await expect(page.locator('#publicReviewDialog')).toContainText('First published edit');await page.locator('#confirmPublicPublish').click();await expect(page.locator('#publicationMessage')).toContainText('Could not publish: Synthetic publication failure');await expect(page.locator('[data-public-row="0"] [data-product=name]')).toHaveValue('Later unpublished name');expect(writes).toHaveLength(2);
 await page.getByRole('button',{name:'Review & publish',exact:true}).click();await page.evaluate(()=>{const input=document.querySelector('[data-public-row="0"] [data-product=name]');input.value='Changed after review';input.dispatchEvent(new Event('input',{bubbles:true}))});await page.locator('#confirmPublicPublish').click();await expect(page.locator('.review-status')).toContainText('The draft changed');await expect(page.locator('#confirmPublicPublish')).toBeDisabled();expect(writes).toHaveLength(2);await page.getByRole('button',{name:'Keep editing',exact:true}).click();await expect(page.locator('[data-public-row="0"] [data-product=name]')).toHaveValue('Changed after review');
});

test('review includes featured order and other page settings, and remains readable on phones',async({page})=>{
 const {openPublicEditor}=await import('./public-editor-fixture.mjs'),{writes}=await openPublicEditor(page);
 await page.getByRole('button',{name:'Review & publish',exact:true}).click();await expect(page.locator('#publicReviewDialog')).toContainText('No content changes');await expect(page.locator('#confirmPublicPublish')).toBeDisabled();await page.getByRole('button',{name:'Keep editing',exact:true}).click();
 await page.getByRole('button',{name:'Make featured',exact:true}).click();await page.getByRole('button',{name:'Review & publish',exact:true}).click();await expect(page.locator('.review-order')).toHaveText('Display order changed · Creations');await expect(page.locator('.review-featured')).toContainText('Second App');
 for(const width of [320,360,768,1440]){await page.setViewportSize({width,height:900});expect(await page.locator('#publicReviewDialog').evaluate(d=>d.scrollWidth<=d.clientWidth)).toBeTruthy();}
 await page.getByRole('button',{name:'Keep editing',exact:true}).click();await page.getByRole('button',{name:'Profile',exact:true}).click();await page.locator('[data-bind="profile.name"]').fill('New public name');await page.getByRole('button',{name:'Review & publish',exact:true}).click();await page.getByText('Profile settings changed',{exact:true}).click();await expect(page.locator('.review-setting')).toContainText('Public catalogue');await expect(page.locator('.review-setting')).toContainText('New public name');expect(writes).toHaveLength(0);
});
