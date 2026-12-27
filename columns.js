/* Packs tiles of different heights into columns, for the Viz and Resources pages.
   Each tile, in order, goes to the shortest column, so the newest stay near the top.
   Opening a tile only pushes down the tiles below it in the same column.
   items: [{ el: element, ratio: picture height / width }] */
function packColumns(grid, items) {
  var MIN = 260, count = 0;
  function pack() {
    var gap = parseFloat(getComputedStyle(grid).columnGap) || 0;
    var n = Math.max(1, Math.floor((grid.clientWidth + gap) / (MIN + gap)));
    if (n === count) return;
    count = n;
    var width = (grid.clientWidth - gap * (n - 1)) / n, cols = [];
    for (var i = 0; i < n; i++) {
      cols.push({ el: document.createElement("div"), h: 0 });
      cols[i].el.className = "col";
    }
    items.forEach(function (t) {
      var c = cols.reduce(function (a, b) { return b.h < a.h - 1 ? b : a; });
      c.el.appendChild(t.el);
      c.h += t.ratio * width + gap;
    });
    grid.replaceChildren.apply(grid, cols.map(function (c) { return c.el; }));
  }
  pack();
  addEventListener("resize", pack);
}
