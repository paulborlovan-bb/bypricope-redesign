/* by Pricope — live Instagram numbers.
   Reads shared/stats.json (in production a daily Cloudflare Worker rewrites this file
   from the Instagram Graph API). Every variant uses the same hooks:

   <span data-live="followers" data-format="full|compact|pct"></span>
   <span data-live="views30d" data-format="compact"></span>
   <span data-live-updated></span>              → "16 Dec 2026"
   <div  data-live-bar="age:25–34"></div>       → sets --v (0–1) + data-value on the element
   BPLive.ready.then(data => …)                 → raw data for custom charts / feeds

   Numbers count up once, when they scroll into view. Respects prefers-reduced-motion. */
(function () {
  var ROOT = window.BP_ROOT || "";
  var FALLBACK = {
    updated: "2026-12-16T06:00:00+01:00", followers: 7026, views30d: 340700, posts: 567, outsideRomania: 26.5,
    audience: { gender: [], age: [], countries: [] }, latest: [], pinned: []
  };
  var reduce = (window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches) || /[?&]shot/.test(location.search);

  function fmt(n, format, decimals) {
    if (format === "compact") {
      if (n >= 1e6) return (n / 1e6).toFixed(1).replace(/\.0$/, "") + "M";
      if (n >= 1e3) {
        var k = n / 1e3;
        return (k >= 100 ? Math.round(k) : k.toFixed(1).replace(/\.0$/, "")) + "K";
      }
      return String(Math.round(n));
    }
    if (format === "pct") return n.toFixed(decimals == null ? 1 : decimals).replace(/\.0$/, "") + "%";
    if (format === "plain") return String(Math.round(n));
    return Math.round(n).toLocaleString("en-US");
  }

  function lookup(data, key) {
    if (key.indexOf(":") > -1) {
      var parts = key.split(":"), group = parts[0], label = parts[1];
      var list = (data.audience && data.audience[group]) || [];
      for (var i = 0; i < list.length; i++) if (list[i].label === label || list[i].code === label) return list[i].value;
      return null;
    }
    return data[key];
  }

  function countUp(el, to, format, duration) {
    var decimals = el.getAttribute("data-decimals");
    decimals = decimals == null ? null : +decimals;
    if (reduce || to == null) { el.textContent = to == null ? "–" : fmt(to, format, decimals); return; }
    var start = performance.now(), d = duration || 1600;
    function tick(now) {
      var t = Math.min(1, (now - start) / d);
      var e = 1 - Math.pow(1 - t, 4); // easeOutQuart
      el.textContent = fmt(to * e, format, decimals);
      if (t < 1) requestAnimationFrame(tick); else el.textContent = fmt(to, format, decimals);
    }
    requestAnimationFrame(tick);
  }

  function onVisible(el, fn) {
    if (!("IntersectionObserver" in window)) return fn();
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) { if (en.isIntersecting) { io.disconnect(); fn(); } });
    }, { threshold: 0.35 });
    io.observe(el);
  }

  function formatDate(iso) {
    var d = new Date(iso);
    return d.toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });
  }

  function bind(data, root) {
    root = root || document;
    root.querySelectorAll("[data-live]").forEach(function (el) {
      if (el.__bpBound) return; el.__bpBound = true;
      var key = el.getAttribute("data-live"), format = el.getAttribute("data-format") || "full";
      var value = lookup(data, key);
      el.textContent = fmt(0, format);
      onVisible(el, function () { countUp(el, value, format, +el.getAttribute("data-duration") || 0); });
    });
    root.querySelectorAll("[data-live-bar]").forEach(function (el) {
      if (el.__bpBar) return; el.__bpBar = true;
      var value = lookup(data, el.getAttribute("data-live-bar")) || 0;
      el.setAttribute("data-value", value);
      el.style.setProperty("--v", 0);
      onVisible(el, function () { el.style.setProperty("--v", value / 100); el.classList.add("is-in"); });
    });
    root.querySelectorAll("[data-live-updated]").forEach(function (el) { el.textContent = formatDate(data.updated); });
  }

  var ready = fetch(ROOT + "shared/stats.json", { cache: "no-store" })
    .then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); })
    .catch(function () { return FALLBACK; })
    .then(function (data) {
      // make image paths usable from /vN/ pages
      (data.latest || []).concat(data.pinned || []).forEach(function (p) { p.src = ROOT + p.img; });
      window.BPLive.data = data;
      if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", function () { bind(data); });
      else bind(data);
      return data;
    });

  window.BPLive = { ready: ready, data: null, fmt: fmt, countUp: countUp, bind: function (root) { if (window.BPLive.data) bind(window.BPLive.data, root); }, formatDate: formatDate };
})();
