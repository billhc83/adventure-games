// Grid pathfinding for click-to-move. Grid is in world units; props block cells.
export class Grid {
  constructor(w, d, cell = 0.2) {
    this.w = w; this.d = d; this.cell = cell;
    this.cols = Math.round(w / cell); this.rows = Math.round(d / cell);
    this.blocked = new Uint8Array(this.cols * this.rows);
  }
  cellOf(x, y) { return [Math.floor(x / this.cell), Math.floor(y / this.cell)]; }
  inBounds(c, r) { return c >= 0 && r >= 0 && c < this.cols && r < this.rows; }
  isCellFree(c, r) { return this.inBounds(c, r) && !this.blocked[r * this.cols + c]; }
  isFree(x, y) { const [c, r] = this.cellOf(x, y); return this.isCellFree(c, r); }
  blockRect(x0, y0, x1, y1) {
    for (let r = 0; r < this.rows; r++) for (let c = 0; c < this.cols; c++) {
      const cx = (c + .5) * this.cell, cy = (r + .5) * this.cell;
      if (cx > x0 && cx < x1 && cy > y0 && cy < y1) this.blocked[r * this.cols + c] = 1;
    }
  }
  // Block every cell whose middle `inside(x, y)` says is taken: a shape that is not a rectangle.
  blockWhere(inside) {
    for (let r = 0; r < this.rows; r++) for (let c = 0; c < this.cols; c++)
      if (inside((c + .5) * this.cell, (r + .5) * this.cell)) this.blocked[r * this.cols + c] = 1;
  }
  blockOutside(margin) {
    for (let r = 0; r < this.rows; r++) for (let c = 0; c < this.cols; c++) {
      const cx = (c + .5) * this.cell, cy = (r + .5) * this.cell;
      if (cx < margin || cx > this.w - margin || cy < margin || cy > this.d - margin) this.blocked[r * this.cols + c] = 1;
    }
  }
  nearestFree(x, y) {
    if (this.isFree(x, y)) return { x, y };
    const [c0, r0] = this.cellOf(x, y);
    for (let rad = 1; rad < Math.max(this.cols, this.rows); rad++) {
      let best = null, bd = Infinity;
      for (let r = r0 - rad; r <= r0 + rad; r++) for (let c = c0 - rad; c <= c0 + rad; c++) {
        if (Math.max(Math.abs(r - r0), Math.abs(c - c0)) !== rad || !this.isCellFree(c, r)) continue;
        const px = (c + .5) * this.cell, py = (r + .5) * this.cell;
        const dd = (px - x) ** 2 + (py - y) ** 2;
        if (dd < bd) { bd = dd; best = { x: px, y: py }; }
      }
      if (best) return best;
    }
    return null;
  }
  lineClear(a, b) {
    const n = Math.ceil(Math.hypot(b.x - a.x, b.y - a.y) / (this.cell / 2));
    for (let i = 0; i <= n; i++) {
      const t = n ? i / n : 0;
      if (!this.isFree(a.x + (b.x - a.x) * t, a.y + (b.y - a.y) * t)) return false;
    }
    return true;
  }
  // A* over the grid, then string-pulled into a few straight segments.
  findPath(from, to) {
    const goal = this.nearestFree(to.x, to.y);
    const start = this.nearestFree(from.x, from.y);
    if (!goal || !start) return [];
    const [sc, sr] = this.cellOf(start.x, start.y), [gc, gr] = this.cellOf(goal.x, goal.y);
    const idx = (c, r) => r * this.cols + c;
    const g = new Float32Array(this.cols * this.rows).fill(Infinity);
    const prev = new Int32Array(this.cols * this.rows).fill(-1);
    const closed = new Uint8Array(this.cols * this.rows);
    const h = (c, r) => Math.hypot(c - gc, r - gr);
    const open = [[h(sc, sr), sc, sr]];
    g[idx(sc, sr)] = 0;
    const dirs = [[1,0],[-1,0],[0,1],[0,-1],[1,1],[1,-1],[-1,1],[-1,-1]];
    while (open.length) {
      let bi = 0;
      for (let i = 1; i < open.length; i++) if (open[i][0] < open[bi][0]) bi = i;
      const [, c, r] = open.splice(bi, 1)[0];
      if (closed[idx(c, r)]) continue;
      closed[idx(c, r)] = 1;
      if (c === gc && r === gr) break;
      for (const [dc, dr] of dirs) {
        const nc = c + dc, nr = r + dr;
        if (!this.isCellFree(nc, nr) || closed[idx(nc, nr)]) continue;
        if (dc && dr && (!this.isCellFree(c + dc, r) || !this.isCellFree(c, r + dr))) continue; // no corner cutting
        const ng = g[idx(c, r)] + (dc && dr ? 1.414 : 1);
        if (ng < g[idx(nc, nr)]) { g[idx(nc, nr)] = ng; prev[idx(nc, nr)] = idx(c, r); open.push([ng + h(nc, nr), nc, nr]); }
      }
    }
    if (prev[idx(gc, gr)] < 0 && !(sc === gc && sr === gr)) return [];
    const cells = [];
    for (let i = idx(gc, gr); i >= 0; i = prev[i]) cells.push({ x: ((i % this.cols) + .5) * this.cell, y: (Math.floor(i / this.cols) + .5) * this.cell });
    cells.reverse();
    cells[0] = { x: start.x, y: start.y };
    cells[cells.length - 1] = { x: goal.x, y: goal.y };
    const out = [];
    let a = 0;
    while (a < cells.length - 1) {
      let b = cells.length - 1;
      while (b > a + 1 && !this.lineClear(cells[a], cells[b])) b--;
      out.push(cells[b]);
      a = b;
    }
    return out;
  }
}
