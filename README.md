# by Pricope — media kit redesign (round 1)

Five design directions for bypricope.com (Cristina Pricope, @pricope_family).

- `index.html` — overview of the five variants
- `v1/` … `v5/` — the variants (Journal, Alpine, Sunday Table, A Day With Us, Studio)
- `shared/content.js` — all copy, restructured from the live site (one source for every variant)
- `shared/stats.json` — live Instagram numbers (snapshot; later rewritten daily from the Instagram API)
- `shared/live.js` — count-up + data hooks used by every variant
- `assets/` — real photos and logos from the current site and Instagram

Local preview: `node serve.mjs 8794` → http://localhost:8794

Note: `tools/build-v1.mjs`, `build-v3.mjs`, `build-v4.mjs` and `v5/build.mjs` generate those variants' `index.html` from `shared/content.js`.
Running them overwrites hand edits in that `index.html`.
