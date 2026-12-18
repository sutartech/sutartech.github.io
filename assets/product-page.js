/* Public catalogue details only. Query parameters never become launch destinations. */
(()=>{'use strict';
 const $=id=>document.getElementById(id),element=STCatalogue.element;let product=null,request=0;
 const defaultTitle='Application details | SutarTech Innovations';
 function saved(){try{const data=JSON.parse(localStorage.getItem('st_public_saved')||'[]');return new Set(Array.isArray(data)?data.filter(x=>typeof x==='string').slice(0,200):[])}catch(e){return new Set()}}
 const productKey=x=>JSON.stringify([x.label,x.category,x.url]);
 function paintSaved(){const on=product&&saved().has(productKey(product));$('productSave').setAttribute('aria-pressed',String(!!on));$('productSave').textContent=on?'★ Saved':'☆ Save';$('productSave').setAttribute('aria-label',(on?'Remove saved ':'Save ')+(product?.label||'application'))}
 function unavailable(title,text,retry=false){product=null;$('productLoading').hidden=true;$('productArticle').hidden=true;$('productNotice').hidden=false;$('noticeTitle').textContent=title;$('noticeText').textContent=text;$('productStatus').textContent='';$('retryProduct').hidden=!retry;$('breadcrumbName').textContent='Application details';document.title=defaultTitle;document.querySelector('link[rel=canonical]').href='https://sutartech.github.io/in/product/';$('productOpen').removeAttribute('href');STProductMedia.clear($('productMedia'))}
 async function render(x,rows,id){
  product=x;$('productNotice').hidden=true;
  $('productTitle').textContent=x.label;$('breadcrumbName').textContent=x.label;$('productCategory').textContent=x.category;$('productMark').textContent=x.label.slice(0,2).toUpperCase();$('productDestination').textContent=new URL(x.url).hostname;
  $('productDescription').textContent=x.description||'A description has not been published yet. Open the application to learn more.';$('factCategory').textContent=x.category;$('factDestination').textContent=new URL(x.url).hostname;
  $('productOpen').href=x.url;$('productOpen').setAttribute('aria-label','Open '+x.label+' in a new tab');document.title=x.label+' | SutarTech Innovations';document.querySelector('meta[name=description]').content=(x.description||'Explore '+x.label+', a published SutarTech creation.').slice(0,180);
  const address=new URL(STProductLinks.href(x));document.querySelector('link[rel=canonical]').href=new URL(address.pathname+address.search,'https://sutartech.github.io').href;
  $('copyAddress').value=address.href;$('copyFallback').hidden=true;$('productActionStatus').textContent='';paintSaved();let mediaTimer;await Promise.race([STProductMedia.show($('productMedia'),x),new Promise(resolve=>{mediaTimer=setTimeout(resolve,1500)})]);clearTimeout(mediaTimer);if(id!==request||product!==x)return;
  const related=rows.filter(y=>y.url!==x.url&&y.category===x.category).slice(0,3),grid=$('relatedGrid');grid.replaceChildren();$('relatedProducts').hidden=!related.length;
  for(const other of related){const card=element('article','product-panel'),heading=element('h3'),link=element('a','',other.label);link.href=STProductLinks.href(other);heading.append(link);card.append(element('p','product-eyebrow',other.category),heading);if(other.description)card.append(element('p','muted small',other.description.slice(0,160)));grid.append(card)}
  $('productStatus').textContent='';$('productLoading').hidden=true;$('productArticle').hidden=false;
 }
 async function load(){
  const id=++request;product=null;$('productLoading').hidden=false;$('productArticle').hidden=true;$('productNotice').hidden=true;$('productStatus').textContent='Loading application details…';$('productOpen').removeAttribute('href');STProductMedia.clear($('productMedia'));
  const params=new URLSearchParams(location.search),raw=params.get('app'),name=params.get('name');let address;
  if(!raw)return unavailable('Choose an application','Select a published application from the catalogue to view its details.');
  try{const u=new URL(raw);if(raw.length>4096||u.protocol!=='https:'||u.username||u.password)throw Error();address=u.href}catch(e){return unavailable('Application unavailable','This application link is invalid. Browse the catalogue for a current link.')}
  try{const data=STCatalogue.split(await API.publicPage('innovations'));if(id!==request)return;const candidates=data.products.filter(x=>x.url===address);let matches=name?candidates.filter(x=>x.label===name):candidates;if(!matches.length&&candidates.length===1)matches=candidates;
   if(matches.length!==1)return unavailable('Application unavailable','This application is no longer listed here, or the link does not identify a single published creation. Browse the catalogue for the latest collection.');
   await render(matches[0],data.products,id)
  }catch(e){if(id===request)unavailable('Unable to load application','The public catalogue could not be retrieved. Please try again.',true)}
 }
 $('retryProduct').onclick=load;
 $('productSave').onclick=()=>{if(!product)return;const list=saved(),key=productKey(product),wasSaved=list.has(key);if(wasSaved)list.delete(key);else{if(list.size>=200){$('productActionStatus').textContent='Your saved list is full. Remove an item before saving another.';return}list.add(key)}try{localStorage.setItem('st_public_saved',JSON.stringify([...list]));paintSaved();$('productActionStatus').textContent=wasSaved?'Removed from your saved products.':'Saved in this browser. Find it under Saved products in the catalogue.'}catch(e){$('productActionStatus').textContent='Could not save in this browser. Check whether browser storage is available.'}};
 $('productShare').onclick=async()=>{if(!product)return;const x=product,url=STProductLinks.href(x);$('copyFallback').hidden=true;$('productActionStatus').textContent='';try{if(navigator.share){await navigator.share({title:x.label,url});return}if(navigator.clipboard){await navigator.clipboard.writeText(url);$('productActionStatus').textContent='Page link copied.';return}throw Error()}catch(e){if(e.name==='AbortError')return;$('copyAddress').value=url;$('copyFallback').hidden=false;$('copyAddress').focus();$('copyAddress').select();$('productActionStatus').textContent='Copy the page link below.'}};
 window.addEventListener('storage',e=>{if(e.key==='st_public_saved'&&product)paintSaved()});load();
})();
