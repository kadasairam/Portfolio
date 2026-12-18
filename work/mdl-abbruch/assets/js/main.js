/* MDL Abbruch · Version 7.0 · Interaktionen (ohne Abhängigkeiten)
   Jedes Modul prüft, ob seine Elemente vorhanden sind. */
(function () {
  'use strict';
  var root = document.documentElement;
  root.classList.add('js');
  var reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  var $ = function (s, c) { return (c || document).querySelector(s); };
  var $$ = function (s, c) { return Array.prototype.slice.call((c || document).querySelectorAll(s)); };

  /* 1 · Kopfzeile: einklappen beim Scrollen, Nach-oben-Knopf ---------------- */
  var hdr = $('#hdr'), totop = $('.totop');
  function onScroll() {
    var y = window.scrollY || 0;
    if (hdr) hdr.classList.toggle('is-scrolled', y > 40);
    if (totop) totop.classList.toggle('is-on', y > 900);
  }
  addEventListener('scroll', onScroll, { passive: true }); onScroll();
  if (totop) totop.addEventListener('click', function () { scrollTo({ top: 0, behavior: reduce ? 'auto' : 'smooth' }); });

  /* 2 · Mega-Menü: Hover (Maus), Klick und Tastatur ------------------------ */
  var megas = $$('.has-mega');
  var fine = matchMedia('(hover: hover) and (pointer: fine)').matches;
  function closeAll(except) {
    megas.forEach(function (li) {
      if (li === except) return;
      li.classList.remove('is-open');
      var b = $('.nav__a', li); if (b) b.setAttribute('aria-expanded', 'false');
    });
  }
  function open(li) { closeAll(li); li.classList.add('is-open'); $('.nav__a', li).setAttribute('aria-expanded', 'true'); }
  megas.forEach(function (li) {
    var b = $('.nav__a', li), t;
    b.addEventListener('click', function () { li.classList.contains('is-open') ? closeAll() : open(li); });
    if (fine) {
      li.addEventListener('mouseenter', function () { clearTimeout(t); t = setTimeout(function () { open(li); }, 90); });
      li.addEventListener('mouseleave', function () { clearTimeout(t); t = setTimeout(function () { li.classList.remove('is-open'); b.setAttribute('aria-expanded', 'false'); }, 160); });
    }
    li.addEventListener('focusout', function (e) { if (!li.contains(e.relatedTarget)) { li.classList.remove('is-open'); b.setAttribute('aria-expanded', 'false'); } });
  });
  document.addEventListener('keydown', function (e) {
    if (e.key !== 'Escape') return;
    var o = $('.has-mega.is-open'); if (o) { closeAll(); $('.nav__a', o).focus(); }
    if (root.classList.contains('menu-open')) toggleMenu(false);
  });
  document.addEventListener('click', function (e) { if (!e.target.closest('.has-mega')) closeAll(); });

  /* 3 · Mobiles Menü ------------------------------------------------------- */
  var burger = $('.burger'), mnav = $('#mnav');
  function toggleMenu(on) {
    if (!burger || !mnav) return;
    burger.setAttribute('aria-expanded', on ? 'true' : 'false');
    burger.setAttribute('aria-label', on ? 'Menü schließen' : 'Menü öffnen');
    mnav.hidden = !on; root.classList.toggle('menu-open', on);
  }
  if (burger) burger.addEventListener('click', function () { toggleMenu(burger.getAttribute('aria-expanded') !== 'true'); });
  if (mnav) mnav.addEventListener('click', function (e) { if (e.target.closest('a')) toggleMenu(false); });
  addEventListener('resize', function () { if (innerWidth > 1100) toggleMenu(false); });

  /* 4 · Einblenden beim Scrollen ------------------------------------------ */
  var rv = $$('[data-rv]');
  if ('IntersectionObserver' in window && !reduce) {
    var io = new IntersectionObserver(function (es) {
      es.forEach(function (e) {
        if (!e.isIntersecting) return;
        var el = e.target, sib = el.parentElement ? $$(':scope > [data-rv]', el.parentElement) : [];
        var i = Math.max(0, sib.indexOf(el));
        el.style.transitionDelay = Math.min(i * 80, 400) + 'ms';
        el.classList.add('is-in'); io.unobserve(el);
      });
    }, { rootMargin: '0px 0px -8% 0px', threshold: .08 });
    rv.forEach(function (el) { io.observe(el); });
  } else rv.forEach(function (el) { el.classList.add('is-in'); });

  /* 5 · Zähler im Kennzahlen-Band ----------------------------------------- */
  var nums = $$('[data-count]');
  if (nums.length && 'IntersectionObserver' in window && !reduce) {
    var co = new IntersectionObserver(function (es) {
      es.forEach(function (e) {
        if (!e.isIntersecting) return;
        var el = e.target, end = parseInt(el.getAttribute('data-count'), 10), start = end > 1000 ? end - 40 : 0, t0 = performance.now(), d = 1400;
        (function tick(now) {
          var p = Math.min(1, (now - t0) / d), k = 1 - Math.pow(1 - p, 3);
          el.textContent = Math.round(start + (end - start) * k);
          if (p < 1) requestAnimationFrame(tick);
        })(t0);
        co.unobserve(el);
      });
    }, { threshold: .5 });
    nums.forEach(function (n) { co.observe(n); });
  }

  /* 6 · Video anhalten / abspielen; Videos außerhalb des Sichtfelds pausieren */
  $$('.vbtn').forEach(function (b) {
    var v = $(b.getAttribute('data-video'));
    if (!v) return;
    if (reduce) { v.pause(); b.classList.add('is-paused'); b.setAttribute('aria-label', 'Video abspielen'); }
    b.addEventListener('click', function () {
      if (v.paused) { v.play(); b.classList.remove('is-paused'); b.setAttribute('aria-label', 'Video anhalten'); }
      else { v.pause(); b.classList.add('is-paused'); b.setAttribute('aria-label', 'Video abspielen'); }
    });
  });
  if ('IntersectionObserver' in window) {
    var vo = new IntersectionObserver(function (es) {
      es.forEach(function (e) {
        var v = e.target, btn = $('.vbtn[data-video=".' + (v.className.split(' ')[0]) + '"]');
        if (e.isIntersecting) { if (!reduce && !(btn && btn.classList.contains('is-paused'))) { var p = v.play(); if (p && p.catch) p.catch(function () {}); } }
        else v.pause();
      });
    }, { threshold: .05 });
    $$('video').forEach(function (v) { vo.observe(v); });
  }

  /* 7 · Parallaxe im Banner ------------------------------------------------ */
  var par = $$('[data-par]');
  if (par.length && !reduce) {
    var ticking = false;
    function pr() {
      par.forEach(function (el) {
        var r = el.parentElement.getBoundingClientRect(), h = innerHeight;
        if (r.bottom < 0 || r.top > h) return;
        var p = (r.top + r.height / 2 - h / 2) / (h + r.height);
        el.style.transform = 'translate3d(0,' + (p * -12).toFixed(2) + '%,0)';
      });
      ticking = false;
    }
    addEventListener('scroll', function () { if (!ticking) { ticking = true; requestAnimationFrame(pr); } }, { passive: true }); pr();
  }

  /* 8 · Referenzen: Filter und Detail-Dialog ------------------------------- */
  var chips = $$('.chip[data-filter]'), grid = $('#rgrid'), none = $('.rnone');
  chips.forEach(function (c) {
    c.addEventListener('click', function () {
      var f = c.getAttribute('data-filter'), shown = 0;
      chips.forEach(function (x) { var on = x === c; x.classList.toggle('is-on', on); x.setAttribute('aria-pressed', on ? 'true' : 'false'); });
      $$('.rcard', grid).forEach(function (card) {
        var ok = f === 'alle' || (' ' + card.getAttribute('data-cat') + ' ').indexOf(' ' + f + ' ') > -1;
        card.hidden = !ok; if (ok) { shown++; card.classList.add('is-in'); }
      });
      if (none) none.hidden = shown > 0;
    });
  });
  var dlg = $('#rdlg'), dataEl = $('#refdata'), refs = {};
  try { refs = dataEl ? JSON.parse(dataEl.textContent) : {}; } catch (e) {}
  var lastBtn = null;
  $$('[data-ref]').forEach(function (b) {
    b.addEventListener('click', function () {
      var r = refs[b.getAttribute('data-ref')]; if (!r || !dlg) return;
      lastBtn = b;
      var im = $('.rdlg__img img', dlg); im.src = r.img; im.alt = r.title;
      $$('[data-f]', dlg).forEach(function (el) {
        var k = el.getAttribute('data-f');
        if (k === 'scope') { el.innerHTML = ''; r.scope.forEach(function (s) { var li = document.createElement('li'); li.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 12.5l5 5L20 6.5"/></svg>'; li.appendChild(document.createTextNode(s)); el.appendChild(li); }); }
        else if (k === 'tags') el.textContent = r.tags.join(' · ');
        else el.textContent = r[k] || '';
      });
      if (dlg.showModal) dlg.showModal(); else dlg.setAttribute('open', '');
      root.classList.add('menu-open');
    });
  });
  if (dlg) {
    var close = function () { if (dlg.close) dlg.close(); else dlg.removeAttribute('open'); };
    $('.rdlg__x', dlg).addEventListener('click', close);
    dlg.addEventListener('click', function (e) { if (e.target === dlg) close(); });
    dlg.addEventListener('close', function () { root.classList.remove('menu-open'); if (lastBtn) lastBtn.focus(); });
  }

  /* 9 · Anfrageformular: prüfen, dann E-Mail-Programm öffnen (kein Server) --- */
  $$('form.form').forEach(function (f) {
    var msg = $('.form__msg', f);
    f.addEventListener('submit', function (e) {
      e.preventDefault();
      var bad = [];
      $$('[required]', f).forEach(function (el) {
        var ok = el.type === 'checkbox' ? el.checked : el.value.trim() !== '' && (el.type !== 'email' || /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(el.value.trim()));
        el.classList.toggle('is-bad', !ok); if (!ok) bad.push(el);
      });
      if (bad.length) { msg.className = 'form__msg is-err'; msg.textContent = 'Bitte füllen Sie die markierten Felder aus.'; bad[0].focus(); return; }
      var lines = [];
      $$('input, select, textarea', f).forEach(function (el) {
        if (!el.name || el.type === 'checkbox' || !el.value.trim() || el.name === 'msg') return;
        var lab = el.closest('label'), t = lab && lab.querySelector('span') ? lab.querySelector('span').textContent.replace(/\*|\(optional\)/g, '').trim() : el.name;
        lines.push(t + ': ' + el.value.trim());
      });
      var m = f.elements.msg ? f.elements.msg.value.trim() : '';
      var who = (f.elements.firma && f.elements.firma.value.trim()) || (f.elements.name && f.elements.name.value.trim()) || 'Website';
      location.href = 'mailto:' + f.getAttribute('data-mail') + '?subject=' + encodeURIComponent('Anfrage: ' + who) + '&body=' + encodeURIComponent(lines.join('\n') + (m ? '\n\n' + m : ''));
      msg.className = 'form__msg is-ok'; msg.textContent = 'Danke. Ihr E-Mail-Programm öffnet sich mit der vorbereiteten Anfrage.';
    });
    $$('input, select, textarea', f).forEach(function (el) { el.addEventListener('input', function () { el.classList.remove('is-bad'); }); });
  });

  /* 9b · Aussage färbt sich beim Scrollen Wort für Wort ein (wie Version 5.0) */
  $$('[data-scrub]').forEach(function (h) {
    (function wrap(node) {
      Array.prototype.slice.call(node.childNodes).forEach(function (n) {
        if (n.nodeType === 3) {
          var frag = document.createDocumentFragment();
          n.textContent.split(/(\s+)/).forEach(function (p) {
            if (!p) return;
            if (/^\s+$/.test(p)) frag.appendChild(document.createTextNode(p));
            else { var sp = document.createElement('span'); sp.className = 'w'; sp.textContent = p; frag.appendChild(sp); }
          });
          n.parentNode.replaceChild(frag, n);
        } else if (n.nodeType === 1) wrap(n);
      });
    })(h);
    var ws = $$('.w', h);
    if (reduce) { ws.forEach(function (w) { w.classList.add('on'); }); return; }
    var tk = false;
    function upd() {
      var r = h.getBoundingClientRect(), vh = innerHeight;
      var p = Math.min(1, Math.max(0, (vh * .85 - r.top) / (r.height + vh * .35)));
      var n = Math.round(p * ws.length);
      ws.forEach(function (w, i) { w.classList.toggle('on', i < n); });
      tk = false;
    }
    addEventListener('scroll', function () { if (!tk) { tk = true; requestAnimationFrame(upd); } }, { passive: true }); upd();
  });

  /* 9c · Kundenstimmen-Slider ------------------------------------------------ */
  $$('.tms').forEach(function (sec) {
    var tr = $('.tms__track', sec), cards = $$('.tcard', tr), prev = $('.tms__btn[data-dir="-1"]', sec), next = $('.tms__btn[data-dir="1"]', sec),
        cnt = $('.tms__count b', sec), bar = $('.tms__bar i', sec), n = cards.length;
    if (!tr || !n) return;
    function idx() { var w = cards[0].getBoundingClientRect().width + parseFloat(getComputedStyle(tr).columnGap || 20); return Math.round(tr.scrollLeft / w); }
    function upd() {
      var i = Math.min(n - 1, idx()), end = tr.scrollLeft + tr.clientWidth >= tr.scrollWidth - 4;
      if (end) i = n - 1;
      cnt.textContent = (i + 1 < 10 ? '0' : '') + (i + 1);
      bar.style.width = ((i + 1) / n * 100) + '%';
      prev.disabled = tr.scrollLeft <= 2; next.disabled = end;
    }
    [prev, next].forEach(function (b) {
      b.addEventListener('click', function () {
        var w = cards[0].getBoundingClientRect().width + parseFloat(getComputedStyle(tr).columnGap || 20);
        tr.scrollBy({ left: w * parseInt(b.getAttribute('data-dir'), 10), behavior: reduce ? 'auto' : 'smooth' });
      });
    });
    tr.addEventListener('keydown', function (e) {
      if (e.key === 'ArrowRight') { e.preventDefault(); next.click(); }
      if (e.key === 'ArrowLeft') { e.preventDefault(); prev.click(); }
    });
    var t; tr.addEventListener('scroll', function () { clearTimeout(t); t = setTimeout(upd, 60); }, { passive: true });
    addEventListener('resize', upd); upd();
  });

  /* 10 · Karte erst nach Klick laden (Datenschutz) -------------------------- */
  $$('[data-map]').forEach(function (m) {
    var b = $('button', m); if (!b) return;
    b.addEventListener('click', function () {
      var ifr = document.createElement('iframe');
      ifr.src = m.getAttribute('data-map'); ifr.title = 'Standort MDL Abbruch auf Google Maps'; ifr.loading = 'lazy'; ifr.referrerPolicy = 'no-referrer-when-downgrade';
      m.innerHTML = ''; m.appendChild(ifr);
    });
  });
})();
