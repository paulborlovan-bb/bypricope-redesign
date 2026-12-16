/* by Pricope · 1A "Journal · Daylight" — interactions.
   V1 Journal (Lenis + GSAP ScrollTrigger in gsap.matchMedia, pins only on desktop with motion)
   plus the day: one fixed sky layer interpolates dawn → candlelight with scroll, a header clock
   runs 06:30 → 21:30 with a sun that becomes a moon, and the logo's sun rises with the page.
   Text flips to cream while the ink hotels block fills the screen, so it never sits on a
   mid-tone. Reduced motion / no GSAP: static tone per section, the clock jumps per section. */
(function () {
  "use strict";

  var root = document.documentElement;
  var BP = window.BP || {};
  var EMAIL = BP.email || "hello@bypricope.com";
  var reduceMQ = window.matchMedia("(prefers-reduced-motion: reduce)");
  var reduce = reduceMQ.matches;
  var hasGSAP = !!(window.gsap && window.ScrollTrigger);
  var finePointer = window.matchMedia("(hover: hover) and (pointer: fine)").matches;

  function $(s, c) { return (c || document).querySelector(s); }
  function $$(s, c) { return Array.prototype.slice.call((c || document).querySelectorAll(s)); }
  function clamp(v, a, b) { return Math.min(b, Math.max(a, v)); }

  var header = $("#site-header");
  function headerH() { return header ? header.offsetHeight : 72; }
  var dayOn = hasGSAP && !reduce;
  root.classList.toggle("day-on", dayOn);

  if (hasGSAP) {
    gsap.registerPlugin(ScrollTrigger);
    ScrollTrigger.config({ ignoreMobileResize: true });
  }

  /* ---------------- Lenis ---------------- */
  var lenis = null;
  if (!reduce && window.Lenis) {
    lenis = new Lenis({ lerp: 0.1, smoothWheel: true, wheelMultiplier: 1 });
    if (hasGSAP) {
      lenis.on("scroll", ScrollTrigger.update);
      gsap.ticker.add(function (t) { lenis.raf(t * 1000); });
      gsap.ticker.lagSmoothing(0);
    } else {
      var raf = function (t) { lenis.raf(t); requestAnimationFrame(raf); };
      requestAnimationFrame(raf);
    }
  }

  function scrollToTarget(target) {
    if (lenis) {
      lenis.scrollTo(target, { offset: 0, duration: 1.4 });
    } else if (target === 0) {
      window.scrollTo({ top: 0, behavior: reduce ? "auto" : "smooth" });
    } else {
      target.scrollIntoView({ behavior: reduce ? "auto" : "smooth" });
    }
  }

  /* ---------------- header + menu ---------------- */
  var menuBtn = $(".menu-btn");
  var menu = $("#mobile-menu");

  var hotelsEl = $("#hotels");
  function setScrolled() {
    if (!header) return;
    header.classList.toggle("is-scrolled", (window.scrollY || 0) > 8);
    if (hotelsEl) {
      var r = hotelsEl.getBoundingClientRect();
      var mid = headerH() / 2;
      header.classList.toggle("is-over-ink", r.top <= mid && r.bottom >= mid);
    }
  }
  setScrolled();
  window.addEventListener("scroll", setScrolled, { passive: true });

  function openMenu() {
    menu.hidden = false;
    menuBtn.setAttribute("aria-expanded", "true");
    header.classList.add("is-open");
    if (lenis) lenis.stop();
    document.body.style.overflow = "hidden";
    var first = $("a", menu);
    if (first) first.focus();
  }
  function closeMenu(returnFocus) {
    if (!menu || menu.hidden) return;
    menu.hidden = true;
    menuBtn.setAttribute("aria-expanded", "false");
    header.classList.remove("is-open");
    if (lenis) lenis.start();
    document.body.style.overflow = "";
    if (returnFocus) menuBtn.focus();
  }
  if (menuBtn && menu) {
    menuBtn.addEventListener("click", function () {
      if (menu.hidden) openMenu(); else closeMenu(true);
    });
    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape" && !menu.hidden) closeMenu(true);
    });
    window.matchMedia("(min-width: 900px)").addEventListener("change", function (e) {
      if (e.matches) closeMenu(false);
    });
  }

  /* in-page links (Lenis aware, focus moves to the target) */
  document.addEventListener("click", function (e) {
    var a = e.target.closest && e.target.closest('a[href^="#"]');
    if (!a) return;
    var href = a.getAttribute("href");
    if (href === "#") { e.preventDefault(); return; }
    var target = href === "#top" ? 0 : document.getElementById(href.slice(1));
    if (target == null) return;
    e.preventDefault();
    closeMenu(false);
    scrollToTarget(target);
    if (target !== 0) {
      if (!target.hasAttribute("tabindex")) target.setAttribute("tabindex", "-1");
      target.focus({ preventScroll: true });
    }
    if (history.replaceState) history.replaceState(null, "", href === "#top" ? location.pathname : href);
  });

  /* active nav link */
  if ("IntersectionObserver" in window) {
    var navLinks = $$(".nav a");
    var map = {};
    navLinks.forEach(function (l) { map[l.getAttribute("href").slice(1)] = l; });
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (!en.isIntersecting) return;
        navLinks.forEach(function (l) { l.classList.remove("is-active"); });
        var l = map[en.target.id];
        if (l) l.classList.add("is-active");
      });
    }, { rootMargin: "-45% 0px -50% 0px" });
    $$("main > section[id]").forEach(function (s) { io.observe(s); });
  }

  /* ================= the day ================= */
  var PAL = {
    dawn: "#F6E4D9", morning: "#F5F0E8", midday: "#EFEBDD", afternoon: "#F1DFC0",
    golden: "#E8C29A", dusk: "#8A4E3A", evening: "#211813"
  };
  /* night text tokens: pale enough for AA on the terracotta dusk, terracotta-gold by full evening */
  var NIGHT = {
    soft: ["#EADBC9", "#CDBBA6"],
    acc: ["#F6D2B0", "#D9925F"],
    deco: ["#F0BC92", "#D9925F"]
  };
  var SUN = { day: "#B8593A", late: "#E3A27E", moon: "#EFE4D2" };
  function hex(h) { return [1, 3, 5].map(function (i) { return parseInt(h.slice(i, i + 2), 16); }); }
  function linC(v) { v /= 255; return v <= 0.04045 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); }
  function lum(c) { return 0.2126 * linC(c[0]) + 0.7152 * linC(c[1]) + 0.0722 * linC(c[2]); }
  function mixC(a, b, t) { return [0, 1, 2].map(function (k) { return Math.round(a[k] + (b[k] - a[k]) * t); }); }
  function css(c) { return "rgb(" + c.join(",") + ")"; }
  function toMin(str) { var q = String(str).split(":"); return (+q[0]) * 60 + (+q[1]); }
  function pad(n) { return (n < 10 ? "0" : "") + n; }
  var START = toMin("06:30"), END = toMin("21:30");
  var L_GOLD = lum(hex(PAL.golden)), L_DUSK = lum(hex(PAL.dusk)), L_EVE = lum(hex(PAL.evening));
  /* ink #1F1A14 and cream #F3E9DC have equal contrast on a background of luminance ~0.18 */
  var NIGHT_AT = 0.18;

  /* clock */
  var clk = {
    time: $(".clock__time"), label: $(".clock__label"), body: $(".clock__body"),
    sun: $(".clock__sun"), halo: $(".clock__halo"), moon: $(".clock__moon"), trail: $(".clock__trail")
  };
  var lastMin = -1, lastCh = "";
  function moonOf(p) { return clamp((p - 0.84) / 0.05, 0, 1); }
  function setClock(min, chapter) {
    var m = Math.round(min);
    if (m !== lastMin && clk.time && clk.body) {
      lastMin = m;
      clk.time.textContent = pad(Math.floor(m / 60)) + ":" + pad(m % 60);
      var p = clamp((m - START) / (END - START), 0, 1);
      var a = Math.PI * p;
      clk.body.setAttribute("transform", "translate(" + (30 - 24 * Math.cos(a)).toFixed(2) + " " + (28.5 - 24 * Math.sin(a)).toFixed(2) + ")");
      var mo = moonOf(p);
      clk.sun.style.opacity = String(1 - mo);
      clk.halo.style.opacity = String((1 - mo) * 0.22);
      clk.moon.style.opacity = String(mo);
      clk.trail.style.strokeDashoffset = (100 - p * 100).toFixed(2);
    }
    if (chapter && chapter !== lastCh && clk.label) { lastCh = chapter; clk.label.textContent = chapter; }
  }

  /* logo: the sun inside the arch rises a few px through the day and dims into a moon */
  var lastLogo = "";
  function setLogo(p, late, moon) {
    if (!header) return;
    var rise = (2.5 - 6.5 * p).toFixed(2);
    var col = css(mixC(mixC(hex(SUN.day), hex(SUN.late), late), hex(SUN.moon), moon));
    var rays = (1 - moon).toFixed(2);
    var key = rise + col + rays;
    if (key === lastLogo) return;
    lastLogo = key;
    header.style.setProperty("--rise", rise);
    header.style.setProperty("--logo-sun", col);
    header.style.setProperty("--logo-rays", rays);
  }

  /* sky: stops built from [data-clock] sections, painted on every scroll update */
  var sky = $(".sky");
  var skySun = $(".sky__sun");
  var themeMeta = $('meta[name="theme-color"]');
  var stops = [];
  var isNight = null, lastSky = "", nightKey = "";
  function absTop(el) { return el.getBoundingClientRect().top + (window.pageYOffset || 0); }

  function buildStops() {
    var vh = window.innerHeight;
    var max = Math.max(1, document.documentElement.scrollHeight - vh);
    var s = [];
    var ch = "Morning";
    $$("[data-clock]").forEach(function (el, i) {
      var m = toMin(el.getAttribute("data-clock"));
      ch = el.getAttribute("data-chapter") || ch;
      if (el.hasAttribute("data-flip")) {
        /* the ink block covers the whole screen between y0 and y1: day turns into night there */
        var y0 = absTop(el), y1 = y0 + el.offsetHeight - vh;
        if (y1 < y0 + 60) { y0 = (y0 + y1) / 2 - 30; y1 = y0 + 60; }
        s.push({ y: y0, c: hex(PAL.golden), m: m, ch: ch });
        ch = el.getAttribute("data-chapter-end") || ch;
        s.push({ y: y1, c: hex(PAL.dusk), m: toMin(el.getAttribute("data-clock-end")), ch: ch });
      } else {
        s.push({ y: i === 0 ? 0 : Math.max(0, absTop(el) - vh * 0.5), c: hex(PAL[el.getAttribute("data-tone")] || PAL.morning), m: m, ch: ch });
      }
    });
    s.push({ y: max, c: hex(PAL.evening), m: END, ch: ch });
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
    var c = mixC(a.c, b.c, e);
    var col = css(c);
    if (col !== lastSky) {
      lastSky = col;
      if (sky) sky.style.backgroundColor = col;
      root.style.backgroundColor = col;
      root.style.setProperty("--sky", col);
    }

    var L = lum(c);
    var night = L < NIGHT_AT;
    if (night !== isNight) {
      isNight = night;
      root.classList.toggle("is-night", night);
      if (themeMeta) themeMeta.setAttribute("content", night ? PAL.evening : PAL.morning);
      if (!night) {
        nightKey = "";
        ["--ink-soft", "--accent-text", "--accent"].forEach(function (v) { root.style.removeProperty(v); });
      }
    }
    if (night) {
      var k = clamp((L_DUSK - L) / (L_DUSK - L_EVE), 0, 1);
      var kk = k.toFixed(3);
      if (kk !== nightKey) {
        nightKey = kk;
        root.style.setProperty("--ink-soft", css(mixC(hex(NIGHT.soft[0]), hex(NIGHT.soft[1]), k)));
        root.style.setProperty("--accent-text", css(mixC(hex(NIGHT.acc[0]), hex(NIGHT.acc[1]), k)));
        root.style.setProperty("--accent", css(mixC(hex(NIGHT.deco[0]), hex(NIGHT.deco[1]), k)));
      }
    }

    var min = a.m + (b.m - a.m) * t;
    var p = clamp((min - START) / (END - START), 0, 1);
    if (skySun) {
      skySun.style.opacity = (clamp((L - 0.5) / 0.22, 0, 1) * 0.9).toFixed(3);
      skySun.style.transform = "translate3d(" + (8 + p * 84).toFixed(2) + "vw," + (34 - 26 * Math.sin(Math.PI * p)).toFixed(2) + "vh,0)";
    }
    setClock(min, a.ch);
    setLogo(p, clamp((L_GOLD - L) / (L_GOLD - L_DUSK), 0, 1), moonOf(p));
  }

  /* static (reduced motion / no GSAP): the clock jumps from section to section */
  function staticDay() {
    var els = $$("[data-clock]");
    var ch = "Morning";
    els.forEach(function (el) { ch = el.getAttribute("data-chapter") || ch; el.__ch = ch; });
    setClock(START, "Morning");
    setLogo(0, 0, 0);
    if (!("IntersectionObserver" in window)) return;
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (!en.isIntersecting) return;
        var m = toMin(en.target.getAttribute("data-clock"));
        setClock(m, en.target.__ch);
        setLogo(clamp((m - START) / (END - START), 0, 1), 0, 0);
      });
    }, { rootMargin: "-50% 0px -50% 0px" });
    els.forEach(function (el) { io.observe(el); });
  }

  /* ---------------- Instagram feed ---------------- */
  var feed = $("[data-feed]");
  var ICON_REEL = '<svg class="ico" viewBox="0 0 16 16" aria-hidden="true" focusable="false"><rect x="2" y="2" width="12" height="12" rx="3"/><path d="M6.6 5.6v4.8L10.4 8z" fill="currentColor" stroke="none"/></svg>';
  var ICON_PHOTO = '<svg class="ico" viewBox="0 0 16 16" aria-hidden="true" focusable="false"><rect x="2" y="2" width="12" height="12" rx="2"/><circle cx="6" cy="6.2" r="1.2"/><path d="m2.5 12 3.6-3.4 2.6 2.4 1.8-1.6 3 2.6"/></svg>';
  var ICON_EXT = '<svg class="ico" viewBox="0 0 16 16" aria-hidden="true" focusable="false"><path d="M5 11 11.5 4.5M6 4.5h5.5V10"/></svg>';

  function esc(s) {
    return String(s == null ? "" : s).replace(/[&<>"]/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c];
    });
  }
  function shortDate(iso) {
    var d = new Date(iso + (String(iso).length === 10 ? "T12:00:00" : ""));
    if (isNaN(d)) return "";
    return d.toLocaleDateString("en-GB", { day: "numeric", month: "short" });
  }
  function tile(p) {
    var type = p.type === "photo" ? "Photo" : "Reel";
    var date = shortDate(p.date);
    return '<li class="feed__item" data-reveal>' +
      '<a class="feed__tile" href="' + esc(p.url) + '" target="_blank" rel="noopener" aria-label="' + esc(type + ": " + p.label + (date ? ", " + date : "") + " (opens Instagram in a new tab)") + '">' +
      '<span class="feed__media"><img src="' + esc(p.src) + '" alt="" width="360" height="640" loading="lazy" decoding="async">' +
      '<span class="feed__type">' + (p.type === "photo" ? ICON_PHOTO : ICON_REEL) + type + "</span></span>" +
      '<span class="feed__meta"><span>' + esc(date) + '</span><span class="feed__open">' + ICON_EXT + "</span></span>" +
      '<span class="feed__label">' + esc(p.label) + "</span>" +
      "</a></li>";
  }
  if (feed) {
    var skeleton = "";
    for (var i = 0; i < 8; i++) skeleton += '<li class="feed__item is-loading" aria-hidden="true"><span class="feed__media"></span><span class="feed__meta">&nbsp;</span><span class="feed__label">&nbsp;</span></li>';
    feed.innerHTML = skeleton;
    var fillFeed = function (d) {
      var items = ((d && d.latest) || []).slice(0, 8);
      if (!items.length) {
        feed.outerHTML = '<p class="feed__fallback">See the latest posts on <a class="u-link" href="' + esc(BP.instagram) + '" target="_blank" rel="noopener">Instagram, ' + esc(BP.handle) + "</a>.</p>";
        return;
      }
      feed.innerHTML = items.map(tile).join("");
      var tiles = $$(".feed__item", feed);
      if (reduce || !hasGSAP) {
        tiles.forEach(function (t) { t.classList.add("is-in"); });
      } else {
        observeReveal(tiles);
      }
      if (hasGSAP) ScrollTrigger.refresh();
    };
    if (window.BPLive && window.BPLive.ready) window.BPLive.ready.then(fillFeed);
    else fillFeed(null);
  }

  /* ---------------- copy email ---------------- */
  var copyBtn = $(".email__copy");
  if (copyBtn) {
    var copyLabel = $(".email__copy-t", copyBtn);
    var copyStatus = $(".email__status");
    var copyTimer;
    copyBtn.addEventListener("click", function () {
      var text = copyBtn.getAttribute("data-copy") || EMAIL;
      var done = function (ok) {
        copyBtn.classList.toggle("is-done", ok);
        copyLabel.textContent = ok ? "Copied" : "Copy email";
        if (copyStatus) copyStatus.textContent = ok ? "Email address copied to your clipboard." : "Could not copy. The address is " + text + ".";
        clearTimeout(copyTimer);
        copyTimer = setTimeout(function () {
          copyBtn.classList.remove("is-done");
          copyLabel.textContent = "Copy email";
          if (copyStatus) copyStatus.textContent = "";
        }, 2800);
      };
      var fallback = function () {
        try {
          var ta = document.createElement("textarea");
          ta.value = text; ta.setAttribute("readonly", ""); ta.style.position = "fixed"; ta.style.opacity = "0";
          document.body.appendChild(ta); ta.select();
          var ok = document.execCommand("copy");
          document.body.removeChild(ta);
          done(ok);
        } catch (err) { done(false); }
      };
      if (navigator.clipboard && window.isSecureContext) {
        navigator.clipboard.writeText(text).then(function () { done(true); }, fallback);
      } else fallback();
    });
  }

  /* ---------------- contact form → mailto ---------------- */
  var form = $("#contact-form");
  if (form) {
    var formStatus = $(".form__status", form);
    form.addEventListener("submit", function (e) {
      e.preventDefault();
      var fields = $$("input, textarea", form);
      var firstBad = null;
      fields.forEach(function (f) {
        var bad = !f.checkValidity();
        f.setAttribute("aria-invalid", bad ? "true" : "false");
        if (bad && !firstBad) firstBad = f;
      });
      if (firstBad) {
        form.reportValidity();
        firstBad.focus();
        if (formStatus) formStatus.textContent = "Please fill in your name, a valid email and a short message.";
        return;
      }
      var v = function (n) { return (form.elements[n] && form.elements[n].value || "").trim(); };
      var name = v("name"), brand = v("brand"), email = v("email"), topic = v("topic"), message = v("message");
      var subject = (topic || "Collaboration") + " · " + (brand || name);
      var lines = ["Hi Cristina,", "", message, "", "—", "Name: " + name];
      if (brand) lines.push("Brand: " + brand);
      lines.push("Email: " + email);
      if (topic) lines.push("Topic: " + topic);
      var href = "mailto:" + EMAIL + "?subject=" + encodeURIComponent(subject) + "&body=" + encodeURIComponent(lines.join("\n"));
      window.location.href = href;
      if (formStatus) formStatus.textContent = "Your email app should open with the note ready to send. If nothing happens, write to " + EMAIL + ".";
    });
    form.addEventListener("input", function (e) {
      if (e.target.getAttribute("aria-invalid") === "true" && e.target.checkValidity()) e.target.setAttribute("aria-invalid", "false");
    });
  }

  /* ---------------- FAQ accordion ---------------- */
  var refreshTimer;
  function softRefresh() {
    if (!hasGSAP) return;
    clearTimeout(refreshTimer);
    refreshTimer = setTimeout(function () { ScrollTrigger.refresh(); }, 600);
  }
  $$(".faq__item").forEach(function (item, idx) {
    var btn = $("button", item);
    var set = function (open) {
      item.classList.toggle("is-open", open);
      btn.setAttribute("aria-expanded", open ? "true" : "false");
    };
    set(idx === 0);
    btn.addEventListener("click", function () {
      set(btn.getAttribute("aria-expanded") !== "true");
      softRefresh();
    });
  });

  /* ---------------- hotel strip: drag with momentum ---------------- */
  var strip = $(".strip");
  if (strip) {
    var bar = $(".strip__bar");
    var updateBar = function () {
      var max = strip.scrollWidth - strip.clientWidth;
      var p = max > 0 ? strip.scrollLeft / max : 1;
      if (bar) bar.style.transform = "scaleX(" + (0.12 + p * 0.88).toFixed(4) + ")";
    };
    strip.addEventListener("scroll", updateBar, { passive: true });
    updateBar();

    var down = false, startX = 0, startLeft = 0, lastX = 0, lastT = 0, vel = 0, moved = false, glide = null;
    strip.addEventListener("pointerdown", function (e) {
      if (e.pointerType !== "mouse" || e.button !== 0) return;
      down = true; moved = false;
      startX = lastX = e.clientX; startLeft = strip.scrollLeft; lastT = performance.now(); vel = 0;
      if (glide) { glide.kill(); glide = null; }
    });
    window.addEventListener("pointermove", function (e) {
      if (!down) return;
      var dx = e.clientX - startX;
      if (!moved && Math.abs(dx) > 4) {
        moved = true;
        strip.classList.add("is-dragging");
        try { strip.setPointerCapture(e.pointerId); } catch (err) {}
      }
      if (!moved) return;
      var now = performance.now();
      var dt = Math.max(1, now - lastT);
      vel = (e.clientX - lastX) / dt;
      lastX = e.clientX; lastT = now;
      strip.scrollLeft = startLeft - dx;
    });
    var end = function () {
      if (!down) return;
      down = false;
      strip.classList.remove("is-dragging");
      if (moved && hasGSAP && !reduce && Math.abs(vel) > 0.05) {
        var max = strip.scrollWidth - strip.clientWidth;
        var to = Math.max(0, Math.min(max, strip.scrollLeft - vel * 420));
        glide = gsap.to(strip, { scrollLeft: to, duration: 0.9, ease: "power3.out" });
      }
    };
    window.addEventListener("pointerup", end);
    window.addEventListener("pointercancel", end);
    strip.addEventListener("click", function (e) { if (moved) { e.preventDefault(); e.stopPropagation(); } }, true);
    strip.addEventListener("dragstart", function (e) { e.preventDefault(); });
  }

  /* ---------------- custom cursor ---------------- */
  if (finePointer && !reduce && hasGSAP) {
    var cur = $(".cursor");
    var curLabel = $(".cursor__label", cur);
    if (cur) {
      root.classList.add("has-cursor");
      var xTo = gsap.quickTo(cur, "x", { duration: 0.22, ease: "power3" });
      var yTo = gsap.quickTo(cur, "y", { duration: 0.22, ease: "power3" });
      var first = true;
      window.addEventListener("pointermove", function (e) {
        if (e.pointerType !== "mouse") return;
        if (first) { gsap.set(cur, { x: e.clientX, y: e.clientY }); first = false; }
        xTo(e.clientX); yTo(e.clientY);
        cur.classList.add("is-visible");
      }, { passive: true });
      document.addEventListener("pointerover", function (e) {
        var t = e.target;
        if (!t || !t.closest) return;
        var field = t.closest("input, textarea, select, [contenteditable]");
        var drag = !field && t.closest('[data-cursor="drag"]');
        var hit = !field && !drag && t.closest("a, button, label, .lang, .logo");
        cur.classList.toggle("is-hidden", !!field);
        cur.classList.toggle("is-drag", !!drag);
        cur.classList.toggle("is-link", !!hit);
        curLabel.textContent = drag ? "Drag" : "";
      });
      document.documentElement.addEventListener("pointerleave", function () { cur.classList.remove("is-visible"); });
      window.addEventListener("blur", function () { cur.classList.remove("is-visible"); });
    }
  }

  /* ---------------- reveal on scroll ---------------- */
  var revealIO = null;
  function observeReveal(els) {
    if (reduce || !("IntersectionObserver" in window)) {
      els.forEach(function (el) { el.classList.add("is-in"); });
      return;
    }
    if (!revealIO) {
      revealIO = new IntersectionObserver(function (entries) {
        var batch = entries.filter(function (en) { return en.isIntersecting; }).map(function (en) { return en.target; });
        batch.forEach(function (el, i) {
          if (!el.style.getPropertyValue("--d")) el.style.setProperty("--d", (i * 0.08).toFixed(2) + "s");
          el.classList.add("is-in");
          revealIO.unobserve(el);
        });
      }, { rootMargin: "0px 0px -10% 0px", threshold: 0.01 });
    }
    els.forEach(function (el) { revealIO.observe(el); });
  }
  observeReveal($$("[data-reveal]"));

  /* ---------------- word split for the reading highlight ---------------- */
  function splitWords(el) {
    var out = [];
    var walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT, null);
    var nodes = [];
    while (walker.nextNode()) nodes.push(walker.currentNode);
    nodes.forEach(function (node) {
      var parts = node.nodeValue.split(/(\s+)/);
      var frag = document.createDocumentFragment();
      parts.forEach(function (part) {
        if (!part) return;
        if (/^\s+$/.test(part)) { frag.appendChild(document.createTextNode(part)); return; }
        var s = document.createElement("span");
        s.className = "w";
        s.textContent = part;
        frag.appendChild(s);
        out.push(s);
      });
      node.parentNode.replaceChild(frag, node);
    });
    return out;
  }

  /* ---------------- GSAP scenes ---------------- */
  if (hasGSAP) {
    var readParas = $$("[data-read] p");
    var readWords = reduce ? [] : readParas.map(splitWords);

    var mm = gsap.matchMedia();
    mm.add({
      desktop: "(min-width: 900px)",
      mobile: "(max-width: 899.98px)",
      motion: "(prefers-reduced-motion: no-preference)"
    }, function (ctx) {
      var c = ctx.conditions;
      if (!c.motion) return;

      /* 1 · Hero: arch grows to near full-bleed, the name drifts apart */
      var hero = $(".hero");
      var fig = $(".hero__fig");
      var frame = $(".hero__frame");
      var heroImg = $(".hero__frame img");
      var w1 = $(".hero__w--1");
      var w2 = $(".hero__w--2");
      var overlay = $(".hero__overlay");
      var glow = $(".hero__glow");
      if (hero && fig && frame) {
        if (c.desktop) {
          var geo = function () {
            var hr = hero.getBoundingClientRect();
            var fr = fig.getBoundingClientRect();
            var m = Math.round(Math.min(28, window.innerWidth * 0.018));
            var top = headerH() + 6;
            return {
              x: m - (fr.left - hr.left),
              y: top - (fr.top - hr.top),
              w: window.innerWidth - m * 2,
              h: window.innerHeight - top - m
            };
          };
          var heroTl = gsap.timeline({
            defaults: { ease: "none" },
            scrollTrigger: {
              trigger: hero,
              start: "top top",
              end: function () { return "+=" + Math.round(window.innerHeight * 1.35); },
              pin: true,
              scrub: 0.9,
              anticipatePin: 1,
              invalidateOnRefresh: true
            }
          });
          heroTl
            .fromTo(frame,
              { width: function () { return fig.offsetWidth; }, height: function () { return fig.offsetHeight; }, x: 0, y: 0,
                borderTopLeftRadius: 999, borderTopRightRadius: 999, borderBottomLeftRadius: 0, borderBottomRightRadius: 0 },
              { width: function () { return geo().w; }, height: function () { return geo().h; },
                x: function () { return geo().x; }, y: function () { return geo().y; },
                borderTopLeftRadius: 14, borderTopRightRadius: 14, borderBottomLeftRadius: 14, borderBottomRightRadius: 14,
                ease: "power2.inOut", duration: 1 }, 0)
            .fromTo(heroImg, { scale: 1.14 }, { scale: 1, duration: 1, ease: "power1.out" }, 0)
            .to(w1, { x: function () { return -window.innerWidth * 0.3; }, opacity: 0, duration: 0.75, ease: "power2.in" }, 0.04)
            .to(w2, { x: function () { return window.innerWidth * 0.3; }, opacity: 0, duration: 0.75, ease: "power2.in" }, 0.04)
            .to([".hero__meta", ".hero__foot"], { opacity: 0, y: -14, duration: 0.28 }, 0)
            .to(glow, { opacity: 0, y: -60, scale: 1.12, duration: 0.42, ease: "power1.in" }, 0)
            .fromTo(overlay, { opacity: 0, y: 30 }, { opacity: 1, y: 0, duration: 0.25, ease: "power2.out" }, 0.78)
            .to({}, { duration: 0.12 });
        } else {
          gsap.to(w1, { xPercent: -14, ease: "none", scrollTrigger: { trigger: hero, start: "top top", end: "bottom top", scrub: true } });
          gsap.to(w2, { xPercent: 14, ease: "none", scrollTrigger: { trigger: hero, start: "top top", end: "bottom top", scrub: true } });
          gsap.fromTo(heroImg, { scale: 1.12 }, { scale: 1, ease: "none", scrollTrigger: { trigger: fig, start: "top bottom", end: "bottom top", scrub: true } });
          if (glow) gsap.fromTo(glow, { opacity: 1, y: 0 }, { opacity: 0, y: -40, ease: "none", scrollTrigger: { trigger: fig, start: "top 40%", end: "bottom top", scrub: true } });
        }
      }

      /* 2 · About: photo parallax + reading highlight */
      var aboutImg = $(".about__fig img");
      if (aboutImg) {
        gsap.fromTo(aboutImg, { yPercent: -6 }, {
          yPercent: 6, ease: "none",
          scrollTrigger: { trigger: ".about", start: "top bottom", end: "bottom top", scrub: true }
        });
      }
      readWords.forEach(function (words, i) {
        if (!words.length) return;
        gsap.fromTo(words, { opacity: 0.2 }, {
          opacity: 1, ease: "none", stagger: 0.08,
          scrollTrigger: { trigger: readParas[i], start: "top 82%", end: "bottom 52%", scrub: 0.4 }
        });
      });

      /* 5 · Hand-drawn underlines draw themselves */
      $$(".scribble__svg path").forEach(function (p) {
        gsap.fromTo(p, { strokeDashoffset: 1 }, {
          strokeDashoffset: 0, ease: "power1.inOut",
          scrollTrigger: { trigger: p.closest(".scribble"), start: "top 88%", end: "top 55%", scrub: 0.6 }
        });
      });

      /* 3 · Pillars: horizontal pinned scroll (desktop only) */
      var pillars = $(".pillars");
      var track = $(".pillars__track");
      if (c.desktop && pillars && track) {
        pillars.classList.add("is-horizontal");
        var pin = $(".pillars__pin");
        var pBar = $(".pillars__bar");
        var pCur = $(".pillars__cur");
        var cards = $$(".pillar", track);
        var dist = function () { return Math.max(0, track.scrollWidth - window.innerWidth); };
        gsap.to(track, {
          x: function () { return -dist(); },
          ease: "none",
          scrollTrigger: {
            trigger: pin,
            start: "top top",
            end: function () { return "+=" + dist(); },
            pin: true,
            scrub: 0.8,
            invalidateOnRefresh: true,
            onUpdate: function (self) {
              if (pBar) pBar.style.transform = "scaleX(" + self.progress.toFixed(4) + ")";
              if (pCur) {
                var n = Math.min(cards.length, Math.max(1, Math.round(self.progress * (cards.length - 1)) + 1));
                pCur.textContent = (n < 10 ? "0" : "") + n;
              }
            }
          }
        });
      }

      /* Case study: columns drift at different speeds */
      if (c.desktop) {
        [[".case__col--1", 40], [".case__col--2", -70], [".case__col--3", 10]].forEach(function (d) {
          var col = $(d[0]);
          if (!col) return;
          gsap.fromTo(col, { y: d[1] }, {
            y: -d[1], ease: "none",
            scrollTrigger: { trigger: ".case__gallery", start: "top bottom", end: "bottom top", scrub: true }
          });
        });
      }

      /* How it works: the rule draws across */
      var line = $(".steps__line");
      if (line) {
        gsap.fromTo(line, { scaleX: 0 }, {
          scaleX: 1, ease: "none",
          scrollTrigger: { trigger: ".steps-wrap", start: "top 85%", end: "top 40%", scrub: 0.6 }
        });
      }

      return function () {
        if (pillars) pillars.classList.remove("is-horizontal");
        if (frame) frame.removeAttribute("style");
        if (glow) glow.removeAttribute("style");
      };
    });

    /* the sky follows the scroll (motion only) */
    if (dayOn) {
      ScrollTrigger.addEventListener("refresh", function () {
        buildStops();
        paint(window.pageYOffset || 0);
      });
      ScrollTrigger.create({ start: 0, end: "max", onUpdate: function (self) { paint(self.scroll()); } });
    }

    var refresh = function () { ScrollTrigger.refresh(); };
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(refresh);
    window.addEventListener("load", refresh);
  } else {
    $$("[data-reveal]").forEach(function (el) { el.classList.add("is-in"); });
  }
  if (dayOn) { buildStops(); paint(window.pageYOffset || 0); } else staticDay();
  setScrolled();

  /* ---------------- start the hero intro ---------------- */
  var ready = function () { root.classList.add("is-ready"); };
  requestAnimationFrame(function () { requestAnimationFrame(ready); });
  setTimeout(ready, 120); // background tabs pause rAF
  window.__bpV1 = true;
})();
