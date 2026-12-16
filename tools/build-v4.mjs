// Generator for v4/index.html ("A Day With Us").
// Renders every piece of copy from shared/content.js (window.BP) into static HTML,
// so the page reads fully without JavaScript and the copy stays one source of truth.
import { readFileSync, writeFileSync, readdirSync } from "node:fs";
import vm from "node:vm";

const ROOT = new URL("../", import.meta.url).pathname; // project root
const ctx = { window: {} };
vm.createContext(ctx);
vm.runInContext(readFileSync(ROOT + "shared/content.js", "utf8"), ctx);
const BP = ctx.window.BP;
const stats = JSON.parse(readFileSync(ROOT + "shared/stats.json", "utf8"));

const esc = (s) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
const A = (p) => "../" + p;

// image sizes (checked with sips)
const DIM = {
  "assets/img/hero.jpeg": [1200, 1500], "assets/img/about.jpeg": [1200, 1600],
  "assets/img/hotels/cover-ski-family.jpg": [1200, 1557],
  "assets/img/hotels/food-02-bruschetta.jpg": [720, 960], "assets/img/hotels/food-03-pastries.jpg": [720, 960],
  "assets/img/hotels/bergschloessl-05-lounge-tree.jpg": [720, 1079],
  "assets/img/hotels/winter-05-honey-breakfast.jpg": [720, 1030],
  "assets/img/hotels/spaces-02-pool-mountains.jpg": [720, 1280]
};
const dim = (p) => DIM[p] || (p.includes("/family-") || p.includes("/rooms-") || p.includes("/moments-") ? [720, 1081] : [720, 1080]);
function img(p, alt, { eager = false, cls = "", sizes = "", extra = "" } = {}) {
  const [w, h] = dim(p);
  return `<img${cls ? ` class="${cls}"` : ""} src="${A(p)}" width="${w}" height="${h}" alt="${esc(alt)}"${eager ? ' fetchpriority="high" decoding="async"' : ' loading="lazy" decoding="async"'}${sizes ? ` sizes="${sizes}"` : ""}${extra}>`;
}

// logo sizes: viewBox for SVG, IHDR for PNG
function logoRatio(file) {
  const f = ROOT + "assets/logos/" + file;
  if (file.endsWith(".png")) {
    const b = readFileSync(f);
    return [b.readUInt32BE(16), b.readUInt32BE(20)];
  }
  const s = readFileSync(f, "utf8");
  const m = s.match(/viewBox="([^"]+)"/);
  const v = m[1].trim().split(/[\s,]+/).map(Number);
  return [v[2], v[3]];
}

// ---- small SVG parts
const MOON = "M-0.35 -3.48A3.5 3.5 0 1 0 3.25 1.31A3 3 0 0 1 -0.35 -3.48Z";
const ico = {
  arrow: '<svg class="i" viewBox="0 0 16 16" aria-hidden="true" focusable="false"><path d="M2.5 8h10.5M9 4l4 4-4 4"/></svg>',
  ext: '<svg class="i" viewBox="0 0 16 16" aria-hidden="true" focusable="false"><path d="M5 11l6.5-6.5M6 4.5h5.5V10"/></svg>',
  copy: '<svg class="i" viewBox="0 0 16 16" aria-hidden="true" focusable="false"><rect x="5.5" y="5.5" width="8" height="8" rx="2"/><path d="M10.5 3.5v-.5a1.5 1.5 0 0 0-1.5-1.5H4A1.5 1.5 0 0 0 2.5 3v5A1.5 1.5 0 0 0 4 9.5h.5"/></svg>',
  ig: '<svg class="i" viewBox="0 0 16 16" aria-hidden="true" focusable="false"><rect x="2" y="2" width="12" height="12" rx="3.5"/><circle cx="8" cy="8" r="2.8"/><circle cx="11.6" cy="4.4" r=".6" class="fill"/></svg>',
  plus: '<svg class="i faq__icon" viewBox="0 0 16 16" aria-hidden="true" focusable="false"><path d="M3 8h10"/><path class="v" d="M8 3v10"/></svg>'
};

function chapter(name, t, { moon = false, big = false } = {}) {
  const x = (17 - 14 * Math.cos(Math.PI * t)).toFixed(2);
  const y = (16 - 14 * Math.sin(Math.PI * t)).toFixed(2);
  const mark = moon
    ? `<path class="chapter__moon" transform="translate(${x} ${y}) scale(.85)" d="${MOON}"/>`
    : `<circle class="chapter__sun" cx="${x}" cy="${y}" r="2.6"/>`;
  return `<p class="chapter${big ? " chapter--big" : ""}"><svg class="chapter__arc" viewBox="0 0 34 18" width="34" height="18" aria-hidden="true" focusable="false"><path class="chapter__path" d="M3 16.5A14 14 0 0 1 31 16.5"/><path class="chapter__horizon" d="M0 16.5h34"/>${mark}</svg><span>${name}</span></p>`;
}

const tones = { dawn: 1, morning: 1, midday: 1, afternoon: 1, golden: 1, dusk: 1, evening: 1 };
function sec({ id, cls, tone, clock, chapterName, next, label, extra = "" }) {
  return `<section class="sec ${cls}" id="${id}" data-tone="${tone}" data-clock="${clock}"${chapterName ? ` data-chapter="${chapterName}"` : ""}${next ? ` style="--tone-next: var(--${next})"` : ""}${label ? ` aria-labelledby="${label}"` : ""}${extra}>`;
}

// ---------- sections
const h = BP.hero, ab = BP.about, nu = BP.numbers, au = BP.audience, la = BP.languages;
const pi = BP.pillars, br = BP.brands, cs = BP.caseStudy, sv = BP.services, pr = BP.process;
const ho = BP.hotels, ct = BP.contact;

// pillar visuals (real photos from IMAGES.md, one per pillar, no repeats with hero/about)
const PILLAR_IMG = [
  ["assets/img/hotels/family-03-bed-play.jpg", "Dad and one of the kids playing on a bed in warm lamp light"],
  ["assets/img/hotels/food-03-pastries.jpg", "A tiered stand of croissants and muffins"],
  ["assets/img/hotels/family-01-suitcase.jpg", "A small child pulling a suitcase at a hotel entrance in autumn"],
  ["assets/img/hotels/food-02-bruschetta.jpg", "A platter of bruschetta, close up"],
  ["assets/img/hotels/family-04-bed-jump.jpg", "Two kids jumping on a hotel bed"],
  ["assets/img/hotels/bergschloessl-05-lounge-tree.jpg", "A hotel lounge with a lit Christmas tree in warm evening light"]
];

const heroTitle = `<h1 class="hero__title" id="hero-title" aria-label="${esc(h.title)}"><span class="line" aria-hidden="true"><span>Real family</span></span><span class="line" aria-hidden="true"><span>life, <em>from</em></span></span><span class="line" aria-hidden="true"><span><em>Vienna.</em></span></span></h1>`;

const header = `
<a class="skip" href="#main">Skip to content</a>
<header class="site-head" id="site-head">
  <div class="capsule">
    <a class="brand" href="#top" aria-label="by Pricope, back to the top"><em>by</em> Pricope</a>
    <nav class="nav" aria-label="Main">
      <ul>
        <li><a href="#about">About</a></li>
        <li><a href="#numbers">Numbers</a></li>
        <li><a href="#make">What I make</a></li>
        <li><a href="#brands">Brands</a></li>
        <li><a href="#services">Services</a></li>
        <li><a href="#faq">FAQ</a></li>
      </ul>
    </nav>
    <div class="clock" aria-hidden="true">
      <svg class="clock__svg" viewBox="0 0 60 32" width="60" height="32" focusable="false">
        <path class="clock__horizon" d="M1 28.5h58"/>
        <path class="clock__arc" d="M6 28.5A24 24 0 0 1 54 28.5"/>
        <path class="clock__trail" d="M6 28.5A24 24 0 0 1 54 28.5" pathLength="100"/>
        <g class="clock__body" transform="translate(6 28.5)">
          <circle class="clock__halo" r="6.5"/>
          <circle class="clock__sun" r="3.6"/>
          <path class="clock__moon" d="${MOON}"/>
        </g>
      </svg>
      <span class="clock__read"><span class="clock__time">06:30</span><span class="clock__label">Morning</span></span>
    </div>
    <a class="btn btn--solid btn--sm head-cta" href="#contact"><span>${esc(h.ctaPrimary)}</span></a>
    <button class="menu-btn" type="button" aria-expanded="false" aria-controls="menu"><span class="menu-btn__lines" aria-hidden="true"></span><span class="menu-btn__text">Menu</span></button>
  </div>
  <div class="menu" id="menu" hidden>
    <ul>
      <li><a href="#about">About</a></li>
      <li><a href="#numbers">Numbers</a></li>
      <li><a href="#make">What I make</a></li>
      <li><a href="#brands">Brands</a></li>
      <li><a href="#services">Services</a></li>
      <li><a href="#faq">FAQ</a></li>
    </ul>
    <a class="btn btn--solid" href="#contact"><span>${esc(h.ctaPrimary)}</span></a>
  </div>
</header>`;

const hero = `
${sec({ id: "top", cls: "hero", tone: "dawn", clock: "06:30", chapterName: "Morning", next: "morning", label: "hero-title" })}
  <div class="hero__sun" aria-hidden="true"></div>
  <div class="wrap hero__grid">
    <div class="hero__copy">
      <div data-intro>${chapter("Morning", 0.1)}</div>
      <p class="kicker" data-intro>${esc(h.kicker)}</p>
      ${heroTitle}
      <p class="lede" data-intro>${esc(h.lede)}</p>
      <div class="cta-row" data-intro>
        <a class="btn btn--solid" href="#contact"><span>${esc(h.ctaPrimary)}</span>${ico.arrow}</a>
        <a class="btn btn--ghost" href="#numbers"><span>${esc(h.ctaSecondary)}</span></a>
      </div>
      <p class="hero__live" data-intro>
        <span class="pulse" aria-hidden="true"></span>
        <span><strong data-live="followers">${stats.followers.toLocaleString("en-US")}</strong> followers</span>
        <span class="sep" aria-hidden="true">·</span>
        <span><strong data-live="views30d" data-format="compact">340.7K</strong> views in 30 days</span>
      </p>
    </div>
    <figure class="hero__media" data-intro-media>
      <div class="hero__frame">
        <div class="hero__zoom">${img("assets/img/hero.jpeg", "Cristina with her husband and their two children on an alpine meadow path, a high mountain behind them", { eager: true, sizes: "(min-width: 900px) 40vw, 100vw" })}</div>
        <figcaption class="hand hero__hand">${esc(BP.name)}<small>${esc(BP.handle)}</small></figcaption>
      </div>
    </figure>
  </div>
</section>`;

const about = `
${sec({ id: "about", cls: "about", tone: "morning", clock: "08:00", label: "about-title" })}
  <div class="wrap about__grid">
    <figure class="about__media media" data-reveal>
      ${img("assets/img/about.jpeg", "The family of four together on a sofa in a bright, cream-coloured living room", { sizes: "(min-width: 900px) 40vw, 100vw" })}
    </figure>
    <div class="about__copy">
      <p class="eyebrow" data-reveal>${esc(ab.eyebrow)}</p>
      <h2 class="h2" id="about-title" data-reveal>Less highlight reel. <em>More honest in-between.</em></h2>
      <div class="about__text">
        <p class="about__lead" data-reveal>${esc(ab.paragraphs[0])}</p>
        <p data-reveal>${esc(ab.paragraphs[1])}</p>
      </div>
      <dl class="facts" data-reveal>
        ${ab.facts.map((f) => `<div class="fact"><dt>${esc(f.k)}</dt><dd>${esc(f.v)}</dd></div>`).join("\n        ")}
      </dl>
      <blockquote class="about__quote" data-reveal><p>${esc(ab.quote)}</p></blockquote>
    </div>
  </div>
</section>`;

const bar = (key, label, value) => `
          <div class="bar-row">
            <span class="bar-row__label">${esc(label)}</span>
            <span class="bar" data-live-bar="${key}" style="--v:${(value / 100).toFixed(3)}"><span class="bar__fill"></span></span>
            <span class="bar-row__val" data-live="${key}" data-format="pct">${String(value).replace(/\.0$/, "")}%</span>
          </div>`;

const A_ = stats.audience;
const numbers = `
${sec({ id: "numbers", cls: "numbers", tone: "morning", clock: "10:00", chapterName: "Late morning", label: "numbers-title" })}
  <div class="wrap">
    <div class="sec-head sec-head--split">
      <div>
        <div data-reveal>${chapter("Late morning", 0.3)}</div>
        <p class="eyebrow" data-reveal>${esc(nu.eyebrow)}</p>
        <h2 class="h2" id="numbers-title" data-reveal>Reach that goes far beyond <em>the follower count.</em></h2>
      </div>
      <p class="live-badge" data-reveal><span class="pulse" aria-hidden="true"></span><span>${esc(nu.liveLabel)} · updated <span data-live-updated>16 Dec 2026</span></span></p>
    </div>

    <div class="stats">
      <div class="stat" data-reveal>
        <p class="stat__num"><span data-live="followers" data-duration="1800">${stats.followers.toLocaleString("en-US")}</span></p>
        <p class="stat__label">Followers</p>
      </div>
      <div class="stat" data-reveal>
        <p class="stat__num"><span data-live="views30d" data-format="compact" data-duration="1800">340.7K</span></p>
        <p class="stat__label">Views in the last 30 days</p>
      </div>
      <div class="stat" data-reveal>
        <p class="stat__num"><span data-live="posts" data-duration="1800">${stats.posts}</span></p>
        <p class="stat__label">Posts</p>
      </div>
    </div>
    <p class="numbers__note" data-reveal>The content travels well past the follower base.</p>

    <div class="audience" id="audience">
      <div class="audience__head">
        <p class="eyebrow" data-reveal>${esc(au.eyebrow)}</p>
        <h3 class="h3" data-reveal>${esc(au.title)}</h3>
      </div>
      <div class="audience__grid">
        <div class="card aud-card" data-reveal>
          <h4 class="aud-card__title">Gender</h4>
          <p class="aud-card__big"><strong data-live="gender:Women" data-format="pct">${A_.gender[0].value}%</strong> women</p>
          <div class="split" data-live-bar="gender:Women" style="--v:${(A_.gender[0].value / 100).toFixed(3)}"><span class="split__fill"></span></div>
          <div class="split__legend">
            <p><span class="dot dot--a" aria-hidden="true"></span>Women <strong data-live="gender:Women" data-format="pct">${A_.gender[0].value}%</strong></p>
            <p><span class="dot dot--b" aria-hidden="true"></span>Men <strong data-live="gender:Men" data-format="pct">${A_.gender[1].value}%</strong></p>
          </div>
        </div>
        <div class="card aud-card" data-reveal>
          <h4 class="aud-card__title">Age</h4>
          <div class="bars">${A_.age.map((a) => bar("age:" + a.label, a.label, a.value)).join("")}
          </div>
        </div>
        <div class="card aud-card" data-reveal>
          <h4 class="aud-card__title">Top countries</h4>
          <div class="bars">${A_.countries.map((c) => bar("countries:" + c.code, c.label, c.value)).join("")}
          </div>
          <p class="aud-card__outside"><strong data-live="outsideRomania" data-format="pct">${stats.outsideRomania}%</strong> of the audience lives outside Romania.</p>
        </div>
      </div>
      <p class="audience__note" data-reveal>${esc(au.note)}</p>
    </div>
  </div>
</section>`;

const languages = `
${sec({ id: "languages", cls: "langs", tone: "morning", clock: "11:15", next: "midday", label: "langs-title" })}
  <div class="wrap langs__grid">
    <h2 class="h2 langs__title" id="langs-title" data-reveal>One video, <em>four countries.</em></h2>
    <p class="langs__text" data-reveal>${esc(la.text)}</p>
    <ul class="langs__list" data-reveal>
      ${la.list.map((l, i) => `<li><span class="langs__n">0${i + 1}</span>${esc(l)}</li>`).join("\n      ")}
    </ul>
  </div>
</section>`;

const make = `
${sec({ id: "make", cls: "make", tone: "midday", clock: "12:00", chapterName: "Midday", label: "make-title" })}
  <div class="wrap">
    <div class="sec-head">
      <div data-reveal>${chapter("Midday", 0.5)}</div>
      <p class="eyebrow" data-reveal>${esc(pi.eyebrow)}</p>
      <h2 class="h2" id="make-title" data-reveal>Six things our days <em>are made of.</em></h2>
    </div>
    <div class="make__grid">
      <div class="make__stage" aria-hidden="true">
        <div class="make__frames">
          ${pi.items.map((p, i) => img(PILLAR_IMG[i][0], "", { cls: "make__img" + (i === 0 ? " is-active" : ""), sizes: "45vw", extra: ` data-i="${i}"` })).join("\n          ")}
        </div>
        <p class="make__caption hand">${esc(pi.items[0].short)}</p>
        <ol class="make__dots">${pi.items.map((p, i) => `<li${i === 0 ? ' class="is-active"' : ""}>${p.n}</li>`).join("")}</ol>
      </div>
      <ol class="make__list">
        ${pi.items.map((p, i) => `<li class="pillar${i === 0 ? " is-active" : ""}" data-i="${i}">
          <figure class="pillar__media media">${img(PILLAR_IMG[i][0], PILLAR_IMG[i][1], { sizes: "(min-width: 700px) 45vw, 100vw" })}</figure>
          <div class="pillar__body">
            <p class="pillar__n">${p.n}<span class="pillar__rule" aria-hidden="true"></span></p>
            <h3 class="pillar__title">${esc(p.title)}</h3>
            <p class="pillar__short">${esc(p.short)}</p>
            <p class="pillar__text">${esc(p.text)}</p>
          </div>
        </li>`).join("\n        ")}
      </ol>
    </div>
  </div>
</section>`;

const CASE_IMGS = [
  ["assets/img/hotels/bergschloessl-01-terrace-view.jpg", "Mum and child at a table on a covered wooden terrace with a snowy mountain view"],
  ["assets/img/hotels/bergschloessl-07-ski.jpg", "A parent and child skiing on a sunny slope"],
  ["assets/img/hotels/bergschloessl-03-pool-swim.jpg", "A child swimming in an infinity pool with a view over the valley"],
  ["assets/img/hotels/bergschloessl-09-donkeys-child.jpg", "Mum and child in a blue beanie at the hotel’s stable"]
];
const caseSec = `
${sec({ id: "bergschloessl", cls: "case", tone: "afternoon", clock: "14:30", chapterName: "Afternoon", label: "case-title" })}
  <div class="wrap case__grid">
    <div class="case__copy">
      <div data-reveal>${chapter("Afternoon", 0.68)}</div>
      <p class="eyebrow" data-reveal>${esc(cs.eyebrow)}</p>
      <div class="case__logo" data-reveal><img src="${A("assets/logos/logo-bergschloessl.png")}" width="480" height="186" alt="Hotel Bergschlössl" loading="lazy" decoding="async"></div>
      <h2 class="h2" id="case-title" data-reveal>${esc(cs.title)}</h2>
      <p class="case__place" data-reveal>${esc(cs.place)}</p>
      <p class="case__text" data-reveal>${esc(cs.text)}</p>
    </div>
    <div class="case__gallery">
      <div class="case__col case__col--a">
        <figure class="media" data-reveal>${img(CASE_IMGS[0][0], CASE_IMGS[0][1], { sizes: "(min-width: 900px) 28vw, 50vw" })}</figure>
        <figure class="media" data-reveal>${img(CASE_IMGS[1][0], CASE_IMGS[1][1], { sizes: "(min-width: 900px) 28vw, 50vw" })}</figure>
      </div>
      <div class="case__col case__col--b">
        <figure class="media" data-reveal>${img(CASE_IMGS[2][0], CASE_IMGS[2][1], { sizes: "(min-width: 900px) 28vw, 50vw" })}</figure>
        <figure class="media" data-reveal>${img(CASE_IMGS[3][0], CASE_IMGS[3][1], { sizes: "(min-width: 900px) 28vw, 50vw" })}</figure>
      </div>
    </div>
  </div>
</section>`;

const HOTEL_GAL = [ho.gallery[0], ho.gallery[7], ho.gallery[3]];
const HOTEL_ALT = {
  "assets/img/hotels/cover-ski-family.jpg": "Mum and two kids in ski gear cheering on a golden sunset slope",
  "assets/img/hotels/winter-05-honey-breakfast.jpg": "Breakfast with honey jars by a snowy window",
  "assets/img/hotels/spaces-02-pool-mountains.jpg": "An outdoor pool with mountains and a blue sky"
};
const hotels = `
${sec({ id: "hotels", cls: "hotels", tone: "afternoon", clock: "15:15", label: "hotels-title" })}
  <div class="wrap hotels__grid">
    <div class="hotels__copy">
      <p class="eyebrow" data-reveal>${esc(ho.eyebrow)}</p>
      <h2 class="h2" id="hotels-title" data-reveal>Your hotel, <em>through a family’s eyes.</em></h2>
      <p class="hotels__text" data-reveal>${esc(ho.text)}</p>
      <ul class="deliver" data-reveal>
        ${ho.deliverables.map((d) => `<li><h3>${esc(d.title)}</h3><p>${esc(d.text)}</p></li>`).join("\n        ")}
      </ul>
      <p data-reveal><a class="btn btn--solid" href="${ho.url}" target="_blank" rel="noopener"><span>${esc(ho.cta)}</span>${ico.ext}<span class="sr-only"> (opens in a new tab)</span></a></p>
    </div>
    <div class="hotels__gallery">
      ${HOTEL_GAL.map((g, i) => `<figure class="media hotels__img hotels__img--${i + 1}" data-reveal>${img(g.src, HOTEL_ALT[g.src], { sizes: "(min-width: 900px) 25vw, 50vw" })}<figcaption class="hand">${esc(g.label)}</figcaption></figure>`).join("\n      ")}
    </div>
  </div>
</section>`;

const ig = `
${sec({ id: "instagram", cls: "ig", tone: "afternoon", clock: "16:00", next: "golden", label: "ig-title" })}
  <div class="wrap">
    <div class="sec-head sec-head--split">
      <div>
        <p class="eyebrow" data-reveal>${esc(BP.handle)}</p>
        <h2 class="h2" id="ig-title" data-reveal>Latest from <em>Instagram</em></h2>
      </div>
      <p class="ig__more" data-reveal><a class="btn btn--ghost" href="${BP.instagram}" target="_blank" rel="noopener">${ico.ig}<span>Follow ${esc(BP.handle)}</span><span class="sr-only"> (opens Instagram in a new tab)</span></a></p>
    </div>
    <ul class="ig__grid" data-feed aria-label="Latest Instagram posts"></ul>
    <p class="ig__fallback">See the latest posts on <a href="${BP.instagram}" target="_blank" rel="noopener">Instagram (${esc(BP.handle)})</a>.</p>
  </div>
</section>`;

const logos = br.logos.map(([name, file]) => {
  const [w, hgt] = logoRatio(file);
  const r = w / hgt;
  const TUNE = { Kaufland: 1.5, Rowenta: 1.35, Ommia: 1.15, Skycop: 1.1, "Hotel Bergschlössl": 1.3, JBorn: 1.05, LEGO: .95 };
  const LIGHT = ["Rowenta", "Ommia", "JBorn", "Skycop", "Milka", "Hotel Bergschlössl"];
  const H = Math.max(16, Math.min(60, 46 / Math.pow(r, 0.5))) * (TUNE[name] || 1);
  const rep = br.repeatNames.includes(name);
  return `<li class="logo${rep ? " logo--repeat" : ""}${LIGHT.includes(name) ? " logo--light" : ""}" data-brand="${esc(name)}"><img src="${A("assets/logos/" + file)}" width="${Math.round(w)}" height="${Math.round(hgt)}" alt="${esc(name)}" loading="lazy" decoding="async" style="--h:${H.toFixed(1)}px"><span class="logo__name" aria-hidden="true">${esc(name)}</span>${rep ? '<span class="logo__rep"><span class="sr-only">, </span>Repeat partner</span>' : ""}</li>`;
}).join("\n        ");

const brands = `
${sec({ id: "brands", cls: "brands", tone: "golden", clock: "17:00", chapterName: "Golden hour", label: "brands-title" })}
  <div class="wrap">
    <div class="sec-head">
      <div data-reveal>${chapter("Golden hour", 0.86)}</div>
      <p class="eyebrow" data-reveal>${esc(br.eyebrow)}</p>
      <h2 class="h2" id="brands-title" data-reveal>Brands that found <em>a place in our home.</em></h2>
      <ul class="cats" data-reveal aria-label="Categories">
        ${br.categories.map((c) => `<li>${esc(c)}</li>`).join("")}
      </ul>
    </div>
    <ul class="logos" data-reveal-group>
        ${logos}
        <li class="logo logo--count" aria-hidden="true"><span class="logo--count__n">${br.logos.length}</span><span>brands featured</span></li>
    </ul>
    <p class="repeat" data-reveal><span class="repeat__dot" aria-hidden="true"></span><span>${esc(br.repeat).replace(/(Tefal|Beliani|JBorn)/g, '<span class="repeat__name" data-brand="$1">$1</span>')}</span></p>
  </div>
</section>`;

const TOPIC = { "Sponsored Reel": "Sponsored Reel", "Story package": "Stories", "Sponsored carousel": "Carousel", "Reel + Stories bundle": "Reel + Stories bundle", "UGC content": "UGC content", "Long-term partnership": "Long-term partnership" };
const services = `
${sec({ id: "services", cls: "services", tone: "golden", clock: "17:40", label: "services-title" })}
  <div class="wrap">
    <div class="sec-head sec-head--split">
      <div>
        <p class="eyebrow" data-reveal>${esc(sv.eyebrow)}</p>
        <h2 class="h2" id="services-title" data-reveal>From one Reel <em>to a season together.</em></h2>
      </div>
      <p class="services__note" data-reveal>${esc(sv.note)}</p>
    </div>
    <ul class="svc-grid">
      ${sv.items.map((s, i) => `<li class="svc${s.featured ? " svc--featured" : ""}" data-reveal>
        <div class="svc__top"><span class="svc__n">0${i + 1}</span>${s.badge ? `<span class="badge">${esc(s.badge)}</span>` : ""}</div>
        <h3 class="svc__title">${esc(s.title)}</h3>
        <p class="svc__text">${esc(s.text)}</p>
        <ul class="svc__points">${s.points.map((p) => `<li>${esc(p)}</li>`).join("")}</ul>
        <a class="svc__link" href="#contact" data-topic="${esc(TOPIC[s.title] || "")}"><span>Ask about this</span><span class="sr-only">: ${esc(s.title)}</span>${ico.arrow}</a>
      </li>`).join("\n      ")}
    </ul>
  </div>
</section>`;

const process = `
${sec({ id: "process", cls: "process", tone: "golden", clock: "18:30", label: "process-title" })}
  <div class="wrap">
    <div class="sec-head">
      <p class="eyebrow" data-reveal>${esc(pr.eyebrow)}</p>
      <h2 class="h2" id="process-title" data-reveal>Simple, honest, <em>on time.</em></h2>
    </div>
    <ol class="steps">
      <li class="steps__line" aria-hidden="true"><span></span></li>
      ${pr.steps.map((s, i) => `<li class="step" data-reveal data-step="${i}">
        <span class="step__n" aria-hidden="true">${s.n}</span>
        <h3 class="step__title"><span class="sr-only">Step ${s.n}: </span>${esc(s.title)}</h3>
        <p>${esc(s.text)}</p>
      </li>`).join("\n      ")}
    </ol>
  </div>
</section>`;

const faith = pi.items[5];
const dusk = `
${sec({ id: "evening", cls: "dusk", tone: "dusk", clock: "19:00", chapterName: "Evening", label: "dusk-title" })}
  <div class="dusk__sticky">
    <div class="wrap dusk__grid">
      <figure class="dusk__media">
        <div class="dusk__glow" aria-hidden="true"></div>
        <div class="dusk__frame">
          ${img("assets/img/hotels/bergschloessl-06-lobby-tree.jpg", "A glowing Christmas tree beside red armchairs in a hotel lobby at night", { sizes: "(min-width: 900px) 34vw, 70vw" })}
          <div class="dusk__dim" aria-hidden="true"></div>
        </div>
      </figure>
      <div class="dusk__copy">
        ${chapter("Evening", 0.97, { moon: true, big: true })}
        <h2 class="dusk__title" id="dusk-title"><span class="dusk__n">${faith.n}</span> ${esc(faith.title)}</h2>
        <blockquote class="dusk__quote"><p>${esc(faith.text)}</p></blockquote>
      </div>
    </div>
  </div>
</section>`;

const faq = `
${sec({ id: "faq", cls: "faq", tone: "evening", clock: "20:30", label: "faq-title" })}
  <div class="wrap faq__grid">
    <div class="faq__head">
      <p class="eyebrow" data-reveal>FAQ</p>
      <h2 class="h2" id="faq-title" data-reveal>Good to know <em>before you write.</em></h2>
      <p class="faq__aside" data-reveal>Still curious? Write to <a href="mailto:${BP.email}">${esc(BP.email)}</a>.</p>
    </div>
    <ul class="faq__list">
      ${BP.faq.map((f, i) => `<li class="faq__item" data-reveal>
        <h3 class="faq__h"><button class="faq__q" type="button" id="faq-q-${i}" aria-expanded="false" aria-controls="faq-a-${i}"><span>${esc(f.q)}</span>${ico.plus}</button></h3>
        <div class="faq__a" id="faq-a-${i}" role="region" aria-labelledby="faq-q-${i}"><div class="faq__inner"><p>${esc(f.a)}</p></div></div>
      </li>`).join("\n      ")}
    </ul>
  </div>
</section>`;

const contact = `
${sec({ id: "contact", cls: "contact", tone: "evening", clock: "21:00", label: "contact-title" })}
  <div class="contact__glow" aria-hidden="true"></div>
  <div class="wrap">
    <div class="contact__head">
      <p class="eyebrow" data-reveal>${esc(ct.eyebrow)}</p>
      <h2 class="h2 contact__title" id="contact-title" data-reveal>Does your product <em>belong in our day?</em></h2>
    </div>
    <div class="mail" data-reveal>
      <a class="mail__link" href="mailto:${BP.email}">${esc(BP.email)}</a>
      <button class="btn btn--ghost mail__copy" type="button" data-copy="${BP.email}">${ico.copy}<span class="mail__copy-text">Copy email</span></button>
      <p class="mail__status" role="status" aria-live="polite"></p>
    </div>
    <div class="contact__grid">
      <div class="contact__info">
        <p class="contact__text" data-reveal>${esc(ct.text)}</p>
        <p class="contact__ig" data-reveal><a class="link" href="${BP.instagram}" target="_blank" rel="noopener">${ico.ig}<span>${esc(BP.handle)} on Instagram</span><span class="sr-only"> (opens in a new tab)</span></a></p>
        <p class="contact__reply" data-reveal><span class="pulse" aria-hidden="true"></span>${esc(ct.reply)}</p>
      </div>
      <form class="form" id="contact-form" data-reveal novalidate>
        <div class="form__row">
          <div class="field"><label for="f-name">Your name</label><input id="f-name" name="name" type="text" autocomplete="name" required></div>
          <div class="field"><label for="f-brand">Brand</label><input id="f-brand" name="brand" type="text" autocomplete="organization" required></div>
        </div>
        <div class="form__row">
          <div class="field"><label for="f-email">Email</label><input id="f-email" name="email" type="email" autocomplete="email" required></div>
          <div class="field field--select"><label for="f-topic">Topic</label>
            <select id="f-topic" name="topic" required>
              <option value="" disabled selected>Choose a topic</option>
              ${ct.formTopics.map((t) => `<option>${esc(t)}</option>`).join("\n              ")}
            </select>
          </div>
        </div>
        <div class="field"><label for="f-msg">Message</label><textarea id="f-msg" name="message" rows="4" required placeholder="Brand name, campaign brief, timeline and budget range"></textarea></div>
        <div class="form__foot">
          <button class="btn btn--solid" type="submit"><span>Write to Cristina</span>${ico.arrow}</button>
          <p class="form__hint">Opens your email app with the message ready to send.</p>
        </div>
        <p class="form__status" role="status" aria-live="polite"></p>
      </form>
    </div>
  </div>
</section>`;

const footer = `
<footer class="foot" data-tone="evening">
  <div class="wrap foot__row">
    <p class="foot__brand"><em>by</em> Pricope · ${esc(BP.city)}</p>
    <ul class="foot__links">
      ${BP.footer.links.map(([t, u]) => `<li><a href="${u}">${esc(t)}</a></li>`).join("")}
      <li><a href="#top">Back to morning</a></li>
    </ul>
  </div>
</footer>`;

const page = `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="robots" content="noindex, nofollow">
<title>Cristina Pricope · Family + lifestyle creator, Vienna</title>
<meta name="description" content="Cristina Pricope (@pricope_family) is a Romanian-Italian family and lifestyle creator in Vienna. Live Instagram numbers, audience, brand collaborations, packages and how to work together.">
<meta name="theme-color" content="#F6E6DD">
<script>window.BP_ROOT="../";</script>
<script>
  (function (d) {
    d.classList.add("js");
    if (window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches) d.classList.add("reduce");
    /* safety net: if main.js never runs, show everything */
    setTimeout(function () { if (!window.__v4ready) d.classList.remove("js"); }, 3500);
  })(document.documentElement);
</script>
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Instrument+Serif:ital@0;1&family=Inter:wght@400;500;600&display=swap" rel="stylesheet">
<link rel="preload" as="image" href="../assets/img/hero.jpeg" fetchpriority="high">
<link rel="stylesheet" href="../shared/vendor/lenis.css">
<link rel="stylesheet" href="style.css">
</head>
<body>
<div class="sky-sun" aria-hidden="true"></div>
${header}
<main id="main" tabindex="-1">
${hero}
${about}
${numbers}
${languages}
${make}
${caseSec}
${hotels}
${ig}
${brands}
${services}
${process}
${dusk}
${faq}
${contact}
</main>
${footer}

<script src="../shared/content.js"></script>
<script src="../shared/live.js"></script>
<script src="../shared/vendor/gsap.min.js"></script>
<script src="../shared/vendor/ScrollTrigger.min.js"></script>
<script src="../shared/vendor/lenis.min.js"></script>
<script src="main.js"></script>
<script src="../shared/switcher.js" defer></script>
</body>
</html>
`;

writeFileSync(ROOT + "v4/index.html", page);
console.log("wrote v4/index.html", page.length, "bytes");
