/* by Pricope · R2 1B "Journal · Masthead" — interactions.
   Lenis smooth scroll + GSAP ScrollTrigger inside gsap.matchMedia, so scrubbed and
   pinned effects only run with motion allowed (pinned ones on desktop only).
   - cover masthead fits the content width and condenses into the header on scroll
   - the seal rotates slowly with the scroll
   - contents page: a small photo follows the cursor (desktop, fine pointer)
   - masked line reveals for headings, slow clip-path image reveals, reading highlight */
(function () {
  "use strict";

  var root = document.documentElement;
  var BP = window.BP || {};
  var EMAIL = BP.email || "hello@bypricope.com";
  var reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var hasGSAP = !!(window.gsap && window.ScrollTrigger);
  var finePointer = window.matchMedia("(hover: hover) and (pointer: fine)").matches;

  function $(s, c) { return (c || document).querySelector(s); }
  function $$(s, c) { return Array.prototype.slice.call((c || document).querySelectorAll(s)); }

  var header = $("#site-header");
  function headerH() { return header ? header.offsetHeight : 72; }

  if (!hasGSAP || reduce) root.classList.remove("mast-fx");
  if (hasGSAP) {
    gsap.registerPlugin(ScrollTrigger);
    ScrollTrigger.config({ ignoreMobileResize: true });
  }

  /* ---------------- fit the masthead words to the content width ---------------- */
  var stage = $(".cover__stage");
  var mast = $(".mast");
  var mastIn = $(".mast__in");
  var mastW = $(".mast__w");
  var footMast = $(".footer__mast");
  var footW = $(".footer__mast-w");
  function fitOne(box, word, host, prop) {
    if (!box || !word || !host) return;
    var target = box.clientWidth;
    if (!target) return;
    for (var k = 0; k < 2; k++) {
      var w = word.offsetWidth;
      var fs = parseFloat(getComputedStyle(word).fontSize);
      if (!w || !fs) return;
      host.style.setProperty(prop, (fs * target / w).toFixed(2) + "px");
    }
  }
  function fitAll() {
    fitOne(mast, mastIn, stage, "--mast-fs");
    fitOne(footMast, footW, footMast, "--foot-fs");
  }
  fitAll();
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(function () { fitAll(); syncInv(); if (hasGSAP) ScrollTrigger.refresh(); });
  var fitTimer;
  window.addEventListener("resize", function () {
    clearTimeout(fitTimer);
    fitTimer = setTimeout(function () { fitAll(); syncInv(); }, 60);
  });

  /* the paper-coloured copy of the masthead shows only where it lies over the cover photo */
  var inv = $(".mast__w--inv");
  var frame = $(".cover__frame");
  function syncInv() {
    if (!inv || !frame || !mastIn) return;
    var r = mastIn.getBoundingClientRect();
    var f = frame.getBoundingClientRect();
    var s = r.width / (mastIn.offsetWidth || 1);
    if (!s || !isFinite(s)) return;
    var t = Math.max(0, (f.top - r.top) / s);
    var l = Math.max(0, (f.left - r.left) / s);
    var rr = Math.max(0, (r.right - f.right) / s);
    var b = Math.max(0, (r.bottom - f.bottom) / s);
    inv.style.clipPath = "inset(" + t.toFixed(1) + "px " + rr.toFixed(1) + "px " + b.toFixed(1) + "px " + l.toFixed(1) + "px)";
  }
  syncInv();
  window.addEventListener("load", syncInv);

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

  function setScrolled() {
    if (!header) return;
    header.classList.toggle("is-scrolled", (window.scrollY || 0) > 8);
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
    window.matchMedia("(min-width: 1240px)").addEventListener("change", function (e) {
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
  function tile(p, i) {
    var type = p.type === "photo" ? "Photo" : "Reel";
    var date = shortDate(p.date);
    return '<li class="feed__item" data-reveal>' +
      '<a class="feed__tile" href="' + esc(p.url) + '" target="_blank" rel="noopener" aria-label="' + esc(type + ": " + p.label + (date ? ", " + date : "") + " (opens Instagram in a new tab)") + '">' +
      '<span class="feed__media"><img src="' + esc(p.src) + '" alt="" width="360" height="640" loading="lazy" decoding="async">' +
      '<span class="feed__type">' + (p.type === "photo" ? ICON_PHOTO : ICON_REEL) + type + "</span></span>" +
      '<span class="feed__meta"><span>No. ' + (i < 9 ? "0" : "") + (i + 1) + " · " + esc(date) + '</span><span class="feed__open">' + ICON_EXT + "</span></span>" +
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
      if (reduce || !hasGSAP) tiles.forEach(function (t) { t.classList.add("is-in"); });
      else observeReveal(tiles);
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

  /* ---------------- contents: a photo follows the cursor ---------------- */
  var toc = $("[data-toc]");
  var thumb = $(".toc-thumb");
  if (toc && thumb && finePointer && !reduce && hasGSAP) {
    var timg = $("img", thumb);
    var wide = window.matchMedia("(min-width: 900px)");
    var tx = gsap.quickTo(thumb, "x", { duration: 0.6, ease: "power3" });
    var ty = gsap.quickTo(thumb, "y", { duration: 0.6, ease: "power3" });
    var curLink = null, placed = false, px = 0, py = 0, preloaded = false;
    var preload = function () {
      if (preloaded) return; preloaded = true;
      $$(".toc__a", toc).forEach(function (a) { var im = new Image(); im.src = a.getAttribute("data-thumb"); });
    };
    var setLink = function (a) {
      if (a === curLink) return;
      curLink = a;
      if (a) {
        var src = a.getAttribute("data-thumb");
        if (timg.getAttribute("src") !== src) timg.setAttribute("src", src);
        thumb.classList.add("is-on");
      } else thumb.classList.remove("is-on");
    };
    var place = function (x, y) {
      var w = thumb.offsetWidth, h = thumb.offsetHeight;
      var nx = x + 36;
      if (nx + w > window.innerWidth - 16) nx = x - 36 - w;
      var ny = Math.max(headerH() + 8, Math.min(window.innerHeight - h - 16, y - h * 0.55));
      if (!placed) { gsap.set(thumb, { x: nx, y: ny }); placed = true; }
      tx(nx); ty(ny);
    };
    toc.addEventListener("pointerenter", preload);
    toc.addEventListener("pointermove", function (e) {
      if (e.pointerType !== "mouse" || !wide.matches) return;
      px = e.clientX; py = e.clientY;
      place(px, py);
      setLink(e.target.closest ? e.target.closest(".toc__a") : null);
    });
    toc.addEventListener("pointerleave", function () { setLink(null); });
    window.addEventListener("scroll", function () {
      if (!curLink) return;
      var el = document.elementFromPoint(px, py);
      var a = el && el.closest ? el.closest(".toc__a") : null;
      setLink(a && toc.contains(a) ? a : null);
    }, { passive: true });
    if ("IntersectionObserver" in window) {
      var pio = new IntersectionObserver(function (en) { if (en[0].isIntersecting) { preload(); pio.disconnect(); } }, { rootMargin: "400px 0px" });
      pio.observe(toc);
    }
  }

  /* ---------------- masked line reveal: split headings into words ---------------- */
  function splitMask(el) {
    var walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT, null);
    var nodes = [];
    while (walker.nextNode()) nodes.push(walker.currentNode);
    nodes.forEach(function (node) {
      if (node.parentNode.closest && node.parentNode.closest(".sr")) return;
      var parts = node.nodeValue.split(/(\s+)/);
      var frag = document.createDocumentFragment();
      parts.forEach(function (part) {
        if (!part) return;
        if (/^\s+$/.test(part)) { frag.appendChild(document.createTextNode(part)); return; }
        var o = document.createElement("span"); o.className = "lw";
        var n = document.createElement("span"); n.className = "lw__i"; n.textContent = part;
        o.appendChild(n); frag.appendChild(o);
      });
      node.parentNode.replaceChild(frag, node);
    });
    el.classList.add("is-split");
  }
  function lineIndex(el) {
    var top = null, li = -1, last = -1e9;
    $$(".lw", el).forEach(function (w) {
      var t = w.offsetTop;
      if (top === null || Math.abs(t - last) > 4) { li++; last = t; top = t; }
      w.firstChild.style.setProperty("--li", li);
    });
  }
  var splitEls = $$("[data-split]");
  if (!reduce && hasGSAP) splitEls.forEach(splitMask);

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
          if (!el.style.getPropertyValue("--d")) el.style.setProperty("--d", (Math.min(i, 8) * 0.07).toFixed(2) + "s");
          if (el.classList.contains("is-split")) lineIndex(el);
          el.classList.add("is-in");
          revealIO.unobserve(el);
        });
      }, { rootMargin: "0px 0px -8% 0px", threshold: 0.01 });
    }
    els.forEach(function (el) { revealIO.observe(el); });
  }
  if (hasGSAP) observeReveal($$("[data-reveal], [data-img], [data-split]"));
  else $$("[data-reveal], [data-img], [data-split]").forEach(function (el) { el.classList.add("is-in"); });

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
    var readBoxes = $$("[data-read]");
    var readWords = reduce ? [] : readBoxes.map(splitWords);
    var brand = $(".brand");
    var brandWord = $(".brand__word");
    var mastBg = $(".mast-bg");

    var mm = gsap.matchMedia();
    mm.add({
      desktop: "(min-width: 900px)",
      mobile: "(max-width: 899.98px)",
      motion: "(prefers-reduced-motion: no-preference)"
    }, function (ctx) {
      var c = ctx.conditions;
      if (!c.motion) return;

      /* 1 · Cover masthead condenses into the header (scrubbed) */
      var dist = function () { return Math.round(window.innerHeight * 0.62); };
      var geo = function () {
        var m = mast.getBoundingClientRect();
        var w = mastIn.offsetWidth, h = mastIn.offsetHeight;
        var b = brandWord.getBoundingClientRect();
        var s = b.width / (w || 1);
        var docTop = m.top + (window.scrollY || 0) + mastIn.offsetTop;
        var left = m.left + mastIn.offsetLeft;
        var targetTop = b.top + b.height / 2 - (h * s) / 2;
        return {
          x: (b.left + b.width / 2) - (left + w / 2),
          y: targetTop - (docTop - dist()),
          s: s
        };
      };
      var syncBg = function () {
        syncInv();
        if (!mastBg) return;
        var r = mastIn.getBoundingClientRect();
        mastBg.style.height = Math.max(headerH(), Math.round(r.bottom + Math.min(22, r.height * 0.14))) + "px";
      };
      if (mast && mastIn && brandWord) {
        root.classList.add("mast-fx");
        var mtl = gsap.timeline({
          defaults: { ease: "none" },
          onUpdate: syncBg,
          scrollTrigger: {
            start: 0,
            end: function () { return dist(); },
            scrub: 0.5,
            invalidateOnRefresh: true,
            onRefresh: syncBg
          }
        });
        mtl
          .fromTo(mastIn, { x: 0, y: 0 }, { x: function () { return geo().x; }, y: function () { return geo().y; }, duration: 1 }, 0)
          .fromTo(mastIn, { scale: 1 }, { scale: function () { return geo().s; }, duration: 1, ease: "power2.out" }, 0)
          .fromTo(mastBg, { opacity: 0 }, { opacity: 1, duration: 0.07 }, 0.01)
          .fromTo(inv, { opacity: 1 }, { opacity: 0, duration: 0.07 }, 0.01)
          .fromTo(brand, { opacity: 0 }, { opacity: 1, duration: 0.1 }, 0.9)
          .fromTo(mastIn, { opacity: 1 }, { opacity: 0, duration: 0.06 }, 0.94);
      }

      /* 2 · The seals turn slowly as the page scrolls */
      var coverSpin = $(".seal--cover .seal__spin");
      if (coverSpin) {
        gsap.fromTo(coverSpin, { rotation: 0 }, { rotation: 240, svgOrigin: "60 60", ease: "none",
          scrollTrigger: { start: 0, end: function () { return Math.round(window.innerHeight * 1.4); }, scrub: 0.8 } });
      }
      $$(".seal--svc .seal__spin, .seal--foot .seal__spin").forEach(function (g) {
        gsap.fromTo(g, { rotation: -60 }, { rotation: 120, svgOrigin: "60 60", ease: "none",
          scrollTrigger: { trigger: g.closest("section, footer"), start: "top bottom", end: "bottom top", scrub: 0.8 } });
      });

      /* 3 · Reading highlight on the about columns */
      readWords.forEach(function (words, i) {
        if (!words.length) return;
        gsap.fromTo(words, { opacity: 0.22 }, {
          opacity: 1, ease: "none", stagger: 0.06,
          scrollTrigger: { trigger: readBoxes[i], start: "top 80%", end: "bottom 50%", scrub: 0.4 }
        });
      });

      /* 4 · Photo essay: horizontal pinned scroll (desktop only) */
      var pillars = $(".pillars");
      var track = $(".pillars__track");
      if (c.desktop && pillars && track) {
        pillars.classList.add("is-horizontal");
        var pin = $(".pillars__pin");
        var pBar = $(".pillars__bar");
        var pCur = $(".pillars__cur");
        var cards = $$(".pillar", track);
        var span = function () { return Math.max(0, track.scrollWidth - window.innerWidth); };
        gsap.to(track, {
          x: function () { return -span(); },
          ease: "none",
          scrollTrigger: {
            trigger: pin,
            start: "top top",
            end: function () { return "+=" + span(); },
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

      return function () {
        if (pillars) pillars.classList.remove("is-horizontal");
        if (mastBg) mastBg.style.height = "";
        root.classList.remove("mast-fx");
      };
    });

    var refresh = function () { ScrollTrigger.refresh(); };
    window.addEventListener("load", refresh);
  }

  /* ---------------- start the cover intro ---------------- */
  var ready = function () { root.classList.add("is-ready"); };
  requestAnimationFrame(function () { requestAnimationFrame(ready); });
  setTimeout(ready, 120); // background tabs pause rAF
  window.__bpV1 = true;
})();
