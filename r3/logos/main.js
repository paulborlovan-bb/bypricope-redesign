/* Draw each logo in when its card comes into view; "Replay" plays it again. */
(function () {
  var stages = document.querySelectorAll("[data-anim]");
  function play(el) { el.classList.remove("play"); void el.offsetWidth; el.classList.add("play"); }
  function start() {
    if (/[?&]shot/.test(location.search)) { stages.forEach(play); return; }
    if (!("IntersectionObserver" in window)) { stages.forEach(play); return; }
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) { if (e.isIntersecting) { play(e.target); io.unobserve(e.target); } });
    }, { threshold: 0.3 });
    stages.forEach(function (s) { io.observe(s); });
  }
  stages.forEach(function (s) {
    var b = s.querySelector(".replay");
    if (b) b.addEventListener("click", function () { play(s); });
  });
  // wait for the script fonts so the handwriting reveal never shows a fallback font
  var ready = document.fonts && document.fonts.ready ? document.fonts.ready : Promise.resolve();
  Promise.race([ready, new Promise(function (r) { setTimeout(r, 1500); })]).then(start);
})();
