// Generates r3/logos/index.html: five logo directions built from the three round-2 favourites
// (3A pantry label, 3B signature, the "four of us" idea from 1C).
// Run: node tools/build-r3-logos.mjs
import fs from "node:fs";

const ROOT = new URL("../", import.meta.url).pathname;
const f = (n) => +n.toFixed(2);

/* ---------- geometry helpers ---------- */
// Olive leaf: base at (x,y), pointing at angle (deg, 0 = right, -90 = up), length L, half-width W.
function leaf(x, y, ang, L, W) {
  const a = (ang * Math.PI) / 180, c = Math.cos(a), s = Math.sin(a);
  const P = (u, v) => `${f(x + u * c - v * s)},${f(y + u * s + v * c)}`;
  return `M${P(0, 0)} C${P(L * 0.26, -W)} ${P(L * 0.7, -W * 0.9)} ${P(L, 0)} C${P(L * 0.7, W * 0.9)} ${P(L * 0.26, W)} ${P(0, 0)}Z`;
}
function vein(x, y, ang, L) {
  const a = (ang * Math.PI) / 180, c = Math.cos(a), s = Math.sin(a);
  const P = (u, v) => `${f(x + u * c - v * s)},${f(y + u * s + v * c)}`;
  return `M${P(L * 0.12, 0)} Q${P(L * 0.5, -0.6)} ${P(L * 0.84, 0)}`;
}
// Quadratic stem point
const q = (p0, p1, p2, t) => [
  (1 - t) ** 2 * p0[0] + 2 * (1 - t) * t * p1[0] + t * t * p2[0],
  (1 - t) ** 2 * p0[1] + 2 * (1 - t) * t * p1[1] + t * t * p2[1],
];
// Sprig of four leaves in a 64x64 box: two grown leaves low on the stem, two new ones near the top.
function sprig({ veins = false, stemW = 2.2, leafFill = "var(--leaf)", stroke = "currentColor", cls = "" } = {}) {
  const P0 = [30, 61], P1 = [25.5, 36], P2 = [36, 7];
  const L = [
    { t: 0.3, ang: -152, L: 22, W: 5.8 },
    { t: 0.43, ang: -26, L: 21, W: 5.6 },
    { t: 0.66, ang: -140, L: 13.5, W: 3.9 },
    { t: 0.79, ang: -40, L: 12.5, W: 3.6 },
  ];
  let out = `<path class="stem" d="M${P0} Q${P1} ${P2}" fill="none" stroke="${stroke}" stroke-width="${stemW}" stroke-linecap="round" pathLength="1"/>`;
  L.forEach((l, i) => {
    const [x, y] = q(P0, P1, P2, l.t);
    out += `<g class="lf lf${i + 1}" style="transform-origin:${f(x)}px ${f(y)}px"><path d="${leaf(x, y, l.ang, l.L, l.W)}" fill="${leafFill}"/>${veins ? `<path d="${vein(x, y, l.ang, l.L)}" fill="none" stroke="var(--vein,rgba(255,255,255,.55))" stroke-width=".7" stroke-linecap="round"/>` : ""}</g>`;
  });
  return `<g class="sprig ${cls}">${out}</g>`;
}

// Cross-stitch tree: two grown flowers low, two small ones higher up (four of us), on one trunk.
const STITCH = (() => {
  const s = new Set();
  const add = (x, y) => s.add(`${x},${y}`);
  for (let y = 3; y <= 13; y++) add(7, y); // trunk
  [[5, 14], [6, 14], [7, 14], [8, 14], [9, 14], [4, 15], [10, 15]].forEach(([x, y]) => add(x, y)); // ground
  [[6, 11], [5, 10], [4, 9], [8, 11], [9, 10], [10, 9]].forEach(([x, y]) => add(x, y)); // lower branches
  const diamond = (cx, cy, r, fill) => {
    for (let dx = -r; dx <= r; dx++) for (let dy = -r; dy <= r; dy++) {
      const d = Math.abs(dx) + Math.abs(dy);
      if (d === r || (fill && d === 0)) add(cx + dx, cy + dy);
    }
  };
  diamond(2, 7, 2, true); diamond(12, 7, 2, true); // grown flowers
  [[6, 6], [5, 5], [8, 6], [9, 5]].forEach(([x, y]) => add(x, y)); // upper branches
  diamond(4, 3, 1, true); diamond(10, 3, 1, true); // small flowers
  add(7, 2); add(7, 1);
  // order: trunk up first, then branches, then flowers, like sewing it
  return [...s].map((k) => k.split(",").map(Number)).sort((a, b) => (b[1] - a[1]) || (Math.abs(a[0] - 7) - Math.abs(b[0] - 7)));
})();
function stitches({ cell = 4, sw = 1.15, color = "var(--thread)", animate = true } = {}) {
  const w = 15 * cell, h = 16 * cell, k = cell * 0.36;
  const g = STITCH.map(([x, y], i) => {
    const cx = x * cell + cell / 2, cy = y * cell + cell / 2;
    return `<path${animate ? ` style="--i:${i}"` : ""} d="M${f(cx - k)},${f(cy - k)} L${f(cx + k)},${f(cy + k)} M${f(cx + k)},${f(cy - k)} L${f(cx - k)},${f(cy + k)}"/>`;
  }).join("");
  return { w, h, svg: `<g class="st" fill="none" stroke="${color}" stroke-width="${sw}" stroke-linecap="round">${g}</g>` };
}
// Stitched border band: small hollow diamonds with single stitches between them.
function band(n = 13, cell = 4, color = "var(--thread)") {
  const pts = [];
  for (let i = 0; i < n; i++) {
    const cx = 2 + i * 6;
    [[0, -1], [-1, 0], [1, 0], [0, 1]].forEach(([dx, dy]) => pts.push([cx + dx, 1 + dy]));
    if (i < n - 1) pts.push([cx + 3, 1]);
  }
  const k = cell * 0.36;
  const d = pts.map(([x, y]) => { const cx = x * cell + cell / 2, cy = y * cell + cell / 2; return `M${f(cx - k)},${f(cy - k)}L${f(cx + k)},${f(cy + k)}M${f(cx + k)},${f(cy - k)}L${f(cx - k)},${f(cy + k)}`; }).join("");
  const w = (2 + (n - 1) * 6 + 3) * cell;
  return `<svg class="band" viewBox="0 0 ${w} ${3 * cell}" aria-hidden="true"><path d="${d}" fill="none" stroke="${color}" stroke-width="1.1" stroke-linecap="round"/></svg>`;
}

/* ---------- marks ---------- */
const sprigSVG = (o = {}) => `<svg class="${o.cls || "mk"}" viewBox="0 0 64 64" aria-hidden="true">${sprig(o)}</svg>`;

// Vienna window: pediment roof, two small panes on top (the kids, on their parents' shoulders), two tall panes, sun rising on the sill.
function windowSVG({ cls = "mk", sw = 2.4, glow = false, id = "w" } = {}) {
  return `<svg class="${cls} win" viewBox="0 0 64 64" fill="none" stroke="currentColor" stroke-width="${sw}" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
<defs><clipPath id="${id}"><rect x="18" y="17" width="28" height="38"/></clipPath></defs>
${glow ? `<rect x="18" y="17" width="28" height="38" fill="var(--glow)" stroke="none"/>` : ""}
<g clip-path="url(#${id})"><circle class="sun" cx="32" cy="55" r="10.5" fill="var(--sun)" stroke="none"/></g>
<path d="M11 12.5 32 6l21 6.5"/>
<rect x="17" y="16" width="30" height="40" rx="1"/>
<path d="M32 16v40M17 28h30"/>
<path d="M12 56h40M15 60h34" stroke-width="${f(sw * 0.8)}"/>
</svg>`;
}

// Stitched tree
function stitchSVG({ cls = "mk", sw = 1.15, animate = true } = {}) {
  const s = stitches({ sw, animate });
  return `<svg class="${cls} stitch" viewBox="0 0 ${s.w} ${s.h}" aria-hidden="true">${s.svg}</svg>`;
}

// Signed label: printed oval label + handwritten name + four-leaf sprig.
function labelSVG({ cls = "label", id = "lb" } = {}) {
  return `<svg class="${cls}" viewBox="0 0 260 152" aria-hidden="true">
<ellipse cx="130" cy="76" rx="126" ry="72" fill="var(--paper,none)" stroke="currentColor" stroke-width="1.8"/>
<ellipse cx="130" cy="76" rx="118" ry="64" fill="none" stroke="currentColor" stroke-width=".8"/>
<text x="130" y="41" text-anchor="middle" fill="currentColor" font-family="Figtree" font-weight="600" font-size="9.4" letter-spacing="3.6">FAMILY TABLE</text>
<text class="script" x="131" y="87" text-anchor="middle" fill="currentColor" font-family="Meow Script" font-size="53">Pricope</text>
<g transform="translate(131 116) rotate(90) scale(.5) translate(-33 -34)">${sprig({ stemW: 2.2 })}</g>
<text x="132" y="136" text-anchor="middle" fill="currentColor" font-family="Figtree" font-weight="600" font-size="7.6" letter-spacing="3.6">VIENNA</text>
</svg>`;
}

// Under one roof: one pen stroke that underlines the name, rises into a soft roof over it and comes back down, like an arm around the family.
function roofSVG({ cls = "roofmark" } = {}) {
  return `<svg class="${cls}" viewBox="60 0 340 262" aria-hidden="true">
<text class="script" x="232" y="206" text-anchor="middle" fill="currentColor" font-family="Ms Madi" font-size="88">Pricope</text>
<path class="roof" pathLength="1" d="M80 236 V160 A150 150 0 0 1 380 160 V214 C380 236 366 246 336 248 C276 252 190 246 128 234" fill="none" stroke="var(--roof)" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/>
<circle class="dot" cx="230" cy="86" r="7" fill="var(--roof)"/>
</svg>`;
}

/* ---------- page ---------- */
const photo = "../../assets/img/about.jpeg";
const cards = [
  {
    key: "k1", num: "01", title: "Signed label", h2: "The family table, signed",
    mix: ["Pantry label", "Her handwriting", "Four of us"],
    text: "The label you liked, now with the name written by hand in the middle and an olive sprig of four leaves underneath: two grown leaves and two new ones still growing. It reads like a jar from the family pantry that she labelled herself. Calm, warm and made to be printed: stickers, recipe cards, the boxes of her printables.",
    stage: `<div class="labelwrap">${labelSVG()}</div>`,
    dark: `<div style="color:#FBF4E6;--leaf:#B9BF8E;--paper:none">${labelSVG({ cls: "label sm" })}</div>`,
    onPhoto: `<div class="ph-lock" style="color:#3B2519;--leaf:#6E7444">${labelSVG({ cls: "label xs", id: "lb3" })}</div>`,
    fav: `<div class="fav" style="background:#3B2519;color:#FBF4E6;--leaf:#B9BF8E">${sprigSVG({ stemW: 3.2 })}</div>`,
    avatar: `<div class="avatar" style="background:#FBF4E6;color:#3B2519"><span style="font:400 40px/1 'Meow Script';transform:translateY(2px)">P</span></div>`,
    note: "Script: Meow Script (free). If Cristina writes “Pricope” on paper, we trace her real hand and use it here instead.",
  },
  {
    key: "k2", num: "02", title: "Four leaves", h2: "An olive sprig of four",
    mix: ["Four of us", "Italian roots", "Label as stamp"],
    text: "One olive sprig with four leaves: two grown, two small and still growing at the top. The Italian side of the family, the table, and the olive branch as a quiet sign of peace and faith, without saying it out loud. The mark stands on its own, so it works as a stamp, a favicon and a small sign on every photo.",
    stage: `<div class="lock k2lock">${sprigSVG({ veins: true })}<span class="wm"><span class="by">by</span> Pricope<small>Family table · Vienna</small></span></div>`,
    dark: `<div class="lock k2lock sm" style="color:#F1ECDF;--leaf:#A9B47E;--vein:rgba(36,40,24,.5)">${sprigSVG({ veins: true })}<span class="wm"><span class="by">by</span> Pricope</span></div>`,
    onPhoto: `<div class="ph-lock k2lock xs" style="color:#2B2A20;--leaf:#5E6B3A">${sprigSVG({ veins: true })}<span class="wm"><span class="by">by</span> Pricope</span></div>`,
    fav: `<div class="fav" style="background:#2F3324;color:#F1ECDF;--leaf:#A9B47E">${sprigSVG({ stemW: 3 })}</div>`,
    avatar: `<div class="avatar" style="background:#5E6B3A;color:#F1ECDF;--leaf:#F1ECDF">${sprigSVG({ stemW: 3 })}</div>`,
    note: "Wordmark: Fraunces (free). The four leaves can also sit alone at the end of a caption or on a recipe card.",
  },
  {
    key: "k3", num: "03", title: "The Vienna window", h2: "Two tall, two small, one window",
    mix: ["Four of us", "Home in Vienna", "The sunrise"],
    text: "The four of them, drawn as an old Vienna window: two tall panes below and two small panes on top, like kids riding on their parents’ shoulders. A little roof over it, and the sun rising on the sill, the same sunrise that moves through the page as you scroll. Family, home and slow mornings in one simple mark.",
    stage: `<div class="lock k3lock">${windowSVG({ id: "w1" })}<span class="wm"><span class="by">by</span> Pricope<small>A family home in Vienna</small></span></div>`,
    dark: `<div class="lock k3lock sm" style="color:#F6E7D6;--sun:#F0A868;--glow:rgba(240,168,104,.16)">${windowSVG({ id: "w2", glow: true })}<span class="wm"><span class="by">by</span> Pricope</span></div>`,
    onPhoto: `<div class="ph-lock k3lock xs" style="color:#2A1F18;--sun:#D9773F">${windowSVG({ id: "w3" })}<span class="wm"><span class="by">by</span> Pricope</span></div>`,
    fav: `<div class="fav" style="background:#2A1F18;color:#F6E7D6;--sun:#F0A868">${windowSVG({ id: "w4", sw: 3.4 })}</div>`,
    avatar: `<div class="avatar" style="background:#F3D2B5;color:#2A1F18;--sun:#C2412B">${windowSVG({ id: "w5", sw: 3.4 })}</div>`,
    note: "On the site, the sun in the window rises as the page starts and sets in the footer.",
  },
  {
    key: "k4", num: "04", title: "Stitched", h2: "Sewn like a Romanian tablecloth",
    mix: ["Four of us", "Romanian roots", "Family table"],
    text: "Red cross-stitch like on a Romanian tablecloth or blouse: a small tree with two grown flowers and two small ones on the same trunk. It brings the Romanian side to the table, next to the Italian olive. Warm and handmade, but calm: one colour of thread on linen.",
    stage: `<div class="k4stage">${stitchSVG()}<span class="wm4">PRICOPE</span>${band()}<span class="sub4">Family table · Vienna</span></div>`,
    dark: `<div class="k4stage sm" style="color:#F2EADB;--thread:#E0705F">${stitchSVG({ animate: false })}<span class="wm4">PRICOPE</span></div>`,
    onPhoto: `<div class="ph-lock k4stage xs" style="color:#3B2519">${stitchSVG({ animate: false })}<span class="wm4">PRICOPE</span></div>`,
    fav: `<div class="fav" style="background:#3B2519;--thread:#EE8A78">${stitchSVG({ sw: 1.6, animate: false })}</div>`,
    avatar: `<div class="avatar linen" style="--thread:#B3261E">${stitchSVG({ sw: 1.5, animate: false })}</div>`,
    note: "Can also be really embroidered on a tablecloth or tote for a Reel. The stitch pattern makes an easy border for the site and the printables.",
  },
  {
    key: "k5", num: "05", title: "Under one arch", h2: "A signature with an arm around it",
    mix: ["Her handwriting", "The arch", "One family"],
    text: "The signature you liked, with one pen line around it: it rises like the arches in their living room, comes down the other side and turns into the swash under the name, like an arm around the family. A small sun rises under the arch. When the page loads, the line draws itself, as if she just signed it.",
    stage: `${roofSVG()}<span class="sub5">Family · Vienna</span>`,
    dark: `<div style="color:#FFF4E8;--roof:#E9A27E">${roofSVG({ cls: "roofmark sm" })}</div>`,
    onPhoto: `<div class="ph-lock" style="color:#2E2420;--roof:#B8593A">${roofSVG({ cls: "roofmark xs" })}</div>`,
    fav: `<div class="fav" style="background:#2E2420;color:#FFF4E8"><svg viewBox="0 0 64 64" aria-hidden="true"><path d="M13 58V30a19 19 0 0 1 38 0v28" fill="none" stroke="#E9A27E" stroke-width="3.2" stroke-linecap="round"/><circle cx="32" cy="22" r="3.6" fill="#E9A27E"/><text x="33" y="54" text-anchor="middle" fill="currentColor" font-family="Ms Madi" font-size="34">P</text></svg></div>`,
    avatar: `<div class="avatar" style="background:#FFF4E8;color:#2E2420"><svg viewBox="0 0 64 64" aria-hidden="true"><path d="M12 60V30a20 20 0 0 1 40 0v30" fill="none" stroke="#B8593A" stroke-width="2.6" stroke-linecap="round"/><circle cx="32" cy="21" r="3.6" fill="#B8593A"/><text x="33" y="55" text-anchor="middle" fill="currentColor" font-family="Ms Madi" font-size="36">P</text></svg></div>`,
    note: "Script: Ms Madi (free). Best version: Cristina signs on paper, we trace it and keep this one arch line.",
  },
];

const cardHTML = (c) => `
  <article class="card ${c.key}" id="logo-${c.num}">
    <div class="top">
      <div class="stage" data-anim>
        ${c.stage}
        <button class="replay" type="button" aria-label="Play the ${c.title} animation again">Replay</button>
      </div>
      <div class="uses">
        <div class="u dark">${c.dark}<span class="cap">On dark</span></div>
        <div class="u photo" style="background-image:url(${photo})">${c.onPhoto}<span class="cap">On her photo</span></div>
        <div class="u small"><div class="pair">${c.fav}${c.avatar}</div><span class="cap">Favicon · Instagram</span></div>
      </div>
    </div>
    <div class="meta">
      <div class="ml">
        <div class="num">${c.num} · ${c.title}</div>
        <h2>${c.h2}</h2>
        <ul class="mix" aria-label="Built from">${c.mix.map((m) => `<li>${m}</li>`).join("")}</ul>
      </div>
      <div class="mr">
        <p>${c.text}</p>
        <p class="note">${c.note}</p>
      </div>
    </div>
  </article>`;

const lineup = cards.map((c) => `<figure>${c.avatar}<figcaption>${c.num} · ${c.title}</figcaption></figure>`).join("");

const html = `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="robots" content="noindex, nofollow">
<title>by Pricope · Logo directions · Round 3</title>
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Fraunces:ital,opsz,wght,SOFT@0,9..144,300..600,0..100;1,9..144,300..600,0..100&family=Manrope:wght@400;500;600&family=Young+Serif&family=Figtree:wght@400;500;600;700&family=Meow+Script&family=Ms+Madi&family=Instrument+Serif:ital@0;1&display=swap" rel="stylesheet">
<link rel="stylesheet" href="style.css">
<script>document.documentElement.classList.add("js")</script>
</head>
<body>
<div class="wrap">
  <header class="head">
    <div class="kicker"><a href="../../">by Pricope</a> · Round 3 · Logo directions</div>
    <h1>Five logos, one <em>family table</em></h1>
    <p class="lede">The three favourites from round 2, taken further: the Family table label, the handwritten signature and the idea of the four of them, two parents and two little ones. Each logo below is shown big, on dark, on one of her photos, as a favicon and as an Instagram avatar.</p>
  </header>

  <div class="cards">${cards.map(cardHTML).join("")}
  </div>

  <section class="lineup" aria-labelledby="lineup-h">
    <h2 id="lineup-h">Side by side, as Instagram avatars</h2>
    <div class="row5">${lineup}</div>
  </section>

  <p class="foot">All fonts are free Google Fonts and every mark is drawn as simple lines, so it stays sharp from a 16 px favicon to a printed sticker. Nothing here is final: pick one (or a mix), then we refine it and draw the final files.</p>
</div>
<script src="main.js" defer></script>
<script>window.BP_ROOT="../../";</script>
<script src="../../shared/switcher.js" defer></script>
</body>
</html>
`;

fs.mkdirSync(ROOT + "r3/logos", { recursive: true });
fs.writeFileSync(ROOT + "r3/logos/index.html", html);
console.log("wrote r3/logos/index.html", html.length, "bytes,", STITCH.length, "stitches");
