/* MedDeal – Shopify prototype interactions.
   Frontend demo only: cart, wishlist, popups and chat run in the browser
   (localStorage). In Shopify these map to the Ajax Cart API, apps and
   theme settings – see README. */
(() => {
  "use strict";
  const $ = (s, c = document) => c.querySelector(s);
  const $$ = (s, c = document) => [...c.querySelectorAll(s)];
  const ROOT = document.body.dataset.root || "";
  const PRODUCTS = window.MD_PRODUCTS || [];
  const U = s => !s || /^(https?:|data:|\/)/.test(s) ? s : ROOT + s;
  const byId = Object.fromEntries(PRODUCTS.map(p => [p.id, p]));
  const CFG = Object.assign({ freeShip: 99, shipping: 4.95, packs: { 1: 0, 3: 10, 5: 15, 10: 20 }, subDiscount: 20 }, window.MD_CONFIG || {});
  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const store = {
    get(k, d) { try { const v = localStorage.getItem(k); return v ? JSON.parse(v) : d; } catch { return d; } },
    set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} },
    sget(k) { try { return sessionStorage.getItem(k); } catch { return null; } },
    sset(k, v) { try { sessionStorage.setItem(k, v); } catch {} }
  };
  const eur = n => n.toLocaleString("de-DE", { style: "currency", currency: "EUR" });
  const ICON = {
    check: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M20 6 9 17l-5-5"/></svg>',
    x: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M18 6 6 18M6 6l12 12"/></svg>',
    bag: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M6 7h12l1 13H5L6 7Z"/><path d="M9 7a3 3 0 0 1 6 0"/></svg>'
  };

  /* ---------- Toast ---------- */
  const toastEl = $("#toast");
  let toastT;
  function toast(msg) {
    if (!toastEl) return;
    toastEl.innerHTML = ICON.check + "<span></span>";
    toastEl.querySelector("span").textContent = msg;
    toastEl.classList.add("is-on");
    clearTimeout(toastT);
    toastT = setTimeout(() => toastEl.classList.remove("is-on"), 2800);
  }
  window.mdToast = toast;

  /* ---------- Header: sticky state, height var ---------- */
  const header = $(".site-header");
  const setH = () => document.documentElement.style.setProperty("--header-h", (header ? header.offsetHeight : 0) + "px");
  setH(); addEventListener("resize", setH);
  addEventListener("scroll", () => header && header.classList.toggle("is-scrolled", scrollY > 10), { passive: true });

  /* ---------- Mega menu ---------- */
  $$(".nav__item.has-mega").forEach(item => {
    const btn = item.querySelector(".nav__link");
    let t;
    const open = () => { clearTimeout(t); $$(".nav__item.is-open").forEach(i => i !== item && i.classList.remove("is-open")); item.classList.add("is-open"); btn.setAttribute("aria-expanded", "true"); };
    const close = () => { t = setTimeout(() => { item.classList.remove("is-open"); btn.setAttribute("aria-expanded", "false"); }, 120); };
    item.addEventListener("mouseenter", open);
    item.addEventListener("mouseleave", close);
    btn.addEventListener("click", e => {
      if (matchMedia("(hover: none)").matches || e.detail === 0) { e.preventDefault(); item.classList.contains("is-open") ? close() : open(); }
    });
    item.addEventListener("focusout", e => { if (!item.contains(e.relatedTarget)) close(); });
    item.addEventListener("keydown", e => { if (e.key === "Escape") { close(); btn.focus(); } });
  });

  /* ---------- Drawers ---------- */
  let lastFocus;
  function openDrawer(id) {
    const d = document.getElementById(id); if (!d) return;
    lastFocus = document.activeElement;
    d.classList.add("is-open"); d.setAttribute("aria-hidden", "false");
    document.documentElement.style.overflow = "hidden";
    setTimeout(() => { const f = d.querySelector("input, button, a"); f && f.focus({ preventScroll: true }); }, 60);
  }
  function closeDrawer(d) {
    d.classList.remove("is-open"); d.setAttribute("aria-hidden", "true");
    if (!$(".drawer.is-open") && !$(".modal.is-open")) document.documentElement.style.overflow = "";
    lastFocus && lastFocus.focus && lastFocus.focus({ preventScroll: true });
  }
  document.addEventListener("click", e => {
    const o = e.target.closest("[data-open]");
    if (o) { e.preventDefault(); openDrawer(o.dataset.open); }
    const c = e.target.closest("[data-close]");
    if (c) { const d = c.closest(".drawer, .modal"); d && (d.classList.contains("modal") ? closeModal(d) : closeDrawer(d)); }
  });
  document.addEventListener("keydown", e => {
    if (e.key !== "Escape") return;
    $$(".drawer.is-open").forEach(closeDrawer);
    $$(".modal.is-open").forEach(closeModal);
    $$(".lang.is-open").forEach(l => l.classList.remove("is-open"));
    chat && chat.classList.contains("is-open") && toggleChat(false);
  });
  $$(".mnav [aria-expanded]").forEach(b => b.addEventListener("click", () => {
    const on = b.getAttribute("aria-expanded") !== "true";
    b.setAttribute("aria-expanded", on); b.nextElementSibling.classList.toggle("is-open", on);
  }));

  /* ---------- Language switcher (demo) ---------- */
  $$(".lang").forEach(l => {
    const btn = l.querySelector(".lang__btn");
    btn.addEventListener("click", e => { e.stopPropagation(); l.classList.toggle("is-open"); btn.setAttribute("aria-expanded", l.classList.contains("is-open")); });
    l.querySelectorAll("[data-lang]").forEach(o => o.addEventListener("click", () => {
      $$("[data-lang]").forEach(x => x.setAttribute("aria-checked", x.dataset.lang === o.dataset.lang));
      $$(".lang__btn .code").forEach(c => c.textContent = o.dataset.lang.toUpperCase());
      l.classList.remove("is-open");
      if (o.dataset.lang !== "de") toast(`${o.textContent.trim()}: Übersetzung folgt über Shopify Translate & Adapt`);
    }));
  });
  document.addEventListener("click", e => $$(".lang.is-open").forEach(l => !l.contains(e.target) && l.classList.remove("is-open")));

  /* ---------- Search suggestions ---------- */
  const norm = s => s.toLowerCase().replace(/ä/g, "a").replace(/ö/g, "o").replace(/ü/g, "u").replace(/ae/g, "a").replace(/oe/g, "o").replace(/ue/g, "u").replace(/ß/g, "ss").normalize("NFD").replace(/[\u0300-\u036f]/g, "");
  $$(".search").forEach(box => {
    const input = box.querySelector("input"), list = box.querySelector(".suggest");
    if (!input || !list) return;
    let idx = -1;
    const render = () => {
      const q = input.value.trim(); idx = -1;
      if (q.length < 2) { list.classList.remove("is-open"); return; }
      const nq = norm(q), terms = nq.split(/\s+/);
      const hits = PRODUCTS.filter(p => terms.every(t => norm(p.name + " " + p.id + " " + (p.ct || "")).includes(t))).slice(0, 6);
      const cats = (window.MD_CATS || []).filter(c => norm(c.title).includes(nq)).slice(0, 3);
      const hl = s => s.replace(new RegExp("(" + q.replace(/[.*+?^${}()|[\]\\]/g, "\\$&") + ")", "ig"), "<mark>$1</mark>");
      let h = "";
      if (cats.length) h += '<div class="suggest__label">Kategorien</div>' + cats.map(c => `<a href="${ROOT}collections/${c.slug}.html"><b>${hl(c.title)}</b></a>`).join("");
      h += '<div class="suggest__label">Produkte</div>';
      h += hits.length ? hits.map(p => `<a href="${ROOT}products/${p.slug}.html"><img src="${U(p.img)}" alt="" loading="lazy"><div><b>${hl(p.name)}</b><span>Art.-Nr. ${p.id} · ${eur(p.price)}</span></div></a>`).join("")
        : `<div style="padding:12px;font-size:14px;color:var(--muted)">Keine Treffer für „${q.replace(/</g, "")}“ – versuchen Sie z. B. „Bündchen“ oder eine Artikelnummer.</div>`;
      h += `<a href="${ROOT}pages/suche.html?q=${encodeURIComponent(q)}" style="justify-content:center;font-weight:600;font-family:var(--f-head);font-size:14px">Alle Ergebnisse anzeigen →</a>`;
      list.innerHTML = h; list.classList.add("is-open");
    };
    input.addEventListener("input", render);
    input.addEventListener("focus", render);
    input.addEventListener("keydown", e => {
      const items = $$("a", list); if (!items.length) return;
      if (e.key === "ArrowDown" || e.key === "ArrowUp") {
        e.preventDefault(); idx = (idx + (e.key === "ArrowDown" ? 1 : -1) + items.length) % items.length;
        items.forEach((a, i) => a.classList.toggle("is-active", i === idx));
      } else if (e.key === "Enter" && idx > -1) { e.preventDefault(); location.href = items[idx].href; }
      else if (e.key === "Escape") list.classList.remove("is-open");
    });
    document.addEventListener("click", e => !box.contains(e.target) && list.classList.remove("is-open"));
    box.querySelector("form").addEventListener("submit", e => { e.preventDefault(); location.href = `${ROOT}pages/suche.html?q=${encodeURIComponent(input.value.trim())}`; });
  });

  /* ---------- Cart (localStorage demo of Shopify Ajax Cart) ---------- */
  let cart = store.get("md_cart", []);
  /* V4.0: automatic 19 % on all "Angebote" items in cart & checkout – not combinable with pack, subscription or coupon discounts */
  const SALE = CFG.saleDiscount || 19;
  const isSale = l => !!(byId[l.id] && byId[l.id].sale19);
  const unitPrice = l => { const p = byId[l.id]; if (!p) return 0; if (isSale(l)) return Math.round(p.price * (1 - SALE / 100) * 100) / 100; let u = p.price * (1 - (CFG.packs[l.pack] || 0) / 100); if (l.plan === "sub") u *= 1 - CFG.subDiscount / 100; return Math.round(u * 100) / 100; };
  const lineTotal = l => unitPrice(l) * l.pack * l.qty;
  const lineFull = l => (byId[l.id] ? byId[l.id].price : 0) * l.pack * l.qty;
  function saveCart() { store.set("md_cart", cart); renderCart(); }
  function addToCart(item) {
    const key = [item.id, item.variant, item.pack, item.plan, item.interval].join("|");
    const ex = cart.find(l => l.key === key);
    ex ? (ex.qty += item.qty) : cart.push(Object.assign({ key }, item));
    saveCart();
    const c = $(".hact--cart"); c && (c.classList.remove("bump"), void c.offsetWidth, c.classList.add("bump"));
  }
  window.mdAddToCart = addToCart;
  function renderCart() {
    const n = cart.reduce((a, l) => a + l.qty, 0);
    $$(".cart-count").forEach(c => { c.textContent = n; c.classList.toggle("has", n > 0); });
    const sub = cart.reduce((a, l) => a + lineTotal(l), 0);
    const full = cart.reduce((a, l) => a + lineFull(l), 0);
    const allSub = cart.length && cart.every(l => l.plan === "sub");
    const free = sub >= CFG.freeShip || allSub || !cart.length;
    const ship = free ? 0 : CFG.shipping;
    const itemsHTML = cart.map(l => {
      const p = byId[l.id]; if (!p) return "";
      const meta = isSale(l) ? [l.variant, l.pack > 1 ? `${l.pack} Stück` : "", `<span class="citem__sale">Angebot −${SALE} % automatisch</span>`].filter(Boolean).join("<br>")
        : [l.variant, l.pack > 1 ? `${l.pack}er-Pack (−${CFG.packs[l.pack]} %)` : "", l.plan === "sub" ? `Abo · alle ${l.interval || 4} Wochen (−${CFG.subDiscount} %)` : "Einmalkauf"].filter(Boolean).join("<br>");
      return `<div class="citem" data-key="${l.key}"><a class="citem__img" href="${ROOT}products/${p.slug}.html"><img src="${U(p.img)}" alt=""></a><div><a class="citem__t" href="${ROOT}products/${p.slug}.html">${p.name}</a><div class="citem__v">${meta}</div><div class="citem__row"><div class="qty"><button type="button" data-q="-1" aria-label="Weniger">−</button><input type="number" value="${l.qty}" min="1" aria-label="Menge" readonly><button type="button" data-q="1" aria-label="Mehr">+</button></div><div class="citem__p">${lineFull(l) > lineTotal(l) ? `<s>${eur(lineFull(l))}</s>` : ""}${eur(lineTotal(l))}</div></div><button class="citem__rm" type="button" data-rm>Entfernen</button></div></div>`;
    }).join("");
    const empty = `<div class="cart-empty">${ICON.bag}<h3 style="font-size:20px;margin-bottom:8px">Ihr Warenkorb ist leer</h3><p class="muted">Entdecken Sie unsere meistverkauften Bündchen und Boxer.</p><a class="btn btn--red" href="${ROOT}collections/stoma-produkte.html">Stoma Produkte entdecken</a></div>`;
    const remain = Math.max(0, CFG.freeShip - sub);
    const shipBar = cart.length ? `<div class="ship-bar" data-ph>${free ? "<b>Glückwunsch!</b> Ihre Bestellung wird kostenlos versendet." : `Noch <b>${eur(remain)}</b> bis zum kostenlosen Versand in Deutschland.`}<div class="ship-bar__track"><i style="width:${Math.min(100, sub / CFG.freeShip * 100)}%"></i></div></div>` : "";
    const saleSave = cart.filter(isSale).reduce((a, l) => a + lineFull(l) - lineTotal(l), 0), packSave = full - sub - saleSave;
    const totals = `<div class="totals"><div><span>Zwischensumme</span><span>${eur(full)}</span></div>${saleSave > 0.004 ? `<div class="disc"><span>Angebots-Rabatt ${SALE} % (automatisch)</span><span>−${eur(saleSave)}</span></div>` : ""}${packSave > 0.004 ? `<div class="disc"><span>Ersparnis (Pack/Abo)</span><span>−${eur(packSave)}</span></div>` : ""}<div><span>Versand (DE)</span><span>${ship ? eur(ship) : "Kostenlos"}</span></div><div class="grand"><span>Gesamt</span><span>${eur(sub + ship)}</span></div></div><p class="small muted" style="margin:0 0 14px">inkl. MwSt. · Rabattcodes werden im Checkout eingelöst.${saleSave > 0 ? " Der Angebots-Rabatt ist nicht mit anderen Aktionen kombinierbar." : ""}</p>`;
    $$("[data-cart-items]").forEach(el => el.innerHTML = cart.length ? shipBar + itemsHTML : empty);
    $$("[data-cart-totals]").forEach(el => el.innerHTML = cart.length ? totals : "");
    $$("[data-cart-foot]").forEach(el => el.hidden = !cart.length);
  }
  document.addEventListener("click", e => {
    const row = e.target.closest(".citem"); if (!row) return;
    const l = cart.find(x => x.key === row.dataset.key); if (!l) return;
    const q = e.target.closest("[data-q]");
    if (q) { l.qty = Math.max(1, l.qty + +q.dataset.q); saveCart(); }
    if (e.target.closest("[data-rm]")) { cart = cart.filter(x => x !== l); saveCart(); }
  });
  document.addEventListener("click", e => {
    const b = e.target.closest("[data-checkout]"); if (!b) return;
    e.preventDefault(); toast("Demo: Weiterleitung zum Shopify Checkout (PayPal, Klarna, Kreditkarte)");
  });
  renderCart();

  /* Quick add from product cards */
  document.addEventListener("click", e => {
    const b = e.target.closest("[data-quick]"); if (!b) return;
    e.preventDefault();
    const p = byId[b.dataset.quick]; if (!p) return;
    const variant = [p.colors[0], p.sizes[0]].filter(Boolean).join(" / ");
    addToCart({ id: p.id, variant: variant + (p.sizes.length > 1 ? " (Größe im Warenkorb prüfen)" : ""), qty: 1, pack: 1, plan: "once" });
    openDrawer("cart-drawer");
  });

  /* ---------- Wishlist ---------- */
  let wish = store.get("md_wish", []);
  function renderWish() {
    $$(".wish-count").forEach(c => { c.textContent = wish.length; c.classList.toggle("has", wish.length > 0); });
    $$("[data-wish]").forEach(b => { const on = wish.includes(+b.dataset.wish); b.classList.toggle("is-on", on); b.setAttribute("aria-pressed", on); });
  }
  document.addEventListener("click", e => {
    const b = e.target.closest("[data-wish]"); if (!b) return;
    e.preventDefault();
    const id = +b.dataset.wish;
    wish = wish.includes(id) ? wish.filter(x => x !== id) : [...wish, id];
    store.set("md_wish", wish); renderWish();
    toast(wish.includes(id) ? "Zur Wunschliste hinzugefügt" : "Von der Wunschliste entfernt");
    const page = $("[data-wish-page]"); page && renderWishPage(page);
  });
  function renderWishPage(el) {
    const tpl = $("#pcard-tpl");
    const items = wish.map(id => byId[id]).filter(Boolean);
    el.innerHTML = items.length ? `<div class="grid-products">${items.map(p => window.mdCardHTML(p)).join("")}</div>` :
      `<div class="wish-empty"><h2 class="h3" style="margin-bottom:10px">Noch nichts gemerkt</h2><p class="muted">Tippen Sie auf das Herz bei einem Produkt, um es hier zu speichern.</p><a class="btn btn--red" href="${ROOT}collections/stoma-produkte.html">Produkte entdecken</a></div>`;
    renderWish();
  }
  window.mdCardHTML = p => {
    const sale = p.reg > p.price;
    return `<article class="pcard"><a class="pcard__media${p.img2 ? "" : " single"}" href="${ROOT}products/${p.slug}.html"><img class="main" src="${U(p.img)}" alt="${p.name}" loading="lazy">${p.img2 ? `<img class="alt" src="${U(p.img2)}" alt="" loading="lazy">` : ""}${p.level ? `<span class="pcard__level chip chip--l${p.level}"><span class="dot"></span>Level ${p.level}</span>` : ""}</a><div class="pcard__badges">${sale ? `<span class="chip chip--red">−${Math.round((1 - p.price / p.reg) * 100)} %</span>` : ""}</div><button class="pcard__wish" data-wish="${p.id}" aria-label="Merken"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7"><path d="M12 20s-7-4.4-9-9.2C1.6 7.4 3.8 4 7.2 4c2 0 3.4 1.1 4.8 2.8C13.4 5.1 14.8 4 16.8 4c3.4 0 5.6 3.4 4.2 6.8C19 15.6 12 20 12 20Z"/></svg></button><div class="pcard__info"><h3 class="pcard__title"><a href="${ROOT}products/${p.slug}.html">${p.name}</a></h3><div class="pcard__price">${sale ? `<span class="sale">${eur(p.price)}</span><s>${eur(p.reg)}</s>` : eur(p.price)}</div><span class="pcard__stock${p.back ? " is-back" : p.stock < 15 ? " is-low" : ""}">${p.back ? "Lieferrückstand · ca. 7–10 Tage" : (p.stock < 15 ? "Nur noch " + p.stock + " Stk. verfügbar" : "Auf Lager · " + p.stock + " Stk.")}</span></div></article>`;
  };
  renderWish();
  const wp = $("[data-wish-page]"); wp && renderWishPage(wp);

  /* ---------- Search results page ---------- */
  const sp = $("[data-search-page]");
  if (sp) {
    const q = new URLSearchParams(location.search).get("q") || "";
    const inp = $("[data-search-input]"); inp && (inp.value = q);
    const terms = norm(q).split(/\s+/).filter(Boolean);
    const BY = {}; PRODUCTS.forEach(p => BY[p.id] = p);
    let n = 0;
    $$(".pcard", sp).forEach(c => {
      const p = BY[c.dataset.id] || {};
      const hay = norm((p.name || c.dataset.name || "") + " " + (p.id || "") + " " + (p.sku || "") + " " + (p.ean || "") + " " + (p.ct || "") + " " + (p.desc || ""));
      const ok = !terms.length || terms.every(t => hay.includes(t));
      c.classList.toggle("is-nomatch", !ok); ok && n++;
    });
    $("[data-search-title]").textContent = q ? `${n} Ergebnis${n === 1 ? "" : "se"} für „${q}“` : "Alle Produkte";
  }

  /* ---------- Accordions (generic + level QA) ---------- */
  document.addEventListener("click", e => {
    const q = e.target.closest(".acc__q, .qa__q"); if (!q) return;
    const open = q.getAttribute("aria-expanded") !== "true";
    const group = q.closest("[data-single]");
    group && $$(".acc__q, .qa__q", group).forEach(x => x !== q && x.setAttribute("aria-expanded", "false"));
    q.setAttribute("aria-expanded", open);
  });

  /* Levels: hover reveals questions (CSS); tap toggles on touch devices */
  $$(".level").forEach(lv => {
    const box = lv.querySelector(".level__box");
    box.addEventListener("click", e => {
      if (e.target.closest(".qa__q, a, .x")) return;
      if (matchMedia("(hover: none)").matches || !lv.classList.contains("is-open")) {
        $$(".level.is-open").forEach(o => o !== lv && o.classList.remove("is-open"));
        lv.classList.add("is-open");
      }
    });
    box.addEventListener("keydown", e => { if ((e.key === "Enter" || e.key === " ") && e.target === box) { e.preventDefault(); lv.classList.toggle("is-open"); } });
    const x = lv.querySelector(".level__faq .x");
    x && x.addEventListener("click", e => { e.stopPropagation(); lv.classList.remove("is-open"); document.activeElement && document.activeElement.blur(); box.blur(); });
    lv.addEventListener("mouseleave", () => matchMedia("(hover: hover)").matches && lv.classList.remove("is-open"));
  });

  /* ---------- Hero: images change while the cursor moves over it ---------- */
  const hero = $(".hero__frame");
  if (hero) {
    const slides = $$(".hero__slide", hero), copies = $$(".hero__copy", hero), segs = $$(".hero__seg", hero), bars = $$(".hero__bar", hero);
    let cur = 0, timer;
    const IDLE = 6500;
    hero.style.setProperty("--dur", IDLE + "ms");
    const go = i => {
      cur = (i + slides.length) % slides.length;
      slides.forEach((s, k) => s.classList.toggle("is-active", k === cur));
      copies.forEach((s, k) => s.classList.toggle("is-active", k === cur));
      segs.forEach((s, k) => { s.classList.toggle("is-active", k === cur); s.setAttribute("aria-current", k === cur); });
      bars.forEach((b, k) => { b.classList.remove("is-active"); b.classList.toggle("is-done", k < cur); });
      if (bars[cur]) { void bars[cur].offsetWidth; bars[cur].classList.add("is-active"); }
      schedule();
    };
    // Slider: automatic change, arrows, chapter tabs and swipe. (No hover-triggered changes – client feedback 04.11.26)
    const schedule = () => { clearTimeout(timer); if (reduce) return; timer = setTimeout(() => go(cur + 1), IDLE); };
    segs.forEach((s, k) => s.addEventListener("click", () => go(k)));
    $$("[data-hero-dir]", hero).forEach(btn => btn.addEventListener("click", e => { e.stopPropagation(); go(cur + +btn.dataset.heroDir); }));
    let sx = null;
    hero.addEventListener("touchstart", e => sx = e.touches[0].clientX, { passive: true });
    hero.addEventListener("touchend", e => { if (sx == null) return; const dx = e.changedTouches[0].clientX - sx; if (Math.abs(dx) > 40) go(cur + (dx < 0 ? 1 : -1)); sx = null; });
    document.addEventListener("visibilitychange", () => document.hidden ? clearTimeout(timer) : schedule());
    go(0);
  }

  /* ---------- Product scrollers ---------- */
  $$("[data-scroller]").forEach(s => {
    const track = s.querySelector(".grid-products");
    s.querySelectorAll("[data-dir]").forEach(b => b.addEventListener("click", () => track.scrollBy({ left: +b.dataset.dir * track.clientWidth * .8, behavior: "smooth" })));
  });

  /* ---------- Video: click-to-load (privacy friendly) ---------- */
  document.addEventListener("click", e => {
    const v = e.target.closest("[data-yt]"); if (!v) return;
    e.preventDefault();
    v.innerHTML = `<iframe src="https://www.youtube-nocookie.com/embed/${v.dataset.yt}?autoplay=1&rel=0" title="Video" allow="autoplay; encrypted-media; picture-in-picture" allowfullscreen></iframe>`;
  });

  /* ---------- Collection filters & sort ---------- */
  const grid = $("[data-collection]");
  if (grid) {
    const cards = $$(".pcard", grid);
    const state = {};
    const counter = $("[data-count]"), empty = $(".empty"), chips = $(".active-filters");
    const apply = () => {
      let n = 0;
      cards.forEach(c => {
        const ok = !c.classList.contains("is-nomatch") && Object.entries(state).every(([k, set]) => !set.size || [...set].some(v => (c.dataset[k] || "").split("|").includes(v)));
        c.classList.toggle("is-hidden", !ok); ok && n++;
      });
      counter && (counter.textContent = `${n} Produkt${n === 1 ? "" : "e"}`);
      empty && empty.classList.toggle("is-on", n === 0);
      $$(".fwrap").forEach(w => { const k = w.dataset.key, c = state[k] ? state[k].size : 0; const b = w.querySelector(".n"); b.textContent = c; b.classList.toggle("has", c > 0); });
      if (chips) {
        const list = Object.entries(state).flatMap(([k, s]) => [...s].map(v => [k, v]));
        chips.innerHTML = list.map(([k, v]) => `<button type="button" data-unf="${k}|${v}">${k === "level" ? "Level " + v : v}${ICON.x}</button>`).join("") + (list.length ? '<button type="button" class="clear" data-unf="*">Alle zurücksetzen</button>' : "");
      }
    };
    $$(".fwrap").forEach(w => {
      const k = w.dataset.key; state[k] = new Set();
      w.querySelector(".fbtn").addEventListener("click", e => { e.stopPropagation(); $$(".fwrap.is-open").forEach(o => o !== w && o.classList.remove("is-open")); w.classList.toggle("is-open"); });
      w.querySelectorAll("input").forEach(i => i.addEventListener("change", () => { i.checked ? state[k].add(i.value) : state[k].delete(i.value); apply(); }));
    });
    document.addEventListener("click", e => {
      if (!e.target.closest(".fwrap")) $$(".fwrap.is-open").forEach(o => o.classList.remove("is-open"));
      const u = e.target.closest("[data-unf]"); if (!u) return;
      if (u.dataset.unf === "*") { Object.values(state).forEach(s => s.clear()); $$(".fwrap input").forEach(i => i.checked = false); }
      else { const [k, v] = u.dataset.unf.split("|"); state[k].delete(v); $$(`.fwrap[data-key="${k}"] input`).forEach(i => i.value === v && (i.checked = false)); }
      apply();
    });
    const sort = $("[data-sort]");
    sort && sort.addEventListener("change", () => {
      const v = sort.value;
      const arr = [...cards].sort((a, b) => v === "price-asc" ? a.dataset.price - b.dataset.price : v === "price-desc" ? b.dataset.price - a.dataset.price : v === "name" ? a.dataset.name.localeCompare(b.dataset.name, "de") : v === "sale" ? b.dataset.off - a.dataset.off : a.dataset.pos - b.dataset.pos);
      arr.forEach(c => grid.appendChild(c));
    });
    apply();
  }

  /* ---------- Product page ---------- */
  const pdp = $("[data-pdp]");
  if (pdp) {
    const p = byId[pdp.dataset.pdp];
    const sel = { color: p.colors[0] || "", size: p.sizes[0] || "", opt2: p.opt2 ? p.opt2.values[0] : "", pack: 1, plan: "once", interval: 4, qty: 1 };
    // gallery
    const main = $(".gallery__main", pdp), slides = $$(".slide", main), thumbs = $$(".gallery__thumbs button", pdp), dots = $$(".gallery__dots span", pdp);
    let gi = 0;
    const show = i => { gi = (i + slides.length) % slides.length; slides.forEach((s, k) => s.classList.toggle("is-active", k === gi)); thumbs.forEach((t, k) => t.classList.toggle("is-active", k === gi)); dots.forEach((d, k) => d.classList.toggle("is-active", k === gi)); main.classList.remove("is-zoom"); };
    thumbs.forEach((t, k) => { t.addEventListener("click", () => show(k)); t.addEventListener("mouseenter", () => show(k)); });
    $$("[data-g]", pdp).forEach(b => b.addEventListener("click", e => { e.stopPropagation(); show(gi + +b.dataset.g); }));
    main.addEventListener("mousemove", e => { if (!main.classList.contains("is-zoom")) return; const r = main.getBoundingClientRect(); const img = slides[gi].querySelector("img"); img.style.transformOrigin = `${(e.clientX - r.left) / r.width * 100}% ${(e.clientY - r.top) / r.height * 100}%`; });
    main.addEventListener("click", e => { if (matchMedia("(hover: none)").matches) return; main.classList.toggle("is-zoom"); main.dispatchEvent(new MouseEvent("mousemove", e)); });
    main.addEventListener("mouseleave", () => main.classList.remove("is-zoom"));
    let tx = null;
    main.addEventListener("touchstart", e => tx = e.touches[0].clientX, { passive: true });
    main.addEventListener("touchend", e => { if (tx == null) return; const dx = e.changedTouches[0].clientX - tx; if (Math.abs(dx) > 40) show(gi + (dx < 0 ? 1 : -1)); tx = null; });
    show(0);

    const setChecked = (group, btn) => { $$(`[data-group="${group}"]`, pdp).forEach(b => b.setAttribute("aria-checked", b === btn)); };
    $$("[data-group]", pdp).forEach(b => b.addEventListener("click", () => {
      const g = b.dataset.group; setChecked(g, b);
      sel[g] = g === "pack" ? +b.dataset.value : b.dataset.value;
      const lab = $(`[data-label="${g}"]`, pdp); lab && (lab.textContent = b.dataset.value);
      if (g === "color") { const idx = +(b.dataset.img || -1); idx > -1 && show(idx); }
      update();
    }));
    const intervalSel = $("[data-interval]", pdp);
    intervalSel && intervalSel.addEventListener("change", e => { e.stopPropagation(); sel.interval = +intervalSel.value; update(); });
    intervalSel && intervalSel.addEventListener("click", e => e.stopPropagation());
    const qin = $(".atc .qty input", pdp);
    $$(".atc .qty button", pdp).forEach(b => b.addEventListener("click", () => { sel.qty = Math.max(1, Math.min(99, sel.qty + +b.dataset.step)); qin.value = sel.qty; update(); }));
    qin.addEventListener("change", () => { sel.qty = Math.max(1, Math.min(99, parseInt(qin.value) || 1)); qin.value = sel.qty; update(); });

    function update() {
      const packOff = CFG.packs[sel.pack] || 0;
      const unit = p.price * (1 - packOff / 100);
      const once = unit * sel.pack, sub = once * (1 - CFG.subDiscount / 100);
      const total = (sel.plan === "sub" ? sub : once) * sel.qty;
      const full = p.reg * sel.pack * sel.qty;
      $$("[data-pack-price]", pdp).forEach(el => { const n = +el.dataset.packPrice; el.textContent = eur(p.price * (1 - (CFG.packs[n] || 0) / 100)) + " / Stk."; });
      $("[data-plan-once]", pdp).textContent = eur(once);
      $("[data-plan-sub]", pdp).textContent = eur(sub);
      const now = $("[data-now]", pdp); now.textContent = eur(total);
      const was = $("[data-was]", pdp), save = $("[data-save]", pdp);
      const saved = full - total;
      now.classList.toggle("sale", saved > 0.009);
      was.textContent = saved > 0.009 ? eur(full) : ""; was.hidden = !(saved > 0.009);
      save.textContent = saved > 0.009 ? `Sie sparen ${eur(saved)}` : ""; save.hidden = !(saved > 0.009);
      $("[data-unit]", pdp).textContent = sel.pack > 1 || sel.qty > 1 ? `${sel.qty} × ${sel.pack}er-Pack · ${eur(total / (sel.pack * sel.qty))} pro Stück · inkl. MwSt.` : "inkl. MwSt., zzgl. Versandkosten";
      $$("[data-sticky-price]").forEach(el => el.textContent = eur(total));
    }
    update();

    const atcBtns = $$("[data-atc]");
    atcBtns.forEach(btn => btn.addEventListener("click", () => {
      if (p.sizes.length > 1 && !sel.size) { toast("Bitte wählen Sie eine Größe"); return; }
      const variant = [sel.color, sel.size, sel.opt2].filter(Boolean).join(" / ");
      addToCart({ id: p.id, variant, qty: sel.qty, pack: sel.pack, plan: sel.plan, interval: sel.plan === "sub" ? sel.interval : null });
      atcBtns.forEach(b => { b.classList.add("is-added"); b.querySelector("span").textContent = "Hinzugefügt ✓"; });
      setTimeout(() => atcBtns.forEach(b => { b.classList.remove("is-added"); b.querySelector("span").textContent = b.dataset.label; }), 1800);
      openDrawer("cart-drawer");
    }));

    // sticky ATC on mobile
    const sticky = $(".sticky-atc"), mainAtc = $(".atc", pdp);
    if (sticky && "IntersectionObserver" in window) {
      new IntersectionObserver(([en]) => {
        const on = !en.isIntersecting && en.boundingClientRect.top < 0 && innerWidth < 1100;
        sticky.classList.toggle("is-on", on); document.body.classList.toggle("has-sticky", on);
      }).observe(mainAtc);
    }
  }

  /* ---------- Forms (demo) ---------- */
  document.addEventListener("submit", e => {
    const f = e.target.closest("[data-demo-form]"); if (!f) return;
    e.preventDefault();
    if (!f.checkValidity()) { f.reportValidity(); return; }
    f.classList.add("is-sent");
    const msg = f.dataset.demoForm; msg && toast(msg);
    if (f.closest("#welcome-modal, #exit-modal")) store.set("md_popup_done", 1);
  });
  document.addEventListener("click", e => {
    const c = e.target.closest("[data-copy]"); if (!c) return;
    navigator.clipboard && navigator.clipboard.writeText(c.dataset.copy).then(() => toast("Code kopiert"));
  });

  /* ---------- Marketing popups ---------- */
  function openModal(m) {
    if (!m || $(".modal.is-open") || $(".drawer.is-open")) return false;
    lastFocus = document.activeElement;
    m.classList.add("is-open"); m.setAttribute("aria-hidden", "false");
    document.documentElement.style.overflow = "hidden";
    setTimeout(() => { const i = m.querySelector("input"); i && i.focus({ preventScroll: true }); }, 80);
    return true;
  }
  function closeModal(m) {
    m.classList.remove("is-open"); m.setAttribute("aria-hidden", "true");
    if (!$(".drawer.is-open")) document.documentElement.style.overflow = "";
    store.sset("md_popup_session", "1");
    lastFocus && lastFocus.focus && lastFocus.focus({ preventScroll: true });
  }
  window.mdOpenModal = id => openModal(document.getElementById(id));
  document.addEventListener("click", e => { if (e.target.closest("[data-offer]")) { e.preventDefault(); const w = document.getElementById("welcome-modal"); w && (w.querySelector("form") && w.querySelector("form").classList.remove("is-sent"), openModal(w)); } });
  const params = new URLSearchParams(location.search);
  const popupsAllowed = () => !store.get("md_popup_done", 0) && !store.sget("md_popup_session");
  const welcome = $("#welcome-modal"), exitM = $("#exit-modal");
  if (welcome) {
    const delay = params.has("popup") ? 300 : (document.documentElement.classList.contains("pl-skip") ? 900 : 2300); // opens right after the intro loader // opens shortly after the site is opened (kickoff)
    setTimeout(() => { if (popupsAllowed() && !(chat && chat.classList.contains("is-open"))) openModal(welcome) && store.sset("md_popup_session", "1"); }, delay);
  }
  if (exitM && matchMedia("(hover: hover)").matches) {
    const armAt = Date.now() + 8000;
    document.addEventListener("mouseout", e => {
      if (e.relatedTarget || e.clientY > 8 || Date.now() < armAt) return;
      if (!popupsAllowed()) return;
      openModal(exitM) && store.sset("md_popup_session", "1");
    });
  }

  /* ---------- Chatbot "Sana" (frontend demo) ---------- */
  const chat = $("#chat"), chatFab = $("#chat-fab");
  const WELCOME = "Hallo, ich bin Sana, Ihr digitaler Assistent. Wie kann ich Ihnen helfen? Schildern Sie Ihr Problem in ein paar Sätzen oder tragen Sie Ihre E-Mail ein. Unser Support meldet sich umgehend bei Ihnen per Mail.";
  const log = chat ? $(".chat__log", chat) : null;
  let chatStarted = false, waitingEmail = false, lastQuestion = "";
  function addMsg(text, who = "bot", html = false) {
    const m = document.createElement("div"); m.className = "msg msg--" + who;
    html ? (m.innerHTML = text) : (m.textContent = text);
    log.appendChild(m); log.scrollTop = log.scrollHeight;
  }
  function botSay(text, html) {
    const t = document.createElement("div"); t.className = "msg msg--bot typing"; t.innerHTML = "<i></i><i></i><i></i>";
    log.appendChild(t); log.scrollTop = log.scrollHeight;
    setTimeout(() => { t.remove(); addMsg(text, "bot", html); }, reduce ? 50 : 700);
  }
  function toggleChat(on) {
    if (!chat) return;
    on = on ?? !chat.classList.contains("is-open");
    chat.classList.toggle("is-open", on); chat.setAttribute("aria-hidden", !on);
    chatFab && chatFab.setAttribute("aria-expanded", on);
    const ping = chatFab && chatFab.querySelector(".ping"); ping && ping.remove();
    if (on && !chatStarted) { chatStarted = true; botSay(WELCOME); }
    if (on) setTimeout(() => $(".chat__form input", chat).focus({ preventScroll: true }), 300);
    store.sset("md_chat_seen", "1");
  }
  window.mdToggleChat = toggleChat;
  const emailRe = /[^\s@]+@[^\s@]+\.[^\s@]{2,}/;
  const answers = [
    [/hernie|bruch/i, `Für Hernien empfehlen sich häufig Level-3-Gürtel. Schauen Sie sich unsere Seite <a href="${ROOT}collections/hernie-behandeln.html">Hernie behandeln</a> an – und klären Sie die Versorgung bitte ärztlich ab.`],
    [/versand|liefer|paket|dauer/i, `Innerhalb Deutschlands versenden wir in der Regel innerhalb von 1–3 Werktagen – diskret verpackt. Bei Lieferungen außerhalb Europas kann es aktuell zu Verzögerungen kommen. Mehr dazu: <a href="${ROOT}pages/versand-rueckgabe.html">Versand & Rückgabe</a>.`],
    [/level|stärke|halt|unterstützung|welches/i, `Wir unterscheiden Level 1 (leicht), Level 2 (mittel) und Level 3 (fest). Unser <a href="${ROOT}pages/ratgeber-support-level.html">Support-Level-Ratgeber</a> hilft bei der Auswahl. Für eine medizinische Empfehlung sprechen Sie bitte mit Ihrer Stomatherapeutin.`],
    [/größe|groesse|passt|messen|size/i, "Messen Sie Ihren Bauchumfang an der breitesten Stelle (meist auf Höhe des Stomas) und vergleichen Sie mit der Größentabelle auf der Produktseite. Der erste Umtausch ist kostenlos."],
    [/rück|retour|umtausch|geld/i, `Sie haben 30 Tage Geld-zurück-Garantie und der erste Umtausch ist kostenlos. Details: <a href="${ROOT}pages/versand-rueckgabe.html">Versand & Rückgabe</a>.`],
    [/abo|abonnement|kündig/i, "Im Abo sparen Sie 20 %, der Versand ist kostenlos und Sie können monatlich kündigen. Wählen Sie auf der Produktseite einfach „Abonnement“."],
    [/bestellung|order|status|sendung/i, "Für Fragen zu einer bestehenden Bestellung nennen Sie mir bitte Ihre Bestellnummer und Ihre E-Mail-Adresse – unser Team meldet sich per Mail."],
    [/whatsapp|telefon|anruf|mensch|mitarbeiter/i, `Gern verbinde ich Sie mit unserem Team: per <a href="https://wa.me/4922129845120" target="_blank" rel="noopener">WhatsApp</a>, telefonisch unter 0221 298 45 120 (Mo–Fr 9:30–17:30) oder per E-Mail – hinterlassen Sie einfach Ihre Adresse hier.`]
  ];
  function handle(text) {
    addMsg(text, "me");
    const mail = text.match(emailRe);
    if (mail) { waitingEmail = false; botSay(`Danke! Ich habe Ihre Anfrage an unser Support-Team weitergeleitet. Wir melden uns umgehend unter ${mail[0]}. (Demo – im Live-Shop übernimmt das die Chatbot-App.)`); return; }
    if (waitingEmail) { lastQuestion += " " + text; botSay("Danke für die Details. Wohin dürfen wir Ihnen antworten? Bitte tragen Sie Ihre E-Mail-Adresse ein."); return; }
    const hit = answers.find(([re]) => re.test(text));
    if (hit) { botSay(hit[1], true); setTimeout(() => botSay("Konnte ich Ihnen helfen? Wenn nicht, hinterlassen Sie gern Ihre E-Mail – ein Mensch aus unserem Team meldet sich."), reduce ? 100 : 1600); }
    else { waitingEmail = true; lastQuestion = text; botSay("Das gebe ich gern an unser Support-Team weiter. Bitte tragen Sie Ihre E-Mail-Adresse ein – wir melden uns umgehend per Mail."); }
  }
  if (chat) {
    chatFab && chatFab.addEventListener("click", () => toggleChat());
    $$("[data-chat-open]").forEach(b => b.addEventListener("click", e => { e.preventDefault(); toggleChat(true); }));
    $(".chat__head .x", chat).addEventListener("click", () => toggleChat(false));
    $(".chat__form", chat).addEventListener("submit", e => { e.preventDefault(); const i = $("input", e.target); const v = i.value.trim(); if (!v) return; i.value = ""; handle(v); });
    $$(".chat__quick button", chat).forEach(b => b.addEventListener("click", () => handle(b.textContent)));
    const chatDelay = params.has("chat") ? 2000 : 60000;
    setTimeout(() => { if (!store.sget("md_chat_seen") && !$(".modal.is-open") && !$(".drawer.is-open")) toggleChat(true); }, chatDelay);
  }

  /* ---------- Review mode (marks provisional content) ---------- */
  const setReview = on => { document.body.classList.toggle("review", on); store.set("md_review", on ? 1 : 0); $$("[data-review-toggle]").forEach(b => b.setAttribute("aria-pressed", on)); };
  setReview(params.get("review") === "1");
  $$("[data-review-toggle]").forEach(b => b.addEventListener("click", () => { setReview(!document.body.classList.contains("review")); toast(document.body.classList.contains("review") ? "Platzhalter-Inhalte sind markiert" : "Markierung ausgeblendet"); }));

  /* ---------- Reveal on scroll ---------- */
  if (!reduce && "IntersectionObserver" in window) {
    const io = new IntersectionObserver(es => es.forEach(en => { if (en.isIntersecting) { en.target.classList.add("is-in"); io.unobserve(en.target); } }), { rootMargin: "0px 0px -8% 0px" });
    $$(".rv-up").forEach(el => io.observe(el));
  } else $$(".rv-up").forEach(el => el.classList.add("is-in"));


  /* ---------- Motion: scroll progress, counters, parallax, tilt ---------- */
  const spBar = $(".scroll-progress");
  const pars = $$("[data-parallax]");
  let ticking = false;
  const onScroll = () => {
    ticking = false;
    const h = document.documentElement.scrollHeight - innerHeight;
    spBar && spBar.style.setProperty("--sp", h > 0 ? (scrollY / h).toFixed(4) : 0);
    if (!reduce) pars.forEach(el => { const r = el.parentElement.getBoundingClientRect(); if (r.bottom < 0 || r.top > innerHeight) return; const k = +el.dataset.parallax || .05; el.style.transform = `translate3d(0, ${((r.top + r.height / 2 - innerHeight / 2) * -k).toFixed(1)}px, 0)`; });
  };
  addEventListener("scroll", () => { if (!ticking) { ticking = true; requestAnimationFrame(onScroll); } }, { passive: true });
  onScroll();

  const fmt = (v, dec) => v.toLocaleString("de-DE", { minimumFractionDigits: dec, maximumFractionDigits: dec });
  const counters = $$("[data-countup]");
  if (counters.length && "IntersectionObserver" in window) {
    const cio = new IntersectionObserver(es => es.forEach(en => {
      if (!en.isIntersecting) return; cio.unobserve(en.target);
      const el = en.target, end = +el.dataset.countup, dec = +(el.dataset.dec || 0), suf = el.dataset.suffix || "";
      if (reduce) { el.textContent = fmt(end, dec) + suf; return; }
      const t0 = performance.now(), dur = 1600;
      const step = t => { const k = Math.min(1, (t - t0) / dur), e = 1 - Math.pow(1 - k, 3); el.textContent = fmt(end * e, dec) + suf; k < 1 && requestAnimationFrame(step); };
      requestAnimationFrame(step);
    }), { threshold: .4 });
    counters.forEach(c => cio.observe(c));
  }

  if (!reduce && matchMedia("(hover: hover)").matches) {
    $$(".level__box").forEach(box => {
      box.addEventListener("mousemove", e => { const r = box.getBoundingClientRect(); const x = (e.clientX - r.left) / r.width - .5, y = (e.clientY - r.top) / r.height - .5; box.style.setProperty("--ry", (x * 7).toFixed(2) + "deg"); box.style.setProperty("--rx", (-y * 7).toFixed(2) + "deg"); });
      box.addEventListener("mouseleave", () => { box.style.setProperty("--ry", "0deg"); box.style.setProperty("--rx", "0deg"); });
    });
  }

  /* Logo fallback if remote logo fails */
  $$(".brand img, .footer__brand img").forEach(im => im.addEventListener("error", () => { im.style.display = "none"; const f = im.parentElement.querySelector(".brand__fallback"); f && (f.style.display = "block"); }));
})();

/* ---------- Product detail tabs ---------- */
(() => {
  document.querySelectorAll("[data-tabs]").forEach(root => {
    const tabs = [...root.querySelectorAll('[role="tab"]')], ink = root.querySelector(".ptabs__ink"), bar = root.querySelector(".ptabs__bar");
    const place = t => { if (ink && t) { ink.style.width = t.offsetWidth + "px"; ink.style.transform = `translateX(${t.offsetLeft}px)`; } };
    const select = (t, focus) => {
      tabs.forEach(x => {
        const on = x === t, panel = document.getElementById(x.getAttribute("aria-controls"));
        x.classList.toggle("is-active", on); x.setAttribute("aria-selected", on); x.tabIndex = on ? 0 : -1;
        if (panel) { panel.hidden = !on; panel.classList.toggle("is-active", on); }
      });
      place(t); if (focus) t.focus();
      if (bar && bar.scrollWidth > bar.clientWidth) t.scrollIntoView({ block: "nearest", inline: "center", behavior: "smooth" });
    };
    tabs.forEach((t, i) => {
      t.addEventListener("click", () => select(t));
      t.addEventListener("keydown", e => {
        const d = e.key === "ArrowRight" ? 1 : e.key === "ArrowLeft" ? -1 : 0;
        if (d) { e.preventDefault(); select(tabs[(i + d + tabs.length) % tabs.length], true); }
      });
    });
    const init = () => place(tabs.find(t => t.classList.contains("is-active")));
    init(); addEventListener("resize", init); document.fonts && document.fonts.ready.then(init);
  });
  /* links like "Größentabelle" elsewhere on the page open the matching tab */
  document.addEventListener("click", e => {
    const a = e.target.closest('a[href="#details"], [data-open-tab]'); if (!a) return;
    const t = document.getElementById("pt-" + (a.dataset.openTab || "desc")); if (t) t.click();
  });
})();

/* ---------- Stock / backlog per selected variant (sample data until the WooCommerce / JTL-Wawi feed is connected) ---------- */
(() => {
  const box = document.querySelector(".pstock"), pdp = document.querySelector("[data-pdp]");
  if (!box || !pdp) return;
  const id = +pdp.dataset.pdp, prod = (window.MD_PRODUCTS || []).find(x => x.id === id);
  const title = box.querySelector("[data-stock-title]"), sub = box.querySelector("[data-stock-sub]"), bar = box.querySelector(".pstock__bar i");
  const skuEl = document.querySelector("[data-sku]"), base = prod ? prod.sku : (skuEl && skuEl.textContent);
  const hash = s => [...s].reduce((h, c) => (h * 31 + c.charCodeAt(0)) >>> 0, 7);
  const sel = g => { const b = pdp.querySelector(`[data-group="${g}"][aria-checked="true"]`); return b ? b.dataset.value : ""; };
  const eanEl = document.querySelector("[data-ean]");
  const update = () => {
    const c = sel("color"), s = sel("size"), o = sel("opt2");
    const vs = (prod && prod.variants) || [];
    const v = vs.find(x => (!x.c || x.c === c) && (!x.s || x.s === s) && (!x.o || !o || x.o === o));
    if (v) {                       /* real Comfizz variant: SKU, EAN and availability */
      if (skuEl && v.sku) skuEl.textContent = v.sku;
      if (eanEl && v.ean) eanEl.textContent = v.ean;
    } else if (skuEl && base) skuEl.textContent = [base, c && c.slice(0, 3).toUpperCase().replace(/[^A-ZÄÖÜ]/g, ""), s && s.replace(/[^A-Z0-9]/gi, "")].filter(Boolean).join("-");
    const h = hash(`${id}|${c}|${s}|${o}`), back = v ? !v.a : (+box.dataset.back ? true : h % 11 === 0), qty = back ? 0 : 3 + h % 48;
    box.classList.toggle("is-back", back); box.classList.toggle("is-low", !back && qty < 10);
    title.textContent = back ? "Lieferrückstand" : (qty < 10 ? `Nur noch ${qty} Stück auf Lager` : `${qty} Stück auf Lager`);
    sub.textContent = back ? "Diese Variante wird nachgeliefert – Versand in ca. 7–10 Werktagen. Sie können schon jetzt bestellen." : "Bestand für die gewählte Variante · Versand in 1–3 Werktagen";
    if (bar) bar.style.width = (back ? 0 : Math.min(100, qty * 100 / 50)) + "%";
    const ss = document.querySelector("[data-stock-spec]"); ss && (ss.textContent = back ? "Lieferrückstand · ca. 7–10 Werktage" : `${qty} Stück auf Lager`);
    const ks = document.querySelector("[data-sku-spec]"); ks && skuEl && (ks.textContent = skuEl.textContent);
  };
  pdp.addEventListener("click", e => { if (e.target.closest('[data-group="color"],[data-group="size"],[data-group="opt2"]')) setTimeout(update, 0); });
  update();
})();

/* ---------- Product-card hover image swap (robust: mouse/pen via class, preloads alt images) ---------- */
(() => {
  const warm = () => document.querySelectorAll(".pcard__media img.alt[loading=lazy]").forEach(i => { i.loading = "eager"; });
  if (document.readyState === "complete") setTimeout(warm, 300); else addEventListener("load", () => setTimeout(warm, 300));
  new MutationObserver(() => setTimeout(warm, 50)).observe(document.body, { childList: true, subtree: true });
  document.addEventListener("pointerover", e => {
    if (e.pointerType === "touch") return;
    const c = e.target.closest && e.target.closest(".pcard");
    document.querySelectorAll(".pcard.is-hover").forEach(x => x !== c && x.classList.remove("is-hover"));
    if (c) c.classList.add("is-hover");
  }, { passive: true });
  document.addEventListener("pointerleave", () => document.querySelectorAll(".pcard.is-hover").forEach(x => x.classList.remove("is-hover")));
})();

/* ---------- Contact map: 2-click (DSGVO) – Google Maps only loads after consent ---------- */
document.addEventListener("click", e => {
  const b = e.target.closest("[data-map-load]"); if (!b) return;
  const m = b.closest("[data-map]"); if (!m || m.classList.contains("is-live")) return;
  const f = document.createElement("iframe");
  f.src = m.dataset.map; f.title = "Karte: MedDeal GmbH, Truderinger Straße 287, München"; f.loading = "lazy"; f.referrerPolicy = "no-referrer-when-downgrade"; f.allowFullscreen = true;
  m.querySelector(".cmap__canvas").appendChild(f); m.classList.add("is-live"); b.disabled = true; b.lastChild && (b.lastChild.textContent = " Karte geladen");
});
