/** Builds the shop. Every prop is drawn in code, in metres, using the floor plan. */
import * as THREE from "three";
import { SVGLoader } from "three/addons/loaders/SVGLoader.js";
import { projects } from "@/content/site";
import { Ink, type P2, type P3 } from "./ink";
import { CAT, COUNTER, DOOR, FAINT, FRAME, FRONT, GLOW, HANGING, INK, LAMP, PAPER, ROOM, TILL, TINT, WINDOW, type Spot } from "./plan";

const svg = new SVGLoader();
/** One closed SVG path, in the drawing's own units, flipped so y is up. */
function svgShape(d: string) {
  const [path] = svg.parse(`<svg xmlns="http://www.w3.org/2000/svg"><path d="${d}"/></svg>`).paths;
  const points = path.subPaths[0].getPoints(10).map((p) => new THREE.Vector2(p.x, -p.y));
  return new THREE.Shape(points);
}
const svgLine = (d: string, scale: number, at: P3): P3[] =>
  svgShape(d).getPoints().map((p) => [at[0] + p.x * scale, at[1] + p.y * scale, at[2]] as P3);

const arc = (from: P3, to: P3, bulge: P3, steps = 14): P3[] =>
  Array.from({ length: steps + 1 }, (_, i) => {
    const t = i / steps;
    const k = 4 * t * (1 - t);
    return [0, 1, 2].map((j) => from[j] + (to[j] - from[j]) * t + bulge[j] * k) as unknown as P3;
  });

function leaf(ink: Ink, from: P3, angle: number, length: number, rise: number, width: number) {
  const dx = Math.cos(angle);
  const dz = Math.sin(angle);
  const n = 9;
  const left: P3[] = [];
  const right: P3[] = [];
  const rib: P3[] = [];
  for (let i = 0; i <= n; i++) {
    const t = i / n;
    const out = length * t;
    const y = from[1] + rise * Math.sin(t * 2.2);
    const w = width * Math.sin(Math.PI * Math.min(1, t * 0.95 + 0.05)) ** 0.8;
    const [x, z] = [from[0] + dx * out, from[2] + dz * out];
    left.push([x - dz * w, y, z + dx * w]);
    right.push([x + dz * w, y, z - dx * w]);
    rib.push([x, y + 0.004, z]);
  }
  for (let i = 0; i < n; i++) ink.quad(left[i], left[i + 1], right[i + 1], right[i], TINT);
  ink.line([...left, ...right.reverse()], { weight: 1.8 }).line(rib, { weight: 1.2 });
}

function plant(ink: Ink, [x, y, z]: P3, size: number, turn = 0) {
  ink.turned([[0, 0], [0.15 * size, 0], [0.2 * size, 0.36 * size], [0.23 * size, 0.36 * size], [0.23 * size, 0.42 * size], [0.19 * size, 0.42 * size], [0, 0.4 * size]], [x, y, z], INK);
  for (let i = 0; i < 11; i++) {
    const inner = i > 6;
    leaf(ink, [x, y + 0.4 * size, z], turn + i * 2.4, (inner ? 0.24 : 0.5) * size, (inner ? 1.05 : 0.62 + (i % 3) * 0.12) * size, 0.085 * size);
  }
}

function cup(ink: Ink, [x, y, z]: P3, size = 1, saucer = true) {
  if (saucer) ink.turned([[0, 0], [0.05 * size, 0], [0.085 * size, 0.014 * size], [0, 0.012 * size]], [x, y, z], PAPER, [2]);
  const base: P3 = [x, y + 0.014 * size, z];
  ink.turned([[0, 0], [0.028 * size, 0], [0.05 * size, 0.035 * size], [0.054 * size, 0.075 * size]], base, PAPER, [3]);
  ink.turned([[0, 0.068 * size], [0.05 * size, 0.068 * size]], base, INK);
  ink.line(arc([x + 0.05 * size, y + 0.076 * size, z], [x + 0.045 * size, y + 0.04 * size, z], [0.036 * size, 0, 0]), { weight: 2.6 });
}

function chair(ink: Ink, x: number, z: number, turn: number) {
  const c = Math.cos(turn);
  const s = Math.sin(turn);
  // Local space: the sitter faces +z.
  const at = (lx: number, y: number, lz: number): P3 => [x + lx * c + lz * s, y, z - lx * s + lz * c];
  ink.turned([[0, 0.43], [0.2, 0.43], [0.21, 0.455], [0.2, 0.475], [0, 0.475]], [x, 0, z], PAPER, [3]);
  for (const [lx, lz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) ink.line([at(lx * 0.14, 0.43, lz * 0.14), at(lx * 0.2, 0, lz * 0.2)], { weight: 3.4 });
  ink.line(Array.from({ length: 21 }, (_, i) => at(Math.cos((i / 20) * Math.PI * 2) * 0.165, 0.2, Math.sin((i / 20) * Math.PI * 2) * 0.165)), { weight: 1.8 });
  const hoop = (r: number, top: number) =>
    Array.from({ length: 19 }, (_, i) => {
      const a = (i / 18) * Math.PI;
      return at(Math.cos(a) * r, 0.47 + Math.sin(a) ** 0.6 * top, -0.17 - Math.sin(a) * 0.06);
    });
  ink.line(hoop(0.19, 0.46), { weight: 3.4 }).line(hoop(0.1, 0.34), { weight: 2.2 });
}

function table(ink: Ink, x: number, z: number, r = 0.36, h = 0.75) {
  ink.turned([[0, h - 0.035], [r, h - 0.035], [r, h], [0, h]], [x, 0, z], PAPER, [1, 2]);
  ink.turned([[0.022, 0.04], [0.022, h - 0.035]], [x, 0, z], INK, [], 10);
  ink.turned([[0.24, 0], [0.22, 0.02], [0.03, 0.06]], [x, 0, z], INK);
}

/** A wall at a fixed z with the shop's door and window cut out of it. */
function frontWall(ink: Ink, x: number, top: number, z: number, color: string) {
  const w = WINDOW;
  const face = (x0: number, x1: number, y0: number, y1: number) => ink.quad([x0, y0, z], [x1, y0, z], [x1, y1, z], [x0, y1, z], color);
  face(-x, w.left, 0, top);
  face(w.left, w.right, 0, w.bottom);
  face(w.left, w.right, w.top, top);
  face(w.right, DOOR.left, 0, top);
  face(DOOR.left, DOOR.right, DOOR.height, top);
  face(DOOR.right, x, 0, top);
}

function street(ink: Ink) {
  const far = 26;
  ink.quad([-far, -0.001, 0], [far, -0.001, 0], [far, -0.001, 1.9], [-far, -0.001, 1.9], PAPER);
  ink.line([[-far, 0, 0], [far, 0, 0]], { color: FAINT });
  ink.line([[-far, 0, 1.9], [far, 0, 1.9]], { weight: 2.6 });
  for (let x = -far; x < far; x += 1.3) ink.line([[x, 0, 0.02], [x, 0, 1.9]], { color: FAINT, weight: 1.2 });

  // The terrace either side is drawn faintly, so the shop is the only thing in full ink.
  const soft = { color: FAINT, weight: 1.6 };
  const house = (x0: number, x1: number, top: number, windows: P2[], door?: number) => {
    ink.pane([x0, 0, -0.03], [x1, 0, -0.03], [x1, top, -0.03], [x0, top, -0.03], PAPER, 1.6, FAINT);
    ink.line([[x0, top - 0.16, -0.02], [x1, top - 0.16, -0.02]], soft);
    for (const [wx, wy] of windows) {
      ink.line([[wx, wy, -0.02], [wx + 0.8, wy, -0.02], [wx + 0.8, wy + 1.2, -0.02], [wx, wy + 1.2, -0.02]], { ...soft, close: true });
      ink.line([[wx + 0.4, wy, -0.02], [wx + 0.4, wy + 1.2, -0.02]], soft).line([[wx, wy + 0.6, -0.02], [wx + 0.8, wy + 0.6, -0.02]], soft);
      ink.line([[wx - 0.08, wy - 0.07, -0.02], [wx + 0.88, wy - 0.07, -0.02]], soft);
    }
    if (door !== undefined) ink.line([[door, 0, -0.02], [door, 2.1, -0.02], [door + 0.9, 2.1, -0.02], [door + 0.9, 0, -0.02]], soft);
  };
  house(-6.5, -FRONT.x, 3.95, [[-5.9, 1.1], [-4.6, 1.1]]);
  house(-10.4, -6.5, 4.4, [[-8.1, 1.1], [-9.8, 2.7], [-8.1, 2.7]], -9.8);
  house(-15, -10.4, 3.7, [[-14, 1.1], [-12, 1.1]]);
  house(FRONT.x, 7, 4.2, [[5.6, 1.1]], 3.9);
  house(7, 11.2, 3.75, [[7.7, 1.1], [9.4, 1.1]]);
  house(11.2, 16, 4.4, [[12, 1.1], [14, 1.1]]);
}

function shopfront(ink: Ink) {
  frontWall(ink, FRONT.x, 4.0, 0, PAPER);
  const line = (points: P3[], weight = 2.4, close = false) => ink.line(points, { weight, close });
  line([[-3.1, 0, 0], [-3.1, 3.7, 0]]);
  line([[3.1, 0, 0], [3.1, 3.7, 0]]);
  line([[-2.86, 0, 0], [-2.86, 3.4, 0]]);
  line([[2.86, 0, 0], [2.86, 3.4, 0]]);

  // Window: deep green frame, sill and panelled stall riser.
  const w = WINDOW;
  const t = 0.075;
  ink.box(w.left - t, w.right + t, w.bottom - 0.13, w.bottom - 0.01, -0.3, 0.12, INK);
  ink.box(w.left - t, w.left, w.bottom, w.top, -0.08, 0.05, INK);
  ink.box(w.right, w.right + t, w.bottom, w.top, -0.08, 0.05, INK);
  ink.box(w.left - t, w.right + t, w.top, w.top + t, -0.08, 0.05, INK);
  for (const f of [1 / 3, 2 / 3]) {
    const x = w.left + (w.right - w.left) * f;
    ink.box(x - 0.018, x + 0.018, w.top - 0.42, w.top, -0.03, 0.03, INK);
  }
  ink.box(w.left, w.right, w.top - 0.44, w.top - 0.41, -0.03, 0.03, INK);
  const panel = (w.right - w.left) / 4;
  for (let i = 0; i < 4; i++) {
    const x = w.left + panel * i;
    line([[x + 0.1, 0.16, 0.01], [x + panel - 0.1, 0.16, 0.01], [x + panel - 0.1, 0.76, 0.01], [x + 0.1, 0.76, 0.01]], 2, true);
  }

  // Door case and the light above it.
  const d = DOOR;
  ink.box(d.left - 0.09, d.left, 0, 3.12, -0.12, 0.05, INK);
  ink.box(d.right, d.right + 0.09, 0, 3.12, -0.12, 0.05, INK);
  ink.box(d.left - 0.09, d.right + 0.09, 3.05, 3.14, -0.12, 0.05, INK);
  ink.box(d.left, d.right, d.height, d.height + 0.07, -0.12, 0.05, INK);
  ink.box(d.left - 0.14, d.right + 0.14, -0.05, 0.03, -0.12, 0.34, PAPER);

  // Striped awning with a scalloped edge.
  const stripes = 15;
  const half = 3.3;
  const wide = (half * 2) / stripes;
  const [top, drop, reach] = [3.72, 3.22, 0.78];
  for (let i = 0; i < stripes; i++) {
    const x0 = -half + i * wide;
    const x1 = x0 + wide;
    const color = i % 2 ? PAPER : INK;
    ink.quad([x0, top, 0.02], [x1, top, 0.02], [x1, drop, reach], [x0, drop, reach], color);
    const scallop: P3[] = [[x1, drop, reach], ...Array.from({ length: 11 }, (_, k) => {
      const a = (k / 10) * Math.PI;
      return [(x0 + x1) / 2 + (Math.cos(a) * wide) / 2, drop - 0.1 - Math.sin(a) * 0.12, reach] as P3;
    }), [x0, drop, reach]];
    for (let k = 1; k < scallop.length - 1; k++) ink.tri(scallop[0], scallop[k], scallop[k + 1], color);
    line(scallop, 2, true);
    line([[x0, top, 0.02], [x0, drop, reach]], 1.6);
  }
  line([[half, top, 0.02], [half, drop, reach]]);
  line([[-half, top, 0.02], [half, top, 0.02]]);
  for (const s of [-1, 1]) {
    ink.tri([s * half, top, 0.02], [s * half, drop, 0.02], [s * half, drop, reach], PAPER);
    line([[s * half, top, 0.02], [s * half, drop, 0.02], [s * half, drop, reach]]);
  }
}

function outside(ink: Ink) {
  plant(ink, [-2.72, 0, 0.55], 1.25, 0.4);
  table(ink, -0.9, 1.05);
  chair(ink, -1.6, 1.0, Math.PI / 2 - 0.25);
  chair(ink, -0.2, 1.0, -Math.PI / 2 + 0.25);
  cup(ink, [-1.02, 0.75, 1.16], 1.25);
  cup(ink, [-0.74, 0.75, 1.0], 1.25);

  // Pavement board. Its words are a panel, see Shop.tsx.
  const { x, z } = BOARD;
  const lean = 0.16;
  const [hw, h] = [0.44, 1.18];
  const back = z - 0.42;
  for (const s of [-1, 1]) ink.line([[x + s * hw, h, z - lean], [x + s * hw, 0, back]], { weight: 3 });
  ink.pane([x - hw, 0.05, z], [x + hw, 0.05, z], [x + hw, h, z - lean], [x - hw, h, z - lean], INK, 3);
  for (const s of [-1, 1]) ink.line([[x + s * (hw - 0.03), 0.05, z], [x + s * (hw - 0.03), 0, z]], { weight: 4 });
}
export const BOARD = { x: 3.72, z: 1.05, top: 1.14, lean: Math.atan(0.16 / 1.13) };

/** The inside surface of the front wall. */
const FACE = -0.1;

function interior(ink: Ink, narrow: boolean, wall: string) {
  const { x, back, height } = ROOM;
  // Checkerboard floor.
  const n = 12;
  const size = (x * 2) / n;
  const rows = Math.ceil(-back / size);
  for (let i = 0; i < n; i++)
    for (let j = 0; j < rows; j++) {
      const x0 = -x + i * size;
      const z1 = -j * size;
      const z0 = Math.max(back, z1 - size);
      ink.quad([x0, 0, z1], [x0 + size, 0, z1], [x0 + size, 0, z0], [x0, 0, z0], (i + j) % 2 ? TINT : PAPER);
    }
  ink.pane([-x, height, 0], [x, height, 0], [x, height, back], [-x, height, back], wall);
  for (let z = -1.9; z > back; z -= 2.1) ink.box(-x, x, height - 0.2, height, z - 0.1, z + 0.1, PAPER, INK, 1.8);

  // Side walls with panelling below the pictures.
  for (const s of [-1, 1]) {
    const wx = s * x;
    const at = s * (x - 0.012);
    ink.pane([wx, 0, FACE], [wx, 0, back], [wx, height, back], [wx, height, FACE], wall);
    ink.quad([at, 0, FACE], [at, 0, back], [at, 0.86, back], [at, 0.86, FACE], TINT);
    ink.box(Math.min(wx, wx - s * 0.05), Math.max(wx, wx - s * 0.05), 0.86, 0.94, back, FACE, PAPER);
    ink.box(Math.min(wx, wx - s * 0.03), Math.max(wx, wx - s * 0.03), 0, 0.14, back, FACE, INK);
    for (let z = -0.3; z > back; z -= 0.3) ink.line([[at - s * 0.004, 0.14, z], [at - s * 0.004, 0.86, z]], { weight: 1.1 });
    ink.line([[at, 3.3, FACE], [at, 3.3, back]], { weight: 1.6 });
  }
  ink.pane([-x, 0, back], [x, 0, back], [x, height, back], [-x, height, back], wall);

  // Inside face of the shopfront.
  frontWall(ink, x, height, FACE, wall);
  const w = WINDOW;
  ink.line([[w.left, w.bottom, -0.105], [w.right, w.bottom, -0.105], [w.right, w.top, -0.105], [w.left, w.top, -0.105]], { close: true, weight: 3 });
  ink.line([[-x, 0.14, -0.105], [DOOR.left - 0.1, 0.14, -0.105]]).line([[-x, 0.86, -0.105], [DOOR.left - 0.1, 0.86, -0.105]]);

  counter(ink);
  if (!narrow) {
    shelf(ink, -3.05);
    shelf(ink, 3.05);
    // The long table only fits when the camera keeps to the edges of the room.
    ink.box(-0.55, 0.55, 0.7, 0.76, -7.1, -4.3, PAPER);
    for (const z of [-4.5, -6.9]) for (const s of [-1, 1]) ink.line([[s * 0.42, 0.7, z], [s * 0.5, 0, z]], { weight: 4 });
    for (const z of [-4.9, -5.7, -6.5]) {
      chair(ink, -0.85, z, Math.PI / 2);
      chair(ink, 0.85, z, -Math.PI / 2);
    }
    cup(ink, [-0.3, 0.76, -5], 1.2);
    cup(ink, [0.28, 0.76, -5.8], 1.2);
    ink.turned([[0, 0], [0.07, 0], [0.08, 0.1], [0.04, 0.2], [0.05, 0.24]], [0.02, 0.76, -5.4], INK);
    for (let i = 0; i < 5; i++) leaf(ink, [0.02, 0.98, -5.4], i * 1.3, 0.16, 0.3, 0.035);
  }
  plant(ink, [-3.15, 0, -11.9], 1.45);
  plant(ink, [3.12, 0, -0.62], 1.15, 1);

  // Window seat.
  const seat = -0.75;
  table(ink, seat, -0.98);
  chair(ink, seat + 0.78, -1.02, -Math.PI / 2 + 0.2);
  chair(ink, seat - 0.78, -1.02, Math.PI / 2 - 0.2);
  cup(ink, [seat + 0.15, 0.75, -1.06], 1.3);
  cup(ink, [seat - 0.15, 0.75, -0.94], 1.3);
}

function shelf(ink: Ink, x: number) {
  const back = ROOM.back;
  [1.55, 2.15, 2.75].forEach((y, row) => {
    ink.box(x - 0.42, x + 0.42, y - 0.04, y, back, back + 0.28, INK);
    for (let i = 0; i < 4; i++) {
      const jx = x - 0.3 + i * 0.2;
      if ((i + row) % 3 === 0) cup(ink, [jx, y, back + 0.15], 1.3, false);
      else {
        const h = 0.2 + ((i * 7 + row * 5) % 3) * 0.05;
        ink.turned([[0, 0], [0.07, 0], [0.07, h], [0, h]], [jx, y, back + 0.14], i % 2 ? TINT : PAPER, [2]);
        ink.turned([[0, h], [0.05, h], [0.05, h + 0.04], [0, h + 0.04]], [jx, y, back + 0.14], INK);
      }
    }
  });
}

function counter(ink: Ink) {
  const { left, front, back, top } = COUNTER;
  const right = ROOM.x;
  ink.box(left, right, 0, top - 0.06, back, front, INK);
  ink.box(left - 0.08, right, top - 0.06, top, back - 0.05, front + 0.1, PAPER);
  const face = front + 0.006;
  const pale = { color: PAPER, weight: 1.8 };
  for (let i = 0; i < 7; i++) {
    const x0 = left + 0.1 + i * 0.79;
    if (x0 + 0.69 > right) break;
    ink.line([[x0, 0.16, face], [x0 + 0.69, 0.16, face], [x0 + 0.69, 0.9, face], [x0, 0.9, face]], { ...pale, close: true });
  }

  // Espresso machine.
  const m = { x: -1.05, z: back + 0.33 };
  ink.box(m.x - 0.42, m.x + 0.42, top, top + 0.09, m.z - 0.25, m.z + 0.25, PAPER);
  ink.box(m.x - 0.4, m.x + 0.4, top + 0.09, top + 0.42, m.z - 0.25, m.z - 0.02, PAPER);
  ink.box(m.x - 0.42, m.x + 0.42, top + 0.3, top + 0.44, m.z - 0.25, m.z + 0.2, INK, PAPER, 1.4);
  for (const s of [-1, 1]) {
    ink.turned([[0.045, 0.22], [0.05, 0.3]], [m.x + s * 0.18, top, m.z + 0.1], INK);
    ink.line([[m.x + s * 0.18, top + 0.23, m.z + 0.13], [m.x + s * 0.18, top + 0.21, m.z + 0.33]], { weight: 5 });
    cup(ink, [m.x + s * 0.18, top + 0.09, m.z + 0.1], 1, false);
  }
  for (let i = 0; i < 5; i++) cup(ink, [m.x - 0.3 + i * 0.15, top + 0.44, m.z - 0.02], 0.95, false);

  // Cake dome.
  ink.turned([[0, 0], [0.09, 0], [0.03, 0.03], [0.03, 0.09], [0.19, 0.11], [0.19, 0.13], [0, 0.13]], [-0.2, top, -10.3], PAPER, [5]);
  ink.turned([[0, 0.13], [0.13, 0.13], [0.13, 0.22], [0, 0.22]], [-0.2, top, -10.3], TINT, [2]);
  const dome = (a: number): P3[] => Array.from({ length: 13 }, (_, i) => {
    const t = (i / 12) * Math.PI;
    return [-0.2 + Math.cos(t) * 0.165 * Math.cos(a), top + 0.13 + Math.sin(t) * 0.21, -10.3 + Math.cos(t) * 0.165 * Math.sin(a)];
  });
  ink.line(dome(0), { weight: 2 }).line(dome(Math.PI / 2), { weight: 1.2, color: FAINT });
  ink.turned([[0, 0.34], [0.02, 0.34], [0.025, 0.375], [0, 0.39]], [-0.2, top, -10.3], INK);

  // The till. Its receipt is a panel, see Shop.tsx.
  const { x, z, slot } = TILL;
  ink.box(x - 0.34, x + 0.34, top, top + 0.12, z - 0.24, z + 0.24, INK, PAPER, 1.6);
  ink.box(x - 0.3, x + 0.3, top + 0.12, slot - 0.012, z - 0.2, z + 0.1, PAPER);
  ink.box(x - 0.24, x + 0.24, slot - 0.03, slot, z - 0.05, z + 0.03, INK);
  for (let i = 0; i < 9; i++)
    ink.box(x - 0.2 + (i % 5) * 0.09, x - 0.14 + (i % 5) * 0.09, top + 0.12, top + 0.15, z + 0.13 + Math.floor(i / 5) * 0.05, z + 0.165 + Math.floor(i / 5) * 0.05, i % 4 ? PAPER : INK, INK, 1.4);

  // Loyalty cards and a tip jar.
  ink.turned([[0, 0], [0.08, 0], [0.085, 0.2], [0.075, 0.22]], [2.35, top, -10.25], PAPER, [3]);
  ink.turned([[0, 0.005], [0.074, 0.005], [0.078, 0.08], [0, 0.085]], [2.35, top, -10.25], TINT, [2]);
  cup(ink, [2.75, top, -10.2], 1.3);
}

function makeCat() {
  const ink = new Ink();
  const s = 0.0086;
  const at: P3 = [-655 * s, 548 * s, 0];
  ink.line(svgLine("M668 540q26 2 24-22q-2-10-9-8", s, [at[0], at[1], -0.004]).slice(0, -1), { weight: 5 });
  ink.shape(svgShape("M640 548q-22-2-20-24q2-18 16-22l-2-16 9 6h9l9-6-2 16q14 8 12 28q-2 18-18 18z"), at, INK, { scale: s });
  const group = new THREE.Group();
  group.add(ink.build());
  const whites = new Ink();
  const eye = (cx: number, r: number, z: number, target: Ink, color: string) =>
    target.shape(new THREE.Shape().absarc(0, 0, r, 0, Math.PI * 2), [(cx - 655) * s, (548 - 511) * s, z], color, { weight: 0 });
  eye(640, 5 * s, 0.006, whites, PAPER);
  eye(656, 5 * s, 0.006, whites, PAPER);
  const pupils = new Ink();
  eye(640, 2.5 * s, 0.012, pupils, INK);
  eye(656, 2.5 * s, 0.012, pupils, INK);
  const eyes = new THREE.Group();
  eyes.add(whites.build());
  const look = pupils.build();
  eyes.add(look);
  // Blinking squashes the eyes around their own height.
  const h = (548 - 511) * s;
  eyes.position.y = h;
  eyes.children.forEach((c) => (c.position.y = -h));
  group.add(eyes);
  return { group, eyes, look, lookY: -h };
}

function makeDoor() {
  const group = new THREE.Group();
  group.position.set(DOOR.right, 0, -0.02);
  const ink = new Ink();
  const w = DOOR.right - DOOR.left;
  const h = DOOR.height;
  // A frame around an open pane, so the room shows through the glass.
  ink.box(-w, -w + 0.12, 0.02, h, -0.05, 0, INK, PAPER, 1.4);
  ink.box(-0.12, 0, 0.02, h, -0.05, 0, INK, PAPER, 1.4);
  ink.box(-w + 0.12, -0.12, h - 0.13, h, -0.05, 0, INK, PAPER, 1.4);
  ink.box(-w + 0.12, -0.12, 0.02, 0.72, -0.05, 0, INK, PAPER, 1.4);
  ink.line([[-w + 0.24, 0.16, 0.005], [-0.24, 0.16, 0.005], [-0.24, 0.6, 0.005], [-w + 0.24, 0.6, 0.005]], { close: true, color: PAPER, weight: 1.6 });
  ink.box(-w + 0.04, -w + 0.08, 0.95, 1.35, 0, 0.05, PAPER);
  ink.line([[-w / 2 - 0.17, 1.83, 0.012], [-w / 2, 2.05, 0.012], [-w / 2 + 0.17, 1.83, 0.012]], { weight: 1.6 });
  ink.box(-w / 2 - 0.23, -w / 2 + 0.23, 1.62, 1.83, -0.005, 0.01, PAPER, INK, 2.6);
  group.add(ink.build());
  return group;
}

function makeSign() {
  const ink = new Ink();
  const [w, h] = [2.86, 0.86];
  ink.box(-w, w, -h, 0, -0.06, 0.06, PAPER);
  ink.box(-w - 0.05, w + 0.05, 0, 0.1, -0.1, 0.12, INK);
  ink.line([[-w + 0.09, -h + 0.09, 0.066], [w - 0.09, -h + 0.09, 0.066], [w - 0.09, -0.08, 0.066], [-w + 0.09, -0.08, 0.066]], { close: true, weight: 1.4 });
  const group = new THREE.Group();
  group.add(ink.build());
  group.position.set(0, FRONT.top, 0.16);
  return group;
}

function makeLamp(x: number, z: number, drop: number) {
  const group = new THREE.Group();
  group.position.set(x, ROOM.height, z);
  const ink = new Ink();
  ink.line([[0, 0, 0], [0, -drop, 0]], { weight: 2 });
  ink.turned([[0.27, -drop - 0.24], [0.25, -drop - 0.16], [0.13, -drop - 0.04], [0.04, -drop]], [0, 0, 0], INK);
  ink.turned([[0, -drop - 0.33], [0.06, -drop - 0.31], [0.085, -drop - 0.25], [0.06, -drop - 0.19]], [0, 0, 0], LAMP);
  group.add(ink.build());
  return group;
}

export type Art = { group: THREE.Group; tilt: number };

function makeArt(index: number, texture: THREE.Texture): Art {
  const { side, z } = HANGING[index];
  const { width: w, height: h } = FRAME;
  const ink = new Ink();
  const [hw, hh] = [w / 2, h / 2];
  ink.box(-hw, hw, -hh, hh, 0, 0.05, INK, PAPER, 1);
  ink.quad([-hw + 0.035, -hh + 0.035, 0.052], [hw - 0.035, -hh + 0.035, 0.052], [hw - 0.035, hh - 0.035, 0.052], [-hw + 0.035, hh - 0.035, 0.052], PAPER);
  const group = new THREE.Group();
  group.add(ink.build());
  const [iw, ih] = [w - 0.17, h - 0.17];
  const picture = new THREE.Mesh(new THREE.PlaneGeometry(iw, ih), new THREE.MeshBasicMaterial({ map: texture }));
  picture.position.z = 0.056;
  picture.renderOrder = 1;
  group.add(picture);
  const wire = new Ink().line([[-0.4, hh, 0.01], [0, 3.3 - FRAME.y, 0.01], [0.4, hh, 0.01]], { weight: 1.4 });
  group.add(wire.build());
  // Turn about the picture rail, the way a hung frame really moves.
  const hang = new THREE.Group();
  hang.position.set(side * (ROOM.x - 0.02), 3.3, z);
  hang.rotation.y = side < 0 ? Math.PI / 2 : -Math.PI / 2;
  group.position.y = FRAME.y - 3.3;
  const swing = new THREE.Group();
  swing.add(group);
  hang.add(swing);
  hang.userData.art = index;
  group.userData.hang = hang;
  return { group: swing, tilt: [0.022, -0.026, 0.018, -0.02, 0.026, -0.022][index] };
}

const WIDE = 1440;

/** Screenshots load as they are. Line drawings are rasterised at the same size. */
function loadPicture(src: string, onLoad: () => void) {
  const canvas = document.createElement("canvas");
  canvas.width = WIDE;
  canvas.height = 904;
  const ctx = canvas.getContext("2d")!;
  ctx.fillStyle = TINT;
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 8;
  const image = new Image();
  image.onload = () => {
    ctx.drawImage(image, 0, 0, canvas.width, canvas.height);
    texture.needsUpdate = true;
    onLoad();
  };
  image.src = src;
  return texture;
}

export function buildShop({ narrow, night, onLoad }: { narrow: boolean; night: boolean; onLoad: () => void }) {
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(PAPER);

  const ink = new Ink();
  street(ink);
  shopfront(ink);
  outside(ink);
  interior(ink, narrow, night ? GLOW : PAPER);
  scene.add(ink.build());

  const sign = makeSign();
  const door = makeDoor();
  const lamps = [makeLamp(-0.9, -3.4, 0.6), makeLamp(0.9, -5.7, 0.6), makeLamp(-0.9, -8, 0.6)];
  const art = projects.map((p, i) => makeArt(i, loadPicture(p.image.src, onLoad)));
  const cat = makeCat();
  scene.add(sign, door, ...lamps, cat.group);
  for (const a of art) scene.add(a.group.parent!);

  // The board behind the counter is sized to its text once that has been measured.
  const boardInk = new Ink();
  boardInk.box(-0.5, 0.5, -0.5, 0.5, -0.04, 0.03, INK);
  const board = boardInk.build();
  scene.add(board);

  const steam = [0, 1, 2].map((frame) => {
    const s = new Ink();
    const wisp = (x: number, y: number, z: number, size: number) => {
      for (const o of [-0.022, 0.022])
        s.line(
          Array.from({ length: 12 }, (_, i) => [x + (o + Math.sin(i * 0.75 + frame * 2.1 + o * 40) * 0.013) * size, y + i * 0.017 * size, z] as P3),
          { weight: 1.8 },
        );
    };
    wisp(-0.6, 0.9, -1.06, 1.3);
    wisp(-0.9, 0.9, -0.94, 1.3);
    wisp(-1.02, 0.9, 1.16, 1.3);
    wisp(2.75, COUNTER.top + 0.14, -10.2, 1.3);
    const g = s.build();
    scene.add(g);
    return g;
  });

  const moveCat = (spot: Spot, onTable: boolean) => {
    const [x, y, z] = spot === "sill" && onTable ? [-0.75, 0.75, -0.72] : CAT[spot];
    cat.group.position.set(x, y, z);
  };

  return { scene, sign, door, lamps, art, cat, board, steam, moveCat };
}

export type Shop = ReturnType<typeof buildShop>;

export function disposeShop(shop: Shop) {
  shop.scene.traverse((o) => {
    if (!(o instanceof THREE.Mesh)) return;
    o.geometry.dispose();
    const map = (o.material as THREE.MeshBasicMaterial).map;
    if (map) {
      map.dispose();
      (o.material as THREE.Material).dispose();
    }
  });
}
