/**
 * The stairwell. It is a real 3D model seen by an isometric camera, so every
 * stair, landing and door shares the same three axes.
 */
import * as THREE from "three";
import type { Door } from "@/content/site";
import { INK, PAPER, RED, RISE, RUN, RUST, STONE, Solid, redLine, solidMaterial, type P3, type RedLine } from "./solid";

const WIDE = 0.86; // stair width
export const DOOR = { width: 0.92, height: 1.86, frame: 0.1 };

/** Which way a door looks: out along +x or +z. Those are the two sides the camera sees. */
type Facing = "x" | "z";
type Landing = { at: P3; wx: number; wz: number };
type Step = { to: string; from: string; go: "-x" | "-z" | "+x" | "+z"; steps: number; wx?: number; wz?: number; shift?: number };

type Plan = { start: { name: string; wx: number; wz: number }; build: Step[]; doors: Record<Door, [string, Facing]> };

/** Landings are placed by the flights that lead to them. -x and -z climb, +x and +z go down. */
const wide: Plan = {
  start: { name: "hub", wx: 1.7, wz: 1.5 },
  build: [
    { from: "hub", to: "about", go: "-x", steps: 13, wx: 1.6, wz: 1.7 },
    { from: "hub", to: "turn", go: "-z", steps: 6, wx: 1.3, wz: 1.3 },
    { from: "turn", to: "services", go: "-x", steps: 6, wx: 1.4, wz: 1.6 },
    { from: "turn", to: "work", go: "+x", steps: 13, wx: 1.7, wz: 1.7 },
    { from: "hub", to: "playground", go: "+z", steps: 8, wx: 1.7, wz: 1.7 },
    { from: "hub", to: "entry", go: "+x", steps: 6, wx: 1.7, wz: 1.3 },
  ],
  doors: { work: ["work", "z"], services: ["services", "x"], about: ["about", "x"], playground: ["playground", "x"] },
};
const narrow: Plan = {
  start: { name: "entry", wx: 1.2, wz: 1.3 },
  build: [
    { from: "entry", to: "work", go: "-z", steps: 5, wx: 1.5, wz: 1.4 },
    { from: "work", to: "services", go: "-x", steps: 6, wx: 1.4, wz: 1.5 },
    { from: "services", to: "about", go: "-z", steps: 6, wx: 1.5, wz: 1.4 },
    { from: "about", to: "playground", go: "-x", steps: 6, wx: 1.4, wz: 1.5 },
  ],
  doors: { work: ["work", "z"], services: ["services", "x"], about: ["about", "z"], playground: ["playground", "x"] },
};

function lay(plan: Plan) {
  const landings: Record<string, Landing> = { [plan.start.name]: { at: [0, 0, 0], wx: plan.start.wx, wz: plan.start.wz } };
  const solid = new Solid();
  const parent: Record<string, { from: string; path: P3[] }> = {};
  for (const s of plan.build) {
    const a = landings[s.from];
    const along = s.go[1] as "x" | "z";
    const up = s.go[0] === "-";
    const [wx, wz] = [s.wx ?? 1.4, s.wz ?? 1.4];
    const k = along === "x" ? 0 : 2;
    const half = (l: { wx: number; wz: number }) => (along === "x" ? l.wx : l.wz) / 2;
    const length = (s.steps - 1) * RUN;
    const shift = s.shift ?? 0;
    const to: P3 = [...a.at];
    to[k] += (up ? -1 : 1) * (half(a) + length + half({ wx, wz }));
    to[k === 0 ? 2 : 0] += shift;
    to[1] += (up ? 1 : -1) * s.steps * RISE;
    landings[s.to] = { at: to, wx, wz };
    // Drawn from the lower landing, whichever end that is.
    const low = up ? a.at : to;
    const foot: P3 = [...low];
    foot[k] -= up ? half(a) : half({ wx, wz });
    foot[k === 0 ? 2 : 0] = to[k === 0 ? 2 : 0];
    solid.flight(foot, along, s.steps, WIDE);

    // The line's way along this flight, on the surface of every step.
    const path: P3[] = [foot];
    for (let i = 0; i < s.steps; i++) {
      const p: P3 = [...path[path.length - 1]];
      const top: P3 = [p[0], p[1] + RISE, p[2]];
      path.push(top);
      if (i < s.steps - 1) {
        const next: P3 = [...top];
        next[k] -= RUN;
        path.push(next);
      }
    }
    parent[s.to] = { from: s.from, path: up ? path : path.reverse() };
  }
  for (const l of Object.values(landings)) solid.slab(l.at, l.wx, l.wz);
  return { landings, solid, parent };
}

function chain(name: string, parent: ReturnType<typeof lay>["parent"], root: string): string[] {
  const up = [name];
  while (up[0] !== root) up.unshift(parent[up[0]].from);
  return up;
}

/** From the entrance to the foot of a door, turning only at right angles. */
function route(plan: Plan, laid: ReturnType<typeof lay>, target: string, foot: P3): P3[] {
  const root = plan.start.name;
  const [a, b] = [chain("entry", laid.parent, root), chain(target, laid.parent, root)];
  while (a.length > 1 && b.length > 1 && a[1] === b[1]) {
    a.shift();
    b.shift();
  }
  const points: P3[] = [laid.landings.entry.at];
  const join = (p: P3) => {
    const q = points[points.length - 1];
    if (Math.abs(q[0] - p[0]) > 1e-4 && Math.abs(q[2] - p[2]) > 1e-4) points.push([p[0], q[1], q[2]]);
    points.push(p);
  };
  for (const n of [...a].slice(1).reverse()) [...laid.parent[n].path].reverse().forEach(join);
  if (a.length > 1 || b.length > 1) join(laid.landings[a[0]].at);
  for (const n of b.slice(1)) {
    join(laid.landings[laid.parent[n].from].at);
    laid.parent[n].path.forEach(join);
  }
  join(laid.landings[target].at);
  join(foot);
  return points.map(([x, y, z]) => [x, y + 0.012, z]);
}

function halfDots() {
  // The red paper has a fine two-colour print on it.
  const c = document.createElement("canvas");
  c.width = c.height = 48;
  const g = c.getContext("2d")!;
  g.fillStyle = RED;
  g.fillRect(0, 0, 48, 48);
  for (let x = 0; x < 48; x += 12)
    for (let y = 0; y < 48; y += 12) {
      g.fillStyle = "#f56a2a";
      g.beginPath();
      g.arc(x + 3, y + 3, 2.1, 0, 7);
      g.fill();
      g.fillStyle = "#dc3c1a";
      g.beginPath();
      g.arc(x + 9, y + 9, 2.1, 0, 7);
      g.fill();
    }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.anisotropy = 8;
  return t;
}

/** A door that stands on its own. Its hinge is on the side furthest from the viewer. */
export function makeDoor(facing: Facing, solids: THREE.Material, inside: THREE.Material) {
  const { width: w, height: h, frame: f } = DOOR;
  const group = new THREE.Group();
  const away = facing === "z" ? -1 : 1; // hinge side in the door's own x
  group.rotation.y = facing === "z" ? 0 : Math.PI / 2;
  const deep = 0.16;
  const paint = { front: PAPER, side: STONE };
  const frame = new Solid()
    .box([-w / 2 - f, 0, -deep], [-w / 2, h + f, 0], paint)
    .box([w / 2, 0, -deep], [w / 2 + f, h + f, 0], paint)
    .box([-w / 2, h, -deep], [w / 2, h + f, 0], paint);
  group.add(frame.build(solids));

  const pane = new THREE.Mesh(new THREE.PlaneGeometry(w, h), inside);
  pane.position.set(0, h / 2, -0.045);
  group.add(pane);

  const leaf = new THREE.Group();
  leaf.position.set((away * w) / 2, 0, -0.02);
  const thick = 0.05;
  const [x0, x1] = away < 0 ? [0, w] : [-w, 0];
  leaf.add(new Solid().box([x0, 0.01, -thick], [x1, h, 0], { top: RUST, front: RED, side: RUST }).build(solids));
  const dots = halfDots();
  dots.repeat.set(w * 8, h * 8);
  const face = new THREE.MeshBasicMaterial({ map: dots });
  for (const z of [0.002, -thick - 0.002]) {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), face);
    m.position.set((x0 + x1) / 2, h / 2, z);
    if (z < 0) m.rotation.y = Math.PI;
    leaf.add(m);
    const trim = new Solid();
    const s = z < 0 ? -1 : 1;
    const line = 0.024;
    for (const [y0, y1] of [[0.17, 0.82], [1.02, h - 0.15]]) {
      const [l, r] = [x0 + 0.14, x1 - 0.14];
      const zz = z + s * 0.003;
      const strip = (ax: number, ay: number, bx: number, by: number) => trim.quad([ax, ay, zz], [bx, ay, zz], [bx, by, zz], [ax, by, zz], PAPER);
      strip(l, y0, r, y0 + line);
      strip(l, y1 - line, r, y1);
      strip(l, y0, l + line, y1);
      strip(r - line, y0, r, y1);
    }
    leaf.add(trim.build(solids));
    const knobAt = away < 0 ? x1 - 0.09 : x0 + 0.09;
    for (const [r, c, out] of [[0.055, PAPER, 0.006], [0.034, INK, 0.009]] as const) {
      const knob = new THREE.Mesh(new THREE.CircleGeometry(r, 24), new THREE.MeshBasicMaterial({ color: c }));
      knob.position.set(knobAt, 0.92, z + s * out);
      if (s < 0) knob.rotation.y = Math.PI;
      leaf.add(knob);
    }
  }
  group.add(leaf);
  return { group, leaf, pane, swing: (open: number) => void (leaf.rotation.y = away * open * 1.9) };
}

/** Light falling out of an open door, on the landing. */
function makeSpill(color: string) {
  const w = DOOR.width;
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute([-w / 2, 0, 0, w / 2, 0, 0, w / 2 + 0.12, 0, 1, -w / 2 - 0.12, 0, 1], 3));
  g.setIndex([0, 2, 1, 0, 3, 2]);
  const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0, depthWrite: false, side: THREE.DoubleSide }));
  m.position.y = 0.008;
  return m;
}

export type StairDoor = {
  id: Door;
  facing: Facing;
  swing: (open: number) => void;
  spill: THREE.Mesh<THREE.BufferGeometry, THREE.MeshBasicMaterial>;
  line: RedLine;
  centre: THREE.Vector3;
  corners: THREE.Vector3[];
};

export function buildStairs(isNarrow: boolean, skyPane: THREE.Material) {
  const plan = isNarrow ? narrow : wide;
  const laid = lay(plan);
  const solids = solidMaterial();
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(INK);
  scene.add(laid.solid.build(solids));
  const lit = new THREE.MeshBasicMaterial({ color: PAPER });
  const points = [...laid.solid.points];

  const list = (Object.keys(plan.doors) as Door[]).map((id): StairDoor => {
    const [name, facing] = plan.doors[id];
    const l = laid.landings[name];
    const door = makeDoor(facing, solids, id === "work" ? skyPane : lit);
    const back = 0.14; // how far the frame stands from the landing's back edge
    const at: P3 = facing === "z" ? [l.at[0], l.at[1], l.at[2] - l.wz / 2 + back + 0.1] : [l.at[0] - l.wx / 2 + back + 0.1, l.at[1], l.at[2]];
    door.group.position.set(...at);
    scene.add(door.group);
    const spill = makeSpill(id === "work" ? "#a9d2ff" : "#fff3cf");
    const reach = (facing === "z" ? l.at[2] + l.wz / 2 - at[2] : l.at[0] + l.wx / 2 - at[0]) - 0.02;
    spill.scale.z = Math.min(reach, 1.1);
    door.group.add(spill);
    door.group.updateMatrixWorld(true);
    const { width: w, height: h, frame: f } = DOOR;
    const corners = [[-1, 0], [1, 0], [1, 1], [-1, 1]].map(([sx, sy]) => new THREE.Vector3(sx * (w / 2 + f), sy * (h + f), 0).applyMatrix4(door.group.matrixWorld));
    points.push(...corners);
    const line = redLine(route(plan, laid, name, at), 0.05);
    scene.add(line.mesh);
    return { id, facing, swing: door.swing, spill, line, centre: new THREE.Vector3(0, h / 2, 0).applyMatrix4(door.group.matrixWorld), corners };
  });

  const panels = addPanels(scene, solids, points, isNarrow);
  return { scene, points, doors: list, panels };
}

/** Loose panels in the space around the stairs. They hang on the same two wall planes as the doors. */
function addPanels(scene: THREE.Scene, solids: THREE.Material, points: THREE.Vector3[], isNarrow: boolean) {
  // across and up are fractions of the drawing, measured on screen from its bottom left.
  type Panel = { across: number; up: number; facing: Facing; w: number; h: number; red: boolean };
  const p = (across: number, up: number, facing: Facing, w: number, h: number, red: boolean): Panel => ({ across, up, facing, w, h, red });
  const list = isNarrow
    ? [p(-0.2, 0.32, "x", 0.6, 0.9, true), p(1.22, 0.5, "z", 0.5, 0.5, false), p(1.16, 0.12, "z", 0.55, 0.8, true), p(-0.2, 0.66, "x", 0.4, 0.55, false)]
    : [p(-0.03, 0.5, "x", 0.8, 1.1, true), p(-0.04, 0.24, "x", 0.5, 0.5, false), p(0.27, 0.88, "x", 0.42, 0.62, false), p(1.09, 0.2, "z", 0.6, 0.85, true), p(1.1, 0.5, "z", 0.5, 0.7, true), p(0.86, 0.06, "z", 0.4, 0.4, false), p(0.5, 0.06, "x", 0.42, 0.6, true)];
  const right = new THREE.Vector3(1, 0, -1).normalize();
  const up = new THREE.Vector3(-1, 2, -1).normalize();
  const sight = new THREE.Vector3(1, 1, 1).normalize();
  const middle = new THREE.Box3().setFromPoints(points).getCenter(new THREE.Vector3()).dot(sight);
  const range = (axis: THREE.Vector3) => {
    const all = points.map((v) => v.dot(axis));
    return [Math.min(...all), Math.max(...all)];
  };
  const [[x0, x1], [y0, y1]] = [range(right), range(up)];
  return list.map((o) => {
    const solid = new Solid().box([-o.w / 2, -o.h / 2, -0.09], [o.w / 2, o.h / 2, 0], o.red ? { top: "#ff7a4f", front: RED, side: RUST } : { side: STONE, front: PAPER });
    const [x, y, t] = [o.w / 2 - 0.07, o.h / 2 - 0.07, 0.018];
    const ink = o.red ? "#ff8a60" : "#a5a198";
    const strip = (ax: number, ay: number, bx: number, by: number) => solid.quad([ax, ay, 0.003], [bx, ay, 0.003], [bx, by, 0.003], [ax, by, 0.003], ink);
    strip(-x, -y, x, -y + t);
    strip(-x, y - t, x, y);
    strip(-x, -y, -x + t, y);
    strip(x - t, -y, x, y);
    const mesh = solid.build(solids);
    mesh.rotation.y = o.facing === "x" ? Math.PI / 2 : 0;
    mesh.position.copy(right).multiplyScalar(x0 + (x1 - x0) * o.across).addScaledVector(up, y0 + (y1 - y0) * o.up);
    // A little behind the middle of the stairs, so they keep their places when the view turns.
    mesh.position.addScaledVector(sight, middle - 2.5);
    scene.add(mesh);
    return { mesh, y: mesh.position.y };
  });
}
export type Stairs = ReturnType<typeof buildStairs>;

/** Loose stairs that drift through the sky. */
export function looseStairs(steps: number, along: "x" | "z", material: THREE.Material) {
  const solid = new Solid();
  const length = (steps - 1) * RUN;
  solid.flight(along === "x" ? [length / 2, 0, 0] : [0, 0, length / 2], along, steps, 1);
  const end = -length / 2 - 0.6;
  const top = steps * RISE;
  solid.slab(along === "x" ? [end, top, 0] : [0, top, end], along === "x" ? 1.2 : 1, along === "x" ? 1 : 1.2);
  return solid.build(material);
}
