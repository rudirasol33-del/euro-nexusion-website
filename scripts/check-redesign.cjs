/* Behaviour and shipped-asset checks; browser layout remains a separate verification. */
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const root=path.resolve(__dirname,'..'),read=p=>fs.readFileSync(path.join(root,p),'utf8');
const home=read('assets/home-redesign.html'),index=read('index.html');
const decode=s=>s.replace(/&amp;/g,'&').replace(/&quot;/g,'"').replace(/&#39;/g,"'").replace(/&lt;/g,'<').replace(/&gt;/g,'>');
const attrs=s=>Object.fromEntries([...s.matchAll(/([\w-]+)="([^"]*)"/g)].map(m=>[m[1],decode(m[2])]));
const data=a=>Object.fromEntries(Object.entries(a).filter(([k])=>k.startsWith('data-')).map(([k,v])=>[k.slice(5).replace(/-([a-z])/g,(_,c)=>c.toUpperCase()),v]));
const articles=[...home.matchAll(/<article\b([^>]*class="en-product"[^>]*)>([\s\S]*?)<\/article>/g)];
assert.equal(articles.length,6,'The initial catalogue must contain six complete categories');
for(const [,attribute,markup] of articles){
  assert.ok(attrs(attribute)['data-group'],'Each product category needs a usable filter group');
  const link=attrs(markup.match(/<a\b([^>]+)>/)[1]).href;
  const url=new URL(link,'https://euro-nexusion.de/');
  assert.equal(url.pathname,'/contact.html');assert.ok(url.searchParams.get('request')?.startsWith('Produktbereich: '),'RFQ must preserve category context');
  for(const image of markup.matchAll(/<img\b([^>]+)>/g))assert.ok(fs.existsSync(path.join(root,attrs(image[1]).src)),'Catalogue image must ship locally');
}
const clientTemplate=read('assets/app.js').match(/^const HOME=(.+);$/m);
assert.ok(clientTemplate,'Missing client homepage template');
assert.equal(JSON.parse(clientTemplate[1]),home,'Crawler and client homepage must use the same content');
assert.equal(index.match(/<main[^>]*id="initial-content"[^>]*>([\s\S]*?)<\/main>/)[1].trim(),home.trim(),'Built index must match source');
function webpDimensions(file){
  const b=fs.readFileSync(path.join(root,file));assert.equal(b.toString('ascii',0,4),'RIFF');assert.equal(b.toString('ascii',8,12),'WEBP');
  for(let i=12;i+8<=b.length;){
    const tag=b.toString('ascii',i,i+4),size=b.readUInt32LE(i+4),p=i+8;
    if(tag==='VP8X')return [1+b.readUIntLE(p+4,3),1+b.readUIntLE(p+7,3)];
    if(tag==='VP8L'){assert.equal(b[p],47);const bits=b.readUInt32LE(p+1);return [(bits&16383)+1,((bits>>>14)&16383)+1];}
    if(tag==='VP8 '){assert.equal(b.toString('hex',p+3,p+6),'9d012a');return [b.readUInt16LE(p+6)&16383,b.readUInt16LE(p+8)&16383];}
    i=p+size+(size&1);
  }
  throw Error('Unsupported or truncated WebP: '+file);
}
assert.deepEqual(webpDimensions('assets/hero/server-racks-3840.webp'),[3840,2160],'Shipped hero must contain real 4K pixel dimensions');
for(const width of [960,1920,3840]){
  assert.ok(home.includes(`server-racks-${width}.webp ${width}w`),'Responsive hero source missing');
  assert.equal(webpDimensions(`assets/hero/server-racks-${width}.webp`)[0],width);
}
const observers=[];
class Element {
  constructor(a={},text=''){
    this.attributes={...a};this.dataset=data(a);this.textContent=text;this.listeners={};this.hidden=false;this.value='';
    const classes=new Set((a.class||'').split(/\s+/).filter(Boolean));
    this.classList={contains:k=>classes.has(k),remove:k=>classes.delete(k),toggle:(k,on)=>{on=on===undefined?!classes.has(k):on;on?classes.add(k):classes.delete(k);return on;}};
  }
  addEventListener(type,fn){(this.listeners[type]??=[]).push(fn);}
  emit(type,event={}){for(const fn of this.listeners[type]||[])fn({target:this,...event});}
  getAttribute(k){return this.attributes[k]??null;}
  setAttribute(k,v){this.attributes[k]=String(v);}
  closest(){return null;}
  focus(){this.focused=true;}
}
class MutationObserver {constructor(fn){this.fn=fn;}observe(target,options){observers.push({target,options,fn:this.fn});}}
const search=new Element(attrs(home.match(/<input\b([^>]*id="portfolio-search"[^>]*)>/)[1]));
const chips=[...home.matchAll(/<button\b([^>]*data-category="[^"]+"[^>]*)>/g)].map(m=>new Element(attrs(m[1])));
const cards=articles.map(([,a,m])=>new Element(attrs(a),decode(m.replace(/<[^>]*>/g,' '))));
const count=new Element(),empty=new Element(),menu=new Element({'aria-expanded':'false'}),nav=new Element(),html={lang:'de'},body=new Element();
const labelled=new Element({'data-label-de':'Hauptnavigation','data-label-en':'Main navigation'});
const alt=new Element({'data-alt-de':'Arbeitsplatz','data-alt-en':'Workplace'});
const motion=new Element({'src':'moving.webp','data-motion':'moving.webp','data-still':'still.webp'});
Object.defineProperty(motion,'src',{get(){return this.attributes.src;},set(v){this.attributes.src=v;}});
const one={'#portfolio-search':search,'.en-result-count':count,'.en-no-results':empty,'#menuBtn':menu,'.siteHeader .links':nav};
const many={'[data-category]':chips,'.en-product':cards,'[data-placeholder-de]':[search],'[data-label-de]':[labelled],'[data-alt-de]':[alt],'.motionAsset':[motion]};
const document={documentElement:html,body,hidden:false,listeners:{},querySelector:s=>one[s]||null,querySelectorAll:s=>many[s]||[],addEventListener:Element.prototype.addEventListener,emit:Element.prototype.emit};
vm.runInNewContext(read('assets/redesign.js'),{document,window:{},MutationObserver,URL,console},{filename:'redesign.js'});
const visible=()=>cards.filter(c=>!c.hidden);
const click=key=>{const chip=chips.find(c=>c.dataset.category===key);assert.ok(chip);chip.emit('click');return chip;};
assert.equal(visible().length,6);assert.equal(count.textContent,'6 Produktbereiche');assert.equal(empty.hidden,true);
const security=click('security');assert.equal(visible().length,1);assert.equal(visible()[0].dataset.group,'security');assert.equal(security.getAttribute('aria-pressed'),'true');
search.value='Cisco';search.emit('input');assert.equal(visible().length,0,'Category and search must combine, not override one another');assert.equal(empty.hidden,false);
click('all');assert.equal(visible().length,1);assert.ok(visible()[0].textContent.includes('WLAN'));
search.value='ENDGERATE';search.emit('input');assert.equal(visible().length,1,'Search should match case and German umlauts');
search.value='not-a-real-category';search.emit('input');assert.equal(visible().length,0);assert.equal(empty.hidden,false);
search.value='';search.emit('input');assert.equal(visible().length,6);assert.equal(empty.hidden,true);
html.lang='en';observers.find(o=>o.target===html).fn();
assert.equal(count.textContent,'6 product categories');assert.equal(search.placeholder,'Search product categories');assert.equal(labelled.getAttribute('aria-label'),'Main navigation');assert.equal(alt.alt,'Workplace');
nav.classList.toggle('open',true);menu.setAttribute('aria-expanded','true');observers.find(o=>o.target===menu).fn();assert.equal(menu.getAttribute('aria-label'),'Close menu');
document.emit('keydown',{key:'Escape'});assert.equal(nav.classList.contains('open'),false);assert.equal(menu.getAttribute('aria-expanded'),'false');assert.equal(menu.focused,true);
document.hidden=true;document.emit('visibilitychange');assert.equal(motion.src,'still.webp','Hidden tabs must not leave animated image sources running');
document.hidden=false;document.emit('visibilitychange');assert.equal(motion.src,'moving.webp');
body.classList.toggle('motionPaused',true);observers.find(o=>o.target===body).fn();assert.equal(motion.src,'still.webp');
console.log('PASS: crawler/client parity, six catalogue categories, contextual RFQs, local responsive 4K asset, real filter/search/no-results, EN labels, Escape menu and motion-source pause.');
console.log('LIMIT: DOM stubs do not verify CSS layout, visual quality, rendering performance or real form delivery.');
