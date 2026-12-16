/* by Pricope · V4 "A Day With Us"
   One family day from dawn to candlelight:
   - the root background interpolates through the day palette with scroll (one element),
   - text flips to cream before the sky gets dark (only inside the full-screen evening interlude),
   - a small clock + sun arc in the header runs from 06:30 to 21:30.
   Reduced motion / no GSAP: static palette per section, no Lenis, no scrubbing. */
(function () {
  "use strict";
  window.__v4ready = true;

  var html = document.documentElement;
  var reduce = !!(window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches);
  var gsap = window.gsap;
  var ST = window.ScrollTrigger;
  var hasGsap = !!(gsap && ST);
  var motion = hasGsap && !reduce;
  var BP = window.BP || {};
  var EMAIL = BP.email || "hello@bypricope.com";

  function $(s, r) { return (r || document).querySelector(s); }
  function $$(s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); }
  function clamp(v, a, b) { return Math.min(b, Math.max(a, v)); }

  /* ------------------------------------------------------------------ the day */
  var PAL = {
    dawn: "#F6E6DD", morning: "#FBF6EC", midday: "#EEF0E3", afternoon: "#F4E3C4",
    golden: "#EBC9A2", sunset: "#C98F7E", dusk: "#5A4553", evening: "#241A16"
  };
  function rgb(hex) { return [1, 3, 5].map(function (i) { return parseInt(hex.slice(i, i + 2), 16); }); }
  function lin(v) { v /= 255; return v <= 0.04045 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); }
  function lum(c) { return 0.2126 * lin(c[0]) + 0.7152 * lin(c[1]) + 0.0722 * lin(c[2]); }
  function toMin(s) { var p = String(s).split(":"); return (+p[0]) * 60 + (+p[1]); }
  function pad(n) { return (n < 10 ? "0" : "") + n; }
  var START = toMin("06:30"), END = toMin("21:30");
  /* ink #2A211B and cream #F4E8D6 have equal contrast on a background of luminance ~0.19 */
  var NIGHT_AT = 0.19;

  /* ---------------- clock */
  var clock = {
    time: $(".clock__time"), label: $(".clock__label"), body: $(".clock__body"),
    sun: $(".clock__sun"), halo: $(".clock__halo"), moon: $(".clock__moon"), trail: $(".clock__trail")
  };
  var lastMin = -1, lastCh = "";
  function setClock(min, chapter) {
    var m = Math.round(min);
    if (m !== lastMin && clock.time) {
      lastMin = m;
      clock.time.textContent = pad(Math.floor(m / 60)) + ":" + pad(m % 60);
      var p = clamp((m - START) / (END - START), 0, 1);
      var a = Math.PI * p;
      clock.body.setAttribute("transform", "translate(" + (30 - 24 * Math.cos(a)).toFixed(2) + " " + (28.5 - 24 * Math.sin(a)).toFixed(2) + ")");
      var moon = clamp((p - 0.8) / 0.09, 0, 1);
      clock.sun.style.opacity = String(1 - moon);
      clock.halo.style.opacity = String((1 - moon) * 0.22);
      clock.moon.style.opacity = String(moon);
      clock.trail.style.strokeDashoffset = (100 - p * 100).toFixed(2);
    }
    if (chapter && chapter !== lastCh && clock.label) { lastCh = chapter; clock.label.textContent = chapter; }
  }

  /* ---------------- scroll-driven sky (motion only) */
  var stops = [];
  var sunEl = $(".sky-sun");
  var themeMeta = $('meta[name="theme-color"]');
  var isNight = null;

  function absTop(el) { return el.getBoundingClientRect().top + (window.pageYOffset || 0); }

  function buildStops() {
    var vh = window.innerHeight;
    var max = Math.max(1, document.documentElement.scrollHeight - vh);
    var s = [{ y: 0, c: rgb(PAL.dawn), m: START, ch: "Morning" }];
    var ch = "Morning";
    $$("[data-clock]").forEach(function (el) {
      var tone = el.getAttribute("data-tone");
      var m = toMin(el.getAttribute("data-clock"));
      ch = el.getAttribute("data-chapter") || ch;
      if (el.classList.contains("dusk")) {
        /* The interlude is taller than the screen and its stage is sticky, so between y0 and y1
           nothing but its large type is on screen: that is where day turns into night. */
        var y0 = absTop(el), y1 = y0 + el.offsetHeight - vh;
        if (y1 < y0 + 40) y1 = y0 + 40;
        s.push({ y: y0, c: rgb(PAL.golden), m: m, ch: ch });
        s.push({ y: y0 + (y1 - y0) * 0.42, c: rgb(PAL.sunset), m: m + 25, ch: ch });
        s.push({ y: y1, c: rgb(PAL.dusk), m: m + 60, ch: ch });
      } else {
        s.push({ y: Math.max(0, absTop(el) - vh * 0.5), c: rgb(PAL[tone] || PAL.morning), m: m, ch: ch });
      }
    });
    s.push({ y: max, c: rgb(PAL.evening), m: END, ch: ch });
    s.forEach(function (st) { st.y = Math.min(st.y, max); });
    s.sort(function (a, b) { return a.y - b.y; });
    stops = s;
  }

  function paint(y) {
    if (!stops.length) return;
    var i = 0, n = stops.length;
    while (i < n - 2 && y >= stops[i + 1].y) i++;
    var a = stops[i], b = stops[i + 1] || a;
    var t = b.y > a.y ? clamp((y - a.y) / (b.y - a.y), 0, 1) : 1;
    var e = t * t * (3 - 2 * t);
    var c = [0, 1, 2].map(function (k) { return Math.round(a.c[k] + (b.c[k] - a.c[k]) * e); });
    html.style.backgroundColor = "rgb(" + c.join(",") + ")";

    var L = lum(c);
    var night = L < NIGHT_AT;
    if (night !== isNight) {
      isNight = night;
      html.classList.toggle("is-night", night);
      if (themeMeta) themeMeta.setAttribute("content", night ? PAL.evening : PAL.morning);
    }

    var min = a.m + (b.m - a.m) * t;
    var p = clamp((min - START) / (END - START), 0, 1);
    if (sunEl) {
      sunEl.style.opacity = clamp((L - 0.34) / 0.3, 0, 1).toFixed(3);
      sunEl.style.transform = "translate3d(" + (p * 100).toFixed(2) + "vw," + (12 - 10 * Math.sin(Math.PI * p)).toFixed(2) + "vh,0)";
    }
    setClock(min, a.ch);
  }

  /* ---------------- static clock (reduced motion / no GSAP): jump per section */
  function staticClock() {
    var els = $$("[data-clock]");
    var ch = "Morning";
    els.forEach(function (el) { ch = el.getAttribute("data-chapter") || ch; el.__ch = ch; });
    setClock(START, "Morning");
    if (!("IntersectionObserver" in window)) return;
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (en.isIntersecting) setClock(toMin(en.target.getAttribute("data-clock")), en.target.__ch);
      });
    }, { rootMargin: "-50% 0px -50% 0px" });
    els.forEach(function (el) { io.observe(el); });
  }

  /* ------------------------------------------------------------------ helpers */
  function onView(els, fn, opts) {
    if (!els.length) return;
    if (!("IntersectionObserver" in window)) { els.forEach(fn); return; }
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) { if (en.isIntersecting) { io.unobserve(en.target); fn(en.target); } });
    }, opts || { threshold: 0.4 });
    els.forEach(function (el) { io.observe(el); });
  }
  var refreshT;
  function refreshSoon(ms) {
    if (!hasGsap) return;
    clearTimeout(refreshT);
    refreshT = setTimeout(function () { ST.refresh(); }, ms || 120);
  }
  function esc(s) {
    return String(s).replace(/[&<>"]/g, function (ch) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[ch]; });
  }

  /* ------------------------------------------------------------------ motion setup */
  var lenis = null;
  if (motion) {
    gsap.registerPlugin(ST);
    html.classList.add("day-on");

    if (window.Lenis) {
      lenis = new window.Lenis({ lerp: 0.1, smoothWheel: true, wheelMultiplier: 1 });
      lenis.on("scroll", ST.update);
      gsap.ticker.add(function (time) { lenis.raf(time * 1000); });
      gsap.ticker.lagSmoothing(0);
    }

    ST.addEventListener("refresh", function () {
      buildStops();
      paint(window.pageYOffset || 0);
    });
    ST.create({ start: 0, end: "max", onUpdate: function (self) { paint(self.scroll()); } });

    /* hero: lines rise out of a mask, the photo settles */
    var heroLines = $$(".hero__title .line > span");
    var heroImg = $(".hero__zoom img");
    gsap.set("[data-intro]", { opacity: 0, y: 26 });
    gsap.set("[data-intro-media]", { opacity: 0, y: 56 });
    gsap.set(heroLines, { y: 0, yPercent: 112 });
    if (heroImg) gsap.set(heroImg, { scale: 1.16 });
    html.classList.add("ready");
    gsap.timeline({ defaults: { ease: "expo.out" } })
      .from(".capsule", { y: -18, opacity: 0, duration: 1.1 }, 0)
      .to(heroLines, { yPercent: 0, duration: 1.4, stagger: 0.12 }, 0.12)
      .to("[data-intro-media]", { opacity: 1, y: 0, duration: 1.6 }, 0.2)
      .to(heroImg, { scale: 1, duration: 2.4, ease: "power3.out" }, 0.2)
      .to("[data-intro]", { opacity: 1, y: 0, duration: 1.1, stagger: 0.07, clearProps: "transform" }, 0.4);

    /* very subtle scale on the hero photo as the morning scrolls away */
    gsap.to(".hero__zoom", {
      scale: 1.08, yPercent: 3, ease: "none",
      scrollTrigger: { trigger: ".hero", start: "top top", end: "bottom top", scrub: true }
    });

    /* reveals */
    var revealEls = $$("[data-reveal]").filter(function (el) { return !el.closest(".hero"); })
      .concat($$("[data-reveal-group] > *"));
    gsap.set(revealEls, { opacity: 0, y: 34 });
    ST.batch(revealEls, {
      start: "top 90%", once: true,
      onEnter: function (batch) {
        gsap.to(batch, { opacity: 1, y: 0, duration: 1.15, ease: "expo.out", stagger: 0.07, overwrite: true, clearProps: "transform,opacity" });
      }
    });
    /* keyboard users never land on something still invisible */
    document.addEventListener("focusin", function (e) {
      var r = e.target && e.target.closest && e.target.closest("[data-reveal], [data-reveal-group] > *");
      if (r && parseFloat(getComputedStyle(r).opacity) < 1) gsap.to(r, { opacity: 1, y: 0, duration: 0.3, overwrite: true, clearProps: "transform,opacity" });
    });

    var mm = gsap.matchMedia();

    /* midday: the six pillars, one sticky photo that crossfades (desktop) */
    mm.add("(min-width: 900px)", function () {
      html.classList.add("scrolly");
      var items = $$(".pillar"), imgs = $$(".make__img"), dots = $$(".make__dots li"), cap = $(".make__caption");
      var shorts = ((BP.pillars && BP.pillars.items) || []).map(function (p) { return p.short; });
      var cur = -1, capT;
      function setActive(i) {
        if (i === cur) return;
        cur = i;
        items.forEach(function (el, k) { el.classList.toggle("is-active", k === i); });
        imgs.forEach(function (el, k) { el.classList.toggle("is-active", k === i); });
        dots.forEach(function (el, k) { el.classList.toggle("is-active", k === i); });
        if (cap && shorts[i]) {
          cap.classList.add("is-swap");
          clearTimeout(capT);
          capT = setTimeout(function () { cap.textContent = shorts[i]; cap.classList.remove("is-swap"); }, 260);
        }
      }
      setActive(0);
      items.forEach(function (el, i) {
        ST.create({ trigger: el, start: "top 58%", end: "bottom 58%", onToggle: function (self) { if (self.isActive) setActive(i); } });
      });
      refreshSoon(60);
      return function () { html.classList.remove("scrolly"); clearTimeout(capT); refreshSoon(60); };
    });

    /* afternoon: the Bergschlössl gallery drifts at two speeds (and the hero photo lifts a little) */
    mm.add("(min-width: 900px)", function () {
      gsap.to(".hero__media", {
        y: -50, ease: "none",
        scrollTrigger: { trigger: ".hero", start: "top top", end: "bottom top", scrub: true }
      });
      gsap.fromTo(".case__col--b", { y: 70 }, {
        y: -70, ease: "none",
        scrollTrigger: { trigger: ".case__gallery", start: "top bottom", end: "bottom top", scrub: true }
      });
      gsap.fromTo(".case__col--a", { y: -10 }, {
        y: 30, ease: "none",
        scrollTrigger: { trigger: ".case__gallery", start: "top bottom", end: "bottom top", scrub: true }
      });
      gsap.fromTo(".hotels__img--1 img", { yPercent: -4, scale: 1.1 }, {
        yPercent: 4, scale: 1.1, ease: "none",
        scrollTrigger: { trigger: ".hotels__gallery", start: "top bottom", end: "bottom top", scrub: true }
      });
    });

    /* golden hour: the process thread draws itself, steps light up as it passes */
    var steps = $(".steps"), stepEls = $$(".step"), lineEl = $(".steps__line"), stepAt = [];
    function measureSteps() {
      if (!lineEl) return;
      /* vertical (mobile) thread: end it exactly at the last step's dot */
      var last = stepEls[stepEls.length - 1];
      if (last) {
        var sr = steps.getBoundingClientRect(), ln = last.querySelector(".step__n").getBoundingClientRect();
        steps.style.setProperty("--line-end", Math.max(0, sr.bottom - (ln.top + ln.height / 2)).toFixed(1) + "px");
      }
      var lr = lineEl.getBoundingClientRect();
      var vertical = lr.height > lr.width;
      stepAt = stepEls.map(function (st) {
        var nr = st.querySelector(".step__n").getBoundingClientRect();
        return vertical
          ? clamp((nr.top + nr.height / 2 - lr.top) / (lr.height || 1), 0, 1)
          : clamp((nr.left + nr.width / 2 - lr.left) / (lr.width || 1), 0, 1);
      });
    }
    if (steps) {
      ST.addEventListener("refreshInit", function () { stepAt = []; });
      ST.create({
        trigger: steps, start: "top 78%", end: "bottom 62%",
        onRefresh: measureSteps,
        onUpdate: function (self) {
          if (!stepAt.length) measureSteps();
          var p = self.progress;
          steps.style.setProperty("--p", p.toFixed(4));
          stepEls.forEach(function (el, i) { el.classList.toggle("is-on", p >= stepAt[i] - 0.002); });
        }
      });
    }

    /* evening: the lights come on */
    if ($(".dusk")) {
      gsap.timeline({ scrollTrigger: { trigger: ".dusk", start: "top top", end: "bottom bottom", scrub: 0.6 } })
        .fromTo(".dusk__frame", { scale: 0.92 }, { scale: 1, ease: "none", duration: 1 }, 0)
        .fromTo(".dusk__dim", { opacity: 0.58 }, { opacity: 0, ease: "none", duration: 0.5 }, 0.36)
        .fromTo(".dusk__glow", { opacity: 0 }, { opacity: 1, ease: "none", duration: 0.5 }, 0.42);
    }

    if (document.fonts && document.fonts.ready) document.fonts.ready.then(function () { refreshSoon(50); });
    window.addEventListener("load", function () { refreshSoon(50); });
  } else {
    html.classList.add("ready");
    staticClock();
  }

  /* numbers: thin underlines draw in once seen (live.js counts the numerals up) */
  onView($$(".stat"), function (el) { el.classList.add("is-in"); });

  /* ------------------------------------------------------------------ latest from Instagram */
  var ICON = {
    reel: '<svg class="i" viewBox="0 0 16 16" aria-hidden="true" focusable="false"><rect x="2" y="2.5" width="12" height="11" rx="3"/><path class="fill" d="M6.6 5.9v4.2L10.2 8z"/></svg>',
    photo: '<svg class="i" viewBox="0 0 16 16" aria-hidden="true" focusable="false"><rect x="2" y="2.5" width="12" height="11" rx="3"/><circle cx="8" cy="8" r="2.4"/></svg>',
    ext: '<svg class="i" viewBox="0 0 16 16" aria-hidden="true" focusable="false"><path d="M5 11l6.5-6.5M6 4.5h5.5V10"/></svg>'
  };
  function shortDate(iso) {
    var d = new Date(iso + "T12:00:00");
    return isNaN(d) ? "" : d.toLocaleDateString("en-GB", { day: "numeric", month: "short" });
  }
  if (window.BPLive && window.BPLive.ready) {
    window.BPLive.ready.then(function (d) {
      var list = $("[data-feed]");
      if (!list || !d || !d.latest || !d.latest.length) return;
      list.innerHTML = d.latest.slice(0, 8).map(function (p) {
        var reel = p.type === "reel";
        return '<li><a class="ig-card" href="' + esc(p.url) + '" target="_blank" rel="noopener">' +
          '<span class="media ig-card__media">' +
            '<img src="' + esc(p.src) + '" width="360" height="640" alt="" loading="lazy" decoding="async">' +
            '<span class="ig-card__type">' + (reel ? ICON.reel + "Reel" : ICON.photo + "Photo") + "</span>" +
            '<span class="ig-card__open" aria-hidden="true">' + ICON.ext + "</span>" +
          "</span>" +
          '<span class="ig-card__label">' + esc(p.label) + "</span>" +
          '<time datetime="' + esc(p.date) + '">' + shortDate(p.date) + "</time>" +
          '<span class="sr-only"> (' + (reel ? "Reel" : "photo") + ", opens Instagram in a new tab)</span>" +
        "</a></li>";
      }).join("");
      if (motion) {
        var cards = Array.prototype.slice.call(list.children);
        gsap.set(cards, { opacity: 0, y: 30 });
        ST.batch(cards, {
          start: "top 92%", once: true,
          onEnter: function (batch) { gsap.to(batch, { opacity: 1, y: 0, duration: 1, ease: "expo.out", stagger: 0.06, clearProps: "transform,opacity" }); }
        });
        cards.forEach(function (li) {
          li.addEventListener("focusin", function () { gsap.to(li, { opacity: 1, y: 0, duration: 0.3, overwrite: true }); });
        });
      }
      refreshSoon(80);
    });
  }

  /* ------------------------------------------------------------------ brands: repeat partners light up */
  $$(".repeat__name").forEach(function (n) {
    var tile = $('.logo[data-brand="' + n.getAttribute("data-brand") + '"]');
    if (!tile) return;
    n.addEventListener("mouseenter", function () { tile.classList.add("is-hl"); });
    n.addEventListener("mouseleave", function () { tile.classList.remove("is-hl"); });
  });

  /* ------------------------------------------------------------------ navigation */
  var menuBtn = $(".menu-btn"), menu = $("#menu"), menuText = $(".menu-btn__text");
  function openMenu() {
    if (!menu) return;
    menu.hidden = false;
    menuBtn.setAttribute("aria-expanded", "true");
    if (menuText) menuText.textContent = "Close";
    if (motion) gsap.fromTo(menu, { opacity: 0, y: -10 }, { opacity: 1, y: 0, duration: 0.45, ease: "expo.out" });
  }
  function closeMenu() {
    if (!menu || menu.hidden) return;
    menu.hidden = true;
    menuBtn.setAttribute("aria-expanded", "false");
    if (menuText) menuText.textContent = "Menu";
  }
  if (menuBtn) menuBtn.addEventListener("click", function () { if (menu.hidden) openMenu(); else closeMenu(); });
  document.addEventListener("keydown", function (e) {
    if (e.key === "Escape" && menu && !menu.hidden) { closeMenu(); menuBtn.focus(); }
  });
  document.addEventListener("click", function (e) {
    if (menu && !menu.hidden && !e.target.closest(".site-head")) closeMenu();
  });

  var topicSelect = $("#f-topic");
  function focusTarget(el) {
    if (!el || el === document.body) return;
    if (!el.hasAttribute("tabindex")) el.setAttribute("tabindex", "-1");
    el.focus({ preventScroll: true });
  }
  document.addEventListener("click", function (e) {
    var a = e.target.closest && e.target.closest('a[href^="#"]');
    if (!a) return;
    var id = a.getAttribute("href");
    if (id === "#") return;
    var target = $(id);
    if (!target) return;
    var topic = a.getAttribute("data-topic");
    if (topic && topicSelect) {
      topicSelect.value = topic;
      topicSelect.removeAttribute("aria-invalid");
    }
    closeMenu();
    if (lenis) {
      e.preventDefault();
      lenis.scrollTo(id === "#top" ? 0 : target, {
        offset: id === "#top" ? 0 : -76,
        duration: Math.min(2.4, 1 + Math.abs(absTop(target) - window.pageYOffset) / 6000),
        onComplete: function () { focusTarget(target); }
      });
      if (history.replaceState) history.replaceState(null, "", id);
    } else {
      setTimeout(function () { focusTarget(target); }, reduce ? 0 : 700);
    }
  });

  /* ------------------------------------------------------------------ FAQ accordion */
  $$(".faq__q").forEach(function (btn) {
    btn.addEventListener("click", function () {
      var item = btn.closest(".faq__item");
      var open = btn.getAttribute("aria-expanded") === "true";
      btn.setAttribute("aria-expanded", String(!open));
      item.classList.toggle("is-open", !open);
      refreshSoon(620);
    });
  });

  /* ------------------------------------------------------------------ contact: copy email */
  var copyBtn = $(".mail__copy"), copyLabel = $(".mail__copy-text"), copyStatus = $(".mail__status"), copyT;
  function legacyCopy(v) {
    var ta = document.createElement("textarea");
    ta.value = v; ta.setAttribute("readonly", "");
    ta.style.position = "fixed"; ta.style.top = "0"; ta.style.opacity = "0";
    document.body.appendChild(ta); ta.select();
    var ok = false;
    try { ok = document.execCommand("copy"); } catch (err) { ok = false; }
    document.body.removeChild(ta);
    return ok;
  }
  if (copyBtn) {
    copyBtn.addEventListener("click", function () {
      var v = copyBtn.getAttribute("data-copy") || EMAIL;
      function done(ok) {
        copyLabel.textContent = ok ? "Copied" : "Copy email";
        copyStatus.textContent = ok ? "Email address copied to your clipboard." : "Could not copy automatically. The address is " + v + ".";
        copyBtn.classList.toggle("is-copied", ok);
        clearTimeout(copyT);
        copyT = setTimeout(function () { copyLabel.textContent = "Copy email"; copyBtn.classList.remove("is-copied"); copyStatus.textContent = ""; }, 2800);
      }
      if (navigator.clipboard && window.isSecureContext) {
        navigator.clipboard.writeText(v).then(function () { done(true); }, function () { done(legacyCopy(v)); });
      } else done(legacyCopy(v));
    });
  }

  /* ------------------------------------------------------------------ contact: form → mailto */
  var form = $("#contact-form"), formStatus = $(".form__status");
  if (form) {
    var fields = $$("input, select, textarea", form);
    fields.forEach(function (f) {
      f.addEventListener("input", function () { if (f.checkValidity()) f.removeAttribute("aria-invalid"); });
      f.addEventListener("change", function () { if (f.checkValidity()) f.removeAttribute("aria-invalid"); });
    });
    form.addEventListener("submit", function (e) {
      e.preventDefault();
      var firstBad = null;
      fields.forEach(function (f) {
        var ok = f.checkValidity() && String(f.value).trim() !== "";
        if (ok) f.removeAttribute("aria-invalid"); else { f.setAttribute("aria-invalid", "true"); if (!firstBad) firstBad = f; }
      });
      if (firstBad) {
        formStatus.textContent = firstBad.type === "email" && firstBad.value
          ? "Please check the email address."
          : "Please fill in every field, so Cristina has what she needs to reply.";
        firstBad.focus();
        return;
      }
      var d = new FormData(form);
      function g(k) { return String(d.get(k) || "").trim(); }
      var subject = g("topic") + " · " + g("brand");
      var body = [
        "Hi Cristina,", "", g("message"), "", "—",
        "Name: " + g("name"), "Brand: " + g("brand"), "Email: " + g("email"), "Topic: " + g("topic")
      ].join("\r\n");
      var href = "mailto:" + EMAIL + "?subject=" + encodeURIComponent(subject) + "&body=" + encodeURIComponent(body);
      formStatus.textContent = "Opening your email app with the message ready. If nothing opens, write to " + EMAIL + ".";
      window.location.href = href;
    });
  }
})();
