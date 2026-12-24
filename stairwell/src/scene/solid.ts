/** Flat-coloured solids, in the poster's palette. Everything on the stairs is made from these. */
import * as THREE from "three";

export const INK = "#1d1c1c";
export const PAPER = "#ebe8e0";
export const SHADE = "#c3c0b8";
export const STONE = "#8f8b82";
export const RED = "#ee4a24";
export const RUST = "#b5341a";

export type P3 = [number, number, number];
type Paint = { color: string; weave?: boolean };
const weave: Paint = { color: "#77736b", weave: true };

/** One material for every solid. `weave` faces get the woven texture from the poster. */
export function solidMaterial() {
  return new THREE.ShaderMaterial({
    side: THREE.DoubleSide,
    uniforms: { haze: { value: new THREE.Color("#fff") }, hazeBy: { value: 0 } },
    vertexShader: `
      attribute vec3 tone; attribute vec3 cloth;
      varying vec3 vTone; varying vec3 vCloth;
      void main() {
        vTone = tone; vCloth = cloth;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }`,
    fragmentShader: `
      uniform vec3 haze; uniform float hazeBy;
      varying vec3 vTone; varying vec3 vCloth;
      float stripe(float v) {
        float w = fwidth(v) * 0.75;
        float f = abs(fract(v) - 0.5);
        float line = smoothstep(0.25 - w, 0.25 + w, f);
        return mix(line, 0.5, smoothstep(0.35, 0.7, w));
      }
      void main() {
        vec3 c = vTone;
        if (vCloth.z > 0.5) c *= (1.0 - 0.48 * stripe(vCloth.x)) * (1.0 - 0.42 * stripe(vCloth.y));
        gl_FragColor = vec4(mix(c, haze, hazeBy), 1.0);
        #include <colorspace_fragment>
      }`,
  });
}

const CLOTH = 13; // threads per unit

export class Solid {
  private position: number[] = [];
  private tone: number[] = [];
  private cloth: number[] = [];
  /** Every corner, for working out how much room the drawing needs. */
  readonly points: THREE.Vector3[] = [];

  quad(a: P3, b: P3, c: P3, d: P3, paint: Paint | string) {
    const p = typeof paint === "string" ? { color: paint } : paint;
    const rgb = new THREE.Color(p.color).toArray();
    // The weave runs along the two axes the face spans.
    const flatX = a[0] === b[0] && b[0] === c[0] && c[0] === d[0];
    for (const v of [a, b, c, a, c, d]) {
      this.position.push(...v);
      this.tone.push(...rgb);
      this.cloth.push((flatX ? v[2] : v[0]) * CLOTH, v[1] * CLOTH, p.weave ? 1 : 0);
    }
    for (const v of [a, b, c, d]) this.points.push(new THREE.Vector3(...v));
    return this;
  }

  /** `front` faces +z, `side` faces +x. */
  box([x0, y0, z0]: P3, [x1, y1, z1]: P3, paint: { top?: Paint | string; front?: Paint | string; side?: Paint | string } = {}) {
    const { top = PAPER, front = SHADE, side = STONE } = paint;
    this.quad([x0, y1, z1], [x1, y1, z1], [x1, y1, z0], [x0, y1, z0], top);
    this.quad([x0, y0, z1], [x1, y0, z1], [x1, y0, z0], [x0, y0, z0], "#5a574f");
    for (const z of [z1, z0]) this.quad([x0, y0, z], [x1, y0, z], [x1, y1, z], [x0, y1, z], front);
    for (const x of [x1, x0]) this.quad([x, y0, z1], [x, y0, z0], [x, y1, z0], [x, y1, z1], side);
    return this;
  }

  /**
   * A flight climbing away from the viewer, towards -x or -z. Every step on the
   * site has the same rise and run, so no flight can look skewed against another.
   */
  flight(from: P3, along: "x" | "z", steps: number, width: number) {
    const at = (s: number, y: number, w: number): P3 =>
      along === "x" ? [from[0] - s, from[1] + y, from[2] + w] : [from[0] + w, from[1] + y, from[2] - s];
    const h = width / 2;
    // The last riser belongs to the landing above.
    const n = steps - 1;
    const slope = RISE / RUN;
    for (let i = 0; i < n; i++) {
      const [s0, s1, y] = [i * RUN, (i + 1) * RUN, (i + 1) * RISE];
      this.quad(at(s0, y, -h), at(s0, y, h), at(s1, y, h), at(s1, y, -h), PAPER);
      this.quad(at(s0, y - RISE, -h), at(s0, y - RISE, h), at(s0, y, h), at(s0, y, -h), SHADE);
      for (const w of [-h, h]) this.quad(at(s0, s0 * slope - THICK, w), at(s1, s1 * slope - THICK, w), at(s1, y, w), at(s0, y, w), weave);
    }
    this.quad(at(0, -THICK, -h), at(0, -THICK, h), at(n * RUN, n * RISE - THICK, h), at(n * RUN, n * RISE - THICK, -h), "#5a574f");
    return this;
  }

  slab([x, y, z]: P3, wx: number, wz: number) {
    const lip = RISE; // so the last riser of a flight meets it exactly
    this.box([x - wx / 2, y - lip, z - wz / 2], [x + wx / 2, y, z + wz / 2], { front: SHADE, side: SHADE });
    return this.box([x - wx / 2, y - THICK, z - wz / 2], [x + wx / 2, y - lip, z + wz / 2], { front: weave, side: weave });
  }

  build(material: THREE.Material) {
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(this.position, 3));
    g.setAttribute("tone", new THREE.Float32BufferAttribute(this.tone, 3));
    g.setAttribute("cloth", new THREE.Float32BufferAttribute(this.cloth, 3));
    return new THREE.Mesh(g, material);
  }
}

export const RISE = 0.17;
export const RUN = 0.28;
export const THICK = 0.34;

/** A red line that only ever turns at right angles, and can be drawn on from its start. */
export function redLine(points: P3[], width: number) {
  const position: number[] = [];
  const along: number[] = [];
  let travelled = 0;
  for (let i = 0; i + 1 < points.length; i++) {
    const [a, b] = [points[i], points[i + 1]];
    const length = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]);
    if (length < 1e-5) continue;
    const axis = [0, 1, 2].find((k) => Math.abs(b[k] - a[k]) > 1e-5)!;
    const box = new THREE.BoxGeometry(...([0, 1, 2].map((k) => (k === axis ? length + width : width)) as P3)).toNonIndexed();
    const p = box.getAttribute("position");
    const sign = Math.sign(b[axis] - a[axis]);
    for (let v = 0; v < p.count; v++) {
      const local: P3 = [p.getX(v), p.getY(v), p.getZ(v)];
      position.push(...local.map((c, k) => c + (a[k] + b[k]) / 2));
      along.push(travelled + length / 2 + local[axis] * sign);
    }
    travelled += length;
    box.dispose();
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(position, 3));
  g.setAttribute("along", new THREE.Float32BufferAttribute(along, 1));
  const material = new THREE.ShaderMaterial({
    uniforms: { drawn: { value: 0 }, spark: { value: -100 }, color: { value: new THREE.Color(RED) } },
    vertexShader: `
      attribute float along; varying float vAlong;
      void main() { vAlong = along; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
    fragmentShader: `
      uniform float drawn, spark; uniform vec3 color; varying float vAlong;
      void main() {
        if (vAlong > drawn) discard;
        // A point of light that runs along the line.
        float d = (vAlong - spark) / 0.9;
        gl_FragColor = vec4(mix(color, vec3(1.0, 0.82, 0.68), exp(-d * d) * 0.9), 1.0);
        #include <colorspace_fragment>
      }`,
  });
  const mesh = new THREE.Mesh(g, material);
  mesh.frustumCulled = false;
  return { mesh, length: travelled, draw: (amount: number) => void (material.uniforms.drawn.value = amount), spark: (at: number) => void (material.uniforms.spark.value = at) };
}
export type RedLine = ReturnType<typeof redLine>;
