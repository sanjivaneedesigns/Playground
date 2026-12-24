/** Runs both scenes on one canvas, and walks the camera through a door from one to the other. */
import * as THREE from "three";
import gsap from "gsap";
import { doors as doorIds, type Door, type Place } from "@/content/site";
import { sound } from "@/lib/sound";
import { buildGallery } from "./gallery";
import { DOOR, buildStairs, type Stairs } from "./stairs";

export type Box = { left: number; top: number; width: number; height: number };
/** A door on screen, and the matrix that lays its label along the top of the frame, from the door's own corner. */
export type DoorBox = Box & { label: string };
const LABEL_PPU = 100; // label pixels to one unit of the model
const ISO = { yaw: Math.PI / 4, tilt: Math.atan(Math.SQRT1_2) }; // true isometric
/** How far the stairs turn towards the cursor, in radians, at the edge of the window. */
const TURN = { yaw: 0.14, tilt: 0.07 };
const AJAR = 0.13; // the Work door is never quite shut

type Options = {
  canvas: HTMLCanvasElement;
  still: boolean;
  /** Where the stairs should sit on the page, and whether to use the phone layout. */
  measure: () => { area: Box; narrow: boolean };
  /** Screen position of every door, whenever the layout changes. */
  onDoors: (boxes: Record<Door, DoorBox>) => void;
  /** The same, on every frame that the stairs turn. */
  onTurn: (boxes: Record<Door, DoorBox>) => void;
  onPick: (stop: number) => void;
};

export function createEngine({ canvas, still, measure, onDoors, onTurn, onPick }: Options) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: "high-performance" });
  const clock = { last: 0, time: 0 };
  let [width, height, ratio] = [1, 1, 1];

  const through = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, samples: 4 });
  const pane = new THREE.ShaderMaterial({
    uniforms: { map: { value: through.texture }, size: { value: new THREE.Vector2(1, 1) } },
    vertexShader: `void main() { gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
    fragmentShader: `
      uniform sampler2D map; uniform vec2 size;
      void main() { gl_FragColor = vec4(texture2D(map, gl_FragCoord.xy / size).rgb, 1.0);
        #include <colorspace_fragment>
      }`,
  });

  let stairs: Stairs | null = null;
  let isNarrow = false;
  const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0.1, 200);
  const home = { pivot: new THREE.Vector3(), x: 0, y: 0, view: 10 };
  const turned = { x: 0, y: 0 };

  // The way out of the gallery shows the stairs, so they are photographed once.
  const photo = new THREE.WebGLRenderTarget(460, 930, { samples: 4, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter });
  const gallery = buildGallery(renderer, photo.texture);

  let place: Place = "stairs";
  let walking = false;
  let focus: Door = "work";
  const walk = { near: 0 };
  let hover: Door | null = null;
  let pickHover = -1;
  const swing: Record<Door, number> = { work: 0, services: 0, about: 0, playground: 0 };
  const drawn: Record<Door, number> = { work: 0, services: 0, about: 0, playground: 0 };
  const scroll = { t: 0, creep: 0 };
  const mouse = { x: 0, y: 0, over: false };
  const eased = { x: 0, y: 0 };

  function axes(yaw: number, tilt: number) {
    const dir = new THREE.Vector3(Math.sin(yaw) * Math.cos(tilt), Math.sin(tilt), Math.cos(yaw) * Math.cos(tilt));
    const right = new THREE.Vector3(0, 1, 0).cross(dir).normalize();
    return { dir, right, up: dir.clone().cross(right) };
  }

  function aimStairs(near: number) {
    const door = stairs!.doors.find((d) => d.id === focus)!;
    const aspect = width / height;
    const yaw = ISO.yaw + ((door.facing === "z" ? 0 : Math.PI / 2) - ISO.yaw) * near - turned.x * TURN.yaw * (1 - near);
    const tilt = (ISO.tilt + turned.y * TURN.tilt) * (1 - near);
    const close = Math.min(DOOR.height * 0.92, (DOOR.width * 0.92) / aspect);
    const view = Math.exp(Math.log(home.view) + (Math.log(close) - Math.log(home.view)) * near);
    // The aim point moves with the zoom, so the door travels to the middle in a straight line.
    const slide = 1 - (view / home.view) * (1 - near);
    const { dir, right, up } = axes(yaw, tilt);
    // The stairs turn about their own middle, which stays put on the page.
    const target = home.pivot.clone().addScaledVector(right, home.x).addScaledVector(up, home.y).lerp(door.centre, slide);
    camera.position.copy(target).addScaledVector(dir, 60);
    camera.lookAt(target);
    [camera.top, camera.bottom] = [view / 2, -view / 2];
    [camera.left, camera.right] = [(-view / 2) * aspect, (view / 2) * aspect];
    camera.updateProjectionMatrix();
    camera.updateMatrixWorld();
  }

  /** Where every door is on screen right now. */
  function doorBoxes() {
    return Object.fromEntries(
      stairs!.doors.map((d) => {
        const at = d.corners.map((c) => c.clone().project(camera)).map((c) => [((c.x + 1) / 2) * width, ((1 - c.y) / 2) * height]);
        const [xs, ys] = [at.map((c) => c[0]), at.map((c) => c[1])];
        const [left, top] = [Math.min(...xs), Math.min(...ys)];
        // Corners run bottom left, bottom right, top right, top left as you face the door.
        const [bl, , tr, tl] = at;
        const across = [tr[0] - tl[0], tr[1] - tl[1]].map((v) => v / (DOOR.width + DOOR.frame * 2) / LABEL_PPU);
        const down = [bl[0] - tl[0], bl[1] - tl[1]].map((v) => v / (DOOR.height + DOOR.frame) / LABEL_PPU);
        const middle = [(tl[0] + tr[0]) / 2 - left, (tl[1] + tr[1]) / 2 - top];
        const label = `matrix(${[...across, ...down, ...middle].map((v) => v.toFixed(4)).join()})`;
        return [d.id, { left, top, width: Math.max(...xs) - left, height: Math.max(...ys) - top, label }];
      }),
    ) as Record<Door, DoorBox>;
  }

  function frameStairs() {
    const { area, narrow } = measure();
    if (!stairs || narrow !== isNarrow) {
      stairs = buildStairs((isNarrow = narrow), pane);
      photograph();
    }
    // Fit the drawing to its area by measuring it from the isometric side.
    const { right, up } = axes(ISO.yaw, ISO.tilt);
    const [x, y] = [right, up].map((axis) => {
      const all = stairs!.points.map((p) => p.dot(axis));
      return [Math.min(...all), Math.max(...all)];
    });
    const perPixel = Math.max((x[1] - x[0]) / area.width, (y[1] - y[0]) / area.height);
    home.view = perPixel * height;
    const cx = (x[0] + x[1]) / 2 - (area.left + area.width / 2 - width / 2) * perPixel;
    const cy = (y[0] + y[1]) / 2 + (area.top + area.height / 2 - height / 2) * perPixel;
    new THREE.Box3().setFromPoints(stairs.points).getCenter(home.pivot);
    home.x = cx - home.pivot.dot(right);
    home.y = cy - home.pivot.dot(up);

    const keep = walk.near;
    aimStairs(0);
    const boxes = doorBoxes();
    aimStairs(keep);
    onDoors(boxes);
  }

  function photograph() {
    const c = new THREE.OrthographicCamera(-2.05, 2.05, 4.15, -4.15, 0.1, 200);
    c.position.set(40, 32.5, 40);
    c.lookAt(-0.6, 0.4, -0.6);
    renderer.setRenderTarget(photo);
    renderer.render(stairs!.scene, c);
    renderer.setRenderTarget(null);
  }

  function resize() {
    width = canvas.clientWidth;
    height = canvas.clientHeight;
    if (!width || !height) return;
    renderer.setPixelRatio(ratio);
    renderer.setSize(width, height, false);
    pane.uniforms.size.value.set(renderer.domElement.width, renderer.domElement.height);
    gallery.setRatio(ratio);
    gallery.resize(width, height);
    frameStairs();
  }

  function draw(dt: number) {
    const s = stairs;
    if (!s) return;
    const quick = still ? 1 : 1 - Math.exp(-dt * 9);
    eased.x += ((still ? 0 : mouse.x) - eased.x) * (1 - Math.exp(-dt * 4));
    eased.y += ((still ? 0 : mouse.y) - eased.y) * (1 - Math.exp(-dt * 4));
    const inSky = place === "work" && !walking;

    if (inSky || (focus === "work" && walking) || swing.work > 0.01) {
      gallery.update(scroll.t, scroll.creep, clock.time, eased, pickHover, still);
      if (!inSky) {
        // Seen through a gap in a door, half the detail is plenty.
        const k = walking ? 1 : 0.5;
        const [w, h] = [Math.round(renderer.domElement.width * k), Math.round(renderer.domElement.height * k)];
        if (through.width !== w || through.height !== h) through.setSize(w, h);
        renderer.setRenderTarget(through);
        renderer.render(gallery.scene, gallery.camera);
        renderer.setRenderTarget(null);
      }
    }
    if (inSky) {
      renderer.render(gallery.scene, gallery.camera);
      return;
    }
    for (const d of s.doors) {
      const chosen = walking && focus === d.id;
      const goal = chosen ? 1 : hover === d.id && !walking ? 0.62 : d.id === "work" ? AJAR : 0;
      swing[d.id] += (goal - swing[d.id]) * quick;
      d.swing(swing[d.id]);
      d.spill.material.opacity = Math.min(0.6, swing[d.id] * 0.9);
      const lineGoal = chosen || (hover === d.id && !walking) ? 1 : 0;
      const pace = still ? 1 : dt / (lineGoal ? 0.75 : 0.35);
      drawn[d.id] += Math.max(-pace, Math.min(pace, lineGoal - drawn[d.id]));
      d.line.draw(drawn[d.id] * (d.line.length + 0.1) - 0.06);
    }
    if (!still) s.panels.forEach((p, i) => (p.mesh.position.y = p.y + Math.sin(clock.time * 0.6 + i * 1.9) * 0.07));
    // A door under the cursor holds still, so it is easy to click.
    const moved = !hover && Math.abs(eased.x - turned.x) + Math.abs(eased.y - turned.y) > 0.0004;
    if (moved) [turned.x, turned.y] = [eased.x, eased.y];
    aimStairs(walk.near);
    if (moved && !walking) onTurn(doorBoxes());
    renderer.render(s.scene, camera);
  }

  let frame = 0;
  let slow = 0;
  function loop(now: number) {
    frame = requestAnimationFrame(loop);
    const raw = Math.max(0, now - clock.last) / 1000;
    clock.last = now;
    if (raw > 0.4) return;
    const dt = Math.min(raw, 0.05);
    clock.time += dt;
    // Rooms cover the canvas completely, so there is nothing to draw behind them.
    if (place !== "stairs" && place !== "work" && !walking) return;
    // Slower machines get fewer pixels rather than fewer frames.
    slow = raw > 0.03 ? slow + 1 : Math.max(0, slow - 1);
    if (slow > 45 && ratio > 1) {
      ratio = Math.max(1, ratio * 0.75);
      slow = 0;
      resize();
    }
    draw(dt);
  }

  const onMove = (e: PointerEvent) => {
    if (e.pointerType !== "mouse") return;
    mouse.x = (e.clientX / width) * 2 - 1;
    mouse.y = (e.clientY / height) * 2 - 1;
    if (place !== "work" || walking) return;
    const over = (e.target as Element).closest?.("a, button") ? -1 : gallery.pick(mouse.x, mouse.y);
    if (over === pickHover) return;
    pickHover = over;
    document.documentElement.style.cursor = over > 0 ? "pointer" : "";
    if (over > 0) sound.lift(mouse.x * 0.5);
  };
  const onClick = (e: MouseEvent) => {
    if (place !== "work" || walking || (e.target as Element).closest("a, button, input, article")) return;
    const stop = gallery.pick((e.clientX / width) * 2 - 1, (e.clientY / height) * 2 - 1);
    if (stop > 0) onPick(stop);
  };
  const onOut = () => (mouse.x = mouse.y = 0);
  document.documentElement.addEventListener("pointerleave", onOut);
  window.addEventListener("pointermove", onMove, { passive: true });
  window.addEventListener("click", onClick);

  ratio = Math.min(devicePixelRatio, 2);
  resize();
  clock.last = performance.now();
  frame = requestAnimationFrame(loop);

  const isDoor = (p: Place): p is Door => (doorIds as string[]).includes(p);
  const settle = (next: Place) => {
    walking = false;
    place = next;
    walk.near = 0;
    pickHover = -1;
    document.documentElement.style.cursor = "";
  };

  return {
    resize,
    jump: settle,
    hover(id: Door | null) {
      if (id === hover) return;
      hover = id;
      if (id && !walking) sound.creak();
    },
    scroll(t: number, creep: number) {
      scroll.t = t;
      scroll.creep = creep;
    },
    /** Opens a door and goes through it. Resolves once it fills the screen. */
    enter(id: Door) {
      focus = id;
      walking = true;
      hover = null;
      if (id === "work") scroll.t = scroll.creep = 0;
      sound.open();
      return new Promise<void>((done) => {
        gsap.killTweensOf(walk);
        gsap.to(walk, { near: 1, delay: still ? 0 : 0.35, duration: still ? 0.01 : 1.75, ease: "power2.inOut", onComplete: () => (settle(id), done()) });
      });
    },
    /** Steps back out onto the stairs. */
    leave(from: Place) {
      focus = isDoor(from) ? from : "work";
      walking = true;
      walk.near = 1;
      swing[focus] = 1;
      drawn[focus] = 1;
      return new Promise<void>((done) => {
        gsap.killTweensOf(walk);
        gsap.to(walk, {
          near: 0,
          duration: still ? 0.01 : 1.5,
          ease: "power2.inOut",
          onComplete: () => {
            settle("stairs");
            sound.shut();
            done();
          },
        });
      });
    },
    dispose() {
      cancelAnimationFrame(frame);
      gsap.killTweensOf(walk);
      document.documentElement.removeEventListener("pointerleave", onOut);
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("click", onClick);
      through.dispose();
      photo.dispose();
      renderer.dispose();
    },
  };
}
export type Engine = ReturnType<typeof createEngine>;
