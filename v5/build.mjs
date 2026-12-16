// V5 "Studio": writes v5/index.html from shared/content.js (window.BP) and shared/stats.json.
// The copy lives in content.js only. After changing it, run:  node v5/build.mjs
// Live numbers are only a no-JS fallback here: shared/live.js fills and animates them in the browser.
import { readFileSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import vm from "node:vm";

const here = (p) => fileURLToPath(new URL(p, import.meta.url));
const ctx = { window: {} };
vm.runInNewContext(readFileSync(here("../shared/content.js"), "utf8"), ctx);
const BP = ctx.window.BP;
const S = JSON.parse(readFileSync(here("../shared/stats.json"), "utf8"));

/* ---------- helpers ---------- */
const esc = (s) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
// wrap one word (last match) in a serif italic accent
const accent = (text, word) => {
  const t = esc(text);
  if (!word) return t;
  const w = esc(word), i = t.lastIndexOf(w);
  return i < 0 ? t : t.slice(0, i) + "<em>" + w + "</em>" + t.slice(i + w.length);
};
const src = (p) => "../" + p;
const full = (n) => Math.round(n).toLocaleString("en-US");
const compact = (n) => (n >= 1e6 ? (n / 1e6).toFixed(1).replace(/\.0$/, "") + "M" : n >= 1e3 ? (n / 1e3 >= 100 ? Math.round(n / 1e3) : (n / 1e3).toFixed(1).replace(/\.0$/, "")) + "K" : String(n));
const pct = (n) => n.toFixed(1).replace(/\.0$/, "") + "%";
const dateShort = (iso) => new Date(iso + "T12:00:00").toLocaleDateString("en-GB", { day: "numeric", month: "short" });
const dateLong = (iso) => new Date(iso).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });

const ICON = {
  arrow: '<svg class="i" viewBox="0 0 16 16" aria-hidden="true"><path d="M3 8h10M9 4l4 4-4 4" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  ext: '<svg class="i" viewBox="0 0 16 16" aria-hidden="true"><path d="M6 3h7v7M13 3 4 12" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  down: '<svg class="i" viewBox="0 0 16 16" aria-hidden="true"><path d="M8 3v10M4 9l4 4 4-4" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  copy: '<svg class="i" viewBox="0 0 16 16" aria-hidden="true"><rect x="5.5" y="5.5" width="8" height="8" rx="2" fill="none" stroke="currentColor" stroke-width="1.5"/><path d="M10.5 3.5v-.5a1.5 1.5 0 0 0-1.5-1.5H4A1.5 1.5 0 0 0 2.5 3v5A1.5 1.5 0 0 0 4 9.5h.5" fill="none" stroke="currentColor" stroke-width="1.5"/></svg>',
  check: '<svg class="i" viewBox="0 0 16 16" aria-hidden="true"><path d="m3.5 8.5 3 3 6-7" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  play: '<svg class="i" viewBox="0 0 16 16" aria-hidden="true"><path d="M5 3.5v9l7.5-4.5z" fill="currentColor"/></svg>',
  photo: '<svg class="i" viewBox="0 0 16 16" aria-hidden="true"><rect x="2" y="3" width="12" height="10" rx="2" fill="none" stroke="currentColor" stroke-width="1.5"/><circle cx="8" cy="8" r="2.4" fill="none" stroke="currentColor" stroke-width="1.5"/></svg>',
  ig: '<svg class="i" viewBox="0 0 16 16" aria-hidden="true"><rect x="2" y="2" width="12" height="12" rx="3.6" fill="none" stroke="currentColor" stroke-width="1.5"/><circle cx="8" cy="8" r="2.8" fill="none" stroke="currentColor" stroke-width="1.5"/><circle cx="11.6" cy="4.4" r=".9" fill="currentColor"/></svg>',
  pin: '<svg class="i" viewBox="0 0 16 16" aria-hidden="true"><path d="M8 14s4.5-4.2 4.5-7.5a4.5 4.5 0 0 0-9 0C3.5 9.8 8 14 8 14z" fill="none" stroke="currentColor" stroke-width="1.5"/><circle cx="8" cy="6.5" r="1.6" fill="currentColor"/></svg>',
  plus: '<svg class="i" viewBox="0 0 16 16" aria-hidden="true"><path d="M8 3v10M3 8h10" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/></svg>',
  left: '<svg class="i" viewBox="0 0 16 16" aria-hidden="true"><path d="M13 8H3M7 4 3 8l4 4" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  sun: '<svg class="i i-sun" viewBox="0 0 20 20" aria-hidden="true"><circle cx="10" cy="10" r="3.6" fill="none" stroke="currentColor" stroke-width="1.6"/><path d="M10 1.8v2M10 16.2v2M1.8 10h2M16.2 10h2M4.2 4.2l1.4 1.4M14.4 14.4l1.4 1.4M4.2 15.8l1.4-1.4M14.4 5.6l1.4-1.4" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/></svg>',
  moon: '<svg class="i i-moon" viewBox="0 0 20 20" aria-hidden="true"><path d="M16.5 12.2A7 7 0 0 1 7.8 3.5a7 7 0 1 0 8.7 8.7z" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"/></svg>'
};

/* ---------- logos: equal visual weight (same area, capped) ---------- */
const PNG = { "logo-avova.png": [480, 202], "logo-bergschloessl.png": [480, 186], "logo-coffeecup.png": [270, 201], "logo-jborn.png": [184, 240], "logo-kinder.png": [307, 85], "logo-nala.png": [640, 150], "logo-ommia.png": [300, 217], "logo-weleda.png": [400, 70] };
function ratio(file) {
  if (PNG[file]) return PNG[file][0] / PNG[file][1];
  const svg = readFileSync(here("../assets/logos/" + file), "utf8");
  const vb = svg.match(/viewBox="([^"]+)"/);
  if (vb) { const p = vb[1].trim().split(/[\s,]+/).map(Number); return p[2] / p[3]; }
  return 2;
}
// logos with solid backgrounds or inner detail: grayscale, never a flat silhouette
const KEEP = new Set(["logo-lego.svg", "logo-kaufland.svg", "logo-jborn.png"]);
// a few files carry wide transparent padding: nudge them up
const BOOST = { "logo-milka.svg": 1.35, "logo-ommia.png": 1.35, "logo-avova.png": 1.1, "logo-bergschloessl.png": 1.2, "logo-coffeecup.png": 1.1, "logo-goodevas.svg": 1.05 };
function logoImg(name, file, area, maxW, maxH, hidden) {
  const r = ratio(file), b = BOOST[file] || 1;
  let h = Math.sqrt(area / r) * b, w = h * r;
  if (w > maxW) { w = maxW; h = w / r; }
  if (h > maxH) { h = maxH; w = h * r; }
  return `<img src="${src("assets/logos/" + file)}" alt="${hidden ? "" : esc(name)}" width="${Math.round(w)}" height="${Math.round(h)}" loading="lazy" decoding="async" class="logo${KEEP.has(file) ? " logo--keep" : ""}">`;
}

/* ---------- live-number fallbacks (live.js replaces them) ---------- */
const A = S.audience;
const maxAge = Math.max(...A.age.map((a) => a.value));
const maxCtry = Math.max(...A.countries.map((a) => a.value));
const women = (A.gender.find((g) => g.label === "Women") || { value: 0 }).value;
const men = (A.gender.find((g) => g.label === "Men") || { value: 0 }).value;
const outsideNote = BP.audience.note.split(",")[0]; // "More than a quarter of the audience lives outside Romania"

/* ---------- photo descriptions (from shared/IMAGES.md) ---------- */
const ALT = {
  "assets/img/hero.jpeg": "The family of four on an alpine meadow path, a high mountain behind them on a sunny summer day",
  "assets/img/about.jpeg": "The family of four in a bright cream living room in warm daylight",
  "assets/img/hotels/food-03-pastries.jpg": "A tiered stand with croissants and muffins",
  "assets/img/hotels/food-02-bruschetta.jpg": "A bruschetta platter, close up",
  "assets/img/hotels/family-03-bed-play.jpg": "A dad and his child playing on a hotel bed in warm lamp light",
  "assets/img/hotels/bergschloessl-01-terrace-view.jpg": "A covered wooden terrace with a snowy mountain view, mum and child at the table",
  "assets/img/hotels/bergschloessl-02-pool-robe.jpg": "A woman in a white robe at the edge of the infinity pool, mountains and blue sky",
  "assets/img/hotels/bergschloessl-03-pool-swim.jpg": "The infinity pool with a valley view, a child swimming",
  "assets/img/hotels/bergschloessl-05-lounge-tree.jpg": "The hotel lounge with a Christmas tree in warm evening light",
  "assets/img/hotels/bergschloessl-07-ski.jpg": "A parent and child skiing on a sunny slope",
  "assets/img/hotels/bergschloessl-09-donkeys-child.jpg": "Mum and child in a blue beanie at the hotel stable",
  "assets/img/hotels/cover-ski-family.jpg": "Mum and two kids in ski gear cheering on a golden sunset slope",
  "assets/img/hotels/food-01-egg.jpg": "A breakfast egg station, a hand picking an egg",
  "assets/img/hotels/family-04-bed-jump.jpg": "Two kids jumping on a hotel bed",
  "assets/img/hotels/spaces-02-pool-mountains.jpg": "An outdoor pool with mountains and blue sky",
  "assets/img/hotels/rooms-03-espresso-danke.jpg": "An espresso and a card reading DANKE on a round table, seen from above",
  "assets/img/hotels/moments-01-balcony-tea.jpg": "A woman with tea on a balcony above a green garden and mountains",
  "assets/img/hotels/spaces-03-spa-tea.jpg": "A spa sign and a hand holding glasses of tea",
  "assets/img/hotels/winter-05-honey-breakfast.jpg": "Honey jars on a breakfast table by a snowy window"
};
const DIM = (p) => (/about\.jpeg$/.test(p) ? [1200, 1600] : /hero\.jpeg$/.test(p) ? [1200, 1500] : /cover-ski-family/.test(p) ? [1200, 1557] : /food-0[23]/.test(p) ? [720, 960] : /spaces-0/.test(p) ? [720, 1280] : /winter-0/.test(p) ? [720, 1030] : [720, 1080]);
const img = (p, cls = "", lazy = true, alt) => {
  const [w, h] = DIM(p);
  return `<img src="${src(p)}" alt="${esc(alt != null ? alt : ALT[p] || "")}" width="${w}" height="${h}"${lazy ? ' loading="lazy" decoding="async"' : ' decoding="async"'}${cls ? ` class="${cls}"` : ""}>`;
};

/* ---------- Instagram fallbacks (BPLive re-renders them) ---------- */
const reelsTile = (list) => list.filter((p) => p.type === "reel").slice(0, 3).map((p) => `
            <li><a class="reel" href="${esc(p.url)}" target="_blank" rel="noopener"><img src="${src(p.img)}" alt="" width="360" height="640" decoding="async"><span class="reel__badge">${ICON.play}Reel</span><span class="sr">${esc(p.label)}, Reel on Instagram (opens in a new tab)</span></a></li>`).join("");
const igGrid = (list) => list.slice(0, 8).map((p) => `
          <li class="ig__item" data-reveal><a class="ig__card glow" href="${esc(p.url)}" target="_blank" rel="noopener">
            <span class="ig__media"><img src="${src(p.img)}" alt="" width="${/ig-0[47]|ig-10/.test(p.img) ? 480 : 360}" height="640" loading="lazy" decoding="async"><span class="ig__type">${p.type === "reel" ? ICON.play + "Reel" : ICON.photo + "Photo"}</span></span>
            <span class="ig__meta"><span class="ig__label">${esc(p.label)}</span><time class="mono" datetime="${p.date}">${dateShort(p.date)}</time></span>
            <span class="sr">(opens Instagram in a new tab)</span>
          </a></li>`).join("");

const topicFor = { "Sponsored Reel": "Sponsored Reel", "Story package": "Stories", "Sponsored carousel": "Carousel", "Reel + Stories bundle": "Reel + Stories bundle", "UGC content": "UGC content", "Long-term partnership": "Long-term partnership" };
const featured = BP.services.items.find((s) => s.featured);
const nav = [["Numbers", "#audience"], ["About", "#about"], ["Content", "#pillars"], ["Brands", "#brands"], ["Services", "#services"], ["Hotels", "#hotels"], ["FAQ", "#faq"]];
const cssVersion = Date.now().toString(36);

/* ---------- page ---------- */
const html = `<!doctype html>
<!-- Generated by v5/build.mjs from shared/content.js. Edit the copy there (or the template in build.mjs), then run: node v5/build.mjs -->
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<meta name="robots" content="noindex, nofollow">
<title>${esc(BP.name)} · ${esc(BP.role)}, ${esc(BP.city)}</title>
<meta name="description" content="Media kit of ${esc(BP.name)} (${esc(BP.handle)}), Romanian-Italian family and lifestyle creator in Vienna: live Instagram numbers, audience, brand collaborations, packages and contact.">
<meta name="theme-color" content="#F2EDE6">
<script>window.BP_ROOT="../";</script>
<script>(function(){var d=document.documentElement,t=null;d.classList.add("js");try{t=localStorage.getItem("bp-v5-theme")}catch(e){}if(t!=="light"&&t!=="dark")t="light";d.setAttribute("data-theme",t);setTimeout(function(){if(!window.__bpV5)d.classList.add("no-anim")},2500)})();</script>
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Geist:wght@300..700&family=Geist+Mono:wght@400;500&family=Instrument+Serif:ital@0;1&display=swap">
<link rel="stylesheet" href="../shared/vendor/lenis.css">
<link rel="stylesheet" href="style.css?v=${cssVersion}">
<link rel="preload" as="image" href="../assets/img/hero.jpeg" fetchpriority="high">
<script src="../shared/content.js"></script>
<script src="../shared/live.js"></script>
<script src="../shared/vendor/gsap.min.js" defer></script>
<script src="../shared/vendor/ScrollTrigger.min.js" defer></script>
<script src="../shared/vendor/lenis.min.js" defer></script>
<script src="main.js?v=${cssVersion}" defer></script>
<script src="../shared/switcher.js" defer></script>
</head>
<body>
<a class="skip" href="#main">Skip to content</a>

<header class="hdr" id="hdr">
  <div class="hdr__in wrap">
    <a class="brand" href="#top" aria-label="${esc(BP.brand)}, back to top"><span class="brand__mark" aria-hidden="true">bP</span><span class="brand__name">by <em>Pricope</em></span></a>
    <nav class="nav" aria-label="Main">
      <ul>
${nav.map(([t, h]) => `        <li><a href="${h}" data-nav>${t}</a></li>`).join("\n")}
      </ul>
    </nav>
    <div class="hdr__act">
      <button class="icon-btn theme-btn" type="button" data-theme-toggle aria-pressed="false" aria-label="Dark mode">${ICON.sun}${ICON.moon}</button>
      <a class="btn btn--plum btn--sm hdr__cta" href="#contact">${esc(BP.hero.ctaPrimary)}</a>
      <button class="menu-btn" type="button" aria-expanded="false" aria-controls="mnav"><span class="menu-btn__lines" aria-hidden="true"></span><span class="menu-btn__t">Menu</span></button>
    </div>
  </div>
  <div class="mnav" id="mnav" hidden>
    <nav class="wrap" aria-label="Mobile">
      <ul>
${nav.map(([t, h], i) => `        <li><a href="${h}"><span class="mono">${String(i + 1).padStart(2, "0")}</span>${t}</a></li>`).join("\n")}
      </ul>
      <a class="btn btn--plum" href="#contact">${esc(BP.hero.ctaPrimary)} ${ICON.arrow}</a>
    </nav>
  </div>
</header>

<main id="main">

  <!-- ============ HERO BENTO ============ -->
  <section class="hero" id="top" aria-labelledby="hero-title">
    <div class="bento wrap">

      <div class="tile tile--head glow" data-reveal="hero">
        <div class="head__blob" aria-hidden="true"></div>
        <p class="kicker"><span class="kicker__dot" aria-hidden="true"></span>${esc(BP.hero.kicker)}</p>
        <div class="head__body">
          <h1 id="hero-title" class="h-hero">${accent(BP.hero.title, "Vienna.")}</h1>
          <p class="lede">${esc(BP.hero.lede)}</p>
          <div class="cta-row">
            <a class="btn btn--plum" href="#contact">${esc(BP.hero.ctaPrimary)} ${ICON.arrow}</a>
            <a class="btn btn--ghost" href="#audience">${esc(BP.hero.ctaSecondary)} ${ICON.down}</a>
          </div>
        </div>
      </div>

      <div class="tile tile--prof glow" data-reveal="hero" data-tilt>
        <div class="prof__media">
          ${img("assets/img/hero.jpeg", "prof__img", false).replace("<img ", '<img fetchpriority="high" ').replace(' decoding="async"', "")}
          <a class="glass-pill prof__handle" href="${esc(BP.instagram)}" target="_blank" rel="noopener">${ICON.ig}${esc(BP.handle)}<span class="sr"> on Instagram (opens in a new tab)</span></a>
        </div>
        <div class="prof__body">
          <p class="prof__name">${esc(BP.name)}</p>
          <p class="prof__role">${esc(BP.role)} · ${esc(BP.city)}</p>
          <ul class="chips chips--lang" aria-label="Languages">
            ${["RO", "IT", "EN", "DE"].map((c, i) => `<li><abbr title="${esc(BP.languages.list[i])}">${c}</abbr></li>`).join("")}
          </ul>
        </div>
      </div>

      <div class="tile tile--foll stat glow lift" data-reveal="hero" id="numbers">
        <div class="tile__top">
          <h2 class="label">Followers</h2>
          <span class="live-pill"><span class="pulse" aria-hidden="true"></span>Live</span>
        </div>
        <p class="stat__num"><span data-live="followers" data-format="full" data-duration="1800">${full(S.followers)}</span></p>
        <p class="stat__foot mono">${esc(BP.numbers.liveLabel)} · updated <time data-live-updated>${dateLong(S.updated)}</time></p>
      </div>

      <div class="tile tile--view stat glow lift" data-reveal="hero">
        <div class="tile__top">
          <h2 class="label">Views · last 30 days</h2>
          <span class="mono muted"><span data-live="posts" data-format="full">${full(S.posts)}</span> posts</span>
        </div>
        <p class="stat__num"><span data-live="views30d" data-format="compact" data-duration="1800">${compact(S.views30d)}</span></p>
        <div class="reach-bars" style="--max:${(S.views30d / 100).toFixed(2)}" aria-hidden="true">
          <div class="rb"><span class="rb__k mono">Followers</span><span class="rb__track" data-live-bar="followers" style="--v:${(S.followers / 100).toFixed(2)}"><span class="rb__fill rb__fill--f"></span></span></div>
          <div class="rb"><span class="rb__k mono">Views</span><span class="rb__track" data-live-bar="views30d" style="--v:${(S.views30d / 100).toFixed(2)}"><span class="rb__fill"></span></span></div>
        </div>
      </div>

      <div class="tile tile--aud glow lift" id="audience" data-reveal="hero">
        <div class="tile__top">
          <h2 class="label">${esc(BP.audience.eyebrow)}</h2>
          <span class="mono muted src-note">${esc(BP.numbers.source)}</span>
        </div>
        <p class="tile__title">${esc(BP.audience.title)}</p>
        <div class="aud">
          <figure class="donut">
            <svg viewBox="0 0 120 120" aria-hidden="true">
              <circle class="donut__track" cx="60" cy="60" r="48"/>
              <circle class="donut__arc" cx="60" cy="60" r="48" pathLength="100" data-live-bar="gender:Women" style="--v:${(women / 100).toFixed(3)}"/>
            </svg>
            <figcaption class="donut__cap"><span class="donut__val" data-live="gender:Women" data-format="pct">${pct(women)}</span><span class="donut__k">women</span></figcaption>
          </figure>
          <div class="aud__side">
            <ul class="legend">
              <li><span class="sw sw--w" aria-hidden="true"></span>Women <b data-live="gender:Women" data-format="pct">${pct(women)}</b></li>
              <li><span class="sw sw--m" aria-hidden="true"></span>Men <b data-live="gender:Men" data-format="pct">${pct(men)}</b></li>
            </ul>
            <h3 class="label label--sm">Age</h3>
            <ul class="bars" style="--max:${(maxAge / 100).toFixed(3)}">
${A.age.map((a) => `              <li class="bar${a.value === maxAge ? " bar--top" : ""}"><span class="bar__k mono">${esc(a.label)}</span><span class="bar__track" data-live-bar="age:${esc(a.label)}" style="--v:${(a.value / 100).toFixed(3)}"><span class="bar__fill"></span></span><span class="bar__v" data-live="age:${esc(a.label)}" data-format="pct">${pct(a.value)}</span></li>`).join("\n")}
            </ul>
          </div>
        </div>
      </div>

      <div class="tile tile--ctry glow lift" data-reveal="hero">
        <div class="tile__top"><h2 class="label">Top countries</h2></div>
        <ul class="bars bars--ctry" style="--max:${(maxCtry / 100).toFixed(3)}">
${A.countries.map((c) => `          <li class="bar${c.value === maxCtry ? " bar--top" : ""}"><span class="bar__k"><span class="code mono">${esc(c.code)}</span>${esc(c.label)}</span><span class="bar__v" data-live="countries:${esc(c.code)}" data-format="pct">${pct(c.value)}</span><span class="bar__track" data-live-bar="countries:${esc(c.code)}" style="--v:${(c.value / 100).toFixed(3)}"><span class="bar__fill"></span></span></li>`).join("\n")}
        </ul>
        <p class="ctry__foot"><b data-live="outsideRomania" data-format="pct">${pct(S.outsideRomania)}</b><span>${esc(outsideNote)}.</span></p>
      </div>

      <div class="tile tile--reel glow lift" data-reveal="hero">
        <div class="tile__top">
          <h2 class="label">Latest Reels</h2>
          <a class="link-sm" href="#instagram">All posts ${ICON.arrow}</a>
        </div>
        <ul class="reels" data-reels>${reelsTile(S.latest)}
        </ul>
      </div>

      <div class="tile tile--brand glow lift" data-reveal="hero">
        <div class="tile__top">
          <h2 class="label">${esc(BP.brands.eyebrow)}</h2>
          <a class="link-sm" href="#brands">All brands ${ICON.arrow}</a>
        </div>
        <div class="marquee">
          <ul class="marquee__list" aria-label="Brand partners">
            ${BP.brands.logos.map(([n, f]) => `<li>${logoImg(n, f, 1500, 104, 38, false)}</li>`).join("")}
          </ul>
          <ul class="marquee__list" aria-hidden="true">
            ${BP.brands.logos.map(([n, f]) => `<li>${logoImg(n, f, 1500, 104, 38, true)}</li>`).join("")}
          </ul>
        </div>
        <p class="brand__foot">${esc(BP.brands.repeat)}</p>
      </div>

      <div class="tile tile--pack glow lift" data-reveal="hero">
        <div class="tile__top"><span class="badge badge--light">${esc(featured.badge)}</span></div>
        <div>
          <h2 class="pack__title">${esc(featured.title)}</h2>
          <p class="pack__text">${esc(featured.text)}</p>
          <p class="pack__pt">${ICON.check}${esc(featured.points[0])}</p>
        </div>
        <a class="pack__link stretched" href="#services">All packages ${ICON.arrow}</a>
      </div>

      <div class="tile tile--mail glow lift" data-reveal="hero">
        <div class="tile__top"><h2 class="label">${esc(BP.contact.eyebrow)}</h2></div>
        <div class="mail">
          <a class="mail__addr" href="mailto:${esc(BP.email)}">${esc(BP.email)}</a>
          <div class="copy">
            <button class="copy-btn" type="button" data-copy="${esc(BP.email)}">${ICON.copy}<span class="copy-btn__t">Copy email</span></button>
            <span class="copy-status sr" role="status"></span>
          </div>
        </div>
        <p class="mail__note">${esc(BP.contact.reply)}</p>
      </div>

    </div>
  </section>

  <!-- ============ REACH + LANGUAGES ============ -->
  <section class="reach section" id="reach" aria-labelledby="reach-title">
    <div class="wrap">
      <div class="reach__head">
        <p class="eyebrow" data-reveal>${esc(BP.numbers.eyebrow)}</p>
        <h2 class="statement" id="reach-title" data-words>${esc(BP.numbers.title)}</h2>
        <p class="reach__note" data-reveal>${esc(BP.numbers.note)}</p>
      </div>

      <div class="lang card glow" data-reveal>
        <div class="lang__text">
          <p class="eyebrow">Languages</p>
          <h3 class="h3">${accent(BP.languages.title, "four")}</h3>
          <p>${esc(BP.languages.text)}</p>
        </div>
        <ul class="lang__list">
${BP.languages.list.map((l, i) => `          <li><span class="mono">${["RO", "IT", "EN", "DE"][i]}</span><span class="lang__name">${esc(l)}</span></li>`).join("\n")}
        </ul>
      </div>
    </div>
  </section>

  <!-- ============ ABOUT ============ -->
  <section class="about section" id="about" aria-labelledby="about-title">
    <div class="wrap about__grid">
      <div class="about__media">
        <figure class="photo-frame" data-tilt data-reveal>${img("assets/img/about.jpeg", "about__img")}</figure>
      </div>
      <div class="about__body">
        <p class="eyebrow" data-reveal>${esc(BP.about.eyebrow)}</p>
        <h2 class="h2" id="about-title" data-reveal>${accent(BP.about.title, "in-between.")}</h2>
        <p class="about__lead" data-reveal>${esc(BP.about.paragraphs[0])}</p>
        <p data-reveal>${esc(BP.about.paragraphs[1])}</p>
        <blockquote class="pull" data-reveal><p>${esc(BP.about.quote)}</p></blockquote>
        <dl class="facts" data-reveal-group>
${BP.about.facts.map((f) => `          <div class="fact card glow lift" data-reveal><dt class="mono">${esc(f.k)}</dt><dd>${esc(f.v)}</dd></div>`).join("\n")}
        </dl>
      </div>
    </div>
  </section>

  <!-- ============ PILLARS (tabs) ============ -->
  <section class="pillars section" id="pillars" aria-labelledby="pillars-title">
    <div class="wrap">
      <div class="sec-head">
        <div>
          <p class="eyebrow" data-reveal>${esc(BP.pillars.eyebrow)}</p>
          <h2 class="h2" id="pillars-title" data-reveal>${accent(BP.pillars.title, "days")}</h2>
        </div>
      </div>
      <div class="tabs card" data-tabs data-reveal>
        <div class="tabs__list" role="tablist" aria-label="Content pillars" aria-orientation="vertical">
          <span class="tabs__ind" aria-hidden="true"></span>
${BP.pillars.items.map((p, i) => `          <button class="tab" type="button" role="tab" id="tab-${i + 1}" aria-controls="panel-${i + 1}" aria-selected="${i === 0}" tabindex="${i === 0 ? 0 : -1}"><span class="tab__n mono">${esc(p.n)}</span><span class="tab__t">${esc(p.title)}</span><span class="tab__s">${esc(p.short)}</span></button>`).join("\n")}
        </div>
        <div class="tabs__panels">
${BP.pillars.items.map((p, i) => `          <div class="panel${i === 0 ? " is-active" : ""}" role="tabpanel" id="panel-${i + 1}" aria-labelledby="tab-${i + 1}" tabindex="0">
            <figure class="panel__media">${img(p.img, "panel__img")}</figure>
            <div class="panel__txt">
              <p class="panel__n" aria-hidden="true">${esc(p.n)}</p>
              <h3 class="panel__t">${esc(p.title)}</h3>
              <p class="panel__s">${esc(p.short)}</p>
              <p>${esc(p.text)}</p>
            </div>
          </div>`).join("\n")}
        </div>
      </div>
    </div>
  </section>

  <!-- ============ BRANDS ============ -->
  <section class="brands section" id="brands" aria-labelledby="brands-title">
    <div class="wrap">
      <div class="sec-head">
        <div>
          <p class="eyebrow" data-reveal>${esc(BP.brands.eyebrow)}</p>
          <h2 class="h2" id="brands-title" data-reveal>${accent(BP.brands.title, "home.")}</h2>
        </div>
        <ul class="chips chips--line" aria-label="Categories" data-reveal>
          ${BP.brands.categories.map((c) => `<li>${esc(c)}</li>`).join("")}
        </ul>
      </div>
      <ul class="logo-grid" data-reveal-group>
${BP.brands.logos.map(([n, f]) => `        <li class="logo-cell glow${BP.brands.repeatNames.includes(n) ? " logo-cell--repeat" : ""}" data-reveal>${logoImg(n, f, 2600, 132, 58, false)}${BP.brands.repeatNames.includes(n) ? '<span class="logo-cell__tag mono">Repeat</span>' : ""}</li>`).join("\n")}
        <li class="logo-cell logo-cell--note" data-reveal><span class="mono">Repeat partners</span><span class="logo-cell__names">${BP.brands.repeatNames.map(esc).join(" · ")}</span></li>
      </ul>
      <p class="brands__repeat" data-reveal>${esc(BP.brands.repeat)}</p>
    </div>
  </section>

  <!-- ============ CASE STUDY ============ -->
  <section class="case section" id="case" aria-labelledby="case-title">
    <div class="wrap">
      <article class="case__card card">
        <div class="case__head">
          <div>
            <p class="eyebrow" data-reveal>${esc(BP.caseStudy.eyebrow)}</p>
            <h2 class="h2" id="case-title" data-reveal>${accent(BP.caseStudy.title, "Bergschlössl")}</h2>
          </div>
          <div class="case__info" data-reveal>
            <p class="case__place mono">${ICON.pin}${esc(BP.caseStudy.place)}</p>
            <p>${esc(BP.caseStudy.text)}</p>
            <div class="case__logo">${logoImg("Hotel Bergschlössl", "logo-bergschloessl.png", 5200, 190, 70, false)}</div>
          </div>
        </div>
        <ul class="strip" data-strip>
${BP.caseStudy.images.map((p, i) => `          <li class="strip__item"${i === 0 ? ' data-active' : ""}><figure>${img(p, "strip__img")}</figure></li>`).join("\n")}
        </ul>
      </article>
    </div>
  </section>

  <!-- ============ SERVICES ============ -->
  <section class="services section" id="services" aria-labelledby="services-title">
    <div class="wrap">
      <div class="sec-head">
        <div>
          <p class="eyebrow" data-reveal>${esc(BP.services.eyebrow)}</p>
          <h2 class="h2" id="services-title" data-reveal>${accent(BP.services.title, "season")}</h2>
        </div>
        <p class="sec-note" data-reveal>${esc(BP.services.note)}</p>
      </div>
      <ul class="svc-grid" data-reveal-group>
${BP.services.items.map((s, i) => `        <li class="svc card glow lift${s.featured ? " svc--feat" : ""}" data-reveal>
          <div class="svc__top"><span class="svc__n mono">${String(i + 1).padStart(2, "0")}</span>${s.featured ? `<span class="badge badge--light">${esc(s.badge)}</span>` : ""}</div>
          <h3 class="svc__t">${esc(s.title)}</h3>
          <p class="svc__p">${esc(s.text)}</p>
          <ul class="svc__pts">
${s.points.map((pt) => `            <li>${ICON.check}<span>${esc(pt)}</span></li>`).join("\n")}
          </ul>
          <a class="svc__cta" href="#contact" data-topic="${esc(topicFor[s.title] || "")}">Ask about this ${ICON.arrow}</a>
        </li>`).join("\n")}
      </ul>
    </div>
  </section>

  <!-- ============ PROCESS ============ -->
  <section class="process section" id="process" aria-labelledby="process-title">
    <div class="wrap">
      <div class="sec-head">
        <div>
          <p class="eyebrow" data-reveal>${esc(BP.process.eyebrow)}</p>
          <h2 class="h2" id="process-title" data-reveal>${accent(BP.process.title, "on time.")}</h2>
        </div>
      </div>
      <div class="steps" data-steps>
        <div class="steps__line" aria-hidden="true"><span class="steps__fill"></span></div>
        <ol class="steps__list">
${BP.process.steps.map((s) => `          <li class="step" data-reveal><span class="step__dot mono" aria-hidden="true">${esc(s.n)}</span><h3 class="step__t"><span class="sr">Step ${esc(s.n)}: </span>${esc(s.title)}</h3><p>${esc(s.text)}</p></li>`).join("\n")}
        </ol>
      </div>
    </div>
  </section>

  <!-- ============ HOTELS ============ -->
  <section class="hotels section" id="hotels" aria-labelledby="hotels-title">
    <div class="wrap">
      <div class="hotels__card card">
        <div class="hotels__top">
          <div class="hotels__intro">
            <p class="eyebrow" data-reveal>${esc(BP.hotels.eyebrow)}</p>
            <h2 class="h2" id="hotels-title" data-reveal>${accent(BP.hotels.title, "family’s")}</h2>
            <p data-reveal>${esc(BP.hotels.text)}</p>
            <div class="cta-row" data-reveal>
              <a class="btn btn--plum" href="${esc(BP.hotels.url)}" target="_blank" rel="noopener">${esc(BP.hotels.cta)} ${ICON.ext}<span class="sr"> (opens in a new tab)</span></a>
              <a class="btn btn--ghost" href="#contact" data-topic="Hotel content">Hotel inquiry ${ICON.arrow}</a>
            </div>
          </div>
          <dl class="deliv" data-reveal-group>
${BP.hotels.deliverables.map((x) => `            <div class="deliv__item" data-reveal><dt>${esc(x.title)}</dt><dd>${esc(x.text)}</dd></div>`).join("\n")}
          </dl>
        </div>
        <div class="gallery">
          <div class="gallery__bar">
            <p class="mono muted">Hotel portfolio · ${BP.hotels.gallery.length} photos</p>
            <div class="gallery__btns">
              <button class="icon-btn" type="button" data-gal="-1" aria-label="Previous photos" aria-controls="gal-track">${ICON.left}</button>
              <button class="icon-btn" type="button" data-gal="1" aria-label="Next photos" aria-controls="gal-track">${ICON.arrow}</button>
            </div>
          </div>
          <ul class="gallery__track" id="gal-track" tabindex="0" aria-label="Hotel portfolio photos" data-lenis-prevent-horizontal>
${BP.hotels.gallery.map((g) => `            <li class="gal"><figure>${img(g.src, "gal__img")}<figcaption>${esc(g.label)}</figcaption></figure></li>`).join("\n")}
          </ul>
        </div>
      </div>
    </div>
  </section>

  <!-- ============ INSTAGRAM ============ -->
  <section class="insta section" id="instagram" aria-labelledby="insta-title">
    <div class="wrap insta__grid">
      <div class="insta__intro">
        <p class="eyebrow" data-reveal><span class="pulse" aria-hidden="true"></span>${esc(BP.numbers.liveLabel)}</p>
        <h2 class="h2" id="insta-title" data-reveal>Latest from <em>Instagram.</em></h2>
        <p class="muted" data-reveal>Updated <time data-live-updated>${dateLong(S.updated)}</time></p>
        <a class="btn btn--ghost" href="${esc(BP.instagram)}" target="_blank" rel="noopener" data-reveal>${ICON.ig} Follow ${esc(BP.handle)}<span class="sr"> (opens in a new tab)</span></a>
      </div>
      <ul class="ig" data-ig data-reveal-group>${igGrid(S.latest)}
      </ul>
    </div>
  </section>

  <!-- ============ FAQ ============ -->
  <section class="faq section" id="faq" aria-labelledby="faq-title">
    <div class="wrap faq__grid">
      <div class="faq__intro">
        <p class="eyebrow" data-reveal>FAQ</p>
        <h2 class="h2" id="faq-title" data-reveal>Good to <em>know.</em></h2>
        <p class="muted" data-reveal>${esc(BP.contact.reply)}</p>
      </div>
      <div class="faq__list" data-faq>
${BP.faq.map((f, i) => `        <div class="qa" data-reveal>
          <h3 class="qa__h"><button class="qa__btn" type="button" id="qa-b-${i + 1}" aria-expanded="false" aria-controls="qa-p-${i + 1}"><span>${esc(f.q)}</span><span class="qa__icon" aria-hidden="true">${ICON.plus}</span></button></h3>
          <div class="qa__p" id="qa-p-${i + 1}" role="region" aria-labelledby="qa-b-${i + 1}"><div class="qa__inner"><p>${esc(f.a)}</p></div></div>
        </div>`).join("\n")}
      </div>
    </div>
  </section>

  <!-- ============ CONTACT ============ -->
  <section class="contact section" id="contact" aria-labelledby="contact-title">
    <div class="wrap">
      <div class="contact__card card">
        <div class="contact__info">
          <p class="eyebrow" data-reveal>${esc(BP.contact.eyebrow)}</p>
          <h2 class="h2" id="contact-title" data-reveal>${accent(BP.contact.title, "day?")}</h2>
          <p class="contact__text" data-reveal>${esc(BP.contact.text)}</p>
          <div class="contact__mail" data-reveal>
            <a class="contact__addr" href="mailto:${esc(BP.email)}">${esc(BP.email)}</a>
            <div class="copy">
              <button class="copy-btn copy-btn--lg" type="button" data-copy="${esc(BP.email)}">${ICON.copy}<span class="copy-btn__t">Copy email</span></button>
              <span class="copy-status sr" role="status"></span>
            </div>
          </div>
          <div class="contact__meta" data-reveal>
            <a class="glass-pill glass-pill--line" href="${esc(BP.instagram)}" target="_blank" rel="noopener">${ICON.ig}${esc(BP.handle)}<span class="sr"> on Instagram (opens in a new tab)</span></a>
            <p class="contact__reply"><span class="pulse" aria-hidden="true"></span>${esc(BP.contact.reply)}</p>
          </div>
        </div>
        <form class="form" id="contact-form" data-reveal>
          <div class="form__row">
            <div class="field"><label for="f-name">Name</label><input id="f-name" name="name" type="text" autocomplete="name" required></div>
            <div class="field"><label for="f-brand">Brand <span class="opt">optional</span></label><input id="f-brand" name="brand" type="text" autocomplete="organization"></div>
          </div>
          <div class="form__row">
            <div class="field"><label for="f-email">Email</label><input id="f-email" name="email" type="email" autocomplete="email" required></div>
            <div class="field"><label for="f-topic">Topic</label>
              <div class="select"><select id="f-topic" name="topic">
${BP.contact.formTopics.map((t) => `                <option>${esc(t)}</option>`).join("\n")}
              </select></div>
            </div>
          </div>
          <div class="field"><label for="f-msg">Message</label><textarea id="f-msg" name="message" rows="5" required placeholder="Brand name, campaign brief and timeline"></textarea></div>
          <div class="form__foot">
            <button class="btn btn--plum" type="submit">Write the email ${ICON.arrow}</button>
            <p class="form__hint">Opens your email app with everything filled in, addressed to ${esc(BP.email)}.</p>
          </div>
          <p class="form__status" role="status" aria-live="polite"></p>
        </form>
      </div>
    </div>
  </section>

</main>

<footer class="ftr">
  <div class="wrap ftr__in">
    <p class="ftr__brand"><span class="brand__mark" aria-hidden="true">bP</span>${esc(BP.footer.left)}</p>
    <ul class="ftr__links">
${BP.footer.links.map(([t, h]) => `      <li><a href="${esc(h)}">${esc(t)}</a></li>`).join("\n")}
      <li><a href="${esc(BP.instagram)}" target="_blank" rel="noopener">Instagram<span class="sr"> (opens in a new tab)</span></a></li>
      <li><a href="#top">Back to top</a></li>
    </ul>
  </div>
</footer>
</body>
</html>
`;

writeFileSync(here("index.html"), html);
console.log("wrote v5/index.html", (html.length / 1024).toFixed(1) + " KB");
