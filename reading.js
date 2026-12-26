/* The full reading page: read / to read and the topics sit in the margin, like the index at the edge of a notebook.
   On a phone they are one bar that stays at the top, and the topics open from a word in it.
   The readings and their topics come from content.js. The Almanac's short list is in site.js. */
(function () {
  "use strict";
  var H = document.documentElement, root = document.getElementById("readings"), LIST = window.CONTENT.reading.slice();
  if (!root) return;
  /* newest first, but the two newest readings with a note move up to 2nd and 5th place, so there is handwriting near the top */
  LIST.filter(function (r) { return r.note; }).slice(0, 2).forEach(function (r, i) {
    var from = LIST.indexOf(r), to = [1, 4][i];
    if (from > to) LIST.splice(to, 0, LIST.splice(from, 1)[0]);
  });
  var show = "all", topic = "";
  var esc = function (s) { return String(s).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); };
  var has = function (r, t) { return (r.topics || []).indexOf(t) >= 0; };
  var isRead = function (r) { return r.status === "read"; };
  var names = [];
  LIST.forEach(function (r) { (r.topics || []).forEach(function (t) { if (names.indexOf(t) < 0) names.push(t); }); });
  names.sort(function (a, b) { return a.localeCompare(b); });
  /* a very long title stops at its first "?" or ":"; the whole title shows when you point at it */
  var short = function (t) { if (t.length <= 72) return t; var m = /^(.{12,80}?)(\?|:) /.exec(t); return m ? m[1] + (m[2] === "?" ? "?" : "") : t; };

  var choice = function (kind, val, label) { return '<button type="button" class="hl" data-' + kind + '="' + esc(val) + '">' + esc(label) + "</button>"; };
  root.innerHTML = '<aside><div role="group" aria-label="Read or to read">' + choice("show", "all", "All") + choice("show", "read", "Read") + choice("show", "todo", "To read") + "</div>" +
    '<button type="button" class="hl tb" aria-expanded="false" aria-controls="topics"></button><div id="topics" role="group" aria-label="Topic">' + choice("topic", "", "All topics") + names.map(function (t) { return choice("topic", t, t); }).join("") + "</div></aside>" +
    '<div class="ls">' + LIST.map(function (r) {
      var s = short(r.title);
      return '<article class="r">' +
        '<h3><a class="hl" href="' + esc(r.url) + '" target="_blank" rel="noopener"' + (s !== r.title ? ' title="' + esc(r.title) + '"' : "") + ">" + esc(s) + "</a>" +
        (isRead(r) ? '<span class="ck">&nbsp;<span aria-hidden="true">✓</span><span class="sr">(finished)</span></span>' : "") + "</h3>" +
        '<p class="who">' + esc(r.source || "") + "</p>" +
        (r.note ? '<p class="nt">' + esc(r.note) + "</p>" : "") + "</article>";
    }).join("") + '<p class="none" hidden>Nothing here yet.</p></div><p class="sr" role="status"></p>';
  var all = function (s) { return [].slice.call(root.querySelectorAll(s)); };
  var rows = all(".r"), side = root.querySelector("aside"), ls = root.querySelector(".ls");

  /* the site's highlighter: the stroke from look.css nearest to each word's length, in see-through ink */
  var LEN = { s: 92, m: 150, t: 320, x: 620 }, cs = getComputedStyle(H);
  var paint = function () {
    var night = H.getAttribute("data-ed") === "night";
    root.style.setProperty("--dab", cs.getPropertyValue("--s2").trim().replace("%3Csvg ", "%3Csvg opacity='" + (night ? ".38" : ".55") + "' "));
    all(".hl").forEach(function (a, i) {
      var b = a.getClientRects()[0]; if (!b || !b.height) return;
      var w = b.width / b.height * 36, best = "s";
      for (var k in LEN) if (Math.abs(Math.log(w / LEN[k])) < Math.abs(Math.log(w / LEN[best]))) best = k;
      a.style.setProperty("--mk", cs.getPropertyValue("--" + best + (i % 3 + 1)).trim().replace("%3Csvg ", "%3Csvg opacity='" + (night ? ".38" : ".55") + "' "));
      a.style.setProperty("--t", Math.min(.62, .26 + b.width / 1100).toFixed(2) + "s");
    });
  };
  root.addEventListener("mouseout", function (e) {
    var a = e.target.closest(".hl"); if (!a || a.contains(e.relatedTarget)) return;
    a.classList.remove("fading"); void a.offsetWidth; a.classList.add("fading"); setTimeout(function () { a.classList.remove("fading"); }, 430);
  });

  /* on a phone the topics fold into one word that opens them */
  var tb = root.querySelector(".tb");
  var fold = function (open) { tb.setAttribute("aria-expanded", !!open); if (open) paint(); };
  document.addEventListener("click", function (e) { if (!side.contains(e.target)) fold(false); });
  document.addEventListener("keydown", function (e) { if (e.key === "Escape" && tb.getAttribute("aria-expanded") === "true") { fold(false); tb.focus(); } });

  var draw = function (say) {
    var n = 0;
    LIST.forEach(function (r, i) {
      var on = (show === "all" || isRead(r) === (show === "read")) && (!topic || has(r, topic));
      rows[i].hidden = !on; if (on) n++;
    });
    root.querySelector(".none").hidden = n > 0;
    all("aside button").forEach(function (b) { b.setAttribute("aria-pressed", b.hasAttribute("data-show") ? b.dataset.show === show : b.dataset.topic === topic); });
    tb.textContent = topic || "All topics";
    paint();
    if (say) root.querySelector("[role=status]").textContent = n + (n === 1 ? " reading" : " readings");
  };
  root.addEventListener("click", function (e) {
    var b = e.target.closest("button"); if (!b) return;
    if (b === tb) { fold(tb.getAttribute("aria-expanded") !== "true"); return; }
    if (tb.getAttribute("aria-expanded") === "true") { fold(false); tb.focus({ preventScroll: true }); }
    if (b.hasAttribute("data-show")) show = b.dataset.show; else topic = b.dataset.topic;
    draw(true);
    if (ls.getBoundingClientRect().top < 0) root.scrollIntoView();
  });

  /* pointing at a topic puts a dab of highlighter beside its readings */
  var mark = function (t) { rows.forEach(function (x, i) { x.classList.toggle("mk", !!t && has(LIST[i], t)); }); };
  side.addEventListener("mouseover", function (e) { var b = e.target.closest("[data-topic]"); mark(b ? b.dataset.topic : ""); });
  side.addEventListener("mouseleave", function () { mark(""); });
  side.addEventListener("focusin", function (e) { var b = e.target.closest("[data-topic]"); mark(b && b.matches(":focus-visible") ? b.dataset.topic : ""); });
  side.addEventListener("focusout", function () { mark(""); });

  draw(false); if (document.fonts) document.fonts.ready.then(paint);
  addEventListener("resize", paint); document.getElementById("ed").addEventListener("click", function () { setTimeout(paint); });
})();
