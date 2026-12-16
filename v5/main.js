/* by Pricope · V5 "Studio" — interactions.
   Every feature runs in its own try/catch, so one failure never hides content. */
(function () {
  "use strict";
  window.__bpV5 = true;

  var d = document, root = d.documentElement;
  var BP = window.BP || {};
  var reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var fine = window.matchMedia("(hover: hover) and (pointer: fine)").matches;
  var hasGSAP = !!(window.gsap && window.ScrollTrigger);
  var lenis = null;
  var THEME_KEY = "bp-v5-theme";

  function $(s, c) { return (c || d).querySelector(s); }
  function $$(s, c) { return Array.prototype.slice.call((c || d).querySelectorAll(s)); }
  function esc(s) { return String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;"); }
  function safe(name, fn) {
    try { fn(); } catch (e) { root.classList.add("no-anim"); if (window.console) console.error("[v5] " + name, e); }
  }

  /* ---------------- theme ---------------- */
  safe("theme", function () {
    var btn = $("[data-theme-toggle]");
    var meta = $('meta[name="theme-color"]');
    var mq = window.matchMedia("(prefers-color-scheme: dark)");
    function stored() { try { return localStorage.getItem(THEME_KEY); } catch (e) { return null; } }
    function apply(t) {
      root.setAttribute("data-theme", t);
      if (btn) btn.setAttribute("aria-pressed", t === "dark" ? "true" : "false");
      if (meta) meta.setAttribute("content", t === "dark" ? "#1B1512" : "#F2EDE6");
    }
    apply(root.getAttribute("data-theme") === "dark" ? "dark" : "light");
    /* warm light theme is the default; dark only when chosen with the toggle */
    if (!btn) return;
    btn.addEventListener("click", function () {
      var next = root.getAttribute("data-theme") === "dark" ? "light" : "dark";
      try { localStorage.setItem(THEME_KEY, next); } catch (e) {}
      if (!d.startViewTransition || reduce) { apply(next); return; }
      var r = btn.getBoundingClientRect();
      var x = r.left + r.width / 2, y = r.top + r.height / 2;
      var end = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y));
      root.classList.add("vt");
      var t = d.startViewTransition(function () { apply(next); });
      t.ready.then(function () {
        root.animate(
          { clipPath: ["circle(0px at " + x + "px " + y + "px)", "circle(" + end + "px at " + x + "px " + y + "px)"] },
          { duration: 700, easing: "cubic-bezier(.65,0,.35,1)", pseudoElement: "::view-transition-new(root)" }
        );
      }).catch(function () {});
      t.finished.finally(function () { root.classList.remove("vt"); });
    });
  });

  /* ---------------- header + mobile menu ---------------- */
  var hdr = $("#hdr");
  safe("header", function () {
    var onScroll = function () { hdr.classList.toggle("is-scrolled", window.scrollY > 8); };
    window.addEventListener("scroll", onScroll, { passive: true });
    onScroll();

    var btn = $(".menu-btn"), panel = $("#mnav");
    if (!btn || !panel) return;
    function set(open) {
      btn.setAttribute("aria-expanded", open ? "true" : "false");
      panel.hidden = !open;
      hdr.classList.toggle("menu-open", open);
      root.classList.toggle("menu-lock", open);
      if (lenis) { if (open) lenis.stop(); else lenis.start(); }
      $(".menu-btn__t", btn).textContent = open ? "Close" : "Menu";
    }
    btn.addEventListener("click", function () { set(btn.getAttribute("aria-expanded") !== "true"); });
    panel.addEventListener("click", function (e) { if (e.target.closest("a")) set(false); });
    d.addEventListener("keydown", function (e) {
      if (e.key === "Escape" && btn.getAttribute("aria-expanded") === "true") { set(false); btn.focus(); }
    });
    d.addEventListener("click", function (e) {
      if (btn.getAttribute("aria-expanded") === "true" && !hdr.contains(e.target)) set(false);
    });
    var wide = window.matchMedia("(min-width: 1100px)");
    var onWide = function (e) { if (e.matches) set(false); };
    if (wide.addEventListener) wide.addEventListener("change", onWide);
  });

  /* ---------------- in-page anchors (Lenis-aware) ---------------- */
  function scrollToTarget(t) {
    if (t === "top") {
      if (lenis) lenis.scrollTo(0, { duration: 1.2 }); else window.scrollTo({ top: 0, behavior: reduce ? "auto" : "smooth" });
      return;
    }
    // html has scroll-padding-top (header + 16px), which both Lenis and native scrolling respect.
    // Sections also skip most of their own top padding so the heading lands just under the header.
    var pt = t.classList.contains("section") ? parseFloat(getComputedStyle(t).paddingTop) || 0 : 0;
    var extra = Math.max(0, pt - 24);
    if (lenis) lenis.scrollTo(t, { offset: extra, duration: 1.2 });
    else {
      var hdrH = (hdr ? hdr.offsetHeight : 64) + 16;
      window.scrollTo({ top: t.getBoundingClientRect().top + window.scrollY - hdrH + extra, behavior: reduce ? "auto" : "smooth" });
    }
  }
  safe("anchors", function () {
    d.addEventListener("click", function (e) {
      var a = e.target.closest('a[href^="#"]');
      if (!a || e.defaultPrevented || e.metaKey || e.ctrlKey) return;
      var id = a.getAttribute("href");
      if (id === "#" || id.length < 2) return;
      var t = id === "#top" ? "top" : d.getElementById(id.slice(1));
      if (!t) return;
      e.preventDefault();
      scrollToTarget(t);
      if (history.replaceState) history.replaceState(null, "", id);
      var focusEl = t === "top" ? $("#main") : t;
      if (focusEl) {
        if (!focusEl.hasAttribute("tabindex")) focusEl.setAttribute("tabindex", "-1");
        focusEl.focus({ preventScroll: true });
      }
    });
  });

  /* ---------------- copy email ---------------- */
  safe("copy", function () {
    function fallbackCopy(text) {
      var ta = d.createElement("textarea");
      ta.value = text; ta.setAttribute("readonly", ""); ta.style.position = "fixed"; ta.style.opacity = "0";
      d.body.appendChild(ta); ta.select();
      var ok = false; try { ok = d.execCommand("copy"); } catch (e) {}
      d.body.removeChild(ta); return ok;
    }
    $$("[data-copy]").forEach(function (btn) {
      var label = $(".copy-btn__t", btn), status = btn.parentElement.querySelector(".copy-status"), timer;
      btn.addEventListener("click", function () {
        var text = btn.getAttribute("data-copy");
        var done = function (ok) {
          btn.classList.toggle("is-copied", ok);
          if (label) label.textContent = ok ? "Copied" : "Copy failed";
          if (status) status.textContent = ok ? "Email address copied to the clipboard." : "Could not copy. The address is " + text + ".";
          clearTimeout(timer);
          timer = setTimeout(function () {
            btn.classList.remove("is-copied");
            if (label) label.textContent = "Copy email";
            if (status) status.textContent = "";
          }, 2400);
        };
        if (navigator.clipboard && window.isSecureContext) navigator.clipboard.writeText(text).then(function () { done(true); }, function () { done(fallbackCopy(text)); });
        else done(fallbackCopy(text));
      });
    });
  });

  /* ---------------- contact form → mailto ---------------- */
  safe("form", function () {
    var form = $("#contact-form");
    if (!form) return;
    var status = $(".form__status", form), topic = $("#f-topic");
    form.addEventListener("submit", function (e) {
      e.preventDefault();
      if (!form.checkValidity()) { form.reportValidity(); return; }
      var f = new FormData(form);
      var val = function (k) { return String(f.get(k) || "").trim(); };
      var name = val("name"), brand = val("brand"), email = val("email"), t = val("topic"), msg = val("message");
      var subject = t + (brand ? " · " + brand : " · " + name);
      var lines = ["Hi Cristina,", "", msg, "", "—", "Name: " + name];
      if (brand) lines.push("Brand: " + brand);
      lines.push("Email: " + email, "Topic: " + t);
      var to = BP.email || "hello@bypricope.com";
      var href = "mailto:" + to + "?subject=" + encodeURIComponent(subject) + "&body=" + encodeURIComponent(lines.join("\n"));
      if (status) status.textContent = "Your email app should open with the message ready. If nothing happens, write to " + to + ".";
      window.location.href = href;
    });
    // "Ask about this" on a service card preselects the topic
    $$("[data-topic]").forEach(function (a) {
      a.addEventListener("click", function () {
        var v = a.getAttribute("data-topic");
        if (topic && v) $$("option", topic).forEach(function (o) { if (o.value === v) topic.value = v; });
      });
    });
  });

  /* ---------------- FAQ accordion ---------------- */
  safe("faq", function () {
    var faq = $("#faq");
    if (!faq) return;
    faq.classList.add("is-ready");          // collapse instantly…
    void faq.offsetHeight;
    requestAnimationFrame(function () { faq.classList.add("is-anim"); });  // …then allow transitions
    $$(".qa__btn", faq).forEach(function (btn) {
      var p = d.getElementById(btn.getAttribute("aria-controls"));
      btn.addEventListener("click", function () {
        var open = btn.getAttribute("aria-expanded") === "true";
        btn.setAttribute("aria-expanded", open ? "false" : "true");
        p.classList.toggle("is-open", !open);
      });
    });
  });

  /* ---------------- pillars: ARIA tabs ---------------- */
  safe("tabs", function () {
    var wrap = $("[data-tabs]");
    if (!wrap) return;
    var list = $("[role=tablist]", wrap), ind = $(".tabs__ind", wrap);
    var tabs = $$("[role=tab]", list);
    var panels = tabs.map(function (t) { return d.getElementById(t.getAttribute("aria-controls")); });
    var current = 0;
    wrap.classList.add("is-ready");

    function moveInd() {
      var t = tabs[current];
      if (!ind || !t) return;
      ind.style.width = t.offsetWidth + "px";
      ind.style.height = t.offsetHeight + "px";
      ind.style.transform = "translate(" + t.offsetLeft + "px," + t.offsetTop + "px)";
    }
    function select(i, focus) {
      current = i;
      tabs.forEach(function (t, j) {
        var on = j === i;
        t.setAttribute("aria-selected", on ? "true" : "false");
        t.tabIndex = on ? 0 : -1;
        panels[j].classList.toggle("is-active", on);
      });
      if (focus) tabs[i].focus({ preventScroll: true });
      // keep the active pill visible in the horizontal (mobile) list
      if (list.scrollWidth > list.clientWidth + 2) {
        var t = tabs[i];
        list.scrollTo({ left: t.offsetLeft - (list.clientWidth - t.offsetWidth) / 2, behavior: reduce ? "auto" : "smooth" });
      }
      // the selected tab grows (short line), so measure after layout settles
      requestAnimationFrame(moveInd);
      setTimeout(moveInd, 480);
    }
    tabs.forEach(function (t, i) { t.addEventListener("click", function () { select(i); }); });
    list.addEventListener("keydown", function (e) {
      var i = tabs.indexOf(d.activeElement);
      if (i < 0) return;
      var n = null, len = tabs.length;
      if (e.key === "ArrowDown" || e.key === "ArrowRight") n = (i + 1) % len;
      else if (e.key === "ArrowUp" || e.key === "ArrowLeft") n = (i - 1 + len) % len;
      else if (e.key === "Home") n = 0;
      else if (e.key === "End") n = len - 1;
      if (n !== null) { e.preventDefault(); select(n, true); }
    });
    var mq = window.matchMedia("(max-width: 860px)");
    var orient = function () { list.setAttribute("aria-orientation", mq.matches ? "horizontal" : "vertical"); moveInd(); };
    if (mq.addEventListener) mq.addEventListener("change", orient);
    orient();
    if ("ResizeObserver" in window) new ResizeObserver(moveInd).observe(list);
    if (d.fonts && d.fonts.ready) d.fonts.ready.then(moveInd);
    select(0);
  });

  /* ---------------- hotel gallery ---------------- */
  safe("gallery", function () {
    var track = $("#gal-track");
    if (!track) return;
    var prev = $('[data-gal="-1"]'), next = $('[data-gal="1"]');
    function step() {
      var item = $(".gal", track);
      var gap = parseFloat(getComputedStyle(track).columnGap) || 12;
      return item ? item.getBoundingClientRect().width + gap : 300;
    }
    function update() {
      var max = track.scrollWidth - track.clientWidth - 2;
      prev.disabled = track.scrollLeft <= 2;
      next.disabled = track.scrollLeft >= max;
    }
    [prev, next].forEach(function (b) {
      b.addEventListener("click", function () {
        track.scrollBy({ left: +b.getAttribute("data-gal") * step(), behavior: reduce ? "auto" : "smooth" });
      });
    });
    track.addEventListener("scroll", update, { passive: true });
    window.addEventListener("resize", update);
    update();
  });

  /* ---------------- live data: reels tile + Instagram grid ---------------- */
  safe("live", function () {
    if (!window.BPLive) return;
    var play = '<svg class="i" viewBox="0 0 16 16" aria-hidden="true"><path d="M5 3.5v9l7.5-4.5z" fill="currentColor"/></svg>';
    var cam = '<svg class="i" viewBox="0 0 16 16" aria-hidden="true"><rect x="2" y="3" width="12" height="10" rx="2" fill="none" stroke="currentColor" stroke-width="1.5"/><circle cx="8" cy="8" r="2.4" fill="none" stroke="currentColor" stroke-width="1.5"/></svg>';
    function short(iso) { return new Date(iso + "T12:00:00").toLocaleDateString("en-GB", { day: "numeric", month: "short" }); }
    BPLive.ready.then(function (data) {
      var latest = (data && data.latest) || [];
      if (!latest.length) return;
      var reelsEl = $("[data-reels]");
      if (reelsEl) {
        reelsEl.innerHTML = latest.filter(function (p) { return p.type === "reel"; }).slice(0, 3).map(function (p) {
          return '<li><a class="reel" href="' + esc(p.url) + '" target="_blank" rel="noopener"><img src="' + esc(p.src) + '" alt="" width="360" height="640" decoding="async"><span class="reel__badge">' + play + 'Reel</span><span class="sr">' + esc(p.label) + ", Reel on Instagram (opens in a new tab)</span></a></li>";
        }).join("");
      }
      var ig = $("[data-ig]");
      if (ig) {
        var revealed = ig.querySelector(".is-in") !== null || root.classList.contains("no-anim") || reduce;
        ig.innerHTML = latest.slice(0, 8).map(function (p) {
          return '<li class="ig__item' + (revealed ? " is-in" : "") + '" data-reveal><a class="ig__card glow" href="' + esc(p.url) + '" target="_blank" rel="noopener">' +
            '<span class="ig__media"><img src="' + esc(p.src) + '" alt="" width="360" height="640" loading="lazy" decoding="async"><span class="ig__type">' + (p.type === "reel" ? play + "Reel" : cam + "Photo") + "</span></span>" +
            '<span class="ig__meta"><span class="ig__label">' + esc(p.label) + '</span><time class="mono" datetime="' + esc(p.date) + '">' + short(p.date) + "</time></span>" +
            '<span class="sr">(opens Instagram in a new tab)</span></a></li>';
        }).join("");
        bindGlow(ig);
        if (!revealed) revealGroup(ig);
      }
      // keep bar scales in sync with live maxima
      var aud = data.audience || {};
      var maxOf = function (arr) { return Math.max.apply(null, (arr || []).map(function (x) { return x.value; }).concat([1])) / 100; };
      var ageList = $(".tile--aud .bars"), ctryList = $(".bars--ctry"), reach = $(".reach-bars");
      if (ageList && aud.age && aud.age.length) ageList.style.setProperty("--max", maxOf(aud.age));
      if (ctryList && aud.countries && aud.countries.length) ctryList.style.setProperty("--max", maxOf(aud.countries));
      if (reach && data.views30d) reach.style.setProperty("--max", Math.max(data.views30d, data.followers || 0) / 100);
    });
  });

  /* ---------------- pointer spotlight ---------------- */
  function bindGlow(scope) {
    if (!fine) return;
    $$(".glow", scope).forEach(function (el) {
      if (el.__glow) return; el.__glow = true;
      el.addEventListener("pointermove", function (e) {
        var r = el.getBoundingClientRect();
        el.style.setProperty("--x", (e.clientX - r.left) + "px");
        el.style.setProperty("--y", (e.clientY - r.top) + "px");
      });
    });
  }
  safe("glow", function () { bindGlow(d); });

  /* ---------------- reveal helpers ---------------- */
  function markIn(els) { els.forEach(function (el) { el.classList.add("is-in"); }); }
  function revealGroup(group) {
    var items = $$("[data-reveal]", group).filter(function (el) { return !el.classList.contains("is-in"); });
    if (!items.length) return;
    if (!hasGSAP || reduce) { markIn(items); return; }
    gsap.fromTo(items, { opacity: 0, y: 26 }, {
      opacity: 1, y: 0, duration: 0.9, ease: "expo.out", stagger: 0.07,
      scrollTrigger: { trigger: group, start: "top 88%", once: true },
      onStart: function () { markIn(items); },
      clearProps: "transform,opacity"
    });
  }

  /* ---------------- motion ---------------- */
  safe("motion", function () {
    if (!hasGSAP) { root.classList.add("no-anim"); return; }
    gsap.registerPlugin(ScrollTrigger);
    if (reduce) { root.classList.add("no-anim"); return; }

    // smooth scroll
    if (window.Lenis) {
      lenis = new Lenis({ lerp: 0.1, smoothWheel: true, wheelMultiplier: 1 });
      lenis.on("scroll", ScrollTrigger.update);
      gsap.ticker.add(function (t) { lenis.raf(t * 1000); });
      gsap.ticker.lagSmoothing(0);
    }

    // hero: staggered tile entrance
    var tiles = $$('.bento > [data-reveal="hero"]');
    gsap.fromTo(tiles, { opacity: 0, y: 34, scale: 0.975 }, {
      opacity: 1, y: 0, scale: 1, duration: 1.15, ease: "expo.out", delay: 0.08,
      stagger: { each: 0.065 },
      onStart: function () { markIn(tiles); },
      clearProps: "transform,opacity"
    });

    // grouped reveals (lists, grids)
    var grouped = new Set();
    $$("[data-reveal-group]").forEach(function (g) {
      $$("[data-reveal]", g).forEach(function (el) { grouped.add(el); });
      revealGroup(g);
    });

    // single reveals
    $$("[data-reveal]").forEach(function (el) {
      if (el.getAttribute("data-reveal") === "hero" || grouped.has(el) || el.closest("[data-ig]")) return;
      gsap.fromTo(el, { opacity: 0, y: 24 }, {
        opacity: 1, y: 0, duration: 1, ease: "expo.out",
        scrollTrigger: { trigger: el, start: "top 92%", once: true },
        onStart: function () { el.classList.add("is-in"); },
        clearProps: "transform,opacity"
      });
    });

    // statement: words fill in as you scroll
    $$("[data-words]").forEach(function (el) {
      var words = el.textContent.trim().split(/\s+/);
      el.setAttribute("aria-label", el.textContent.trim());
      el.innerHTML = words.map(function (w) { return '<span class="w" aria-hidden="true">' + esc(w) + "</span>"; }).join(" ");
      gsap.fromTo($$(".w", el), { opacity: 0.16 }, {
        opacity: 1, ease: "none", stagger: 0.08,
        scrollTrigger: { trigger: el, start: "top 82%", end: "bottom 48%", scrub: 0.6 }
      });
    });

    // process: progress line fills on scroll, steps light up as it passes
    var steps = $("[data-steps]");
    if (steps) {
      var dots = $$(".step__dot", steps), items = $$(".step", steps);
      var marks = [];
      var measure = function () {
        var vertical = window.matchMedia("(max-width: 860px)").matches;
        var a = dots[0].getBoundingClientRect(), b = dots[dots.length - 1].getBoundingClientRect();
        var span = vertical ? (b.top - a.top) : (b.left - a.left);
        marks = dots.map(function (dot) {
          var r = dot.getBoundingClientRect();
          return span > 0 ? ((vertical ? r.top - a.top : r.left - a.left) / span) : 0;
        });
      };
      measure();
      ScrollTrigger.addEventListener("refreshInit", measure);
      gsap.fromTo(steps, { "--p": 0 }, {
        "--p": 1, ease: "none",
        scrollTrigger: {
          trigger: steps, start: "top 72%", end: "bottom 62%", scrub: 0.5,
          onUpdate: function (self) {
            items.forEach(function (it, i) { it.classList.toggle("is-on", self.progress > 0.002 && self.progress >= marks[i] - 0.001); });
          }
        }
      });
    }

    // case study strip: images rise in, one after another
    var strip = $("[data-strip]");
    if (strip) {
      gsap.fromTo($$(".strip__item", strip), { clipPath: "inset(18% 0% 0% 0% round 22px)", opacity: 0 }, {
        clipPath: "inset(0% 0% 0% 0% round 22px)", opacity: 1, duration: 1.2, ease: "expo.out", stagger: 0.08,
        scrollTrigger: { trigger: strip, start: "top 85%", once: true },
        clearProps: "clipPath,opacity"
      });
    }

    // gentle parallax inside photos
    var aboutImg = $(".about__img");
    if (aboutImg) {
      gsap.fromTo(aboutImg, { scale: 1.12, yPercent: -3 }, {
        scale: 1, yPercent: 3, ease: "none",
        scrollTrigger: { trigger: ".about", start: "top bottom", end: "bottom top", scrub: true }
      });
    }
    var profImg = $(".prof__img");
    if (profImg) {
      gsap.to(profImg, { yPercent: 6, ease: "none", scrollTrigger: { trigger: ".hero", start: "top top", end: "bottom top", scrub: true } });
    }

    // header: highlight the section in view
    var links = $$("[data-nav]");
    links.forEach(function (a) {
      var sec = d.getElementById(a.getAttribute("href").slice(1));
      if (!sec) return;
      var target = sec.id === "audience" ? $(".hero") : sec;
      ScrollTrigger.create({
        trigger: target, start: "top 45%", end: "bottom 45%",
        onToggle: function (self) {
          if (self.isActive) { links.forEach(function (l) { l.classList.remove("is-current"); l.removeAttribute("aria-current"); }); a.classList.add("is-current"); a.setAttribute("aria-current", "true"); }
          else { a.classList.remove("is-current"); a.removeAttribute("aria-current"); }
        }
      });
    });

    // any later height change (accordion, fonts, live feed) → re-measure triggers
    if ("ResizeObserver" in window) {
      var lastH = 0, rt;
      new ResizeObserver(function () {
        var h = d.body.scrollHeight;
        if (Math.abs(h - lastH) < 2) return;
        lastH = h; clearTimeout(rt);
        rt = setTimeout(function () { ScrollTrigger.refresh(); }, 180);
      }).observe(d.body);
    }
    // late layout shifts (fonts, images)
    if (d.fonts && d.fonts.ready) d.fonts.ready.then(function () { ScrollTrigger.refresh(); });
    window.addEventListener("load", function () { ScrollTrigger.refresh(); });
  });

  /* ---------------- 3D tilt on photo tiles ---------------- */
  safe("tilt", function () {
    if (!fine || reduce || !hasGSAP) return;
    $$("[data-tilt]").forEach(function (el) {
      var q = null;
      el.addEventListener("pointermove", function (e) {
        // wait until the entrance animation has released the element
        if (gsap.isTweening(el) || (el.hasAttribute("data-reveal") && !el.classList.contains("is-in"))) return;
        if (!q) {
          gsap.set(el, { transformPerspective: 1000 });
          q = { rx: gsap.quickTo(el, "rotationX", { duration: 0.7, ease: "power3" }), ry: gsap.quickTo(el, "rotationY", { duration: 0.7, ease: "power3" }) };
        }
        var r = el.getBoundingClientRect();
        var px = (e.clientX - r.left) / r.width - 0.5, py = (e.clientY - r.top) / r.height - 0.5;
        q.ry(px * 8);   // max ±4deg at the edges
        q.rx(-py * 8);
      });
      el.addEventListener("pointerleave", function () { if (q) { q.rx(0); q.ry(0); } });
    });
  });

  /* ---------------- process line geometry (dot centre to dot centre) ---------------- */
  safe("steps", function () {
    var steps = $("[data-steps]");
    if (!steps) return;
    var line = $(".steps__line", steps), dots = $$(".step__dot", steps);
    function place() {
      var box = steps.getBoundingClientRect();
      var a = dots[0].getBoundingClientRect(), b = dots[dots.length - 1].getBoundingClientRect();
      var vertical = window.matchMedia("(max-width: 860px)").matches;
      if (vertical) {
        line.style.cssText = "left:" + (a.left - box.left + a.width / 2 - 1) + "px;top:" + (a.top - box.top + a.height / 2) + "px;width:2px;height:" + (b.top - a.top) + "px;right:auto;bottom:auto";
      } else {
        line.style.cssText = "left:" + (a.left - box.left + a.width / 2) + "px;top:" + (a.top - box.top + a.height / 2 - 1) + "px;height:2px;width:" + (b.left - a.left) + "px;right:auto;bottom:auto";
      }
    }
    place();
    window.addEventListener("resize", place);
    if ("ResizeObserver" in window) new ResizeObserver(place).observe(steps);
    if (d.fonts && d.fonts.ready) d.fonts.ready.then(place);
  });
})();
