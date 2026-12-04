/* The slime mold on the home page.

   Not a drawing: a small version of the model biologists use for Physarum polycephalum
   (Tero, Kobayashi & Nakagaki 2007; Tero et al. 2010, the Tokyo rail network one).

   1. An invisible mesh covers the dish. The mold starts on the About oat and grows over the mesh as a
      fan-shaped sheet, faster toward the smell of the other oats (and around anything in its way).
   2. Its body is a network of tubes. Every frame we solve for how the cytoplasm flows through them
      (Kirchhoff's laws, like current in a circuit), with one oat pumping and the others drinking.
   3. Tubes that carry a lot of flow get wider; tubes that carry little shrink and are abandoned.
      The sheet thins into veins, and what is left is an efficient network joining every oat.
   4. Where it has been, it leaves a faint trail of slime. Real Physarum uses that trail as an
      outside memory, and avoids it when it goes looking for food again (Reid et al. 2012).

   The tubes pulse in a slow wave (shuttle streaming), and a click puts down a new oat. */
(function () {
"use strict";

var SECTIONS = [["I.", "About", "almanac.html#about"], ["II.", "Quest log", "quests.html"], ["III.", "Microscopy", "microscopy.html"],
                ["IV.", "Tools", "tools.html"], ["V.", "Art", "art.html"], ["VI.", "Reading", "reading.html"]];
var Q = new URLSearchParams(location.search);
function qn(k, d) { var v = Q.get(k); return v !== null && v !== "" && !isNaN(+v) ? +v : d; }

var cv = document.getElementById("cv");
var gl = cv.getContext("webgl2", { antialias: false, alpha: false, premultipliedAlpha: false });
function fail() { document.getElementById("fb").style.display = "flex";
  ["bar", "tools"].forEach(function (c) { var e = document.querySelector("." + c); if (e) e.style.display = "none"; }); }
if (!gl || !gl.getExtension("EXT_color_buffer_float")) { fail(); return; }

var calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
var TOUCH = matchMedia("(hover: none)").matches || Q.has("phone");
var MAZE = "open";   // open | doors | ring | pebbles (| maze): what this plate holds (each plate rolls its own; ?maze= picks one)

/* ---------- randomness: every visit is a new plate, and ?plate=1234 brings one back ---------- */
var plate, rnd, perm = new Uint8Array(512);
function seedAll(s) {
  plate = s; var a = s * 2654435761 >>> 0;
  rnd = function () { a = a + 0x6D2B79F5 | 0; var t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  var p = []; for (var i = 0; i < 256; i++) p[i] = i;
  for (i = 255; i > 0; i--) { var j = Math.floor(rnd() * (i + 1)), x = p[i]; p[i] = p[j]; p[j] = x; }
  for (i = 0; i < 512; i++) perm[i] = p[i & 255];
}
function vn(x, y) {   // value noise, 0..1
  var xi = Math.floor(x), yi = Math.floor(y), xf = x - xi, yf = y - yi;
  var u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf);
  function hh(i, j) { return perm[(perm[i & 255] + (j & 255)) & 511] / 255; }
  var a = hh(xi, yi), b = hh(xi + 1, yi), c = hh(xi, yi + 1), d = hh(xi + 1, yi + 1);
  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
}
function fbm(x, y) { return vn(x, y) * .5 + vn(x * 2.03 + 17.1, y * 2.03 + 5.3) * .3 + vn(x * 4.1 + 3.7, y * 4.1 + 11.9) * .2; }
function sstep(a, b, x) { var t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); }

/* ---------- tuning (all overridable from the address bar while we tune) ---------- */
var P = {
  grow: qn("grow", TOUCH ? 9 : 10),       // seconds for the sheet to reach the farthest oat
  reach: qn("reach", 1.07),              // how far past the farthest oat it keeps exploring
  front: qn("front", 1.6),               // seconds a freshly covered patch stays a solid sheet
  young: qn("young", 2.6),               // seconds before a new tube can be abandoned
  tau: qn("tau", 2),                   // seconds for a tube to adapt to its flow
  q0: qn("q0", .25), gam: qn("gam", 1), // the flow at which a tube is half its full width, and how sharply
  dmin: qn("dmin", .045),                // below this a tube is given up
  rmin: qn("rmin", .5), rk: qn("rk", TOUCH ? 2.4 : 2.9),   // tube radius = rmin + rk * sqrt(conductivity), in CSS px
  pulse: qn("pulse", .12), per: qn("per", 2.8),            // shuttle streaming: how much the tubes swell, and how often
  lam: qn("lam", 900),                   // wavelength of that wave along the network, CSS px
  iters: qn("iters", 24),                // conjugate gradient steps per frame
  ghost: qn("ghost", .38),               // how strongly old slime shows
  tree: qn("tree", .8),
  sheet: qn("sheet", 3.4),               // seconds the sheet takes to thin into a film behind the front                  // how strongly growth history shapes the veins
  tl: qn("tl", 40)                       // time-lapse: minutes of mold time per second on screen
};

/* ---------- the dish ---------- */
var XS, YS, slife, W, H, hgap, cols, rows, N, X, Y, X0, Y0, blocked, tArr, nSt, nBorn, adjS, adjE, ghostN;
var E, ea, eb, eL, eD, eSt, eT, eRnd, eC, eQ, eV, eR, tSheet, sheetDirty = true;
var oats = [], about, labels = [], rects = [];
var time = 0, frameNo = 0, births, settledAt = -1;
var navEl = document.getElementById("nodes"), nameEl = document.getElementById("name");

/* heap of [time, node] for scheduled births */
var hpT = [], hpN = [];
function hpush(t, n) { var i = hpT.length; hpT.push(t); hpN.push(n);
  while (i > 0) { var p = (i - 1) >> 1; if (hpT[p] <= hpT[i]) break; swap(i, p); i = p; } }
function swap(i, j) { var t = hpT[i]; hpT[i] = hpT[j]; hpT[j] = t; t = hpN[i]; hpN[i] = hpN[j]; hpN[j] = t; }
function hpop() { var n = hpN[0], last = hpT.length - 1; swap(0, last); hpT.pop(); hpN.pop();
  var i = 0, L = hpT.length; for (;;) { var l = 2 * i + 1, r = l + 1, m = i;
    if (l < L && hpT[l] < hpT[m]) m = l; if (r < L && hpT[r] < hpT[m]) m = r; if (m === i) break; swap(i, m); i = m; }
  return n; }

function oatSpots(w, h) {
  var tall = h > w;
  return SECTIONS.map(function (s, i) {
    var a = -Math.PI / 2 + i * Math.PI * 2 / SECTIONS.length;
    var rx = tall ? .32 : .36, ry = tall ? .35 : .33;
    return [w * (.5 + Math.cos(a) * rx), h * (.5 + Math.sin(a) * ry) - (tall ? 26 : 14)];
  });
}

function makeLabels() {
  navEl.innerHTML = ""; labels = SECTIONS.map(function (s, i) {
    var a = document.createElement("a"); a.className = "node"; a.href = s[2];
    a.style.left = oats[i].x + "px"; a.style.top = oats[i].y + "px";
    a.innerHTML = '<span class="pt"></span><i>' + s[0] + "</i><b>" + s[1] + "</b>";
    a.addEventListener("click", function (e) { dive(e, i, a); });
    ["pointerenter", "focus"].forEach(function (ev) { a.addEventListener(ev, function () { hover = i; preload(a.href); }); });
    ["pointerleave", "blur"].forEach(function (ev) { a.addEventListener(ev, function () { if (hover === i) hover = -1; }); });
    a.addEventListener("touchstart", function () { preload(a.href); }, { passive: true });
    navEl.appendChild(a); return a; });
}
/* the words are islands the mold flows around, so it never covers them */
function measure() {
  rects = [];
  function add(el, pad, round) { var r = el.getBoundingClientRect(); if (r.width) rects.push([r.left - pad, r.top - pad, r.right + pad, r.bottom + pad, round]); }
  var h1 = nameEl.querySelector("h1"), p = nameEl.querySelector("p");
  add(h1, 10, 26); add(p, 6, 10);
  labels.forEach(function (a) { add(a.querySelector("b"), 5, 10); add(a.querySelector("i"), 3, 6); });
  document.querySelectorAll(".tools .edbtn, .bar .hint").forEach(function (el) { add(el, 6, 12); });
}
function inRects(x, y) {
  var wob = (vn(x * .07, y * .07) - .5) * 7;
  for (var i = 0; i < rects.length; i++) { var r = rects[i], rd = r[4];
    var cx = Math.max(r[0] + rd, Math.min(r[2] - rd, x)), cy = Math.max(r[1] + rd, Math.min(r[3] - rd, y));
    if (Math.hypot(x - cx, y - cy) < rd + wob) return true; }
  return false;
}
var mz = null;
function buildMaze() {   // a braided labyrinth of wobbly walls, like the agar mazes in Nakagaki's 2000 experiment
  var C = Math.max(90, Math.min(W, H) / 6), mc = Math.ceil(W / C), mr = Math.ceil(H / C);
  var vis = new Uint8Array(mc * mr), wr = new Uint8Array(mc * mr).fill(1), wd = new Uint8Array(mc * mr).fill(1);
  var st = [Math.floor(rnd() * mc * mr)]; vis[st[0]] = 1;
  while (st.length) { var c = st[st.length - 1], ci = c % mc, cj = (c / mc) | 0, nb = [];
    if (ci > 0 && !vis[c - 1]) nb.push(c - 1); if (ci < mc - 1 && !vis[c + 1]) nb.push(c + 1);
    if (cj > 0 && !vis[c - mc]) nb.push(c - mc); if (cj < mr - 1 && !vis[c + mc]) nb.push(c + mc);
    if (!nb.length) { st.pop(); continue; }
    var n = nb[Math.floor(rnd() * nb.length)]; vis[n] = 1; st.push(n);
    if (n === c + 1) wr[c] = 0; else if (n === c - 1) wr[n] = 0; else if (n === c + mc) wd[c] = 0; else wd[n] = 0; }
  for (var k = 0; k < mc * mr; k++) { if (rnd() < .22) wr[k] = 0; if (rnd() < .22) wd[k] = 0; }
  mz = { C: C, mc: mc, mr: mr, wr: wr, wd: wd, w: C * .2 };
}
function inMaze(x, y) {
  var C = mz.C, i = Math.floor(x / C), j = Math.floor(y / C), u = x - i * C, v = y - j * C;
  var w = mz.w * (.7 + .6 * vn(x * .03, y * .03)), hw = w / 2;
  function wall(ii, jj, right) { if (ii < 0 || jj < 0 || ii >= mz.mc || jj >= mz.mr) return 0;
    if (right && ii === mz.mc - 1) return 0; if (!right && jj === mz.mr - 1) return 0;
    return (right ? mz.wr : mz.wd)[jj * mz.mc + ii]; }
  if (u > C - hw && wall(i, j, true)) return true; if (u < hw && wall(i - 1, j, true)) return true;
  if (v > C - hw && wall(i, j, false)) return true; if (v < hw && wall(i, j - 1, false)) return true;
  return false;
}

/* ---------- the ring mazes: a round maze around the name, with the oats waiting outside its doors ----------
   "ring": two doors, About and one other section; the mold has to find the one way through.
   "doors": a door at every oat; it finds them all and keeps only the tubes it needs.
   A wandering spanning tree (long corridors, every cell reachable) with a couple of extra openings, so there
   is more than one way round and the mold has a choice to make, as in Nakagaki's maze (Nature, 2000). */
var ring = null, wallsSvg = null;
function isRing() { return MAZE === "ring" || MAZE === "doors"; }
function ringPlan(w, h) {   // where the oats sit: an ellipse around the middle, About at the top
  var tall = matchMedia("(max-width: 560px)").matches, cx = w / 2, cy, rxo, ryo, r = nameEl.querySelector("h1").getBoundingClientRect();
  if (tall) { var top = 116, bot = h - 128; cy = (top + bot) / 2; ryo = (bot - top) / 2; rxo = (w / 2 - 58) / .866; }
  else { cy = r.top + (nameEl.getBoundingClientRect().bottom - r.top) / 2; ryo = Math.min(cy - 100, h - 132 - cy); rxo = Math.min(ryo * 1.32, (w / 2 - 150) / .866); }
  return { tall: tall, cx: cx, cy: cy, rxo: rxo, ryo: ryo };
}
function ringAng(i) { return -Math.PI / 2 + i * Math.PI / 3; }
function ringOat(pl, i) { var a = ringAng(i); return [pl.cx + pl.rxo * Math.cos(a), pl.cy + pl.ryo * Math.sin(a)]; }
function ringSide(i, tall) { var c = Math.cos(ringAng(i)), s = Math.sin(ringAng(i));
  if (Math.abs(c) < .3 || tall) return s < 0 ? "s-t" : "s-b"; return c > 0 ? "s-r" : "s-l"; }
function buildRing(pl) {
  var T = Math.PI * 2, cx = pl.cx, cy = pl.cy, m = pl.tall ? 20 : 26, hx, hy;
  if (pl.tall) { hx = hy = 18; }
  else { var a = 0, b = 0; [rects[0], rects[1]].forEach(function (q) { if (!q) return; a = Math.max(a, Math.abs(q[0] - cx), Math.abs(q[2] - cx)); b = Math.max(b, Math.abs(q[1] - cy), Math.abs(q[3] - cy)); });
    hx = a * 1.22 + 6; hy = b / Math.sqrt(1 - 1 / (1.22 * 1.22)) * .8 + 6; }
  var RX = pl.rxo - m, RY = pl.ryo - m;
  // keep the words outside the maze: shrink it until none of them sits on it
  var keep = pl.tall ? rects : rects.slice(2);
  function hits(rx, ry) { return keep.some(function (q) { for (var u = 0; u <= 4; u++) for (var v = 0; v <= 2; v++) {
    var x = q[0] + (q[2] - q[0]) * u / 4 - cx, y = q[1] + (q[3] - q[1]) * v / 2 - cy;
    if ((x * x) / ((rx + 10) * (rx + 10)) + (y * y) / ((ry + 10) * (ry + 10)) < 1) return true; } return false; }); }
  for (var g = 0; g < 40 && hits(RX, RY); g++) { RX *= .97; RY *= .995; }
  var band = Math.min(RX - hx, RY - hy), R = Math.max(2, Math.min(pl.tall ? 5 : 6, Math.round(band / (pl.tall ? 17 : 36))));
  var t = ((RX - hx) + (RY - hy)) / 2 / R;
  function per(rx, ry) { return Math.PI * (3 * (rx + ry) - Math.sqrt((3 * rx + ry) * (rx + 3 * ry))); }
  function rxf(f) { return hx + (RX - hx) * f; } function ryf(f) { return hy + (RY - hy) * f; }
  var n = [], base = [], tot = 0, c = 6 * Math.max(1, Math.round(per(rxf(.5 / R), ryf(.5 / R)) / (1.6 * t) / 6)), dbl = pl.tall ? 1.8 : 2.1;
  for (var r = 0; r < R; r++) { if (r > 0 && per(rxf((r + .5) / R), ryf((r + .5) / R)) / c >= dbl * t) c *= 2; n[r] = c; base[r] = tot; tot += c; }
  var NO = n[R - 1], off = -Math.PI / 2 - Math.PI / NO, edges = [];
  for (r = 0; r < R; r++) for (var k = 0; k < n[r]; k++) {
    var u = base[r] + k, a0 = off + k * T / n[r], a1 = off + (k + 1) * T / n[r];
    edges.push({ a: u, b: base[r] + (k + 1) % n[r], rad: true, ang: a1, f0: r / R, f1: (r + 1) / R });
    if (r > 0) edges.push({ a: u, b: base[r - 1] + Math.floor(k * n[r - 1] / n[r]), rad: false, f: r / R, a0: a0, a1: a1 }); }
  var adj = []; for (u = 0; u < tot; u++) adj.push([]);
  edges.forEach(function (e, i) { adj[e.a].push([e.b, i]); adj[e.b].push([e.a, i]); });
  function outer(i) { return base[R - 1] + i * NO / 6; }
  var target = 1 + Math.floor(rnd() * 5), doors = [];
  for (var i = 0; i < 6; i++) doors[i] = MAZE === "doors" || i === 0 || i === target;
  function tree() { var seen = new Uint8Array(tot), on = new Uint8Array(edges.length), st = [outer(0)]; seen[outer(0)] = 1;
    while (st.length) { var x = st[st.length - 1], o = adj[x].filter(function (p) { return !seen[p[0]]; });
      if (!o.length) { st.pop(); continue; } var p = o[Math.floor(rnd() * o.length)]; on[p[1]] = 1; seen[p[0]] = 1; st.push(p[0]); }
    return on; }
  function depth(on) { var dd = new Int32Array(tot).fill(-1), q = [outer(0)], h = 0; dd[outer(0)] = 0;
    while (h < q.length) { var x = q[h++]; adj[x].forEach(function (p) { if (on[p[1]] && dd[p[0]] < 0) { dd[p[0]] = dd[x] + 1; q.push(p[0]); } }); }
    var s = 0; for (var j = 1; j < 6; j++) if (doors[j]) s += dd[outer(j)]; return s; }
  var best = null, bs = -1;
  for (var tr = 0; tr < 8; tr++) { var on = tree(), sc = depth(on); if (sc > bs) { bs = sc; best = on; } }
  for (var br = 0, tries = 0; br < (MAZE === "ring" ? 2 : 3) && tries < 200; tries++) { var e = Math.floor(rnd() * edges.length); if (!best[e]) { best[e] = 1; br++; } }
  // the walls, as short straight pieces (for the mesh) and as a drawing
  var segs = [], svg = "", f2 = function (v) { return Math.round(v * 10) / 10; };
  function P(f, a) { return [cx + rxf(f) * Math.cos(a), cy + ryf(f) * Math.sin(a)]; }
  function arc(f, a0, a1) { var p0 = P(f, a0), p1 = P(f, a1), steps = Math.max(2, Math.ceil((a1 - a0) * Math.max(rxf(f), ryf(f)) / 5)), q = p0;
    for (var j = 1; j <= steps; j++) { var p = P(f, a0 + (a1 - a0) * j / steps); segs.push([q[0], q[1], p[0], p[1]]); q = p; }
    svg += "M" + f2(p0[0]) + " " + f2(p0[1]) + "A" + f2(rxf(f)) + " " + f2(ryf(f)) + " 0 0 1 " + f2(p1[0]) + " " + f2(p1[1]); }
  function line(p0, p1) { var steps = Math.max(1, Math.ceil(Math.hypot(p1[0] - p0[0], p1[1] - p0[1]) / 5)), q = p0;
    for (var j = 1; j <= steps; j++) { var p = [p0[0] + (p1[0] - p0[0]) * j / steps, p0[1] + (p1[1] - p0[1]) * j / steps]; segs.push([q[0], q[1], p[0], p[1]]); q = p; }
    svg += "M" + f2(p0[0]) + " " + f2(p0[1]) + "L" + f2(p1[0]) + " " + f2(p1[1]); }
  edges.forEach(function (e, j) { if (best[j]) return; if (e.rad) line(P(e.f0, e.ang), P(e.f1, e.ang)); else arc(e.f, e.a0, e.a1); });
  arc(0, -Math.PI, 0); arc(0, 0, Math.PI);   // the hub, around the name
  var gap = Math.min(Math.PI / NO * .8, .5 * t / ((RX + RY) / 2)), dp = [];
  for (k = 0; k < NO; k++) { var b0 = off + k * T / NO, b1 = off + (k + 1) * T / NO, di = (k * 6) % NO === 0 ? k * 6 / NO : -1;
    if (di >= 0 && doors[di]) { var am = (b0 + b1) / 2; arc(1, b0, am - gap); arc(1, am + gap, b1); dp[di] = P(1, am); } else arc(1, b0, b1); }
  // a hash of the wall pieces, for quick distance and crossing tests
  var HC = 24, hash = new Map();
  segs.forEach(function (sg, j) { var x0 = Math.floor(Math.min(sg[0], sg[2]) / HC), x1 = Math.floor(Math.max(sg[0], sg[2]) / HC),
    y0 = Math.floor(Math.min(sg[1], sg[3]) / HC), y1 = Math.floor(Math.max(sg[1], sg[3]) / HC);
    for (var gx = x0; gx <= x1; gx++) for (var gy = y0; gy <= y1; gy++) { var key = gx * 8192 + gy; if (!hash.has(key)) hash.set(key, []); hash.get(key).push(j); } });
  ring = { cx: cx, cy: cy, hx: hx, hy: hy, RX: RX, RY: RY, t: t, R: R, segs: segs, hash: hash, HC: HC, doors: doors, dp: dp, target: target, pl: pl, svg: svg };
}
function ringNear(x, y, rad) {   // is any wall within rad of (x, y)?
  var HC = ring.HC, x0 = Math.floor((x - rad) / HC), x1 = Math.floor((x + rad) / HC), y0 = Math.floor((y - rad) / HC), y1 = Math.floor((y + rad) / HC);
  for (var gx = x0; gx <= x1; gx++) for (var gy = y0; gy <= y1; gy++) { var l = ring.hash.get(gx * 8192 + gy); if (!l) continue;
    for (var j = 0; j < l.length; j++) { var s = ring.segs[l[j]], dx = s[2] - s[0], dy = s[3] - s[1], L = dx * dx + dy * dy || 1,
      k = Math.max(0, Math.min(1, ((x - s[0]) * dx + (y - s[1]) * dy) / L)); if (Math.hypot(x - s[0] - dx * k, y - s[1] - dy * k) < rad) return true; } }
  return false;
}
function ringCross(ax, ay, bx, by) {   // does the straight step from a to b go through a wall?
  var HC = ring.HC, x0 = Math.floor(Math.min(ax, bx) / HC), x1 = Math.floor(Math.max(ax, bx) / HC), y0 = Math.floor(Math.min(ay, by) / HC), y1 = Math.floor(Math.max(ay, by) / HC);
  function side(px, py, qx, qy, rx, ry) { return (qx - px) * (ry - py) - (qy - py) * (rx - px); }
  for (var gx = x0; gx <= x1; gx++) for (var gy = y0; gy <= y1; gy++) { var l = ring.hash.get(gx * 8192 + gy); if (!l) continue;
    for (var j = 0; j < l.length; j++) { var s = ring.segs[l[j]];
      if (side(ax, ay, bx, by, s[0], s[1]) * side(ax, ay, bx, by, s[2], s[3]) <= 0 && side(s[0], s[1], s[2], s[3], ax, ay) * side(s[0], s[1], s[2], s[3], bx, by) <= 0) return true; } }
  return false;
}
function ringBlocked(x, y) {
  var u = x - ring.cx, v = y - ring.cy;
  if ((u * u) / (ring.hx * ring.hx) + (v * v) / (ring.hy * ring.hy) < 1) return true;            // the hub, under the name
  if ((u * u) / (ring.RX * ring.RX) + (v * v) / (ring.RY * ring.RY) > 1) {                       // outside: only the way from each door to its oat
    for (var i = 0; i < 6; i++) { var o = ringOat(ring.pl, i); if (Math.hypot(x - o[0], y - o[1]) < 16) return false;
      var d = ring.dp[i]; if (!d) continue; var dx = o[0] - d[0], dy = o[1] - d[1], L = dx * dx + dy * dy || 1, k = Math.max(-.2, Math.min(1, ((x - d[0]) * dx + (y - d[1]) * dy) / L));
      if (Math.hypot(x - d[0] - dx * k, y - d[1] - dy * k) < Math.min(14, ring.t * .32)) return false; }
    return true; }
  return ringNear(x, y, Math.max(2.6, hgap * .4));
}
function drawWalls() {
  if (!wallsSvg) { wallsSvg = document.createElementNS("http://www.w3.org/2000/svg", "svg"); wallsSvg.id = "walls"; wallsSvg.setAttribute("aria-hidden", "true");
    wallsSvg.innerHTML = '<path fill="none" stroke-linecap="round" stroke-linejoin="round"/>'; cv.parentNode.insertBefore(wallsSvg, cv.nextSibling); }
  var p = wallsSvg.firstChild; wallsSvg.classList.remove("on");
  if (!ring) { p.setAttribute("d", ""); return; }
  wallsSvg.setAttribute("viewBox", "0 0 " + W + " " + H); p.setAttribute("d", ring.svg); p.setAttribute("stroke-width", ring.pl.tall ? 1.6 : 2);
  void wallsSvg.getBoundingClientRect(); wallsSvg.classList.add("on");
}
function isBlocked(x, y) {
  if (inRects(x, y)) return true;
  if (ring) return ringBlocked(x, y);
  for (var k = 0; k < oats.length; k++) if (Math.hypot(x - oats[k].x, y - oats[k].y) < 46) return false;
  if (MAZE === "pebbles") return fbm(x / 70 + 40, y / 70) > .64;
  if (MAZE === "maze") return inMaze(x, y);
  return false;
}

function meshGap() { return qn("h", isRing() ? (TOUCH || W < 561 ? 6.5 : 9) : TOUCH ? 8.5 : (W * H > 1.7e6 ? 12 : 11)); }   // finer in a maze, so corridors hold a few points across
function build() {
  W = innerWidth; H = innerHeight;
  hgap = meshGap();
  cols = Math.ceil(W / hgap) + 3; rows = Math.ceil(H / hgap) + 3; N = cols * rows;
  X = new Float32Array(N); Y = new Float32Array(N); XS = new Float32Array(N); YS = new Float32Array(N); X0 = new Float32Array(N); Y0 = new Float32Array(N);
  slife = new Float32Array(N); blocked = new Uint8Array(N); tArr = new Float32Array(N); nSt = new Uint8Array(N); nBorn = new Float32Array(N); ghostN = new Float32Array(N);
  if (MAZE === "maze") buildMaze();
  for (var j = 0; j < rows; j++) for (var i = 0; i < cols; i++) {
    var n = j * cols + i, x = (i - 1) * hgap + (rnd() - .5) * hgap * .74, y = (j - 1) * hgap + (rnd() - .5) * hgap * .74;
    X[n] = X0[n] = x; Y[n] = Y0[n] = y; slife[n] = .45 + 1.3 * Math.pow(fbm(x / 55 + 3, y / 55 + 7), 2) * 1.6;
    blocked[n] = (x < -hgap * .5 || y < -hgap * .5 || x > W + hgap * .5 || y > H + hgap * .5 || isBlocked(x, y)) ? 1 : 0;
  }
  // a triangulated mesh: each square split along a random diagonal, so no direction is favoured
  var A = [], B = [];
  function add(a, b) { if (!blocked[a] && !blocked[b] && !(ring && ringCross(X[a], Y[a], X[b], Y[b]))) { A.push(a); B.push(b); } }
  for (j = 0; j < rows; j++) for (i = 0; i < cols; i++) { n = j * cols + i;
    if (i < cols - 1) add(n, n + 1); if (j < rows - 1) add(n, n + cols);
    if (i < cols - 1 && j < rows - 1) { if (rnd() < .5) add(n, n + cols + 1); else add(n + 1, n + cols); } }
  E = A.length; ea = new Int32Array(A); eb = new Int32Array(B);
  eL = new Float32Array(E); eD = new Float32Array(E); eSt = new Uint8Array(E); eT = new Float32Array(E);
  eRnd = new Float32Array(E); eC = new Float64Array(E); eQ = new Float32Array(E); eV = new Float32Array(E); eR = new Float32Array(E);
  var deg = new Int32Array(N + 1);
  for (var e = 0; e < E; e++) { eL[e] = Math.hypot(X[ea[e]] - X[eb[e]], Y[ea[e]] - Y[eb[e]]); var u = rnd(); eRnd[e] = .45 + u * u * 1.6;
    deg[ea[e] + 1]++; deg[eb[e] + 1]++; }
  for (n = 0; n < N; n++) deg[n + 1] += deg[n];
  adjS = deg; adjE = new Int32Array(E * 2); var fill = deg.slice(0, N);
  for (e = 0; e < E; e++) { adjE[fill[ea[e]]++] = e; adjE[fill[eb[e]]++] = e; }
  allocSolver();
}
function nearestFree(x, y) {
  var i0 = Math.round(x / hgap) + 1, j0 = Math.round(y / hgap) + 1, best = -1, bd = 1e9;
  for (var r = 0; r < 12 && best < 0; r++) for (var j = j0 - r; j <= j0 + r; j++) for (var i = i0 - r; i <= i0 + r; i++) {
    if (i < 0 || j < 0 || i >= cols || j >= rows) continue; var n = j * cols + i;
    if (blocked[n] || adjS[n + 1] === adjS[n]) continue; var d = Math.hypot(X[n] - x, Y[n] - y); if (d < bd) { bd = d; best = n; } }
  return best;
}

/* how long the sheet takes to reach each point: a shortest-time search over the mesh, where each tube segment
   has its own random toughness, open ground is slow, and the scent of oats speeds it up */
function schedule(src, t0, limit, avoidGhost, only, pe) {
  var dist = new Float64Array(N).fill(Infinity), sp = new Float32Array(N);
  for (var n = 0; n < N; n++) { if (blocked[n]) continue; var s = 0;
    for (var k = 0; k < oats.length; k++) { if (oats[k].found && !only) continue; s += Math.exp(-Math.hypot(X[n] - oats[k].x, Y[n] - oats[k].y) / 230); }
    var lobes = Math.exp((fbm(X[n] / 260 + 9, Y[n] / 260) - .5) * 2.2);
    sp[n] = (.32 + Math.min(1.6, s)) * lobes / (avoidGhost ? 1 + 3 * ghostN[n] : 1); }
  var hT = [], hN = [];
  function push(t, n) { var i = hT.length; hT.push(t); hN.push(n); while (i > 0) { var p = (i - 1) >> 1; if (hT[p] <= hT[i]) break;
    var a = hT[p]; hT[p] = hT[i]; hT[i] = a; a = hN[p]; hN[p] = hN[i]; hN[i] = a; i = p; } }
  function pop() { var n = hN[0], t = hT[0], L = hT.length - 1; hT[0] = hT[L]; hN[0] = hN[L]; hT.pop(); hN.pop();
    var i = 0, M = hT.length; for (;;) { var l = 2 * i + 1, r = l + 1, m = i; if (l < M && hT[l] < hT[m]) m = l; if (r < M && hT[r] < hT[m]) m = r;
      if (m === i) break; var a = hT[m]; hT[m] = hT[i]; hT[i] = a; a = hN[m]; hN[m] = hN[i]; hN[i] = a; i = m; } return [t, n]; }
  src.forEach(function (s) { dist[s] = 0; push(0, s); });
  while (hT.length) { var tp = pop(), d = tp[0], u = tp[1]; if (d > dist[u] || d > limit) continue;
    for (var q = adjS[u]; q < adjS[u + 1]; q++) { var e = adjE[q], v = ea[e] === u ? eb[e] : ea[e];
      if (only && !only[v]) continue;
      var nd = d + eL[e] * eRnd[e] * 2 / (sp[u] + sp[v]); if (nd < dist[v]) { dist[v] = nd; if (pe) pe[v] = e; push(nd, v); } } }
  return dist;
}

/* islands (the words) have no arrival time; give their edge points one just after their neighbours',
   so the sheet's outline is drawn as a smooth curve around them rather than in grid-cell steps */
function featherSheet() {
  for (var pass = 0; pass < 3; pass++) { var nxt = tSheet.slice();
    for (var j = 0; j < rows; j++) for (var i = 0; i < cols; i++) { var n = j * cols + i; if (!blocked[n] && tSheet[n] < 9000) continue;
      var m = 9999; for (var dj = -1; dj <= 1; dj++) for (var di = -1; di <= 1; di++) { var ii = i + di, jj = j + dj;
        if (ii < 0 || jj < 0 || ii >= cols || jj >= rows) continue; var q = tSheet[jj * cols + ii]; if (q < m) m = q; }
      if (m < 9000) nxt[n] = Math.min(nxt[n], m + .9); }
    tSheet = nxt; }
  for (var it = 0, ch = true; ch && it < 60; it++) { ch = false;
    for (j = 0; j < rows; j++) for (i = 0; i < cols; i++) { n = j * cols + i; if (!blocked[n] || !inRects(X[n], Y[n])) continue;
      for (dj = -1; dj <= 1; dj++) for (di = -1; di <= 1; di++) { ii = i + di; jj = j + dj;
        if (ii < 0 || jj < 0 || ii >= cols || jj >= rows) continue; q = tSheet[jj * cols + ii] + .12; if (q < tSheet[n]) { tSheet[n] = q; ch = true; } } } }
  if (ring) for (n = 0; n < N; n++) { if (!blocked[n]) continue; var u = X[n] - ring.cx, v = Y[n] - ring.cy;
    if ((u * u) / (ring.hx * ring.hx) + (v * v) / (ring.hy * ring.hy) < 1 || (u * u) / (ring.RX * ring.RX) + (v * v) / (ring.RY * ring.RY) > 1) tSheet[n] = 9999; }
  // a light blur along the mesh, so the front never shows the grid it was computed on (and never leaks through a wall)
  for (pass = 0; pass < 2; pass++) { nxt = tSheet.slice();
    for (n = 0; n < N; n++) { if (tSheet[n] >= 9000 || adjS[n + 1] === adjS[n]) continue; var s = tSheet[n] * 2, w = 2;
      for (var qq = adjS[n]; qq < adjS[n + 1]; qq++) { var e = adjE[qq], o = ea[e] === n ? eb[e] : ea[e]; if (tSheet[o] < 9000) { s += tSheet[o]; w++; } }
      nxt[n] = s / w; }
    tSheet = nxt; }
  // with it, how open each point is (in a ring maze the walls are 0), so the sheet keeps to its corridors
  sheetBuf = new Float32Array(N * 2);
  for (n = 0; n < N; n++) { sheetBuf[n * 2] = tSheet[n]; sheetBuf[n * 2 + 1] = ring && blocked[n] ? 0 : 1; }
  sheetDirty = true;
}
var sheetBuf;
function reset(newPlate) {
  seedAll(newPlate ? (Math.random() * 9000 + 1000) | 0 : (Q.has("plate") && !reset.done ? qn("plate", 1) : (Math.random() * 9000 + 1000) | 0));
  reset.done = true;
  var roll = rnd(); MAZE = Q.get("maze") || (roll < .3 ? "open" : roll < .65 ? "doors" : roll < .85 ? "ring" : "pebbles");
  ring = null; document.body.classList.toggle("ring", isRing());
  var w = innerWidth, h = innerHeight, pl = isRing() ? ringPlan(w, h) : null;
  if (pl && pl.ryo < 150) { MAZE = "open"; pl = null; document.body.classList.remove("ring"); }   // too short a screen for a maze
  oats = (pl ? [0, 1, 2, 3, 4, 5].map(function (i) { return ringOat(pl, i); }) : oatSpots(w, h))
    .map(function (p, i) { return { x: p[0], y: p[1], found: false, tf: 0, rot: rnd() * Math.PI, sec: i }; });
  makeLabels();
  if (pl) labels.forEach(function (a, i) { a.classList.add(ringSide(i, pl.tall)); });
  measure();
  W = w; H = h; hgap = meshGap();
  if (pl) buildRing(pl);
  var moral = document.querySelector(".moral");
  if (moral) moral.textContent = MAZE === "maze" ? "there's a maze hidden under this dish. it solved it without a brain."
    : MAZE === "ring" ? "two doors and a maze. it kept only the shortest way through."
    : MAZE === "doors" ? "six doors, one maze, no brain. it found every one."
    : "no brain, no map. it found its way to everything I'm into.";
  build(); drawWalls();
  oats.forEach(function (o) { o.node = nearestFree(o.x, o.y); });
  about = oats[0].node;
  // the sheet's schedule
  pEdge = new Int32Array(N).fill(-1); acc = new Float32Array(N); accN = 0;
  var dist = schedule([about], 0, Infinity, false, null, pEdge), far = 0;
  oats.forEach(function (o) { if (isFinite(dist[o.node])) far = Math.max(far, dist[o.node]); });
  hpT = []; hpN = [];
  tSheet = new Float32Array(N).fill(9999); sheetDirty = true;
  for (var n = 0; n < N; n++) { if (!isFinite(dist[n])) continue; var t = dist[n] / far * P.grow; tArr[n] = t;
    tSheet[n] = Math.min(9000, t + .25); if (t <= P.grow * P.reach) hpush(t + .25, n); }
  featherSheet();
  time = 0; frameNo = 0; settledAt = -1; extraGrow = []; nextSortie = 0; route = null; routeAuto = 0; hover = -1; growEnd = P.grow * P.reach + .25;
  fields = []; terms = [];
  births = 0;
  labels.forEach(function (a) { a.classList.remove("found"); a.classList.add("on"); });
  nameEl.classList.add("on");
  document.body.classList.remove("settled");
  resizeGL();
}

/* ---------- life ---------- */
var pEdge, acc, accN = 0, D0 = .14, growEnd = 0, terms = [], fields = [], hover = -1, extraGrow = [];
var aeList, aeN = 0, anList, anN = 0, dirty = true;
var erad, rdeg, b, r, z, d, qv, dg, tmpP, ndeg, nsx, nsy, nsw, jr, pdist, nvS, nvC;
function allocSolver() {
  b = new Float64Array(N); r = new Float64Array(N); z = new Float64Array(N); d = new Float64Array(N); qv = new Float64Array(N); dg = new Float64Array(N);
  ndeg = new Int32Array(N); nsx = new Float32Array(N); nsy = new Float32Array(N); nsw = new Float32Array(N); erad = new Float32Array(E); jr = new Float32Array(N); rdeg = new Uint8Array(N); pdist = new Float32Array(N); nvS = new Int32Array(N * 6); nvC = new Uint8Array(N);
  aeList = new Int32Array(E); anList = new Int32Array(N);
}
function birth(n) {
  if (nSt[n] === 1 || blocked[n]) return; nSt[n] = 1; nBorn[n] = time; births++;
  if (time < growEnd + .5) { accN++; for (var u = n, g = 0; g < 4000 && pEdge[u] >= 0; g++) { acc[u]++; var pe = pEdge[u]; u = ea[pe] === u ? eb[pe] : ea[pe]; } }
  for (var q = adjS[n]; q < adjS[n + 1]; q++) { var e = adjE[q], v = ea[e] === n ? eb[e] : ea[e];
    if (nSt[v] === 1 && (eSt[e] === 0 || eSt[e] === 3)) { eSt[e] = 1; eT[e] = time; eD[e] = D0; eR[e] = D0; eV[e] = 0; } }
  for (var k = 0; k < oats.length; k++) if (oats[k].node === n && !oats[k].found) found(k);
  dirty = true;
}
function found(k) {
  var o = oats[k]; o.found = true; o.tf = time;
  if (terms.indexOf(o.node) < 0) { terms.push(o.node); fields.push(new Float64Array(N)); }
  if (o.sec !== undefined && labels[o.sec]) labels[o.sec].classList.add("found");
}
function rebuildActive() {
  aeN = 0; anN = 0;
  for (var e = 0; e < E; e++) if (eSt[e] === 1) aeList[aeN++] = e;
  for (var n = 0; n < N; n++) if (nSt[n] === 1) anList[anN++] = n;
  dirty = false;
}
function Ap(p, out) {
  for (var i = 0; i < anN; i++) { var n = anList[i]; out[n] = 1e-7 * p[n]; }
  for (i = 0; i < aeN; i++) { var e = aeList[i], a = ea[e], c = eb[e], f = eC[e] * (p[a] - p[c]); out[a] += f; out[c] -= f; }
}
function solve(p) {   // conjugate gradients with a Jacobi preconditioner, warm-started from last time's pressures
  var i, n;
  for (i = 0; i < anN; i++) dg[anList[i]] = 1e-7;
  for (i = 0; i < aeN; i++) { var e = aeList[i]; dg[ea[e]] += eC[e]; dg[eb[e]] += eC[e]; }
  Ap(p, qv); var rz = 0;
  for (i = 0; i < anN; i++) { n = anList[i]; r[n] = b[n] - qv[n]; z[n] = r[n] / dg[n]; d[n] = z[n]; rz += r[n] * z[n]; }
  for (var it = 0; it < P.iters && rz > 1e-14; it++) {
    Ap(d, qv); var dq = 0; for (i = 0; i < anN; i++) { n = anList[i]; dq += d[n] * qv[n]; }
    if (dq <= 0) break; var al = rz / dq, rz2 = 0;
    for (i = 0; i < anN; i++) { n = anList[i]; p[n] += al * d[n]; r[n] -= al * qv[n]; z[n] = r[n] / dg[n]; rz2 += r[n] * z[n]; }
    var be = rz2 / rz; rz = rz2; for (i = 0; i < anN; i++) { n = anList[i]; d[n] = z[n] + be * d[n]; }
  }
}
var phaseAt = 0;
function pulseDistances() {   // how far each part of the network is from About, along the tubes
  pdist.fill(1e9); pdist[about] = 0; var hT = [0], hN = [about];
  // small Dijkstra over the living tubes (a sorted insert is plenty for a few thousand nodes)
  var seen = new Uint8Array(N);
  while (hT.length) { var bi = 0; for (var i = 1; i < hT.length; i++) if (hT[i] < hT[bi]) bi = i;
    var u = hN[bi], du = hT[bi]; hT[bi] = hT[hT.length - 1]; hN[bi] = hN[hN.length - 1]; hT.pop(); hN.pop();
    if (seen[u]) continue; seen[u] = 1; if (hT.length > 4000) break;
    for (var q = adjS[u]; q < adjS[u + 1]; q++) { var e = adjE[q]; if (eSt[e] !== 1 || eD[e] < .12) continue; var v = ea[e] === u ? eb[e] : ea[e];
      var nd = du + eL[e]; if (nd < pdist[v]) { pdist[v] = nd; hT.push(nd); hN.push(v); } } }
}

function step(dt) {
  time += dt; frameNo++;
  while (hpT.length && hpT[0] <= time) birth(hpop());
  if (dirty) rebuildActive();
  var nt = terms.length, i, e, n, k;
  // who pumps and who drinks this frame: one oat pushes, the others (and while it is still growing, the front) pull
  var growing = time < growEnd + .3 || extraGrow.length, fw = 0, nf = 0;
  if (growing) { for (i = 0; i < anN; i++) { n = anList[i]; if (time - nBorn[n] < P.front) nf++; }
    fw = nf ? (nt <= 1 ? 1 : time < growEnd + .3 ? .55 : .25) : 0; }
  if (nt >= 1 && (nt > 1 || nf)) {
    k = frameNo % nt;
    for (i = 0; i < anN; i++) b[anList[i]] = 0;
    b[terms[k]] += 1;
    var sw = 0; for (i = 0; i < nt; i++) if (i !== k) sw += sinkW(i);
    for (i = 0; i < nt; i++) if (i !== k) b[terms[i]] -= (1 - fw) * sinkW(i) / (sw || 1);
    if (fw) for (i = 0; i < anN; i++) { n = anList[i]; if (time - nBorn[n] < P.front) b[n] -= fw / nf; }
    if (nt === 1) { /* nothing else drinks yet */ }
    for (i = 0; i < aeN; i++) { e = aeList[i]; eC[e] = Math.max(eD[e], 1e-4) / Math.max(eL[e], 1); }
    solve(fields[k]);
  }
  // each tube widens toward what its average flow can support, and shrinks otherwise
  var lamT = P.tree * (1 - sstep(growEnd - 1, growEnd + 7, time));   // growth history: each patch sends its flow home along the way it came
  var gNow = P.gam + .4 * (1 - sstep(growEnd, growEnd + 8, time));   // it channels harder while it is still spreading
  var inv = 1 / Math.max(1, nt), rate = dt / (P.tau * (settledAt < 0 ? .55 + .45 * sstep(growEnd, growEnd + 6, time) : 1 + 2.5 * sstep(settledAt, settledAt + 12, time)));
  for (i = 0; i < aeN; i++) { e = aeList[i]; var a = ea[e], c = eb[e], s = 0;
    for (k = 0; k < nt; k++) { var f = fields[k]; s += Math.abs(f[a] - f[c]); }
    var qq = eC[e] * s * inv * (hover >= 0 ? 1.15 : 1);
    if (lamT > 0 && accN) { var ch = pEdge[a] === e ? a : pEdge[c] === e ? c : -1; if (ch >= 0) qq += lamT * acc[ch] / accN; }
    eQ[e] = qq;
    var fq = Math.min(4, Math.pow(qq / P.q0, gNow));
    var age = time - eT[e], m = sstep(P.young * .4, P.young, age);
    eD[e] += rate * (fq - eD[e] * (.25 + .75 * m));
    if (m >= 1 && eD[e] < P.dmin) { eSt[e] = 2; eT[e] = time; dirty = true; }
  }
  // what you see lags what the flow says: tubes swell into view and shrink away slowly
  var kv = Math.min(1, dt / .8);
  for (e = 0; e < E; e++) { var es = eSt[e];
    if (es === 1) { eV[e] += (sstep(D0 * .8, D0 * 2.4, eD[e]) - eV[e]) * kv; eR[e] += (eD[e] - eR[e]) * kv; }
    else if (es === 2) { eV[e] -= dt / 2.8; if (eV[e] <= 0) { eV[e] = 0; eSt[e] = 3; dirty = true; } } }
  // strength evens out along a tube, through junctions too (following whichever tube carries straight on),
  // so a vein never reads as a dashed line, even where its flow is split between braided strands
  for (i = 0; i < anN; i++) nvC[anList[i]] = 0;
  for (i = 0; i < aeN; i++) { e = aeList[i]; var na = ea[e], nc = eb[e];
    if (nvC[na] < 6) nvS[na * 6 + nvC[na]++] = e; if (nvC[nc] < 6) nvS[nc * 6 + nvC[nc]++] = e; }
  var ks = Math.min(1, dt * 4);
  function onward(e, m) {   // the strength of the tube that continues e straight through m
    var o = m === ea[e] ? eb[e] : ea[e], dx = X[o] - X[m], dy = Y[o] - Y[m], dl = Math.hypot(dx, dy) || 1, best = -.6, v = eV[e];
    for (var j = 0; j < nvC[m]; j++) { var f = nvS[m * 6 + j]; if (f === e) continue; var p = ea[f] === m ? eb[f] : ea[f];
      var fx = X[p] - X[m], fy = Y[p] - Y[m], c = (dx * fx + dy * fy) / (dl * (Math.hypot(fx, fy) || 1));
      if (c < best) { best = c; v = eV[f]; } }
    return v; }
  for (i = 0; i < aeN; i++) { e = aeList[i]; eV[e] += ((onward(e, ea[e]) + onward(e, eb[e])) * .5 - eV[e]) * ks; }
  // a point with no tubes left is abandoned
  if (dirty) { ndeg.fill(0); for (e = 0; e < E; e++) if (eSt[e] === 1 || eSt[e] === 2) { ndeg[ea[e]]++; ndeg[eb[e]]++; }
    for (i = 0; i < anN; i++) { n = anList[i]; if (!ndeg[n] && time - nBorn[n] > P.young && !isTerm(n)) { nSt[n] = 2; ghostN[n] = 1; dirty = true; } } }
  if (dirty) rebuildActive();
  relax(dt);
  extraGrow = extraGrow.filter(function (g) { return time < g; });
  if (time > phaseAt) { pulseDistances(); phaseAt = time + .5; }
  routeStep();
  // ghost: every patch it has covered keeps a little of its slime
  oats.forEach(function (o, k) { if (o.found) o.eng = Math.min(1, (time - o.tf) / 1.2); else o.eng = 0; });
  if (settledAt < 0 && time > growEnd + P.young + 4) { settledAt = time; document.body.classList.add("settled"); nextSortie = time + 3; }
  if (settledAt >= 0 && time > nextSortie && !extraGrow.length) { sortie(); nextSortie = time + 6 + rnd() * 7; }
}
function sinkW(i) { if (hover < 0) return 1; return terms[i] === oats[hover].node ? 6 : 1; }
function isTerm(n) { return terms.indexOf(n) >= 0 || n === about; }
/* tubes are under tension: once the sheet has thinned, a tube draws itself straighter and its junctions slide
   toward where the pulls balance (about 120°), the way real veins smooth out over a few hours */
function relax(dt) {
  if (time < 1) return;
  var i, e, n; nsx.fill(0); nsy.fill(0); nsw.fill(0); ndeg.fill(0);
  for (i = 0; i < aeN; i++) { e = aeList[i]; var a = ea[e], c = eb[e], w = eD[e] + .02;
    nsx[a] += X[c] * w; nsy[a] += Y[c] * w; nsw[a] += w; nsx[c] += X[a] * w; nsy[c] += Y[a] * w; nsw[c] += w; ndeg[a]++; ndeg[c]++; }
  var k = Math.min(1, dt * 2.5), lim = hgap * 1.5;
  for (i = 0; i < anN; i++) { n = anList[i]; if (ndeg[n] < 2 || ndeg[n] > 3 || isTerm(n) || time - nBorn[n] < P.young + .5 || !nsw[n]) continue;
    var tx = nsx[n] / nsw[n], ty = nsy[n] / nsw[n], nx = X[n] + (tx - X[n]) * k, ny = Y[n] + (ty - Y[n]) * k;
    var dx = nx - X0[n], dy = ny - Y0[n], dl = Math.hypot(dx, dy); if (dl > lim) { nx = X0[n] + dx / dl * lim; ny = Y0[n] + dy / dl * lim; }
    X[n] = nx; Y[n] = ny; }
  for (i = 0; i < aeN; i++) { e = aeList[i]; eL[e] = Math.max(2, Math.hypot(X[ea[e]] - X[eb[e]], Y[ea[e]] - Y[eb[e]])); }
}

/* a dropped oat: a pseudopod reaches out from the nearest tube, avoiding the slime it has already left */
function feed(x, y) {
  if (isBlocked(x, y)) return;
  var o = { x: x, y: y, found: false, tf: 0, rot: rnd() * Math.PI, extra: true };
  var extras = oats.filter(function (q) { return q.extra; });
  if (extras.length >= 6) drop(extras[0]);
  oats.push(o); o.node = nearestFree(x, y); if (o.node < 0) { oats.pop(); return; }
  if (nSt[o.node] === 1) { found(oats.length - 1); return; }
  reach(o.node, 1.6);
}
/* grow a pseudopod from the network out to node `to`: a narrow stalk that fans out toward its tip */
function reach(to, fan) {
  var dist = schedule([to], 0, Infinity, true, null), best = -1, bd = Infinity;
  for (var i = 0; i < anN; i++) { var n = anList[i]; if (dist[n] < bd) { bd = dist[n]; best = n; } }
  if (best < 0) return false;
  var len = Math.hypot(X[best] - X[to], Y[best] - Y[to]), v = Math.max(70, len / 3.2);
  var start = schedule([best], 0, bd * 1.8, true, null);
  for (n = 0; n < N; n++) { if (blocked[n] || nSt[n] === 1 || !isFinite(start[n])) continue;
    var dS = start[n]; if (dist[n] + dS > bd * (1.06 + fan * .55 * sstep(.5, 1, dS / bd))) continue;
    nSt[n] = 0; hpush(time + .1 + dS / bd * len / v, n); }
  extraGrow.push(time + len / v + P.young + 1);
  return true;
}
/* when it has nothing new to eat, it still goes looking: now and then a fan creeps out somewhere it hasn't
   been (it can smell its own old slime and avoids it), finds nothing, and is slowly pulled back in */
var nextSortie = 0;
function sortie() {
  var best = -1, bs = -1;
  for (var tries = 0; tries < 14; tries++) {
    var m = anList[Math.floor(rnd() * anN)]; if (m === undefined) return;
    var ang = rnd() * 6.2832, R = 80 + rnd() * 110, x = X[m] + Math.cos(ang) * R, y = Y[m] + Math.sin(ang) * R;
    if (x < 30 || y < 30 || x > W - 30 || y > H - 30 || isBlocked(x, y)) continue;
    var t = nearestFree(x, y); if (t < 0 || nSt[t] === 1) continue;
    var g = 0; for (var k = -2; k <= 2; k++) for (var j = -2; j <= 2; j++) { var q = t + j * 3 * cols + k * 3; if (q >= 0 && q < N) g += ghostN[q]; }
    var score = R / 300 - g * .25 + rnd() * .3; if (score > bs) { bs = score; best = t; } }
  if (best >= 0) reach(best, .5);
}
function ghostKeep() {}
function drop(o) { var k = oats.indexOf(o), ti = terms.indexOf(o.node);
  if (ti >= 0 && oats.filter(function (q) { return q.node === o.node; }).length === 1) { terms.splice(ti, 1); fields.splice(ti, 1); }
  oats.splice(k, 1); }

/* ---------- streaming: About to one section ----------
   Point at a section (or wait: now and then it picks one itself) and the cytoplasm streams from About to it
   along the tubes it actually has, in slow peristaltic bulges. */
var route = null, routeAuto = 0;
function findRoute(to) {
  var dist = new Float64Array(N).fill(Infinity), via = new Int32Array(N).fill(-1), done = new Uint8Array(N), open = [about]; dist[about] = 0;
  while (open.length) { var bi = 0; for (var i = 1; i < open.length; i++) if (dist[open[i]] < dist[open[bi]]) bi = i;
    var u = open[bi]; open[bi] = open[open.length - 1]; open.pop(); if (done[u]) continue; done[u] = 1; if (u === to) break;
    for (var q = adjS[u]; q < adjS[u + 1]; q++) { var e = adjE[q]; if (eSt[e] !== 1) continue; var v = ea[e] === u ? eb[e] : ea[e];
      var nd = dist[u] + eL[e] / (eD[e] + .05); if (nd < dist[v]) { dist[v] = nd; via[v] = e; open.push(v); } } }
  if (!isFinite(dist[to])) return null;
  var path = [], n = to; while (n !== about && via[n] >= 0) { var e2 = via[n]; path.push(e2); n = ea[e2] === n ? eb[e2] : ea[e2]; }
  path.reverse(); var s0 = new Map(), acc = 0, cur = about;
  path.forEach(function (e3) { s0.set(e3, acc); acc += eL[e3]; });
  return { edges: s0, len: acc };
}
function streamTo(i, auto) {
  if (!oats[i] || !oats[i].found || i === 0) { route = null; return; }
  var r = findRoute(oats[i].node); if (!r) return;
  route = { k: i, t0: time, edges: r.edges, len: r.len, auto: auto, end: auto ? time + 4.5 : Infinity };
  labels.forEach(function (a, j) { a.classList.toggle("lit", j === i); });
}
function endStream() { if (route) route.end = Math.min(route.end, time + .6); }
function routeStep() {
  if (hover > 0 && (!route || route.k !== hover || route.auto)) streamTo(hover, false);
  if (hover < 0 && route && !route.auto) endStream();
  if (route && time > route.end + 1) { route = null; labels.forEach(function (a) { a.classList.remove("lit"); }); }
  if (!route && hover < 0 && settledAt >= 0 && time > routeAuto) {
    routeAuto = time + 8 + rnd() * 6; streamTo(1 + Math.floor(rnd() * (SECTIONS.length - 1)), true); }
}
function routeSwell(e) {   // extra width of tube e from the streaming, 0 if it is not on the route
  if (!route) return 0; var s = route.edges.get(e); if (s === undefined) return 0;
  var env = sstep(0, .5, time - route.t0) * (isFinite(route.end) ? 1 - sstep(route.end, route.end + 1, time) : 1);
  var head = (time - route.t0) * 300, sp = 380, ph = ((head - s) % sp + sp) % sp;   // bulges every 380 px, moving 300 px/s
  var bulge = head > s ? Math.exp(-Math.pow((ph - sp / 2) / 34, 2)) : 0;
  return env * (.18 + .75 * bulge);
}

/* ---------- drawing ---------- */
var VS_SEG = "#version 300 es\nlayout(location=0) in vec2 corner;layout(location=1) in vec4 seg;layout(location=2) in vec4 prm;\n" +
 "uniform vec2 res;uniform float fs;out vec2 vP;flat out vec4 vSeg;flat out vec4 vR;\n" +
 "void main(){vec2 a=seg.xy*fs,b=seg.zw*fs;float r=max(prm.x*fs,.35);vec2 d=b-a;float L=length(d);vec2 t=L>1e-4?d/L:vec2(1,0);vec2 n=vec2(-t.y,t.x);" +
 "r=max(r,max(prm.w*fs,.35));float pad=r+1.5;vec2 p=(a+b)*.5+t*corner.x*(L*.5+pad)+n*corner.y*pad;vP=p;vSeg=vec4(a,b);vR=vec4(max(prm.x*fs,.35),prm.yz,max(prm.w*fs,.35));" +
 "gl_Position=vec4(p.x/res.x*2.-1.,1.-p.y/res.y*2.,0,1);}";
// R: tube height (a cylinder seen from above, max-blended so tubes merge cleanly); A: summed coverage
var FS_SEG = "#version 300 es\nprecision highp float;in vec2 vP;flat in vec4 vSeg;flat in vec4 vR;out vec4 o;\n" +
 "void main(){vec2 a=vSeg.xy,b=vSeg.zw,pa=vP-a,ba=b-a;float k=clamp(dot(pa,ba)/max(dot(ba,ba),1e-6),0.,1.);float d=length(pa-ba*k);" +
 "float r=mix(vR.x,vR.w,k);float re=max(r,.75);float x=d/re;if(x>1.3)discard;float h=min(re*sqrt(max(0.,1.-x*x)),vR.z);" +
 "float thin=min(1.,r/.75);float cov=smoothstep(1.3,.55,x)*vR.y*thin;o=vec4(h*vR.y*thin,0,0,cov);}";
var VS = "#version 300 es\nlayout(location=0) in vec2 p;void main(){gl_Position=vec4(p,0,1);}";
var FS_GHOST = "#version 300 es\nprecision highp float;uniform sampler2D prev,field;uniform vec2 res;uniform float dec,fs;out vec4 o;\n" +
 "void main(){vec2 uv=gl_FragCoord.xy/res,q=.35/res;float g=texture(prev,uv).r*dec;vec4 f=texture(field,uv+q)+texture(field,uv-q)+texture(field,uv+vec2(q.x,-q.y))+texture(field,uv+vec2(-q.x,q.y));float c=min(f.a*.25,1.)*.1+min(f.r*.25/fs,2.)*.32;o=vec4(max(g,min(c,.9)),0,0,1);}";
var FS_COMP = "#version 300 es\nprecision highp float;uniform sampler2D field,ghost,arr;uniform vec2 view,css,fres;uniform vec3 grid;uniform float t,fs,gk,nightM,life,tstop;\n" +
 "uniform vec3 bg,pale,yel,amb,dark,ghc,oat1,oat2;uniform vec4 oats[24];uniform float oeng[24];uniform int no;out vec4 o;\n" +
 "float hash(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}\n" +
 "float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y);}\n" +
 "void main(){vec2 uv=gl_FragCoord.xy/view;vec2 P=vec2(uv.x,1.-uv.y)*css;\n" +
 // agar: a cream (or deep green) plate with a little uneven thickness and a faint vignette
 " vec3 col=bg*(1.-.035*(vn(P*.006)-.5)-.02*(vn(P*.03)-.5));float vg=length((uv-.5)*vec2(css.x/css.y,1.));col*=1.-.06*smoothstep(.45,1.1,vg);\n" +
 // old slime: a faint glaze where it has been
 " float g=texture(ghost,uv).r;g=smoothstep(.02,.7,g);col=mix(col,ghc,g*" + "gk" + ");\n" +
 // the oats: rolled flakes, pale and a bit streaky
 " for(int i=0;i<24;i++){if(i>=no)break;vec4 O=oats[i];vec2 d=P-O.xy;float c=cos(O.z),s=sin(O.z);d=vec2(c*d.x+s*d.y,-s*d.x+c*d.y);\n" +
 "  vec2 rr=vec2(10.,7.)*O.w;float e=length(d/rr)+.12*(vn(d*.35+O.xy)-.5);float a=smoothstep(1.,.9,e);\n" +
 "  vec3 oc=mix(oat1,oat2,smoothstep(.45,1.,e)+.25*vn(vec2(d.x*.25,d.y*1.6)+O.xy));col=mix(col,oc,a*(1.-.25*oeng[i]));\n" +
 "  col*=1.-.12*smoothstep(1.25,1.,e)*(1.-a)*step(0.,d.y);}\n" +
 " vec4 F=texture(field,uv);float h=F.r/fs;\n" +
 // the sheet: one continuous surface that only ever advances. Each point thickens as the front arrives, then thins
 // to a translucent film; as it thins, holes open in it (a fixed pattern, so they grow rather than flicker)
 " vec2 Pw=P+(vec2(vn(P*.035),vn(P*.035+3.))-.5)*grid.x*1.3;float T=texture(arr,(Pw/grid.x+1.5)/grid.yz).r,opn=smoothstep(.3,.8,texture(arr,(P/grid.x+1.5)/grid.yz).g);float n1=vn(P*.045),n2=vn(P*.009+7.);\n" +
 " float age=t-T+(n1-.5)*.45;float L=life*(.55+.9*n2);\n" +
 // as the sheet thins, what is left of it gathers into channels: the covered part of each point narrows toward
 // the crest lines of a fixed, warped noise, a fine mesh first and a coarser one that outlasts it
 " vec2 W=P+vec2(vn(P*.013),vn(P*.013+11.))*90.;float fA=abs(vn(W*.055)-.5),cA=abs(vn(W*.019+4.)-.5);\n" +
 " float thin=smoothstep(L*.15,L*1.3,age),thin2=smoothstep(L*.4,L*3.,age);\n" +
 " float wf=mix(.55,.035,thin),wc=mix(.55,.06,thin2);\n" +
 " float fine=smoothstep(wf,wf*.35,fA)*(1.-smoothstep(L*1.2,L*3.5,age)),coarse=smoothstep(wc,wc*.4,cA)*(1.-smoothstep(L*3.,L*9.,age));\n" +
 " float ret=.75+.3*smoothstep(.25,.75,vn(P*.16+5.)*.6+vn(P*.34)*.4);\n" +
 " float sh=smoothstep(0.,.45,age)*max(.5*(1.-smoothstep(.4,1.6,age))+.85*(1.-thin)*ret,max(fine*.6,coarse*.75)*ret);\n" +
 " sh*=smoothstep(0.,.5,tstop-T+(n1-.5)*.6)*opn;h=max(h,sh);col=mix(col,ghc,gk*.6*smoothstep(L,L*4.,age)*(1.-smoothstep(L*4.,L*4.+240.,age)));\n" +
" vec2 px=1./fres;float hx=(texture(field,uv+vec2(px.x,0)).r-texture(field,uv-vec2(px.x,0)).r)/fs;\n" +
 " float hy=(texture(field,uv+vec2(0,px.y)).r-texture(field,uv-vec2(0,px.y)).r)/fs;\n" +
 " float cover=smoothstep(.12,.75,h);float thick=smoothstep(.9,3.2,h);\n" +
 // cytoplasm: granular, slowly churning
 " float gr=vn(P*.9+vec2(t*.7,-t*.4))*.6+vn(P*.31-vec2(t*.2,t*.35))*.4;\n" +
 " vec3 body=mix(pale,yel,smoothstep(.15,1.3,h));body=mix(body,amb,thick*.75);body=mix(body,dark,smoothstep(2.6,5.,h)*.45);\n" +
 " body*=.9+.16*gr;\n" +
 " vec3 nrm=normalize(vec3(-hx,hy,.9));float lit=dot(nrm,normalize(vec3(-.4,.5,.75)));float spec=pow(max(0.,dot(reflect(-normalize(vec3(-.4,.5,.75)),nrm),vec3(0,0,1))),18.);\n" +
 " body*=.86+.22*lit;body+=spec*.18*smoothstep(.6,2.,h)*(1.-.5*nightM);\n" +
 // thin parts are translucent, like the real sheet; thick tubes are nearly opaque
 " float alpha=cover*(.42+.5*smoothstep(.3,2.2,h));\n" +
 " col=mix(col,body,alpha);\n" +
 " if(nightM>.5)col+=yel*.05*smoothstep(.2,1.5,h);\n" +
 " col+=(hash(gl_FragCoord.xy+fract(t)*91.)-.5)*.018;\n" +
 " o=vec4(col,1);}";

function sh(type, src) { var s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s);
  if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s)); return s; }
function prog(v, f) { var p = gl.createProgram(); gl.attachShader(p, sh(gl.VERTEX_SHADER, v)); gl.attachShader(p, sh(gl.FRAGMENT_SHADER, f));
  gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p));
  var u = {}, n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS);
  for (var i = 0; i < n; i++) { var nm = gl.getActiveUniform(p, i).name.replace("[0]", ""); u[nm] = gl.getUniformLocation(p, nm); }
  return { p: p, u: u }; }
var pSeg, pGhost, pComp;
try { pSeg = prog(VS_SEG, FS_SEG); pGhost = prog(VS, FS_GHOST); pComp = prog(VS, FS_COMP); } catch (err) { console.error(err); fail(); return; }

var tri = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, tri); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
var vaoQ = gl.createVertexArray(); gl.bindVertexArray(vaoQ); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
var MAXI = 0, inst = null, ibuf = gl.createBuffer(), cbuf = gl.createBuffer();
var arrT = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, arrT);
["TEXTURE_MIN_FILTER", "TEXTURE_MAG_FILTER"].forEach(function (k) { gl.texParameteri(gl.TEXTURE_2D, gl[k], gl.LINEAR); });
["TEXTURE_WRAP_S", "TEXTURE_WRAP_T"].forEach(function (k) { gl.texParameteri(gl.TEXTURE_2D, gl[k], gl.CLAMP_TO_EDGE); });
var vaoS = gl.createVertexArray(); gl.bindVertexArray(vaoS);
gl.bindBuffer(gl.ARRAY_BUFFER, cbuf); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
gl.bindBuffer(gl.ARRAY_BUFFER, ibuf);
gl.enableVertexAttribArray(1); gl.vertexAttribPointer(1, 4, gl.FLOAT, false, 32, 0); gl.vertexAttribDivisor(1, 1);
gl.enableVertexAttribArray(2); gl.vertexAttribPointer(2, 4, gl.FLOAT, false, 32, 16); gl.vertexAttribDivisor(2, 1);
gl.bindVertexArray(null);

function target(w, h) { var t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA16F, w, h, 0, gl.RGBA, gl.HALF_FLOAT, null);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  var fb = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, fb); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0);
  gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); return { t: t, fb: fb }; }
function free(o) { if (o) { gl.deleteTexture(o.t); gl.deleteFramebuffer(o.fb); } }
var GW, GH, fieldT, ghostT = [], FW, FH, FSC, VW, VH;
function resizeGL() {
  var dpr = Math.min(devicePixelRatio || 1, 1.5); VW = Math.round(W * dpr); VH = Math.round(H * dpr);
  var cap = 2.6e6; if (VW * VH > cap) { var s = Math.sqrt(cap / (VW * VH)); VW = Math.round(VW * s); VH = Math.round(VH * s); }
  cv.width = VW; cv.height = VH;
  FSC = Math.min(1, Math.sqrt(1.5e6 / (W * H))); FW = Math.round(W * FSC); FH = Math.round(H * FSC);
  free(fieldT); free(ghostT[0]); free(ghostT[1]);
  fieldT = target(FW, FH); GW = Math.max(8, FW >> 2); GH = Math.max(8, FH >> 2); ghostT = [target(GW, GH), target(GW, GH)];
  var need = E + N + 64; if (need > MAXI) { MAXI = need; inst = new Float32Array(MAXI * 8); }
}

var night = false;
var COL = {
  day: { bg: "#F3EDE0", pale: "#F1DE93", yel: "#EDB923", amb: "#D9921A", dark: "#A8631A", ghc: "#E6DABD", oat1: "#E9DCBC", oat2: "#C9B07C", gk: P.ghost },
  night: { bg: "#13241D", pale: "#8C7F3C", yel: "#F2C230", amb: "#F0A92A", dark: "#C97A1C", ghc: "#1F3A2C", oat1: "#B8A67C", oat2: "#8A774E", gk: P.ghost * 1.1 }
};
function hex(c) { return [parseInt(c.slice(1, 3), 16) / 255, parseInt(c.slice(3, 5), 16) / 255, parseInt(c.slice(5, 7), 16) / 255]; }

function render() {
  // 1. the tubes, as a height field. Each tube tapers between the widths at its two ends, so a vein
  //    made of many short pieces reads as one smooth tube, and a thin branch flares where it joins a thick one.
  var n = 0, i, e, ph = time / P.per * 6.2832, rs = TOUCH ? .9 : 1;
  jr.fill(0); rdeg.fill(0); nsx.fill(0); nsy.fill(0);
  function put(x0, y0, x1, y1, r0, al, cap, r1) { var o = n * 8; inst[o] = x0; inst[o + 1] = y0; inst[o + 2] = x1; inst[o + 3] = y1;
    inst[o + 4] = r0; inst[o + 5] = al; inst[o + 6] = cap; inst[o + 7] = r1; n++; }
  // every tube's drawn width and strength follow its flow with a lag, so nothing pops in or out:
  // new veins swell into view, abandoned ones shrink away over a few seconds
  for (e = 0; e < E; e++) { var st = eSt[e]; if ((st !== 1 && st !== 2) || eV[e] < .01) continue;
    var a = ea[e], c = eb[e];
    var rad = (P.rmin + P.rk * Math.min(1.5, Math.pow(Math.max(0, eR[e]), .4))) * rs * (.45 + .55 * eV[e]) * (1 + routeSwell(e));
    erad[e] = rad; if (eV[e] < .25) continue;
    if (rad > jr[a]) jr[a] = rad; if (rad > jr[c]) jr[c] = rad;
    if (st === 1) { rdeg[a]++; rdeg[c]++; nsx[a] += X[c]; nsy[a] += Y[c]; nsx[c] += X[a]; nsy[c] += Y[a]; } }
  // drawn slightly smoothed: a point in the middle of a tube is drawn halfway toward its neighbours' midpoint
  XS.set(X); YS.set(Y);
  for (i = 0; i < anN; i++) { var m = anList[i];
    if (rdeg[m] === 2 && !isTerm(m)) { XS[m] = X[m] * .5 + nsx[m] * .25; YS[m] = Y[m] * .5 + nsy[m] * .25; } }
  // shuttle streaming: a slow peristaltic wave running out from About along the tubes
  for (i = 0; i < anN; i++) { m = anList[i]; jr[m] *= 1 + P.pulse * Math.sin(ph - pdist[m] / P.lam * 6.2832) * Math.min(1, jr[m] / 3); }
  for (e = 0; e < E; e++) { st = eSt[e]; if ((st !== 1 && st !== 2) || eV[e] < .01) continue;
    a = ea[e]; c = eb[e]; var age = time - eT[e], ra = Math.min(jr[a] || erad[e], erad[e] * 1.6), rc = Math.min(jr[c] || erad[e], erad[e] * 1.6);
    var al = Math.min(1, eV[e] * 1.5);
    if (st === 1 && age < .6) {   // a new tube reaches out from the older end rather than fading in
      var k = sstep(0, .6, age); if (nBorn[a] > nBorn[c]) { var tt = a; a = c; c = tt; tt = ra; ra = rc; rc = tt; }
      put(XS[a], YS[a], XS[a] + (XS[c] - XS[a]) * k, YS[a] + (YS[c] - YS[a]) * k, ra, al, 99, ra + (rc - ra) * k); continue; }
    put(XS[a], YS[a], XS[c], YS[c], ra, al, 99, rc); }
  // junctions swell a little where tubes meet
  for (i = 0; i < anN; i++) { m = anList[i]; if (rdeg[m] > 2 && jr[m] > .5) put(XS[m], YS[m], XS[m], YS[m], jr[m] * 1.1, 1, 99, jr[m] * 1.1); }
  // (the sheet itself is drawn on the GPU from the map of when the mold reached each point; see FS_COMP)
  oats.forEach(function (o) { if (o.eng > 0) put(o.x, o.y, o.x + .01, o.y, 10 * o.eng, .85, 1.7, 10 * o.eng); });
  gl.bindFramebuffer(gl.FRAMEBUFFER, fieldT.fb); gl.viewport(0, 0, FW, FH); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT);
  gl.enable(gl.BLEND); gl.blendEquationSeparate(gl.MAX, gl.FUNC_ADD); gl.blendFunc(gl.ONE, gl.ONE);
  gl.useProgram(pSeg.p); gl.uniform2f(pSeg.u.res, FW, FH); gl.uniform1f(pSeg.u.fs, FSC);
  gl.bindVertexArray(vaoS); gl.bindBuffer(gl.ARRAY_BUFFER, ibuf); gl.bufferData(gl.ARRAY_BUFFER, inst.subarray(0, n * 8), gl.STREAM_DRAW);
  gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, n);
  gl.disable(gl.BLEND);
  // 2. the slime it leaves behind
  gl.useProgram(pGhost.p); gl.bindVertexArray(vaoQ); gl.bindFramebuffer(gl.FRAMEBUFFER, ghostT[1].fb);
  gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, ghostT[0].t); gl.uniform1i(pGhost.u.prev, 0);
  gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, fieldT.t); gl.uniform1i(pGhost.u.field, 1);
  gl.viewport(0, 0, GW, GH); gl.uniform2f(pGhost.u.res, GW, GH); gl.uniform1f(pGhost.u.fs, FSC); gl.uniform1f(pGhost.u.dec, frameNo % 6 ? 1 : .9985);
  gl.drawArrays(gl.TRIANGLES, 0, 3); ghostT.reverse();
  // 3. the plate
  gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, VW, VH); gl.useProgram(pComp.p);
  gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, fieldT.t); gl.uniform1i(pComp.u.field, 0);
  gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, ghostT[0].t); gl.uniform1i(pComp.u.ghost, 1);
  gl.uniform2f(pComp.u.view, VW, VH); gl.uniform2f(pComp.u.css, W, H); gl.uniform2f(pComp.u.fres, FW, FH);
  gl.uniform1f(pComp.u.t, time); gl.uniform1f(pComp.u.fs, FSC); gl.uniform1f(pComp.u.nightM, night ? 1 : 0);
  var C = COL[night ? "night" : "day"];
  ["bg", "pale", "yel", "amb", "dark", "ghc", "oat1", "oat2"].forEach(function (k) { gl.uniform3fv(pComp.u[k], hex(C[k])); });
  gl.uniform1f(pComp.u.gk, C.gk);
  gl.activeTexture(gl.TEXTURE2); gl.bindTexture(gl.TEXTURE_2D, arrT); gl.uniform1i(pComp.u.arr, 2);
  if (sheetDirty) { gl.texImage2D(gl.TEXTURE_2D, 0, gl.RG16F, cols, rows, 0, gl.RG, gl.FLOAT, sheetBuf); sheetDirty = false; }
  gl.uniform3f(pComp.u.grid, hgap, cols, rows); gl.uniform1f(pComp.u.life, P.sheet); gl.uniform1f(pComp.u.tstop, growEnd);
  var oa = new Float32Array(96), oe = new Float32Array(24), no = Math.min(24, oats.length);
  for (i = 0; i < no; i++) { var O = oats[i]; oa[i * 4] = O.x; oa[i * 4 + 1] = O.y; oa[i * 4 + 2] = O.rot; oa[i * 4 + 3] = O.extra ? .8 : 1; oe[i] = O.eng || 0; }
  gl.uniform4fv(pComp.u.oats, oa); gl.uniform1fv(pComp.u.oeng, oe); gl.uniform1i(pComp.u.no, no);
  gl.drawArrays(gl.TRIANGLES, 0, 3);
  instCount = n;
}
var instCount = 0;

/* ---------- the clock: a time-lapse stamp, like the films ---------- */
var clockEl = document.getElementById("clock");
function clock() { if (!clockEl) return; var mins = Math.floor(time * P.tl), hh = Math.floor(mins / 60), mm = mins % 60;
  clockEl.textContent = "plate " + plate + " · " + hh + " h " + (mm < 10 ? "0" : "") + mm + (W < 560 ? "" : " m"); }

/* ---------- running ---------- */
var visible = true, last = 0, simMs = 0, frames = 0, fpsT = 0, fps = 0;
document.addEventListener("visibilitychange", function () { visible = !document.hidden; last = 0; });
function loop(now) {
  if (visible && !calm && !window.__hold) {   // (__hold: tests pause the clock and step it with __ff)
    var dt = last ? Math.min(1 / 30, (now - last) / 1000) : 1 / 60; last = now;
    var t0 = performance.now(); step(dt); simMs = simMs * .9 + (performance.now() - t0) * .1;
    if (!(TOUCH && settledAt >= 0 && frameNo % 2)) render(); if (frameNo % 6 === 0) clock();
    frames++; if (now - fpsT > 1000) { fps = frames * 1000 / (now - fpsT); frames = 0; fpsT = now; }
  }
  requestAnimationFrame(loop);
}
function fastForward(sec) { var n = Math.round(sec * 60); for (var i = 0; i < n; i++) step(1 / 60); render(); clock(); }

/* ---------- touching it ---------- */
cv.addEventListener("click", function (e) { feed(e.clientX, e.clientY); });
var hint = document.getElementById("hint");
if (hint) hint.textContent = TOUCH ? "tap to feed it" : "click the dish to drop an oat";

/* Clicking a section: the flow surges into that oat, the dish zooms in on it, and the page grows out of it. */
var preloaded = {};
function preload(href) { if (preloaded[href]) return; preloaded[href] = 1;
  var l = document.createElement("link"); l.rel = "prefetch"; l.href = href.split("#")[0]; document.head.appendChild(l); }
var stage = document.getElementById("stage");
var MORPH = "CSSViewTransitionRule" in window && matchMedia("(prefers-reduced-motion: no-preference)").matches;
var going = 0, leftPage = false;
addEventListener("pagehide", function () { leftPage = true; });
function undive() { clearTimeout(going); going = 0; document.body.classList.remove("diving", "morph");
  labels.forEach(function (el) { el.classList.remove("picked"); }); }
function go(href) { try { location.href = href; } catch (x) { undive(); return; }
  going = setTimeout(function () { if (!leftPage) undive(); }, 5000); }
function dive(e, i, a) {
  if (e.metaKey || e.ctrlKey || e.shiftKey || e.button) return;
  e.preventDefault(); if (going) return;
  if (calm || !a.href) { go(a.href); return; }
  hover = i;
  var ox = oats[i].x / W * 100, oy = oats[i].y / H * 100;
  stage.style.setProperty("--ox", ox + "%"); stage.style.setProperty("--oy", oy + "%");
  preload(a.href); a.classList.add("picked");
  if (MORPH) { try { sessionStorage.setItem("dive", ox.toFixed(1) + "% " + oy.toFixed(1) + "%"); } catch (x) {}
    document.body.classList.add("morph"); going = setTimeout(function () { go(a.href); }, 200); return; }
  document.body.classList.add("diving"); going = setTimeout(function () { go(a.href); }, 540);
}
addEventListener("pageshow", function (e) { leftPage = false; if (e.persisted) undive(); });
document.getElementById("again").onclick = function () { reset(true); if (calm) settle(); };
var nightBtn = document.getElementById("night");
nightBtn.onclick = function () { night = !night; document.documentElement.classList.toggle("night", night);
  try { localStorage.setItem("ed", night ? "night" : "day"); } catch (err) {}
  this.textContent = night ? "☀ Light" : "☾ Dark"; render(); };
if (document.documentElement.classList.contains("night") || Q.has("night")) {
  night = true; document.documentElement.classList.add("night"); nightBtn.textContent = "☀ Light"; }
var lastW = innerWidth, lastH = innerHeight, rt;
addEventListener("resize", function () { clearTimeout(rt); rt = setTimeout(function () {
  // phones change height as their toolbars come and go; only start over for a real change of shape
  if (Math.abs(innerWidth - lastW) < 2 && Math.abs(innerHeight - lastH) < innerHeight * .2) return;
  lastW = innerWidth; lastH = innerHeight; reset(); if (calm) settle(); }, 250); });

/* reduced motion: grow it out of sight, then show the finished network, still */
function settle() { var k = 0; (function chunk() { for (var i = 0; i < 90; i++) step(1 / 30); k++; if (k < 9) setTimeout(chunk, 0); else { render(); clock(); } })(); }

window.__stats = function () { return { plate: plate, maze: MAZE, nodes: N, edges: E, alive: aeN, aliveNodes: anN, terms: terms.length, time: +time.toFixed(2),
  simMs: +simMs.toFixed(2), fps: +fps.toFixed(1), inst: instCount, found: oats.filter(function (o) { return o.found; }).length }; };
window.__ff = fastForward;   // for screenshots: run the dish ahead by n seconds

reset();
if (calm) settle(); else requestAnimationFrame(loop);
})();
