/* Renders the website cards from projects.js into any element with data-sk-sites.
   data-base : path from the page to the /work folder ("work/" on the portfolio, "" inside /work)
   data-limit: optional, show only the first N sites */
(function(){
  var SITES = window.SK_SITES || [];
  var ARROW = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M7 17L17 7M8 7h9v9"/></svg>';
  var esc = function(s){return String(s).replace(/[&<>"]/g,function(c){return{'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]})};
  var reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;

  function card(s, base){
    var href = base + s.url;
    var u; try{ u = new URL(href, document.baseURI); }catch(e){}
    var shown = ((u && u.host) ? (u.host + u.pathname) : s.url).replace(/\/?index\.html$/,'').replace(/\/$/,'');
    var media = s.shot
      ? '<img src="'+esc(base+s.shot)+'" alt="'+esc(s.t)+' website preview" loading="lazy" decoding="async" draggable="false">'
      : '<div class="ws-load">Loading live preview…</div>';
    return '<a class="ws-card" href="'+esc(href)+'" target="_blank" rel="noopener" data-live="'+(s.shot?'':esc(href))+'" aria-label="Open the '+esc(s.t)+' website (new tab)">'
      + '<div class="ws-bar" aria-hidden="true"><i></i><i></i><i></i><span>'+esc(shown)+'</span></div>'
      + '<div class="ws-frame">'+media+'</div>'
      + '<div class="ws-meta"><h3 class="ws-t">'+esc(s.t)+'</h3><p class="ws-d">'+esc(s.d||'')+'</p></div></a>';
  }

  function fitFrame(fr){
    var f = fr.querySelector('iframe'); if(!f) return;
    var k = fr.clientWidth / 1440;
    f.style.transform = 'scale('+k+')'; f.style.height = Math.ceil(fr.clientHeight / k) + 'px';
  }

  function wire(c){
    var fr = c.querySelector('.ws-frame'), img = fr.querySelector('img'), raf = 0;
    if(img){
      c.addEventListener('mouseenter', function(){
        var d = img.offsetHeight - fr.clientHeight; if(d <= 0 || reduce) return;
        img.style.transitionDuration = Math.max(2.5, d / 420) + 's'; img.style.transitionTimingFunction = 'linear';
        img.style.transform = 'translateY(' + (-d) + 'px)';
      });
      c.addEventListener('mouseleave', function(){
        img.style.transitionDuration = '1.1s'; img.style.transitionTimingFunction = 'cubic-bezier(.3,.7,.3,1)';
        img.style.transform = 'translateY(0)';
      });
    } else {
      /* live preview: scrolls the page inside the frame (works when the portfolio is hosted online) */
      c.addEventListener('mouseenter', function(){
        if(reduce) return; var f = fr.querySelector('iframe'); if(!f) return;
        var step = function(){ try{ f.contentWindow.scrollBy(0, 5); }catch(e){ return; } raf = requestAnimationFrame(step); };
        cancelAnimationFrame(raf); raf = requestAnimationFrame(step);
      });
      c.addEventListener('mouseleave', function(){
        cancelAnimationFrame(raf); var f = fr.querySelector('iframe');
        try{ f && f.contentWindow.scrollTo({top:0, behavior:'smooth'}); }catch(e){}
      });
    }
  }

  function loadLive(c){
    var src = c.getAttribute('data-live'); if(!src || c._live) return; c._live = 1;
    var fr = c.querySelector('.ws-frame'), f = document.createElement('iframe');
    f.src = src; f.title = 'Live preview'; f.setAttribute('tabindex','-1'); f.setAttribute('aria-hidden','true'); f.setAttribute('loading','lazy');
    f.addEventListener('load', function(){ var l = fr.querySelector('.ws-load'); if(l) l.remove(); });
    fr.appendChild(f); fitFrame(fr);
  }

  document.querySelectorAll('[data-sk-sites]').forEach(function(box){
    var base = box.getAttribute('data-base') || '', lim = +box.getAttribute('data-limit') || SITES.length;
    box.innerHTML = SITES.slice(0, lim).map(function(s){ return card(s, base); }).join('');
    var cards = box.querySelectorAll('.ws-card');
    cards.forEach(wire);
    if('IntersectionObserver' in window){
      var io = new IntersectionObserver(function(es){ es.forEach(function(e){ if(e.isIntersecting){ e.target.classList.add('in'); io.unobserve(e.target); } }); }, {threshold:.12});
      var lo = new IntersectionObserver(function(es){ es.forEach(function(e){ if(e.isIntersecting){ loadLive(e.target); lo.unobserve(e.target); } }); }, {rootMargin:'400px 0px'});
      cards.forEach(function(c, i){ c.style.transitionDelay = Math.min(i, 5) * .08 + 's'; io.observe(c); lo.observe(c); });
    } else { cards.forEach(function(c){ c.classList.add('in'); loadLive(c); }); }
  });
  addEventListener('resize', function(){ document.querySelectorAll('.ws-frame').forEach(fitFrame); });
})();
