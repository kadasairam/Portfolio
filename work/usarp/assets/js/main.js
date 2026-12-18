(()=>{
const $=(s,c=document)=>c.querySelector(s),$$=(s,c=document)=>[...c.querySelectorAll(s)];
const RM=matchMedia('(prefers-reduced-motion:reduce)').matches,FINE=matchMedia('(pointer:fine)').matches;
const lerp=(a,b,t)=>a+(b-a)*t,clamp=(v,a,b)=>Math.min(b,Math.max(a,v));
$('#yr').textContent=new Date().getFullYear();

/* ===== WHATSAPP SETTINGS =====
   Your WhatsApp number with country code, digits only (e.g. 91 + 10-digit mobile). */
const WHATSAPP_NUMBER='910000000000';
const WHATSAPP_TEXT='Hello USARP, I would like to know more about your services.';
$('#waBtn').href=`https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(WHATSAPP_TEXT)}`;
$('#waBtn').addEventListener('click',()=>{window.dataLayer=window.dataLayer||[];dataLayer.push({event:'whatsapp_click'});if(window.fbq)fbq('track','Contact')});
/* back to top */
const toTop=$('#toTop'),toTopRing=$('#toTopRing');
toTop.addEventListener('click',()=>scrollTo({top:0,behavior:RM?'auto':'smooth'}));
function updTop(){const max=document.documentElement.scrollHeight-innerHeight,p=max>0?scrollY/max:0;toTop.classList.toggle('show',scrollY>600);toTopRing.style.strokeDashoffset=100-p*100}
addEventListener('scroll',updTop,{passive:true});updTop();

/* ===== LEAD FORM SETTINGS =====
   Paste your form endpoint here (n8n webhook, Formspree, Make/Zapier, your PHP/Laravel route…).
   Leave empty to only show the thank-you message (testing). */
const FORM_ENDPOINT='';

/* capture UTM / click IDs for ads attribution */
const qs=new URLSearchParams(location.search);
['utm_source','utm_medium','utm_campaign','utm_term','utm_content','gclid','fbclid'].forEach(k=>{const v=qs.get(k)||sessionStorage.getItem('u_'+k)||'';if(qs.get(k))sessionStorage.setItem('u_'+k,v);const i=$(`input[name="${k}"]`);if(i)i.value=v});
$('input[name="landing_page"]').value=location.href.split('#')[0];

const form=$('#leadForm');
form.addEventListener('submit',async e=>{
  e.preventDefault();let ok=true;
  const chk=[['#fName',v=>v.trim().length>1],['#fPhone',v=>v.replace(/\D/g,'').length>=10],['#fEmail',v=>!v.trim()||/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(v)],['#fService',v=>!!v]];
  chk.forEach(([s,t])=>{const i=$(s),g=i.closest('.fld'),good=t(i.value);g.classList.toggle('err',!good);if(!good)ok=false});
  const c=$('#fConsent');$('#consentL').classList.toggle('err',!c.checked);if(!c.checked)ok=false;
  if(!ok){form.animate([{transform:'translateX(0)'},{transform:'translateX(-8px)'},{transform:'translateX(8px)'},{transform:'none'}],{duration:350});return}
  const btn=$('#fSubmit');btn.disabled=true;btn.style.opacity=.7;
  const data=Object.fromEntries(new FormData(form));
  try{ if(FORM_ENDPOINT){const r=await fetch(FORM_ENDPOINT,{method:'POST',headers:{'Content-Type':'application/json','Accept':'application/json'},body:JSON.stringify(data)});if(!r.ok)throw 0} }
  catch(err){btn.disabled=false;btn.style.opacity=1;alertBox();return}
  /* conversion events for Google Ads / GA4 / Meta Pixel */
  window.dataLayer=window.dataLayer||[];dataLayer.push({event:'generate_lead',lead_service:data.service||'',lead_budget:data.budget||''});
  if(window.fbq)fbq('track','Lead');if(window.gtag)gtag('event','generate_lead');
  $('#lead').classList.add('sent');
});
/* buttons that preselect a service or package in the form */
document.addEventListener('click',e=>{const a=e.target.closest('[data-pick]');if(!a)return;const sel=$('#fService');sel.value=a.dataset.pick;sel.closest('.fld').classList.remove('err')});
function alertBox(){const n=document.createElement('p');n.style.cssText='color:#ff8a8a;font-size:13px;margin-top:10px;text-align:center';n.textContent='Something went wrong. Please email hello@usarp.in.';form.append(n)}

/* split headings */
$$('.split').forEach(el=>{let i=0;
  const walk=n=>[...n.childNodes].forEach(c=>{
    if(c.nodeType===3){const f=document.createDocumentFragment();c.textContent.split(/(\s+)/).forEach(w=>{if(!w)return;if(/^\s+$/.test(w)){f.append(' ');return}const o=document.createElement('span');o.className='xw';const s=document.createElement('span');s.textContent=w;s.style.setProperty('--i',i++);o.append(s);f.append(o)});c.replaceWith(f)}
    else if(c.nodeType===1){const o=document.createElement('span');o.className='xw';c.replaceWith(o);const s=document.createElement('span');s.style.setProperty('--i',i++);s.append(c);o.append(s)}});
  walk(el)});

/* reveal */
const io=new IntersectionObserver(es=>es.forEach(e=>{if(e.isIntersecting){e.target.classList.add('in');if(e.target.classList.contains('rv-f'))e.target.classList.add('in');io.unobserve(e.target)}}),{threshold:.15,rootMargin:'0px 0px -6% 0px'});
$$('.rv,.rv-s,.rv-f,.split').forEach(el=>io.observe(el));

/* FAQ */
$$('.qa button').forEach(b=>b.addEventListener('click',()=>{const q=b.parentElement,o=!q.classList.contains('open');$$('.qa').forEach(x=>{x.classList.remove('open');$('button',x).setAttribute('aria-expanded','false')});if(o){q.classList.add('open');b.setAttribute('aria-expanded','true')}}));

/* marquee */
const mq=$('.mq-t');mq.innerHTML+=mq.innerHTML;mq.innerHTML+=mq.innerHTML;let mx=0;

/* outline marquee */
const om=$('#omq');om.innerHTML+=om.innerHTML;om.innerHTML+=om.innerHTML;let ox=0;

/* expanding service panels */
const pans=$$('.pan');const act=p=>{pans.forEach(x=>x.classList.toggle('on',x===p))};
pans.forEach(p=>{p.addEventListener('mouseenter',()=>{if(innerWidth>1100)act(p)});p.addEventListener('focus',()=>act(p));p.addEventListener('click',()=>act(p))});

/* cursor + magnetic + spotlight */
let cx=-100,cy=-100,rx=-100,ry=-100,cur,ring,rl;
if(FINE){cur=document.createElement('div');cur.className='cur';ring=document.createElement('div');ring.className='ring';ring.innerHTML='<span></span>';rl=ring.firstChild;document.body.append(cur,ring);
  addEventListener('pointermove',e=>{cx=e.clientX;cy=e.clientY;cur.style.transform=`translate3d(${cx}px,${cy}px,0)`},{passive:true});
  document.addEventListener('pointerover',e=>{const l=e.target.closest('[data-cursor],.pan:not(.on)');const t=l?(l.dataset.cursor||'Open'):'';ring.classList.toggle('label',!!t);rl.textContent=t;ring.classList.toggle('hover',!t&&!!e.target.closest('a,button,label,input,select,textarea'))});
  if(!RM)$$('[data-mag]').forEach(b=>{b.addEventListener('pointermove',e=>{const r=b.getBoundingClientRect();b.style.transform=`translate(${(e.clientX-r.left-r.width/2)*.2}px,${(e.clientY-r.top-r.height/2)*.3}px)`});b.addEventListener('pointerleave',()=>b.style.transform='')});
}
document.addEventListener('pointermove',e=>{const s=e.target.closest&&e.target.closest('.card');if(!s)return;const r=s.getBoundingClientRect();s.style.setProperty('--mx',e.clientX-r.left+'px');s.style.setProperty('--my',e.clientY-r.top+'px')},{passive:true});


/* ---------- Service scenes ---------- */
// typewriter util
function typeLoop(el,lines,speed=32,hold=2600){let li=0;(function next(){const s=lines[li];let i=0;(function t(){el.innerHTML=s.slice(0,i);if(i++<s.length)setTimeout(t,speed);else setTimeout(()=>{li=(li+1)%lines.length;next()},hold)})()})()}
// 1 social: caption + calendar
typeLoop($('#aiCaption'),[
  'Our winter collection is now in store. Visit us this weekend or order online through the link in our profile.',
  'Three practical ways to reduce your electricity bill this season. Save this post for later.',
  'We are now accepting appointments for January. Book a consultation through the link in our profile.'
]);
(function(){const g=$('#calGrid');const on={2:'#F30946',4:'#F0521A',6:'#FF4D5A',8:'#F30946',9:'#39D98A',12:'#F0521A',14:'#F30946',16:'#FF4D5A',19:'#39D98A',21:'#F30946',23:'#F0521A',25:'#FF4D5A',27:'#F30946'};
  g.innerHTML=Array.from({length:28},(_,i)=>on[i]?`<i class="on" style="--c:${on[i]};animation-delay:${i*.06}s"></i>`:'<i></i>').join('');})();
// 3 ads donut
window.donut=()=>{};
(function(){const segs=$$('.donut .seg'),C=2*Math.PI*48;
  new IntersectionObserver((e,o)=>{if(e[0].isIntersecting){segs.forEach(s=>{const l=+s.dataset.len*C-3,off=(+s.dataset.off||0)*C;s.style.strokeDashoffset=-off;s.style.strokeDasharray=`${l} ${C}`});o.disconnect()}},{threshold:.4}).observe($('.donut'));})();
// 4 code typing + deploy
(function(){
  const code=`<span class="c">// Create a booking + notify the team</span>
<span class="k">export async function</span> <span class="f">createBooking</span>(req) {
  <span class="k">const</span> data = <span class="k">await</span> schema.<span class="f">parse</span>(req.body);
  <span class="k">const</span> booking = <span class="k">await</span> db.booking.<span class="f">create</span>({ data });
  <span class="k">await</span> crm.<span class="f">upsertContact</span>(booking.email);
  <span class="k">await</span> ai.<span class="f">sendConfirmation</span>(booking, { tone: <span class="s">'friendly'</span> });
  <span class="k">return</span> json({ ok: <span class="k">true</span>, id: booking.id });
}`;
  const el=$('#codeType'),bar=$('#deployBar'),ok=$('#deployOk');
  if(!el)return; // web-app scene removed in v2
  // tokenise preserving tags
  const parts=code.match(/<[^>]+>|[^<]/g);
  function run(){let i=0,out='';bar.style.transition='none';bar.style.width='0';ok.classList.remove('on');
    (function t(){if(i<parts.length){out+=parts[i++];while(i<parts.length&&parts[i].startsWith('<'))out+=parts[i++];el.innerHTML=out;setTimeout(t,14)}else{requestAnimationFrame(()=>{bar.style.transition='width 2.4s cubic-bezier(.4,0,.2,1)';bar.style.width='100%'});setTimeout(()=>ok.classList.add('on'),2400);setTimeout(run,7000)}})();}
  new IntersectionObserver((e,o)=>{if(e[0].isIntersecting){run();o.disconnect()}},{threshold:.3}).observe(el);
})();
// 6 AI flow nodes + prompt
(function(){const ns=$$('.ai-node');let k=0;setInterval(()=>{ns.forEach(n=>n.classList.remove('on'));ns[k%3].classList.add('on');k++},1400);
  typeLoop($('#aiPrompt'),['Summarise this week\'s leads and draft follow-ups…','Which campaign brought the most booked calls?','Reply to new reviews in our brand voice…'],40,2200);})();


/* counters + scene reveal for stacked cards */
const cnt=el=>{if(el.dataset.done)return;el.dataset.done=1;const to=parseFloat(el.dataset.count),dec=+el.dataset.dec||0,t0=performance.now(),dur=RM?1:1800;
  (function f(t){const k=Math.min(1,(t-t0)/dur),e=1-Math.pow(1-k,4),v=to*e;el.textContent=dec?v.toFixed(dec):Math.round(v).toLocaleString('en-US');if(k<1)requestAnimationFrame(f)})(t0)};
const sio=new IntersectionObserver(es=>es.forEach(e=>{if(e.isIntersecting){e.target.classList.add('in');$$('[data-count]',e.target).forEach(cnt);sio.unobserve(e.target)}}),{threshold:.25});
$$('.scard').forEach(c=>sio.observe(c));

/* 3D tilt */
if(FINE&&!RM)$$('[data-tilt]').forEach(el=>{const m=+el.dataset.tilt||8;
  el.addEventListener('pointermove',e=>{const r=el.getBoundingClientRect(),x=(e.clientX-r.left)/r.width-.5,y=(e.clientY-r.top)/r.height-.5;el.style.transition='transform .12s linear';el.style.transform=`perspective(1100px) rotateY(${x*m}deg) rotateX(${-y*m}deg) translateZ(0)`});
  el.addEventListener('pointerleave',()=>{el.style.transition='transform .9s cubic-bezier(.22,.8,.35,1)';el.style.transform='';setTimeout(()=>{el.style.transition=''},900)})});
/* hero orbs follow mouse in depth */
const orbs=$$('.orb3');let omx=0,omy=0,tmx=0,tmy=0;addEventListener('pointermove',e=>{tmx=e.clientX/innerWidth-.5;tmy=e.clientY/innerHeight-.5},{passive:true});
const scards=$$('.scard'),sins=$$('.scard-in');
/* scroll loop */
const nav=$('#nav'),prog=$('.prog'),mcta=$('#mcta'),lead=$('#lead'),par=$$('[data-par]'),hp=$('.hproc'),ht=$('#htrack'),hb=$('#hbar'),hcs=$$('.hcard');
let lastY=scrollY,vel=0;
(function loop(){
  const y=scrollY,vh=innerHeight,max=document.documentElement.scrollHeight-vh;
  vel=lerp(vel,y-lastY,.1);
  nav.classList.toggle('scrolled',y>30);
  if(y>lastY+3&&y>700)nav.classList.add('hide');else if(y<lastY-3)nav.classList.remove('hide');
  lastY=y;
  prog.style.transform=`scaleX(${max>0?y/max:0})`;
  const lr=lead.getBoundingClientRect();mcta.classList.toggle('show',y>500&&(lr.bottom<0||lr.top>vh)&&!lead.classList.contains('sent'));
  if(!RM){const w=mq.scrollWidth/4;mx-=.5+Math.min(Math.abs(vel)*.3,14);if(mx<=-w)mx+=w;mq.style.transform=`translate3d(${mx}px,0,0)`;
    const ow=om.scrollWidth/4;ox-=.8+Math.min(Math.abs(vel)*.35,16);if(ox<=-ow)ox+=ow;om.style.transform=`translate3d(${ox}px,0,0)`;
    par.forEach(im=>{const r=im.parentElement.getBoundingClientRect();im.style.transform=`translate3d(0,${(r.top+r.height/2-vh/2)*-.07}px,0)`})}
  if(innerWidth>1100){const r=hp.getBoundingClientRect(),tot=hp.offsetHeight-vh,p=clamp(-r.top/tot,0,1);const dist=ht.scrollWidth-innerWidth+parseFloat(getComputedStyle(ht).paddingLeft)*2;
    ht.style.transform=`translate3d(${-p*Math.max(dist,0)}px,0,0)`;hb.style.transform=`scaleX(${p})`;hcs.forEach((c,i)=>c.classList.toggle('lit',p>=i/(hcs.length-1)-.02&&p>0.01))}

  /* stacked service cards: covered cards tilt back in 3D */
  if(innerWidth>1100){scards.forEach((c,i)=>{const n=scards[i+1],inn=sins[i];if(!n){inn.style.transform='';inn.style.filter='';return}
    const cr=c.getBoundingClientRect(),nr=n.getBoundingClientRect(),p=clamp(1-(nr.top-cr.top)/cr.height,0,1);
    inn.style.transform=`translateZ(${-p*120}px) rotateX(${p*9}deg) scale(${1-p*.05})`;inn.style.filter=`brightness(${1-p*.55})`;inn.style.setProperty('--shine',(-100+p*220)+'%')})}
  else sins.forEach(x=>{x.style.transform='';x.style.filter=''});
  /* process cards curve like a 3D carousel */
  if(innerWidth>1100)hcs.forEach(c=>{const r=c.getBoundingClientRect(),d=(r.left+r.width/2-innerWidth/2)/innerWidth;c.style.transform=`perspective(1400px) rotateY(${clamp(-d*38,-30,30)}deg) translateZ(${-Math.abs(d)*120}px)`});
  else hcs.forEach(c=>c.style.transform='');
  if(!RM){omx=lerp(omx,tmx,.06);omy=lerp(omy,tmy,.06);orbs.forEach(o=>{const d=+o.dataset.d;o.style.transform=`translate3d(${omx*d}px,${omy*d+(-y*d/200)}px,0)`})}
  if(FINE){rx=lerp(rx,cx,.17);ry=lerp(ry,cy,.17);ring.style.transform=`translate3d(${rx}px,${ry}px,0)`}
  requestAnimationFrame(loop);
})();
})();
