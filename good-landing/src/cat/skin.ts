/**
 * Wraps one continuous outline around the parts of the cat. Each limb melts
 * into the body where they meet, so there are no joints to see.
 */

export type P = { x: number; y: number; r: number };
/** A line with thickness, and how softly it runs into the body. */
export type Part = { line: P[]; soft: number };

/** Size of the sampling grid, in cat units. Big cells are only split where the outline passes. */
const FINE = 4.5, SPLIT = 4, COARSE = FINE * SPLIT;

type Piece = { x: number; y: number; r: number; dx: number; dy: number; dr: number; len: number };

const pieces = (line: P[]) =>
  line.slice(1).map((b, i): Piece => {
    const a = line[i], dx = b.x - a.x, dy = b.y - a.y;
    return { x: a.x, y: a.y, r: a.r, dx, dy, dr: b.r - a.r, len: dx * dx + dy * dy || 1 };
  });

/** Distance from a point to the edge of one piece. Negative is inside. */
function off(s: Piece, x: number, y: number) {
  let t = ((x - s.x) * s.dx + (y - s.y) * s.dy) / s.len;
  t = t < 0 ? 0 : t > 1 ? 1 : t;
  const ex = x - s.x - s.dx * t, ey = y - s.y - s.dy * t;
  return Math.sqrt(ex * ex + ey * ey) - s.r - s.dr * t;
}

/** Distance to the whole line. */
function away(line: Piece[], x: number, y: number) {
  let best = Infinity;
  for (const s of line) best = Math.min(best, off(s, x, y));
  return best;
}

/** The smaller of two distances, rounded off where they are close. */
const melt = (a: number, b: number, soft: number) => {
  const h = Math.max(0, soft - Math.abs(a - b));
  return Math.min(a, b) - (h * h) / (soft * 4);
};

/**
 * Limbs melt into the body but not into each other, so two legs side by side
 * stay two legs. `floor` keeps the outline out of whatever it stands on.
 */
export function skin(body: P[], parts: Part[], floor: (x: number) => number) {
  let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
  for (const line of [body, ...parts.map((p) => p.line)]) {
    for (const p of line) {
      x0 = Math.min(x0, p.x - p.r);
      y0 = Math.min(y0, p.y - p.r);
      x1 = Math.max(x1, p.x + p.r);
      y1 = Math.max(y1, p.y + p.r);
    }
  }
  x0 = Math.floor(x0 / COARSE - 1) * COARSE;
  y0 = Math.floor(y0 / COARSE - 1) * COARSE;
  const cols = Math.ceil((x1 - x0) / COARSE) + 1, rows = Math.ceil((y1 - y0) / COARSE) + 1;
  const wide = cols * SPLIT + 1;
  const seen = new Float32Array(wide * (rows * SPLIT + 1)).fill(NaN);

  const trunk = pieces(body), limbs = parts.map((p) => ({ line: pieces(p.line), soft: p.soft }));
  // Only the pieces that can matter inside the big cell being split.
  let nearTrunk = trunk, near = limbs;
  const depth = (x: number, y: number) => {
    const b = away(nearTrunk, x, y);
    let d = b;
    for (const p of near) d = Math.min(d, melt(b, away(p.line, x, y), p.soft));
    return d;
  };
  const at = (i: number, j: number) => {
    const k = j * wide + i;
    if (seen[k] !== seen[k]) seen[k] = depth(x0 + i * FINE, y0 + j * FINE);
    return seen[k];
  };

  // Each crossing is named after the grid edge it sits on, and points to the next one along.
  const next = new Map<number, number>();
  const where = new Map<number, { x: number; y: number }>();
  const cross = (i: number, j: number, down: boolean) => {
    const id = (j * wide + i) * 2 + (down ? 1 : 0);
    if (!where.has(id)) {
      const a = at(i, j), b = down ? at(i, j + 1) : at(i + 1, j);
      const t = a / (a - b);
      where.set(id, { x: x0 + (i + (down ? 0 : t)) * FINE, y: y0 + (j + (down ? t : 0)) * FINE });
    }
    return id;
  };
  const cell = (i: number, j: number) => {
    const a = at(i, j) < 0, b = at(i + 1, j) < 0, c = at(i + 1, j + 1) < 0, d = at(i, j + 1) < 0;
    if (a === b && b === c && c === d) return;
    // Walk the four sides clockwise. The outline enters where it goes from inside to outside.
    const sides = [[a, b, i, j, false], [b, c, i + 1, j, true], [c, d, i, j + 1, false], [d, a, i, j, true]] as const;
    let out = -1, first = -1;
    for (const [p, q, si, sj, down] of [...sides, ...sides]) {
      if (p === q) continue;
      const id = cross(si, sj, down);
      if (p) out = id;
      else if (out >= 0 && out !== first) {
        next.set(out, id);
        if (first < 0) first = out;
      }
    }
  };

  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const mx = x0 + (c + 0.5) * COARSE, my = y0 + (r + 0.5) * COARSE;
      const reach = COARSE * 0.75;
      const close = (line: Piece[], best: number) => line.filter((q) => off(q, mx, my) < best + reach * 2);
      const toTrunk = away(trunk, mx, my);
      let d = toTrunk;
      near = [];
      for (const p of limbs) {
        const to = away(p.line, mx, my);
        if (to > reach + p.soft) continue;
        d = Math.min(d, melt(toTrunk, to, p.soft));
        near.push({ line: close(p.line, to), soft: p.soft });
      }
      if (Math.abs(d) > reach + 6) continue;
      nearTrunk = close(trunk, toTrunk);
      for (let j = 0; j < SPLIT; j++) for (let i = 0; i < SPLIT; i++) cell(c * SPLIT + i, r * SPLIT + j);
    }
  }

  let path = "";
  const n = (v: number) => v.toFixed(1);
  while (next.size) {
    const loop: { x: number; y: number }[] = [];
    let id = next.keys().next().value!;
    while (next.has(id)) {
      loop.push(where.get(id)!);
      const to = next.get(id)!;
      next.delete(id);
      id = to;
    }
    // Specks of daylight between two limbs would only flicker.
    if (loop.length < 12) continue;
    for (const p of loop) p.y = Math.min(p.y, floor(p.x));
    const last = loop[loop.length - 1];
    path += `M${n((last.x + loop[0].x) / 2)} ${n((last.y + loop[0].y) / 2)}`;
    loop.forEach((p, i) => {
      const q = loop[(i + 1) % loop.length];
      path += `Q${n(p.x)} ${n(p.y)} ${n((p.x + q.x) / 2)} ${n((p.y + q.y) / 2)}`;
    });
    path += "Z";
  }
  return path;
}
