/**
 * The Work page: a gallery with no walls. Projects hang in the night sky, and
 * each one lights up as you reach it. The red line from the stairs carries on
 * past them and becomes the outline round every picture.
 */
import * as THREE from "three";
import { projects } from "@/content/site";
import { looseStairs, makeDoor } from "./stairs";
import { Solid, redLine, solidMaterial, type P3 } from "./solid";
import { hours, makeClouds, makeMoon, makeSky, makeStars } from "./sky";

const GAP = 9.5; // between one frame and the next
const FLOOR = -2.15; // where the line runs
const FOV = 45;
export const LAST = projects.length + 1; // stop 0 is the entrance, LAST is the way out

/** Where each frame hangs. Left and right in turn, at uneven heights. */
const hung = [
  { x: -2.5, y: 0.3, w: 3.4 },
  { x: 2.6, y: 1.25, w: 3.4 },
  { x: -2.4, y: 0.75, w: 3.4 },
  { x: 2.5, y: 0.1, w: 3.1 },
  { x: -2.6, y: 1.35, w: 3.3 },
  { x: 2.4, y: 0.5, w: 3.1 },
].map((h, i) => ({ ...h, z: -i * GAP, h: h.w * 0.625, yaw: h.x < 0 ? 0.13 : -0.13 }));
const exit = { x: -2.3, y: 0.35, w: 3.5, h: 2.5, z: -projects.length * GAP };

export type Pose = { x: number; y: number; z: number; yaw: number; pitch: number };
const ease = (t: number) => t * t * (3 - 2 * t);
const mix = (a: number, b: number, t: number) => a + (b - a) * t;

const LINE = 0.016;
const MARGIN = 0.11; // between a picture and the line round it

/** The light each picture throws behind it, taken from its own colours. */
const glows = ["#3a49d6", "#c9a98c", "#8fbf9f", "#8c90b8", "#8c90b8", "#b86a55"];

/** A picture on a thin slab. `light` runs from 0, barely there, to 1, fully lit. */
function picture(w: number, h: number, map: THREE.Texture, glow: string, air: { value: THREE.Color }) {
  const group = new THREE.Group();
  const light = { value: 1 };
  const halo = new THREE.Mesh(
    new THREE.PlaneGeometry(w * 2.6, h * 3),
    new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      uniforms: { light, color: { value: new THREE.Color(glow) }, half_: { value: new THREE.Vector2(w / 2, h / 2) }, size: { value: new THREE.Vector2(w * 2.6, h * 3) } },
      vertexShader: `varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
      fragmentShader: `
        uniform float light; uniform vec3 color; uniform vec2 half_, size; varying vec2 vUv;
        void main() {
          vec2 p = (vUv - 0.5) * size;
          float d = length(max(abs(p) - half_ * 0.82, 0.0));
          vec2 e = smoothstep(vec2(0.5), vec2(0.3), abs(vUv - 0.5));
          gl_FragColor = vec4(color * light * 0.2 * exp(-d * 2.1) * e.x * e.y, 1.0);
          #include <colorspace_fragment>
        }`,
    }),
  );
  halo.position.z = -0.12;
  group.add(halo);
  const image = new THREE.Mesh(
    new THREE.PlaneGeometry(w, h),
    new THREE.ShaderMaterial({
      uniforms: { map: { value: map }, light, horizon: air },
      vertexShader: `varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
      fragmentShader: `
        uniform sampler2D map; uniform float light; uniform vec3 horizon; varying vec2 vUv;
        void main() {
          vec3 c = texture2D(map, vUv).rgb;
          float grey = dot(c, vec3(0.3, 0.6, 0.1));
          // Unlit pictures sink into the night air behind them.
          c = mix(horizon * (0.92 + 0.35 * grey), c, light);
          gl_FragColor = vec4(c, 1.0);
          #include <colorspace_fragment>
        }`,
    }),
  );
  group.add(image);
  return { group, light };
}

/** The line round a picture: it arrives at the bottom middle and runs both ways to meet at the top. */
function outline(w: number, h: number) {
  const [x, y] = [w / 2 + MARGIN, h / 2 + MARGIN];
  const group = new THREE.Group();
  const sides = [-1, 1].map((s) => {
    const line = redLine([[0, -y, 0], [s * x, -y, 0], [s * x, y, 0], [0, y, 0]], LINE);
    group.add(line.mesh);
    return line;
  });
  return { group, draw: (amount: number) => sides.forEach((l) => l.draw((l.length + 0.1) * amount - 0.06)) };
}

export function buildGallery(renderer: THREE.WebGLRenderer, stairsPicture: THREE.Texture) {
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(FOV, 1, 0.1, 400);

  const sky = makeSky();
  const moon = makeMoon();
  const stars = makeStars();
  scene.add(sky.dome, stars.points, moon);

  const random = (n: number) => {
    const v = Math.sin(n * 127.1) * 43758.5453;
    return v - Math.floor(v);
  };
  const end = exit.z - 16;
  const specs = [];
  // A floor of cloud, then banks either side. Nothing hangs across the way through.
  for (let i = 0; i < 34; i++) {
    const z = mix(14, end - 40, i / 33);
    specs.push({ at: [(random(i) - 0.5) * 46, -7.2 - random(i + 9) * 3, z] as P3, size: 17 + random(i + 4) * 13, kind: i % 2 ? 3 : i, flip: random(i + 2) > 0.5, thick: 0.75 });
  }
  for (let i = 0; i < 20; i++) {
    const side = i % 2 ? 1 : -1;
    const far = random(i + 40);
    specs.push({ at: [side * (9 + far * 17), -2.6 + random(i + 60) * 9.5, mix(-4, end - 30, i / 19)] as P3, size: 7 + far * 13, kind: i, flip: random(i + 70) > 0.5 });
  }
  for (let i = 0; i < 9; i++) specs.push({ at: [(i - 4) * 25 + random(i) * 8, -4 + random(i + 30) * 7, -135 - random(i + 50) * 15] as P3, size: 42 + random(i + 20) * 26, kind: i, flip: i % 2 > 0 });
  specs.sort((a, b) => a.at[2] - b.at[2]);
  const clouds = makeClouds(specs);
  clouds.group.children.forEach((c, i) => (c.renderOrder = i - 200));
  sky.dome.renderOrder = -1000;
  stars.points.renderOrder = -999;
  moon.renderOrder = -998;
  scene.add(clouds.group);

  const loader = new THREE.TextureLoader();
  const pieces = projects.map((p, i) => {
    const h = hung[i];
    const texture = loader.load(p.image.src);
    texture.colorSpace = THREE.SRGBColorSpace;
    texture.anisotropy = renderer.capabilities.getMaxAnisotropy();
    const { group, light } = picture(h.w, h.h, texture, glows[i % glows.length], sky.uniforms.horizon);
    const edge = outline(h.w, h.h);
    group.add(edge.group);
    group.userData.stop = i + 1;
    group.position.set(h.x, h.y, h.z);
    scene.add(group);
    return { group, light, edge, lift: 0, ...h };
  });

  // The way out: an empty frame with a door standing behind it.
  const empty = outline(exit.w, exit.h);
  empty.group.position.set(exit.x, exit.y, exit.z);
  scene.add(empty.group);
  const doorway = solidMaterial();
  doorway.uniforms.haze.value.set("#15182a");
  const inside = new THREE.MeshBasicMaterial({ map: stairsPicture });
  const back = makeDoor("z", doorway, inside);
  const doorAt = { x: exit.x - 0.35, y: -1.05, z: exit.z - 2.6 };
  back.group.position.set(doorAt.x, doorAt.y, doorAt.z);
  back.group.scale.setScalar(1.3);
  back.swing(0.78);
  back.group.userData.exit = true;
  scene.add(back.group);
  const step = new Solid().slab([0, 0, 0], 1.7, 1.5).build(doorway);
  step.position.set(doorAt.x, doorAt.y, doorAt.z + 0.45);
  scene.add(step);

  const far = solidMaterial();
  far.uniforms.haze.value.set("#15182a");
  far.uniforms.hazeBy.value = 0.72;
  const loose = [
    { steps: 9, along: "x" as const, at: [8.6, -0.6, -15], turn: 0.5 },
    { steps: 7, along: "z" as const, at: [-9.5, 3.2, -31], turn: 0.7 },
    { steps: 11, along: "x" as const, at: [9.8, 3.6, -50], turn: -0.35 },
    { steps: 6, along: "z" as const, at: [-8, -1.4, -5], turn: -0.6 },
  ].map((l) => {
    const m = looseStairs(l.steps, l.along, far);
    m.position.set(l.at[0], l.at[1], l.at[2]);
    m.rotation.y = l.turn;
    scene.add(m);
    return { m, y: l.at[1] };
  });

  // The line: a trunk down the middle that jogs like a circuit, with a branch up to every frame.
  const jog = (i: number) => (i % 2 ? 0.55 : -0.55);
  const trunk: P3[] = [[0, FLOOR, 15], [0, FLOOR, 5]];
  const branches = [...hung, exit].map((h, i) => {
    const z = h.z + 1.4;
    const x = jog(i);
    trunk.push([x, FLOOR, trunk[trunk.length - 1][2]], [x, FLOOR, z - 2.6]);
    const line = redLine([[x, FLOOR, z], [h.x, FLOOR, z], [h.x, FLOOR, h.z], [h.x, h.y - h.h / 2 - MARGIN, h.z]], LINE);
    scene.add(line.mesh);
    return line;
  });
  const main = redLine(trunk, LINE);
  scene.add(main.mesh);

  let stops: Pose[] = [];
  let narrow = false;
  function resize(width: number, height: number) {
    camera.aspect = width / height;
    narrow = width < 900 && camera.aspect < 1.05;
    camera.updateProjectionMatrix();
    const tan = Math.tan((FOV * Math.PI) / 360);
    const stopAt = (h: { x: number; y: number; z: number; w: number; h: number }): Pose => {
      // Wide screens leave half the view for the label, phones leave the lower half.
      const distance = narrow
        ? Math.max(h.w / (0.86 * 2 * tan * camera.aspect), h.h / (0.42 * 2 * tan))
        : Math.max(h.w / (0.45 * 2 * tan * camera.aspect), h.h / (0.6 * 2 * tan));
      const side = narrow ? 0 : Math.sign(-h.x) * 0.4 * distance * tan * camera.aspect;
      return { x: h.x + side, y: h.y - (narrow ? 0.36 * distance * tan : 0), z: h.z + distance, yaw: 0, pitch: 0 };
    };
    stops = [narrow ? { x: -0.5, y: 2.6, z: 18, yaw: 0, pitch: -0.02 } : { x: 0.4, y: 1.9, z: 11.5, yaw: 0, pitch: -0.01 }, ...hung.map(stopAt), stopAt(exit)];
  }

  const colors = Object.fromEntries(Object.entries(hours).map(([k, [a, b]]) => [k, [new THREE.Color(a), new THREE.Color(b)]])) as unknown as Record<keyof typeof hours, [THREE.Color, THREE.Color]>;

  /** `t` counts stops. `creep` is 0 to 1 while the visitor rests at one, so the view never freezes. */
  function update(t: number, creep: number, time: number, mouse: { x: number; y: number }, hover: number, still: boolean) {
    const i = Math.min(LAST - 1, Math.max(0, Math.floor(t)));
    const f = Math.min(1, t - i);
    const [a, b] = [stops[i], stops[i + 1]];
    const e = ease(f);
    const push = narrow ? 0.5 : 0.7;
    const [ca, cb] = f === 0 ? [creep, 0] : [1, f === 1 ? creep : 0];
    camera.position.set(mix(a.x, b.x, e) + mouse.x * 0.16, mix(a.y, b.y, e) - mouse.y * 0.1, mix(a.z - ca * push, b.z - cb * push, mix(f, e, 0.7)));
    const lean = Math.sin(f * Math.PI) * 0.09 * Math.sign(a.x - b.x || 0);
    camera.rotation.set(mix(a.pitch, b.pitch, e) - mouse.y * 0.008, lean - mouse.x * 0.02, lean * 0.12, "YXZ");
    camera.updateMatrixWorld();
    sky.dome.position.copy(camera.position);

    const day = ease(Math.min(1, Math.max(0, (t - 0.5) / (LAST - 1))));
    const set = (c: THREE.Color, k: keyof typeof hours) => c.lerpColors(colors[k][0], colors[k][1], day);
    set(sky.uniforms.zenith.value, "zenith");
    set(sky.uniforms.middle.value, "middle");
    set(sky.uniforms.horizon.value, "horizon");
    set(clouds.uniforms.shadow.value, "shadow");
    set(clouds.uniforms.light.value, "light");
    set(clouds.uniforms.air.value, "horizon").lerp(sky.uniforms.middle.value, 0.45);
    sky.uniforms.time.value = still ? 0 : time;
    clouds.move(still ? 0 : time);
    stars.points.position.copy(camera.position);
    stars.uniforms.time.value = still ? 0 : time;
    // The moon rises as you set off, then hangs in the gap above the pictures.
    const rise = ease(Math.min(1, t));
    moon.scale.setScalar((narrow ? 7 : 11) * 5);
    moon.position.set(camera.position.x + (narrow ? 12 : mix(26, 9, rise)), camera.position.y + mix(narrow ? 4 : 13, narrow ? 33 : 31, rise), camera.position.z - 125);

    // Everything is lit from the entrance. After that, the light follows you.
    const all = 1 - ease(Math.min(1, t / 0.8));
    const lightAt = (n: number) => Math.max(all, 1 - ease(Math.min(1, Math.max(0, Math.abs(t - n) - 0.12) / 0.62)));
    pieces.forEach((p, n) => {
      p.lift += ((hover === n + 1 ? 1 : 0) - p.lift) * 0.12;
      // Frames turn to face you as you reach them, so they always hang square.
      const square = ease(Math.min(1, Math.abs(t - n - 1) * 1.4));
      const bob = still ? 0 : Math.sin(time * 0.55 + n * 1.7) * 0.05;
      p.light.value = Math.max(lightAt(n + 1), p.lift * 0.8);
      p.edge.draw(Math.max(all, ease(Math.min(1, Math.max(0, (t - n - 0.35) / 0.6)))));
      p.group.position.set(p.x, p.y + bob * (1 - lightAt(n + 1)), p.z + p.lift * 0.16);
      p.group.rotation.set(0, p.yaw * square + mouse.x * 0.02, 0);
    });
    const near = lightAt(LAST);
    doorway.uniforms.hazeBy.value = 0.8 * (1 - near);
    inside.color.setScalar(mix(0.12, 1, near));
    empty.draw(ease(Math.min(1, Math.max(0, (t - LAST + 0.65) / 0.6))));
    loose.forEach(({ m, y }, n) => (m.position.y = y + (still ? 0 : Math.sin(time * 0.35 + n * 2) * 0.2)));

    // The line runs a little ahead, so there is always somewhere to follow it to.
    main.draw(mix(8, main.length, Math.min(1, (t + 0.75) / LAST)));
    branches.forEach((l, n) => l.draw((l.length + 0.1) * ease(Math.min(1, Math.max(all, (t - n + 0.05) / 0.5))) - 0.06));
    main.spark(still ? -100 : ((time * 5) % (main.length + 30)) - 5);
  }

  const ray = new THREE.Raycaster();
  function pick(x: number, y: number): number {
    ray.setFromCamera(new THREE.Vector2(x, -y), camera);
    const hit = ray.intersectObjects([...pieces.map((p) => p.group), back.group], true)[0];
    for (let o: THREE.Object3D | null = hit?.object ?? null; o; o = o.parent) {
      if (o.userData.exit) return LAST;
      if (o.userData.stop) return o.userData.stop;
    }
    return -1;
  }

  return { scene, camera, resize, update, pick, setRatio: (r: number) => void (stars.uniforms.ratio.value = r) };
}
export type Gallery = ReturnType<typeof buildGallery>;
