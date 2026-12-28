(()=>{
 const hero=document.querySelector('.hero-reference');
 if(!hero)return;
 const header=document.querySelector('.siteHeader');
 const place=()=>{const banner=document.querySelector('.consentBanner');if(banner&&header&&banner.previousElementSibling!==header)header.after(banner)};
 if(header){new MutationObserver(place).observe(document.body,{childList:true});place()}
 const video=document.createElement('video');
 video.muted=true;video.playsInline=true;video.preload='none';video.poster='assets/film/harbour.webp';
 video.src='assets/film/route-'+(matchMedia('(max-width:899px)').matches?'768':'1440')+'.mp4';
 hero.querySelector('.reference-photo').append(video);
 const bar=document.createElement('div');bar.className='route-controls';
 bar.innerHTML='<button type="button"><svg viewBox="0 0 16 16" aria-hidden="true"><path/></svg><span></span></button><a href="assets/film/Euro-Nexusion-4K.mp4" target="_blank" rel="noopener"><span data-de="Film in 4K" data-en="Watch in 4K">Film in 4K</span><svg viewBox="0 0 16 16" aria-hidden="true"><path d="M3 13 13 3M4 3h9v9"/></svg></a>';
 hero.querySelector('.hero-reference-wrap').append(bar);
 const button=bar.querySelector('button'),label=button.querySelector('span');
 function update(){const idle=video.paused||video.ended;label.dataset.de=idle?'Film starten':'Pause';label.dataset.en=idle?'Play film':'Pause';label.textContent=label.dataset[document.documentElement.lang]||label.dataset.de;button.querySelector('path').setAttribute('d',idle?'M4 2L13 8 4 14Z':'M5 2V14M11 2V14')}
 const play=()=>video.play().catch(update);
 for(const name of ['playing','pause','ended'])video.addEventListener(name,update);
 button.onclick=()=>video.paused?play():video.pause();
 update();
 const paused=()=>document.body.classList.contains('motionPaused')||matchMedia('(prefers-reduced-motion:reduce)').matches;
 if(!paused()&&!navigator.connection?.saveData)play();
 new MutationObserver(()=>{if(paused())video.pause()}).observe(document.body,{attributes:true,attributeFilter:['class']});
 new IntersectionObserver(([entry])=>{if(!entry.isIntersecting)video.pause()}).observe(hero);
 const globalButton=document.querySelector('.motionToggle');
 if(globalButton){const band=document.querySelector('.logisticsBand .wrap');if(band){band.append(globalButton);globalButton.style.cssText='position:static;display:flex;margin-top:24px;font-size:14px;border-radius:8px;align-items:center;gap:8px;min-height:44px'}}
 document.querySelectorAll('.eyebrow,.ej-kicker,.ej-mobile-head').forEach(el=>{if(!el.children.length&&!el.dataset.de){const phrases={'SOURCING / DELIVERY':['Beschaffung und Lieferung','Sourcing and delivery'],'GERMANY · EUROPE · WORLDWIDE':['Deutschland, Europa und weltweit','Germany, Europe and worldwide'],'ONE CONNECTED ECOSYSTEM':['IT-Infrastruktur','IT infrastructure'],'EURO NEXUSION ASSISTANT':['Euro Nexusion Assistent','Euro Nexusion assistant']};const pair=phrases[el.textContent.trim()];if(pair){[el.dataset.de,el.dataset.en]=pair;el.textContent=pair[document.documentElement.lang==='en'?1:0]}}});
})();