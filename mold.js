/* A slime mold for the home page.

   What it models, and where each part comes from:
   - The mold lives on a hidden mesh of points scattered over the page. The words on the page are walls in it.
   - It starts on one oat and spreads as a sheet. The sheet advances in pulses, and it lunges once it is close
     enough to an oat to smell it.
   - Under and behind the sheet, every tube carries flow from the oats to wherever the mold is growing. A tube that
     carries flow widens and one that doesn't withers: dD/dt = f(|Q|) - D, with the flows Q solved from Kirchhoff's
     laws at every step (Tero, Kobayashi & Nakagaki 2007; Tero et al. 2010). f is |Q|^(4/3), levelling off for large
     flows; with that exponent the widths obey Murray's law, r0^3 = r1^3 + r2^3, as measured in real Physarum
     (Akita et al. 2017).
   - Tubes it abandons leave a faint trail of slime (Reid et al. 2012).

   Mold(canvas) returns null without WebGL2. Otherwise: start(opts), lure(x, y), unlure(), feed(x, y), unfeed(q),
   surge(i), night(on), and run()/stats() for testing. Coordinates are CSS pixels from the top left. */
window.Mold = function (cv) {
"use strict";
var gl = cv.getContext("webgl2", { antialias: false, alpha: false });
if (!gl) return null;
var FLOAT = (!!gl.getExtension("EXT_color_buffer_float") || !!gl.getExtension("EXT_color_buffer_half_float")) && !/[?&]lofi/.test(location.search);

/* ---------- tunables (any of them can be set from the address bar, e.g. ?slack=40) ---------- */
var P = {
  s: 0, v: 0, sense: 0, rmax: 0,          // filled in from the size of the page
  w: 0.8,                                  // how strongly smelling food speeds the front toward it
  slack: 38,                               // how far (px) the rest of the front may run ahead of its best lead
  vmax: 2.6,                               // a lunge can go this many times faster than the plain front
  budget: 0.11,                            // share of the mesh the front can cover at once before it slows
  tSheet: 1.05, tSink: 1.4,                // seconds a new patch stays a sheet / keeps drawing flow
  rate: 3.2, wither: 5, tip: 7, hold: 40,        // per second: tubes widening, withering, and dead ends pulling back
  D0: 0.002, Dkill: 0.00006, sat: 1.2,                // conductivity of a new tube / below which it is gone
  beta: 0.38,                              // radius = rmax * D^beta
  wf: 0.7,                                 // weight of the flows between oats
  pulse: 1.7, pulseA: 0.8, breathe: 0.09, bead: 0.5,  // seconds per pulse; how unevenly the front advances; how much tubes swell
  taut: 0.045,                             // how fast tubes pull straight
  delay: 0.45                              // seconds the first blob sits before it sets off
};
var SET = {};
location.search.replace(/[?&](\w+)=(-?[\d.]+)/g, function (m, k, v) { if (k in P) SET[k] = P[k] = +v; });
var DT = 1 / 40;

/* ---------- drawing ---------- */
var VS_SEG = "#version 300 es\nlayout(location=0) in vec2 c;layout(location=1) in vec4 seg;layout(location=2) in vec4 par;" +
  "uniform vec2 res;out vec2 vp;out vec4 vs;out vec4 vq;void main(){vec2 a=seg.xy,b=seg.zw,d=b-a;float L=length(d);" +
  "vec2 t=L>1e-3?d/L:vec2(1.,0.),n=vec2(-t.y,t.x);float R=par.x*(par.y<0.?2.5:1.9)+1.5;" +
  "vec2 p=mix(a,b,c.x*.5+.5)+t*c.x*R+n*c.y*R;vp=p;vs=seg;vq=par;gl_Position=vec4(p.x/res.x*2.-1.,1.-p.y/res.y*2.,0.,1.);}";
/* r: how solidly this point is inside a tube (0.5 at the wall); g: height of the tube there; b: how new it is;
   a: the sheet at the front, which is many soft blobs added together, so it has one smooth skin and pores open in it as it thins */
var FS_SEG = "#version 300 es\nprecision highp float;in vec2 vp;in vec4 vs;in vec4 vq;out vec4 o;void main(){" +
  "vec2 pa=vp-vs.xy,ba=vs.zw-vs.xy;float h=clamp(dot(pa,ba)/max(dot(ba,ba),1e-6),0.,1.);" +
  "float u=length(pa-ba*h)/vq.x;float k=exp(-.6931*u*u);" +
  "o=vq.y<0.?vec4(0.,0.,0.,-vq.y*k):vec4(vq.y*k,vq.w*sqrt(max(0.,1.-u*u*.8)),vq.z*k,0.);}";
var VS_FULL = "#version 300 es\nlayout(location=0) in vec2 c;void main(){gl_Position=vec4(c,0.,1.);}";
var FS_TRAIL = "#version 300 es\nprecision highp float;uniform sampler2D prev,fld;uniform vec2 px,keep;out vec4 o;" +
  "void main(){vec2 uv=gl_FragCoord.xy*px;vec4 f=texture(fld,uv);float lay=max(smoothstep(.3,.62,f.r)*(.45+.55*smoothstep(.1,.5,f.g)),smoothstep(.4,.7,f.a)*.32);" +
  "o=vec4(max(texture(prev,uv).r*keep.x-keep.y,lay),0.,0.,1.);}";
var FS_SHOW = "#version 300 es\nprecision highp float;uniform sampler2D fld,trl;uniform vec2 px;uniform float sf,night;" +
  "uniform vec3 bg,cYoung,cBody,cDeep,cEdge,cTrail;out vec4 o;\n" +
  "float hash(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}\n" +
  "float vn(vec2 p){vec2 i=floor(p),u=fract(p);u=u*u*(3.-2.*u);return mix(mix(hash(i),hash(i+vec2(1.,0.)),u.x),mix(hash(i+vec2(0.,1.)),hash(i+vec2(1.,1.)),u.x),u.y);}\n" +
  "float hgt(vec4 f){return max(f.g,.3*smoothstep(.42,1.05,f.a));}\n" +
  "void main(){vec2 uv=gl_FragCoord.xy*px;vec4 f=texture(fld,uv);vec2 e=px*sf*1.25;" +
  "vec4 x1=texture(fld,uv+vec2(e.x,0.)),x0=texture(fld,uv-vec2(e.x,0.)),y1=texture(fld,uv+vec2(0.,e.y)),y0=texture(fld,uv-vec2(0.,e.y));" +
  "vec3 n=normalize(vec3(hgt(x0)-hgt(x1),hgt(y0)-hgt(y1),.26));vec3 L=normalize(vec3(-.45,.6,.66));" +
  "float lit=.86+.24*clamp(dot(n,L),0.,1.),spec=pow(clamp(dot(reflect(-L,n),vec3(0.,0.,1.)),0.,1.),30.)*mix(.13,.2,night)*smoothstep(.1,.45,hgt(f));" +
  "float w=clamp(fwidth(f.r)*.9,.02,.3),cv=smoothstep(.5-w,.5+w,f.r);" +        // inside a tube
  "float ws=clamp(fwidth(f.a)*.9,.02,.3),cs=smoothstep(.5-ws,.5+ws,f.a);" +    // inside the sheet
  "float thick=smoothstep(.5,1.3,f.a);" +                                      // the sheet is thickest where it is newest
  "float rim=smoothstep(.07,.2,length(vec2(x1.a-x0.a,y1.a-y0.a)));" +          // and ends abruptly only at its advancing edge
  "float grain=1.-.04*(hash(gl_FragCoord.xy)-.5);" +
  "float t=texture(trl,uv).r;vec3 col=mix(bg,cTrail,t*mix(.42,.34,night));" +
  "vec4 s=texture(fld,uv+vec2(-2.,2.6)*px*sf);col*=1.-max(smoothstep(.3,.75,s.r),smoothstep(.35,.7,s.a))*mix(.09,.3,night);" +
  "if(night>0.){vec2 q=5.*px*sf;vec4 g1=texture(fld,uv+vec2(q.x,0.)),g2=texture(fld,uv-vec2(q.x,0.)),g3=texture(fld,uv+vec2(0.,q.y)),g4=texture(fld,uv-vec2(0.,q.y));" +
  "col+=cBody*night*.05*(g1.r+g2.r+g3.r+g4.r+min(g1.a,1.)+min(g2.a,1.)+min(g3.a,1.)+min(g4.a,1.));}" +
  // the tubes
  "vec3 tube=mix(cBody,cYoung,clamp(f.b,0.,1.)*.8);tube=mix(tube,cDeep,smoothstep(.3,1.,f.g)*.55);" +
  "tube=mix(cEdge,tube,.5+.5*smoothstep(.5,.95,f.r));" +                        // a darker rim where the mold meets the dish
  "col=mix(col,(tube*lit+spec)*grain,cv);" +
  // the sheet over them: see-through where it has thinned, so the tubes forming under it show
  "vec3 sheet=mix(cYoung,cBody,.3*thick)*(.96+.05*vn(gl_FragCoord.xy/sf/14.)+.02*vn(gl_FragCoord.xy/sf/5.));" +
  "sheet=mix(cEdge,sheet,.55+.45*smoothstep(.5,.8,f.a));" +
  "float proud=smoothstep(.02,.3,f.g-.3*smoothstep(.42,1.05,f.a));" +
  "float sa=cs*clamp(.8+.2*thick+.5*rim,0.,1.)*(1.-cv*max(proud,.8*smoothstep(.16,.4,f.g)));" +
  "col=mix(col,(sheet*lit+spec)*grain,sa);" +
  "o=vec4(col,1.);}";

function sh(type, src) { var s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s);
  if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s)); return s; }
function prog(v, f) { var p = gl.createProgram(); gl.attachShader(p, sh(gl.VERTEX_SHADER, v)); gl.attachShader(p, sh(gl.FRAGMENT_SHADER, f));
  gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p));
  var u = {}, n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS);
  for (var i = 0; i < n; i++) { var nm = gl.getActiveUniform(p, i).name; u[nm] = gl.getUniformLocation(p, nm); }
  return { p: p, u: u }; }
var pSeg, pTrail, pShow;
try { pSeg = prog(VS_SEG, FS_SEG); pTrail = prog(VS_FULL, FS_TRAIL); pShow = prog(VS_FULL, FS_SHOW); } catch (err) { if (window.console) console.warn("mold: " + err.message); return null; }

var vaoSeg = gl.createVertexArray(), vaoFull = gl.createVertexArray();
var bufCorner = gl.createBuffer(), bufInst = gl.createBuffer(), bufTri = gl.createBuffer();
gl.bindVertexArray(vaoSeg);
gl.bindBuffer(gl.ARRAY_BUFFER, bufCorner); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
gl.bindBuffer(gl.ARRAY_BUFFER, bufInst);
gl.enableVertexAttribArray(1); gl.vertexAttribPointer(1, 4, gl.FLOAT, false, 32, 0); gl.vertexAttribDivisor(1, 1);
gl.enableVertexAttribArray(2); gl.vertexAttribPointer(2, 4, gl.FLOAT, false, 32, 16); gl.vertexAttribDivisor(2, 1);
gl.bindVertexArray(vaoFull);
gl.bindBuffer(gl.ARRAY_BUFFER, bufTri); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
gl.bindVertexArray(null);

function target(w, h) { var t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t);
  if (FLOAT) gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA16F, w, h, 0, gl.RGBA, gl.HALF_FLOAT, null);
  else gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  var fb = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, fb); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0);
  if (FLOAT && gl.checkFramebufferStatus(gl.FRAMEBUFFER) !== gl.FRAMEBUFFER_COMPLETE) { FLOAT = false; gl.deleteTexture(t); gl.deleteFramebuffer(fb); return target(w, h); }   // plain 8-bit will do
  gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT);
  return { t: t, fb: fb, w: w, h: h }; }
function drop(o) { if (o) { gl.deleteTexture(o.t); gl.deleteFramebuffer(o.fb); } }

/* day: lemon to amber on cream; night: the same mold, lit, on the dark green */
var PAL = {
  day:   { bg: [0xF3, 0xED, 0xE0], young: [0xF6, 0xD9, 0x4A], body: [0xEA, 0xB4, 0x1F], deep: [0xDD, 0x9A, 0x16], edge: [0xB0, 0x74, 0x0E], trail: [0xC4, 0xB0, 0x7C] },
  night: { bg: [0x13, 0x24, 0x1D], young: [0xFF, 0xEC, 0x8A], body: [0xF2, 0xC6, 0x45], deep: [0xE3, 0x9A, 0x1E], edge: [0x8E, 0x5E, 0x10], trail: [0x6F, 0x83, 0x55] }
};
var nightTo = 0, nightNow = 0;

/* ---------- state ---------- */
var W = 0, H = 0, SF = 1, fld = null, trl = [null, null], opts = null, rand = Math.random;
var N = 0, E = 0, X, Y, RX, RY, born, fresh, deg, gc, tmin, inF, foodAt, cost, dist0, adj0, adjN, adjE;
var EA, EB, EL, ELF, vary, D, eOn, eBorn, ePos, nPos, actE, actN, nAE = 0, nAN = 0, fr, nFr = 0, fv;
var grid, gw, gh, cell;
var foods = [], targets = [], lureT = null, wander = null, nextWander = 0;
var T = 0, F = 0, acc = 0, last = 0, raf = 0, hidden = false, calm = false, trailDt = 0, surgeI = -1, surgeT = -9, surgeK = 1;
var PK = [], Bv, Rv, Zv, Pd, Ap, DG, G, sx, sy, sw, inst = new Float32Array(8 * 4096);

function mulberry(a) { return function () { a |= 0; a = a + 0x6D2B79F5 | 0; var t = Math.imul(a ^ a >>> 15, 1 | a);
  t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }

function blocked(x, y) {
  var m = opts.margin; if (x < m || y < m || x > W - m || y > H - m) return true;
  return opts.wall ? opts.wall(x, y) : false; }

/* The hidden maze: points scattered evenly (Bridson's Poisson-disk sampling), joined to their natural neighbours
   (a Gabriel graph: two points are joined when no third lies in the circle between them). */
function build() {
  var s = P.s, s2 = s * s, px = [], py = [], act = [], i, j, k;
  cell = s / Math.SQRT2; gw = Math.ceil(W / cell) + 1; gh = Math.ceil(H / cell) + 1; grid = new Int32Array(gw * gh).fill(-1);
  function free(x, y) { if (blocked(x, y)) return false; var gx = x / cell | 0, gy = y / cell | 0;
    for (var b = Math.max(0, gy - 2); b <= Math.min(gh - 1, gy + 2); b++) for (var a = Math.max(0, gx - 2); a <= Math.min(gw - 1, gx + 2); a++) {
      var q = grid[b * gw + a]; if (q >= 0) { var dx = px[q] - x, dy = py[q] - y; if (dx * dx + dy * dy < s2) return false; } }
    return true; }
  function add(x, y) { grid[(y / cell | 0) * gw + (x / cell | 0)] = px.length; act.push(px.length); px.push(x); py.push(y); }
  foods.forEach(function (f) { f.node = px.length; add(f.x, f.y); });
  for (i = 0; i < 60; i++) { var x0 = rand() * W, y0 = rand() * H; if (free(x0, y0)) add(x0, y0); }
  while (act.length) { var ai = rand() * act.length | 0, p = act[ai], hit = false;
    for (k = 0; k < 14; k++) { var an = rand() * 6.2832, rr = s * (1 + rand()), x = px[p] + Math.cos(an) * rr, y = py[p] + Math.sin(an) * rr;
      if (free(x, y)) { add(x, y); hit = true; break; } }
    if (!hit) { act[ai] = act[act.length - 1]; act.pop(); } }
  N = px.length; X = new Float32Array(px); Y = new Float32Array(py);
  var ea = [], eb = [], R = 3, lim = 4.4 * s2;
  for (i = 0; i < N; i++) { var gx = X[i] / cell | 0, gy = Y[i] / cell | 0;
    for (var b = Math.max(0, gy - R); b <= Math.min(gh - 1, gy + R); b++) for (var a = Math.max(0, gx - R); a <= Math.min(gw - 1, gx + R); a++) {
      j = grid[b * gw + a]; if (j <= i) continue;
      var dx = X[j] - X[i], dy = Y[j] - Y[i], d2 = dx * dx + dy * dy; if (d2 > lim) continue;
      var mx = (X[i] + X[j]) / 2, my = (Y[i] + Y[j]) / 2, r2 = d2 / 4 * 0.98, ok = !blocked(mx, my), cx = mx / cell | 0, cy = my / cell | 0;
      for (var d = Math.max(0, cy - 2); ok && d <= Math.min(gh - 1, cy + 2); d++) for (var c = Math.max(0, cx - 2); c <= Math.min(gw - 1, cx + 2); c++) {
        k = grid[d * gw + c]; if (k < 0 || k === i || k === j) continue;
        var ex = X[k] - mx, ey = Y[k] - my; if (ex * ex + ey * ey < r2) { ok = false; break; } }
      if (ok) { ea.push(i); eb.push(j); } } }
  E = ea.length; EA = new Int32Array(ea); EB = new Int32Array(eb); EL = new Float32Array(E);
  adj0 = new Int32Array(N + 1);
  for (i = 0; i < E; i++) { EL[i] = Math.hypot(X[EA[i]] - X[EB[i]], Y[EA[i]] - Y[EB[i]]); adj0[EA[i] + 1]++; adj0[EB[i] + 1]++; }
  for (i = 0; i < N; i++) adj0[i + 1] += adj0[i];
  adjN = new Int32Array(2 * E); adjE = new Int32Array(2 * E); var fill = adj0.slice(0, N);
  for (i = 0; i < E; i++) { adjN[fill[EA[i]]] = EB[i]; adjE[fill[EA[i]]++] = i; adjN[fill[EB[i]]] = EA[i]; adjE[fill[EB[i]]++] = i; }
  RX = new Float32Array(X); RY = new Float32Array(Y);
  born = new Float32Array(N).fill(-1); fresh = new Float32Array(N).fill(-99); deg = new Int16Array(N); gc = new Float32Array(N); tmin = new Float32Array(N);
  inF = new Uint8Array(N); foodAt = new Int16Array(N).fill(-1); cost = new Float32Array(N); dist0 = new Float32Array(N);
  D = new Float32Array(E); eOn = new Uint8Array(E); eBorn = new Float32Array(E); ePos = new Int32Array(E); nPos = new Int32Array(N);
  actE = new Int32Array(E); actN = new Int32Array(N); fr = new Int32Array(N); fv = new Float32Array(N); nAE = nAN = nFr = 0;
  Bv = new Float64Array(N); Rv = new Float64Array(N); Zv = new Float64Array(N); Pd = new Float64Array(N); Ap = new Float64Array(N); DG = new Float64Array(N); G = new Float64Array(E);
  sx = new Float32Array(N); sy = new Float32Array(N); sw = new Float32Array(N); PK = [];
  /* the going is easier in some places than others, which is what gives the front its lobes */
  var ox = rand() * 99, oy = rand() * 99, lat = {};
  function lv(a, b) { var key = a + "," + b; return key in lat ? lat[key] : (lat[key] = rand()); }
  function noise(x, y) { var xi = Math.floor(x), yi = Math.floor(y), u = x - xi, v = y - yi; u = u * u * (3 - 2 * u); v = v * v * (3 - 2 * v);
    return (lv(xi, yi) * (1 - u) + lv(xi + 1, yi) * u) * (1 - v) + (lv(xi, yi + 1) * (1 - u) + lv(xi + 1, yi + 1) * u) * v; }
  var f0 = foods[0];
  vary = new Float32Array(N); ELF = new Float32Array(E);
  for (i = 0; i < N; i++) { var c = noise(X[i] / 120 + ox, Y[i] / 120 + oy); cost[i] = 0.55 + 1.7 * c * c + 0.3 * rand(); vary[i] = 0.8 + 0.4 * rand(); dist0[i] = Math.hypot(X[i] - f0.x, Y[i] - f0.y); }
  /* and tubes are cheaper to keep in some places, so the routes between oats wander instead of running ruler-straight */
  for (i = 0; i < E; i++) ELF[i] = EL[i] * (0.5 + 1.6 * noise((X[EA[i]] + X[EB[i]]) / 150 + oy, (Y[EA[i]] + Y[EB[i]]) / 150 + ox)) / P.s;
  foods.forEach(function (f, q) { foodAt[f.node] = q; });
}

/* ---------- growing ---------- */
function edgeOn(e) { eOn[e] = 1; D[e] = P.D0; eBorn[e] = T; ePos[e] = nAE; actE[nAE++] = e; deg[EA[e]]++; deg[EB[e]]++; }
function edgeOff(e) { eOn[e] = 0; D[e] = 0; var p = ePos[e], l = actE[--nAE]; actE[p] = l; ePos[l] = p; deg[EA[e]]--; deg[EB[e]]--; }
function uncover(v) { born[v] = -1; var p = nPos[v], l = actN[--nAN]; actN[p] = l; nPos[l] = p; RX[v] = X[v]; RY[v] = Y[v];
  for (var k = 0; k < PK.length; k++) if (PK[k]) PK[k][v] = 0; }
function cover(v) {
  born[v] = T; fresh[v] = T; nPos[v] = nAN; actN[nAN++] = v;
  for (var j = adj0[v]; j < adj0[v + 1]; j++) { var u = adjN[j], e = adjE[j];
    if (born[u] >= 0) { if (!eOn[e]) edgeOn(e); }
    else { var g = gc[v] + EL[e] * cost[u], tm = T + EL[e] / (P.v * P.vmax * (seeking ? 1 + Math.max(0, T - lastFind - 0.9) : lureT ? 1.9 : 1));
      if (!inF[u]) { inF[u] = 1; fr[nFr++] = u; gc[u] = g; tmin[u] = tm; } else if (g < gc[u]) { gc[u] = g; if (tm < tmin[u]) tmin[u] = tm; } } }
  var q = foodAt[v]; if (q >= 0 && !foods[q].found) { foods[q].found = true; foods[q].at = T; lastFind = T; retarget(); if (opts.onFound) opts.onFound(q, foods[q]); }
}
/* start a fresh search from everywhere the mold is now */
function reseed() {
  var i, j; for (i = 0; i < nFr; i++) inF[fr[i]] = 0; nFr = 0;
  for (i = 0; i < nAN; i++) gc[actN[i]] = 0;
  for (i = 0; i < nAN; i++) { var v = actN[i]; for (j = adj0[v]; j < adj0[v + 1]; j++) { var u = adjN[j]; if (born[u] >= 0) continue;
    var g = EL[adjE[j]] * cost[u]; if (!inF[u]) { inF[u] = 1; fr[nFr++] = u; gc[u] = g; tmin[u] = T; } else if (g < gc[u]) gc[u] = g; } }
  F = -1e9;
}
function retarget() {
  targets = []; var was = seeking;
  foods.forEach(function (f) { if (!f.found && !f.gone && T - f.since < 30) targets.push({ x: f.x, y: f.y, rho: 0, far: P.sense }); });
  seeking = targets.length > 0; if (seeking && !was) lastFind = T;
  if (lureT) targets.push(lureT);
  if (wander) targets.push(wander);
}
var reach = 1, seeking = true;   // how much farther than usual it can smell: grows while a search drags on
function hOf(v) { var h = 1e9, x = X[v], y = Y[v];
  for (var i = 0; i < targets.length; i++) { var t = targets[i], d = Math.hypot(x - t.x, y - t.y) - t.rho, far = t.far * reach; if (d < 0) d = 0; if (d > far) d = far; if (d < h) h = d; }
  return h; }
function nearest(x, y, want) {   // the closest mesh point to (x, y) that passes want(), looking a few cells around
  var gx = x / cell | 0, gy = y / cell | 0, best = -1, bd = 1e9;
  for (var b = Math.max(0, gy - 4); b <= Math.min(gh - 1, gy + 4); b++) for (var a = Math.max(0, gx - 4); a <= Math.min(gw - 1, gx + 4); a++) {
    var q = grid[b * gw + a]; if (q < 0 || (want && !want(q))) continue; var d = Math.hypot(X[q] - x, Y[q] - y); if (d < bd) { bd = d; best = q; } }
  return best; }
function reached(t) { var q = nearest(t.x, t.y, function (v) { return born[v] >= 0; }); return q >= 0 && Math.hypot(X[q] - t.x, Y[q] - t.y) < Math.max(t.rho, P.s * 1.3); }

function grow() {
  var i, v, hungry = false, nFresh = 0;
  if (T < P.delay) return;
  for (i = 0; i < targets.length; i++) { var t = targets[i]; if (t.kind) { t.ok = reached(t); if (!t.ok) hungry = true; } else hungry = true; }
  /* whatever sits under the lure keeps feeding, so the tube leading to it stays open */
  for (i = 0; i < targets.length; i++) { var t2 = targets[i]; if (!t2.kind || !t2.ok) continue;
    var gx = t2.x / cell | 0, gy = t2.y / cell | 0, R = Math.ceil(t2.rho / cell) + 1;
    for (var b = Math.max(0, gy - R); b <= Math.min(gh - 1, gy + R); b++) for (var a = Math.max(0, gx - R); a <= Math.min(gw - 1, gx + R); a++) {
      v = grid[b * gw + a]; if (v >= 0 && born[v] >= 0 && Math.hypot(X[v] - t2.x, Y[v] - t2.y) < t2.rho * 1.2) fresh[v] = T; } }
  if (!hungry || !nFr) return;
  var hurry = seeking ? 1 + Math.max(0, T - lastFind - 0.9) : 1;   // the longer since it last found an oat, the faster and farther it searches
  reach = Math.min(3, 1 + 0.5 * (hurry - 1));
  var fmin = 1e9; for (i = 0; i < nFr; i++) { v = fr[i]; var f = gc[v] + P.w * hOf(v); fv[v] = f; if (f < fmin) fmin = f; }
  for (i = 0; i < nAN; i++) if (T - fresh[actN[i]] < P.tSheet) nFresh++;
  var crowd = Math.max(0.4, Math.min(1, 1.8 - nFresh / (P.budget * N)));
  var beat = 1 + P.pulseA * Math.sin(T * 6.2832 / P.pulse);
  if (lureT && !seeking) hurry = 1.9;   // it comes to a lure faster than it wanders
  F += P.v * beat * crowd * hurry * DT; if (F < fmin) F = fmin; if (F > fmin + P.slack) F = fmin + P.slack;
  var n0 = nFr, nc = 0; for (i = 0; i < n0; i++) { v = fr[i]; if (fv[v] <= F && T >= tmin[v]) { cover(v); nc++; } }
  dbg = { crowd: +crowd.toFixed(2), hurry: +hurry.toFixed(2), F: F | 0, fmin: fmin | 0, nFresh: nFresh, cov: nc, tg: targets.length };
  var j = 0; for (i = 0; i < nFr; i++) { v = fr[i]; if (born[v] < 0) fr[j++] = v; else inF[v] = 0; } nFr = j;
}

/* ---------- flow ---------- */
/* Solve Kirchhoff's laws for the pressures x given what flows in and out at each point (Bv), by conjugate gradients,
   starting from last step's answer: the network changes slowly, so a few rounds are enough. */
function solve(x, maxIt) {
  var i, v, e, a, b, d, eps = 1e-7, rz = 0, rr = 0;
  for (i = 0; i < nAN; i++) { v = actN[i]; Ap[v] = eps * x[v]; }
  for (i = 0; i < nAE; i++) { e = actE[i]; a = EA[e]; b = EB[e]; d = G[e] * (x[a] - x[b]); Ap[a] += d; Ap[b] -= d; }
  for (i = 0; i < nAN; i++) { v = actN[i]; var r = Bv[v] - Ap[v]; Rv[v] = r; var z = r / DG[v]; Pd[v] = z; rz += r * z; rr += r * r; }
  for (var it = 0; it < maxIt && rr > 1e-11; it++) {
    var pAp = 0;
    for (i = 0; i < nAN; i++) { v = actN[i]; Ap[v] = eps * Pd[v]; }
    for (i = 0; i < nAE; i++) { e = actE[i]; a = EA[e]; b = EB[e]; d = G[e] * (Pd[a] - Pd[b]); Ap[a] += d; Ap[b] -= d; }
    for (i = 0; i < nAN; i++) { v = actN[i]; pAp += Pd[v] * Ap[v]; }
    if (!(pAp > 0)) break;
    var al = rz / pAp, rz2 = 0; rr = 0;
    for (i = 0; i < nAN; i++) { v = actN[i]; x[v] += al * Pd[v]; var r2 = Rv[v] - al * Ap[v]; Rv[v] = r2; var z2 = r2 / DG[v]; Zv[v] = z2; rz2 += r2 * z2; rr += r2 * r2; }
    var be = rz2 / rz; rz = rz2;
    for (i = 0; i < nAN; i++) { v = actN[i]; Pd[v] = Zv[v] + be * Pd[v]; }
  }
  return rr;
}
var flows = [], resid = 0, held = false, rs = [];   // the flow patterns in play this step: [pressures, weight]
function flow() {
  var i, v, e, k, sInv = 1 / P.s;
  for (i = 0; i < nAN; i++) DG[actN[i]] = 1e-7;
  for (i = 0; i < nAE; i++) { e = actE[i]; var g = D[e] / ELF[e]; G[e] = g; DG[EA[e]] += g; DG[EB[e]] += g; }
  flows.length = 0; resid = 0;
  function pk(k) { return PK[k] || (PK[k] = new Float64Array(N)); }
  /* 1. from the first oat to wherever the mold is growing or being fed */
  var sum = 0; for (i = 0; i < nAN; i++) { v = actN[i]; var a = 1 - (T - fresh[v]) / P.tSink; Bv[v] = a > 0 ? -a : 0; if (a > 0) sum += a; }
  var root = foods[0].node;
  if (sum > 0.5 && born[root] >= 0) { for (i = 0; i < nAN; i++) Bv[actN[i]] /= sum; Bv[root] += 1; resid += rs[0] = solve(pk(0), rs[0] > 1e-4 ? 30 : 8); flows.push([PK[0], Math.min(1, sum / 5)]); }
  /* 2. between the oats it has found: each in turn feeds all the others */
  var live = []; for (k = 0; k < foods.length; k++) if (foods[k].found && !foods[k].gone && deg[foods[k].node] > 0) live.push(k);
  if (live.length > 1) for (k = 0; k < live.length; k++) {
    for (i = 0; i < nAN; i++) Bv[actN[i]] = 0;
    for (var m = 0; m < live.length; m++) Bv[foods[live[m]].node] = m === k ? 1 : -1 / (live.length - 1);
    var hot = live[k] === surgeI && T - surgeT < 1.2 && surgeK > 0.5;
    var c = 1 + live[k]; resid += rs[c] = solve(pk(c), !(rs[c] < 1e-4) ? 30 : 6); flows.push([PK[1 + live[k]], hot ? 3 : P.wf]); }
}
function adapt() {
  var i, e, k, nf = flows.length, sInv = 1 / P.s, dead = [];
  for (i = 0; i < nAE; i++) { e = actE[i]; var a = EA[e], b = EB[e], S = 0;
    for (k = 0; k < nf; k++) { var q = Math.abs(G[e] * (flows[k][0][a] - flows[k][0][b])); q *= Math.cbrt(q); S += flows[k][1] * q / (1 + q / P.sat); }   // |Q|^(4/3), levelling off so one tube can't take everything
    var d = D[e], young = T - Math.max(born[a], born[b]) < P.tSheet;
    if (S > d) d += (S - d) * Math.min(1, P.rate * DT);
    else d += (S - d) * Math.min(1, ((deg[a] === 1 || deg[b] === 1) ? P.tip : P.wither) / (1 + P.hold * Math.pow(d, 0.75)) * DT);   // fine tubes go fast, thick ones slowly
    if (young && d < P.Dkill * 1.5) d = P.Dkill * 1.5; if (d > 3) d = 3; D[e] = d;
    if (d < P.Dkill && !young) dead.push(e); }
  for (i = 0; i < dead.length; i++) { e = dead[i]; edgeOff(e);
    for (k = 0; k < 2; k++) { var v = k ? EB[e] : EA[e]; if (deg[v] === 0 && born[v] >= 0) { var q2 = foodAt[v];
      if (q2 < 0) uncover(v); else if (foods[q2].found && T - foods[q2].at > 2) { foods[q2].found = false; foods[q2].since = T; lost = true; } } } }
}
var lost = false, lastFind = 0, dbg = null;
/* tubes are under tension: each point drifts toward the middle of its neighbours, so the paths pull straight */
function tauten() {
  var i, e, v, lim = P.s * 0.5;
  for (i = 0; i < nAN; i++) { v = actN[i]; sx[v] = sy[v] = sw[v] = 0; }
  for (i = 0; i < nAE; i++) { e = actE[i]; var a = EA[e], b = EB[e], w = Math.sqrt(D[e]) + 0.02; sx[a] += RX[b] * w; sy[a] += RY[b] * w; sw[a] += w; sx[b] += RX[a] * w; sy[b] += RY[a] * w; sw[b] += w; }
  for (i = 0; i < nAN; i++) { v = actN[i]; if (foodAt[v] >= 0 || sw[v] === 0 || T - born[v] < P.tSheet) continue;
    var k = P.taut * (deg[v] === 2 ? 1 : 0.45), x = RX[v] + (sx[v] / sw[v] - RX[v]) * k, y = RY[v] + (sy[v] / sw[v] - RY[v]) * k;
    var dx = x - X[v], dy = y - Y[v], d = Math.hypot(dx, dy); if (d > lim) { x = X[v] + dx / d * lim; y = Y[v] + dy / d * lim; }
    RX[v] = x; RY[v] = y; }
}

/* left alone, the mold now and then sends a feeler out to nowhere in particular */
function idle() {
  if (wander) { if (T > wander.until || (wander.ok && T > wander.hit + 1.2)) { wander = null; retarget(); nextWander = T + 1.5 + rand() * 3; } else if (wander.ok && !wander.hit) wander.hit = T; return; }
  if (calm || lureT || nAN < 4) return;
  if (targets.length) { nextWander = Math.max(nextWander, T + 1.2); return; }   // still looking for oats: that comes first
  if (T < nextWander) return;
  for (var tries = 0; tries < 12; tries++) { var v = actN[rand() * nAN | 0], an = rand() * 6.2832, r = P.sense * (0.4 + rand() * 0.5), x = RX[v] + Math.cos(an) * r, y = RY[v] + Math.sin(an) * r;
    if (blocked(x, y)) continue; wander = { kind: "wander", x: x, y: y, rho: P.s * 1.6, far: P.sense * 1.5, until: T + 5, hit: 0 }; retarget(); reseed(); return; }
  nextWander = T + 2;
}

function step() {
  T += DT;
  if (lureT && T > lureT.until) { lureT = null; retarget(); }
  idle();
  if (lost) { lost = false; retarget(); reseed(); }
  grow(); flow(); adapt(); tauten();
}

/* ---------- each frame ---------- */
function fillInst(t) {
  var need = (nAE + nAN + foods.length + 2) * 8; if (inst.length < need) inst = new Float32Array(need * 2);
  var n = 0, i, RM = P.rmax, w = 6.2832 / P.pulse, kl = 6.2832 / (P.sense * 2.2), br = calm ? 0 : P.breathe;
  for (i = 0; i < nAE; i++) { var e = actE[i], a = EA[e], b = EB[e], age = t - eBorn[e];
    var up = age < 0.3 ? age / 0.3 : 1; up = up * (2 - up);
    var dm = (dist0[a] + dist0[b]) * 0.5, r = RM * Math.pow(D[e], P.beta) * up;
    /* the whole body swells and sinks together, and smaller waves run out along the tubes as it pumps */
    r *= 1 + br * Math.sin(w * t - dm * kl) + (r > 1.5 ? br * P.bead * Math.sin(2.3 * w * t - dm * 0.066) : 0);
    var amp = r < 0.9 ? r * r / 0.81 : 1; if (r < 0.9) r = 0.9;
    var hgt = r / RM; if (hgt > 1) hgt = 1;
    var yng = 1 - age / (P.tSheet * 1.6); if (yng < 0) yng = 0;
    inst[n++] = RX[a]; inst[n++] = RY[a]; inst[n++] = RX[b]; inst[n++] = RY[b]; inst[n++] = r; inst[n++] = amp; inst[n++] = yng; inst[n++] = Math.pow(hgt, 0.75); }
  var sig = P.s * 0.74;
  for (i = 0; i < nAN; i++) { var v = actN[i], ag = (t - born[v]) / (P.tSheet * vary[v]); if (ag >= 1) continue;
    var u2 = (t - born[v]) / 0.28; u2 = u2 > 1 ? 1 : u2; u2 = u2 * (2 - u2);
    var o = (ag - 0.3) / 0.7; o = o < 0 ? 0 : o; o = o * o * (3 - 2 * o);
    var co = 0; for (var j = adj0[v]; j < adj0[v + 1] && co < 3; j++) { var u = adjN[j]; if (born[u] >= 0 && t - born[u] < P.tSheet * vary[u]) co++; }
    /* a point hanging by one thread is no sheet, and neither is one whose neighbours have all drained away */
    var A = u2 * (1 - o) * (deg[v] > 1 ? 1 : 0.5) * (0.25 + 0.25 * co) * (1 + br * 1.6 * Math.sin(w * t - dist0[v] * kl));
    inst[n++] = X[v]; inst[n++] = Y[v]; inst[n++] = X[v]; inst[n++] = Y[v]; inst[n++] = sig; inst[n++] = -A; inst[n++] = 0; inst[n++] = 0; }
  for (i = 0; i < foods.length; i++) { var f = foods[i]; if (!f.found || f.gone) continue;
    var g = Math.min(1, (t - f.at) / 0.5); g = g * (2 - g);
    var sg = i === surgeI ? surgeK * Math.max(0, 1 - (t - surgeT) / 1.2) : 0;
    var rb = RM * (f.extra ? 0.8 : 1.1) * (1 + 1.5 * sg) * g * (1 + br * 1.4 * Math.sin(w * t - dist0[f.node] * kl));
    inst[n++] = f.x; inst[n++] = f.y; inst[n++] = f.x; inst[n++] = f.y; inst[n++] = rb; inst[n++] = 1; inst[n++] = Math.max(0, 1 - (t - f.at) / 2); inst[n++] = 1; }
  return n / 8;
}
function c3(a) { return [a[0] / 255, a[1] / 255, a[2] / 255]; }
function mix3(a, b, k) { return [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k]; }
function draw(t, dt) {
  if (!fld) return;
  var n = fillInst(t);
  gl.disable(gl.DEPTH_TEST);
  // 1. the mold as it is now
  gl.bindFramebuffer(gl.FRAMEBUFFER, fld.fb); gl.viewport(0, 0, fld.w, fld.h); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT);
  gl.useProgram(pSeg.p); gl.uniform2f(pSeg.u.res, W, H); gl.bindVertexArray(vaoSeg);
  gl.bindBuffer(gl.ARRAY_BUFFER, bufInst); gl.bufferData(gl.ARRAY_BUFFER, inst.subarray(0, n * 8), gl.DYNAMIC_DRAW);
  gl.enable(gl.BLEND); gl.blendEquationSeparate(gl.MAX, gl.FUNC_ADD); gl.blendFunc(gl.ONE, gl.ONE);
  gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, n); gl.disable(gl.BLEND); gl.blendEquation(gl.FUNC_ADD);
  gl.bindVertexArray(vaoFull);
  // 2. the slime it leaves behind, fading slowly
  trailDt += dt; if (trailDt >= 0.03) {
    gl.bindFramebuffer(gl.FRAMEBUFFER, trl[1].fb); gl.viewport(0, 0, trl[1].w, trl[1].h); gl.useProgram(pTrail.p);
    gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, trl[0].t); gl.uniform1i(pTrail.u.prev, 0);
    gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, fld.t); gl.uniform1i(pTrail.u.fld, 1);
    gl.uniform2f(pTrail.u.px, 1 / trl[1].w, 1 / trl[1].h); gl.uniform2f(pTrail.u.keep, FLOAT ? Math.exp(-trailDt / 16) : 1, trailDt * (FLOAT ? 0.036 : 0.12));
    gl.drawArrays(gl.TRIANGLES, 0, 3); trl.reverse(); trailDt = 0; }
  // 3. to the screen
  gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, cv.width, cv.height); gl.useProgram(pShow.p);
  gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, fld.t); gl.uniform1i(pShow.u.fld, 0);
  gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, trl[0].t); gl.uniform1i(pShow.u.trl, 1);
  gl.uniform2f(pShow.u.px, 1 / cv.width, 1 / cv.height); gl.uniform1f(pShow.u.sf, SF); gl.uniform1f(pShow.u.night, nightNow);
  var d = PAL.day, m = PAL.night, k = nightNow;
  gl.uniform3fv(pShow.u.bg, mix3(c3(d.bg), c3(m.bg), k)); gl.uniform3fv(pShow.u.cYoung, mix3(c3(d.young), c3(m.young), k));
  gl.uniform3fv(pShow.u.cBody, mix3(c3(d.body), c3(m.body), k)); gl.uniform3fv(pShow.u.cDeep, mix3(c3(d.deep), c3(m.deep), k));
  gl.uniform3fv(pShow.u.cEdge, mix3(c3(d.edge), c3(m.edge), k)); gl.uniform3fv(pShow.u.cTrail, mix3(c3(d.trail), c3(m.trail), k));
  gl.drawArrays(gl.TRIANGLES, 0, 3); gl.bindVertexArray(null);
}
function resize(sf) { SF = sf; cv.width = Math.round(W * SF); cv.height = Math.round(H * SF);
  drop(fld); drop(trl[0]); drop(trl[1]); fld = target(cv.width, cv.height);
  trl = [target(cv.width >> 1, cv.height >> 1), target(cv.width >> 1, cv.height >> 1)]; }
var slow = 0, drops = 0;
function frame(now) {
  raf = 0; if (hidden || held || !opts) return;
  var raw = (now - last) / 1000, dt = Math.min(0.1, raw); last = now;
  /* a graphics chip that can't keep up gets a coarser picture rather than a stuttering one */
  if (raw > 0.03 && raw < 0.25) { if (++slow > 45 && drops < 2 && SF > 0.7) { drops++; slow = 0; resize(SF * 0.72); } } else if (slow > 0) slow--;
  if (nightNow !== nightTo) { var s = dt / 0.5; nightNow = Math.abs(nightTo - nightNow) <= s ? nightTo : nightNow + (nightTo > nightNow ? s : -s); }
  if (!calm) { acc += dt; var n = 0; while (acc >= DT && n++ < 4) { step(); acc -= DT; } if (acc > DT) acc = 0; }
  draw(T + (calm ? 0 : acc), dt);
  if (!calm || nightNow !== nightTo) raf = requestAnimationFrame(frame);
}
function kick() { if (!raf && !hidden && opts) { last = performance.now(); raf = requestAnimationFrame(frame); } }
document.addEventListener("visibilitychange", function () { hidden = document.hidden; kick(); });

/* ---------- the outside ---------- */
var api = {
  /* opts: { w, h, foods: [[x, y], ...] (the first is where the mold starts), wall(x, y): true where it must not go,
     margin, calm, seed, onFound(i) } */
  start: function (o) {
    opts = o; W = o.w; H = o.h; calm = !!o.calm; rand = mulberry(o.seed == null ? Math.random() * 1e9 : o.seed);
    var area = Math.sqrt(W * H);
    P.s = SET.s || Math.max(10, Math.min(17, area / 88));
    P.rmax = SET.rmax || Math.max(4.8, Math.min(7.5, P.s * 0.52));
    P.sense = SET.sense || Math.max(150, area * 0.3); P.v = SET.v || area * 0.21;
    resize(Math.min(window.devicePixelRatio || 1, 2, Math.sqrt(2600000 / (W * H)))); slow = 0; drops = 0;
    foods = o.foods.map(function (f) { return { x: f[0], y: f[1], found: false, since: 0, at: 0 }; });
    build();
    T = 0; acc = 0; F = -1e9; lastFind = 0; lureT = null; wander = null; nextWander = 0; trailDt = 0; surgeI = -1; lost = false;
    /* the inoculum: a blob on the first oat */
    var root = foods[0].node; gc[root] = 0; cover(root);
    for (var ring = 0; ring < 2; ring++) { var fr0 = Array.prototype.slice.call(fr, 0, nFr); fr0.forEach(function (v) { if (born[v] < 0) cover(v); }); }
    var j = 0; for (var i = 0; i < nFr; i++) if (born[fr[i]] < 0) fr[j++] = fr[i]; else inF[fr[i]] = 0; nFr = j;
    retarget();
    if (calm) { for (var s = 0; s < 40 * 14; s++) step(); }
    kick();
  },
  lure: function (x, y) { if (!opts || calm) return;
    var fresh_ = !lureT || Math.hypot(x - lureT.sx, y - lureT.sy) > P.s * 4;
    if (!lureT) lureT = { kind: "lure", rho: P.s * 2.1, far: 1e5, sx: x, sy: y };
    lureT.x = x; lureT.y = y; lureT.until = T + 2.2; if (wander) wander = null;
    retarget(); if (fresh_) { lureT.sx = x; lureT.sy = y; if (foods.every(function (f) { return f.found || f.gone; })) reseed(); } },
  unlure: function () { if (lureT) { lureT = null; retarget(); } },
  /* drop an oat; returns its index, or -1 if it landed where the mold can't go */
  feed: function (x, y) { if (!opts || calm) return -1;
    var v = nearest(x, y, function (q) { return foodAt[q] < 0; }); if (v < 0 || Math.hypot(X[v] - x, Y[v] - y) > P.s * 2.5) return -1;
    var q = foods.length; foods.push({ x: X[v], y: Y[v], node: v, found: false, since: T, at: 0, extra: true }); foodAt[v] = q;
    if (born[v] >= 0) { foods[q].found = true; foods[q].at = T; }
    retarget(); reseed(); return q; },
  unfeed: function (q) { var f = foods[q]; if (f && !f.gone) { f.gone = true; foodAt[f.node] = -1; retarget(); } },
  foodXY: function (q) { return [foods[q].x, foods[q].y]; },
  /* the mold swells over oat i: a little (strength near 0.3) or a lot (1) */
  surge: function (i, strength) { if (i === surgeI && T - surgeT < 0.4) return; surgeI = i; surgeT = T; surgeK = strength == null ? 1 : strength; },
  night: function (on, now) { nightTo = on ? 1 : 0; if (now) nightNow = nightTo; kick(); },
  /* for testing: run the clock forward by hand */
  run: function (sec) { held = true; var n = Math.round(sec / DT); for (var i = 0; i < n; i++) { step(); if (i % 4 === 3 && i < n - 1) draw(T, DT * 4); } nightNow = nightTo; draw(T, DT * (n % 4 || 4)); return api.stats(); },
  stats: function () { return { t: +T.toFixed(2), nodes: N, edges: E, liveNodes: nAN, liveEdges: nAE, front: nFr, flows: flows.length, resid: resid,
    dbg: dbg, found: foods.map(function (f) { return f.found ? +f.at.toFixed(2) : -1; }), s: P.s, v: P.v, sf: SF, float: FLOAT }; },
  P: P
};
return api;
};
