// Generates /bypricope-redesign/v3/index.html from shared/content.js (copy stays verbatim).
import fs from "node:fs";
import vm from "node:vm";

const ROOT = new URL("../", import.meta.url).pathname; // project root
const ctx = { window: {} };
vm.createContext(ctx);
vm.runInContext(fs.readFileSync(ROOT + "/shared/content.js", "utf8"), ctx);
const BP = ctx.window.BP;
const S = JSON.parse(fs.readFileSync(ROOT + "/shared/stats.json", "utf8"));

const esc = (s) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
const src = (p) => "../" + p;
const DIM = {
  "hero.jpeg": [1200, 1500], "about.jpeg": [1200, 1600], "cover-ski-family.jpg": [1200, 1557],
  "food-02-bruschetta.jpg": [720, 960], "food-03-pastries.jpg": [720, 960],
  "spaces-02-pool-mountains.jpg": [720, 1280], "winter-05-honey-breakfast.jpg": [720, 1030],
};
const dim = (p) => { const f = p.split("/").pop(); return DIM[f] || (f.startsWith("family") || f.startsWith("food") ? [720, 1081] : [720, 1080]); };
const img = (p, alt, opts = {}) => {
  const [w, h] = dim(p);
  const lazy = opts.eager ? `loading="eager" decoding="async"${opts.priority ? ' fetchpriority="high"' : ""}` : 'loading="lazy" decoding="async"';
  return `<img src="${src(p)}" width="${w}" height="${h}" alt="${esc(alt)}" ${lazy}${opts.drag === false ? ' draggable="false"' : ""}${opts.cls ? ` class="${opts.cls}"` : ""}>`;
};

/* ---------- inline icons ---------- */
const I = {
  ig: '<svg viewBox="0 0 24 24" aria-hidden="true" class="ico"><rect x="3" y="3" width="18" height="18" rx="5" fill="none" stroke="currentColor" stroke-width="1.8"/><circle cx="12" cy="12" r="4.2" fill="none" stroke="currentColor" stroke-width="1.8"/><circle cx="17.4" cy="6.6" r="1.2" fill="currentColor"/></svg>',
  mail: '<svg viewBox="0 0 24 24" aria-hidden="true" class="ico"><rect x="3" y="5" width="18" height="14" rx="2.5" fill="none" stroke="currentColor" stroke-width="1.8"/><path d="M4 7l8 6 8-6" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  copy: '<svg viewBox="0 0 24 24" aria-hidden="true" class="ico ico-copy"><rect x="8" y="8" width="12" height="12" rx="2.5" fill="none" stroke="currentColor" stroke-width="1.8"/><path d="M16 8V6.5A2.5 2.5 0 0 0 13.5 4h-7A2.5 2.5 0 0 0 4 6.5v7A2.5 2.5 0 0 0 6.5 16H8" fill="none" stroke="currentColor" stroke-width="1.8"/></svg>',
  check: '<svg viewBox="0 0 24 24" aria-hidden="true" class="ico ico-check"><path d="M5 12.5l4.2 4.2L19 7" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  clock: '<svg viewBox="0 0 24 24" aria-hidden="true" class="ico"><circle cx="12" cy="12" r="8.5" fill="none" stroke="currentColor" stroke-width="1.8"/><path d="M12 7.5V12l3 2" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg>',
  arrow: '<svg viewBox="0 0 24 24" aria-hidden="true" class="ico ico-arrow"><path d="M5 12h13M13 6.5l5.5 5.5-5.5 5.5" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  out: '<svg viewBox="0 0 24 24" aria-hidden="true" class="ico ico-out"><path d="M8 16L17 7M9.5 7H17v7.5" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  turn: '<svg viewBox="0 0 24 24" aria-hidden="true" class="ico"><path d="M4.5 12a7.5 7.5 0 0 1 13-5.1M19.5 12a7.5 7.5 0 0 1-13 5.1" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/><path d="M18 3.5v3.8h-3.8M6 20.5v-3.8h3.8" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  up: '<svg viewBox="0 0 24 24" aria-hidden="true" class="ico"><path d="M12 19V6M6.5 11.5L12 6l5.5 5.5" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  pin: '<svg viewBox="0 0 24 24" aria-hidden="true" class="ico"><path d="M12 21s-6.5-6.2-6.5-11a6.5 6.5 0 0 1 13 0c0 4.8-6.5 11-6.5 11z" fill="none" stroke="currentColor" stroke-width="1.8"/><circle cx="12" cy="10" r="2.3" fill="currentColor"/></svg>',
};

/* hand-drawn doodles (pathLength=1 so they can draw themselves) */
const D = {
  underline: '<svg class="doodle doodle-under" viewBox="0 0 300 30" aria-hidden="true"><path pathLength="1" d="M5 19 C 70 9, 160 6, 294 12"/><path pathLength="1" d="M36 25 C 110 18, 200 17, 268 21"/></svg>',
  arrowUs: '<svg class="doodle doodle-us" viewBox="0 0 130 100" aria-hidden="true"><path pathLength="1" d="M10 14 C 52 2, 104 18, 112 78"/><path pathLength="1" d="M96 64 L112 82 L124 60"/></svg>',
  loop: '<svg class="doodle doodle-loop" viewBox="0 0 320 34" aria-hidden="true"><path pathLength="1" d="M4 22 C 70 12, 150 30, 214 16 C 246 9, 252 0, 238 4 C 222 9, 234 28, 262 24 C 284 21, 300 18, 316 14"/></svg>',
  circle: '<svg class="doodle doodle-circle" viewBox="0 0 420 130" preserveAspectRatio="none" aria-hidden="true"><path pathLength="1" d="M44 30 C 120 6, 300 4, 372 26 C 420 42, 412 96, 340 112 C 250 130, 110 126, 50 104 C 4 88, 8 46, 62 30 C 90 22, 120 18, 150 16"/></svg>',
  arrowSmall: '<svg class="doodle doodle-small" viewBox="0 0 80 60" aria-hidden="true"><path pathLength="1" d="M6 8 C 30 6, 56 18, 62 46"/><path pathLength="1" d="M50 36 L62 50 L72 34"/></svg>',
};

const words = (text, cls = "") => text.split(" ").map((w) => `<span class="w${cls}"><span>${esc(w)}</span></span>`).join(" ");

/* ---------- data ---------- */
const nav = [["About", "#about"], ["Numbers", "#numbers"], ["Content", "#pillars"], ["Brands", "#brands"], ["Services", "#services"], ["FAQ", "#faq"]];

const pile = [
  { p: "assets/img/about.jpeg", alt: "A family of four in a bright cream living room, warm daylight", cap: "home", cls: "p2", tape: "butter" },
  { p: "assets/img/hotels/food-03-pastries.jpg", alt: "A tiered stand with croissants and muffins", cap: "something sweet", cls: "p3", tape: "blush" },
  { p: "assets/img/hotels/bergschloessl-03-pool-swim.jpg", alt: "A child swimming in an infinity pool with a valley view", cap: "pool with a view", cls: "p5", tape: "olive" },
  { p: "assets/img/hotels/cover-ski-family.jpg", alt: "A mum and two kids in ski gear cheering on a golden sunset slope", cap: "ski days", cls: "p4", tape: "butter" },
  { p: "assets/img/hero.jpeg", alt: "The family of four on an alpine meadow path, a huge mountain behind them", cap: "the four of us", cls: "p1", tape: "blush", priority: true },
];

const caseCaps = {
  "bergschloessl-01-terrace-view.jpg": ["the terrace above the valley", "Mum and child at a covered wooden terrace table with a snowy mountain view"],
  "bergschloessl-03-pool-swim.jpg": ["the pool with a mountain view", "A child swimming in the infinity pool with a valley view"],
  "bergschloessl-05-lounge-tree.jpg": ["Christmas in the lounge", "The hotel lounge with a Christmas tree in warm evening light"],
  "bergschloessl-09-donkeys-child.jpg": ["the hotel’s animals", "Mum and child in a blue beanie at the donkey stable"],
  "bergschloessl-02-pool-robe.jpg": ["", "A woman in a white robe at the infinity pool edge, mountains and blue sky"],
  "bergschloessl-07-ski.jpg": ["", "Parent and child skiing on a sunny slope"],
};

const logoDims = { "logo-avova.png": [480, 202], "logo-beliani.svg": [1920, 516], "logo-coffeecup.png": [270, 201], "logo-goodevas.svg": [92, 90], "logo-jborn.png": [184, 240], "logo-kaufland.svg": [420, 420], "logo-kinder.png": [307, 85], "logo-lego.svg": [180, 180], "logo-milka.svg": [500, 245], "logo-nala.png": [640, 150], "logo-novakid.svg": [95, 25], "logo-olivioandco.svg": [284, 129], "logo-ommia.png": [300, 217], "logo-pantene.svg": [191, 35], "logo-photowall.svg": [1320, 178], "logo-rowenta.svg": [339, 85], "logo-sinsay.svg": [380, 140], "logo-skycop.svg": [140, 40], "logo-tefal.svg": [160, 34], "logo-viorica.svg": [232, 44], "logo-wella.svg": [120, 65], "logo-weleda.png": [400, 70], "logo-bergschloessl.png": [480, 186] };
const logoWH = (f) => logoDims[f] ? ` width="${logoDims[f][0]}" height="${logoDims[f][1]}"` : "";
const squareLogos = ["logo-lego.svg", "logo-kaufland.svg", "logo-goodevas.svg", "logo-jborn.png", "logo-coffeecup.png", "logo-ommia.png"];
const rot = (i, amp = 5) => (((i * 37 + 11) % 13) - 6) / 6 * amp;

const topicFor = { "Sponsored Reel": "Sponsored Reel", "Story package": "Stories", "Sponsored carousel": "Carousel", "Reel + Stories bundle": "Reel + Stories bundle", "UGC content": "UGC content", "Long-term partnership": "Long-term partnership" };

/* ---------- sections ---------- */
const header = `
<a class="skip" href="#main">Skip to content</a>
<header class="site-head" id="site-head">
  <div class="wrap head-row">
    <a class="logo" href="#top" aria-label="by Pricope, back to top"><span class="logo-by">by</span><span class="logo-name">Pricope</span></a>
    <nav class="nav" aria-label="Main">
      <ul class="nav-list">
        ${nav.map(([t, h]) => `<li><a href="${h}">${t}</a></li>`).join("\n        ")}
      </ul>
    </nav>
    <a class="btn btn-primary btn-sm head-cta" href="#contact">${esc(BP.hero.ctaPrimary)}</a>
    <button class="menu-btn" type="button" aria-expanded="false" aria-controls="mobile-menu">
      <span class="menu-btn-label">Menu</span><span class="menu-btn-icon" aria-hidden="true"><i></i><i></i></span>
    </button>
  </div>
  <div class="mobile-menu" id="mobile-menu" hidden>
    <nav class="wrap" aria-label="Mobile">
      <ul>
        ${nav.map(([t, h]) => `<li><a href="${h}">${t}</a></li>`).join("\n        ")}
        <li><a href="#hotels">For hotels</a></li>
      </ul>
      <a class="btn btn-primary" href="#contact">${esc(BP.hero.ctaPrimary)} ${I.arrow}</a>
      <p class="mobile-mail"><a href="mailto:${BP.email}">${BP.email}</a></p>
    </nav>
  </div>
</header>`;

const hero = `
<section class="hero" id="top" aria-labelledby="hero-title">
  <div class="wrap hero-grid">
    <div class="hero-copy">
      <p class="eyebrow" data-hero-fade>${esc(BP.hero.kicker)}</p>
      <h1 class="hero-title" id="hero-title">
        ${words("Real family life,")}
        <span class="w"><span>from</span></span> <span class="doodle-word"><span class="w"><span>Vienna.</span></span>${D.underline}</span>
      </h1>
      <p class="lede" data-hero-fade>${esc(BP.hero.lede)}</p>
      <div class="cta-row" data-hero-fade>
        <a class="btn btn-primary" href="#contact">${esc(BP.hero.ctaPrimary)} ${I.arrow}</a>
        <a class="btn btn-ghost" href="#numbers">${esc(BP.hero.ctaSecondary)}</a>
      </div>
      <p class="hero-meta" data-hero-fade>
        <span class="pulse" aria-hidden="true"></span>
        <span><strong data-live="followers">${S.followers.toLocaleString("en-US")}</strong> followers</span>
        <span class="sep" aria-hidden="true">·</span>
        <span><strong data-live="views30d">${S.views30d.toLocaleString("en-US")}</strong> views in 30 days</span>
      </p>
    </div>
    <div class="pile" data-pile>
      <p class="note note-us hand" aria-hidden="true">that’s us</p>
      ${D.arrowUs}
      ${pile.map((x) => `
      <figure class="polaroid ${x.cls}">
        <div class="pol-drop"><div class="pol-card">
          <span class="tape tape-${x.tape}" aria-hidden="true"></span>
          <div class="pol-photo">${img(x.p, x.alt, { eager: true, priority: x.priority, drag: false })}</div>
          <figcaption class="hand">${esc(x.cap)}</figcaption>
        </div></div>
      </figure>`).join("")}
      <p class="pile-hint hand" aria-hidden="true">go on, move them around</p>
    </div>
  </div>
  <div class="gingham gingham-band" aria-hidden="true"></div>
</section>`;

const A = BP.about;
const about = `
<section class="about section" id="about" aria-labelledby="about-title">
  <div class="wrap about-grid">
    <figure class="about-photo" data-reveal>
      <span class="tape tape-butter" aria-hidden="true"></span>
      <span class="tape tape-blush tape-b" aria-hidden="true"></span>
      ${img("assets/img/about.jpeg", "Cristina, her husband and their two children in a bright cream living room")}
      <figcaption class="hand">the honest in-between</figcaption>
    </figure>
    <div class="about-copy">
      <p class="eyebrow" data-reveal>${esc(A.eyebrow)}</p>
      <h2 class="h2" id="about-title" data-reveal>${esc(A.title)}</h2>
      <div class="prose" data-reveal>
        <p class="prose-lead">${esc(A.paragraphs[0])}</p>
        <p>${esc(A.paragraphs[1])}</p>
        <p>I work best with brands whose products genuinely belong in our home or our suitcase.</p>
      </div>
      <blockquote class="pull" data-reveal>
        <p>“${esc(A.quote)}”</p>
        <footer class="hand">Cristina</footer>
      </blockquote>
      <dl class="facts" data-reveal>
        ${A.facts.map((f) => `<div><dt>${esc(f.k)}</dt><dd>${esc(f.v)}</dd></div>`).join("\n        ")}
      </dl>
    </div>
  </div>
</section>`;

const L = BP.languages;
const codes = { Romanian: "RO", Italian: "IT", English: "EN", German: "DE" };
const langs = `
<section class="langs" aria-labelledby="langs-title">
  <div class="wrap">
    <div class="langs-card" data-reveal>
      <div class="langs-copy">
        <p class="eyebrow eyebrow-ink">Languages</p>
        <h2 class="h2" id="langs-title">${esc(L.title)}</h2>
        <p>${esc(L.text)}</p>
      </div>
      <ul class="stamps" aria-label="Languages">
        ${L.list.map((l, i) => `<li class="stamp" style="--r:${[-7, 5, -3, 8][i]}deg"><span class="stamp-in"><span class="stamp-code" aria-hidden="true">${codes[l]}</span><span class="stamp-name">${esc(l)}</span></span></li>`).join("\n        ")}
      </ul>
    </div>
  </div>
</section>`;

const N = BP.numbers, AU = BP.audience;
const bars = (group, list, withCode) => list.map((x) => {
  const key = withCode ? x.code : x.label;
  return `<li>
              <span class="bar-k">${withCode ? `<abbr title="${esc(x.label)}">${x.code}</abbr> <span class="bar-name">${esc(x.label)}</span>` : esc(x.label)}</span>
              <span class="bar" data-live-bar="${group}:${esc(key)}" style="--v:${(x.value / 100).toFixed(3)}"><i></i></span>
              <span class="bar-v" data-live="${group}:${esc(key)}" data-format="pct">${x.value}%</span>
            </li>`;
}).join("\n            ");

const numbers = `
<section class="numbers section" id="numbers" aria-labelledby="numbers-title">
  <div class="wrap">
    <header class="sec-head">
      <p class="eyebrow" data-reveal>${esc(N.eyebrow)}</p>
      <h2 class="h2" id="numbers-title" data-reveal>${esc(N.title)}</h2>
      <p class="sec-note" data-reveal>${esc(N.note)}</p>
    </header>
    <div class="numbers-grid">
      <div class="receipt-wrap">
        <div class="printer" aria-hidden="true"><span class="printer-led"></span></div>
        <div class="receipt-clip">
          <article class="receipt" aria-labelledby="receipt-title">
            <header class="r-head">
              <p class="r-title" id="receipt-title">Monthly receipt · Instagram</p>
              <p class="r-handle">${BP.handle}</p>
              <p class="r-live"><span class="pulse" aria-hidden="true"></span><span>${esc(N.liveLabel)} · updated <span data-live-updated>16 Dec 2026</span></span></p>
            </header>
            <dl class="r-lines">
              <div class="r-line"><dt>Followers</dt><dd data-live="followers">${S.followers.toLocaleString("en-US")}</dd></div>
              <div class="r-line"><dt>Views, last 30 days</dt><dd data-live="views30d">${S.views30d.toLocaleString("en-US")}</dd></div>
              <div class="r-line"><dt>Posts</dt><dd data-live="posts">${S.posts}</dd></div>
              <div class="r-line r-line-sub"><dt>Audience outside Romania</dt><dd data-live="outsideRomania" data-format="pct">${S.outsideRomania}%</dd></div>
            </dl>
            <div class="r-barcode" aria-hidden="true"></div>
            <p class="r-foot">Source · ${esc(N.source)}</p>
          </article>
        </div>
      </div>

      <div class="audience" data-reveal>
        <p class="eyebrow">${esc(AU.eyebrow)}</p>
        <h3 class="h3">${esc(AU.title)}</h3>
        <div class="aud-grid">
          <div class="aud-block aud-gender">
            <h4 class="aud-label">Gender</h4>
            <div class="plate" style="--target:${S.audience.gender[0].value}" role="img" aria-label="Audience: ${S.audience.gender[0].value}% women, ${S.audience.gender[1].value}% men">
              <div class="plate-ring"></div>
              <div class="plate-center"><span class="plate-num" data-live="gender:Women" data-format="pct">${S.audience.gender[0].value}%</span><span class="plate-sub">women</span></div>
            </div>
            <ul class="legend">
              <li><i class="sw sw-t" aria-hidden="true"></i>Women <b data-live="gender:Women" data-format="pct">${S.audience.gender[0].value}%</b></li>
              <li><i class="sw sw-o" aria-hidden="true"></i>Men <b data-live="gender:Men" data-format="pct">${S.audience.gender[1].value}%</b></li>
            </ul>
          </div>
          <div class="aud-block aud-age">
            <h4 class="aud-label">Age</h4>
            <ul class="bars">
            ${bars("age", S.audience.age, false)}
            </ul>
          </div>
          <div class="aud-block aud-countries">
            <h4 class="aud-label">Top countries</h4>
            <ul class="bars bars-c">
            ${bars("countries", S.audience.countries, true)}
            </ul>
          </div>
        </div>
        <p class="aud-note">${esc(AU.note)}</p>
      </div>
    </div>
  </div>
</section>`;

const P = BP.pillars;
const pillars = `
<section class="pillars section" id="pillars" aria-labelledby="pillars-title">
  <div class="wrap">
    <header class="sec-head sec-head-center">
      <p class="eyebrow" data-reveal>${esc(P.eyebrow)}</p>
      <h2 class="h2" id="pillars-title" data-reveal><span class="doodle-word">Six things${D.loop}</span> our days are made of.</h2>
      <p class="sec-hint hand" data-reveal><span class="hint-touch">tap a card to turn it over</span><span class="hint-fine">turn the cards over</span></p>
    </header>
    <ul class="recipes">
      ${P.items.map((it, i) => `
      <li class="recipe" style="--tilt:${[-1.4, 1, -0.6, 1.3, -1, 0.7][i]}deg" data-reveal>
        <div class="recipe-inner">
          <div class="recipe-face recipe-front">
            <div class="recipe-photo">${img(it.img, "", {})}</div>
            <div class="recipe-body ruled">
              <span class="recipe-no">No. ${it.n}</span>
              <h3 class="recipe-title">${esc(it.title)}</h3>
              <p class="recipe-short hand">${esc(it.short)}</p>
            </div>
          </div>
          <div class="recipe-face recipe-back ruled">
            <span class="recipe-no">No. ${it.n}</span>
            <p class="recipe-title" aria-hidden="true">${esc(it.title)}</p>
            <p class="recipe-text">${esc(it.text)}</p>
            <span class="recipe-big" aria-hidden="true">${it.n}</span>
          </div>
        </div>
        <button class="recipe-turn" type="button" aria-pressed="false" aria-label="Turn over: ${esc(it.title)}">${I.turn}<span aria-hidden="true">turn over</span></button>
      </li>`).join("")}
    </ul>
  </div>
</section>`;

const insta = `
<section class="insta section" id="instagram" aria-labelledby="insta-title">
  <div class="wrap">
    <header class="sec-head sec-head-row">
      <div>
        <p class="eyebrow" data-reveal>Latest from Instagram</p>
        <h2 class="h2" id="insta-title" data-reveal>Fresh from the feed.</h2>
      </div>
      <a class="btn btn-ghost" href="${BP.instagram}" target="_blank" rel="noopener" data-reveal>${I.ig} Follow ${BP.handle}<span class="sr-only"> (opens Instagram in a new tab)</span></a>
    </header>
    <ol class="ig-row" data-ig-feed>
      <li class="ig-fallback"><a href="${BP.instagram}" target="_blank" rel="noopener">See the latest posts on Instagram</a></li>
    </ol>
  </div>
</section>`;

const B = BP.brands;
const brands = `
<section class="brands section" id="brands" aria-labelledby="brands-title">
  <div class="wrap">
    <header class="sec-head sec-head-center">
      <p class="eyebrow" data-reveal>${esc(B.eyebrow)}</p>
      <h2 class="h2" id="brands-title" data-reveal>${esc(B.title)}</h2>
    </header>
    <ul class="stickers" aria-label="Brands Cristina has worked with">
      ${B.logos.map(([name, file], i) => {
        const sq = squareLogos.includes(file);
        const rep = B.repeatNames.includes(name);
        return `<li class="sticker${sq ? " is-round" : ""}${rep ? " is-repeat" : ""}" style="--r:${rot(i).toFixed(1)}deg">
        <span class="sticker-face"><img src="../assets/logos/${file}"${logoWH(file)} alt="${esc(name)}" loading="lazy" decoding="async"></span>${rep ? '<span class="repeat-tag hand" aria-hidden="true">again</span>' : ""}
      </li>`;
      }).join("\n      ")}
    </ul>
    <div class="brand-foot">
      <p class="repeat-line" data-reveal><span class="repeat-tag repeat-tag-inline hand" aria-hidden="true">again</span><span>${esc(B.repeat)}</span></p>
      <ul class="cats" aria-label="Categories" data-reveal>
        ${B.categories.map((c) => `<li>${esc(c)}</li>`).join("\n        ")}
      </ul>
    </div>
  </div>
</section>`;

const C = BP.caseStudy;
const caseImgs = C.images.map((p, i) => {
  const f = p.split("/").pop();
  const [cap, alt] = caseCaps[f];
  return `<figure class="snap snap-${i + 1}" style="--r:${[-3, 2.5, 2, -2.5, -1.5, 3][i]}deg">
            <span class="tape tape-${["butter", "blush", "olive", "butter", "blush", "olive"][i]}" aria-hidden="true"></span>
            ${img(p, alt)}
            ${cap ? `<figcaption class="hand">${esc(cap)}</figcaption>` : ""}
          </figure>`;
});
const caseStudy = `
<section class="case section" id="case" aria-labelledby="case-title">
  <div class="wrap">
    <div class="case-page">
      <div class="case-copy">
        <p class="eyebrow" data-reveal>${esc(C.eyebrow)}</p>
        <p class="case-place hand" data-reveal>${I.pin}${esc(C.place)}</p>
        <h2 class="h2 case-title" id="case-title" data-reveal>${esc(C.title)}</h2>
        <p class="case-text" data-reveal>${esc(C.text)}</p>
        <div class="case-logo" data-reveal><img src="../assets/logos/logo-bergschloessl.png" width="480" height="186" alt="Hotel Bergschlössl, Art &amp; Nature Hotel" loading="lazy" decoding="async"></div>
        <a class="link-arrow" href="${BP.hotels.url}" data-reveal>${esc(BP.hotels.cta)} ${I.arrow}</a>
      </div>
      <div class="case-collage">
        <div class="case-col col-a">
          ${caseImgs[0]}
          ${caseImgs[3]}
        </div>
        <div class="case-col col-b">
          ${caseImgs[1]}
          ${caseImgs[4]}
        </div>
        <div class="case-col col-c">
          ${caseImgs[2]}
          ${caseImgs[5]}
        </div>
      </div>
    </div>
  </div>
</section>`;

const SV = BP.services;
const featured = SV.items.find((x) => x.featured);
const regular = SV.items.filter((x) => !x.featured);
const lastOne = regular.find((x) => x.title === "Long-term partnership");
const middle = regular.filter((x) => x !== lastOne);
const dish = (x, cls = "") => `<li class="dish ${cls}" data-reveal>
            <div class="dish-line"><h3 class="dish-name">${esc(x.title)}</h3><span class="dish-leader" aria-hidden="true"></span><span class="dish-price">on request</span></div>
            <p class="dish-desc">${esc(x.text)}</p>
            <ul class="dish-points">${x.points.map((p) => `<li>${esc(p)}</li>`).join("")}</ul>
            <a class="dish-ask" href="#contact" data-topic="${esc(topicFor[x.title] || "")}">Ask about this ${I.arrow}</a>
          </li>`;
const services = `
<section class="services section" id="services" aria-labelledby="services-title">
  <div class="wrap">
    <div class="menu-wrap" data-reveal>
    <div class="gingham gingham-cloth" aria-hidden="true"></div>
    <div class="menu-card">
      <header class="menu-head">
        <p class="eyebrow eyebrow-center">${esc(SV.eyebrow)}</p>
        <h2 class="menu-h" id="services-title"><span class="menu-title">The menu</span><span class="menu-sub">${esc(SV.title)}</span></h2>
        <span class="menu-orn" aria-hidden="true"><i></i><svg viewBox="0 0 20 20"><path d="M10 1.5 C 10.8 7, 13 9.2, 18.5 10 C 13 10.8, 10.8 13, 10 18.5 C 9.2 13, 7 10.8, 1.5 10 C 7 9.2, 9.2 7, 10 1.5Z"/></svg><i></i></span>
      </header>
      <div class="menu-feature" data-reveal>
        <p class="feature-badge hand"><span>${esc(featured.badge)}</span>${D.arrowSmall}</p>
        <div class="dish dish-featured">
          <div class="dish-line"><h3 class="dish-name"><span class="circled">${esc(featured.title)}${D.circle}</span></h3><span class="dish-leader" aria-hidden="true"></span><span class="dish-price">on request</span></div>
          <p class="dish-desc">${esc(featured.text)}</p>
          <ul class="dish-points">${featured.points.map((p) => `<li>${esc(p)}</li>`).join("")}</ul>
          <a class="dish-ask" href="#contact" data-topic="${esc(topicFor[featured.title])}">Ask about this ${I.arrow}</a>
        </div>
      </div>
      <ul class="menu-grid">
          ${middle.map((x) => dish(x)).join("\n          ")}
      </ul>
      <ul class="menu-season">
          ${dish(lastOne, "dish-season")}
      </ul>
      <footer class="menu-foot">
        <p class="menu-note">${esc(SV.note)}</p>
        <a class="btn btn-primary" href="#contact">${esc(BP.hero.ctaPrimary)} ${I.arrow}</a>
      </footer>
    </div>
    </div>
  </div>
</section>`;

const PR = BP.process;
const process = `
<section class="process section" id="process" aria-labelledby="process-title">
  <div class="wrap">
    <header class="sec-head sec-head-center">
      <p class="eyebrow" data-reveal>${esc(PR.eyebrow)}</p>
      <h2 class="h2" id="process-title" data-reveal>${esc(PR.title)}</h2>
    </header>
    <div class="steps-wrap">
      <svg class="steps-path" viewBox="0 0 1000 90" preserveAspectRatio="none" aria-hidden="true"><path d="M125 45 C 200 0, 300 90, 375 45 S 550 0, 625 45 S 800 90, 875 45" vector-effect="non-scaling-stroke"/></svg>
      <ol class="steps">
        ${PR.steps.map((s) => `<li class="step" data-reveal>
          <span class="step-n"><svg viewBox="0 0 80 80" aria-hidden="true"><path d="M40 6 C 62 5, 76 20, 75 41 C 74 62, 58 75, 38 74 C 18 73, 5 58, 6 39 C 7 22, 20 9, 44 8" /></svg><span>${s.n}</span></span>
          <h3 class="step-title">${esc(s.title)}</h3>
          <p>${esc(s.text)}</p>
        </li>`).join("\n        ")}
      </ol>
    </div>
  </div>
</section>`;

const H = BP.hotels;
const fan = [H.gallery[2], H.gallery[7], H.gallery[3]];
const hotelAlts = { "family-04-bed-jump.jpg": "Two kids jumping on a hotel bed", "winter-05-honey-breakfast.jpg": "Honey jars at breakfast by a snowy window", "spaces-02-pool-mountains.jpg": "An outdoor pool with mountains and blue sky" };
const hotels = `
<section class="hotels section" id="hotels" aria-labelledby="hotels-title">
  <div class="wrap hotels-grid">
    <div class="hotels-copy">
      <p class="eyebrow eyebrow-ink" data-reveal>${esc(H.eyebrow)}</p>
      <h2 class="h2" id="hotels-title" data-reveal>${esc(H.title)}</h2>
      <p class="hotels-text" data-reveal>${esc(H.text)}</p>
      <ul class="deliv" data-reveal>
        ${H.deliverables.map((d) => `<li><h3>${esc(d.title)}</h3><p>${esc(d.text)}</p></li>`).join("\n        ")}
      </ul>
      <a class="btn btn-ink" href="${H.url}" data-reveal>${esc(H.cta)} ${I.arrow}</a>
    </div>
    <div class="hotels-fan" aria-label="From the hotel portfolio">
      ${fan.map((g, i) => `<figure class="fan-pol fan-${i + 1}">
        <span class="tape tape-${["butter", "olive", "blush"][i]}" aria-hidden="true"></span>
        <div class="pol-photo">${img(g.src, hotelAlts[g.src.split("/").pop()])}</div>
        <figcaption class="hand">${esc(g.label)}</figcaption>
      </figure>`).join("\n      ")}
    </div>
  </div>
</section>`;

const faq = `
<section class="faq section" id="faq" aria-labelledby="faq-title">
  <div class="wrap faq-grid">
    <header class="faq-head">
      <p class="eyebrow" data-reveal>FAQ</p>
      <h2 class="h2" id="faq-title" data-reveal>Good to know before you write.</h2>
      <p class="faq-aside" data-reveal>${esc(BP.contact.reply)} <a href="#contact">Write to us ${I.arrow}</a></p>
    </header>
    <div class="faq-list" data-reveal>
      ${BP.faq.map((f, i) => `<div class="faq-item is-open">
        <h3 class="faq-h"><button class="faq-q" type="button" id="faq-q-${i}" aria-expanded="true" aria-controls="faq-a-${i}"><span>${esc(f.q)}</span><span class="faq-icon" aria-hidden="true"></span></button></h3>
        <div class="faq-a" id="faq-a-${i}" role="region" aria-labelledby="faq-q-${i}"><div class="faq-a-in"><p>${esc(f.a)}</p></div></div>
      </div>`).join("\n      ")}
    </div>
  </div>
</section>`;

const CT = BP.contact;
const contact = `
<section class="contact section" id="contact" aria-labelledby="contact-title">
  <div class="wrap contact-grid">
    <div class="contact-copy">
      <p class="eyebrow" data-reveal>${esc(CT.eyebrow)}</p>
      <h2 class="h2" id="contact-title" data-reveal>${esc(CT.title)}</h2>
      <p class="contact-text" data-reveal>${esc(CT.text)}</p>
      <div class="mail-row" data-reveal>
        <a class="big-mail" href="mailto:${BP.email}">${BP.email}</a>
        <button class="copy-btn" type="button" data-copy="${BP.email}" aria-label="Copy email address">${I.copy}${I.check}<span class="copy-label">Copy</span></button>
        <span class="copy-status" role="status" aria-live="polite"></span>
      </div>
      <ul class="contact-meta" data-reveal>
        <li>${I.ig}<a href="${BP.instagram}" target="_blank" rel="noopener">${BP.handle} on Instagram<span class="sr-only"> (opens in a new tab)</span></a></li>
        <li>${I.clock}<span>${esc(CT.reply)}</span></li>
      </ul>
    </div>
    <div class="letter-wrap" data-reveal>
      <form class="letter" id="letter" action="mailto:${BP.email}" method="post" enctype="text/plain" novalidate>
        <span class="tape tape-butter" aria-hidden="true"></span>
        <p class="letter-dear hand" aria-hidden="true">Dear Cristina,</p>
        <p class="sr-only">Contact form: your message opens in your email app, addressed to ${BP.email}.</p>
        <div class="field field-inline">
          <label for="f-name">My name is</label>
          <input id="f-name" name="name" type="text" autocomplete="name" required>
        </div>
        <div class="field field-inline">
          <label for="f-brand">and I’m writing from</label>
          <input id="f-brand" name="brand" type="text" autocomplete="organization" placeholder="brand or hotel">
        </div>
        <div class="field field-inline">
          <label for="f-email">You can reach me at</label>
          <input id="f-email" name="email" type="email" autocomplete="email" required>
        </div>
        <div class="field field-inline">
          <label for="f-topic">It’s about</label>
          <span class="select-wrap"><select id="f-topic" name="topic">
            ${CT.formTopics.map((t) => `<option>${esc(t)}</option>`).join("\n            ")}
          </select></span>
        </div>
        <div class="field field-block">
          <label for="f-msg">Here’s the idea</label>
          <textarea id="f-msg" name="message" rows="5" required placeholder="brief, timeline, budget range"></textarea>
        </div>
        <div class="letter-foot">
          <p class="letter-sign hand" aria-hidden="true">Warmly,</p>
          <button class="btn btn-primary" type="submit">Send the letter ${I.arrow}</button>
        </div>
        <p class="letter-status" role="status" aria-live="polite"></p>
        <p class="letter-small">Opens your email app with everything filled in. Nothing is stored here.</p>
      </form>
    </div>
  </div>
</section>`;

const footer = `
<footer class="site-foot">
  <div class="gingham gingham-band" aria-hidden="true"></div>
  <div class="wrap foot-row">
    <div class="foot-brand">
      <p class="foot-logo"><span class="logo-by">by</span> Pricope</p>
      <p class="foot-left">${esc(BP.footer.left)}</p>
    </div>
    <ul class="foot-links">
      <li><a href="mailto:${BP.email}">${BP.email}</a></li>
      <li><a href="${BP.instagram}" target="_blank" rel="noopener">Instagram<span class="sr-only"> (opens in a new tab)</span></a></li>
      ${BP.footer.links.map(([t, h]) => `<li><a href="${h}">${t}</a></li>`).join("\n      ")}
      <li><a href="#top" class="to-top">Back to top ${I.up}</a></li>
    </ul>
  </div>
</footer>`;

const html = `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="robots" content="noindex, nofollow">
<title>Cristina Pricope · Family + lifestyle creator, Vienna</title>
<meta name="description" content="Cristina Pricope (@pricope_family): Romanian-Italian family and lifestyle creator in Vienna. Live Instagram numbers, audience, content, brand collaborations, packages and contact.">
<meta name="theme-color" content="#FBF4E6">
<script>window.BP_ROOT="../";document.documentElement.classList.add("js");setTimeout(function(){if(!window.__v3ready)document.documentElement.classList.add("no-anim")},3000);</script>
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Caveat:wght@500;600;700&family=Figtree:ital,wght@0,400;0,500;0,600;0,700;1,400&family=Young+Serif&display=swap" rel="stylesheet">
<link rel="stylesheet" href="../shared/vendor/lenis.css">
<link rel="stylesheet" href="style.css">
<script src="../shared/content.js" defer></script>
<script src="../shared/live.js" defer></script>
<script src="../shared/vendor/gsap.min.js" defer></script>
<script src="../shared/vendor/ScrollTrigger.min.js" defer></script>
<script src="../shared/vendor/lenis.min.js" defer></script>
<script src="main.js" defer></script>
<script src="../shared/switcher.js" defer></script>
</head>
<body>
${header}
<main id="main" tabindex="-1">
${hero}
${about}
${langs}
${numbers}
${pillars}
${insta}
${brands}
${caseStudy}
${services}
${process}
${hotels}
${faq}
${contact}
</main>
${footer}
</body>
</html>
`;

fs.writeFileSync(ROOT + "/v3/index.html", html);
console.log("wrote v3/index.html", html.length, "bytes");
