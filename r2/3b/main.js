/* by Pricope · R2 · 3B "Sunday Table · Breakfast to Dinner" — interactions.
   - the day: one background (the root) moves through the meals with scroll,
     text flips to cream before the sky gets dark, the header sun crosses its arc
     and becomes a candle flame at dinner, the meal name sits next to it;
   - the signature writes itself once on load;
   - recipe cards flip, receipt prints, FAQ, copy + mailto letter, live Instagram feed.
   Reduced motion / no GSAP: static tones per section, no Lenis, no scrub, everything visible. */
(function () {
  "use strict";
  window.__r3bready = true;

  var html = document.documentElement;
  var reduce = !!(window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches);
  var gsap = window.gsap;
  var ST = window.ScrollTrigger;
  var hasGsap = !!(gsap && ST);
  var motion = hasGsap && !reduce;
  if (!motion) { html.classList.add("no-anim"); html.classList.remove("day-on"); }
  else html.classList.add("day-on");

  var BP = window.BP || {};
  var EMAIL = BP.email || "hello@bypricope.com";
  function $(s, r) { return (r || document).querySelector(s); }
  function $$(s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); }
  function clamp(v, a, b) { return Math.min(b, Math.max(a, v)); }
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); }
  var finePointer = window.matchMedia("(hover: hover) and (pointer: fine)");
  var head = $("#site-head");

  /* ================================================================ the day */
  var TONE = {
    breakfast: "#FBF3E4", latemorning: "#F7E7BF", lunch: "#F6E2B2", afternoon: "#EFCB9F",
    aperitivo: "#EBBE92", dusk: "#B85F45", dinner: "#2E1D15"
  };
  var SUNC = {
    breakfast: "#E3A03A", latemorning: "#E3952C", lunch: "#E28A27", afternoon: "#DC7233",
    aperitivo: "#D9553C", dusk: "#D9553C", dinner: "#F3D68F"
  };
  var SUNP = { "Breakfast": 0.06, "Late morning": 0.3, "Lunch": 0.5, "Afternoon": 0.68, "Aperitivo": 0.84, "Dinner": 1 };
  var MEAL_TONE = { "Breakfast": "breakfast", "Late morning": "latemorning", "Lunch": "lunch", "Afternoon": "afternoon", "Aperitivo": "aperitivo", "Dinner": "dinner" };
  function rgb(hex) { return [1, 3, 5].map(function (i) { return parseInt(hex.slice(i, i + 2), 16); }); }
  function lin(v) { v /= 255; return v <= 0.04045 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); }
  function lum(c) { return 0.2126 * lin(c[0]) + 0.7152 * lin(c[1]) + 0.0722 * lin(c[2]); }
  function mix(a, b, t) { return [0, 1, 2].map(function (k) { return Math.round(a[k] + (b[k] - a[k]) * t); }); }
  function css(c) { return "rgb(" + c.join(",") + ")"; }
  var TONE_RGB = {}, SUN_RGB = {};
  Object.keys(TONE).forEach(function (k) { TONE_RGB[k] = rgb(TONE[k]); SUN_RGB[k] = rgb(SUNC[k]); });
  var POLE_DAY = rgb("#FBF3E4"), POLE_NIGHT = rgb("#20140E");
  /* ink #3B2519 and cream #FBF1E2 have equal contrast (3.6:1) on a background of luminance ~0.21 */
  var NIGHT_AT = 0.212;

  /* ---------- header sun arc + meal name */
  var dl = {
    body: $(".dl-body"), trail: $(".dl-trail"), candle: $(".dl-candle"), meal: $(".dl-meal")
  };
  var lastP = -1, lastMeal = "";
  function setArc(p) {
    p = clamp(p, 0, 1);
    if (Math.abs(p - lastP) < 0.0005 || !dl.body) return;
    lastP = p;
    var a = Math.PI * p;
    var x = 30 - 24 * Math.cos(a), y = 28.5 - 24 * Math.sin(a);
    var c = clamp((p - 0.885) / 0.1, 0, 1); /* the sun sinks into the candle */
    dl.body.setAttribute("transform", "translate(" + x.toFixed(2) + " " + y.toFixed(2) + ") scale(" + (1 - 0.6 * c).toFixed(3) + ")");
    dl.body.style.opacity = String(1 - c);
    dl.candle.style.opacity = String(c);
    dl.candle.setAttribute("transform", "translate(54 28.5) scale(" + (0.45 + 0.55 * c).toFixed(3) + ")");
    dl.trail.style.strokeDashoffset = (100 - p * 100).toFixed(2);
    dl.trail.style.opacity = String(0.85 * (1 - c * 0.7));
  }
  function setMeal(m) {
    if (!m || m === lastMeal || !dl.meal) return;
    lastMeal = m;
    dl.meal.textContent = m;
  }

  /* ---------- scroll-driven sky (motion only) */
  var stops = [], anchors = [];
  var glow = $(".sky-glow");
  var themeMeta = $('meta[name="theme-color"]');
  var isNight = null, lastBg = "", lastHead = "", lastSun = "";
  function absTop(el) { return el.getBoundingClientRect().top + (window.pageYOffset || 0); }

  function buildStops() {
    var vh = window.innerHeight;
    var max = Math.max(1, document.documentElement.scrollHeight - vh);
    var s = [{ y: 0, t: "breakfast", meal: "Breakfast" }];
    var an = [{ y: 0, p: 0.04 }];
    var meal = "Breakfast";
    $$("main [data-tone]").forEach(function (el) {
      var t = el.getAttribute("data-tone");
      var m = el.getAttribute("data-meal");
      if (el.classList.contains("dusk")) {
        /* the interlude covers the whole screen between y0 and y1 and holds only large text:
           that is where day turns into night */
        var y0 = absTop(el), y1 = y0 + el.offsetHeight - vh;
        if (y1 < y0 + 40) y1 = y0 + 40;
        s.push({ y: y0 - vh * 0.3, t: "aperitivo", meal: "Dinner" });
        s.push({ y: y0, t: "aperitivo", meal: "Dinner" });
        s.push({ y: y0 + (y1 - y0) * 0.5, t: "dusk", meal: "Dinner" });
        s.push({ y: y1, t: "dinner", meal: "Dinner" });
        an.push({ y: y0, p: 0.88 });
        an.push({ y: y1, p: 1 });
        meal = "Dinner";
        return;
      }
      var y = Math.max(0, absTop(el) - vh * 0.5);
      if (m) { meal = m; an.push({ y: y, p: SUNP[m] }); }
      s.push({ y: y, t: t, meal: meal });
    });
    s.push({ y: max, t: "dinner", meal: "Dinner" });
    an.push({ y: max, p: 1 });
    s.forEach(function (st) { st.y = Math.min(st.y, max); });
    an.forEach(function (st) { st.y = Math.min(st.y, max); });
    s.sort(function (a, b) { return a.y - b.y; });
    an.sort(function (a, b) { return a.y - b.y; });
    stops = s; anchors = an;
  }

  function seg(list, y) {
    var i = 0, n = list.length;
    while (i < n - 2 && y >= list[i + 1].y) i++;
    var a = list[i], b = list[i + 1] || a;
    var t = b.y > a.y ? clamp((y - a.y) / (b.y - a.y), 0, 1) : 1;
    return { a: a, b: b, t: t };
  }

  function paint(y) {
    if (!stops.length) return;
    var s = seg(stops, y);
    var e = s.t * s.t * (3 - 2 * s.t);
    var c = mix(TONE_RGB[s.a.t], TONE_RGB[s.b.t], e);
    var sc = mix(SUN_RGB[s.a.t], SUN_RGB[s.b.t], e);

    var bg = css(c);
    if (bg !== lastBg) { lastBg = bg; html.style.backgroundColor = bg; }

    var L = lum(c);
    var night = L < NIGHT_AT;
    if (night !== isNight) {
      isNight = night;
      html.classList.toggle("is-night", night);
    }
    /* the header is pulled towards the pole its text needs, so it stays AA through the flip */
    var hc = mix(c, night ? POLE_NIGHT : POLE_DAY, night ? 0.45 : 0.4);
    var hcs = hc.join(",");
    if (hcs !== lastHead && head) {
      lastHead = hcs;
      head.style.backgroundColor = "rgba(" + hcs + ",.93)";
      head.style.setProperty("--head-solid", "rgb(" + hcs + ")");
      if (themeMeta) themeMeta.setAttribute("content", "rgb(" + hcs + ")");
    }
    var sun = css(sc);
    if (sun !== lastSun && head) { lastSun = sun; head.style.setProperty("--sun", sun); }

    var an = seg(anchors, y);
    var p = an.a.p + (an.b.p - an.a.p) * an.t;
    if (glow) {
      glow.style.opacity = (clamp((L - 0.42) / 0.3, 0, 1) * 0.95).toFixed(3);
      glow.style.transform = "translate3d(" + (p * 100).toFixed(2) + "vw," + (14 - 10 * Math.sin(Math.PI * p)).toFixed(2) + "vh,0)";
    }
    setArc(p);
    setMeal(s.a.meal);
  }

  /* ---------- static (reduced motion / no GSAP): jump per chapter */
  function staticDay() {
    setArc(SUNP.Breakfast); setMeal("Breakfast");
    if (head) head.style.setProperty("--sun", SUNC.breakfast);
    var els = $$("[data-meal]");
    if (!("IntersectionObserver" in window)) return;
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (!en.isIntersecting) return;
        var m = en.target.getAttribute("data-meal");
        setArc(SUNP[m]); setMeal(m);
        if (head) head.style.setProperty("--sun", SUNC[MEAL_TONE[m]] || SUNC.breakfast);
      });
    }, { rootMargin: "-45% 0px -54% 0px" });
    els.forEach(function (el) { io.observe(el); });
  }

  /* ================================================================ header, menu, anchors */
  var lenis = null;
  var menuBtn = $(".menu-btn");
  var menu = $("#mobile-menu");
  function menuOpen() { return menuBtn && menuBtn.getAttribute("aria-expanded") === "true"; }
  function setMenu(open) {
    if (!menuBtn || !menu) return;
    menuBtn.setAttribute("aria-expanded", String(open));
    menuBtn.setAttribute("aria-label", open ? "Close menu" : "Menu");
    menu.hidden = !open;
    $(".menu-btn-label", menuBtn).textContent = open ? "Close" : "Menu";
    if (lenis) { if (open) lenis.stop(); else lenis.start(); }
  }

  function initHeader() {
    var onScroll = function () { head.classList.toggle("is-scrolled", window.scrollY > 8); };
    window.addEventListener("scroll", onScroll, { passive: true });
    onScroll();

    if (menuBtn) {
      menuBtn.addEventListener("click", function () { setMenu(!menuOpen()); });
      document.addEventListener("keydown", function (e) {
        if (e.key === "Escape" && menuOpen()) { setMenu(false); menuBtn.focus(); }
      });
      document.addEventListener("click", function (e) {
        if (menuOpen() && !e.target.closest(".site-head")) setMenu(false);
      });
      var wide = window.matchMedia("(min-width: 1121px)");
      var onWide = function (e) { if (e.matches) setMenu(false); };
      if (wide.addEventListener) wide.addEventListener("change", onWide);
      if (menu) menu.setAttribute("data-lenis-prevent", "");
    }

    $$('a[href^="#"]').forEach(function (a) {
      a.addEventListener("click", function (e) {
        var id = a.getAttribute("href");
        if (!id || id.length < 2) return;
        var target = document.querySelector(id);
        if (!target) return;
        e.preventDefault();
        if (menuOpen()) setMenu(false);
        if (a.dataset.topic) setTopic(a.dataset.topic);
        var toTop = id === "#top";
        var offset = toTop ? 0 : -(parseFloat(getComputedStyle(html).scrollPaddingTop) || 0);
        if (lenis) {
          lenis.scrollTo(toTop ? 0 : target, { duration: 1.3, offset: offset });
        } else {
          var y = toTop ? 0 : target.getBoundingClientRect().top + window.scrollY + offset;
          window.scrollTo({ top: y, behavior: reduce ? "auto" : "smooth" });
        }
        if (history.replaceState) history.replaceState(null, "", toTop ? location.pathname + location.search : id);
        var focusEl = id === "#main" ? $("#main") : target;
        if (!/^(A|BUTTON|INPUT|SELECT|TEXTAREA)$/.test(focusEl.tagName) && !focusEl.hasAttribute("tabindex")) focusEl.setAttribute("tabindex", "-1");
        focusEl.focus({ preventScroll: true });
      });
    });
  }

  /* ================================================================ recipe cards (flip) */
  function initRecipes() {
    $$(".recipe").forEach(function (card) {
      var btn = $(".recipe-turn", card);
      var set = function (on) {
        card.classList.toggle("is-flipped", on);
        btn.setAttribute("aria-pressed", String(on));
      };
      btn.addEventListener("click", function (e) { e.stopPropagation(); set(!card.classList.contains("is-flipped")); });
      card.addEventListener("click", function () { if (!finePointer.matches) set(!card.classList.contains("is-flipped")); });
    });
  }

  /* ================================================================ FAQ */
  var refreshTimer;
  function refreshSoon(ms) {
    if (!hasGsap) return;
    clearTimeout(refreshTimer);
    refreshTimer = setTimeout(function () { ST.refresh(); }, ms || 560);
  }
  function initFaq() {
    var list = $(".faq-list");
    if (list) list.classList.add("no-trans");
    $$(".faq-item").forEach(function (item, i) {
      var btn = $(".faq-q", item);
      var open = i === 0;
      item.classList.toggle("is-open", open);
      btn.setAttribute("aria-expanded", String(open));
      btn.addEventListener("click", function () {
        var now = btn.getAttribute("aria-expanded") !== "true";
        btn.setAttribute("aria-expanded", String(now));
        item.classList.toggle("is-open", now);
        refreshSoon();
      });
    });
    if (list) { void list.offsetHeight; list.classList.remove("no-trans"); }
  }

  /* ================================================================ contact: copy + letter (mailto) */
  function setTopic(t) {
    var sel = $("#f-topic");
    if (!sel || !t) return;
    for (var i = 0; i < sel.options.length; i++) {
      if (sel.options[i].value === t || sel.options[i].text === t) { sel.selectedIndex = i; return; }
    }
  }
  function initContact() {
    var btn = $(".copy-btn");
    var status = $(".copy-status");
    if (btn) {
      btn.addEventListener("click", function () {
        var text = btn.getAttribute("data-copy") || EMAIL;
        var done = function (ok) {
          btn.classList.toggle("is-done", ok);
          $(".copy-label", btn).textContent = ok ? "Copied" : "Copy";
          status.textContent = ok ? "Copied. Talk soon!" : "Select the address to copy it.";
          clearTimeout(btn._t);
          btn._t = setTimeout(function () {
            btn.classList.remove("is-done");
            $(".copy-label", btn).textContent = "Copy";
            status.textContent = "";
          }, 2800);
        };
        var fallback = function () {
          var ta = document.createElement("textarea");
          ta.value = text; ta.setAttribute("readonly", "");
          ta.style.position = "fixed"; ta.style.opacity = "0"; ta.style.top = "0";
          document.body.appendChild(ta); ta.select();
          var ok = false;
          try { ok = document.execCommand("copy"); } catch (err) { ok = false; }
          ta.remove();
          done(ok);
        };
        if (navigator.clipboard && window.isSecureContext) navigator.clipboard.writeText(text).then(function () { done(true); }, fallback);
        else fallback();
      });
    }

    var form = $("#letter");
    if (!form) return;
    form.addEventListener("submit", function (e) {
      e.preventDefault();
      form.classList.add("was-validated");
      if (!form.checkValidity()) { form.reportValidity(); return; }
      var v = function (n) { var el = form.elements[n]; return el ? String(el.value || "").trim() : ""; };
      var subject = v("topic") + " · " + (v("brand") || v("name"));
      var body = [
        "Dear Cristina,", "", v("message"), "", "—",
        "Name: " + v("name"),
        "Brand: " + (v("brand") || "–"),
        "Email: " + v("email"),
        "Topic: " + v("topic")
      ].join("\n");
      $(".letter-status", form).textContent = "Opening your email app… If nothing happens, write to " + EMAIL + ".";
      window.location.href = "mailto:" + EMAIL + "?subject=" + encodeURIComponent(subject) + "&body=" + encodeURIComponent(body);
    });
  }

  /* ================================================================ live data: plate + Instagram feed */
  var ICON = {
    reel: '<svg viewBox="0 0 16 16"><path d="M5.2 3.4v9.2l7.6-4.6z" fill="currentColor"/></svg>',
    photo: '<svg viewBox="0 0 16 16"><rect x="2.4" y="2.4" width="11.2" height="11.2" rx="2.6" fill="none" stroke="currentColor" stroke-width="1.6"/><circle cx="8" cy="8" r="2.4" fill="none" stroke="currentColor" stroke-width="1.6"/></svg>'
  };
  function shortDate(iso) {
    var d = new Date(String(iso).length <= 10 ? iso + "T12:00:00" : iso);
    return isNaN(d) ? "" : d.toLocaleDateString("en-GB", { day: "numeric", month: "short" });
  }
  function initLive() {
    if (!window.BPLive || !window.BPLive.ready) return;
    window.BPLive.ready.then(function (d) {
      var plate = $(".plate");
      var g = (d.audience && d.audience.gender) || [];
      var women = g.filter(function (x) { return x.label === "Women"; })[0];
      var men = g.filter(function (x) { return x.label === "Men"; })[0];
      if (plate && women) {
        plate.style.setProperty("--target", women.value);
        plate.setAttribute("aria-label", "Audience: " + women.value + "% women" + (men ? ", " + men.value + "% men" : ""));
      }

      var feed = $("[data-ig-feed]");
      var items = (d.latest || []).slice(0, 8);
      if (!feed || !items.length) return;
      feed.innerHTML = items.map(function (p) {
        var type = p.type === "reel" ? "reel" : "photo";
        return '<li class="ig-item">' +
          '<a class="ig-pol paper" href="' + esc(p.url) + '" target="_blank" rel="noopener">' +
            '<span class="ig-photo"><img src="' + esc(p.src) + '" alt="" width="360" height="640" loading="lazy" decoding="async">' +
            '<span class="ig-type" aria-hidden="true">' + ICON[type] + "</span></span>" +
            '<span class="ig-cap"><span class="ig-label">' + esc(p.label || "") + "</span>" +
            '<span class="ig-meta">' + (type === "reel" ? "Reel" : "Photo") + " · " + shortDate(p.date) + "</span></span>" +
            '<span class="sr-only"> (opens Instagram in a new tab)</span>' +
          "</a></li>";
      }).join("");

      if (motion) {
        var cards = $$(".ig-item", feed);
        gsap.set(cards, { opacity: 0, y: 34 });
        ST.batch(cards, {
          start: "top 92%", once: true,
          onEnter: function (batch) { gsap.to(batch, { opacity: 1, y: 0, duration: 1, ease: "expo.out", stagger: 0.06, clearProps: "transform,opacity" }); }
        });
        cards.forEach(function (li) { li.addEventListener("focusin", function () { gsap.to(li, { opacity: 1, y: 0, duration: 0.3, overwrite: true }); }); });
        refreshSoon(60);
      }
    });
  }

  /* ================================================================ motion */
  function reveal(els, step) {
    /* a jump (anchor, fast fling) can hand over many elements at once: only the ones on screen
       get a short stagger, the ones already scrolled past appear at once */
    var vh = window.innerHeight, n = 0;
    els.forEach(function (el) {
      if (el.classList.contains("is-in")) return;
      var r = el.getBoundingClientRect();
      var onScreen = r.bottom > 0 && r.top < vh;
      el.classList.add("is-revealing");
      el.style.transitionDelay = onScreen ? (Math.min(n++, 5) * (step || 90)) + "ms" : "0ms";
      var done = function (e) {
        if (e.target !== el || e.propertyName !== "opacity") return;
        el.classList.remove("is-revealing");
        el.style.transitionDelay = "";
        el.removeEventListener("transitionend", done);
      };
      el.addEventListener("transitionend", done);
      void el.offsetWidth;
      el.classList.add("is-in");
    });
  }

  /* the signature writes itself once, then the sun rises at the end of the swash */
  function signHero(then) {
    var sig = $(".sig--hero");
    var started = false;
    var go = function () {
      if (started) return;
      started = true;
      if (sig) {
        sig.classList.add("is-writing");
        setTimeout(function () { sig.classList.add("is-swashed"); }, 900);
        setTimeout(function () { sig.classList.add("is-lit"); }, 1450);
        setTimeout(function () { sig.classList.add("is-signed"); }, 1900);
      }
      if (then) then();
    };
    setTimeout(go, 1200);
    if (document.fonts && document.fonts.load) {
      document.fonts.load('400 64px "Corinthia"').then(function () { requestAnimationFrame(go); }, go);
    } else go();
  }

  function initMotion() {
    gsap.registerPlugin(ST);

    if (window.Lenis) {
      lenis = new window.Lenis({ lerp: 0.11, smoothWheel: true });
      lenis.on("scroll", ST.update);
      gsap.ticker.add(function (t) { lenis.raf(t * 1000); });
      gsap.ticker.lagSmoothing(0);
    }

    /* the day */
    ST.addEventListener("refresh", function () { buildStops(); paint(window.pageYOffset || 0); });
    ST.create({ start: 0, end: "max", onUpdate: function (self) { paint(self.scroll()); } });
    buildStops(); paint(window.pageYOffset || 0);

    /* hero intro */
    signHero(function () {
      gsap.timeline({ defaults: { ease: "power3.out" } })
        .fromTo("[data-photo]", { opacity: 0, y: 30 }, { opacity: 1, y: 0, duration: 1.2, stagger: 0.12, clearProps: "transform" }, 0.15)
        .fromTo(".hero-title .w > span", { yPercent: 112, y: 0 }, { yPercent: 0, y: 0, duration: 1.15, stagger: 0.07, ease: "power4.out" }, 0.45)
        .add(function () { reveal($$("[data-hero-fade]"), 110); }, 0.25);
    });

    /* generic reveals */
    ST.batch("[data-reveal]", { start: "top 88%", once: true, onEnter: function (batch) { reveal(batch, 90); } });
    reveal($$("[data-reveal]").filter(function (el) { return el.getBoundingClientRect().top < window.innerHeight * 0.88; }), 70);
    document.addEventListener("focusin", function (e) {
      var r = e.target && e.target.closest && e.target.closest("[data-reveal]:not(.is-in)");
      if (r) reveal([r], 0);
    });

    /* receipt prints out of the slot */
    gsap.fromTo(".receipt", { yPercent: -101, y: 0 }, {
      yPercent: 0, y: 0, ease: "none",
      scrollTrigger: { trigger: ".receipt-wrap", start: "top 84%", end: "top 28%", scrub: 0.7 }
    });

    /* gender plate */
    var plate = $(".plate");
    if (plate) ST.create({ trigger: plate, start: "top 88%", once: true, onEnter: function () { plate.classList.add("is-in"); } });

    /* brand tiles: laid out one by one */
    ST.batch(".logo-grid .tile", {
      start: "top 92%", once: true,
      onEnter: function (batch) {
        batch.forEach(function (el, i) {
          el.style.transitionDelay = (i * 40) + "ms";
          el.classList.add("is-in");
          setTimeout(function () { el.style.transitionDelay = ""; el.classList.add("is-settled"); }, 1000 + i * 40);
        });
      }
    });

    /* how it works: the dotted line draws with scroll */
    if ($(".steps-path")) {
      gsap.fromTo(".steps-path", { clipPath: "inset(0% 100% 0% 0%)" }, {
        clipPath: "inset(0% 0% 0% 0%)", ease: "none",
        scrollTrigger: { trigger: ".steps-wrap", start: "top 80%", end: "top 35%", scrub: 0.6 }
      });
    }

    /* dinner: the lights come on while the sky turns */
    if ($(".dusk")) {
      gsap.timeline({ scrollTrigger: { trigger: ".dusk", start: "top top", end: "bottom bottom", scrub: 0.6 } })
        .fromTo(".dusk-frame img", { scale: 1.08 }, { scale: 1, ease: "none", duration: 1 }, 0)
        .fromTo(".dusk-dim", { opacity: 0.58 }, { opacity: 0, ease: "none", duration: 0.5 }, 0.32)
        .fromTo(".dusk-glow", { opacity: 0 }, { opacity: 1, ease: "none", duration: 0.5 }, 0.4);
    }

    /* active nav link */
    $$(".nav-list a").forEach(function (a) {
      var sec = document.querySelector(a.getAttribute("href"));
      if (!sec) return;
      ST.create({ trigger: sec, start: "top 45%", end: "bottom 45%", onToggle: function (self) { a.classList.toggle("is-current", self.isActive); } });
    });

    /* desktop-only depth, kept small */
    var mm = gsap.matchMedia();
    mm.add("(min-width: 1024px)", function () {
      var scrub = { scrub: true, start: "top bottom", end: "bottom top" };
      gsap.fromTo(".col-a", { y: 18 }, { y: -18, ease: "none", scrollTrigger: Object.assign({ trigger: ".case-grid" }, scrub) });
      gsap.fromTo(".col-b", { y: -14 }, { y: 22, ease: "none", scrollTrigger: Object.assign({ trigger: ".case-grid" }, scrub) });
      gsap.fromTo(".col-c", { y: 26 }, { y: -24, ease: "none", scrollTrigger: Object.assign({ trigger: ".case-grid" }, scrub) });
    });

    if (document.fonts && document.fonts.ready) document.fonts.ready.then(function () { refreshSoon(60); });
    window.addEventListener("load", function () { refreshSoon(60); });
  }

  /* ================================================================ boot */
  try {
    initHeader();
    initRecipes();
    initFaq();
    initContact();
    initLive();
    if (motion) initMotion();
    else staticDay();
  } catch (err) {
    html.classList.add("no-anim");
    html.classList.remove("day-on");
    if (window.console) console.error(err);
  }
})();
