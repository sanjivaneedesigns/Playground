import { clamp, type Pose } from "./pose";
import { skin, type P } from "./skin";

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
  const hip = at(p.rx + 6, p.ry + 6, p.th * k);
  const air = 1 - p.gnd;
  const reach = Math.hypot(hip.x - x, hip.y - y) || 1;
  // The hock sits above and behind the foot, flat on the ground when sitting.
  let ox = -13 + p.hk * -20, oy = -29 + p.hk * 19;
  ox += ((hip.x - x) / reach * 28 - ox) * air * 0.8;
  oy += ((hip.y - y) / reach * 28 - oy) * air * 0.8;
  const hock = at(x + ox, y + oy, 7.6);
  const knee = joint(hip, hock, 34 + p.hk * 3, 35, -1, p.th * 0.56);
  return [hip, knee, hock, at(x - 3, y - 7.5, 7.4), at(x + 9, y - 6.5, 6.6)];
}

function frontLeg(p: Pose, x: number, y: number) {
  const shoulder = at(p.cx + 3, p.cy + 10, 15);
  const reach = Math.hypot(shoulder.x - x, shoulder.y - y) || 1;
  const lifted = clamp(-y / 60) * p.gnd;
  let ox = -3 - lifted * 8, oy = -16 + lifted * 10;
  ox += ((shoulder.x - x) / reach * 17 - ox) * p.grip;
  oy += ((shoulder.y - y) / reach * 17 - oy) * p.grip;
  const wrist = at(x + ox, y + oy, 7.4);
  const elbow = joint(shoulder, wrist, 36, 36, 1, 10);
  const flat = 1 - p.grip;
  return [shoulder, elbow, wrist, at(x - flat, y - 7.5 * flat, 7.4), at(x + 8 * flat, y - 6.5 * flat - 3 * p.grip, 6.8)];
}

// Everything on the head sits around its middle. The face is only eyes.
const EAR = "M-41 -2C-45 -24 -44 -43 -39 -52C-36.5 -56 -32 -54 -28 -49C-22 -42 -16 -35 -8 -30Z";
const SKULL = "M0 -36C27 -36 45 -20 45 4C45 25 26 36 0 36C-26 36 -45 25 -45 4C-45 -20 -27 -36 0 -36Z";
const WHISKERS = "M-42 12C-50 10 -56 9.5 -62 10M-40 19C-47 20 -53 21.5 -58 24M42 12C50 10 56 9.5 62 10M40 19C47 20 53 21.5 58 24";
const EYE = 14.5;

/** Draws one cat into an SVG group and redraws it from a pose. */
export class Rig {
  readonly el: SVGGElement;
  private parts: Record<string, SVGElement> = {};

  constructor(look: Look) {
    const el = (this.el = this.add(null, "g", {}) as SVGGElement);
    const edge = { fill: look.edge, stroke: look.edge, "stroke-width": look.edgeWidth * 2, "stroke-linejoin": "round" };
    const ink = { fill: look.ink };
    const line = { fill: "none", stroke: look.line, "stroke-linecap": "round", "stroke-linejoin": "round" };

    // A thin edge all the way round keeps it readable on top of text.
    const under = this.add(el, "g", edge);
    this.add(under, "path", {}, "u-body");
    const underHead = this.add(under, "g", {}, "u-head");
    this.add(underHead, "path", { ...line, d: WHISKERS, stroke: look.ink === INK ? INK : look.edge, "stroke-width": 1.9 });
    for (const side of ["l", "r"]) this.add(underHead, "path", { d: EAR }, `u-ear-${side}`);
    this.add(underHead, "path", { d: SKULL });
    this.add(el, "path", ink, "body");

    const head = this.add(el, "g", {}, "head");
    for (const side of ["l", "r"]) this.add(head, "path", { ...ink, d: EAR }, `ear-${side}`);
    this.add(head, "path", { ...ink, d: SKULL });
    const face = this.add(head, "g", {}, "face");
    for (const side of ["l", "r"]) {
      const eye = this.add(face, "g", {}, `eye-${side}`);
      this.add(eye, "circle", { r: EYE, fill: look.eye, ...(look.eye === look.ink && { stroke: INK, "stroke-width": 1.8 }) });
      this.add(eye, "circle", { r: 9.4, fill: INK }, `pup-${side}`);
      this.add(face, "path", { ...line, "stroke-width": 2.8 }, `lid-${side}`);
    }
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
    const firm = clamp(p.gnd * 2 - 1);
    const rest = (l: P[]) => {
      if (firm > 0) for (const q of l) q.y += Math.min(0, ground(q.x) - q.r + 0.5 - q.y) * firm;
      return l;
    };
    const breath = Math.sin(time * 2.1) * 0.6;
    const neck = at(p.cx + (p.hx - p.cx) * 0.5, p.cy + (p.hy - p.cy) * 0.5, 19);
    const spine = rest(through([at(p.rx, p.ry, p.rr), at(p.mx, p.my, p.mr + breath), at(p.cx, p.cy, p.cr + breath), neck, at(p.hx, p.hy, 27)], 5));

    const parts = (["hn", "hf", "fn", "ff"] as const).map((k) => {
      const line = through(legs[k], 3);
      // A paw hanging over an edge is the exception.
      return { line: k !== "fn" || p.fny < 2 ? rest(line) : line, soft: k[0] === "h" ? 22 : 16 };
    });
    const shape = skin(spine, [...parts, { line: this.tail(p, time, ground, dragX, dragY), soft: 20 }], (x) => (p.fny > 2 || firm < 1 ? Infinity : ground(x) + 0.5));
    this.set("body", "d", shape);
    this.set("u-body", "d", shape);

    const move = `translate(${n(p.hx)} ${n(p.hy)}) rotate(${n(p.ha)})`;
    this.set("head", "transform", move);
    this.set("u-head", "transform", move);
    const twitch = Math.max(0, Math.sin(time * 1.3) * Math.sin(time * 0.47 + 1) - 0.86) * 90 * Math.sin(time * 38);
    const back = p.ear * 26;
    const earL = `rotate(${n(-back + twitch)} -26 -26)`, earR = `scale(-1 1) rotate(${n(-back)} -26 -26)`;
    for (const u of ["", "u-"]) {
      this.set(`${u}ear-l`, "transform", earL);
      this.set(`${u}ear-r`, "transform", earR);
    }

    const blinkAt = (time * 0.21) % 1;
    const blink = blinkAt > 0.965 ? Math.sin(((blinkAt - 0.965) / 0.035) * Math.PI) : 0;
    const lid = clamp(Math.max(p.lid, blink, p.joy));
    this.set("face", "transform", `translate(${n(p.turn * 8)} ${n(p.ha * 0.05)})`);
    // The pupils always rest against one side, which is what gives it a look.
    let gx = p.px * 1.3 + 1.5 + p.turn * 2, gy = p.py * 1.3 - 1.5;
    const far = Math.hypot(gx, gy), most = 4.6;
    if (far > most) [gx, gy] = [(gx / far) * most, (gy / far) * most];
    for (const [s, x] of [["l", -19], ["r", 19]] as const) {
      const narrow = s === "r" ? 1 - p.turn * 0.1 : 1;
      // Half-shut eyes look cross, so they close in one step.
      this.set(`eye-${s}`, "transform", `translate(${x} 3) scale(${narrow.toFixed(2)} ${Math.max(0.8, 1 - lid).toFixed(2)})`);
      this.set(`eye-${s}`, "opacity", lid > 0.5 ? "0" : "1");
      this.set(`pup-${s}`, "transform", `translate(${n(gx)} ${n(gy)}) scale(${p.pup.toFixed(2)})`);
      const bend = 12 - p.joy * 22, y = 4 + p.joy * 4;
      this.set(`lid-${s}`, "d", `M${x - 10} ${n(y)}Q${x} ${n(bend)} ${x + 10} ${n(y)}`);
      this.set(`lid-${s}`, "opacity", lid > 0.5 ? "1" : "0");
    }
  }

  private tail(p: Pose, time: number, ground: (x: number) => number, dragX: number, dragY: number) {
    const count = 18, step = 9.6;
    const line: P[] = [];
    let x = p.rx - p.rr * 0.5, y = p.ry - p.rr * 0.15 + p.hk * 22;
    for (let i = 0; i <= count; i++) {
      const t = i / count;
      // Thinner in the middle, with a soft round end.
      const r = 9 + 5 * (1 - t) ** 4 + t * t * 1.6;
      const floor = ground(x) * p.gnd - r + 1;
      if (p.gnd > 0.5 && y > floor && p.hk > 0.4) y += (floor - y) * p.gnd;
      line.push(at(x, y, r));
      // Leans one way, then curls the other.
      let a = p.ta - Math.sin(Math.min(1, t * 1.5) * Math.PI) * p.tc * 0.3 + p.tc * t ** 2 * 1.9 + Math.sin(time * 2.2 - t * 3.2) * p.ts * (0.35 + t * 1.6);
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

export const INK = "#111111";
export const PAPER = "#ffffff";
export const DESK = "#fafafa";

export const blackCat: Look = { ink: INK, line: PAPER, edge: DESK, edgeWidth: 2.4, eye: PAPER };
export const creamCat: Look = { ink: PAPER, line: INK, edge: INK, edgeWidth: 2.4, eye: PAPER };
