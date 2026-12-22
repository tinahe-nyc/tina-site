/* The highlighter's ink, the menu's graph paper, and specimens that wake up by themselves. Without it the page reads the same. */
(function () {
  "use strict";
  var H = document.documentElement, all = function (s) { return [].slice.call(document.querySelectorAll(s)); };
  var calm = matchMedia("(prefers-reduced-motion: reduce)").matches, mouse = matchMedia("(hover: hover) and (pointer: fine)").matches;

  /* the marker strokes from look.css, in see-through ink; long titles take a little longer to cross than short words */
  var cs = getComputedStyle(H), made = {};
  var ink = function (name, a) { var k = name + a; if (made[k]) return made[k];
    return made[k] = cs.getPropertyValue(name).trim().replace("%3Csvg ", "%3Csvg opacity='" + a + "' "); };
  var links = all(".contents a,.lnk,.more a,.into a,.mast .where a,.post u,.entry h3 a,.read h3 a,.tool h3 a");
  var paint = function () { var n = H.getAttribute("data-ed") === "night";
    links.forEach(function (a) { var m = /--\w+/.exec(a.style.getPropertyValue("--m")); a.style.setProperty("--mk", ink(m ? m[0] : "--m1", n ? ".38" : a.closest(".mast") ? ".42" : ".55"));
      var r = a.getClientRects()[0]; if (r) a.style.setProperty("--t", Math.min(.62, .26 + r.width / 1100).toFixed(2) + "s"); }); };
  paint(); setTimeout(paint, 900); document.getElementById("ed").addEventListener("click", paint); addEventListener("resize", function () { setTimeout(paint, 260); });

  /* the ink fades when you leave, instead of rolling back */
  var fade = function (a) { a.classList.remove("fading"); void a.offsetWidth; a.classList.add("fading"); setTimeout(function () { a.classList.remove("fading"); }, 430); };
  if (!calm) links.forEach(function (a) { var h = a.closest(".post") || a; h.addEventListener("mouseleave", function () { fade(a); });
    if (a.closest(".contents")) { var was = a.classList.contains("here"); new MutationObserver(function () { var n = a.classList.contains("here"); if (was && !n) fade(a); was = n; }).observe(a, { attributes: true, attributeFilter: ["class"] }); } });

  /* the graph paper beside the menu stays in step with the graph paper behind the page */
  var nav = document.querySelector(".contents"), step = function () { nav.style.setProperty("--gy", (-nav.getBoundingClientRect().top - scrollY) + "px"); };
  step(); addEventListener("scroll", step, { passive: true }); addEventListener("resize", step); addEventListener("load", step);

  /* specimens wake up when you reach them (phones already do this in site.js) */
  if (!calm && mouse && "IntersectionObserver" in window) {
    ["mouseenter", "mouseleave"].forEach(function (e) { document.addEventListener(e, function (x) { if (x.target.classList && x.target.classList.contains("wakes")) x.stopImmediatePropagation(); }, true); });
    var io = new IntersectionObserver(function (es) { var wait = 0; es.forEach(function (en) { var b = en.target, v = b._v; clearTimeout(b._t);
      if (!en.isIntersecting) { if (v) { v.pause(); v.classList.remove("on"); } return; }
      b._t = setTimeout(function () { if (!v) { v = b._v = document.createElement("video"); v.className = "live"; v.muted = v.loop = v.playsInline = true; v.setAttribute("aria-hidden", "true"); v.style.cssText = "inset:0;width:100%;height:100%"; v.src = (H.getAttribute("data-site") || "") + b._src; b.querySelector(".frame").appendChild(v); }
        v.play().then(function () { v.classList.add("on"); }, function () {}); }, 700 + 450 * wait++); }); }, { threshold: .6 });
    all("#scope .shot").forEach(function (b, i) { var o = window.CONTENT.microscopy[i]; if (!o || !o.video) return; b._src = o.video; b.classList.add("wakes"); var p = b.querySelector(".play"); if (p) p.remove(); io.observe(b); });
  }
})();
