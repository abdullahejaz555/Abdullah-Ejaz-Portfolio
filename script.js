/* Abdullah Ejaz — Portfolio V6 interactions */
(() => {
'use strict';

/* ------------------------------------------------------------------ data */
const PROJECTS=[["Tickblaze","Trading Tech · WordPress","https://tickblaze.com/"],["PropShopTrader","Trading Platform · WordPress","https://propshoptrader.com/"],["Hat Creek Training","Training · WordPress","https://www.hatcreektraining.com/"],["MI Furniture","Furniture · WordPress","https://mi-furniture.co.uk/"],["Hygrove Contracting","Construction · GHL","https://hygrovecontracting.com/"],["Crescent Park Plumbing","Home Services · GHL","https://www.crescentparkplumbing.com/home"],["Rutland Plumbing","Plumbing · GHL","https://rutlandplumbing.ca/home"],["Gennari Partners","Coaching · GHL","https://gennaripartners.com/home"],["Elevated Roofing","Roofing · GHL","https://elevatedroofingsolutions.ca/home"],["School of Threaded Arts","Education Funnel","https://schoolofthreadedarts.com/cksr"],["Hook Agency","Lead Gen Funnel","https://go.hookagency.com/get-more-leads"],["Vehicle Response Training","Safety Funnel","https://go.vehicleresponsetraining.com/safety-training-1473"],["Edge Electric","Electrical · GHL","https://edgeelectric.ca/"],["Jaybird Media","Production · GHL","https://jaybirdmedia.ca/"],["Mentoring w/ Mentees","Coaching Funnel","https://mentoringwiththementees.org/"],["Tattoo Trade School","Education Hub","https://tattootradeschool.com/"],["Move the Needle","Campaign Funnel","https://tattootradeschool.com/move-the-needle247943"],["Crash to Cash","Lead Gen · GHL","https://go.crashtocash.com/"],["ElevateMD","Health Funnel","https://link.elevatemd.com/emd-pro"],["Her Influence Academy","Masterclass Funnel","https://blueprint.herinfluenceacademy.com/"],["JC Formworks","Construction","https://jcformworks.ca/"],["Atmoserra","Business Website","https://www.atmoserra.ca/"],["Khurana Associates","Professional Services","https://khuranaassoc.ca/"],["Reflections Hall","Events & Venue","https://reflectionshall.ca/"],["Iron Forge","Industrial Services","https://ironforge.ca/"],["MHD Building","Construction","https://mhdbuilding.ca/"],["MWH Contracting","Contracting","https://www.mwhcontracting.ca/"],["Wyse Enterprise","Business Services","https://wyseenterprise.ca/"],["RoadQuest Driving","Driving School","https://roadquestdrivingacademy.com/"],["Hannah Fitness","Fitness & Coaching","https://www.hannahfitness.com/"],["Emria Contracting","Construction","https://emriacontracting.com/"],["Okanagan Shaped","Local Business","https://okanaganshaped.ca/"],["Silverwood Homes","Home Builder","https://silverwoodhomes.ca/"],["Rivers Edge Massage","Wellness","https://riversedgemassage.ca/"],["Arctic Snow","Snow Services","https://arcticsnow.ca/"],["J&J Construction","Construction","https://jandjconstruction.ca/"],["Vin Pearl Nail Spa","Beauty & Spa","https://vinpearlnailspa.com/"],["Mindful Money Coach","Financial Coaching","https://themindfulmoneycoach.com/"],["Emblazon Design","Business · Wix","https://www.emblazondesign.net/"],["Tessarand","Ecommerce · Shopify","https://tessarand.com/"]];
const GROUP_LABEL={WordPress:'WordPress',GHL:'GoHighLevel',Funnel:'Funnel',Other:'Website'};

/* ------------------------------------------------------------- helpers */
const $=(s,r=document)=>r.querySelector(s);
const $$=(s,r=document)=>[...r.querySelectorAll(s)];
const html=document.documentElement;
const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
const finePointer=matchMedia('(hover:hover) and (pointer:fine)').matches;
const hasGSAP=!!(window.gsap&&window.ScrollTrigger);
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const slug=s=>s.toLowerCase().replace(/&/g,'and').replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'');
const domain=u=>{try{const x=new URL(u);return x.hostname.replace(/^www\./,'')+(x.pathname!=='/'?x.pathname:'')}catch{return u}};
const group=p=>p[1].includes('WordPress')?'WordPress':p[1].includes('GHL')?'GHL':/Funnel|Masterclass|Education Hub/.test(p[1])?'Funnel':'Other';

/* Motion state shared with scene.js */
window.__motion={paused:reduced};
const setPaused=v=>{
  window.__motion.paused=v;
  html.classList.toggle('motion-paused',v);
  const b=$('#motion');
  if(b){b.setAttribute('aria-pressed',String(v));b.querySelector('b').textContent=v?'Motion off':'Motion on'}
  window.dispatchEvent(new CustomEvent('motionchange',{detail:v}));
};
setPaused(reduced);
$('#motion')?.addEventListener('click',()=>setPaused(!window.__motion.paused));

/* ------------------------------------------------- screenshots (banners)
   1) If assets/shots/manifest.json exists (created by tools/capture-screenshots.mjs),
      local images are used — fastest and most reliable.
   2) Otherwise a live screenshot is requested from WordPress mShots (free, no key).
   3) If neither works, a typographic card is shown.                       */
let LOCAL_SHOTS={};
const manifestReady=fetch('assets/shots/manifest.json',{cache:'no-cache'})
  .then(r=>r.ok?r.json():{}).then(j=>{LOCAL_SHOTS=j||{}}).catch(()=>{});

const mshot=(url,n=0)=>`https://s0.wp.com/mshots/v1/${encodeURIComponent(url)}?w=960&h=1200&vpw=1280&vph=1600${n?`&r=${n}`:''}`;

function loadShot(card){
  const img=$('.shot',card); if(!img||img.dataset.state) return;
  img.dataset.state='loading';
  const url=card.dataset.url, key=card.dataset.slug;
  let tries=0;
  const fail=()=>{card.classList.add('is-fallback');img.remove()};
  const ok=()=>{img.classList.add('loaded');card.classList.add('is-loaded')};
  if(LOCAL_SHOTS[key]){
    img.onload=ok;
    img.onerror=()=>{img.onerror=fail;img.onload=check;img.src=mshot(url)};
    img.src=LOCAL_SHOTS[key];
    return;
  }
  // mShots returns a small "generating" placeholder until the shot is ready — retry a few times.
  function check(){
    if(img.naturalWidth>=600){ok();return}
    if(++tries>5){fail();return}
    setTimeout(()=>{img.src=mshot(url,tries)},2500+tries*1500);
  }
  img.onload=check; img.onerror=fail;
  img.src=mshot(url);
}
const shotIO='IntersectionObserver' in window?new IntersectionObserver(es=>es.forEach(e=>{
  if(e.isIntersecting){shotIO.unobserve(e.target);manifestReady.then(()=>loadShot(e.target))}
}),{rootMargin:'400px 1200px'}):null;

/* ------------------------------------------------------ featured showcase */
const FEATURED=['Tickblaze','PropShopTrader','Hygrove Contracting','Her Influence Academy','Tattoo Trade School','Silverwood Homes','Elevated Roofing'];
const track=$('#showcase-track');
if(track){
  track.innerHTML=FEATURED.map((n,i)=>{const p=PROJECTS.find(x=>x[0]===n);if(!p)return'';const[name,cat,url]=p;
    return `<a class="feature" href="${esc(url)}" target="_blank" rel="noopener" data-url="${esc(url)}" data-slug="${slug(name)}" data-cursor="view">
      <span class="feature-index">${String(i+1).padStart(2,'0')}</span>
      <div class="feature-frame glow-border">
        <div class="frame-bar"><i></i><i></i><i></i><span>${esc(domain(url))}</span></div>
        <div class="frame-screen">
          <div class="shot-skeleton"></div>
          <img class="shot" alt="Homepage of ${esc(name)}" decoding="async">
          <div class="shot-fallback">${esc(name)}</div>
        </div>
        <div class="feature-info"><div><h3>${esc(name)}</h3><p>${esc(cat)}</p></div><span class="feature-cta">↗</span></div>
      </div>
    </a>`}).join('');
  $$('.feature',track).forEach(f=>shotIO?shotIO.observe(f):manifestReady.then(()=>loadShot(f)));
}

/* -------------------------------------------------------- project grid */
const root=$('#projects');
let filter='All',query='';

$$('[data-c]').forEach(s=>{const g=s.dataset.c;s.textContent=g==='All'?PROJECTS.length:PROJECTS.filter(p=>group(p)===g).length});

const HUES={WordPress:['#7fe3ff','#5b8cff'],GHL:['#b69cff','#7c5cff'],Funnel:['#ff8fd0','#c45cff'],Other:['#ffc27a','#ff7aa8']};
function cardHTML([name,cat,url]){
  const n=PROJECTS.findIndex(p=>p[2]===url)+1, g=group([name,cat,url]), [c1,c2]=HUES[g];
  return `<a class="project bubble" href="${esc(url)}" target="_blank" rel="noopener" data-url="${esc(url)}" data-slug="${slug(name)}" data-cursor="view" style="--c1:${c1};--c2:${c2};--d:${(n%5)*-1.3}s">
    <span class="bb bb1"></span><span class="bb bb2"></span><span class="bb bb3"></span>
    <div class="bubble-card tilt" data-tilt="9">
      <div class="bubble-shot">
        <div class="shot-skeleton"></div>
        <img class="shot" alt="Homepage of ${esc(name)}" decoding="async">
        <div class="shot-fallback">${esc(name)}</div>
        <span class="bubble-url"><i></i>${esc(domain(url))}</span>
        <span class="bubble-tag">${GROUP_LABEL[g]}</span>
        <span class="rise"><i></i><i></i><i></i><i></i><i></i></span>
      </div>
      <div class="bubble-body">
        <span class="bubble-num">${String(n).padStart(2,'0')}</span>
        <div class="bubble-title"><h3>${esc(name)}</h3><p>${esc(cat)}</p></div>
        <span class="bubble-go" aria-hidden="true">↗</span>
      </div>
      <div class="glare"></div>
    </div>
  </a>`;
}

function renderProjects(animate){
  const rows=PROJECTS.filter(p=>(filter==='All'||group(p)===filter)&&(p[0]+' '+p[1]).toLowerCase().includes(query));
  root.innerHTML=rows.map(cardHTML).join('')||'<p class="empty">No projects match your search. Try another name or filter.</p>';
  $('#project-count').textContent=`Showing ${String(rows.length).padStart(2,'0')} of ${PROJECTS.length} live projects`;
  $$('.project',root).forEach(c=>shotIO?shotIO.observe(c):manifestReady.then(()=>loadShot(c)));
  bindTilt(root);
  bindCursorTargets(root);
  if(hasGSAP&&!reduced){
    const cards=$$('.project',root);
    if(animate){
      gsap.fromTo(cards,{opacity:0,y:40,rotateX:-12},{opacity:1,y:0,rotateX:0,duration:.8,ease:'power3.out',stagger:.04,overwrite:true});
    }else{
      cards.forEach((c,i)=>gsap.fromTo(c,{opacity:0,y:80,rotateX:-18,transformPerspective:1200},{opacity:1,y:0,rotateX:0,duration:1.1,ease:'power3.out',delay:(i%3)*.08,
        scrollTrigger:{trigger:c,start:'top 92%',once:true}}));
    }
    ScrollTrigger.refresh();
  }
}

$$('[data-filter]').forEach(b=>b.addEventListener('click',()=>{
  filter=b.dataset.filter;
  $$('[data-filter]').forEach(x=>{x.classList.toggle('active',x===b);x.setAttribute('aria-pressed',String(x===b))});
  renderProjects(true);
}));
let qT;
$('#project-search').addEventListener('input',e=>{clearTimeout(qT);qT=setTimeout(()=>{query=e.target.value.toLowerCase().trim();renderProjects(true)},120)});

/* ---------------------------------------------------------------- tilt */
function bindTilt(scope=document){
  if(reduced||!finePointer) return;
  $$('.tilt',scope).forEach(el=>{
    if(el.dataset.tiltBound) return; el.dataset.tiltBound=1;
    const max=+el.dataset.tilt||8;
    const host=el.closest('.project')||el;
    host.addEventListener('pointermove',e=>{
      if(window.__motion.paused) return;
      const r=el.getBoundingClientRect(), x=(e.clientX-r.left)/r.width, y=(e.clientY-r.top)/r.height;
      el.classList.remove('tilt-out');el.classList.add('tilting');
      el.style.transform=`perspective(1000px) rotateX(${(.5-y)*max}deg) rotateY(${(x-.5)*max*1.2}deg) translateZ(0)`;
      el.style.setProperty('--gx',x*100+'%');el.style.setProperty('--gy',y*100+'%');
    });
    host.addEventListener('pointerleave',()=>{el.classList.remove('tilting');el.classList.add('tilt-out');el.style.transform='';setTimeout(()=>el.classList.remove('tilt-out'),700)});
  });
}
bindTilt();

/* spotlight border on service cards also works on touch-less hover */
$$('.service').forEach(s=>s.addEventListener('pointermove',e=>{const r=s.getBoundingClientRect();s.style.setProperty('--gx',(e.clientX-r.left)+'px');s.style.setProperty('--gy',(e.clientY-r.top)+'px')}));

/* -------------------------------------------------------------- cursor */
const cursor=$('.cursor');
function bindCursorTargets(scope=document){
  if(!finePointer||!cursor) return;
  $$('a,button,input',scope).forEach(el=>{
    if(el.dataset.cursorBound) return; el.dataset.cursorBound=1;
    const view=el.dataset.cursor==='view';
    el.addEventListener('pointerenter',()=>cursor.classList.add(view?'is-view':'is-link'));
    el.addEventListener('pointerleave',()=>cursor.classList.remove('is-view','is-link'));
  });
}
if(finePointer){addEventListener('pointermove',e=>{html.classList.add('has-pointer');html.style.setProperty('--mx',e.clientX+'px');html.style.setProperty('--my',e.clientY+'px')},{passive:true})}
if(finePointer&&cursor){
  const dot=$('.cursor-dot'),ring=$('.cursor-ring');
  let mx=innerWidth/2,my=innerHeight/2,rx=mx,ry=my;
  addEventListener('pointermove',e=>{mx=e.clientX;my=e.clientY;dot.style.transform=`translate(${mx}px,${my}px)`},{passive:true});
  (function loop(){rx+=(mx-rx)*.18;ry+=(my-ry)*.18;ring.style.transform=`translate(${rx}px,${ry}px)`;requestAnimationFrame(loop)})();
  bindCursorTargets();
}

/* ------------------------------------------------------------ magnetic */
if(finePointer&&!reduced){
  $$('.magnetic').forEach(el=>{
    el.addEventListener('pointermove',e=>{const r=el.getBoundingClientRect();el.style.transform=`translate(${(e.clientX-r.left-r.width/2)*.25}px,${(e.clientY-r.top-r.height/2)*.3}px)`});
    el.addEventListener('pointerleave',()=>{el.style.transition='transform .6s cubic-bezier(.22,1,.36,1)';el.style.transform='';setTimeout(()=>el.style.transition='',600)});
  });
}

/* ---------------------------------------------------------------- menu */
const menu=$('.menu-toggle'),links=$('#nav-links');
menu.addEventListener('click',()=>{const open=menu.getAttribute('aria-expanded')!=='true';menu.setAttribute('aria-expanded',open);links.classList.toggle('open',open)});
$$('a',links).forEach(a=>a.addEventListener('click',()=>{links.classList.remove('open');menu.setAttribute('aria-expanded','false')}));

/* --------------------------------------------------------- smooth scroll */
let lenis=null;
if(window.Lenis&&!reduced){
  lenis=new Lenis({duration:1.15,smoothWheel:true,easing:t=>Math.min(1,1.001-Math.pow(2,-10*t))});
  if(hasGSAP){lenis.on('scroll',ScrollTrigger.update);gsap.ticker.add(t=>lenis.raf(t*1000));gsap.ticker.lagSmoothing(0)}
  else{(function raf(t){lenis.raf(t);requestAnimationFrame(raf)})(0)}
}
$$('a[href^="#"]').forEach(a=>a.addEventListener('click',e=>{
  const id=a.getAttribute('href'); const t=id==='#top'?document.body:$(id); if(!t) return;
  if(lenis){e.preventDefault();lenis.scrollTo(id==='#top'?0:t,{offset:id==='#top'?0:-80,duration:1.4})}
}));

/* ------------------------------------------- scroll progress / nav state */
const progress=$('#progress'),nav=$('#nav');
let lastY=0;
function onScroll(){
  const y=scrollY,max=document.documentElement.scrollHeight-innerHeight;
  progress.style.transform=`scaleX(${max>0?y/max:0})`;
  nav.classList.toggle('hide',y>lastY&&y>300&&!links.classList.contains('open'));
  lastY=y;
  window.__scroll={y,p:max>0?y/max:0};
}
addEventListener('scroll',onScroll,{passive:true});onScroll();

const sectionIO=new IntersectionObserver(es=>es.forEach(e=>{if(e.isIntersecting){const id=e.target.id;$$('.nav-links a').forEach(a=>a.classList.toggle('active',a.getAttribute('href')==='#'+id))}}),{rootMargin:'-45% 0px -50% 0px'});
$$('main section[id]').forEach(s=>sectionIO.observe(s));

/* parallax chips (hero) */
if(finePointer&&!reduced){
  const chips=$$('[data-depth]');
  addEventListener('pointermove',e=>{if(window.__motion.paused)return;const x=e.clientX/innerWidth-.5,y=e.clientY/innerHeight-.5;chips.forEach(c=>{const d=+c.dataset.depth*30;c.style.transform=`translate(${x*d}px,${y*d}px)`})},{passive:true});
}

/* ------------------------------------------------- counters (no-GSAP ok) */
const counterIO=new IntersectionObserver(es=>es.forEach(e=>{
  if(!e.isIntersecting) return; counterIO.disconnect();
  $$('[data-count]').forEach(el=>{
    const n=+el.dataset.count; if(reduced){el.textContent=n;return}
    const t0=performance.now(),d=1600;
    (function tick(now){const k=Math.min(1,(now-t0)/d),v=Math.round(n*(1-Math.pow(1-k,4)));el.textContent=v;if(k<1)requestAnimationFrame(tick)})(t0);
  });
}),{threshold:.4});
counterIO.observe($('.numbers'));

/* ------------------------------------------------------- GSAP animations */
function splitTitles(){
  $$('.reveal-title').forEach(h=>{
    const parts=h.innerHTML.split(/<br\s*\/?>/i);
    h.innerHTML=parts.map(p=>`<span class="ln"><span>${p.trim()}</span></span>`).join('');
  });
  $$('[data-words]').forEach(p=>{p.innerHTML=p.textContent.trim().split(/\s+/).map(w=>`<span class="w">${esc(w)}</span>`).join(' ')});
}

function intro(){
  const tl=gsap.timeline({defaults:{ease:'expo.out'}});
  tl.from('.hero-title .word',{yPercent:115,rotate:4,duration:1.4,stagger:.07})
    .from('.hero .kicker',{y:20,opacity:0,duration:1},0.2)
    .from('.hero [data-fade]',{y:30,opacity:0,duration:1.2,stagger:.1},0.45)
    .from('.portrait-card',{y:80,opacity:0,rotateX:18,scale:.92,duration:1.6,transformPerspective:1200},0.15)
    .from('.chip',{scale:.6,opacity:0,duration:1,stagger:.12,ease:'back.out(2)'},0.8)
    .from('.nav>*',{y:-24,opacity:0,duration:1.1,stagger:.08},0.1)
    .from('.scroll-cue',{opacity:0,duration:1},1);
}

function scrollAnimations(){
  gsap.registerPlugin(ScrollTrigger);

  $$('.reveal-title').forEach(h=>gsap.from($$('.ln>span',h),{yPercent:110,duration:1.2,ease:'expo.out',stagger:.1,scrollTrigger:{trigger:h,start:'top 85%'}}));
  $$('.section-label').forEach(l=>gsap.from(l,{x:-30,opacity:0,duration:1,ease:'power3.out',scrollTrigger:{trigger:l,start:'top 90%'}}));
  $$('main [data-fade]:not(.hero [data-fade])').forEach(el=>gsap.from(el,{y:40,opacity:0,duration:1.1,ease:'power3.out',scrollTrigger:{trigger:el,start:'top 90%'}}));

  // word-by-word statement highlight scrubbed by scroll
  $$('[data-words]').forEach(p=>gsap.to($$('.w',p),{opacity:1,stagger:.05,ease:'none',scrollTrigger:{trigger:p,start:'top 80%',end:'bottom 45%',scrub:true}}));

  // hero parallax out
  gsap.to('.hero-copy',{yPercent:-18,opacity:.2,ease:'none',scrollTrigger:{trigger:'.hero',start:'top top',end:'bottom top',scrub:true}});
  gsap.to('.hero-visual',{yPercent:12,rotateY:-8,ease:'none',scrollTrigger:{trigger:'.hero',start:'top top',end:'bottom top',scrub:true}});

  // about card 3D entrance
  gsap.from('.about-card',{rotateY:-30,rotateX:10,y:80,opacity:0,transformPerspective:1200,duration:1.6,ease:'expo.out',scrollTrigger:{trigger:'.about-card',start:'top 85%'}});
  gsap.from('.about-tags span',{y:20,opacity:0,stagger:.06,duration:.8,ease:'power3.out',scrollTrigger:{trigger:'.about-tags',start:'top 92%'}});

  const mm=gsap.matchMedia();
  mm.add('(min-width: 861px)',()=>{
    // services: sticky stack — earlier cards shrink and dim as the next one slides over
    const sv=$$('.service');
    sv.forEach((c,i)=>{
      if(i<sv.length-1) gsap.fromTo(c,{scale:1,filter:'brightness(1)'},{scale:.9-(sv.length-2-i)*.02,filter:'brightness(.6)',ease:'none',
        scrollTrigger:{trigger:sv[i+1],start:'top bottom',end:'top 140px',scrub:true}});
      gsap.from($('.service-art',c),{rotateY:-35,rotateX:15,scale:.7,opacity:0,duration:1.4,ease:'expo.out',transformPerspective:1000,scrollTrigger:{trigger:c,start:'top 80%'}});
    });

    // featured: pinned horizontal gallery with 3D card rotation
    const tr=$('#showcase-track');
    if(tr&&tr.children.length){
      const dist=()=>Math.max(0,tr.scrollWidth-innerWidth);
      const move=gsap.to(tr,{x:()=>-dist(),ease:'none',scrollTrigger:{trigger:'.showcase',start:'top top',end:()=>'+='+dist(),pin:true,scrub:1,invalidateOnRefresh:true,
        onUpdate:self=>gsap.set('#showcase-bar',{scaleX:self.progress})}});
      $$('.feature',tr).forEach(f=>{
        gsap.fromTo(f,{rotateY:32,z:-260,opacity:.45},{keyframes:[{rotateY:0,z:0,opacity:1,ease:'power1.out'},{rotateY:-32,z:-260,opacity:.45,ease:'power1.in'}],ease:'none',
          scrollTrigger:{trigger:f,containerAnimation:move,start:'left right',end:'right left',scrub:true}});
        gsap.fromTo($('.feature-index',f),{xPercent:60},{xPercent:-60,ease:'none',scrollTrigger:{trigger:f,containerAnimation:move,start:'left right',end:'right left',scrub:true}});
      });
    }
  });

  // booking card 3D entrance
  gsap.from('.booker',{rotateY:-22,rotateX:10,y:90,opacity:0,transformPerspective:1600,duration:1.6,ease:'expo.out',scrollTrigger:{trigger:'.booker',start:'top 85%'}});
  gsap.from('.book-info',{x:-60,opacity:0,duration:1.3,ease:'expo.out',scrollTrigger:{trigger:'.book-info',start:'top 85%'}});

  // giant footer name
  gsap.from('.giant span',{yPercent:100,opacity:0,duration:1.6,ease:'expo.out',stagger:.12,scrollTrigger:{trigger:'.giant',start:'top 92%'}});

  // marquee velocity skew
  const track=$('.marquee-track');
  let skew=0;
  ScrollTrigger.create({onUpdate:self=>{const v=gsap.utils.clamp(-12,12,self.getVelocity()/-250);if(Math.abs(v)>Math.abs(skew)){skew=v;gsap.to(track,{skewX:skew,duration:.2,overwrite:true,onComplete:()=>{skew=0;gsap.to(track,{skewX:0,duration:.8,ease:'power3.out'})}})}}});

  // numbers
  gsap.from('.numbers>div',{y:50,opacity:0,stagger:.1,duration:1,ease:'power3.out',scrollTrigger:{trigger:'.numbers',start:'top 85%'}});

  // timeline line draw + cards
  gsap.to('#timeline-fill',{scaleY:1,ease:'none',scrollTrigger:{trigger:'#timeline',start:'top 70%',end:'bottom 60%',scrub:true}});
  $$('.timeline article').forEach(a=>gsap.from(a,{x:80,opacity:0,rotateY:-12,transformPerspective:1200,duration:1.2,ease:'expo.out',scrollTrigger:{trigger:a,start:'top 85%'}}));

  // contact
  gsap.from('.contact-marquee',{xPercent:20,ease:'none',scrollTrigger:{trigger:'.contact',start:'top bottom',end:'bottom bottom',scrub:true}});
}

/* --------------------------------------------------------------- loader */
function runLoader(done){
  const loader=$('#loader'); if(!loader){done();return}
  if(reduced||!hasGSAP){loader.remove();done();return}
  const count=$('#loader-count'),bar=$('#loader-bar'),o={v:0};
  gsap.timeline({onComplete:()=>{loader.remove();}})
    .to(o,{v:100,duration:1.3,ease:'power2.inOut',onUpdate:()=>{count.textContent=String(Math.round(o.v)).padStart(2,'0');bar.style.transform=`scaleX(${o.v/100})`}})
    .add(done,'-=0.05')
    .to(loader,{yPercent:-100,duration:1,ease:'expo.inOut'},'-=0.05');
}

/* ---------------------------------------------------------------- boot */
if(hasGSAP&&!reduced){
  gsap.registerPlugin(ScrollTrigger);
  splitTitles();
  renderProjects(false);
  scrollAnimations();
  runLoader(intro);
  addEventListener('load',()=>ScrollTrigger.refresh());
}else{
  $('#loader')?.remove();
  renderProjects(false);
}
})();
