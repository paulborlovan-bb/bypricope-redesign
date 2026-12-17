/* Review-only switcher between the variants. Not part of the final site. */
(function () {
  if (/[?&]shot/.test(location.search)) return;
  var root = window.BP_ROOT || "";
  var path = location.pathname;
  var r2 = /\/r2\//.test(path) || /\/r3\//.test(path);
  var pv = /\/preview\//.test(path);
  var items;
  if (pv) {
    items = [["1", "Version 1", ""], ["2", "Version 2", ""]];
  } else if (r2) {
    items = [["1a", "1A", "Journal Daylight"], ["1b", "1B", "Journal Masthead"], ["1c", "1C", "Journal Golden Hour"],
             ["3a", "3A", "Recipe Box"], ["3b", "3B", "Breakfast to Dinner"], ["3c", "3C", "Family Planner"], ["logos", "Logos", ""], ["r3logos", "Logos 2", ""]];
  } else {
    items = [["v1", "1", "Journal"], ["v2", "2", "Alpine"], ["v3", "3", "Sunday Table"], ["v4", "4", "A Day With Us"], ["v5", "5", "Studio"]];
  }
  var css = "#bp-switch{position:fixed;left:50%;bottom:14px;transform:translateX(-50%);z-index:2147483000;display:flex;align-items:center;gap:2px;padding:4px;border-radius:999px;background:rgba(24,20,17,.78);backdrop-filter:blur(12px);-webkit-backdrop-filter:blur(12px);font:500 12px/1 system-ui,-apple-system,sans-serif;box-shadow:0 6px 24px rgba(0,0,0,.18);opacity:.55;transition:opacity .25s;max-width:calc(100vw - 16px);overflow-x:auto;scrollbar-width:none}" +
    "#bp-switch::-webkit-scrollbar{display:none}" +
    "#bp-switch:hover,#bp-switch:focus-within{opacity:1}" +
    "#bp-switch a{color:#f3ece3;text-decoration:none;padding:7px 10px;border-radius:999px;white-space:nowrap}" +
    "#bp-switch a:hover{background:rgba(255,255,255,.12)}" +
    "#bp-switch a[aria-current]{background:#f3ece3;color:#1d1814}" +
    "#bp-switch .bp-sep{width:1px;height:16px;background:rgba(255,255,255,.2);margin:0 4px}" +
    "@media (max-width:900px){#bp-switch .bp-n{display:none}}";
  var s = document.createElement("style"); s.textContent = css; document.head.appendChild(s);
  var nav = document.createElement("nav"); nav.id = "bp-switch"; nav.setAttribute("aria-label", "Design variants");
  var base = pv ? root + "preview/" : r2 ? root + "r2/" : root;
  var home = pv ? root + "preview/" : root;
  var html = '<a href="' + home + '"' + (pv && /\/preview\/(index\.html)?$/.test(path) ? ' aria-current="page"' : "") + '>' + (pv ? "Overview" : "All") + '</a><span class="bp-sep"></span>';
  items.forEach(function (it) {
    var href = it[0] === "r3logos" ? root + "r3/logos/" : base + it[0] + "/";
    var here = it[0] === "r3logos" ? /\/r3\/logos\//.test(path) : it[0] === "logos" ? /\/r2\/logos\//.test(path) : path.indexOf("/" + it[0] + "/") > -1;
    html += '<a href="' + href + '"' + (here ? ' aria-current="page"' : "") + (it[2] ? ' title="' + it[2] + '"' : "") + ">" + it[1] + (it[2] ? '<span class="bp-n"> · ' + it[2] + "</span>" : "") + "</a>";
  });
  if (r2 && !pv) html += '<span class="bp-sep"></span><a href="' + root + 'v1/" title="Round 1">R1</a>';
  nav.innerHTML = html;
  (document.body ? Promise.resolve() : new Promise(function (r) { document.addEventListener("DOMContentLoaded", r); }))
    .then(function () { document.body.appendChild(nav); });
})();
