/** The night sky behind the Work door: a dome, stars, a red moon, and clouds rendered by tools/clouds.py. */
import * as THREE from "three";

const CLOUDS = [0, 1, 2, 3, 4].map((n) => `sky/cloud-${n}.webp`);

const noise = `
  float hash(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
  float value(vec2 p) {
    vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
    return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y);
  }
  float fbm(vec2 p) {
    float s = 0.0, a = 0.5;
    for (int i = 0; i < 6; i++) { s += a * value(p); p = mat2(1.6, 1.2, -1.2, 1.6) * p; a *= 0.5; }
    return s;
  }`;

/** Nightfall at the first frame, first light at the last. The way through runs from one to the other. */
export const hours = {
  zenith: ["#080a13", "#0a0910"],
  middle: ["#161b30", "#231825"],
  horizon: ["#40324d", "#5a2a2b"],
  shadow: ["#0f1220", "#170f18"],
  light: ["#7d7796", "#a36a5f"],
} as const;

export function makeSky() {
  const uniforms = {
    zenith: { value: new THREE.Color() },
    middle: { value: new THREE.Color() },
    horizon: { value: new THREE.Color() },
    time: { value: 0 },
  };
  const dome = new THREE.Mesh(
    new THREE.SphereGeometry(180, 48, 32),
    new THREE.ShaderMaterial({
      side: THREE.BackSide,
      depthWrite: false,
      uniforms,
      vertexShader: `varying vec3 vDir; void main() { vDir = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
      fragmentShader: `
        uniform vec3 zenith, middle, horizon; uniform float time; varying vec3 vDir; ${noise}
        void main() {
          vec3 d = normalize(vDir);
          float h = d.y + 0.02;
          vec3 c = mix(horizon, middle, smoothstep(-0.02, 0.3, h));
          c = mix(c, zenith, smoothstep(0.16, 0.75, h));
          // Thin high cloud, stretched by the wind.
          vec2 p = d.xz / max(h + 0.12, 0.12);
          float wisps = smoothstep(0.45, 1.0, fbm(p * vec2(0.8, 2.2) + vec2(time * 0.006, 0.0)));
          c = mix(c, middle * 1.7, wisps * 0.4 * smoothstep(0.06, 0.4, h));
          c += (hash(gl_FragCoord.xy) - 0.5) * 0.0025;
          gl_FragColor = vec4(c, 1.0);
          #include <colorspace_fragment>
        }`,
    }),
  );
  dome.renderOrder = -10;
  return { dome, uniforms };
}

/** A low red moon with a wide, faint glow. The disc is a fifth of the picture's width. */
export function makeMoon() {
  const material = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.CustomBlending,
    blendSrc: THREE.OneFactor,
    blendDst: THREE.OneMinusSrcAlphaFactor,
    vertexShader: `varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
    fragmentShader: `
      varying vec2 vUv; ${noise}
      void main() {
        vec2 p = (vUv * 2.0 - 1.0) * 5.0;
        float r = length(p);
        float w = fwidth(r);
        float disc = 1.0 - smoothstep(1.0 - w * 1.5, 1.0, r);
        // Lit from the upper right, with faint seas.
        float shade = smoothstep(-1.3, 1.0, dot(p, normalize(vec2(0.45, 0.9))));
        vec3 c = mix(vec3(0.30, 0.030, 0.012), vec3(0.95, 0.30, 0.13), shade);
        c *= 1.0 - 0.22 * smoothstep(0.42, 0.68, fbm(p * 1.7 + 4.0));
        c *= 1.0 - 0.35 * smoothstep(0.75, 1.0, r);
        float glow = 0.13 * exp(-max(r - 1.0, 0.0) * 1.5) * smoothstep(5.0, 2.5, r);
        gl_FragColor = vec4(c * disc + vec3(1.0, 0.28, 0.14) * glow * (1.0 - disc), disc);
        #include <colorspace_fragment>
      }`,
  });
  return new THREE.Mesh(new THREE.PlaneGeometry(2, 2), material);
}

export function makeStars(count = 1100) {
  const position = new Float32Array(count * 3);
  const size = new Float32Array(count);
  const random = (n: number) => {
    const v = Math.sin(n * 91.7 + 3.1) * 43758.5453;
    return v - Math.floor(v);
  };
  for (let i = 0; i < count; i++) {
    const around = random(i) * Math.PI * 2;
    const y = 0.06 + random(i + 0.37) * 0.94;
    const r = Math.sqrt(1 - y * y);
    position.set([Math.cos(around) * r * 170, y * 170, Math.sin(around) * r * 170], i * 3);
    // Most are faint, a few are bright.
    size[i] = 0.35 + 1.5 * random(i + 0.71) ** 7;
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.BufferAttribute(position, 3));
  g.setAttribute("size", new THREE.BufferAttribute(size, 1));
  const uniforms = { time: { value: 0 }, ratio: { value: 1 } };
  const material = new THREE.ShaderMaterial({
    uniforms,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    vertexShader: `
      attribute float size; uniform float time, ratio; varying float vBright;
      void main() {
        vBright = min(1.0, size) * (0.8 + 0.2 * sin(time * (0.6 + size) + position.x)) * smoothstep(8.0, 70.0, position.y);
        gl_PointSize = (1.2 + size * 1.3) * ratio;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }`,
    fragmentShader: `
      varying float vBright;
      void main() { gl_FragColor = vec4(vec3(0.93, 0.92, 1.0) * vBright * smoothstep(0.5, 0.1, length(gl_PointCoord - 0.5)), 1.0);
        #include <colorspace_fragment>
      }`,
  });
  const points = new THREE.Points(g, material);
  points.frustumCulled = false;
  return { points, uniforms };
}

type CloudSpec = { at: [number, number, number]; size: number; kind: number; flip?: boolean; thick?: number };

export function makeClouds(specs: CloudSpec[]) {
  const loader = new THREE.TextureLoader();
  const textures = CLOUDS.map((src) => loader.load(src));
  const shared = { shadow: { value: new THREE.Color() }, light: { value: new THREE.Color() }, air: { value: new THREE.Color() } };
  const plane = new THREE.PlaneGeometry(1, 0.5);
  const base = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    uniforms: { map: { value: null }, solid: { value: 1 } },
    vertexShader: `
      varying vec2 vUv; varying float vDeep;
      void main() { vUv = uv; vec4 v = modelViewMatrix * vec4(position, 1.0); vDeep = -v.z; gl_Position = projectionMatrix * v; }`,
    fragmentShader: `
      uniform sampler2D map; uniform vec3 shadow, light, air; uniform float solid; varying vec2 vUv; varying float vDeep;
      void main() {
        // Red is light, green is height, blue is how solid the cloud is.
        vec3 t = texture2D(map, vUv).rgb;
        // Clouds thin out as you reach them, so you pass through rather than into one.
        float a = smoothstep(0.05, 1.0, t.b) * solid * smoothstep(1.5, 9.0, vDeep);
        if (a < 0.004) discard;
        float lit = pow(t.r, 1.5) * mix(0.3, 1.0, smoothstep(0.2, 0.7, t.g));
        vec3 c = mix(shadow, light, lit);
        c = mix(c, air, 0.7 * smoothstep(20.0, 130.0, vDeep));
        gl_FragColor = vec4(c, a);
        #include <colorspace_fragment>
      }`,
  });
  const materials = textures.map((t) => {
    const m = base.clone();
    m.uniforms = { map: { value: t }, solid: { value: 1 }, ...shared };
    return m;
  });
  const group = new THREE.Group();
  const clouds = specs.map((s, i) => {
    const m = new THREE.Mesh(plane, materials[s.kind % materials.length]);
    m.position.set(...s.at);
    m.scale.set(s.size * (s.flip ? -1 : 1), s.size * (s.thick ?? 1), 1);
    group.add(m);
    return { m, x: s.at[0], drift: 0.05 + (i % 5) * 0.03 };
  });
  return {
    group,
    uniforms: shared,
    move(time: number) {
      for (const c of clouds) c.m.position.x = c.x + Math.sin(time * 0.03 + c.x) * c.drift * 16;
    },
  };
}
