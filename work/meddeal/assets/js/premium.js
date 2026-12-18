/* MedDeal V2.0 – premium motion layer (decor only, no content changes) */
(() => {
  "use strict";
  const $ = (s, c = document) => c.querySelector(s);
  const $$ = (s, c = document) => [...c.querySelectorAll(s)];
  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const fine = matchMedia("(hover: hover) and (pointer: fine)").matches;
  const html = document.documentElement;
  try { sessionStorage.setItem("md_seen", "1"); } catch (e) {}
  const IO = (cb, opts) => "IntersectionObserver" in window ? new IntersectionObserver(cb, opts) : null;

  /* ---------- Page transitions ---------- */
  const pt = $(".pt");
  if (pt && !reduce) {
    document.addEventListener("click", e => {
      const a = e.target.closest("a[href]");
      if (!a || e.defaultPrevented || e.metaKey || e.ctrlKey || e.shiftKey || e.button !== 0) return;
      if (a.target === "_blank" || a.hasAttribute("download") || a.hasAttribute("data-open") || a.hasAttribute("data-yt") || a.hasAttribute("data-checkout")) return;
      const href = a.getAttribute("href");
      if (!href || href.startsWith("#") || /^(mailto|tel|javascript|https?):/i.test(href)) return;
      const url = new URL(a.href, location.href);
      if (url.pathname === location.pathname && url.hash) return;
      e.preventDefault();
      try { sessionStorage.setItem("md_pt", "1"); } catch (err) {}
      pt.classList.add("is-leaving");
      setTimeout(() => { location.href = a.href; }, 520);
    });
    addEventListener("pageshow", ev => { if (ev.persisted) pt.classList.remove("is-leaving"); });
  }

  /* ---------- Custom cursor ---------- */
  if (fine && !reduce) {
    const dot = document.createElement("div"); dot.className = "cur";
    const ring = document.createElement("div"); ring.className = "cur-ring"; ring.innerHTML = "<span>Ansehen</span>";
    document.body.append(dot, ring);
    let x = innerWidth / 2, y = innerHeight / 2, rx = x, ry = y;
    addEventListener("pointermove", e => { x = e.clientX; y = e.clientY; document.body.classList.add("has-cursor"); }, { passive: true });
    document.addEventListener("pointerleave", () => document.body.classList.remove("has-cursor"));
    addEventListener("pointerdown", () => document.body.classList.add("cur-down"));
    addEventListener("pointerup", () => document.body.classList.remove("cur-down"));
    const loop = () => { rx += (x - rx) * .18; ry += (y - ry) * .18; dot.style.transform = `translate3d(${x}px,${y}px,0)`; ring.style.transform = `translate3d(${rx}px,${ry}px,0)`; requestAnimationFrame(loop); };
    loop();
    document.addEventListener("pointerover", e => {
      const view = e.target.closest(".cat__media, .pcard__media, .art__media, .mega__card, .video, .gallery__main, .story__media");
      const link = !view && e.target.closest("a, button, input, select, textarea, label, [role=radio]");
      document.body.classList.toggle("cur-view", !!view);
      document.body.classList.toggle("cur-link", !!link);
      if (view) ring.querySelector("span").textContent = view.matches(".video") ? "Play" : view.matches(".gallery__main") ? "Zoom" : "Ansehen";
    });
  }

  /* ---------- Magnetic buttons ---------- */
  if (fine && !reduce) {
    $$(".btn--red, .round, .fab, .cat__arrow, .totop").filter(el => !el.closest(".hero")).forEach(el => {
      el.classList.add("magnet");
      el.addEventListener("pointermove", e => { const r = el.getBoundingClientRect(); const dx = e.clientX - (r.left + r.width / 2), dy = e.clientY - (r.top + r.height / 2); el.style.transform = `translate(${dx * .18}px, ${dy * .28}px)`; });
      el.addEventListener("pointerleave", () => { el.style.transform = ""; });
    });
  }

  /* ---------- Spotlight on cards ---------- */
  $$(".benefit, .rv, .feature, .res, .ccard, .level__box, .topic-card, .mega__level, .promo__card, .video-info").forEach(el => {
    el.classList.add("spot");
    if (getComputedStyle(el).position === "static") el.style.position = "relative";
    el.addEventListener("pointermove", e => { const r = el.getBoundingClientRect(); el.style.setProperty("--mx", (e.clientX - r.left) + "px"); el.style.setProperty("--my", (e.clientY - r.top) + "px"); });
  });

  /* ---------- Ambient blobs & grid lines ---------- */
  const deco = (sel, items) => { const host = $(sel); if (!host) return; host.classList.add("deco-host"); items.forEach(([cls, css]) => { const d = document.createElement("div"); d.className = cls; d.setAttribute("aria-hidden", "true"); d.style.cssText = css; host.prepend(d); }); };
  deco(".intro", [["gridlines", ""], ["blob blob--a", "left:-120px;top:-80px"], ["blob blob--b", "right:-100px;top:40px"]]);
  deco("#levels", [["blob blob--a", "right:-160px;top:20%;opacity:.4"]]);
  deco("[aria-labelledby=cats-t]", [["blob blob--b", "left:-180px;top:30%"]]);
  deco("[aria-labelledby=story-t]", [["blob blob--a", "left:30%;top:10%;opacity:.35"]]);
  deco("[aria-labelledby=rv-t]", [["blob blob--b", "right:-120px;bottom:0"]]);
  deco(".page-hero", [["gridlines", ""], ["blob blob--a", "right:-120px;top:-60px;opacity:.4"]]);

  /* ---------- Split headings into words ---------- */
  if (!reduce) {
    $$("main .h2, .chero h1, .page-hero h1").forEach(h => {
      let i = 0;
      const walk = node => {
        [...node.childNodes].forEach(c => {
          if (c.nodeType === 3) {
            const frag = document.createDocumentFragment();
            c.textContent.split(/(\s+)/).forEach(part => {
              if (!part) return;
              if (/^\s+$/.test(part)) { frag.appendChild(document.createTextNode(part)); return; }
              const w = document.createElement("span"); w.className = "w";
              const inner = document.createElement("span"); inner.style.setProperty("--wi", i++); inner.textContent = part;
              w.appendChild(inner); frag.appendChild(w);
            });
            c.replaceWith(frag);
          } else if (c.nodeType === 1 && !c.classList.contains("w")) walk(c);
        });
      };
      h.setAttribute("aria-label", h.textContent.trim());
      walk(h); h.classList.add("split");
    });
  }
  const io = IO(es => es.forEach(en => { if (en.isIntersecting) { en.target.classList.add("is-in"); io.unobserve(en.target); } }), { rootMargin: "0px 0px -10% 0px" });
  $$(".split, .sec-num, .stats").forEach(el => io ? io.observe(el) : el.classList.add("is-in"));

  /* ---------- Hero: rotating badge, scroll cue, scroll-scale, mouse parallax ---------- */
  const hero = $(".hero__frame");
  if (hero) {
    if (!reduce) {
      const tick = () => {
        const r = hero.getBoundingClientRect();
        const p = Math.min(1, Math.max(0, -r.top / (r.height * .9)));
        $$(".hero__slide img", hero).forEach(img => { img.style.translate = `0 ${p * 60}px`; });
        requestAnimationFrame(tick);
      };
      tick();
    }
  }

  /* hide floating buttons on phones while the hero is on screen (keeps the banner clean) */
  if (hero && "IntersectionObserver" in window) {
    new IntersectionObserver(([en]) => document.body.classList.toggle("hero-in", en.intersectionRatio > .35), { threshold: [0, .35, .6, 1] }).observe(hero);
  }

  /* ---------- Back to top with progress ring ---------- */
  const tt = document.createElement("button");
  tt.className = "totop"; tt.type = "button"; tt.setAttribute("aria-label", "Nach oben");
  tt.innerHTML = '<svg class="ring" viewBox="0 0 52 52"><circle class="bg" cx="26" cy="26" r="24"/><circle class="fg" cx="26" cy="26" r="24"/></svg><svg class="arr" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 19V5M6 11l6-6 6 6"/></svg>';
  document.body.appendChild(tt);
  tt.addEventListener("click", () => scrollTo({ top: 0, behavior: reduce ? "auto" : "smooth" }));
  const onS = () => { const h = html.scrollHeight - innerHeight; const p = h > 0 ? scrollY / h : 0; tt.style.setProperty("--sp", p.toFixed(4)); tt.classList.toggle("is-on", scrollY > 700); };
  addEventListener("scroll", onS, { passive: true }); onS();

  /* ---------- Mega menu stagger ---------- */
  $$(".nav__item.has-mega").forEach(it => it.addEventListener("mouseenter", () => { const m = it.querySelector(".mega"); m.classList.remove("is-anim"); void m.offsetWidth; m.classList.add("is-anim"); $$(".mega__links li", m).forEach((li, k) => li.style.animationDelay = (k * 35) + "ms"); }));

  /* ---------- Staggered grids ---------- */
  $$(".grid-products, .benefits, .reviews, .articles, .resources, .feature-row").forEach(g => [...g.children].forEach((c, k) => { if (!c.style.getPropertyValue("--d")) c.style.setProperty("--d", (k % 4) * .07 + "s"); if (!c.classList.contains("rv-up") && !g.closest("[data-scroller]")) { c.classList.add("rv-up"); io && io.observe(c); } }));
})();
