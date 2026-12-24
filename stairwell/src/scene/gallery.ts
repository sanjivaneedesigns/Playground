/**
 * The Work page: a gallery with no walls. Frames hang in the sky, and the red
 * line from the stairs carries on past each one.
 */
import * as THREE from "three";
import { projects } from "@/content/site";
import { looseStairs, makeDoor } from "./stairs";
import { INK, RED, RUST, Solid, redLine, solidMaterial, type P3 } from "./solid";
import { bakeClouds, hours, makeClouds, makeSky, makeSun } from "./sky";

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

function frame(w: number, h: number, solids: THREE.Material, picture?: THREE.Texture) {
  const group = new THREE.Group();
  const [b, deep] = [0.085, 0.13];
  const paint = { top: "#ff7a4f", front: RED, side: RUST };
  const [x, y] = [w / 2, h / 2];
  const s = new Solid()
    .box([-x - b, -y - b, -deep], [x + b, -y, 0], paint)
    .box([-x - b, y, -deep], [x + b, y + b, 0], paint)
    .box([-x - b, -y, -deep], [-x, y, 0], paint)
    .box([x, -y, -deep], [x + b, y, 0], paint);
  if (picture) s.quad([-x, -y, -deep + 0.01], [x, -y, -deep + 0.01], [x, y, -deep + 0.01], [-x, y, -deep + 0.01], INK);
  group.add(s.build(solids));
  if (picture) {
    const image = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: picture }));
    image.position.z = -0.035;
    group.add(image);
  }
  return group;
}

export function buildGallery(renderer: THREE.WebGLRenderer, stairsPicture: THREE.Texture) {
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(FOV, 1, 0.1, 400);
  const solids = solidMaterial();

  const sky = makeSky();
  const sun = makeSun();
  sun.scale.setScalar(17);
  scene.add(sky.dome, sun);

  const baked = bakeClouds(renderer);
  const random = (n: number) => {
    const v = Math.sin(n * 127.1) * 43758.5453;
    return v - Math.floor(v);
  };
  const end = exit.z - 16;
  const specs = [];
  // A floor of cloud, then banks either side. Nothing hangs across the way through.
  for (let i = 0; i < 34; i++) {
    const z = mix(14, end - 40, i / 33);
    specs.push({ at: [(random(i) - 0.5) * 46, -7.2 - random(i + 9) * 3, z] as P3, size: 17 + random(i + 4) * 13, kind: i % 5 === 0 ? 3 : i, flip: random(i + 2) > 0.5, thick: 0.8 });
  }
  for (let i = 0; i < 20; i++) {
    const side = i % 2 ? 1 : -1;
    const far = random(i + 40);
    specs.push({ at: [side * (9 + far * 17), -2.6 + random(i + 60) * 9.5, mix(-4, end - 30, i / 19)] as P3, size: 7 + far * 13, kind: i, flip: random(i + 70) > 0.5 });
  }
  for (let i = 0; i < 9; i++) specs.push({ at: [(i - 4) * 25 + random(i) * 8, -4 + random(i + 30) * 7, -135 - random(i + 50) * 15] as P3, size: 42 + random(i + 20) * 26, kind: i, flip: i % 2 > 0 });
  specs.sort((a, b) => a.at[2] - b.at[2]);
  const clouds = makeClouds(baked.map((t) => t.texture), specs);
  clouds.group.children.forEach((c, i) => (c.renderOrder = i - 200));
  sky.dome.renderOrder = -1000;
  sun.renderOrder = -999;
  scene.add(clouds.group);

  const loader = new THREE.TextureLoader();
  const pieces = projects.map((p, i) => {
    const h = hung[i];
    const texture = loader.load(p.image.src);
    texture.colorSpace = THREE.SRGBColorSpace;
    texture.anisotropy = renderer.capabilities.getMaxAnisotropy();
    const group = frame(h.w, h.h, solids, texture);
    group.userData.stop = i + 1;
    group.position.set(h.x, h.y, h.z);
    scene.add(group);
    return { group, lift: 0, ...h };
  });

  // The way out: an empty frame with a door standing behind it.
  const empty = frame(exit.w, exit.h, solids);
  empty.position.set(exit.x, exit.y, exit.z);
  scene.add(empty);
  const back = makeDoor("z", solids, new THREE.MeshBasicMaterial({ map: stairsPicture }));
  const doorAt = { x: exit.x - 0.35, y: -1.05, z: exit.z - 2.6 };
  back.group.position.set(doorAt.x, doorAt.y, doorAt.z);
  back.group.scale.setScalar(1.3);
  back.swing(0.78);
  back.group.userData.exit = true;
  scene.add(back.group);
  const step = new Solid().slab([0, 0, 0], 1.7, 1.5).build(solids);
  step.position.set(doorAt.x, doorAt.y, doorAt.z + 0.45);
  scene.add(step);

  const far = solidMaterial();
  far.uniforms.haze.value.set("#d5e2f3");
  far.uniforms.hazeBy.value = 0.22;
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
    const line = redLine([[x, FLOOR, z], [h.x, FLOOR, z], [h.x, FLOOR, h.z - 0.06], [h.x, h.y - h.h / 2 - 0.08, h.z - 0.06]], 0.045);
    scene.add(line.mesh);
    return line;
  });
  const main = redLine(trunk, 0.045);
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
    // The sun keeps its distance and sinks as you go.
    sun.position.set(camera.position.x * 0.6 + mix(narrow ? 13 : 34, narrow ? 10 : 24, day), camera.position.y + mix(narrow ? 13 : 34, narrow ? 15 : 12, day), camera.position.z - 125);

    pieces.forEach((p, n) => {
      p.lift += ((hover === n + 1 ? 1 : 0) - p.lift) * 0.12;
      // Frames turn to face you as you reach them, so they always hang square.
      const square = ease(Math.min(1, Math.abs(t - n - 1) * 1.4));
      const bob = still ? 0 : Math.sin(time * 0.55 + n * 1.7) * 0.05;
      p.group.position.set(p.x, p.y + bob, p.z + p.lift * 0.22);
      p.group.rotation.set(0, p.yaw * square + mouse.x * 0.02, 0);
    });
    loose.forEach(({ m, y }, n) => (m.position.y = y + (still ? 0 : Math.sin(time * 0.35 + n * 2) * 0.2)));

    // The line runs a little ahead, so there is always somewhere to follow it to.
    main.draw(mix(8, main.length, Math.min(1, (t + 0.75) / LAST)));
    branches.forEach((l, n) => l.draw((l.length + 0.1) * ease(Math.min(1, Math.max(0, (t - n + 0.05) / 0.9))) - 0.06));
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

  return { scene, camera, resize, update, pick, dispose: () => baked.forEach((t) => t.dispose()) };
}
export type Gallery = ReturnType<typeof buildGallery>;
