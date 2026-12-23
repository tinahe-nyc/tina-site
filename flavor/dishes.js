/* The drawn dishes in the kitchen log. FOOD.dish(name) gives one, seen from above unless noted; box is 128 wide, centred on 0,0.
   One drawing does both looks: painted, or a pencil sketch for dishes not cooked yet (the page's styles do that).
   A dish without a drawing here shows as an empty plate.
   Classes: f = filled shape, l = line, x = shine and specks (left out of the sketch). */
var FOOD = (function () {
  var C = function (x, y, r, c) { return '<circle class="f" cx="' + x + '" cy="' + y + '" r="' + r + '" fill="' + c + '"/>'; };
  var E = function (x, y, a, b, c, rot) { return '<ellipse class="f" cx="' + x + '" cy="' + y + '" rx="' + a + '" ry="' + b + '" fill="' + c + '"' + (rot ? ' transform="rotate(' + rot + " " + x + " " + y + ')"' : "") + "/>"; };
  var P = function (d, c) { return '<path class="f" d="' + d + '" fill="' + c + '"/>'; };
  var L = function (d, c, w) { return '<path class="l" d="' + d + '" stroke="' + c + '" stroke-width="' + (w || 1.4) + '"/>'; };
  var X = function (d, c, w, o) { return '<path class="x" d="' + d + '" fill="none" stroke="' + (c || "#fff") + '" stroke-width="' + (w || 2) + '" stroke-linecap="round" opacity="' + (o || .6) + '"/>'; };
  var T = function (x, y, r, s, inner) { return '<g transform="translate(' + x + " " + y + ") rotate(" + (r || 0) + ") scale(" + (s || 1) + ')">' + inner + "</g>"; };
  var rng = function (n) { return function () { n = (n * 16807) % 2147483647; return n / 2147483647; }; };
  /* dots spread over a disc: specks of oil, seeds, crumbs */
  var dots = function (seed, n, rad, colors, size, cx, cy, sy) {
    var R = rng(seed * 7919 + 11), s = "";
    for (var i = 0; i < n; i++) {
      var a = R() * 6.283, d = Math.sqrt(R()) * rad;
      s += '<circle class="x" cx="' + ((cx || 0) + Math.cos(a) * d).toFixed(1) + '" cy="' + ((cy || 0) + Math.sin(a) * d * (sy || 1)).toFixed(1) + '" r="' + (size * (.6 + R() * .7)).toFixed(1) + '" fill="' + colors[i % colors.length] + '"/>';
    }
    return s;
  };
  var at = function (list, fn) { return list.map(function (p) { return T(p[0], p[1], p[2], p[3], fn(p)); }).join(""); };

  /* ---- pieces ---- */
  var tofu = function () { return P("M-7 -6h13l2 2v11l-2 1h-13l-2-2v-10z", "#F8EDD6") + L("M-9 3h15l2-4M6 3v5", "#D8BE94", 1.2); };
  var scal = function () { return C(0, 0, 3.4, "#5F9A3A") + C(0, 0, 1.5, "#DCEBB9"); };
  var leaf = function (c) { return P("M0 -11C8 -6 7 5 0 11C-7 5 -8 -6 0 -11Z", c || "#4C8A34") + L("M0 -8V13", "#9CC47A", 1.1); };
  var sprig = function () { return L("M0 10C0 2 0 -2 0 -6", "#4C8A34", 1.6) + P("M0 -13c4 0 5 4 2 6 5-2 8 2 5 5-3 3-6 0-7-2-1 2-4 5-7 2-3-3 0-7 5-5-3-2-2-6 2-6z", "#5C9B3E"); };
  var beef = function () { return P("M-9 -5C-5 -10 5 -9 9 -4C11 2 8 8 1 9C-7 9 -11 3 -9 -5Z", "#6E3A22") + L("M-5 -3c3-2 6-2 9 0M-5 2c4-1 7-1 10 1", "#4A2213", 1.2); };
  var carrot = function () { return C(0, 0, 5.6, "#EC8A34") + C(0, 0, 2.6, "#F6B05E"); };
  var mush = function () { return P("M-9 1C-10 -9 10 -9 9 1C8 4 4 3 3 2L3 8C2 10 -2 10 -3 8L-3 2C-4 3 -8 4 -9 1Z", "#D9B78C") + L("M-6 -1C-3 -4 3 -4 6 -1", "#8D6238", 1.1); };
  var drum = function (c, c2) {
    return P("M-2 13L-2 25C-7 25 -7 32 -2 31C0 34 5 33 4 30C9 30 8 24 4 24L4 13Z", "#F3E6CE") +
      P("M-5 17C-16 12 -17 -6 -8 -15C-1 -22 10 -20 13 -11C17 1 13 13 6 17C2 19 -2 19 -5 17Z", c) + X("M-9 -4C-8 -10 -3 -14 2 -14", c2 || "#fff", 2.4, .5);
  };
  var shrimp = function () { return P("M-8 7C-13 -4 -3 -13 6 -9C13 -5 12 4 7 9L3 6C6 2 5 -2 1 -2C-3 -2 -4 2 -2 6Z", "#F08E62") + L("M-9 -1L-3 0M-4 -8L-1 -2M5 -9L3 -2M11 -2L5 0", "#C4552E", 1.1); };
  var chick = function () { return P("M-5 -1C-5 -6 5 -7 6 -1C7 4 3 6 0 6C-4 6 -6 3 -5 -1Z", "#EFC67C") + L("M-1 -5c1 1 1 2 0 3", "#B98434", 1.1); };
  var chili = function () { return C(0, 0, 4, "#D8301C") + C(0, 0, 2, "#F6C9A0"); };
  var bean = function () { return P("M-5 0C-5 -5 5 -5 6 0C6 4 3 4 1 2C-1 4 -5 4 -5 0Z", "#5A2418"); };
  var roll = function (w) { return P("M" + -w + " -8H" + w + "C" + (w + 4) + " -4 " + (w + 4) + " 4 " + w + " 8H" + -w + "C" + (-w - 4) + " 4 " + (-w - 4) + " -4 " + -w + " -8Z", "#E2B26A") + L("M" + (w - 2) + " -7C" + (w + 2) + " -3 " + (w + 2) + " 3 " + (w - 2) + " 7", "#A8722E", 1.2); };
  var riceMound = function (r, seed) { return P("M" + -r + " 2C" + -r * 1.05 + " " + -r * .7 + " " + -r * .4 + " " + -r + " 2 " + -r * .96 + "C" + r * .7 + " " + -r + " " + r * 1.05 + " " + -r * .4 + " " + r + " 3C" + r * .9 + " " + r * .8 + " " + -r * .8 + " " + r * .9 + " " + -r + " 2Z", "#FFFBF0") + dots(seed, 16, r * .8, ["#E2D6BA"], 1.1); };

  /* ---- vessels ---- */
  var bowl = function (rim, inner, food, r) { r = r || 48; return C(0, 0, r, rim) + C(0, 0, r - 6, inner) + C(0, 0, r - 9, food) + X("M" + -(r - 14) + " -12A" + (r - 12) + " " + (r - 12) + " 0 0 1 -10 " + -(r - 15), "#fff", 2.6, .45); };
  var plate = function (c, c2) { return C(0, 0, 50, c || "#FBF7EE") + C(0, 0, 37, c2 || "#F0E8DA"); };
  var injera = function (seed) { return P("M-46 -6C-46 -30 -26 -48 0 -49C28 -49 49 -28 49 -2C50 26 28 48 0 48C-27 49 -47 24 -46 -6Z", "#E3C493") + dots(seed, 70, 44, ["#C29A5E", "#F2DDB6"], 1.3); };

  var DISH = {
    "mapo tofu": function () {
      return bowl("#F9F4EA", "#E7DCC9", "#B8260F", 47) + '<circle class="x" r="44.5" fill="none" stroke="#3B69A5" stroke-width="2.4"/>' + dots(3, 26, 34, ["#E8662C", "#7A1408", "#EE7A35"], 1.6) +
        at([[-20, -12, 12, 1.05], [-1, -21, -14, 1], [18, -11, 22, 1], [-12, 7, -8, 1.05], [9, 6, 8, 1.1], [-20, 22, 24, .85], [2, 25, -12, 1], [23, 17, -20, .9]], tofu) +
        at([[-9, -6, 0, 1], [8, -9, 0, 1], [-1, 14, 0, 1], [18, 5, 0, .9], [-26, 4, 0, .9], [12, 20, 0, 1], [-8, 30, 0, .8]], scal);
    },
    "fish-fragrant eggplant": function () {
      var egg = function () { return P("M-17 -5C-17 -8 15 -8 17 -4C18 0 17 5 14 6H-15C-18 5 -18 -2 -17 -5Z", "#6A3A6E") + P("M-15 1H15C15 4 14 5 13 6H-14C-16 5 -16 3 -15 1Z", "#D9A96C") + X("M-12 -4H6", "#fff", 1.8, .45); };
      return E(0, 0, 56, 41, "#FBF7EE") + E(0, 0, 44, 30, "#A63A1A") + dots(5, 20, 38, ["#E8662C", "#6A1408"], 1.5, 0, 0, .7) +
        at([[-17, -14, -14, 1], [14, -15, 10, 1], [-22, 2, 18, .95], [8, 0, -10, 1.1], [-8, 15, 6, 1], [22, 13, -22, .85]], egg) +
        at([[-4, -8, 0, 1], [24, -3, 0, 1], [-28, 13, 0, .9], [8, 12, 0, .9], [-12, -21, 0, .8]], scal) + at([[4, -21, 0, .9], [-14, 6, 0, .9], [30, 4, 0, .8]], chili);
    },
    "chana masala": function () {
      return P("M-46 -8C-60 -12 -60 12 -46 8Z", "#B87333") + P("M46 -8C60 -12 60 12 46 8Z", "#B87333") + bowl("#CF8A48", "#A85F2A", "#C46A1A", 46) + dots(8, 24, 32, ["#E8963A", "#8A3E0C"], 1.5) +
        at([[-20, -16, 0, 1], [-6, -23, 40, 1], [10, -18, 80, 1], [24, -9, 10, 1], [-26, 0, 60, 1], [-12, -5, 20, 1.1], [3, -5, 100, 1], [16, 3, 40, 1.1], [-18, 13, 90, 1], [-4, 11, 0, 1], [10, 17, 60, 1], [25, 13, 20, .95], [-8, 26, 30, 1], [5, 29, 80, .9]], chick) +
        at([[-1, -12, -20, .95], [14, -7, 50, .7], [-14, 5, 100, .7]], sprig);
    },
    "dal makhani": function () {
      return bowl("#5B4A42", "#3C2E28", "#7A3E1E", 47) + dots(9, 22, 34, ["#A85E2C", "#4C2210"], 1.6) +
        at([[-24, -14, 20, 1], [-27, 8, 70, 1], [23, 18, 10, 1], [28, -8, 100, 1], [-10, 29, 0, 1], [10, -29, 30, 1], [-12, -28, 90, .9], [12, 30, 60, .9]], bean) +
        L("M0 0C4 -5 10 0 6 6C0 13 -13 9 -13 -2C-13 -15 4 -20 15 -12C27 -2 22 17 7 22", "#FBEFD8", 4) + P("M-6 -5L4 -8L8 1L-2 5Z", "#F9D877") + at([[18, 14, 40, .8]], sprig);
    },
    "misir wat": function () {
      return injera(4) + P("M-28 -8C-28 -24 -10 -30 4 -27C20 -25 27 -12 24 0C22 14 6 19 -8 17C-22 15 -29 6 -28 -8Z", "#B23A12") + dots(12, 46, 20, ["#E27A35", "#8A220A", "#D65A20"], 1.9, -2, -5, .85) +
        P("M16 18C22 10 36 12 37 22C38 31 24 37 17 31C12 27 13 22 16 18Z", "#5C8A3A") + L("M19 22c4-3 9-3 13 0M20 28c4-2 8-2 11 0", "#3B6224", 1.3) +
        T(-20, 32, 20, .95, roll(14)) + T(-30, 22, 28, .8, roll(12)) + X("M-20 -14C-16 -21 -8 -23 -2 -22", "#fff", 2.2, .4);
    },
    "doro wat": function () {
      return injera(6) + P("M-32 -4C-34 -24 -10 -35 8 -31C28 -28 36 -10 31 6C27 23 8 29 -8 27C-24 25 -31 13 -32 -4Z", "#8A2410") + dots(14, 28, 26, ["#C84A20", "#5A1206"], 1.6) +
        T(-10, -3, -34, .92, drum("#B24A20")) + T(15, 7, 18, 1, E(0, 0, 11, 14, "#FFF8E8") + X("M-5 -5C-4 -9 0 -10 2 -10", "#fff", 2, .9) + L("M-7 7C-3 11 4 11 8 6", "#E0B48A", 1.3)) + at([[22, -15, 30, .9], [-24, 17, 100, .7]], sprig);
    },
    "beef bourguignon": function () {
      return P("M-47 -11C-62 -14 -62 14 -47 11Z", "#2F5672") + P("M47 -11C62 -14 62 14 47 11Z", "#2F5672") + bowl("#3F6E8E", "#EFE4CF", "#5E1A17", 48) + dots(15, 18, 34, ["#8A3222", "#3A0C0A"], 1.6) +
        at([[-19, -15, 10, 1.05], [5, -21, 60, 1], [22, -1, -20, 1.05], [-6, 5, 30, 1.1], [13, 21, 80, 1], [-23, 14, -30, .95]], beef) +
        at([[-7, -11, 0, .95], [13, -7, 0, .9], [-27, -1, 0, .85], [2, 19, 0, .95], [27, 14, 0, .8]], carrot) + at([[19, -18, 20, .75], [-10, 25, -30, .75], [5, 7, 70, .65]], mush) +
        L("M-4 -30C0 -20 -2 -8 6 0M-3 -22l-5-2M-1 -15l5-3M0 -8l-5-1", "#6E9A48", 1.8);
    },
    "coq au vin": function () {
      return P("M30 26L52 50C56 54 60 48 57 45L36 20Z", "#3A3230") + C(-4, -4, 46, "#4A403C") + C(-4, -4, 40, "#2E2624") + C(-4, -4, 38, "#6B2230") + dots(17, 18, 32, ["#9A3A44", "#3E0E16"], 1.6, -4, -4) +
        T(-17, -7, 28, .9, drum("#B8683A")) + T(12, -9, -36, .9, drum("#AE5E32")) + at([[-3, -29, 10, .8], [-1, 22, -20, .85], [22, 13, 40, .75], [-30, 15, 60, .7]], mush) +
        at([[6, 13, 0, 1], [-12, 27, 0, .9], [-28, -23, 0, .9]], function () { return C(0, 0, 4.6, "#F3E4D2") + L("M-2 -2c1-1 3-1 4 0", "#C9A98C", 1); }) + at([[1, -4, 20, .8]], sprig);
    },
    "red curry": function () {
      var strip = function () { return P("M-11 -3C-5 -7 6 -7 11 -2C12 1 11 3 9 3C4 -1 -4 -1 -9 3C-12 2 -13 -1 -11 -3Z", "#E23A22"); };
      return bowl("#C3D5BC", "#A9BFA2", "#D9572A", 47) + dots(19, 24, 34, ["#F09A5A", "#A82C10"], 1.7) + L("M-28 -10C-16 -20 -6 0 6 -8C16 -14 22 -4 28 -10", "#FBEBCB", 3.4) +
        at([[-15, 12, 20, 1], [15, 8, -30, 1], [-6, -25, 10, .9]], strip) + at([[1, 21, 40, .9], [22, -20, 100, .8], [-24, 0, 70, .8]], function () { return P("M-11 -4H10L11 4H-10Z", "#F4DE9A") + L("M-6 -4L-5 4M0 -4L1 4M6 -4L7 4", "#C9A552", 1.1); }) +
        at([[-4, 2, 35, 1.05], [6, 6, 85, .95], [-3, 12, 130, .85]], function () { return leaf("#3E7A2A"); });
    },
    "panang curry": function () {
      return plate("#E9DCC4", "#DCCBAC") + P("M-34 4C-32 -12 -12 -20 4 -16C24 -14 36 -2 33 12C29 29 8 35 -8 32C-24 30 -36 20 -34 4Z", "#B9521F") + dots(21, 22, 26, ["#E08A48", "#8A3410"], 1.6, 0, 9, .75) +
        T(-4, -17, 0, 1, riceMound(19, 22)) + at([[-14, 17, 10, .85], [7, 14, 60, .9], [20, 9, -20, .8], [0, 26, 100, .7]], function () { return P("M-9 -4C-4 -9 6 -8 9 -3C10 3 6 7 0 7C-7 7 -10 2 -9 -4Z", "#E6C39A") + L("M-4 -2c3-1 5-1 7 0", "#B28452", 1.1); }) +
        L("M-20 9l10 6M-3 8l9 7M12 20l10-4M-12 25l10-2", "#3E7A2A", 2) + at([[25, 19, 0, .9], [-24, 14, 0, .9]], chili);
    },
    "mole": function () {
      return plate("#D77A4A", "#C5673A") + P("M-30 -6C-28 -26 -4 -34 14 -27C32 -20 34 4 22 18C8 31 -14 28 -24 16C-30 9 -31 2 -30 -6Z", "#3E1710") + T(-3, -7, -42, 1.12, drum("#7E3A20")) + dots(23, 30, 19, ["#F4E3BE"], 1.3, -4, -7) +
        T(24, 20, -36, 1, P("M-17 7C-17 -8 -6 -14 2 -14C12 -14 19 -5 18 7Z", "#F1D08C") + L("M-12 5C-11 -4 -4 -9 2 -9", "#C2934A", 1.3) + X("M-4 -3h1M4 -6h1M8 0h1", "#B4823C", 2.4, .8)) + at([[-26, 22, -20, .9]], sprig);
    },
    "enchiladas": function () {
      return P("M-54 -33C-54 -37 -52 -38 -48 -38H48C52 -38 54 -37 54 -33V33C54 37 52 38 48 38H-48C-52 38 -54 37 -54 33Z", "#4F7F86") + P("M-46 -31H46V31H-46Z", "#A8321A") +
        at([[-32, 0, 90, 1.18], [-10.5, 0, 90, 1.18], [11, 0, 90, 1.18], [32.5, 0, 90, 1.18]], function () { return roll(20); }) +
        P("M-46 -11C-36 -18 -27 -7 -16 -13C-4 -19 4 -8 15 -13C26 -18 36 -9 46 -13V11C36 17 27 8 16 13C4 18 -5 7 -16 12C-28 17 -36 7 -46 12Z", "#C2401F") +
        dots(25, 40, 40, ["#FFF6DF", "#FBE6B4"], 2, 0, 0, .28) + at([[-26, -2, 20, .8], [4, 2, 70, .8], [31, -1, 110, .8]], sprig);
    },
    "birria": function () {
      var taco = function () { return P("M-24 9C-25 -11 -11 -20 1 -20C15 -20 26 -9 24 9Z", "#E59A44") + P("M-24 9C-20 3 -16 8 -11 4C-6 9 -1 3 4 7C9 3 14 8 18 4C21 6 23 7 24 9C18 13 -18 13 -24 9Z", "#7A2E18") + X("M-14 -6h1M-5 -12h1M5 -8h1M12 -2h1M-3 -3h1", "#B4541E", 3, .8) + L("M-15 6l4 2M-2 6l4 1M10 6l4 1", "#F6EBD8", 1.8); };
      return E(0, 0, 57, 45, "#FBF7EE") + E(0, 0, 45, 33, "#F0E8DA") + T(-18, -8, -14, .98, taco()) + T(-10, 18, -6, .98, taco()) +
        T(29, -8, 0, 1, C(0, 0, 18, "#E9DCC4") + C(0, 0, 14, "#A8321A") + dots(27, 9, 10, ["#F08A3C"], 1.7) + at([[-3, 1, 30, .65]], sprig)) + T(27, 21, 20, 1, P("M-10 -3C-6 7 6 7 10 -3Z", "#8FBF45") + P("M-7 -3C-4 4 4 4 7 -3Z", "#DDEBA4") + L("M0 -3V2M-4 -3l2 4M4 -3l-2 4", "#8FBF45", 1));
    },
    "tagine": function () { /* seen from the side: the cone lid is the point */
      return L("M-12 -52c-4-5 4-7 0-12M12 -52c-4-5 4-7 0-12", "#A58C74", 2) + P("M-6 -42C-9 -49 9 -49 6 -42L7 -35H-7Z", "#B9561E") +
        P("M-7 -35H7C10 -14 24 8 42 20H-42C-24 8 -10 -14 -7 -35Z", "#D2712C") + P("M-50 20H50C49 34 36 42 22 43H-22C-36 42 -49 34 -50 20Z", "#B9561E") + P("M-52 17H52V23H-52Z", "#E08A44") +
        L("M-14 -16C-5 -12 5 -12 14 -16M-24 0C-9 6 9 6 24 0", "#F6E2B8", 2.4) + L("M-19 -7l5 3 5-3 5 4 4-4 4 4 5-4 5 3 5-3", "#2F6E7E", 2.2) + L("M-30 32l6 4 6-4 6 4 6-4 6 4 6-4 6 4 6-4 6 4 6-4", "#F6E2B8", 2.2) + X("M-11 -26C-13 -16 -20 -4 -28 4", "#fff", 3, .35);
    },
    "gumbo": function () {
      var okra = function () { return P("M0 -6L5 -3L5 3L0 6L-5 3L-5 -3Z", "#7FA544") + C(0, 0, 2.6, "#E4EBB8"); };
      var sausage = function () { return E(0, 0, 8, 6, "#A8402A") + E(0, 0, 5.6, 3.8, "#CC6C4C") + X("M-2 0h.5M2 -1h.5", "#F2D0B8", 1.8, .9); };
      return bowl("#F6EFE0", "#E3D6BD", "#6B3A18", 48) + dots(29, 22, 35, ["#9A5C28", "#40200C"], 1.6) + T(0, -2, 0, 1, riceMound(15, 30)) +
        at([[-25, -13, 20, 1], [22, 16, -20, 1], [-13, 25, 10, .95], [15, -26, 30, .9]], sausage) + at([[27, -9, 0, 1], [-28, 9, 90, .95], [6, 27, 200, .95]], shrimp) +
        at([[-7, -27, 0, .95], [15, 5, 20, .85], [-17, 5, 0, .85], [24, 3, 10, .7]], okra) + at([[-1, -6, 0, .8], [5, 0, 0, .7], [-5, 2, 0, .7]], scal);
    },
    "étouffée": function () {
      return plate("#FBF7EE", "#EADFC9") + P("M-35 2C-36 -20 -16 -35 4 -34C25 -33 37 -14 34 6C31 25 12 35 -6 33C-24 31 -34 20 -35 2Z", "#C9702C") + dots(31, 22, 30, ["#E9A052", "#8E4414"], 1.6) +
        T(2, -1, 0, 1, riceMound(17, 32)) + at([[-23, -13, -20, 1.05], [21, -16, 60, 1], [24, 12, 130, 1], [-3, 24, 210, 1], [-25, 11, 280, .95]], shrimp) +
        at([[-5, -25, 0, .9], [11, 20, 0, .9], [-15, 21, 0, .8], [28, -3, 0, .8], [3, -4, 0, .8]], scal);
    }
  };

  var wrap = function (box, s, cls) { return '<svg class="food ' + cls + '" viewBox="' + box + '" aria-hidden="true"><g>' + s + "</g></svg>"; };
  return {
    dish: function (n) { var d = DISH[n.toLowerCase()]; if (!d) console.warn("No drawing for", n); return wrap("-64 -64 128 128", d ? d() : C(0, 0, 48, "#F7F2EA") + C(0, 0, 36, "#ECE4D7"), "is-dish"); }
  };
})();
