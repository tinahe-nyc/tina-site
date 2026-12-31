/* Runs after site.js on pages with the field guide look: rewords a few labels, then fits a marker stroke to every link. */
(function () {
  "use strict";
  var all = function (s) { return [].slice.call(document.querySelectorAll(s)); };
  all(".lnk,.more a").forEach(function (a) { a.lastChild.textContent = a.lastChild.textContent.replace(/\s*[→↗▶]\s*$/, ""); });
  all(".arr,.ext").forEach(function (e) { e.remove(); });
  all(".play").forEach(function (e) { e.textContent = "Clip"; });
  all(".lnk[data-yt]").forEach(function (a) { a.title = "Plays here on this page"; });
  all(".next b").forEach(function (b) { b.textContent = "Next:"; });
  all(".when b").forEach(function (b) { b.nextSibling.textContent = " " + b.nextSibling.textContent; });
  all(".src,.wip").forEach(function (p) { p.classList.remove("mono"); });

  /* A link to a section opens there at once, unless the visitor has already moved or come back to a saved place. */
  var nav = performance.getEntriesByType && performance.getEntriesByType("navigation")[0], moved = false;
  var land = function () {
    var el = location.hash.length > 1 && document.getElementById(location.hash.slice(1));
    if (el && !moved && (!nav || nav.type === "navigate")) el.scrollIntoView();
  };
  ["wheel", "touchstart", "keydown", "pointerdown"].forEach(function (e) { addEventListener(e, function () { moved = true; }, { passive: true, once: true }); });
  land();
  var settle = function () { land(); setTimeout(function () { document.documentElement.classList.add("settled"); }, 100); };
  if (document.readyState === "complete") settle(); else addEventListener("load", settle);

  /* Each link gets the stroke in look.css drawn nearest to its own length, so the ragged ends stay outside the words. */
  var LEN = { s: 92, m: 150, t: 320, x: 620 };
  /* Text links share the marker. Reading filters and the illustrated mail link handle their own targets. */
  var links = all("a[href]:not(.post,.hl),.post u");
  var off = function (w, k) { return Math.abs(Math.log(w / LEN[k])); };
  var fit = function () {
    links.forEach(function (a, i) {
      var r = a.getClientRects()[0], best = "s"; if (!r || !r.height) return;
      var w = r.width / r.height * 36;
      for (var k in LEN) if (off(w, k) < off(w, best)) best = k;
      a.style.setProperty("--m", "var(--" + best + (i % 3 + 1) + ")");
    });
  };
  fit(); if (document.fonts) document.fonts.ready.then(fit);
  var t; addEventListener("resize", function () { clearTimeout(t); t = setTimeout(fit, 200); });
})();
