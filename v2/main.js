/* by Pricope · V2 "Alpine"
   1. Render copy from window.BP   2. Live numbers (BPLive)   3. Motion (GSAP + ScrollTrigger + Lenis)
   Content renders first and never depends on the motion layer. */
(function () {
  "use strict";

  var BP = window.BP || {};
  var doc = document;
  var html = doc.documentElement;
  var ROOT = window.BP_ROOT || "";
  var reduce = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var hasGSAP = !!(window.gsap && window.ScrollTrigger);

  function $(s, c) { return (c || doc).querySelector(s); }
  function $$(s, c) { return Array.prototype.slice.call((c || doc).querySelectorAll(s)); }
  function src(p) { return ROOT + p; }
  function esc(s) {
    return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }
  function get(path) {
    return path.split(".").reduce(function (o, k) { return o == null ? o : o[k]; }, BP);
  }
  function withEm(text, em) {
    var t = esc(text);
    if (!em) return t;
    var e = esc(em), i = t.lastIndexOf(e);
    if (i < 0) return t;
    return t.slice(0, i) + "<em>" + e + "</em>" + t.slice(i + e.length);
  }
  function safe(name, fn) {
    try { fn(); } catch (err) { if (window.console) console.warn("[v2] " + name + ":", err); }
  }
  function debounce(fn, ms) {
    var t; return function () { clearTimeout(t); t = setTimeout(fn, ms); };
  }

  var ICON = {
    check: '<svg viewBox="0 0 18 18" aria-hidden="true"><path d="M3.5 9.5l3.5 3.5 7.5-8"/></svg>',
    arrow: '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M3 8h10M9 4l4 4-4 4"/></svg>',
    out: '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M4 12L12 4M5 4h7v7"/></svg>',
    reel: '<svg viewBox="0 0 16 16" aria-hidden="true"><rect x="2" y="2.5" width="12" height="11" rx="3"/><path d="M6.6 6.2v3.6l3.1-1.8z"/></svg>',
    photo: '<svg viewBox="0 0 16 16" aria-hidden="true"><rect x="2" y="3" width="12" height="10" rx="2.5"/><circle cx="8" cy="8" r="2.4"/></svg>',
    peak: '<svg viewBox="0 0 30 14" aria-hidden="true"><path d="M1 13l7-9 4 5 4-7 7 11"/><path d="M14 4.5l2-2.5 2 3"/></svg>',
    pin: '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M8 14s4.5-4.2 4.5-7.5a4.5 4.5 0 0 0-9 0C3.5 9.8 8 14 8 14z"/><circle cx="8" cy="6.5" r="1.6"/></svg>'
  };

  /* =================================================================
     1. RENDER
     ================================================================= */

  function bindText() {
    $$("[data-bp]").forEach(function (el) {
      var v = get(el.getAttribute("data-bp"));
      if (typeof v === "string" && v) el.innerHTML = withEm(v, el.getAttribute("data-em"));
    });
    $$("[data-bp-href]").forEach(function (el) {
      var v = get(el.getAttribute("data-bp-href"));
      if (typeof v === "string" && v) el.setAttribute("href", v);
    });
    if (BP.email) $$("[data-bp-mail]").forEach(function (el) {
      el.setAttribute("href", "mailto:" + BP.email);
      el.textContent = BP.email;
    });
  }

  function renderHero() {
    var t = BP.hero && BP.hero.title;
    if (!t) return;
    var cut = t.indexOf(",");
    var l1 = cut > -1 ? t.slice(0, cut + 1) : t;
    var l2 = cut > -1 ? t.slice(cut + 1).trim() : "";
    var w = $$(".hero__word");
    if (w[0]) w[0].innerHTML = withEm(l1, "family");
    if (w[1]) {
      if (l2) w[1].innerHTML = withEm(l2, "Vienna.");
      else w[1].parentNode.style.display = "none";
    }
  }

  function renderAbout() {
    var dl = $("#about-facts");
    if (!dl || !BP.about || !BP.about.facts) return;
    dl.innerHTML = BP.about.facts.map(function (f) {
      return "<div><dt>" + esc(f.k) + "</dt><dd>" + esc(f.v) + "</dd></div>";
    }).join("");
  }

  function renderLanguages() {
    var ul = $("#stamps");
    if (!ul || !BP.languages) return;
    var codes = { Romanian: "RO", Italian: "IT", English: "EN", German: "DE" };
    var rot = [-7, 5, -3, 8];
    ul.innerHTML = BP.languages.list.map(function (l, i) {
      var code = codes[l] || l.slice(0, 2).toUpperCase();
      return '<li class="stamp" style="--r:' + rot[i % rot.length] + 'deg" data-reveal><b aria-hidden="true">' + esc(code) + "</b><span>" + esc(l) + "</span></li>";
    }).join("");
  }

  var PILLAR_ALT = {
    "assets/img/about.jpeg": "The family on the sofa in a bright cream living room",
    "assets/img/hotels/food-03-pastries.jpg": "A tiered stand with croissants and muffins",
    "assets/img/hero.jpeg": "The family on an alpine meadow path with a big mountain behind",
    "assets/img/hotels/food-02-bruschetta.jpg": "A bruschetta platter, close up",
    "assets/img/hotels/family-03-bed-play.jpg": "Dad and child playing on a bed in warm lamp light",
    "assets/img/hotels/bergschloessl-05-lounge-tree.jpg": "A hotel lounge with a Christmas tree in warm evening light"
  };
  var IMG_SIZE = {
    "assets/img/about.jpeg": [1200, 1600],
    "assets/img/hero.jpeg": [1200, 1500],
    "assets/img/hotels/food-03-pastries.jpg": [720, 960],
    "assets/img/hotels/food-02-bruschetta.jpg": [720, 960],
    "assets/img/hotels/family-03-bed-play.jpg": [720, 1081],
    "assets/img/hotels/bergschloessl-05-lounge-tree.jpg": [720, 1079]
  };

  function renderPillars() {
    var box = $("#pcs");
    if (!box || !BP.pillars) return;
    var rot = [-2.2, 1.6, -1.1, 2, -1.7, 1.2];
    box.innerHTML = BP.pillars.items.map(function (p, i) {
      var sz = IMG_SIZE[p.img] || [720, 960];
      return '<div class="pcw"><article class="pc" style="--r:' + rot[i % rot.length] + 'deg">' +
        '<div class="pc__photo"><img src="' + esc(src(p.img)) + '" width="' + sz[0] + '" height="' + sz[1] + '" loading="lazy" decoding="async" alt="' + esc(PILLAR_ALT[p.img] || "") + '">' +
        '<span class="pc__stamp" aria-hidden="true"><span>' + ICON.peak + "<b>" + esc(p.n) + "</b></span></span></div>" +
        '<div class="pc__body"><h3 class="pc__title"><span class="sr">' + esc(p.n) + ". </span>" + esc(p.title) + "</h3>" +
        '<p class="pc__short">' + esc(p.short) + "</p>" +
        '<p class="pc__text">' + esc(p.text) + "</p></div></article></div>";
    }).join("");
  }

  var TALL = { "logo-jborn.png": 1, "logo-ommia.png": 1, "logo-coffeecup.png": 1, "logo-goodevas.svg": 1, "logo-lego.svg": 1, "logo-kaufland.svg": 1, "logo-avova.png": 1, "logo-bergschloessl.png": 1, "logo-wella.svg": 1 };
  var FAINT = { "logo-ommia.png": 1, "logo-milka.svg": 1, "logo-rowenta.svg": 1, "logo-jborn.png": 1, "logo-skycop.svg": 1 };
  var WIDE = { "logo-photowall.svg": 1, "logo-nala.png": 1, "logo-weleda.png": 1, "logo-pantene.svg": 1, "logo-tefal.svg": 1, "logo-viorica.svg": 1 };

  function renderBrands() {
    var b = BP.brands;
    if (!b) return;
    var cats = $("#brand-cats");
    if (cats) cats.innerHTML = b.categories.map(function (c) { return "<li>" + esc(c) + "</li>"; }).join("");
    var repeatSet = {};
    (b.repeatNames || []).forEach(function (n) { repeatSet[n] = 1; });
    var ul = $("#logos");
    if (ul) ul.innerHTML = b.logos.map(function (l) {
      var name = l[0], file = l[1], rep = repeatSet[name];
      var cls = "logo" + (TALL[file] ? " is-tall" : "") + (WIDE[file] ? " is-wide" : "") + (FAINT[file] ? " is-faint" : "");
      return '<li class="' + cls + '" data-reveal><img src="' + esc(src("assets/logos/" + file)) + '" alt="' + esc(name) + '" loading="lazy" decoding="async" width="160" height="60">' +
        (rep ? '<span class="logo__tag">Repeat<span class="sr"> partner</span></span>' : "") + "</li>";
    }).join("");
    var rl = $("#repeat-line");
    if (rl && b.repeat) {
      var h = esc(b.repeat);
      (b.repeatNames || []).forEach(function (n) {
        var e = esc(n);
        h = h.replace(e, "<strong>" + e + "</strong>");
      });
      rl.innerHTML = h;
    }
  }

  var CASE_ALT = [
    "A covered wooden terrace with a snowy mountain view, mum and child at the table",
    "An infinity pool with a valley view, a child swimming",
    "The hotel lounge with a Christmas tree in warm evening light"
  ];
  // Moments taken word for word from the case study text, shown as captions.
  var CASE_CAP = ["The terrace above the valley", "The pool with a mountain view", "Christmas in the lounge"];

  function renderCase() {
    var c = BP.caseStudy;
    if (!c) return;
    var parts = (c.place || "").split(" · ");
    var place = parts[0] || "", date = parts[1] || "";
    var moments = ["The terrace above the valley", "The pool with a mountain view", "Christmas in the lounge", "Time with the hotel’s animals"];
    var t = $("#case-ticket");
    if (t) t.innerHTML =
      "<div><dt>Place</dt><dd>" + esc(place) + "</dd></div>" +
      "<div><dt>Date</dt><dd>" + esc(date) + "</dd></div>" +
      '<div class="ticket__wide"><dt>What we captured</dt><dd><ul>' +
      moments.map(function (m) { return "<li>" + ICON.pin + esc(m) + "</li>"; }).join("") +
      "</ul></dd></div>";
    var m = $("#mosaic");
    if (m) m.innerHTML = c.images.slice(0, 3).map(function (p, i) {
      return '<figure class="m" data-reveal><img src="' + esc(src(p)) + '" width="720" height="1080" loading="lazy" decoding="async" alt="' + esc(CASE_ALT[i] || "") + '">' +
        "<figcaption>" + esc(CASE_CAP[i] || "") + "</figcaption></figure>";
    }).join("");
  }

  var TOPIC_FOR = {
    "Sponsored Reel": "Sponsored Reel", "Story package": "Stories", "Sponsored carousel": "Carousel",
    "Reel + Stories bundle": "Reel + Stories bundle", "UGC content": "UGC content", "Long-term partnership": "Long-term partnership"
  };

  function renderServices() {
    var box = $("#svc");
    if (!box || !BP.services) return;
    box.innerHTML = BP.services.items.map(function (s, i) {
      var n = (i + 1 < 10 ? "0" : "") + (i + 1);
      var topic = TOPIC_FOR[s.title] || "";
      return '<article class="card' + (s.featured ? " card--feat" : "") + '" data-reveal>' +
        '<div class="card__top"><span class="card__n">' + n + "</span>" + (s.badge ? '<span class="card__badge">' + esc(s.badge) + "</span>" : "") + "</div>" +
        "<h3>" + esc(s.title) + "</h3><p>" + esc(s.text) + "</p>" +
        "<ul>" + s.points.map(function (p) { return "<li>" + ICON.check + "<span>" + esc(p) + "</span></li>"; }).join("") + "</ul>" +
        '<a class="card__ask" href="#contact" data-topic="' + esc(topic) + '"><span>Ask about this</span>' + ICON.arrow + '<span class="sr"> (' + esc(s.title) + ")</span></a>" +
        "</article>";
    }).join("");
  }

  function renderProcess() {
    var ol = $("#steps");
    if (!ol || !BP.process) return;
    ol.innerHTML = BP.process.steps.map(function (s) {
      return '<li class="step" data-reveal><span class="step__m" aria-hidden="true">' + esc(s.n) + "</span>" +
        '<h3><span class="sr">Step ' + esc(s.n) + ": </span>" + esc(s.title) + "</h3><p>" + esc(s.text) + "</p></li>";
    }).join("");
  }

  function renderHotels() {
    var ul = $("#deliv");
    if (!ul || !BP.hotels) return;
    ul.innerHTML = BP.hotels.deliverables.map(function (d) {
      return '<li data-reveal><h3>' + esc(d.title) + "</h3><p>" + esc(d.text) + "</p></li>";
    }).join("");
  }

  function renderFAQ() {
    var box = $("#acc");
    if (!box || !BP.faq) return;
    box.innerHTML = BP.faq.map(function (f, i) {
      var id = "faq-" + i;
      return '<div class="acc__item" data-reveal>' +
        '<h3 class="acc__h"><button class="acc__btn" type="button" id="' + id + '-b" aria-expanded="false" aria-controls="' + id + '-p">' +
        '<span class="acc__q">' + esc(f.q) + '</span><span class="acc__icon" aria-hidden="true"></span></button></h3>' +
        '<div class="acc__panel" id="' + id + '-p" role="region" aria-labelledby="' + id + '-b"><div class="acc__inner"><p>' + esc(f.a) + "</p></div></div></div>";
    }).join("");
  }

  function renderContact() {
    var sel = $("#f-topic");
    if (sel && BP.contact) sel.innerHTML = BP.contact.formTopics.map(function (t) {
      return '<option value="' + esc(t) + '">' + esc(t) + "</option>";
    }).join("");
    var fl = $("#foot-links");
    if (fl && BP.footer && BP.footer.links) fl.innerHTML = BP.footer.links.map(function (l) {
      return '<li><a href="' + esc(l[1]) + '">' + esc(l[0]) + "</a></li>";
    }).join("");
  }

  /* ---------- live data: feed, countries, age max, map ---------- */

  function fmtDay(iso) {
    var d = new Date(iso + "T12:00:00");
    return isNaN(d) ? "" : d.toLocaleDateString("en-GB", { day: "numeric", month: "short" });
  }

  function renderFeed(d) {
    var track = $("#strip-track");
    if (!track) return;
    var items = (d && d.latest) || [];
    if (!items.length) { track.closest(".strip").style.display = "none"; return; }
    track.innerHTML = items.map(function (p) {
      var reel = p.type === "reel";
      return '<li class="frame"><a href="' + esc(p.url) + '" target="_blank" rel="noopener" draggable="false">' +
        '<img src="' + esc(p.src) + '" width="360" height="640" loading="lazy" decoding="async" alt="" draggable="false">' +
        '<span class="frame__type">' + (reel ? ICON.reel + "Reel" : ICON.photo + "Photo") + "</span>" +
        '<span class="frame__open" aria-hidden="true">' + ICON.out + "</span>" +
        '<span class="frame__cap"><span class="frame__label">' + esc(p.label) + '</span><time datetime="' + esc(p.date) + '">' + esc(fmtDay(p.date)) + "</time></span>" +
        '<span class="sr"> (opens Instagram in a new tab)</span></a></li>';
    }).join("");
  }

  function renderCountries(d) {
    var ol = $("#countries");
    var list = d && d.audience && d.audience.countries;
    if (!ol || !list || !list.length) return;
    list = list.slice().sort(function (a, b) { return b.value - a.value; });
    ol.innerHTML = list.map(function (c) {
      return '<li><span class="cc">' + esc(c.code) + "</span>" + esc(c.label) + ' <b data-live="countries:' + esc(c.code) + '" data-format="pct">' + esc(window.BPLive.fmt(c.value, "pct")) + "</b></li>";
    }).join("");
    window.BPLive.bind(ol);
  }

  function setAgeMax(d) {
    var ul = $("#age-bars");
    var list = d && d.audience && d.audience.age;
    if (!ul || !list || !list.length) return;
    var max = 0, maxLabel = "";
    list.forEach(function (a) { if (a.value > max) { max = a.value; maxLabel = a.label; } });
    ul.style.setProperty("--max", (max / 100).toFixed(4));
    $$("li", ul).forEach(function (li) {
      var k = $(".bars__k", li);
      li.classList.toggle("is-max", !!k && k.textContent.trim() === maxLabel);
    });
  }

  /* Dotted Europe: rough coastlines rasterised into a dot grid (abstract, not a real map). */
  var EUROPE = [
    [[-9,37],[-6.3,36.8],[-5.6,36],[-2,36.7],[-0.5,38.3],[-0.3,39.4],[0.9,41],[3.2,42.3],[3,43.3],[4.8,43.4],[7.5,43.8],[8.8,44.4],[10.2,43],[12,41.8],[14.2,40.8],[15.6,40],[15.6,38],[16.6,38.5],[17.2,39],[16.9,40.4],[18.5,40.1],[17,41.1],[15.5,41.9],[13.6,43.6],[12.3,44.5],[12.4,45.4],[13.7,45.7],[14.5,45],[15.5,44],[16.5,43.5],[18.1,42.6],[19.4,41.8],[19.4,40.4],[20.2,39.6],[21.1,38.3],[21.7,36.8],[22.9,36.4],[23.1,37.9],[24,38.2],[22.9,39.4],[22.6,40.5],[23.9,40],[24.4,40.9],[26,40.8],[26.2,40],[28.9,41],[28,41.7],[27.9,43.2],[28.6,44.2],[29.7,45.2],[30.7,46.5],[31.8,46.6],[33.5,46],[33.5,44.6],[35,44.8],[36.5,45.3],[35.2,46.3],[38,47],[40,47.2],[40,62],[30,62],[29.5,61.5],[30.2,59.9],[28,59.5],[24,59.4],[23.4,58.9],[24.2,58],[24,57],[22,57.6],[21,56.8],[21,55.3],[19.9,54.6],[18.6,54.4],[16.5,54.5],[14.2,53.9],[12,54.2],[10.9,54],[10.1,54.4],[9.9,55],[10.5,56.5],[10.6,57.7],[8.6,57.1],[8.1,55.5],[8.6,54.9],[8.9,53.9],[7,53.5],[4.8,53],[4.2,52],[3.4,51.4],[2.5,51.1],[1.6,50.9],[1.6,50.2],[0.2,49.7],[-1.3,49.6],[-1.6,48.7],[-3,48.8],[-4.7,48.4],[-4.3,47.8],[-2.5,47.3],[-1.2,46],[-1.2,44.6],[-1.6,43.4],[-3.8,43.5],[-6,43.6],[-8,43.7],[-9.3,43],[-8.9,41],[-9.5,38.8],[-8.8,38]],
    [[21.3,62],[30,62],[29.5,61.5],[28,60.5],[25,60.2],[22.9,59.8],[21,60.5],[21.5,61.5]],
    [[5,62],[5,61],[5.3,60.4],[5.6,59],[6,58.1],[7,58],[8,58.1],[10,59],[10.6,59.9],[11,59],[11.3,58.6],[11.9,57.7],[12.8,56.4],[12.9,55.4],[14.3,55.5],[14.6,56.2],[16.4,56.6],[16.6,57.7],[18,59.3],[18.9,60.2],[17.3,60.7],[17.5,62]],
    [[-5.7,50],[-4.2,50.4],[-2,50.6],[1,50.9],[1.4,51.4],[0.9,51.8],[1.7,52.6],[0.3,52.9],[0.1,53.6],[-0.5,54.5],[-1.5,55.5],[-2.5,56],[-1.8,57.5],[-3,58.6],[-5,58.6],[-6,57.5],[-5.6,56.5],[-5,55.8],[-4.9,54.8],[-3.4,54.9],[-3,53.9],[-3,53.4],[-4.5,53.3],[-4.2,52.8],[-5.2,51.9],[-3.2,51.4],[-4.2,51.2]],
    [[-6,52.2],[-6.1,53.3],[-6,54],[-5.5,54.6],[-6,55.2],[-7.3,55.4],[-8.3,55.1],[-8.6,54.3],[-10,54.2],[-9.9,53.4],[-9,53.2],[-9.9,52.1],[-10.4,51.8],[-9.5,51.5],[-8.3,51.8],[-7,52.1]],
    [[12.4,38.1],[13.4,38.2],[15.6,38.3],[15.1,37],[12.5,37.6]],
    [[8.4,41],[9.7,41],[9.7,39.2],[8.4,38.9],[8.4,40]],
    [[9.4,43],[9.5,42],[9.2,41.4],[8.6,41.9],[8.6,42.6]],
    [[23.5,35.6],[26.3,35.3],[26,35],[23.6,35.2]]
  ];
  var GRID = { lon0: -11, lon1: 40, lat0: 62, lat1: 35, dlon: 1, dlat: 0.7, s: 12, pad: 12 };
  var HOME = { lon: 16.37, lat: 48.21 };
  var PINS = {
    UK: { lon: -1.6, lat: 52.6, pos: "left" },
    DE: { lon: 10.2, lat: 51.1, pos: "top" },
    AT: { lon: 13.2, lat: 47.3, pos: "below" },
    RO: { lon: 24.9, lat: 45.9, pos: "right" }
  };

  function inside(x, y, poly) {
    var ins = false;
    for (var i = 0, j = poly.length - 1; i < poly.length; j = i++) {
      var xi = poly[i][0], yi = poly[i][1], xj = poly[j][0], yj = poly[j][1];
      if (((yi > y) !== (yj > y)) && (x < (xj - xi) * (y - yi) / (yj - yi) + xi)) ins = !ins;
    }
    return ins;
  }
  function proj(lon, lat) {
    return [GRID.pad + (lon - GRID.lon0) / GRID.dlon * GRID.s, GRID.pad + (GRID.lat0 - lat) / GRID.dlat * GRID.s];
  }

  var mapParts = null;

  function renderMap(d) {
    var svg = $("#map-svg"), labels = $("#map-labels");
    if (!svg || !labels) return;
    var cols = Math.round((GRID.lon1 - GRID.lon0) / GRID.dlon) + 1;
    var rows = Math.floor((GRID.lat0 - GRID.lat1) / GRID.dlat + 1e-9) + 1;
    var W = (cols - 1) * GRID.s + GRID.pad * 2, H = (rows - 1) * GRID.s + GRID.pad * 2;
    var NS = "http://www.w3.org/2000/svg";
    svg.setAttribute("viewBox", "0 0 " + W + " " + H);

    var countries = (d && d.audience && d.audience.countries) || [];
    var pins = countries.filter(function (c) { return PINS[c.code]; }).map(function (c) {
      var p = PINS[c.code];
      return { code: c.code, label: c.label, value: c.value, lon: p.lon, lat: p.lat, pos: p.pos };
    });
    var maxV = pins.reduce(function (m, p) { return Math.max(m, p.value); }, 1);

    // dots, ordered by distance from home so they "spread out" from Vienna
    var dots = [];
    for (var r = 0; r < rows; r++) {
      for (var c = 0; c < cols; c++) {
        var lon = GRID.lon0 + c * GRID.dlon, lat = GRID.lat0 - r * GRID.dlat;
        var land = false;
        for (var k = 0; k < EUROPE.length && !land; k++) land = inside(lon, lat, EUROPE[k]);
        if (!land) continue;
        var heat = 0;
        pins.forEach(function (p) {
          var R = 1.1 + Math.sqrt(p.value) * 0.36;
          var dist = Math.sqrt(Math.pow((lon - p.lon) * 0.66, 2) + Math.pow(lat - p.lat, 2));
          heat = Math.max(heat, 1 - dist / R);
        });
        var dh = Math.sqrt(Math.pow((lon - HOME.lon) * 0.66, 2) + Math.pow(lat - HOME.lat, 2));
        dots.push({ x: GRID.pad + c * GRID.s, y: GRID.pad + r * GRID.s, heat: heat, dh: dh });
      }
    }
    dots.sort(function (a, b) { return a.dh - b.dh; });

    var gDots = doc.createElementNS(NS, "g");
    gDots.setAttribute("class", "dots");
    var dotEls = dots.map(function (p) {
      var el = doc.createElementNS(NS, "circle");
      el.setAttribute("cx", p.x); el.setAttribute("cy", p.y); el.setAttribute("r", 2.75);
      el.setAttribute("class", "dot" + (p.heat > 0.62 ? " l3" : p.heat > 0.3 ? " l2" : p.heat > 0 ? " l1" : ""));
      gDots.appendChild(el);
      return el;
    });

    var defs = doc.createElementNS(NS, "defs");
    var gRoutes = doc.createElementNS(NS, "g");
    var gPins = doc.createElementNS(NS, "g");
    var h = proj(HOME.lon, HOME.lat);
    var routeMasks = [], pinEls = [], labelEls = [];

    pins.forEach(function (p, i) {
      var e = proj(p.lon, p.lat);
      var dx = e[0] - h[0], dy = e[1] - h[1], len = Math.sqrt(dx * dx + dy * dy) || 1;
      var nx = dy / len, ny = -dx / len;
      if (ny > 0) { nx = -nx; ny = -ny; }
      var bend = Math.min(70, len * 0.28);
      var cx = (h[0] + e[0]) / 2 + nx * bend, cy = (h[1] + e[1]) / 2 + ny * bend;
      var dPath = "M" + h[0].toFixed(1) + " " + h[1].toFixed(1) + " Q" + cx.toFixed(1) + " " + cy.toFixed(1) + " " + e[0].toFixed(1) + " " + e[1].toFixed(1);

      var mask = doc.createElementNS(NS, "mask");
      mask.setAttribute("id", "route-m-" + i);
      mask.setAttribute("maskUnits", "userSpaceOnUse");
      mask.setAttribute("x", 0); mask.setAttribute("y", 0); mask.setAttribute("width", W); mask.setAttribute("height", H);
      var mp = doc.createElementNS(NS, "path");
      mp.setAttribute("d", dPath); mp.setAttribute("class", "route-mask");
      mask.appendChild(mp); defs.appendChild(mask);

      var rp = doc.createElementNS(NS, "path");
      rp.setAttribute("d", dPath); rp.setAttribute("class", "route"); rp.setAttribute("mask", "url(#route-m-" + i + ")");
      gRoutes.appendChild(rp);
      routeMasks.push(mp);

      var g = doc.createElementNS(NS, "g");
      g.setAttribute("class", "pin");
      var ringR = 6 + Math.sqrt(p.value / maxV) * 16;
      g.innerHTML = '<circle class="pin__ring" cx="' + e[0] + '" cy="' + e[1] + '" r="' + ringR.toFixed(1) + '"/><circle class="pin__core" cx="' + e[0] + '" cy="' + e[1] + '" r="4.2"/>';
      gPins.appendChild(g);
      pinEls.push(g);

      var lbl = doc.createElement("span");
      lbl.className = "map__lbl map__lbl--" + p.pos + (p.value === maxV ? " map__lbl--big" : "");
      lbl.style.left = ((e[0] + (p.pos === "right" ? ringR - 4 : p.pos === "left" ? -ringR + 4 : 0)) / W * 100) + "%";
      lbl.style.top = ((e[1] + (p.pos === "below" ? ringR - 6 : p.pos === "top" ? -ringR + 6 : 0)) / H * 100) + "%";
      lbl.innerHTML = esc(p.label === "United Kingdom" ? "UK" : p.label) + ' <b data-live="countries:' + esc(p.code) + '" data-format="pct">' + esc(window.BPLive.fmt(p.value, "pct")) + "</b>";
      labels.appendChild(lbl);
      labelEls.push(lbl);
    });

    var gHome = doc.createElementNS(NS, "g");
    gHome.setAttribute("class", "home");
    gHome.innerHTML = '<circle class="home__ring" cx="' + h[0] + '" cy="' + h[1] + '" r="9"/><circle class="home__core" cx="' + h[0] + '" cy="' + h[1] + '" r="5.5"/>';

    svg.appendChild(defs);
    svg.appendChild(gDots);
    svg.appendChild(gRoutes);
    svg.appendChild(gPins);
    svg.appendChild(gHome);

    var homeLbl = doc.createElement("span");
    homeLbl.className = "map__lbl map__lbl--home";
    homeLbl.style.left = (h[0] / W * 100) + "%";
    homeLbl.style.top = (h[1] / H * 100) + "%";
    homeLbl.textContent = "Vienna · home";
    labels.appendChild(homeLbl);

    window.BPLive.bind(labels);
    mapParts = { dots: dotEls, masks: routeMasks, pins: pinEls, labels: labelEls, home: gHome, homeLbl: homeLbl };
  }

  /* ---------- run all renders (each isolated) ---------- */
  safe("bindText", bindText);
  safe("hero", renderHero);
  safe("about", renderAbout);
  safe("languages", renderLanguages);
  safe("pillars", renderPillars);
  safe("brands", renderBrands);
  safe("case", renderCase);
  safe("services", renderServices);
  safe("process", renderProcess);
  safe("hotels", renderHotels);
  safe("faq", renderFAQ);
  safe("contact", renderContact);
  if (window.BPLive) safe("live-bind", function () { window.BPLive.bind(doc); });

  /* =================================================================
     2. BEHAVIOUR (works without GSAP)
     ================================================================= */

  var hdr = $("#hdr");
  var lenis = null;

  function hdrH() { return hdr ? hdr.offsetHeight : 0; }

  function scrollToTarget(target) {
    if (lenis) {
      var startY = window.pageYOffset;
      lenis.scrollTo(target, { offset: 0, duration: 1.4, force: true, easing: function (t) { return 1 - Math.pow(1 - t, 4); } });
      /* Safety net: if smooth scrolling has not moved the page (frames paused or Lenis stopped), jump natively */
      setTimeout(function () {
        if (Math.abs(window.pageYOffset - startY) > 2) return;
        var ty = target === 0 ? 0 : target.getBoundingClientRect().top + window.pageYOffset;
        if (Math.abs(ty - startY) < 4) return;
        lenis.scrollTo(ty, { immediate: true, force: true });
        if (Math.abs(window.pageYOffset - ty) > 4) window.scrollTo(0, ty);
      }, 700);
    } else if (target === 0) {
      window.scrollTo({ top: 0, behavior: reduce ? "auto" : "smooth" });
    } else {
      var y = target.getBoundingClientRect().top + window.pageYOffset;
      window.scrollTo({ top: y, behavior: reduce ? "auto" : "smooth" });
    }
  }

  /* Mobile menu */
  var menuBtn = $(".menu-btn"), mnav = $("#mnav");
  function setMenu(open) {
    if (!menuBtn || !mnav) return;
    menuBtn.setAttribute("aria-expanded", open ? "true" : "false");
    var lab = $(".menu-btn__label", menuBtn);
    if (lab) lab.textContent = open ? "Close" : "Menu";
    hdr.classList.toggle("menu-open", open);
    if (open) {
      mnav.hidden = false;
      requestAnimationFrame(function () { mnav.classList.add("is-open"); });
      if (lenis) lenis.stop();
    } else {
      mnav.classList.remove("is-open");
      setTimeout(function () { if (menuBtn.getAttribute("aria-expanded") === "false") mnav.hidden = true; }, 320);
      if (lenis) lenis.start();
    }
  }
  if (menuBtn) {
    menuBtn.addEventListener("click", function () { setMenu(menuBtn.getAttribute("aria-expanded") !== "true"); });
    doc.addEventListener("keydown", function (e) {
      if (e.key === "Escape" && menuBtn.getAttribute("aria-expanded") === "true") { setMenu(false); menuBtn.focus(); }
    });
    window.addEventListener("resize", debounce(function () { if (window.innerWidth > 960) setMenu(false); }, 120));
  }

  /* In-page links: smooth scroll + focus target, preselect topic from service cards */
  doc.addEventListener("click", function (e) {
    var a = e.target.closest && e.target.closest('a[href^="#"]');
    if (!a) return;
    var id = a.getAttribute("href");
    if (id.length < 2) return;
    var target = id === "#top" ? 0 : $(id);
    if (target == null) return;
    e.preventDefault();
    var topic = a.getAttribute("data-topic");
    if (topic) { var sel = $("#f-topic"); if (sel) sel.value = topic; }
    if (menuBtn && menuBtn.getAttribute("aria-expanded") === "true") setMenu(false);
    scrollToTarget(target);
    if (history.replaceState) history.replaceState(null, "", id === "#top" ? location.pathname : id);
    var focusEl = target === 0 ? $("#top") : target;
    if (focusEl) {
      if (!focusEl.hasAttribute("tabindex")) focusEl.setAttribute("tabindex", "-1");
      setTimeout(function () { focusEl.focus({ preventScroll: true }); }, lenis ? 900 : 50);
    }
  });

  /* Header state + nav highlight */
  var hero = $(".hero"), heroMedia = $(".hero__media");
  var navLinks = $$(".nav a");
  var navSections = navLinks.map(function (a) { return $(a.getAttribute("href")); });
  var ridgeUpdate = function () {};
  function onScroll() {
    var y = window.pageYOffset;
    if (hdr && heroMedia) {
      var limit = heroMedia.getBoundingClientRect().bottom + y - hdrH() - 2;
      hdr.classList.toggle("is-solid", y > limit);
    }
    var mid = y + window.innerHeight * 0.35, cur = -1;
    navSections.forEach(function (s, i) { if (s && s.offsetTop <= mid) cur = i; });
    navLinks.forEach(function (a, i) { if (i === cur) a.setAttribute("aria-current", "true"); else a.removeAttribute("aria-current"); });
    ridgeUpdate();
  }
  var ticking = false;
  window.addEventListener("scroll", function () {
    if (ticking) return; ticking = true;
    requestAnimationFrame(function () { ticking = false; onScroll(); });
  }, { passive: true });

  /* Ridge progress line */
  safe("ridge", function () {
    var svg = $(".ridge"), track = $(".ridge__track"), fill = $(".ridge__fill"), dot = $(".ridge__dot");
    if (!svg || !fill) return;
    var len = 0, H = 14;
    function build() {
      var W = Math.max(320, svg.getBoundingClientRect().width || window.innerWidth);
      svg.setAttribute("viewBox", "0 0 " + W.toFixed(0) + " " + H);
      var step = W < 700 ? 18 : 24, pts = [], n = Math.ceil(W / step);
      for (var i = 0; i <= n; i++) {
        var x = Math.min(W, i * step), t = x / W;
        var f = 0.52 * Math.sin(t * 8.7 + 0.6) + 0.3 * Math.sin(t * 21.3 + 1.7) + 0.18 * Math.sin(t * 53.1 + 0.2);
        f = Math.pow((f + 1) / 2, 1.25);
        pts.push(x.toFixed(1) + " " + (2 + (1 - f) * (H - 4)).toFixed(1));
      }
      var d = "M" + pts.join(" L");
      track.setAttribute("d", d);
      fill.setAttribute("d", d);
      len = fill.getTotalLength();
      fill.style.strokeDasharray = len + " " + len;
      ridgeUpdate();
    }
    ridgeUpdate = function () {
      if (!len) return;
      var max = html.scrollHeight - window.innerHeight;
      var p = max > 0 ? Math.min(1, Math.max(0, window.pageYOffset / max)) : 0;
      fill.style.strokeDashoffset = (len * (1 - p)).toFixed(2);
      var pt = fill.getPointAtLength(len * p);
      dot.setAttribute("cx", pt.x.toFixed(1));
      dot.setAttribute("cy", pt.y.toFixed(1));
      dot.style.opacity = p > 0.002 ? 1 : 0;
    };
    build();
    window.addEventListener("resize", debounce(build, 150));
  });

  /* Process trail: on the vertical (mobile) layout, end the line at the last marker */
  safe("trail", function () {
    var trail = $(".trail"), line = $(".trail__line");
    if (!trail || !line) return;
    function fit() {
      var m = $$(".step__m", trail);
      if (window.innerWidth > 900 || !m.length) { line.style.bottom = ""; return; }
      var last = m[m.length - 1];
      var tr = trail.getBoundingClientRect(), lr = last.getBoundingClientRect();
      line.style.bottom = Math.max(0, tr.bottom - (lr.top + lr.height / 2)) + "px";
    }
    fit();
    window.addEventListener("resize", debounce(fit, 150));
    window.addEventListener("load", fit);
  });

  /* FAQ accordion */
  safe("faq", function () {
    $$(".acc__btn").forEach(function (btn, i) {
      var panel = doc.getElementById(btn.getAttribute("aria-controls"));
      function set(open) {
        btn.setAttribute("aria-expanded", open ? "true" : "false");
        panel.classList.toggle("is-open", open);
      }
      btn.addEventListener("click", function () {
        set(btn.getAttribute("aria-expanded") !== "true");
        if (window.ScrollTrigger) setTimeout(function () { window.ScrollTrigger.refresh(); }, 600);
      });
      if (i === 0) set(true);
    });
  });

  /* Copy email */
  safe("copy", function () {
    var btn = $("#copy-mail"), status = $("#copy-status");
    if (!btn) return;
    var label = $(".mail__copy-label", btn), timer;
    var email = BP.email || "hello@bypricope.com";
    function done(ok) {
      label.textContent = ok ? "Copied" : "Copy failed";
      btn.classList.toggle("is-done", ok);
      status.textContent = ok ? "Email address copied to the clipboard." : "Could not copy. The address is " + email + ".";
      clearTimeout(timer);
      timer = setTimeout(function () { label.textContent = "Copy email"; btn.classList.remove("is-done"); status.textContent = ""; }, 2600);
    }
    function fallback() {
      var ta = doc.createElement("textarea");
      ta.value = email; ta.setAttribute("readonly", ""); ta.style.position = "fixed"; ta.style.opacity = "0";
      doc.body.appendChild(ta); ta.select();
      var ok = false;
      try { ok = doc.execCommand("copy"); } catch (e) { ok = false; }
      ta.remove();
      return ok;
    }
    btn.addEventListener("click", function () {
      if (navigator.clipboard && window.isSecureContext) {
        navigator.clipboard.writeText(email).then(function () { done(true); }, function () { done(fallback()); });
      } else done(fallback());
    });
  });

  /* Contact form → mailto */
  function buildMailto(form) {
    var f = new FormData(form);
    function v(k) { return String(f.get(k) || "").trim(); }
    var topic = v("topic"), brand = v("brand"), name = v("name"), email = v("email"), msg = v("message");
    var subject = [topic, brand].filter(Boolean).join(" · ");
    var body = "Hi Cristina,\n\n" + msg + "\n\n" + [name, brand, email].filter(Boolean).join("\n");
    return "mailto:" + (BP.email || "hello@bypricope.com") + "?subject=" + encodeURIComponent(subject) + "&body=" + encodeURIComponent(body);
  }
  safe("form", function () {
    var form = $("#form"), status = $("#form-status");
    if (!form) return;
    form.addEventListener("submit", function (e) {
      e.preventDefault();
      var href = buildMailto(form);
      status.textContent = "Opening your email app. If nothing happens, write to " + (BP.email || "hello@bypricope.com") + ".";
      window.location.href = href;
    });
  });
  window.V2 = { buildMailto: buildMailto };

  /* Service cards: soft light follows the pointer */
  safe("card-light", function () {
    $$(".card").forEach(function (c) {
      c.addEventListener("pointermove", function (e) {
        var r = c.getBoundingClientRect();
        c.style.setProperty("--mx", (e.clientX - r.left) + "px");
        c.style.setProperty("--my", (e.clientY - r.top) + "px");
      });
    });
  });

  /* Film strip: native horizontal scroll + mouse drag with momentum + buttons */
  function setupStrip() {
    var vp = $("#strip-vp");
    if (!vp || vp.__strip) return;
    vp.__strip = true;
    var down = false, dragging = false, startX = 0, startScroll = 0, lastX = 0, lastT = 0, vel = 0, raf = 0, moved = 0, pid = null;
    vp.addEventListener("pointerdown", function (e) {
      if (e.pointerType !== "mouse" || e.button !== 0) return;
      down = true; dragging = false; moved = 0; pid = e.pointerId;
      startX = lastX = e.clientX; startScroll = vp.scrollLeft; lastT = performance.now(); vel = 0;
      cancelAnimationFrame(raf);
    });
    vp.addEventListener("pointermove", function (e) {
      if (!down) return;
      var dx = e.clientX - startX;
      moved = Math.max(moved, Math.abs(dx));
      if (!dragging && moved > 5) {
        dragging = true;
        vp.classList.add("is-drag");
        try { vp.setPointerCapture(pid); } catch (err) { /* ignore */ }
      }
      if (!dragging) return;
      vp.scrollLeft = startScroll - dx;
      var now = performance.now(), dt = now - lastT;
      if (dt > 0) vel = 0.8 * ((e.clientX - lastX) / dt) + 0.2 * vel;
      lastX = e.clientX; lastT = now;
    });
    function end() {
      if (!down) return;
      down = false;
      setTimeout(function () { moved = 0; }, 0);
      if (!dragging) return;
      vp.classList.remove("is-drag");
      if (performance.now() - lastT > 90) vel = 0;
      var v = -vel * 16;
      (function step() {
        v *= 0.94;
        vp.scrollLeft += v;
        if (Math.abs(v) > 0.4) raf = requestAnimationFrame(step);
      })();
    }
    vp.addEventListener("pointerup", end);
    vp.addEventListener("pointercancel", end);
    vp.addEventListener("lostpointercapture", end);
    vp.addEventListener("click", function (e) {
      if (moved > 5) { e.preventDefault(); e.stopPropagation(); moved = 0; }
    }, true);
    vp.addEventListener("dragstart", function (e) { e.preventDefault(); });
    $$("[data-strip]").forEach(function (b) {
      b.addEventListener("click", function () {
        var f = $(".frame", vp);
        var w = f ? f.getBoundingClientRect().width + 14 : 260;
        cancelAnimationFrame(raf);
        vp.scrollBy({ left: +b.getAttribute("data-strip") * w * 2, behavior: reduce ? "auto" : "smooth" });
      });
    });
  }

  /* Reveal on scroll (IntersectionObserver + CSS transitions) */
  var io = null;
  function staggerGroups(nodes) {
    var groups = new Map();
    nodes.forEach(function (el) {
      var p = el.parentNode;
      if (!groups.has(p)) groups.set(p, []);
      groups.get(p).push(el);
    });
    groups.forEach(function (list) {
      list.forEach(function (el, i) { el.style.setProperty("--d", Math.min(i * 0.07, 0.56) + "s"); });
    });
  }
  function observeReveals(scope) {
    var nodes = $$("[data-reveal]:not(.is-in)", scope);
    if (reduce || !("IntersectionObserver" in window)) { nodes.forEach(function (n) { n.classList.add("is-in"); }); return; }
    staggerGroups(nodes);
    if (!io) io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (!en.isIntersecting) return;
        var el = en.target;
        io.unobserve(el);
        el.classList.add("is-in");
        // once revealed, hand the element back to its own transitions (hover etc.)
        el.addEventListener("transitionend", function done(e) {
          if (e.target !== el || e.propertyName !== "opacity") return;
          el.removeEventListener("transitionend", done);
          el.removeAttribute("data-reveal");
          el.classList.remove("is-in");
          el.style.removeProperty("--d");
        });
      });
    }, { rootMargin: "0px 0px -7% 0px", threshold: 0.06 });
    nodes.forEach(function (n) { io.observe(n); });
  }

  /* =================================================================
     3. MOTION
     ================================================================= */

  var mm = null;

  function startMotion() {
    if (!hasGSAP) return;
    var gsap = window.gsap, ST = window.ScrollTrigger;
    gsap.registerPlugin(ST);

    if (!reduce && window.Lenis) {
      lenis = new window.Lenis({ lerp: 0.1, smoothWheel: true, wheelMultiplier: 1 });
      lenis.on("scroll", ST.update);
      gsap.ticker.add(function (t) { lenis.raf(t * 1000); });
      gsap.ticker.lagSmoothing(0);
    }

    /* hero intro */
    if (!reduce) {
      var intro = gsap.timeline({ defaults: { ease: "expo.out" }, delay: 0.1 });
      intro
        .fromTo(".hero__img img", { scale: 1.14 }, { scale: 1, duration: 2.6, ease: "power3.out" }, 0)
        .fromTo(".hero__word", { yPercent: 110, y: 0 }, { yPercent: 0, y: 0, duration: 1.5, stagger: 0.14 }, 0.15)
        .fromTo("[data-intro]", { opacity: 0, y: 24 }, { opacity: 1, y: 0, duration: 1.2, stagger: 0.12 }, 0.6);
    }

    mm = gsap.matchMedia();
    mm.add({
      desktop: "(min-width: 901px)",
      mobile: "(max-width: 900px)",
      motion: "(prefers-reduced-motion: no-preference)"
    }, function (ctx) {
      var c = ctx.conditions;
      if (!c.motion) return;

      /* hero: photo slower, headline lines drift apart */
      var heroTl = gsap.timeline({ scrollTrigger: { trigger: ".hero", start: "top top", end: "bottom top", scrub: true } });
      heroTl
        .to(".hero__img", { yPercent: c.desktop ? 14 : 10, ease: "none" }, 0)
        .to(".hero__line--1", { y: c.desktop ? -170 : -90, x: c.desktop ? -46 : -18, ease: "none" }, 0)
        .to(".hero__line--2", { y: c.desktop ? -60 : -34, x: c.desktop ? 70 : 26, ease: "none" }, 0)
        .to(".hero__kicker", { y: c.desktop ? -120 : -60, opacity: 0, ease: "none" }, 0);
      // the intro animates the inner [data-intro] elements; parallax moves their wrappers
      if (c.desktop) heroTl.to(".hero__bottom", { y: -90, opacity: 0.2, ease: "none" }, 0);

      /* about photo parallax */
      var aImg = $(".about__frame img");
      if (aImg) gsap.fromTo(aImg, { yPercent: -5 }, { yPercent: 5, ease: "none", scrollTrigger: { trigger: ".about__frame", start: "top bottom", end: "bottom top", scrub: true } });

      /* pillars: postcards fan in, then straighten */
      var cards = $$(".pcw");
      if (cards.length) {
        gsap.set(cards, { opacity: 0, y: c.desktop ? 90 : 60, rotation: function (i) { return (i % 2 ? 1 : -1) * (c.desktop ? 5 : 2.5); } });
        ST.batch(cards, {
          start: "top 90%",
          once: true,
          onEnter: function (batch) {
            gsap.to(batch, { opacity: 1, y: 0, rotation: 0, duration: 1.3, ease: "expo.out", stagger: 0.12, overwrite: true });
          }
        });
      }

      /* film strip drifts with scroll */
      var track = $("#strip-track");
      if (track) gsap.fromTo(track, { x: c.desktop ? 40 : 16 }, { x: c.desktop ? -40 : -16, ease: "none", scrollTrigger: { trigger: ".feed", start: "top bottom", end: "bottom top", scrub: true } });

      /* case study mosaic: images settle as you scroll */
      $$(".m img").forEach(function (img, i) {
        gsap.fromTo(img, { scale: 1.18 }, { scale: 1.0, ease: "none", scrollTrigger: { trigger: img.parentNode, start: "top bottom", end: "bottom 35%", scrub: true } });
      });

      /* process trail draws */
      var steps = $$(".step");
      var fill = $(".trail__fill");
      if (fill && steps.length) {
        var prop = c.desktop ? "scaleX" : "scaleY";
        var from = {}, to = { ease: "none" };
        from[prop] = 0; to[prop] = 1;
        if (c.desktop) { from.scaleY = 1; to.scaleY = 1; } else { from.scaleX = 1; to.scaleX = 1; }
        to.scrollTrigger = {
          trigger: ".trail", start: c.desktop ? "top 72%" : "top 70%", end: c.desktop ? "bottom 62%" : "bottom 55%", scrub: true,
          onUpdate: function (self) {
            var n = steps.length;
            steps.forEach(function (s, i) { s.classList.toggle("is-on", self.progress >= (n > 1 ? i / (n - 1) : 0) - 0.03); });
          }
        };
        gsap.fromTo(fill, from, to);
      }

      /* hotels band parallax */
      gsap.fromTo(".hotels__img", { yPercent: -7 }, { yPercent: 7, ease: "none", scrollTrigger: { trigger: ".hotels__band", start: "top bottom", end: "bottom top", scrub: true } });

      /* contact ridges rise a touch */
      gsap.fromTo(".contact__ridges .r1", { y: 30 }, { y: 0, ease: "none", scrollTrigger: { trigger: ".contact", start: "top 80%", end: "bottom bottom", scrub: true } });
      gsap.fromTo(".contact__ridges .r2", { y: 18 }, { y: 0, ease: "none", scrollTrigger: { trigger: ".contact", start: "top 80%", end: "bottom bottom", scrub: true } });

      return function () {
        $$(".step").forEach(function (s) { s.classList.remove("is-on"); });
      };
    });
  }

  /* map motion is set up once the live data has rendered it */
  function animateMap() {
    if (!mapParts) return;
    var gsap = window.gsap;
    var lens = mapParts.masks.map(function (m) { return m.getTotalLength(); });
    if (!hasGSAP || reduce) return;
    mapParts.masks.forEach(function (m, i) { m.style.strokeDasharray = lens[i] + " " + lens[i]; m.style.strokeDashoffset = lens[i]; });
    gsap.set(mapParts.dots, { opacity: 0 });
    gsap.set(mapParts.pins, { opacity: 0, scale: 0.3, transformOrigin: "50% 50%" });
    gsap.set(mapParts.labels, { opacity: 0 });
    gsap.set([mapParts.home, mapParts.homeLbl], { opacity: 0 });

    window.ScrollTrigger.create({
      trigger: "#map", start: "top 82%", once: true,
      onEnter: function () {
        gsap.to(mapParts.dots, { opacity: 1, duration: 0.5, ease: "power1.out", stagger: { each: 0.0011 } });
        gsap.to([mapParts.home, mapParts.homeLbl], { opacity: 1, duration: 0.6, delay: 0.1 });
      }
    });

    var tl = gsap.timeline({ scrollTrigger: { trigger: "#map", start: "top 70%", end: "center 42%", scrub: 0.6 } });
    mapParts.masks.forEach(function (m, i) {
      var at = i * 0.18;
      tl.to(m, { strokeDashoffset: 0, duration: 1, ease: "none" }, at)
        .to(mapParts.pins[i], { opacity: 1, scale: 1, duration: 0.3, ease: "back.out(2)" }, at + 0.85)
        .to(mapParts.labels[i], { opacity: 1, duration: 0.3 }, at + 0.9);
    });
  }

  /* =================================================================
     BOOT
     ================================================================= */

  if (!hasGSAP) html.classList.add("no-gsap");
  safe("motion", startMotion);
  html.classList.add("motion-ok");
  safe("reveals", function () { observeReveals(doc); });
  safe("strip", setupStrip);
  onScroll();

  if (window.BPLive && window.BPLive.ready) {
    window.BPLive.ready.then(function (d) {
      safe("feed", function () { renderFeed(d); setupStrip(); });
      safe("countries", function () { renderCountries(d); });
      safe("age", function () { setAgeMax(d); });
      safe("map", function () { renderMap(d); animateMap(); });
      if (window.ScrollTrigger) window.ScrollTrigger.refresh();
      onScroll();
    });
  }

  window.addEventListener("load", function () {
    if (window.ScrollTrigger) window.ScrollTrigger.refresh();
    onScroll();
  });
})();
