/* by Pricope · 3A "Sunday Table · Recipe Box" — interactions.
   Content is static HTML (copy from shared/content.js); JS adds calm motion,
   the recipe-box tabs, the live Instagram feed, FAQ, copy + mailto letter. */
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
    if (open) head.classList.remove("is-hidden");
    if (lenis) { if (open) lenis.stop(); else lenis.start(); }
  }

  function initHeader() {
    var hero = $(".hero");
    var badgeAt = 320;
    var lastY = window.scrollY;
    var measure = function () { if (hero) badgeAt = Math.max(240, hero.offsetHeight * 0.45); };
    var onScroll = function () {
      var y = window.scrollY;
      head.classList.toggle("is-scrolled", y > 8);
      // the big pantry label lives in the hero; once it is gone, the header shows it as a small badge
      head.classList.toggle("is-badge", y > badgeAt);
      var d = y - lastY;
      if (Math.abs(d) > 3) {
        var keep = menuOpen() || head.contains(document.activeElement);
        if (d > 0 && y > 480 && !keep) head.classList.add("is-hidden");
        else if (d < 0) head.classList.remove("is-hidden");
        lastY = y;
      }
      if (y < 160) head.classList.remove("is-hidden");
    };
    measure();
    window.addEventListener("resize", measure);
    window.addEventListener("scroll", onScroll, { passive: true });
    head.addEventListener("focusin", function () { head.classList.remove("is-hidden"); });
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
        var offset = toTop ? 0 : -(parseFloat(getComputedStyle(document.documentElement).scrollPaddingTop) || 0);
        if (lenis) {
          lenis.scrollTo(toTop ? 0 : target, { duration: 1.3 }); // Lenis reads scroll-padding-top itself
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

  /* ---------- the recipe box: ARIA tabs on wide screens, plain cards below ---------- */
  var box = null;
  function initRecipeBox() {
    box = $("[data-rbox]");
    if (!box) return;
    var section = box.closest(".pillars");
    var stack = $(".rbox-stack", box);
    var cards = $$(".rcard", box);
    var wide = window.matchMedia("(min-width: 900px)");
    var tablist = null, front = null, tabs = [], active = 0, hoverTimer = null, enabled = false;

    function build() {
      tablist = document.createElement("div");
      tablist.className = "rbox-tabs";
      tablist.setAttribute("role", "tablist");
      tablist.setAttribute("aria-label", "Six things our days are made of");
      cards.forEach(function (card, i) {
        var n = card.getAttribute("data-n");
        var title = $(".rcard-title", card).textContent;
        var b = document.createElement("button");
        b.type = "button";
        b.className = "rtab";
        b.id = "rtab-" + n;
        b.setAttribute("role", "tab");
        b.setAttribute("aria-controls", card.id);
        b.innerHTML = '<span class="rtab-n">No. ' + esc(n) + '</span><span class="rtab-t">' + esc(title) + "</span>";
        b.addEventListener("click", function () { clearTimeout(hoverTimer); select(i); });
        b.addEventListener("keydown", onKey);
        b.addEventListener("mouseenter", function () {
          if (!finePointer.matches) return;
          clearTimeout(hoverTimer);
          hoverTimer = setTimeout(function () { select(i); }, 150);
        });
        b.addEventListener("mouseleave", function () { clearTimeout(hoverTimer); });
        tablist.appendChild(b);
        tabs.push(b);
      });
      front = document.createElement("div");
      front.className = "rbox-front";
      front.setAttribute("aria-hidden", "true");
      front.innerHTML = '<span class="rbox-count">Recipe box</span>' +
        '<span class="rbox-holder"><svg viewBox="0 0 120 64"><use href="#lbl-mini"/></svg></span>' +
        '<span class="rbox-count rbox-count-r">No. 01 – 0' + cards.length + "</span>";
    }

    function onKey(e) {
      var i = tabs.indexOf(e.currentTarget), next = null;
      if (e.key === "ArrowRight") next = (i + 1) % tabs.length;
      else if (e.key === "ArrowLeft") next = (i - 1 + tabs.length) % tabs.length;
      else if (e.key === "Home") next = 0;
      else if (e.key === "End") next = tabs.length - 1;
      if (next === null) return;
      e.preventDefault();
      select(next);
      tabs[next].focus();
    }

    function select(i) {
      active = i;
      tabs.forEach(function (t, k) {
        var on = k === i;
        t.setAttribute("aria-selected", String(on));
        t.tabIndex = on ? 0 : -1;
      });
      cards.forEach(function (c, k) { c.classList.toggle("is-active", k === i); });
    }

    function enable() {
      if (enabled) return;
      if (!tablist) build();
      box.insertBefore(tablist, stack);
      box.appendChild(front);
      cards.forEach(function (card, i) {
        card.classList.add("is-in");
        card.setAttribute("role", "tabpanel");
        card.setAttribute("aria-labelledby", tabs[i].id);
        card.setAttribute("tabindex", "0");
      });
      box.classList.add("is-tabs");
      if (section) section.classList.add("has-tabs");
      select(active);
      enabled = true;
    }

    function disable() {
      if (!enabled) return;
      if (tablist && tablist.parentNode) tablist.parentNode.removeChild(tablist);
      if (front && front.parentNode) front.parentNode.removeChild(front);
      cards.forEach(function (card) {
        card.classList.remove("is-active");
        card.removeAttribute("role");
        card.removeAttribute("tabindex");
        card.setAttribute("aria-labelledby", card.id + "-title");
      });
      box.classList.remove("is-tabs");
      if (section) section.classList.remove("has-tabs");
      enabled = false;
    }

    var apply = function () {
      if (wide.matches) enable(); else disable();
      if (hasGsap) refreshSoon(80);
    };
    apply();
    if (wide.addEventListener) wide.addEventListener("change", apply);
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
          '<a class="ig-card" href="' + esc(p.url) + '" target="_blank" rel="noopener">' +
            '<span class="ig-photo"><img src="' + esc(p.src) + '" alt="" width="360" height="640" loading="lazy" decoding="async">' +
            '<span class="ig-type" aria-hidden="true">' + ICON[type] + "</span></span>" +
            '<span class="ig-cap"><span class="ig-label">' + esc(p.label || "") + "</span>" +
            '<span class="ig-meta">' + (type === "reel" ? "Reel" : "Photo") + " · " + shortDate(p.date) + "</span></span>" +
            '<span class="sr-only"> (opens Instagram in a new tab)</span>' +
          "</a></li>";
      }).join("");

      if (motion) {
        gsap.from($$(".ig-item", feed), {
          y: 36, opacity: 0, duration: 0.9, ease: "power3.out", stagger: 0.06, clearProps: "transform,opacity",
          scrollTrigger: { trigger: feed, start: "top 90%", once: true }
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

  function initMotion() {
    gsap.registerPlugin(ScrollTrigger);

    /* hero: words rise, the photo card settles, two recipe cards slide out from behind it */
    var tl = gsap.timeline({ defaults: { ease: "power3.out" }, delay: 0.08 });
    tl.fromTo(".hero-title .w > span", { yPercent: 112, y: 0 }, { yPercent: 0, y: 0, duration: 1.1, stagger: 0.06, ease: "power4.out" }, 0)
      .add(function () { reveal($$("[data-hero-fade]"), 110); }, 0.3)
      .fromTo(".hero-photo", { opacity: 0, yPercent: 6 }, { opacity: 1, yPercent: 0, duration: 1.2 }, 0.15)
      .fromTo(".peek-a", { opacity: 0, xPercent: 16, yPercent: 22 }, { opacity: 1, xPercent: 0, yPercent: 0, duration: 1.3 }, 0.55)
      .fromTo(".peek-b", { opacity: 0, xPercent: -16, yPercent: -22 }, { opacity: 1, xPercent: 0, yPercent: 0, duration: 1.3 }, 0.65)
      .fromTo(".hero-label", { opacity: 0, yPercent: 14, scale: 0.94 }, { opacity: 1, yPercent: 0, scale: 1, duration: 0.9, ease: "back.out(1.4)" }, 1.0);

    /* generic reveals */
    ScrollTrigger.batch("[data-reveal]", {
      start: "top 88%",
      once: true,
      onEnter: function (batch) { reveal(batch, 90); }
    });
    ScrollTrigger.batch("[data-tile]", {
      start: "top 94%",
      once: true,
      onEnter: function (batch) { reveal(batch, 40); }
    });
    // anything already above the fold line (deep links, restored scroll)
    reveal($$("[data-reveal], [data-tile]").filter(function (el) { return el.getBoundingClientRect().top < window.innerHeight * 0.88; }), 60);

    /* the ticket slides up into place, once */
    gsap.fromTo(".ticket-wrap", { opacity: 0, y: 80 }, {
      opacity: 1, y: 0, duration: 1.2, ease: "power3.out",
      scrollTrigger: { trigger: ".numbers-grid", start: "top 82%", once: true }
    });

    /* gender plate */
    var plate = $(".plate");
    if (plate) ScrollTrigger.create({ trigger: plate, start: "top 90%", once: true, onEnter: function () { plate.classList.add("is-in"); } });

    /* recipe box: the cards slide down into the box, the tabs follow */
    if (box && box.classList.contains("is-tabs")) {
      var btl = gsap.timeline({ scrollTrigger: { trigger: box, start: "top 80%", once: true } });
      btl.from($(".rbox-front", box), { opacity: 0, y: 24, duration: 0.7, ease: "power2.out", clearProps: "transform,opacity" }, 0)
        .from($(".rbox-stack", box), { opacity: 0, y: -90, duration: 1.15, ease: "power3.out", clearProps: "transform,opacity" }, 0.1)
        .from($$(".rtab", box), { opacity: 0, y: -30, duration: 0.75, stagger: 0.07, ease: "power3.out", clearProps: "transform,opacity" }, 0.3);
    }

    /* how it works: the dashed line draws with scroll */
    var mmSteps = gsap.matchMedia();
    mmSteps.add("(min-width: 768px)", function () {
      gsap.fromTo(".steps-line", { scaleX: 0 }, { scaleX: 1, ease: "none", scrollTrigger: { trigger: ".steps-wrap", start: "top 82%", end: "top 38%", scrub: 0.6 } });
    });
    mmSteps.add("(max-width: 767px)", function () {
      gsap.fromTo(".steps-line", { scaleY: 0 }, { scaleY: 1, ease: "none", scrollTrigger: { trigger: ".steps-wrap", start: "top 80%", end: "bottom 65%", scrub: 0.6 } });
    });

    /* active nav link */
    $$(".nav-list a").forEach(function (a) {
      var sec = document.querySelector(a.getAttribute("href"));
      if (!sec) return;
      ScrollTrigger.create({ trigger: sec, start: "top 45%", end: "bottom 45%", onToggle: function (self) { a.classList.toggle("is-current", self.isActive); } });
    });

    /* desktop-only depth: subtle parallax on photos */
    var mm = gsap.matchMedia();
    mm.add("(min-width: 1024px)", function () {
      var span = function (trigger, start, end) { return { trigger: trigger, start: start || "top bottom", end: end || "bottom top", scrub: true }; };
      gsap.fromTo(".hero-photo-img img", { yPercent: -2, scale: 1.08 }, { yPercent: 5, scale: 1.08, ease: "none", scrollTrigger: span(".hero", "top top") });
      gsap.to(".peek-a", { y: -36, ease: "none", scrollTrigger: span(".hero", "top top") });
      gsap.to(".peek-b", { y: 28, ease: "none", scrollTrigger: span(".hero", "top top") });
      gsap.to(".hero-label", { y: -22, ease: "none", scrollTrigger: span(".hero", "top top") });
      $$(".about-photo img, .snap-img img, .hp-img img").forEach(function (img) {
        gsap.fromTo(img, { yPercent: -4, scale: 1.1 }, { yPercent: 4, scale: 1.1, ease: "none", scrollTrigger: span(img.parentNode) });
      });
      gsap.fromTo(".col-a", { y: 26 }, { y: -26, ease: "none", scrollTrigger: span(".case-photos") });
      gsap.fromTo(".col-b", { y: -18 }, { y: 34, ease: "none", scrollTrigger: span(".case-photos") });
      gsap.fromTo(".col-c", { y: 38 }, { y: -36, ease: "none", scrollTrigger: span(".case-photos") });
      gsap.fromTo(".hp-1", { y: 20 }, { y: -18, ease: "none", scrollTrigger: span(".hotels-photos") });
      gsap.fromTo(".hp-3", { y: -8 }, { y: 30, ease: "none", scrollTrigger: span(".hotels-photos") });
    });

    if (document.fonts && document.fonts.ready) document.fonts.ready.then(function () { ScrollTrigger.refresh(); });
    window.addEventListener("load", function () { ScrollTrigger.refresh(); });
  }

  /* ---------- boot ---------- */
  try {
    initLenis();
    initHeader();
    initRecipeBox();
    initFaq();
    initContact();
    initLive();
    if (motion) initMotion();
  } catch (err) {
    html.classList.add("no-anim");
    if (window.console) console.error(err);
  }
})();
