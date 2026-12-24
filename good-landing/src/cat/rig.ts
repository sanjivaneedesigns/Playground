import { clamp, type Pose } from "./pose";

type P = { x: number; y: number; r: number };
type Look = { ink: string; line: string; edge: string; edgeWidth: number; eye: string };

const NS = "http://www.w3.org/2000/svg";
const n = (v: number) => v.toFixed(1);
const at = (x: number, y: number, r = 0): P => ({ x, y, r });

/** A smooth line through every point, thickness included. */
function through(points: P[], steps: number) {
  const out: P[] = [];
  for (let i = 0; i < points.length - 1; i++) {
    const a = points[i - 1] ?? points[i], b = points[i], c = points[i + 1], d = points[i + 2] ?? c;
    for (let s = 0; s < steps; s++) {
      const t = s / steps, t2 = t * t, t3 = t2 * t;
      const f = (k: "x" | "y" | "r") =>
        0.5 * (2 * b[k] + (c[k] - a[k]) * t + (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k]) * t2 + (3 * b[k] - a[k] - 3 * c[k] + d[k]) * t3);
      out.push({ x: f("x"), y: f("y"), r: Math.max(1, f("r")) });
    }
  }
  out.push(points[points.length - 1]);
  return out;
}

type XY = { x: number; y: number };

/** A run of points as one soft curve, starting from wherever the pen already is. */
const curve = (pts: XY[]) => {
  let d = "";
  for (let i = 1; i < pts.length - 1; i++) {
    d += `Q${n(pts[i].x)} ${n(pts[i].y)} ${n((pts[i].x + pts[i + 1].x) / 2)} ${n((pts[i].y + pts[i + 1].y) / 2)}`;
  }
  const last = pts[pts.length - 1];
  return `${d}L${n(last.x)} ${n(last.y)}`;
};

/** One edge of a line with thickness: side 1 is its right, -1 its left. */
const edgeOf = (line: P[], side: number): XY[] =>
  line.map((p, i) => {
    const a = line[Math.max(0, i - 1)], b = line[Math.min(line.length - 1, i + 1)];
    const len = Math.hypot(b.x - a.x, b.y - a.y) || 1;
    return { x: p.x - ((b.y - a.y) / len) * p.r * side, y: p.y + ((b.x - a.x) / len) * p.r * side };
  });

/** The outline of a line with changing thickness and round ends. */
function tube(line: P[]) {
  const there = edgeOf(line, 1), back = edgeOf(line, -1).reverse();
  const cap = (r: number, to: XY) => `A${n(r)} ${n(r)} 0 0 0 ${n(to.x)} ${n(to.y)}`;
  return `M${n(there[0].x)} ${n(there[0].y)}${curve(there)}${cap(line[line.length - 1].r, back[0])}${curve(back)}${cap(line[0].r, there[0])}Z`;
}

/** Part of one edge, drawn just inside the shape. */
function crease(line: P[], side: number, from: number, to: number) {
  const last = line.length - 1;
  const pts = edgeOf(line, side * 0.94).slice(Math.floor(from * last), Math.ceil(to * last) + 1);
  return `M${n(pts[0].x)} ${n(pts[0].y)}${curve(pts)}`;
}

/** Where the joint goes between two points, given both bone lengths. */
function joint(a: P, b: P, l1: number, l2: number, side: number, r: number) {
  const dx = b.x - a.x, dy = b.y - a.y;
  const d = clamp(Math.hypot(dx, dy), 1, (l1 + l2) * 0.999);
  const along = (l1 * l1 - l2 * l2 + d * d) / (2 * d);
  const out = Math.sqrt(Math.max(0, l1 * l1 - along * along)) * side;
  const ux = dx / (Math.hypot(dx, dy) || 1), uy = dy / (Math.hypot(dx, dy) || 1);
  return at(a.x + ux * along - uy * out, a.y + uy * along + ux * out, r);
}

function hindLeg(p: Pose, x: number, y: number, k: number) {
  const hip = at(p.rx + 6, p.ry + 6, p.th);
  const air = 1 - p.gnd;
  const reach = Math.hypot(hip.x - x, hip.y - y) || 1;
  // The hock sits above and behind the foot, flat on the ground when sitting.
  let ox = -13 + p.hk * -20, oy = -28 + p.hk * 17;
  ox += ((hip.x - x) / reach * 26 - ox) * air * 0.7;
  oy += ((hip.y - y) / reach * 26 - oy) * air * 0.7;
  const hock = at(x + ox, y + oy, 9.5);
  const knee = joint(hip, hock, 29 + p.hk * 6, 32, -1, p.th * 0.62);
  hip.r *= k;
  return [hip, knee, hock, at(x - 3, y - 9, 9), at(x + 9, y - 7.5, 7.5)];
}

function frontLeg(p: Pose, x: number, y: number) {
  const shoulder = at(p.cx + 3, p.cy + 10, 20);
  const lifted = clamp(-y / 60) * p.gnd;
  const wrist = at(x - 3 - lifted * 8, y - 15 + lifted * 10, 9.5);
  const elbow = joint(shoulder, wrist, 31, 31, 1, 13.5);
  return [shoulder, elbow, wrist, at(x - 1, y - 9, 9), at(x + 8, y - 7.5, 7.5)];
}

// A kitten's face: wide, with everything that matters set low.
const EAR = "M-52 -8C-57 -34 -56 -54 -49 -63C-45 -67 -30 -56 -10 -42Z";
const EAR_LINES = "M-45 -50C-39 -46 -33 -41 -28 -35M-46 -43C-45 -38 -43 -33 -39 -29";
const SKULL = "M0 -48C36 -48 61 -26 61 6C61 32 34 47 0 47C-34 47 -61 32 -61 6C-61 -26 -36 -48 0 -48Z";
const WHISKERS = "M-54 18C-68 16 -78 16 -88 13M-52 25C-66 27 -74 30 -82 34M54 18C68 16 78 16 88 13M52 25C66 27 74 30 82 34";
const WHISKER_ROOTS = "M-54 18L-42 19.5M-52 25L-41 24M54 18L42 19.5M52 25L41 24";
const EYE = 16.5;

/** Draws one cat into an SVG group and redraws it from a pose. */
export class Rig {
  readonly el: SVGGElement;
  private parts: Record<string, SVGElement> = {};
  private washing = false;

  constructor(look: Look) {
    const el = (this.el = this.add(null, "g", {}) as SVGGElement);
    const edge = { fill: look.edge, stroke: look.edge, "stroke-width": look.edgeWidth * 2, "stroke-linejoin": "round" };
    const ink = { fill: look.ink };
    const line = { fill: "none", stroke: look.line, "stroke-width": 1.7, "stroke-linecap": "round", "stroke-linejoin": "round" };

    const under = this.add(el, "g", edge);
    for (const k of ["tail", "hf", "ff", "body", "hn", "fn"]) this.add(under, "path", {}, `u-${k}`);
    const underHead = this.add(under, "g", {}, "u-head");
    for (const side of ["l", "r"]) this.add(underHead, "path", { d: EAR }, `u-ear-${side}`);
    this.add(underHead, "path", { d: SKULL });

    for (const k of ["tail", "hf", "ff", "body"]) this.add(el, "path", ink, k);
    this.add(el, "path", ink, "fn");
    this.add(el, "path", line, "l-fn");
    this.add(el, "path", ink, "hn");
    this.add(el, "path", line, "l-hn");

    const head = this.add(el, "g", {}, "head");
    this.add(head, "path", { ...line, d: WHISKERS, stroke: look.edgeWidth > 2 && look.ink !== look.line ? INK : look.edge, "stroke-width": 1.4 }, "whiskers");
    for (const side of ["l", "r"]) {
      const ear = this.add(head, "g", {}, `ear-${side}`);
      this.add(ear, "path", { ...ink, d: EAR });
      this.add(ear, "path", { ...line, d: EAR_LINES });
    }
    this.add(head, "path", { ...ink, d: SKULL });
    const face = this.add(head, "g", {}, "face");
    for (const side of ["l", "r"]) {
      const eye = this.add(face, "g", {}, `eye-${side}`);
      this.add(eye, "circle", { r: EYE, fill: look.eye, ...(look.eye === look.ink && { stroke: INK, "stroke-width": 1.8 }) });
      const pupil = this.add(eye, "g", {}, `pup-${side}`);
      this.add(pupil, "circle", { r: 11.4, fill: INK });
      this.add(pupil, "circle", { r: 4, cx: 3.8, cy: -4.4, fill: PAPER });
      this.add(pupil, "circle", { r: 1.8, cx: -4.2, cy: 4.6, fill: PAPER });
      this.add(face, "path", { ...line, "stroke-width": 2.8 }, `lid-${side}`);
    }
    this.add(face, "path", { fill: look.line, d: "M-3.6 18.5Q0 17 3.6 18.5Q2.6 22 0 22.6Q-2.6 22 -3.6 18.5Z" });
    this.add(face, "path", { ...line, "stroke-width": 1.4, d: "M0 22.6Q-1 29 -7.5 27M0 22.6Q1 29 7.5 27" });
    this.add(face, "path", { ...line, "stroke-width": 1.1, d: WHISKER_ROOTS });
  }

  private add(parent: Element | null, tag: string, attrs: Record<string, string | number>, name?: string) {
    const el = document.createElementNS(NS, tag);
    for (const k in attrs) el.setAttribute(k, String(attrs[k]));
    parent?.appendChild(el);
    if (name) this.parts[name] = el;
    return el;
  }

  private set(name: string, attr: string, value: string) {
    this.parts[name].setAttribute(attr, value);
  }

  /**
   * `ground` gives the height of whatever is under a local x, so feet can stand
   * on uneven things such as letters.
   */
  draw(p: Pose, time: number, ground: (x: number) => number, dragX = 0, dragY = 0) {
    const lift = (x: number, y: number) => y + ground(x) * p.gnd;
    const legs = {
      hn: hindLeg(p, p.hnx, lift(p.hnx, p.hny), 1),
      hf: hindLeg(p, p.hfx, lift(p.hfx, p.hfy), 0.8),
      fn: frontLeg(p, p.fnx, lift(p.fnx, p.fny)),
      ff: frontLeg(p, p.ffx, lift(p.ffx, p.ffy)),
    };

    // Nothing sinks into the ground.
    const rest = (l: P[]) => {
      if (p.gnd > 0.5) for (const q of l) q.y = Math.min(q.y, ground(q.x) - q.r + 0.5);
      return l;
    };
    const breath = Math.sin(time * 2.1) * 0.7;
    const neck = at(p.cx + (p.hx - p.cx) * 0.55, p.cy + (p.hy - p.cy) * 0.55, 27);
    const spine = through([at(p.rx, p.ry, p.rr), at(p.mx, p.my, p.mr + breath), at(p.cx, p.cy, p.cr + breath), neck, at(p.hx, p.hy, 30)], 8);
    rest(spine);

    const shape: Record<string, string> = { body: tube(spine) };
    const line: Record<string, P[]> = {};
    for (const k of ["hn", "hf", "fn", "ff"] as const) {
      line[k] = through(legs[k], 6);
      // A paw hanging over an edge is the exception.
      if (k !== "fn" || p.fny < 2) rest(line[k]);
      shape[k] = tube(line[k]);
    }
    shape.tail = tube(this.tail(p, time, ground, dragX, dragY));
    for (const k in shape) {
      this.set(k, "d", shape[k]);
      this.set(`u-${k}`, "d", shape[k]);
    }

    // Thin light lines keep one black leg readable against another.
    this.set("l-hn", "d", crease(line.hn, -1, 0.12, 0.5));
    this.set("l-fn", "d", crease(line.fn, -1, 0.4, 0.6));
    // A paw at the mouth goes in front of the face. Otherwise the head covers the leg.
    const washing = p.gnd > 0.5 && p.fny < -70;
    if (washing !== this.washing) {
      this.washing = washing;
      if (washing) this.el.append(this.parts.fn);
      else this.el.insertBefore(this.parts.fn, this.parts["l-fn"]);
    }

    const move = `translate(${n(p.hx)} ${n(p.hy)}) rotate(${n(p.ha)})`;
    this.set("head", "transform", move);
    this.set("u-head", "transform", move);
    const twitch = Math.max(0, Math.sin(time * 1.3) * Math.sin(time * 0.47 + 1) - 0.86) * 90 * Math.sin(time * 38);
    const back = p.ear * 26;
    const earL = `rotate(${n(-back + twitch)} -32 -34)`, earR = `scale(-1 1) rotate(${n(-back)} -32 -34)`;
    for (const u of ["", "u-"]) {
      this.set(`${u}ear-l`, "transform", earL);
      this.set(`${u}ear-r`, "transform", earR);
    }

    const blinkAt = (time * 0.21) % 1;
    const blink = blinkAt > 0.965 ? Math.sin(((blinkAt - 0.965) / 0.035) * Math.PI) : 0;
    const lid = clamp(Math.max(p.lid, blink, p.joy));
    const tx = p.turn * 10, ty = p.ha * 0.05;
    // Half-shut eyes look cross, so they close in one step.
    this.set("face", "transform", `translate(${n(tx)} ${n(ty)})`);
    for (const [s, x] of [["l", -26], ["r", 26]] as const) {
      const narrow = s === "r" ? 1 - p.turn * 0.14 : 1;
      this.set(`eye-${s}`, "transform", `translate(${x} 7) scale(${narrow.toFixed(2)} ${Math.max(0.45, 1 - lid).toFixed(2)})`);
      this.set(`eye-${s}`, "opacity", lid > 0.5 ? "0" : "1");
      this.set(`pup-${s}`, "transform", `translate(${n(clamp(p.px * 0.85, -4.6, 4.6))} ${n(clamp(p.py * 0.85, -4.4, 4.4))}) scale(${p.pup.toFixed(2)})`);
      const bend = 17 - p.joy * 25;
      this.set(`lid-${s}`, "d", `M${x - 12} ${n(7 + p.joy * 4)}Q${x} ${n(bend)} ${x + 12} ${n(7 + p.joy * 4)}`);
      this.set(`lid-${s}`, "opacity", lid > 0.5 ? "1" : "0");
    }
  }

  private tail(p: Pose, time: number, ground: (x: number) => number, dragX: number, dragY: number) {
    const count = 14, step = 8.6;
    const line: P[] = [];
    let x = p.rx - p.rr * 0.55, y = p.ry - p.rr * 0.1 + p.hk * 22;
    for (let i = 0; i <= count; i++) {
      const t = i / count;
      const r = 11.5 - t * 1.5;
      const floor = ground(x) * p.gnd - r + 1;
      if (p.gnd > 0.5 && y > floor && p.hk > 0.4) y += (floor - y) * p.gnd;
      line.push(at(x, y, r));
      let a = p.ta + p.tc * t ** 1.4 * 1.6 + Math.sin(time * 2.2 - t * 3.2) * p.ts * (0.35 + t * 1.6);
      let dx = Math.cos(a), dy = Math.sin(a);
      dx += dragX * t;
      dy += dragY * t;
      a = Math.atan2(dy, dx);
      x += Math.cos(a) * step;
      y += Math.sin(a) * step;
    }
    return line;
  }
}

export const INK = "#14130f";
export const PAPER = "#f4efe2";
export const DESK = "#ebe5d4";

export const blackCat: Look = { ink: INK, line: PAPER, edge: DESK, edgeWidth: 2.4, eye: PAPER };
export const creamCat: Look = { ink: PAPER, line: INK, edge: INK, edgeWidth: 2.4, eye: PAPER };
