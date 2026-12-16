// Generates bypricope-redesign/v1/index.html from shared/content.js (+ stats.json fallbacks).
import fs from "node:fs";
import vm from "node:vm";

const ROOT = new URL("../", import.meta.url).pathname; // project root
const ctx = { window: {} };
vm.createContext(ctx);
vm.runInContext(fs.readFileSync(ROOT + "/shared/content.js", "utf8"), ctx);
const BP = ctx.window.BP;
const S = JSON.parse(fs.readFileSync(ROOT + "/shared/stats.json", "utf8"));

const esc = (s) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
const A = (p) => "../" + p;

// Wrap one phrase of a title (must exist) in <em>, optionally with the hand-drawn underline.
function em(title, phrase, scribble = false) {
  const i = title.indexOf(phrase);
  if (i < 0) throw new Error(`phrase "${phrase}" not in "${title}"`);
  const inner = scribble
    ? `<span class="scribble"><em>${esc(phrase)}</em>${SCRIBBLE}</span>`
    : `<em>${esc(phrase)}</em>`;
  return esc(title.slice(0, i)) + inner + esc(title.slice(i + phrase.length));
}
const SCRIBBLE = `<svg class="scribble__svg" viewBox="0 0 220 24" preserveAspectRatio="none" aria-hidden="true" focusable="false"><path pathLength="1" d="M3 15.5c22-5.2 46-8.6 74-9.4 30-.9 52 1.6 78 4.4 21 2.2 40 2.6 62-1.6M14 20.5c40-4.6 92-6.2 150-3"/></svg>`;

const ICON = {
  arrow: `<svg class="ico" viewBox="0 0 16 16" aria-hidden="true" focusable="false"><path d="M2.5 8h11M9 3.5 13.5 8 9 12.5"/></svg>`,
  arrowUp: `<svg class="ico" viewBox="0 0 16 16" aria-hidden="true" focusable="false"><path d="M8 13.5v-11M3.5 7 8 2.5 12.5 7"/></svg>`,
  ext: `<svg class="ico" viewBox="0 0 16 16" aria-hidden="true" focusable="false"><path d="M5 11 11.5 4.5M6 4.5h5.5V10"/></svg>`,
  copy: `<svg class="ico" viewBox="0 0 16 16" aria-hidden="true" focusable="false"><rect x="5.5" y="5.5" width="8" height="8" rx="1.5"/><path d="M10.5 3.5v-.5a1 1 0 0 0-1-1h-6a1 1 0 0 0-1 1v6a1 1 0 0 0 1 1h.5"/></svg>`,
  check: `<svg class="ico" viewBox="0 0 16 16" aria-hidden="true" focusable="false"><path d="m3 8.5 3.2 3L13 4.5"/></svg>`,
  ig: `<svg class="ico" viewBox="0 0 16 16" aria-hidden="true" focusable="false"><rect x="2" y="2" width="12" height="12" rx="3.5"/><circle cx="8" cy="8" r="2.8"/><circle cx="11.6" cy="4.4" r=".5" fill="currentColor" stroke="none"/></svg>`,
};

function btn(label, href, cls = "btn--ink", attrs = "", icon = ICON.arrow) {
  return `<a class="btn ${cls}" href="${esc(href)}"${attrs ? " " + attrs : ""}><span class="btn__t"><span>${esc(label)}</span><span aria-hidden="true">${esc(label)}</span></span>${icon}</a>`;
}

function secTop(n, label, aside = "") {
  return `<div class="sec-top" data-reveal>
          <p class="eyebrow"><span class="eyebrow__n">— ${n}</span> ${esc(label)}</p>${aside ? `\n          <p class="sec-top__aside">${aside}</p>` : ""}
        </div>`;
}

// ---- image facts (from shared/IMAGES.md + measured sizes) ----
const IMG = {
  "assets/img/hero.jpeg": [1200, 1500, "Cristina, her husband and their two children on an alpine meadow path, a huge mountain behind them"],
  "assets/img/about.jpeg": [1200, 1600, "The family of four in a bright cream living room, warm daylight on the sofa"],
  "assets/img/hotels/food-03-pastries.jpg": [720, 960, "A tiered stand with croissants and muffins"],
  "assets/img/hotels/food-02-bruschetta.jpg": [720, 960, "A bruschetta platter, close up"],
  "assets/img/hotels/family-03-bed-play.jpg": [720, 1081, "Dad and child playing on a hotel bed in warm lamp light"],
  "assets/img/hotels/bergschloessl-05-lounge-tree.jpg": [720, 1079, "A hotel lounge with a Christmas tree in warm evening light"],
  "assets/img/hotels/bergschloessl-01-terrace-view.jpg": [720, 1080, "A covered wooden terrace with a snowy mountain view, mum and child at the table"],
  "assets/img/hotels/bergschloessl-03-pool-swim.jpg": [720, 1080, "Infinity pool with a valley view, a child swimming"],
  "assets/img/hotels/bergschloessl-09-donkeys-child.jpg": [720, 1080, "Mum and child in a blue beanie at the hotel stable"],
  "assets/img/hotels/bergschloessl-02-pool-robe.jpg": [720, 1080, "A woman in a white robe at the infinity pool edge, mountains and blue sky"],
  "assets/img/hotels/bergschloessl-07-ski.jpg": [720, 1080, "Parent and child skiing on a sunny slope"],
  "assets/img/hotels/cover-ski-family.jpg": [1200, 1557, "Mum and two kids in ski gear cheering on a golden sunset slope"],
  "assets/img/hotels/food-01-egg.jpg": [720, 1081, "A breakfast egg station, a hand picking an egg"],
  "assets/img/hotels/family-04-bed-jump.jpg": [720, 1081, "Two kids jumping on a hotel bed"],
  "assets/img/hotels/spaces-02-pool-mountains.jpg": [720, 1280, "An outdoor pool with mountains and blue sky"],
  "assets/img/hotels/rooms-03-espresso-danke.jpg": [720, 1081, "Espresso and a DANKE card on a round table, seen from above"],
  "assets/img/hotels/moments-01-balcony-tea.jpg": [720, 1081, "A woman with tea on a balcony, green garden and mountains"],
  "assets/img/hotels/spaces-03-spa-tea.jpg": [720, 1279, "A hand holding tea glasses by a spa sign"],
  "assets/img/hotels/winter-05-honey-breakfast.jpg": [720, 1030, "Honey jars at breakfast by a snowy window"],
};
function img(p, { lazy = true, cls = "", alt, sizes } = {}) {
  const f = IMG[p];
  if (!f) throw new Error("no image facts for " + p);
  const a = alt != null ? alt : f[2];
  return `<img${cls ? ` class="${cls}"` : ""} src="${A(p)}" alt="${esc(a)}" width="${f[0]}" height="${f[1]}"${lazy ? ' loading="lazy"' : ""} decoding="async"${sizes ? ` sizes="${sizes}"` : ""}>`;
}

// ---- logos: area-normalised sizes so wide and square marks feel equal ----
const LOGO_RATIO = {
  "logo-lego.svg": 1, "logo-milka.svg": 500 / 245, "logo-kinder.png": 307 / 85, "logo-pantene.svg": 191 / 35,
  "logo-kaufland.svg": 1, "logo-tefal.svg": 160.1 / 34.2, "logo-rowenta.svg": 339.5 / 85.1, "logo-beliani.svg": 1920 / 515.9,
  "logo-wella.svg": 120 / 65, "logo-weleda.png": 400 / 70, "logo-sinsay.svg": 380 / 140, "logo-photowall.svg": 1320 / 178,
  "logo-novakid.svg": 95 / 25, "logo-avova.png": 480 / 202, "logo-goodevas.svg": 92 / 90, "logo-ommia.png": 300 / 217,
  "logo-viorica.svg": 232 / 44, "logo-nala.png": 640 / 150, "logo-jborn.png": 184 / 240, "logo-olivioandco.svg": 284 / 129.3,
  "logo-coffeecup.png": 270 / 201, "logo-skycop.svg": 140 / 40, "logo-bergschloessl.png": 480 / 186,
};
function logoSize(file) {
  const r = LOGO_RATIO[file];
  const AREA = 3900;
  let h = Math.sqrt(AREA / r), w = h * r;
  if (h > 54) { h = 54; w = h * r; }
  if (w > 168) { w = 168; h = w / r; }
  return [Math.round(w), Math.round(h)];
}
function logoItem([name, file], hidden) {
  const [w, h] = logoSize(file);
  const light = ["logo-ommia.png", "logo-jborn.png"].includes(file);
  return `<li class="logo${light ? " logo--light" : ""}"><img src="${A("assets/logos/" + file)}" alt="${hidden ? "" : esc(name)}" width="${w}" height="${h}" loading="lazy" decoding="async" draggable="false"></li>`;
}
const logos = BP.brands.logos;
const rowA = logos.slice(0, 12), rowB = logos.slice(12);
function marquee(list, dir, label) {
  const group = (hidden) => `<ul class="marquee__group"${hidden ? ' aria-hidden="true"' : ` aria-label="${esc(label)}"`}>${list.map((l) => logoItem(l, hidden)).join("")}</ul>`;
  return `<div class="marquee marquee--${dir}">
            <div class="marquee__track">${group(false)}${group(true)}</div>
          </div>`;
}

// ---- stats fallbacks (overwritten live by shared/live.js) ----
const nf = (n) => Math.round(n).toLocaleString("en-US");
const compact = (n) => (n >= 1e3 ? (n / 1e3 >= 100 ? Math.round(n / 1e3) : (n / 1e3).toFixed(1).replace(/\.0$/, "")) + "K" : String(n));
const pct = (n) => n.toFixed(1).replace(/\.0$/, "") + "%";
const updated = new Date(S.updated).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });

function bar(group, item, accent = false) {
  const key = `${group}:${item.code || item.label}`;
  return `<li class="bar-row${accent ? " bar-row--accent" : ""}">
                  <span class="bar-row__label">${esc(item.label)}</span>
                  <span class="bar-row__val" data-live="${esc(key)}" data-format="pct">${pct(item.value)}</span>
                  <span class="bar" data-live-bar="${esc(key)}" style="--v:${(item.value / 100).toFixed(3)}"><span class="bar__fill"></span></span>
                </li>`;
}
const women = S.audience.gender.find((g) => g.label === "Women");
const men = S.audience.gender.find((g) => g.label === "Men");
const maxAge = Math.max(...S.audience.age.map((a) => a.value));

// ---- about paragraphs: the last one ends with the pull quote, so it is shown as the quote ----
const paras = BP.about.paragraphs.map((p) => p.replace(BP.about.quote, "").trim()).filter(Boolean);

// ---- services ----
const STAMP = `<svg class="stamp" viewBox="0 0 120 120" aria-hidden="true" focusable="false">
                <defs><path id="stamp-path" d="M60 60m-45 0a45 45 0 1 1 90 0a45 45 0 1 1-90 0"/></defs>
                <circle class="stamp__bg" cx="60" cy="60" r="58"/>
                <text class="stamp__text"><textPath href="#stamp-path" textLength="282" lengthAdjust="spacing">Most requested · Most requested · </textPath></text>
                <path class="stamp__star" d="M60 46v28M46 60h28M50.1 50.1l19.8 19.8M69.9 50.1 50.1 69.9"/>
              </svg>`;

const html = `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
  <meta name="robots" content="noindex, nofollow">
  <title>${esc(BP.name)} · Family + lifestyle creator, Vienna</title>
  <meta name="description" content="Media kit of ${esc(BP.name)} (${esc(BP.handle)}), a Romanian-Italian family and lifestyle creator in Vienna: live Instagram numbers, audience, content, brand collaborations, packages and contact.">
  <meta name="theme-color" content="#F5F0E8">
  <script>window.BP_ROOT="../";document.documentElement.classList.add("js");setTimeout(function(){if(!window.__bpV1)document.documentElement.classList.remove("js")},4000);</script>
  <link rel="preconnect" href="https://fonts.googleapis.com">
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
  <link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Fraunces:ital,opsz,wght,SOFT,WONK@0,9..144,300..600,0..100,0..1;1,9..144,300..600,0..100,0..1&family=Manrope:wght@400;500;600;700&display=swap">
  <link rel="preload" as="image" href="../assets/img/hero.jpeg" fetchpriority="high">
  <link rel="stylesheet" href="../shared/vendor/lenis.css">
  <link rel="stylesheet" href="style.css">
</head>
<body>
  <a class="skip" href="#main">Skip to content</a>
  <div class="grain" aria-hidden="true"></div>
  <div class="cursor" aria-hidden="true"><span class="cursor__label"></span></div>

  <header class="site-header" id="site-header">
    <div class="site-header__inner wrap">
      <a class="wordmark" href="#top" aria-label="${esc(BP.brand)}, back to top"><span class="wordmark__by">by</span> <span class="wordmark__name">Pricope</span></a>
      <nav class="nav" aria-label="Main">
        <ul>
          <li><a href="#about">About</a></li>
          <li><a href="#numbers">Numbers</a></li>
          <li><a href="#work">Content</a></li>
          <li><a href="#brands">Brands</a></li>
          <li><a href="#services">Services</a></li>
          <li><a href="#hotels">Hotels</a></li>
        </ul>
      </nav>
      <div class="site-header__end">
        ${btn(BP.hero.ctaPrimary, "#contact", "btn--ink btn--sm", "", "")}
        <button class="menu-btn" type="button" aria-expanded="false" aria-controls="mobile-menu"><span class="menu-btn__lines" aria-hidden="true"></span><span class="menu-btn__t">Menu</span></button>
      </div>
    </div>
    <div class="mobile-menu" id="mobile-menu" hidden>
      <nav class="wrap" aria-label="Mobile">
        <ul>
          <li><a href="#about"><span aria-hidden="true">01</span>About</a></li>
          <li><a href="#numbers"><span aria-hidden="true">02</span>Numbers</a></li>
          <li><a href="#work"><span aria-hidden="true">04</span>Content</a></li>
          <li><a href="#brands"><span aria-hidden="true">06</span>Brands</a></li>
          <li><a href="#services"><span aria-hidden="true">08</span>Services</a></li>
          <li><a href="#hotels"><span aria-hidden="true">10</span>Hotels</a></li>
          <li><a href="#faq"><span aria-hidden="true">11</span>FAQ</a></li>
          <li><a href="#contact"><span aria-hidden="true">12</span>Contact</a></li>
        </ul>
        <p class="mobile-menu__foot"><a href="mailto:${BP.email}">${BP.email}</a><a href="${BP.instagram}" target="_blank" rel="noopener">${BP.handle}</a></p>
      </nav>
    </div>
  </header>

  <main id="main">
    <!-- Hero -->
    <section class="hero" id="top" aria-label="Introduction">
      <div class="hero__stage wrap">
        <div class="hero__meta">
          <p>${esc(BP.hero.kicker)}</p>
          <p class="hero__meta-mid"><a href="${BP.instagram}" target="_blank" rel="noopener">${esc(BP.handle)}</a></p>
          <p><span data-live="followers">${nf(S.followers)}</span> followers</p>
        </div>
        <div class="hero__row">
          <h1 class="hero__name" aria-label="${esc(BP.name)}"><span class="hero__w hero__w--1"><span>Cristina</span></span><span class="hero__gap" aria-hidden="true"></span><span class="hero__w hero__w--2"><span>Pricope</span></span></h1>
          <figure class="hero__fig">
            <div class="hero__frame">
              ${img("assets/img/hero.jpeg", { lazy: false }).replace("<img", '<img fetchpriority="high"')}
              <p class="hero__overlay" aria-hidden="true">${em(BP.hero.title, "from Vienna.")}</p>
            </div>
          </figure>
        </div>
        <div class="hero__foot">
          <p class="hero__title">${em(BP.hero.title, "from Vienna.")}</p>
          <p class="hero__lede">${esc(BP.hero.lede)}</p>
          <div class="hero__ctas">
            ${btn(BP.hero.ctaPrimary, "#contact", "btn--ink")}
            ${btn(BP.hero.ctaSecondary, "#numbers", "btn--line", "", ICON.arrow.replace('class="ico"', 'class="ico ico--down"'))}
          </div>
        </div>
      </div>
    </section>

    <!-- 01 About -->
    <section class="section about" id="about" aria-labelledby="about-title">
      <div class="wrap">
        ${secTop("01", BP.about.eyebrow, "Vienna · Romanian-Italian roots")}
        <div class="about__grid">
          <div class="about__media">
            <figure class="arch about__fig" data-reveal>
              ${img("assets/img/about.jpeg")}
            </figure>
          </div>
          <div class="about__text">
            <h2 class="h2" id="about-title" data-reveal>${em(BP.about.title, "honest", true)}</h2>
            <div class="about__body" data-read>
              ${paras.map((p) => `<p>${esc(p)}</p>`).join("\n              ")}
            </div>
            <blockquote class="pull" data-reveal>
              <p>${esc(BP.about.quote)}</p>
              <footer>— Cristina</footer>
            </blockquote>
            <dl class="facts" data-reveal>
              ${BP.about.facts.map((f) => `<div class="facts__row"><dt>${esc(f.k)}</dt><dd>${esc(f.v)}</dd></div>`).join("\n              ")}
            </dl>
          </div>
        </div>
      </div>
    </section>

    <!-- 02 Numbers + audience -->
    <section class="section numbers" id="numbers" aria-labelledby="numbers-title">
      <div class="wrap">
        ${secTop("02", BP.numbers.eyebrow, `<span class="live"><span class="live__dot" aria-hidden="true"></span>${esc(BP.numbers.liveLabel)} · updated <span data-live-updated>${updated}</span></span>`)}
        <div class="numbers__head">
          <h2 class="h2" id="numbers-title" data-reveal>${em(BP.numbers.title, "far beyond")}</h2>
          <p class="numbers__note" data-reveal>${esc(BP.numbers.note)}</p>
        </div>
        <dl class="stats" data-reveal>
          <div class="stat"><dt>Followers</dt><dd><span data-live="followers">${nf(S.followers)}</span></dd></div>
          <div class="stat"><dt>Views · last 30 days</dt><dd><span data-live="views30d" data-format="compact">${compact(S.views30d)}</span></dd></div>
          <div class="stat"><dt>Posts</dt><dd><span data-live="posts">${nf(S.posts)}</span></dd></div>
          <div class="stat"><dt>Audience outside Romania</dt><dd><span data-live="outsideRomania" data-format="pct">${pct(S.outsideRomania)}</span></dd></div>
        </dl>
        <p class="numbers__source">Source: ${esc(BP.numbers.source)}</p>

        <div class="audience" role="group" aria-labelledby="audience-title">
          <div class="audience__head">
            <p class="eyebrow" data-reveal>${esc(BP.audience.eyebrow)}</p>
            <h3 class="h3" id="audience-title" data-reveal>${em(BP.audience.title, "across the diaspora.").replace("25–44", '<span class="nw">25–44</span>')}</h3>
            <p class="audience__note" data-reveal>${esc(BP.audience.note)}</p>
          </div>
          <div class="audience__grid">
            <div class="aud" data-reveal>
              <h4 class="aud__title">Gender</h4>
              <div class="split" role="img" aria-label="Women ${pct(women.value)}, men ${pct(men.value)}">
                <span class="split__bar" data-live-bar="gender:Women" style="--v:${(women.value / 100).toFixed(3)}"><span class="split__fill"></span></span>
              </div>
              <ul class="split__legend">
                <li><span class="sw sw--a" aria-hidden="true"></span>Women <strong data-live="gender:Women" data-format="pct">${pct(women.value)}</strong></li>
                <li><span class="sw" aria-hidden="true"></span>Men <strong data-live="gender:Men" data-format="pct">${pct(men.value)}</strong></li>
              </ul>
            </div>
            <div class="aud" data-reveal>
              <h4 class="aud__title">Age</h4>
              <ul class="bars">
                ${S.audience.age.map((a) => bar("age", { label: a.label, value: a.value }, a.value === maxAge)).join("\n                ")}
              </ul>
            </div>
            <div class="aud" data-reveal>
              <h4 class="aud__title">Top countries</h4>
              <ul class="bars">
                ${S.audience.countries.map((c, i) => bar("countries", c, i === 0)).join("\n                ")}
              </ul>
            </div>
          </div>
        </div>
      </div>
    </section>

    <!-- 03 Languages -->
    <section class="section langs" id="languages" aria-labelledby="langs-title">
      <div class="wrap">
        ${secTop("03", "Languages")}
        <div class="langs__head">
          <h2 class="h2" id="langs-title" data-reveal>${em(BP.languages.title, "four countries.")}</h2>
          <p class="langs__text" data-reveal>${esc(BP.languages.text)}</p>
        </div>
        <ol class="langs__list" data-reveal>
          ${BP.languages.list.map((l, i) => `<li class="lang"><span class="lang__n" aria-hidden="true">${["RO", "IT", "EN", "DE"][i]}</span><span class="lang__w">${esc(l)}</span></li>`).join("\n          ")}
        </ol>
      </div>
    </section>

    <!-- 04 Pillars -->
    <section class="pillars" id="work" aria-labelledby="pillars-title">
      <div class="pillars__pin">
        <div class="pillars__track">
          <div class="pillars__intro">
            ${secTop("04", BP.pillars.eyebrow)}
            <h2 class="h2" id="pillars-title" data-reveal>${em(BP.pillars.title, "made of.")}</h2>
            <p class="pillars__hint" aria-hidden="true"><span>Scroll</span>${ICON.arrow}</p>
          </div>
          ${BP.pillars.items.map((p) => `<article class="pillar" data-reveal>
            <figure class="pillar__media">${img(p.img)}</figure>
            <div class="pillar__body">
              <p class="pillar__n">${p.n}</p>
              <h3 class="pillar__title">${esc(p.title)}</h3>
              <p class="pillar__text">${esc(p.text)}</p>
            </div>
          </article>`).join("\n          ")}
        </div>
        <div class="pillars__progress" aria-hidden="true"><span class="pillars__count"><span class="pillars__cur">01</span> / 0${BP.pillars.items.length}</span><span class="pillars__line"><span class="pillars__bar"></span></span></div>
      </div>
    </section>

    <!-- 05 Latest from Instagram -->
    <section class="section feed" id="instagram" aria-labelledby="feed-title">
      <div class="wrap">
        ${secTop("05", "Latest from Instagram", `<a class="u-link" href="${BP.instagram}" target="_blank" rel="noopener">${esc(BP.handle)}</a>`)}
        <div class="feed__head">
          <h2 class="h2" id="feed-title" data-reveal>Latest from <em>Instagram.</em></h2>
          ${btn("Follow " + BP.handle, BP.instagram, "btn--line", 'target="_blank" rel="noopener"', ICON.ext)}
        </div>
        <ul class="feed__grid" data-feed aria-label="Latest Instagram posts"></ul>
        <noscript><p class="feed__fallback">See the latest posts on <a href="${BP.instagram}">Instagram, ${esc(BP.handle)}</a>.</p></noscript>
      </div>
    </section>

    <!-- 06 Brands -->
    <section class="section brands" id="brands" aria-labelledby="brands-title">
      <div class="wrap">
        ${secTop("06", BP.brands.eyebrow, `${logos.length} brands · ${BP.brands.categories.length} categories`)}
        <div class="brands__head">
          <h2 class="h2" id="brands-title" data-reveal>${em(BP.brands.title, "in our home.")}</h2>
          <ul class="cats" data-reveal aria-label="Categories">
            ${BP.brands.categories.map((c) => `<li>${esc(c)}</li>`).join("")}
          </ul>
        </div>
      </div>
      <div class="brands__rows" data-reveal>
        ${marquee(rowA, "left", "Brand collaborations, part one")}
        ${marquee(rowB, "right", "Brand collaborations, part two")}
      </div>
      <div class="wrap">
        <p class="brands__repeat" data-reveal>${(() => { let s = esc(BP.brands.repeat); BP.brands.repeatNames.forEach((n) => { s = s.replace(n, `<em>${esc(n)}</em>`); }); return s; })()}</p>
      </div>
    </section>

    <!-- 07 Case study -->
    <section class="section case" id="case" aria-labelledby="case-title">
      <div class="wrap">
        ${secTop("07", BP.caseStudy.eyebrow, esc(BP.caseStudy.place))}
        <div class="case__head">
          <div class="case__title-wrap" data-reveal>
            <img class="case__logo" src="${A("assets/logos/logo-bergschloessl.png")}" alt="" width="480" height="186" loading="lazy" decoding="async">
            <h2 class="h2 case__title" id="case-title">${em(BP.caseStudy.title, "Bergschlössl")}</h2>
          </div>
          <div class="case__copy" data-reveal>
            <p class="case__place">${esc(BP.caseStudy.place)}</p>
            <p class="case__text">${esc(BP.caseStudy.text)}</p>
          </div>
        </div>
        <div class="case__gallery">
          ${[0, 1, 2].map((c) => `<div class="case__col case__col--${c + 1}">
            ${[BP.caseStudy.images[c], BP.caseStudy.images[c + 3]].map((p) => `<figure class="case__img" data-reveal>${img(p)}</figure>`).join("\n            ")}
          </div>`).join("\n          ")}
        </div>
      </div>
    </section>

    <!-- 08 Services -->
    <section class="section services" id="services" aria-labelledby="services-title">
      <div class="wrap">
        ${secTop("08", BP.services.eyebrow, esc(BP.services.note))}
        <h2 class="h2 services__title" id="services-title" data-reveal>${em(BP.services.title, "a season together.")}</h2>
        <ol class="svc">
          ${BP.services.items.map((s, i) => `<li class="svc__row${s.featured ? " svc__row--featured" : ""}" data-reveal>
            <span class="svc__n">${String(i + 1).padStart(2, "0")}</span>
            <div class="svc__main">
              ${s.featured ? `<p class="svc__badge">${esc(s.badge)}</p>` : ""}
              <h3 class="svc__title">${esc(s.title)}</h3>
            </div>
            <p class="svc__text">${esc(s.text)}</p>
            <ul class="svc__points">${s.points.map((pt) => `<li>${esc(pt)}</li>`).join("")}</ul>
            ${s.featured ? STAMP : ""}
          </li>`).join("\n          ")}
        </ol>
        <div class="services__foot" data-reveal>
          <p>${esc(BP.services.note)}</p>
          ${btn("Request rates", "#contact", "btn--ink")}
        </div>
      </div>
    </section>

    <!-- 09 How it works -->
    <section class="section process" id="process" aria-labelledby="process-title">
      <div class="wrap">
        ${secTop("09", BP.process.eyebrow)}
        <h2 class="h2" id="process-title" data-reveal>${em(BP.process.title, "on time.")}</h2>
        <div class="steps-wrap">
          <span class="steps__line" aria-hidden="true"></span>
          <ol class="steps">
            ${BP.process.steps.map((s) => `<li class="step" data-reveal>
              <span class="step__n" aria-hidden="true">${s.n}</span>
              <h3 class="step__title"><span class="sr">Step ${s.n}: </span>${esc(s.title)}</h3>
              <p>${esc(s.text)}</p>
            </li>`).join("\n            ")}
          </ol>
        </div>
      </div>
    </section>

    <!-- 10 Hotels -->
    <section class="section hotels" id="hotels" aria-labelledby="hotels-title">
      <div class="wrap">
        ${secTop("10", BP.hotels.eyebrow, `<a class="u-link" href="${BP.hotels.url}" target="_blank" rel="noopener">bypricope.com/hotels</a>`)}
        <div class="hotels__head">
          <h2 class="h2" id="hotels-title" data-reveal>${em(BP.hotels.title, "family’s eyes.")}</h2>
          <div class="hotels__copy" data-reveal>
            <p>${esc(BP.hotels.text)}</p>
            ${btn(BP.hotels.cta, BP.hotels.url, "btn--cream", 'target="_blank" rel="noopener"', ICON.ext)}
          </div>
        </div>
        <ul class="deliv">
          ${BP.hotels.deliverables.map((d, i) => `<li class="deliv__item" data-reveal style="--d:${i * 0.08}s"><span class="deliv__n">0${i + 1}</span><h3>${esc(d.title)}</h3><p>${esc(d.text)}</p></li>`).join("\n          ")}
        </ul>
      </div>
      <div class="strip" tabindex="0" role="region" aria-label="Hotel photo strip, scroll sideways" data-cursor="drag" data-lenis-prevent-horizontal>
        <ul class="strip__track">
          ${BP.hotels.gallery.map((g) => `<li class="strip__item"><figure>${img(g.src).replace("<img", '<img draggable="false"')}<figcaption>${esc(g.label)}</figcaption></figure></li>`).join("\n          ")}
        </ul>
      </div>
      <div class="wrap strip__foot" aria-hidden="true">
        <span class="strip__progress"><span class="strip__bar"></span></span>
        <span class="strip__hint">Drag or swipe</span>
      </div>
    </section>

    <!-- 11 FAQ -->
    <section class="section faq" id="faq" aria-labelledby="faq-title">
      <div class="wrap faq__grid">
        <div class="faq__intro">
          ${secTop("11", "FAQ")}
          <h2 class="h2" id="faq-title" data-reveal>Good to <em>know.</em></h2>
          <p class="faq__more" data-reveal>Something else? Write to <a class="u-link" href="mailto:${BP.email}">${BP.email}</a></p>
        </div>
        <div class="faq__list">
          ${BP.faq.map((f, i) => `<div class="faq__item is-open" data-reveal>
            <h3 class="faq__q"><button type="button" id="faq-q${i + 1}" aria-expanded="true" aria-controls="faq-a${i + 1}"><span>${esc(f.q)}</span><span class="faq__icon" aria-hidden="true"></span></button></h3>
            <div class="faq__panel" id="faq-a${i + 1}" role="region" aria-labelledby="faq-q${i + 1}"><div class="faq__inner"><p>${esc(f.a)}</p></div></div>
          </div>`).join("\n          ")}
        </div>
      </div>
    </section>

    <!-- 12 Contact -->
    <section class="section contact" id="contact" aria-labelledby="contact-title">
      <div class="wrap">
        ${secTop("12", BP.contact.eyebrow, `<a class="u-link" href="mailto:${BP.email}">${BP.email}</a>`)}
        <div class="contact__grid">
          <div class="contact__main">
            <h2 class="h2 contact__title" id="contact-title" data-reveal>${em(BP.contact.title, "our day?", true)}</h2>
            <p class="contact__text" data-reveal>${esc(BP.contact.text)}</p>
            <div class="email" data-reveal>
              <a class="email__link" href="mailto:${BP.email}">${BP.email}</a>
              <div class="email__actions">
                <button class="chip email__copy" type="button" data-copy="${BP.email}">${ICON.copy}${ICON.check}<span class="email__copy-t">Copy email</span></button>
                <a class="chip" href="${BP.instagram}" target="_blank" rel="noopener">${ICON.ig}<span>DM ${esc(BP.handle)}</span></a>
              </div>
              <p class="email__status" role="status" aria-live="polite"></p>
            </div>
            <p class="contact__reply live" data-reveal><span class="live__dot" aria-hidden="true"></span>${esc(BP.contact.reply)}</p>
          </div>
          <form class="form" id="contact-form" data-reveal novalidate>
            <p class="form__title">Write a short note</p>
            <div class="form__grid">
              <div class="field">
                <label for="f-name">Your name</label>
                <input id="f-name" name="name" type="text" autocomplete="name" required>
              </div>
              <div class="field">
                <label for="f-brand">Brand</label>
                <input id="f-brand" name="brand" type="text" autocomplete="organization">
              </div>
              <div class="field field--full">
                <label for="f-email">Email</label>
                <input id="f-email" name="email" type="email" autocomplete="email" required>
              </div>
              <div class="field field--full">
                <label for="f-topic">Topic</label>
                <select id="f-topic" name="topic">
                  <option value="">Choose a topic</option>
                  ${BP.contact.formTopics.map((t) => `<option>${esc(t)}</option>`).join("")}
                </select>
              </div>
              <div class="field field--full">
                <label for="f-msg">Message</label>
                <textarea id="f-msg" name="message" rows="4" required aria-describedby="f-msg-hint"></textarea>
                <p class="field__hint" id="f-msg-hint">Campaign brief, timeline and budget range.</p>
              </div>
            </div>
            <div class="form__foot">
              <button class="btn btn--ink" type="submit"><span class="btn__t"><span>Open in my email app</span><span aria-hidden="true">Open in my email app</span></span>${ICON.arrow}</button>
              <p class="form__note">Opens a ready-to-send email to ${BP.email}.</p>
            </div>
            <p class="form__status" role="status" aria-live="polite"></p>
          </form>
        </div>
      </div>
    </section>
  </main>

  <footer class="site-footer">
    <div class="wrap">
      <p class="footer__big" aria-hidden="true"><span class="footer__by">by</span> Pricope</p>
      <div class="footer__row">
        <p>${esc(BP.footer.left)}</p>
        <nav class="footer__nav" aria-label="Legal">
          ${BP.footer.links.map(([t, h]) => `<a href="${h}">${esc(t)}</a>`).join("\n          ")}
        </nav>
        <a class="footer__top" href="#top">Back to top ${ICON.arrowUp}</a>
      </div>
    </div>
  </footer>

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

fs.mkdirSync(ROOT + "/v1", { recursive: true });
fs.writeFileSync(ROOT + "/v1/index.html", html);
console.log("wrote v1/index.html", html.length, "bytes");
