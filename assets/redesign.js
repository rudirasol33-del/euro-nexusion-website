/* Progressive catalogue interaction. No external services or tracking. */
(() => {
  'use strict';
  const search=document.querySelector('#portfolio-search');
  const chips=[...document.querySelectorAll('[data-category]')];
  const cards=[...document.querySelectorAll('.en-product')];
  let selected='all';
  const language=()=>document.documentElement.lang==='en'?'en':'de';
  const normalize=s=>s.toLocaleLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').trim();
  function filter(){
    const query=normalize(search?.value||'');
    let visible=0;
    cards.forEach(card=>{
      const show=(selected==='all'||card.dataset.group===selected)&&(!query||normalize(card.dataset.search+' '+card.textContent).includes(query));
      card.hidden=!show;
      if(show)visible++;
    });
    const status=document.querySelector('.en-result-count');
    if(status)status.textContent=language()==='de'?`${visible} ${visible===1?'Produktbereich':'Produktbereiche'}`:`${visible} product ${visible===1?'category':'categories'}`;
    const empty=document.querySelector('.en-no-results');
    if(empty)empty.hidden=visible!==0;
  }
  chips.forEach(chip=>chip.addEventListener('click',()=>{
    selected=chip.dataset.category;
    chips.forEach(button=>{const active=button===chip;button.classList.toggle('is-selected',active);button.setAttribute('aria-pressed',String(active));});
    filter();
  }));
  search?.addEventListener('input',filter);
  function labels(){
    const lang=language();
    document.querySelectorAll('[data-placeholder-de]').forEach(el=>{el.placeholder=el.dataset[lang==='de'?'placeholderDe':'placeholderEn'];});
    document.querySelectorAll('[data-label-de]').forEach(el=>{el.setAttribute('aria-label',el.dataset[lang==='de'?'labelDe':'labelEn']);});
    document.querySelectorAll('[data-alt-de]').forEach(el=>{el.alt=el.dataset[lang==='de'?'altDe':'altEn'];});
    const menu=document.querySelector('#menuBtn');
    if(menu){const open=menu.getAttribute('aria-expanded')==='true';menu.setAttribute('aria-label',lang==='de'?(open?'Menü schließen':'Menü öffnen'):(open?'Close menu':'Open menu'));}
    filter();
  }
  new MutationObserver(labels).observe(document.documentElement,{attributes:true,attributeFilter:['lang']});
  const menu=document.querySelector('#menuBtn'),nav=document.querySelector('.siteHeader .links');
  if(menu)new MutationObserver(labels).observe(menu,{attributes:true,attributeFilter:['aria-expanded']});
  function closeMenu(){if(!nav?.classList.contains('open'))return;nav.classList.remove('open');menu?.setAttribute('aria-expanded','false');if(menu)menu.textContent='☰';}
  document.addEventListener('keydown',event=>{if(event.key==='Escape'&&nav?.classList.contains('open')){closeMenu();menu?.focus();}});
  document.addEventListener('click',event=>{if(!event.target.closest('.siteHeader'))closeMenu();});
  nav?.addEventListener('click',event=>{if(event.target.closest('a'))closeMenu();});
  // The hero remains usable even if an image cannot be decoded.
  const photo=document.querySelector('.en-hero-photo');
  photo?.addEventListener('error',()=>{photo.removeAttribute('srcset');photo.closest('picture')?.querySelectorAll('source').forEach(el=>el.remove());if(!photo.src.endsWith('/assets/images/data-center.webp'))photo.src='assets/images/data-center.webp';},{once:true});
  // Save battery: CSS scenes pause whenever their section is outside the viewport.
  function syncMotionSources(){
    document.querySelectorAll('.motionAsset').forEach(img=>{
      const paused=document.hidden||document.body.classList.contains('motionPaused')||!!img.closest('.en-offscreen');
      const next=paused?img.dataset.still:img.dataset.motion;
      if(next&&img.getAttribute('src')!==next)img.src=next;
    });
  }
  if('IntersectionObserver' in window){
    const observer=new IntersectionObserver(entries=>{entries.forEach(entry=>entry.target.classList.toggle('en-offscreen',!entry.isIntersecting));syncMotionSources();},{rootMargin:'120px'});
    document.querySelectorAll('.en-hero,.logisticsBand,.tradeFlight').forEach(el=>observer.observe(el));
  }
  new MutationObserver(syncMotionSources).observe(document.body,{attributes:true,attributeFilter:['class']});
  const visibility=()=>{document.body.classList.toggle('en-tab-hidden',document.hidden);syncMotionSources();};
  document.addEventListener('visibilitychange',visibility);visibility();labels();
})();
