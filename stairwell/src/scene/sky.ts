/** The sky behind the Work door: a painted dome, a sun, and clouds baked once on the graphics card. */
import * as THREE from "three";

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

/** Morning at the first frame, evening at the last. `t` runs from 0 to 1. */
export const hours = {
  zenith: ["#3f86d8", "#7f7fce"],
  middle: ["#9cc8f0", "#e0a9c4"],
  horizon: ["#fbe3cf", "#ffb385"],
  shadow: ["#a9c4e8", "#b898c8"],
  light: ["#ffffff", "#ffe0c4"],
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
          vec3 c = mix(horizon, middle, smoothstep(0.0, 0.24, h));
          c = mix(c, zenith, smoothstep(0.18, 0.8, h));
          // Thin high cloud, stretched by the wind.
          vec2 p = d.xz / max(h + 0.12, 0.12);
          float wisps = smoothstep(0.52, 0.95, fbm(p * vec2(0.9, 2.6) + vec2(time * 0.006, 0.0)));
          c = mix(c, mix(horizon, vec3(1.0), 0.6), wisps * 0.45 * smoothstep(0.06, 0.4, h));
          c += (hash(gl_FragCoord.xy) - 0.5) * 0.018;
          gl_FragColor = vec4(c, 1.0);
          #include <colorspace_fragment>
        }`,
    }),
  );
  dome.renderOrder = -10;
  return { dome, uniforms };
}

export function makeSun() {
  const material = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    vertexShader: `varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
    fragmentShader: `
      varying vec2 vUv; ${noise}
      void main() {
        vec2 p = vUv * 2.0 - 1.0;
        float r = length(p);
        float w = fwidth(r);
        vec3 c = mix(vec3(0.86, 0.10, 0.022), vec3(1.0, 0.62, 0.38), smoothstep(-0.9, 1.0, p.y + p.x * 0.35));
        c += (hash(floor(vUv * 900.0)) - 0.5) * 0.05;
        gl_FragColor = vec4(c, 1.0 - smoothstep(1.0 - w * 1.5, 1.0, r));
        #include <colorspace_fragment>
      }`,
  });
  const sun = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), material);
  sun.renderOrder = -9;
  return sun;
}

/** Four cumulus shapes. Red holds how lit each point is, alpha how solid. */
export function bakeClouds(renderer: THREE.WebGLRenderer, size = 768) {
  const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  const material = new THREE.ShaderMaterial({
    blending: THREE.NoBlending,
    depthTest: false,
    uniforms: { seed: { value: 0 }, flat_: { value: 0 } },
    vertexShader: `varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }`,
    fragmentShader: `
      uniform float seed, flat_; varying vec2 vUv; ${noise}
      // Overlapping round heads on a flat base, roughened by noise.
      float density(vec2 p) {
        vec2 q = p + (vec2(fbm(p * 2.2 + seed), fbm(p * 2.2 - seed)) - 0.5) * 0.24;
        float body = -1.0;
        for (int i = 0; i < 9; i++) {
          float f = float(i);
          float x = (f / 8.0 - 0.5) * 1.42;
          float r = (0.13 + 0.2 * hash(vec2(f, seed))) * (1.0 - 0.72 * abs(x)) * mix(1.25, 0.72, flat_);
          float y = -0.22 + r * 0.85 + 0.16 * hash(vec2(seed, f + 3.0)) * (1.0 - abs(x)) * (1.0 - flat_);
          body = max(body, 1.0 - length((q - vec2(x, y)) / vec2(1.25, 1.0)) / r);
        }
        float base = smoothstep(-0.34, -0.12, p.y + (fbm(p * 5.0 + seed) - 0.5) * 0.12);
        float d = body * 0.95 + (fbm(p * 5.2 + seed * 3.0) - 0.42) * 0.95;
        // Fades before the edge of the picture, so no cloud is ever cut straight.
        float inside = smoothstep(0.49, 0.36, abs(p.y)) * smoothstep(0.98, 0.84, abs(p.x));
        return clamp(d * inside, 0.0, 1.0) * base;
      }
      void main() {
        vec2 p = (vUv * 2.0 - 1.0) * vec2(1.0, 0.5);
        float d = density(p);
        float thick = 0.0;
        for (int i = 1; i <= 7; i++) thick += density(p + vec2(-0.45, 0.89) * float(i) * 0.032);
        float lit = exp(-thick * 0.42);
        lit = mix(lit, 1.0, 0.35 * smoothstep(0.35, 0.0, d));
        lit *= mix(0.72, 1.0, smoothstep(-0.3, 0.12, p.y));
        gl_FragColor = vec4(lit, lit, lit, smoothstep(0.02, 0.42, d));
      }`,
  });
  const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), material);
  quad.frustumCulled = false;
  const targets = [1.7, 4.2, 8.9, 13.3].map((seed, i) => {
    const t = new THREE.WebGLRenderTarget(size, size / 2, { generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, depthBuffer: false });
    material.uniforms.seed.value = seed;
    material.uniforms.flat_.value = i === 3 ? 1 : 0;
    renderer.setRenderTarget(t);
    renderer.render(quad, camera);
    return t;
  });
  renderer.setRenderTarget(null);
  quad.geometry.dispose();
  material.dispose();
  return targets;
}

type CloudSpec = { at: [number, number, number]; size: number; kind: number; flip?: boolean; thick?: number };

export function makeClouds(textures: THREE.Texture[], specs: CloudSpec[]) {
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
        vec4 t = texture2D(map, vUv);
        // Clouds thin out as you reach them, so none slaps you in the face.
        float a = t.a * solid * smoothstep(1.5, 7.0, vDeep);
        if (a < 0.004) discard;
        vec3 c = mix(shadow, light, smoothstep(0.0, 0.7, t.r));
        c = mix(c, air, 0.62 * smoothstep(18.0, 120.0, vDeep));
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
