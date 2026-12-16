/* by Pricope · V3 "Sunday Table" — interactions.
   Content is static HTML (copy from shared/content.js); JS only adds motion,
   the live Instagram feed, the polaroid drag, flip cards, FAQ, copy + mailto form. */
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
  var esc = function (s) { return String(s).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); };
  var finePointer = window.matchMedia("(hover: hover) and (pointer: fine)");

  var lenis = null;
  var head = $("#site-head");

  /* ---------- smooth scroll (Lenis wired to ScrollTrigger) ---------- */
  function initLenis() {
    if (!motion || !window.Lenis) return;
    lenis = new window.Lenis({ lerp: 0.11, smoothWheel: true });
    lenis.on("scroll", ScrollTrigger.update);
    gsap.ticker.add(function (t) { lenis.raf(t * 1000); });
    gsap.ticker.lagSmoothing(0);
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
        // html has scroll-padding-top for the sticky header; Lenis reads it itself
        var offset = toTop ? 0 : -(parseFloat(getComputedStyle(document.documentElement).scrollPaddingTop) || 0);
        if (lenis) {
          lenis.scrollTo(toTop ? 0 : target, { duration: 1.3 });
        } else {
          var y = toTop ? 0 : target.getBoundingClientRect().top + window.scrollY + offset;
          window.scrollTo({ top: y, behavior: reduce ? "auto" : "smooth" });
        }
        if (history.replaceState) history.replaceState(null, "", toTop ? location.pathname : id);
        var focusEl = id === "#main" ? $("#main") : target;
        if (!/^(A|BUTTON|INPUT|SELECT|TEXTAREA)$/.test(focusEl.tagName) && !focusEl.hasAttribute("tabindex")) focusEl.setAttribute("tabindex", "-1");
        focusEl.focus({ preventScroll: true });
      });
    });
  }

  /* ---------- polaroid pile (drag on desktop) ---------- */
  function initPile() {
    var pile = $("[data-pile]");
    if (!pile) return;
    var canDrag = window.matchMedia("(hover: hover) and (pointer: fine) and (min-width: 1024px)");
    var z = 20;
    $$(".polaroid", pile).forEach(function (p) {
      var drag = null;
      p.addEventListener("pointerdown", function (e) {
        if (!canDrag.matches || e.button !== 0) return;
        e.preventDefault();
        var pr = pile.getBoundingClientRect();
        var r = p.getBoundingClientRect();
        drag = {
          id: e.pointerId, sx: e.clientX, sy: e.clientY,
          x0: parseFloat(p.style.getPropertyValue("--x")) || 0,
          y0: parseFloat(p.style.getPropertyValue("--y")) || 0,
          minX: pr.left - r.left - r.width * 0.25, maxX: pr.right - r.right + r.width * 0.25,
          minY: pr.top - r.top - r.height * 0.15, maxY: pr.bottom - r.bottom + r.height * 0.15
        };
        try { p.setPointerCapture(e.pointerId); } catch (err) { /* noop */ }
        p.style.zIndex = String(++z);
        p.classList.add("is-dragging");
      });
      p.addEventListener("pointermove", function (e) {
        if (!drag || e.pointerId !== drag.id) return;
        var dx = clamp(e.clientX - drag.sx, drag.minX, drag.maxX);
        var dy = clamp(e.clientY - drag.sy, drag.minY, drag.maxY);
        p.style.setProperty("--x", (drag.x0 + dx).toFixed(1) + "px");
        p.style.setProperty("--y", (drag.y0 + dy).toFixed(1) + "px");
      });
      var end = function () {
        if (!drag) return;
        drag = null;
        p.classList.remove("is-dragging");
        // gentle settle: a fresh small tilt, sprung back in CSS (--r is a registered property)
        var tilt = (Math.random() * 9 - 4.5);
        if (Math.abs(tilt) < 1.2) tilt = tilt < 0 ? -1.8 : 1.8;
        p.style.setProperty("--r", tilt.toFixed(1) + "deg");
      };
      p.addEventListener("pointerup", end);
      p.addEventListener("pointercancel", end);
      p.addEventListener("lostpointercapture", end);
      p.addEventListener("dragstart", function (e) { e.preventDefault(); });
    });
    var reset = function (e) {
      if (e.matches) return;
      $$(".polaroid", pile).forEach(function (p) { ["--x", "--y", "--r"].forEach(function (k) { p.style.removeProperty(k); }); p.style.zIndex = ""; });
    };
    if (canDrag.addEventListener) canDrag.addEventListener("change", reset);
  }

  /* ---------- recipe cards (flip) ---------- */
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

  /* ---------- FAQ ---------- */
  var refreshTimer;
  function refreshSoon(ms) {
    if (!hasGsap) return;
    clearTimeout(refreshTimer);
    refreshTimer = setTimeout(function () { ScrollTrigger.refresh(); }, ms || 560);
  }
  function initFaq() {
    var list = $(".faq-list");
    if (list) list.classList.add("no-trans"); // close instantly so layout is final before ScrollTrigger measures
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

  /* ---------- contact: copy + letter (mailto) ---------- */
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
      var v = function (n) { var el = form.elements[n]; return el ? String(el.value || "").trim() : ""; };
      var subject = v("topic") + " · " + (v("brand") || v("name"));
      var body = [
        "Dear Cristina,", "", v("message"), "", "—",
        "Name: " + v("name"),
        "Brand: " + (v("brand") || "–"),
        "Email: " + v("email"),
        "Topic: " + v("topic")
      ].join("\n");
      var href = "mailto:" + EMAIL + "?subject=" + encodeURIComponent(subject) + "&body=" + encodeURIComponent(body);
      $(".letter-status", form).textContent = "Opening your email app… If nothing happens, write to " + EMAIL + ".";
      window.location.href = href;
    });
  }

  /* ---------- live data: plate + Instagram feed ---------- */
  var ICON = {
    reel: '<svg viewBox="0 0 16 16"><path d="M5.2 3.4v9.2l7.6-4.6z" fill="currentColor"/></svg>',
    photo: '<svg viewBox="0 0 16 16"><rect x="2.4" y="2.4" width="11.2" height="11.2" rx="2.6" fill="none" stroke="currentColor" stroke-width="1.6"/><circle cx="8" cy="8" r="2.4" fill="none" stroke="currentColor" stroke-width="1.6"/></svg>'
  };
  function shortDate(iso) {
    var d = new Date(String(iso).length <= 10 ? iso + "T12:00:00" : iso);
    if (isNaN(d)) return "";
    return d.toLocaleDateString("en-GB", { day: "numeric", month: "short" });
  }

  function initLive() {
    if (!window.BPLive || !window.BPLive.ready) return;
    window.BPLive.ready.then(function (d) {
      // gender plate
      var plate = $(".plate");
      var g = (d.audience && d.audience.gender) || [];
      var women = g.filter(function (x) { return x.label === "Women"; })[0];
      var men = g.filter(function (x) { return x.label === "Men"; })[0];
      if (plate && women) {
        plate.style.setProperty("--target", women.value);
        plate.setAttribute("aria-label", "Audience: " + women.value + "% women" + (men ? ", " + men.value + "% men" : ""));
      }

      // latest posts as small polaroids
      var feed = $("[data-ig-feed]");
      var items = (d.latest || []).slice(0, 8);
      if (!feed || !items.length) return;
      var rots = [-3, 2.2, -1.4, 3, -2.4, 1.6, -3.2, 2.6];
      feed.innerHTML = items.map(function (p, i) {
        var type = p.type === "reel" ? "reel" : "photo";
        return '<li class="ig-item" style="--r:' + rots[i % rots.length] + 'deg">' +
          '<a class="ig-pol" href="' + esc(p.url) + '" target="_blank" rel="noopener">' +
            '<span class="ig-photo"><img src="' + esc(p.src) + '" alt="" width="360" height="640" loading="lazy" decoding="async">' +
            '<span class="ig-type" aria-hidden="true">' + ICON[type] + "</span></span>" +
            '<span class="ig-cap"><span class="ig-label">' + esc(p.label || "") + "</span>" +
            '<span class="ig-meta">' + (type === "reel" ? "Reel" : "Photo") + " · " + shortDate(p.date) + "</span></span>" +
            '<span class="sr-only"> (opens Instagram in a new tab)</span>' +
          "</a></li>";
      }).join("");

      if (motion) {
        gsap.from($$(".ig-pol", feed), {
          y: 60, opacity: 0, rotation: function (i) { return i % 2 ? 8 : -8; },
          duration: 0.95, ease: "back.out(1.5)", stagger: 0.07,
          scrollTrigger: { trigger: feed, start: "top 88%", once: true }
        });
        refreshSoon(50);
      }
    });
  }

  /* ---------- motion ---------- */
  function reveal(els, step) {
    els.forEach(function (el, i) {
      if (el.classList.contains("is-in")) return;
      el.classList.add("is-revealing");
      el.style.transitionDelay = (i * (step || 90)) + "ms";
      var done = function (e) {
        if (e.target !== el || e.propertyName !== "opacity") return;
        el.classList.remove("is-revealing");
        el.style.transitionDelay = "";
        el.removeEventListener("transitionend", done);
      };
      el.addEventListener("transitionend", done);
      void el.offsetWidth; // commit the transition before switching state
      el.classList.add("is-in");
    });
  }

  function drawPaths(paths, opts) {
    return gsap.to(paths, Object.assign({ strokeDashoffset: 0, duration: 0.9, ease: "power2.inOut", stagger: 0.2 }, opts || {}));
  }

  function initMotion() {
    gsap.registerPlugin(ScrollTrigger);

    /* hero intro */
    var tl = gsap.timeline({ defaults: { ease: "power3.out" }, delay: 0.08 });
    tl.fromTo(".hero-title .w > span", { yPercent: 112, y: 0 }, { yPercent: 0, y: 0, duration: 1.15, stagger: 0.07, ease: "power4.out" }, 0)
      .add(function () { reveal($$("[data-hero-fade]"), 110); }, 0.35)
      .fromTo(".pol-drop",
        { opacity: 0, y: -70, rotation: function (i) { return i % 2 ? 9 : -9; }, scale: 1.08 },
        { opacity: 1, y: 0, rotation: 0, scale: 1, duration: 1.1, stagger: 0.1, ease: "back.out(1.3)", clearProps: "transform" }, 0.2)
      .add(drawPaths(".doodle-under path", { duration: 0.8, stagger: 0.22 }), 1.0)
      .to(".note-us", { opacity: 1, duration: 0.5 }, 1.25)
      .add(drawPaths(".doodle-us path", { duration: 0.7, stagger: 0.32 }), 1.35);

    /* generic reveals */
    ScrollTrigger.batch("[data-reveal]", {
      start: "top 88%",
      once: true,
      onEnter: function (batch) { reveal(batch, 90); }
    });
    // anything already above the fold line (deep links, restored scroll)
    reveal($$("[data-reveal]").filter(function (el) { return el.getBoundingClientRect().top < window.innerHeight * 0.88; }), 70);

    /* receipt prints out of the slot */
    gsap.fromTo(".receipt", { yPercent: -101, y: 0 }, {
      yPercent: 0, y: 0, ease: "none",
      scrollTrigger: { trigger: ".receipt-wrap", start: "top 84%", end: "top 26%", scrub: 0.7 }
    });

    /* gender plate */
    var plate = $(".plate");
    if (plate) ScrollTrigger.create({ trigger: plate, start: "top 88%", once: true, onEnter: function () { plate.classList.add("is-in"); } });

    /* stickers slap onto the wall */
    ScrollTrigger.batch(".sticker", {
      start: "top 92%",
      once: true,
      onEnter: function (batch) {
        batch.forEach(function (el, i) {
          var face = $(".sticker-face", el);
          face.style.transitionDelay = Math.round(i * 45 + Math.random() * 70) + "ms";
          el.classList.add("is-in");
          setTimeout(function () { face.style.transitionDelay = ""; }, 1400);
        });
      }
    });

    /* hand-drawn doodles that draw on scroll */
    $$(".doodle-loop, .doodle-circle, .doodle-small").forEach(function (svg) {
      drawPaths($$("path", svg), { duration: 1.1, stagger: 0.25, scrollTrigger: { trigger: svg, start: "top 84%", once: true } });
    });

    /* how it works: the dotted path draws with scroll */
    if ($(".steps-path")) {
      gsap.fromTo(".steps-path", { clipPath: "inset(0% 100% 0% 0%)" }, {
        clipPath: "inset(0% 0% 0% 0%)", ease: "none",
        scrollTrigger: { trigger: ".steps-wrap", start: "top 80%", end: "top 30%", scrub: 0.6 }
      });
    }

    /* active nav link */
    $$(".nav-list a").forEach(function (a) {
      var sec = document.querySelector(a.getAttribute("href"));
      if (!sec) return;
      ScrollTrigger.create({ trigger: sec, start: "top 45%", end: "bottom 45%", onToggle: function (self) { a.classList.toggle("is-current", self.isActive); } });
    });

    /* desktop-only depth */
    var mm = gsap.matchMedia();
    mm.add("(min-width: 1024px)", function () {
      var scrub = { scrub: true, start: "top bottom", end: "bottom top" };
      gsap.fromTo(".col-a", { y: 36 }, { y: -36, ease: "none", scrollTrigger: Object.assign({ trigger: ".case-collage" }, scrub) });
      gsap.fromTo(".col-b", { y: -24 }, { y: 44, ease: "none", scrollTrigger: Object.assign({ trigger: ".case-collage" }, scrub) });
      gsap.fromTo(".col-c", { y: 56 }, { y: -52, ease: "none", scrollTrigger: Object.assign({ trigger: ".case-collage" }, scrub) });
      gsap.fromTo(".fan-1", { y: 30 }, { y: -26, ease: "none", scrollTrigger: Object.assign({ trigger: ".hotels-fan" }, scrub) });
      gsap.fromTo(".fan-3", { y: -10 }, { y: 40, ease: "none", scrollTrigger: Object.assign({ trigger: ".hotels-fan" }, scrub) });
      gsap.to(".pile", { yPercent: -5, ease: "none", scrollTrigger: { trigger: ".hero", start: "top top", end: "bottom top", scrub: true } });
    });

    if (document.fonts && document.fonts.ready) document.fonts.ready.then(function () { ScrollTrigger.refresh(); });
    window.addEventListener("load", function () { ScrollTrigger.refresh(); });
  }

  /* ---------- boot ---------- */
  try {
    initLenis();
    initHeader();
    initPile();
    initRecipes();
    initFaq();
    initContact();
    initLive();
    if (motion) initMotion();
  } catch (err) {
    html.classList.add("no-anim");
    if (window.console) console.error(err);
  }
})();
