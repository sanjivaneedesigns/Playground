/**
 * Draws solid shapes as ink drawings: flat fills plus lines that keep the same weight at any
 * distance. Everything added to one Ink becomes three draw calls.
 */
import * as THREE from "three";
import { LineMaterial } from "three/addons/lines/LineMaterial.js";
import { LineSegments2 } from "three/addons/lines/LineSegments2.js";
import { LineSegmentsGeometry } from "three/addons/lines/LineSegmentsGeometry.js";
import { INK, PAPER } from "./plan";

export type P3 = readonly [number, number, number];
export type P2 = readonly [number, number];

const lineMaterials = new Map<string, LineMaterial>();
const outline = new THREE.ShaderMaterial({
  side: THREE.BackSide,
  uniforms: { size: { value: new THREE.Vector2(1, 1) }, weight: { value: 2 }, ink: { value: new THREE.Color(INK) } },
  // Pushes the back faces out by a fixed number of pixels, which draws a silhouette.
  vertexShader: `
    uniform vec2 size; uniform float weight;
    void main() {
      vec4 p = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      vec3 n = normalMatrix * normal;
      vec2 d = length(n.xy) > 0.0001 ? normalize(n.xy) : vec2(0.0);
      p.xy += d * weight * 2.0 / size * p.w;
      gl_Position = p;
    }`,
  fragmentShader: `
    uniform vec3 ink;
    void main() {
      gl_FragColor = vec4(ink, 1.0);
      #include <colorspace_fragment>
    }`,
});
const fill = new THREE.MeshBasicMaterial({
  vertexColors: true,
  side: THREE.DoubleSide,
  polygonOffset: true,
  polygonOffsetFactor: 1,
  polygonOffsetUnits: 2,
});

function lineMaterial(color: string, weight: number) {
  const key = `${color}/${weight}`;
  let m = lineMaterials.get(key);
  if (!m) lineMaterials.set(key, (m = new LineMaterial({ color, linewidth: weight })));
  return m;
}

/** Call on resize. `scale` thins every line a little on small screens. */
export function setInkSize(width: number, height: number, scale: number) {
  outline.uniforms.size.value.set(width, height);
  outline.uniforms.weight.value = 2 * scale;
  for (const [key, m] of lineMaterials) {
    m.resolution.set(width, height);
    m.linewidth = Number(key.split("/")[1]) * scale;
  }
}

const colors = new Map<string, THREE.Color>();
const toColor = (hex: string) => {
  let c = colors.get(hex);
  if (!c) colors.set(hex, (c = new THREE.Color(hex)));
  return c;
};

export class Ink {
  private position: number[] = [];
  private color: number[] = [];
  private lines = new Map<string, number[]>();
  private hullPosition: number[] = [];
  private hullNormal: number[] = [];

  tri(a: P3, b: P3, c: P3, color: string) {
    this.position.push(...a, ...b, ...c);
    const { r, g, b: bl } = toColor(color);
    for (let i = 0; i < 3; i++) this.color.push(r, g, bl);
    return this;
  }

  quad(a: P3, b: P3, c: P3, d: P3, color = PAPER) {
    return this.tri(a, b, c, color).tri(a, c, d, color);
  }

  line(points: P3[], { color = INK, weight = 2.2, close = false } = {}) {
    const key = `${color}/${weight}`;
    let list = this.lines.get(key);
    if (!list) this.lines.set(key, (list = []));
    for (let i = 1; i < points.length; i++) list.push(...points[i - 1], ...points[i]);
    if (close) list.push(...points[points.length - 1], ...points[0]);
    return this;
  }

  /** An outlined four-sided face. */
  pane(a: P3, b: P3, c: P3, d: P3, color = PAPER, weight = 2.2, ink = INK) {
    return this.quad(a, b, c, d, color).line([a, b, c, d], { close: true, weight, color: ink });
  }

  box(x0: number, x1: number, y0: number, y1: number, z0: number, z1: number, color = PAPER, ink = INK, weight = 2.2) {
    const p = (x: number, y: number, z: number): P3 => [x, y, z];
    const [a, b, c, d] = [p(x0, y0, z1), p(x1, y0, z1), p(x1, y1, z1), p(x0, y1, z1)];
    const [e, f, g, h] = [p(x0, y0, z0), p(x1, y0, z0), p(x1, y1, z0), p(x0, y1, z0)];
    this.quad(a, b, c, d, color).quad(e, f, g, h, color).quad(a, d, h, e, color).quad(b, c, g, f, color);
    this.quad(d, c, g, h, color).quad(a, b, f, e, color);
    const style = { color: ink, weight, close: true };
    this.line([a, b, c, d], style).line([e, f, g, h], style);
    for (const [s, t] of [[a, e], [b, f], [c, g], [d, h]]) this.line([s, t], { color: ink, weight });
    return this;
  }

  /** A flat shape in a plane that faces +z, or +x when `side` is set. */
  shape(shape: THREE.Shape, at: P3, color = PAPER, { weight = 2.2, ink = INK, scale = 1 } = {}) {
    const { shape: outer } = shape.extractPoints(14);
    const put = (p: THREE.Vector2): P3 => [at[0] + p.x * scale, at[1] + p.y * scale, at[2]];
    for (const [a, b, c] of THREE.ShapeUtils.triangulateShape(outer, [])) this.tri(put(outer[a]), put(outer[b]), put(outer[c]), color);
    if (weight) this.line(outer.map(put), { close: true, weight, color: ink });
    return this;
  }

  /** A turned object, like a cup or a lamp. Profile points are [radius, height] from the bottom up. */
  turned(profile: P2[], at: P3, color = PAPER, rims: number[] = [], segments = 28) {
    const geometry = new THREE.LatheGeometry(profile.map(([r, y]) => new THREE.Vector2(r, y)), segments);
    geometry.translate(...at);
    const flat = geometry.toNonIndexed();
    const p = flat.attributes.position.array;
    const n = flat.attributes.normal.array;
    const { r, g, b } = toColor(color);
    for (let i = 0; i < p.length; i++) {
      this.position.push(p[i]);
      this.hullPosition.push(p[i]);
      this.hullNormal.push(n[i]);
      if (i % 3 === 0) this.color.push(r, g, b);
    }
    for (const i of rims) this.ring(profile[i][0], [at[0], at[1] + profile[i][1], at[2]]);
    geometry.dispose();
    flat.dispose();
    return this;
  }

  ring(radius: number, at: P3, style: { color?: string; weight?: number } = {}) {
    const points: P3[] = [];
    for (let i = 0; i <= 32; i++) {
      const a = (i / 32) * Math.PI * 2;
      points.push([at[0] + Math.cos(a) * radius, at[1], at[2] + Math.sin(a) * radius]);
    }
    return this.line(points, style);
  }

  build() {
    const group = new THREE.Group();
    if (this.position.length) {
      const g = new THREE.BufferGeometry();
      g.setAttribute("position", new THREE.Float32BufferAttribute(this.position, 3));
      g.setAttribute("color", new THREE.Float32BufferAttribute(this.color, 3));
      group.add(new THREE.Mesh(g, fill));
    }
    if (this.hullPosition.length) {
      const g = new THREE.BufferGeometry();
      g.setAttribute("position", new THREE.Float32BufferAttribute(this.hullPosition, 3));
      g.setAttribute("normal", new THREE.Float32BufferAttribute(this.hullNormal, 3));
      group.add(new THREE.Mesh(g, outline));
    }
    for (const [key, points] of this.lines) {
      const [color, weight] = key.split("/");
      const g = new LineSegmentsGeometry().setPositions(points);
      const segments = new LineSegments2(g, lineMaterial(color, Number(weight)));
      segments.raycast = () => {};
      group.add(segments);
    }
    return group;
  }
}
