/* by Pricope · 3C "Sunday Table · Family Planner" — interactions.
   Content is static HTML (copy from shared/content.js). JS adds: Lenis smooth scroll,
   sheets that stack on scroll (desktop), checkboxes that tick once in view, reveals,
   the hero intro, the live Instagram photo strip, the header sun pulse, FAQ, copy + mailto form. */
(function () {
  "use strict";
  window.__v3ready = true;

  var html = document.documentElement;
  var reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var hasGsap = !!(window.gsap && window.ScrollTrigger);
  var motion = hasGsap && !reduce;
  if (!motion) html.classList.add("no-anim");

  var BP = window.BP || {};
  var EMAIL = BP.email || "hello@bypricope.com";
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var clamp = function (v, a, b) { return Math.min(b, Math.max(a, v)); };
  var smooth = function (a, b, x) { var t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
  var esc = function (s) { return String(s).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); };

  var lenis = null;
  var head = $("#site-head");

  /* ---------- smooth scroll (Lenis wired to ScrollTrigger) ---------- */
  function initLenis() {
    if (!motion || !window.Lenis) return;
    gsap.registerPlugin(ScrollTrigger);
    lenis = new window.Lenis({ lerp: 0.11, smoothWheel: true });
    lenis.on("scroll", ScrollTrigger.update);
    gsap.ticker.add(function (t) { lenis.raf(t * 1000); });
    gsap.ticker.lagSmoothing(0);
  }

  /* ---------- the stack: sheets slide up over each other (desktop) ---------- */
  var GAP = 34;                       // space between header and a stuck sheet (room for the stacked edges)
  var stackMQ = window.matchMedia("(min-width: 1024px) and (min-height: 620px)");
  var stackSheets = $$(".stack > .sheet");
  var stickSheets = stackSheets.filter(function (s) { return !s.classList.contains("sheet-last"); });
  var stackOn = false;
  var navMap = [];

  function stackTop() { return head.getBoundingClientRect().bottom + GAP; }

  // flow position of an element, ignoring sticky offsets and stack transforms
  function flowY(el) {
    html.classList.add("measuring");
    var y = el.getBoundingClientRect().top + window.scrollY;
    html.classList.remove("measuring");
    return y;
  }

  function computeSticks() {
    if (!stackOn) return;
    var vh = window.innerHeight, t = Math.round(stackTop());
    stickSheets.forEach(function (s) {
      // a sheet taller than the screen sticks with its bottom edge on screen, so all of it can be read
      var top = Math.round(Math.min(t, vh - s.offsetHeight - 24));
      s.style.top = top + "px";
    });
  }

  function setStack(on) {
    stackOn = on;
    html.classList.toggle("stack-on", on);
    if (on) computeSticks();
    else stackSheets.forEach(function (s) {
      s.style.top = ""; s.style.removeProperty("--d"); s.style.removeProperty("--fade");
      s.classList.remove("is-covered"); s._d = 0;
    });
    update();
  }

  var ticking = false;
  function requestUpdate() { if (!ticking) { ticking = true; requestAnimationFrame(update); } }

  function update() {
    ticking = false;
    var vh = window.innerHeight;
    if (stackOn) {
      var t = stackTop();
      var tops = stackSheets.map(function (s) { return s.getBoundingClientRect().top; });
      var acc = 0;
      for (var i = stackSheets.length - 1; i >= 0; i--) {
        var s = stackSheets[i];
        var d = Math.min(acc, 3);
        if (Math.abs((s._d || 0) - d) > 0.001 || s._d === undefined) {
          s._d = d;
          s.style.setProperty("--d", d.toFixed(3));
          s.style.setProperty("--fade", (1 - smooth(0.82, 1, d)).toFixed(3));
          s.classList.toggle("is-covered", d > 0.98);
        }
        // how far this sheet has slid over the one before it (0 = just entering, 1 = in place)
        acc += clamp((vh - tops[i]) / Math.max(1, vh - t), 0, 1);
      }
    }
    // current nav link
    var cur = null;
    for (var k = 0; k < navMap.length; k++) {
      if (navMap[k].sec.getBoundingClientRect().top <= vh * 0.42) cur = navMap[k];
    }
    navMap.forEach(function (n) { n.a.classList.toggle("is-current", n === cur); });
  }

  function initStack() {
    $$(".nav-list a").forEach(function (a) {
      var sec = document.querySelector(a.getAttribute("href"));
      if (sec) navMap.push({ a: a, sec: sec });
    });
    var apply = function () { setStack(!reduce && stackMQ.matches); };
    apply();
    if (stackMQ.addEventListener) stackMQ.addEventListener("change", apply);
    window.addEventListener("scroll", requestUpdate, { passive: true });
    window.addEventListener("resize", function () { computeSticks(); requestUpdate(); });
    if ("ResizeObserver" in window) {
      var pending = false;
      var ro = new ResizeObserver(function () {
        if (pending) return; pending = true;
        requestAnimationFrame(function () { pending = false; computeSticks(); update(); });
      });
      stackSheets.forEach(function (s) { ro.observe(s); });
    }
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(function () { computeSticks(); update(); });
    window.addEventListener("load", function () { computeSticks(); update(); });

    // keyboard: if focus lands in a sheet that is covered by the next one, bring it back into view
    document.addEventListener("focusin", function (e) {
      if (!stackOn || navFocus || !e.target.closest) return;
      var s = e.target.closest(".stack > .sheet");
      if (!s || !(s._d > 0.05)) return;
      var y = flowY(e.target) - window.innerHeight * 0.25;
      var next = s.nextElementSibling;
      if (next) y = Math.min(y, flowY(next) - window.innerHeight + 8);
      scrollToY(y, true);
    });
  }

  var navFocus = false; // true while an anchor click moves focus (the anchor scroll already handles position)
  function scrollToY(y, instant) {
    y = Math.max(0, Math.round(y));
    if (lenis) lenis.scrollTo(y, instant ? { immediate: true } : { duration: 1.2 });
    else window.scrollTo({ top: y, behavior: (reduce || instant) ? "auto" : "smooth" });
  }

  /* ---------- header + mobile menu + anchors ---------- */
  var menuBtn = $(".menu-btn");
  var menu = $("#mobile-menu");
  function menuOpen() { return menuBtn && menuBtn.getAttribute("aria-expanded") === "true"; }
  function setMenu(open) {
    if (!menuBtn || !menu) return;
    menuBtn.setAttribute("aria-expanded", String(open));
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
      var wide = window.matchMedia("(min-width: 961px)");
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
        var y = 0;
        if (!toTop) {
          var offset = stackOn ? stackTop() : (head.getBoundingClientRect().height + 14);
          y = flowY(target) - offset;
        }
        scrollToY(y);
        if (history.replaceState) history.replaceState(null, "", toTop ? location.pathname : id);
        var focusEl = id === "#main" ? $("#main") : target;
        if (!/^(A|BUTTON|INPUT|SELECT|TEXTAREA)$/.test(focusEl.tagName) && !focusEl.hasAttribute("tabindex")) focusEl.setAttribute("tabindex", "-1");
        navFocus = true;
        focusEl.focus({ preventScroll: true });
        navFocus = false;
      });
    });
  }

  /* ---------- checkboxes tick once in view + soft reveals ---------- */
  function initTicks() {
    var groups = $$("[data-ticks]");
    groups.forEach(function (g) {
      $$(".cb", g).forEach(function (cb, i) { cb.style.setProperty("--i", Math.min(i, 8)); });
    });
    if (!motion || !("IntersectionObserver" in window)) { groups.forEach(function (g) { g.classList.add("is-ticked"); }); return; }
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (!en.isIntersecting) return;
        en.target.classList.add("is-ticked");
        io.unobserve(en.target);
      });
    }, { rootMargin: "0px 0px -16% 0px", threshold: 0.15 });
    groups.forEach(function (g) { io.observe(g); });
  }

  function reveal(els, step) {
    els.forEach(function (el, i) {
      if (el.classList.contains("is-in")) return;
      el.style.transitionDelay = (i * (step || 80)) + "ms";
      el.classList.add("is-in");
      setTimeout(function () { el.style.transitionDelay = ""; }, 1100 + i * (step || 80));
    });
  }

  function initReveals() {
    var els = $$("[data-reveal]");
    if (!motion || !("IntersectionObserver" in window)) { els.forEach(function (el) { el.classList.add("is-in"); }); return; }
    var io = new IntersectionObserver(function (entries) {
      var batch = entries.filter(function (en) { return en.isIntersecting; }).map(function (en) { return en.target; });
      batch.forEach(function (el) { io.unobserve(el); });
      reveal(batch.slice(0, 8), 75);
      batch.slice(8).forEach(function (el) { el.classList.add("is-in"); });
    }, { rootMargin: "0px 0px -8% 0px", threshold: 0.01 });
    els.forEach(function (el) { io.observe(el); });
  }

  /* ---------- hero intro ---------- */
  function initIntro() {
    if (!motion) return;
    var tl = gsap.timeline({ defaults: { ease: "power3.out" }, delay: 0.1 });
    tl.fromTo(".display .ln > span", { yPercent: 108, y: 0 }, { yPercent: 0, y: 0, duration: 1.1, stagger: 0.12, ease: "power4.out" }, 0)
      .fromTo(".cover-mark .cm-p", { strokeDashoffset: 1 }, { strokeDashoffset: 0, duration: 1.3, ease: "power2.inOut" }, 0)
      .fromTo(".cover-mark .cm-base", { strokeDashoffset: 1 }, { strokeDashoffset: 0, duration: 0.6, ease: "power2.out" }, 0.85)
      .fromTo(".cover-mark .mark-sun", { opacity: 0, scale: 0.2, transformOrigin: "50% 50%" }, { opacity: 1, scale: 1, duration: 0.8, ease: "back.out(2.2)" }, 1.0)
      .fromTo(".cover-photo .frame-img", { clipPath: "inset(0% 0% 100% 0%)" }, { clipPath: "inset(0% 0% 0% 0%)", duration: 1.25, ease: "power3.inOut" }, 0.15)
      .fromTo(".cover-photo img", { scale: 1.08 }, { scale: 1, duration: 1.8, ease: "power3.out" }, 0.15)
      .add(function () { reveal($$("[data-hero-fade]"), 110); }, 0.35);
  }

  /* ---------- FAQ ---------- */
  function initFaq() {
    var list = $(".notes");
    if (list) list.classList.add("no-trans"); // close instantly so the layout is final before measuring
    $$(".faq-item").forEach(function (item, i) {
      var btn = $(".faq-q", item);
      var open = i === 0;
      item.classList.toggle("is-open", open);
      btn.setAttribute("aria-expanded", String(open));
      btn.addEventListener("click", function () {
        var now = btn.getAttribute("aria-expanded") !== "true";
        btn.setAttribute("aria-expanded", String(now));
        item.classList.toggle("is-open", now);
      });
    });
    if (list) { void list.offsetHeight; list.classList.remove("no-trans"); }
  }

  /* ---------- contact: copy + inquiry form (mailto) ---------- */
  function setTopic(t) {
    if (!t) return;
    $$('input[name="topic"]').forEach(function (r) { r.checked = (r.value === t); });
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
          status.textContent = ok ? "Copied to your clipboard." : "Select the address to copy it.";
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
        if (navigator.clipboard && window.isSecureContext) {
          navigator.clipboard.writeText(text).then(function () { done(true); }, fallback);
        } else fallback();
      });
    }

    var form = $("#letter");
    if (!form) return;
    form.addEventListener("submit", function (e) {
      e.preventDefault();
      form.classList.add("was-validated");
      if (!form.checkValidity()) { form.reportValidity(); return; }
      var v = function (n) { var el = form.elements[n]; return el && el.value != null ? String(el.value).trim() : ""; };
      var picked = $('input[name="topic"]:checked', form);
      var topic = picked ? picked.value : "Inquiry";
      var subject = topic + " · " + (v("brand") || v("name"));
      var body = [
        "Dear Cristina,", "", v("message"), "", "—",
        "Name: " + v("name"),
        "Brand: " + (v("brand") || "–"),
        "Email: " + v("email"),
        "Topic: " + topic
      ].join("\n");
      var href = "mailto:" + EMAIL + "?subject=" + encodeURIComponent(subject) + "&body=" + encodeURIComponent(body);
      $(".form-status", form).textContent = "Opening your email app… If nothing happens, write to " + EMAIL + ".";
      window.location.href = href;
    });
  }

  /* ---------- live data: photo strip + sun pulse ---------- */
  function shortDate(iso) {
    var d = new Date(String(iso).length <= 10 ? iso + "T12:00:00" : iso);
    if (isNaN(d)) return "";
    return d.toLocaleDateString("en-GB", { day: "numeric", month: "short" });
  }

  function pulseSun() {
    if (reduce) return;
    var logo = $(".site-head .logo");
    if (!logo) return;
    logo.classList.remove("sun-pulse");
    void logo.offsetWidth;
    logo.classList.add("sun-pulse");
    setTimeout(function () { logo.classList.remove("sun-pulse"); }, 1900);
  }

  function initLive() {
    if (!window.BPLive || !window.BPLive.ready) return;
    window.BPLive.ready.then(function (d) {
      // the sun in the header mark pulses once when the numbers arrive
      setTimeout(pulseSun, 600);

      var feed = $("[data-ig-feed]");
      var items = (d.latest || []).slice(0, 8);
      if (!feed || !items.length) return;
      feed.innerHTML = items.map(function (p, i) {
        var type = p.type === "reel" ? "Reel" : "Photo";
        var n = (i + 1 < 10 ? "0" : "") + (i + 1);
        return '<li class="pr"><a class="pr-card" href="' + esc(p.url) + '" target="_blank" rel="noopener">' +
          '<span class="pr-photo"><img src="' + esc(p.src) + '" alt="" width="360" height="640" loading="lazy" decoding="async"></span>' +
          '<span class="pr-cap"><span class="pr-meta">' + n + " · " + type + " · " + esc(shortDate(p.date)) + "</span>" +
          '<span class="pr-label">' + esc(p.label || "") + "</span></span>" +
          '<span class="sr-only"> (opens Instagram in a new tab)</span></a></li>';
      }).join("");
      // sticky sheets confuse ScrollTrigger's measurements, so the strip uses an IntersectionObserver
      if (motion && "IntersectionObserver" in window) {
        var cards = $$(".pr-card", feed);
        var box = feed.getBoundingClientRect();
        if (box.top > window.innerHeight * 0.9) {
          gsap.set(cards, { y: 26, opacity: 0 });
          var io = new IntersectionObserver(function (entries) {
            if (!entries.some(function (en) { return en.isIntersecting; })) return;
            io.disconnect();
            gsap.to(cards, { y: 0, opacity: 1, duration: 0.8, ease: "power3.out", stagger: 0.06, clearProps: "transform,opacity" });
          }, { rootMargin: "0px 0px -10% 0px" });
          io.observe(feed);
        }
      }
    });
  }

  /* ---------- boot ---------- */
  try {
    initLenis();
    initHeader();
    initStack();
    initTicks();
    initReveals();
    initFaq();
    initContact();
    initLive();
    initIntro();
  } catch (err) {
    html.classList.add("no-anim");
    if (window.console) console.error(err);
  }
})();
