/* by Pricope · 1C "Journal · Golden Hour" — interactions.
   Lenis smooth scroll + GSAP ScrollTrigger. One sun on a fixed layer (transform + opacity only)
   and one background colour on <html> follow the scroll: sunrise behind the four arch windows,
   a slow drift across the page, sunset on the footer horizon. Pinned / merged effects only run
   on desktop with motion allowed (gsap.matchMedia). Reduced motion: static tones and suns. */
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

  var header = $("#site-header");
  function headerH() { return header ? header.offsetHeight : 72; }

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

  var heroST = null; // the pinned hero (desktop + motion), set below
  function setScrolled() {
    if (!header) return;
    var lim = heroST ? heroST.end + 40 : 8;
    header.classList.toggle("is-scrolled", (window.scrollY || 0) > lim);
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
  /* close the panels instantly on load (no transition), so the page height is final
     before ScrollTrigger measures it */
  var faqList = $(".faq__list");
  if (faqList) {
    faqList.classList.add("is-init");
    requestAnimationFrame(function () { requestAnimationFrame(function () { faqList.classList.remove("is-init"); }); });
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

  /* ---------------- hero geometry (desktop merge) ----------------
     Four arch windows grow and close their gaps until they are four slices of one wide
     window R. Each slice holds a copy of hero.jpeg placed at R's size, so the slices fade
     into one seamless photo. Values are relative to the hero and cached per refresh. */
  var geoCache = null;
  function heroGeo() {
    if (geoCache) return geoCache;
    var hero = $(".hero");
    var hr = hero.getBoundingClientRect();
    var nm = $(".hero__name").getBoundingClientRect();
    var vw = document.documentElement.clientWidth, vh = window.innerHeight;
    var m = Math.round(Math.min(40, Math.max(16, vw * 0.024)));
    var top = Math.round(nm.bottom - hr.top + Math.min(30, vh * 0.03));
    var R = { x: m, y: top, w: vw - m * 2, h: Math.max(200, vh - top - m) };
    var slots = $$(".arch-win").map(function (el) {
      var r = el.getBoundingClientRect();
      return { x: r.left - hr.left, y: r.top - hr.top, w: r.width, h: r.height };
    });
    geoCache = { R: R, slots: slots, sw: R.w / 4, rad: Math.round(Math.min(R.h * 0.46, R.w * 0.2)) };
    return geoCache;
  }

  /* ---------------- the sky: one sun + one background colour ----------------
     A smoothed scroll value (same 0.9 s scrub as the hero) drives:
     html background (tones from [data-sky] sections), the sun (transform + opacity),
     the "set" disc that warms the sun at the end, and the sun dot in the header logo. */
  var sky = null;
  if (!hasGSAP || reduce) root.classList.remove("sky-on");
  if (hasGSAP && !reduce) {
    root.classList.add("sky-on");
    sky = (function () {
      var sunEl = $(".sky-sun"), setEl = $(".sky-sun__disc--set");
      var dot = $(".site-header .brand__sun");
      var heroEl = $(".hero");
      var K = [], T = [], maxS = 1;
      var last = { c: "", tr: "", o: "", set: "", dot: "" };
      function hexRgb(h) { h = h.replace("#", ""); return [0, 2, 4].map(function (i) { return parseInt(h.slice(i, i + 2), 16); }); }
      function absTop(el) { return el.getBoundingClientRect().top + (window.pageYOffset || 0); }
      function clamp01(v) { return v < 0 ? 0 : v > 1 ? 1 : v; }
      function smooth(t) { return t * t * (3 - 2 * t); }
      function lerp(a, b, t) { return a + (b - a) * t; }
      function seg(arr, s) {
        var i = 0;
        while (i < arr.length - 2 && s >= arr[i + 1].s) i++;
        var a = arr[i], b = arr[i + 1] || a;
        return [a, b, b.s > a.s ? clamp01((s - a.s) / (b.s - a.s)) : 1];
      }
      function build() {
        var vw = document.documentElement.clientWidth, vh = window.innerHeight;
        maxS = Math.max(1, ScrollTrigger.maxScroll(window));
        var desk = window.matchMedia("(min-width: 900px)").matches;
        var r = sunEl.offsetWidth / 2;
        var cap = function (v) { return Math.max(0, Math.min(maxS, v)); };

        /* background tones: each section's tone is reached when its top is mid-screen */
        T = [{ s: 0, c: hexRgb("#F7EEE2") }];
        $$("[data-sky]").forEach(function (el) {
          var c = el.style.getPropertyValue("--tone").trim();
          if (!c || el === heroEl) return;
          T.push({ s: cap(absTop(el) - vh * 0.5), c: hexRgb(c) });
        });
        T.push({ s: maxS, c: hexRgb("#E7B9A0") });
        T.sort(function (a, b) { return a.s - b.s; });

        /* sun path */
        var heroTop = heroEl.getBoundingClientRect().top;
        var horizon = $(".hero__foot").getBoundingClientRect().top - heroTop;
        var archR = $(".hero__arches").getBoundingClientRect();
        K = [];
        if (desk && heroST) {
          var g = heroGeo();
          var pe = heroST.end;
          /* sunrise: low behind the four windows, the ground hides its lower half */
          K.push({ s: 0, x: vw / 2, y: horizon - r * 0.12, sc: 1, o: 1, set: 0, dot: 7 });
          /* risen: behind the name, backlighting the merged photo */
          K.push({ s: pe, x: vw / 2, y: g.R.y + r * 0.1, sc: 1, o: 1, set: 0, dot: 0 });
          K.push({ s: pe + vh * 0.6, x: vw * 0.64, y: vh * 0.3, sc: 0.9, o: 0.42, set: 0, dot: -2 });
        } else {
          /* phones/tablets: smaller, softer, sitting behind the arch windows */
          /* never below the horizon line: the hero text stays on plain cream */
          var mid = Math.min(archR.top - heroTop + archR.height * 0.47, horizon - r * 1.02);
          var aTop = absTop($("#about"));
          K.push({ s: 0, x: vw / 2, y: mid, sc: 1, o: 0.8, set: 0, dot: 7 });
          K.push({ s: cap(Math.max(1, aTop - vh * 0.6)), x: vw / 2, y: vh * 0.3, sc: 0.94, o: 0.5, set: 0, dot: 0 });
          K.push({ s: cap(aTop + vh * 0.2), x: vw * 0.66, y: vh * 0.22, sc: 0.9, o: 0.32, set: 0, dot: -2 });
        }
        var svc = absTop($("#services")), ct = absTop($("#contact"));
        /* drifting across and up, behind the text, very soft */
        K.push({ s: cap(svc - vh), x: vw * (desk ? 0.84 : 0.72), y: vh * 0.14, sc: 0.84, o: desk ? 0.4 : 0.3, set: 0, dot: -4 });
        /* sinking toward the horizon, warming */
        K.push({ s: cap(svc - vh * 0.15), x: vw * (desk ? 0.8 : 0.7), y: vh * 0.2, sc: 0.86, o: desk ? 0.44 : 0.32, set: 0.05, dot: -3 });
        K.push({ s: cap(ct - vh * 0.3), x: vw * 0.6, y: vh * 0.4, sc: 0.94, o: desk ? 0.52 : 0.4, set: 0.3, dot: 2 });
        /* sunset: centre exactly on the footer horizon at the very bottom of the page */
        K.push({ s: maxS, x: vw / 2, y: absTop($(".footer__ground")) - maxS, sc: 1, o: 1, set: 1, dot: 7, late: true });
        for (var i = 1; i < K.length; i++) {
          if (K[i].s <= K[i - 1].s) K[i].s = K[i - 1].s + 1;
        }
        for (var j = K.length - 2; j >= 0; j--) {
          if (K[j].s >= K[j + 1].s) K[j].s = K[j + 1].s - 1;
        }
        last.c = last.tr = last.o = last.set = last.dot = "";
      }
      function paint(s) {
        if (!K.length) return;
        var q = seg(T, s), a = q[0], b = q[1], e = smooth(q[2]);
        var c = "rgb(" + [0, 1, 2].map(function (k) { return Math.round(lerp(a.c[k], b.c[k], e)); }).join(",") + ")";
        if (c !== last.c) {
          last.c = c;
          root.style.backgroundColor = c;
          if (header) header.style.setProperty("--sky", c);
        }
        q = seg(K, s); a = q[0]; b = q[1];
        var t = q[2];
        e = smooth(t);
        /* in the last stretch the light only deepens once the footer is in view */
        var el = b.late ? t * t * t : e;
        var tr = "translate3d(" + lerp(a.x, b.x, e).toFixed(1) + "px," + lerp(a.y, b.y, e).toFixed(1) + "px,0) scale(" + lerp(a.sc, b.sc, e).toFixed(4) + ")";
        if (tr !== last.tr) { last.tr = tr; sunEl.style.transform = tr; }
        var o = lerp(a.o, b.o, el).toFixed(3);
        if (o !== last.o) { last.o = o; sunEl.style.opacity = o; }
        var st = lerp(a.set, b.set, el).toFixed(3);
        if (st !== last.set && setEl) { last.set = st; setEl.style.opacity = st; }
        var d = lerp(a.dot, b.dot, e).toFixed(2);
        if (d !== last.dot && dot) { last.dot = d; dot.setAttribute("transform", "translate(0 " + d + ")"); }
      }
      return { build: build, paint: paint };
    })();

    ScrollTrigger.addEventListener("refreshInit", function () { geoCache = null; });
    ScrollTrigger.addEventListener("refresh", function () {
      geoCache = null;
      sky.build();
      sky.paint(window.pageYOffset || 0);
      setScrolled();
    });
    var skyProxy = { p: 0 };
    var skyTween = gsap.to(skyProxy, {
      p: 1, ease: "none",
      /* refreshed after the pinned sections so "max" includes their spacing */
      scrollTrigger: { start: 0, end: "max", scrub: 0.9, refreshPriority: -100 },
      onUpdate: function () {
        var st = skyTween && skyTween.scrollTrigger;
        if (st) sky.paint(skyProxy.p * (st.end - st.start));
      }
    });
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

      /* 1 · Hero: four arch windows merge into one wide photo while the sun rises behind */
      var hero = $(".hero");
      var frames = $$(".arch-win__frame");
      var owns = $$(".arch-win__own");
      var merges = $$(".arch-win__merge");
      var ground = $(".hero__ground");
      var overlay = $(".hero__overlay");
      var w1 = $(".hero__w--1");
      var w2 = $(".hero__w--2");
      if (hero && frames.length === 4) {
        if (c.desktop) {
          var G = heroGeo;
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
          heroST = heroTl.scrollTrigger;
          frames.forEach(function (fr, i) {
            var lastOne = i === frames.length - 1;
            heroTl.fromTo(fr, {
              x: 0, y: 0,
              width: function () { return G().slots[i].w; },
              height: function () { return G().slots[i].h; },
              borderTopLeftRadius: function () { return G().slots[i].w / 2; },
              borderTopRightRadius: function () { return G().slots[i].w / 2; },
              borderBottomLeftRadius: 0, borderBottomRightRadius: 0
            }, {
              x: function () { return G().R.x + i * G().sw - G().slots[i].x; },
              y: function () { return G().R.y - G().slots[i].y; },
              width: function () { return G().sw + (lastOne ? 0 : 1); },
              height: function () { return G().R.h; },
              borderTopLeftRadius: function () { return i === 0 ? G().rad : 0; },
              borderTopRightRadius: function () { return lastOne ? G().rad : 0; },
              borderBottomLeftRadius: i === 0 ? 14 : 0,
              borderBottomRightRadius: lastOne ? 14 : 0,
              ease: "power2.inOut", duration: 1
            }, 0);
            /* the wide photo stays put at R while each window slides over it,
               so the four openings always show parts of the same picture */
            heroTl.fromTo(merges[i], {
              width: function () { return G().R.w; },
              height: function () { return G().R.h; },
              x: function () { return G().R.x - G().slots[i].x; },
              y: function () { return G().R.y - G().slots[i].y; }
            }, {
              width: function () { return G().R.w; },
              height: function () { return G().R.h; },
              x: function () { return -i * G().sw; },
              y: 0,
              ease: "power2.inOut", duration: 1
            }, 0);
            /* one wipe line, at the same height in all four windows, reveals the wide photo */
            heroTl.fromTo(merges[i], { opacity: 1, clipPath: "inset(100% 0% 0% 0%)" }, { opacity: 1, clipPath: "inset(0% 0% 0% 0%)", duration: 0.4, ease: "power2.inOut" }, 0.38);
          });
          heroTl
            .fromTo(owns, { scale: 1.14 }, { scale: 1, duration: 1, ease: "power1.out" }, 0)
            .to([".hero__meta", ".hero__foot-in"], { opacity: 0, y: -14, duration: 0.28 }, 0)
            .to(ground, { opacity: 0, duration: 0.14 }, 0.8)
            .fromTo(overlay, {
              opacity: 0, y: 30,
              left: function () { return G().R.x; }, top: function () { return G().R.y; },
              width: function () { return G().R.w; }, height: function () { return G().R.h; }
            }, {
              opacity: 1, y: 0,
              left: function () { return G().R.x; }, top: function () { return G().R.y; },
              width: function () { return G().R.w; }, height: function () { return G().R.h; },
              duration: 0.22, ease: "power2.out"
            }, 0.8)
            .to({}, { duration: 0.12 });
        } else {
          gsap.to(w1, { xPercent: -12, ease: "none", scrollTrigger: { trigger: hero, start: "top top", end: "bottom top", scrub: true } });
          gsap.to(w2, { xPercent: 12, ease: "none", scrollTrigger: { trigger: hero, start: "top top", end: "bottom top", scrub: true } });
          gsap.fromTo(owns, { scale: 1.12 }, { scale: 1, ease: "none", scrollTrigger: { trigger: ".hero__arches", start: "top bottom", end: "bottom top", scrub: true } });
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
        heroST = null;
        geoCache = null;
      };
    });

    if (sky) { sky.build(); sky.paint(window.pageYOffset || 0); }
    var refresh = function () { ScrollTrigger.refresh(); };
    /* any later change of the page height (images, feed, accordion) re-measures the sky */
    if ("ResizeObserver" in window) {
      var lastH = 0, roT;
      ScrollTrigger.addEventListener("refresh", function () { lastH = document.documentElement.scrollHeight; });
      new ResizeObserver(function () {
        var h = document.documentElement.scrollHeight;
        if (Math.abs(h - lastH) < 3) return;
        clearTimeout(roT);
        roT = setTimeout(refresh, 250);
      }).observe(document.body);
    }
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(refresh);
    window.addEventListener("load", refresh);
  } else {
    $$("[data-reveal]").forEach(function (el) { el.classList.add("is-in"); });
  }

  /* ---------------- start the hero intro ---------------- */
  var ready = function () { root.classList.add("is-ready"); };
  requestAnimationFrame(function () { requestAnimationFrame(ready); });
  setTimeout(ready, 120); // background tabs pause rAF
  window.__bpV1 = true;
})();
