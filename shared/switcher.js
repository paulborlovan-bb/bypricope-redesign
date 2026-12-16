/* Review-only switcher between the five variants. Not part of the final site. */
(function () {
  if (/[?&]shot/.test(location.search)) return;
  var names = ["Journal", "Alpine", "Sunday Table", "A Day With Us", "Studio"];
  var m = location.pathname.match(/\/v(\d)\//);
  var cur = m ? +m[1] : 0;
  var root = window.BP_ROOT || "";
  var css = "#bp-switch{position:fixed;left:50%;bottom:14px;transform:translateX(-50%);z-index:2147483000;display:flex;align-items:center;gap:2px;padding:4px;border-radius:999px;background:rgba(24,20,17,.78);backdrop-filter:blur(12px);-webkit-backdrop-filter:blur(12px);font:500 12px/1 system-ui,-apple-system,sans-serif;box-shadow:0 6px 24px rgba(0,0,0,.18);opacity:.55;transition:opacity .25s}" +
    "#bp-switch:hover,#bp-switch:focus-within{opacity:1}" +
    "#bp-switch a{color:#f3ece3;text-decoration:none;padding:7px 10px;border-radius:999px;white-space:nowrap}" +
    "#bp-switch a:hover{background:rgba(255,255,255,.12)}" +
    "#bp-switch a[aria-current]{background:#f3ece3;color:#1d1814}" +
    "@media (max-width:560px){#bp-switch .bp-n{display:none}}";
  var s = document.createElement("style"); s.textContent = css; document.head.appendChild(s);
  var nav = document.createElement("nav"); nav.id = "bp-switch"; nav.setAttribute("aria-label", "Design variants");
  var html = '<a href="' + root + '">All</a>';
  for (var i = 1; i <= 5; i++) {
    html += '<a href="' + root + 'v' + i + '/"' + (i === cur ? ' aria-current="page"' : "") + ' title="' + names[i - 1] + '">' + i + '<span class="bp-n"> · ' + names[i - 1] + "</span></a>";
  }
  nav.innerHTML = html;
  (document.body ? Promise.resolve() : new Promise(function (r) { document.addEventListener("DOMContentLoaded", r); }))
    .then(function () { document.body.appendChild(nav); });
})();
