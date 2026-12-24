"use client";

import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import * as THREE from "three";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useGSAP } from "@gsap/react";
import { visitors } from "@/content/site";
import { walkTo } from "@/lib/scroll";
import { sound } from "@/lib/sound";
import { setInkSize } from "@/scene/ink";
import { DOOR, FRONT, ROOM, type Spot } from "@/scene/plan";
import { BOARD, buildShop, disposeShop, type Shop as Built } from "@/scene/shop";
import { LENGTH, artStop, catLeavesCounter, planWalk, receiptWindow, stopAt, type Mount } from "@/scene/walk";
import { HeroFoot, HeroTop } from "./Hero";
import { Labels, Menu, Receipt, Seat } from "./Panels";

gsap.registerPlugin(useGSAP, ScrollTrigger);

const smooth = (t: number) => {
  const x = Math.min(1, Math.max(0, t));
  return x * x * (3 - 2 * x);
};

/** Places CSS pixels on a plane in the shop: `ppm` pixels to the metre, from the top left corner. */
function mountMatrix({ x, y, z, yaw, ppm }: Mount, pitch = 0) {
  return new THREE.Matrix4()
    .makeTranslation(x, y, z)
    .multiply(new THREE.Matrix4().makeRotationY(yaw))
    .multiply(new THREE.Matrix4().makeRotationX(pitch))
    .multiply(new THREE.Matrix4().makeScale(1 / ppm, -1 / ppm, 1 / ppm));
}

type Panel = { el: HTMLElement; local: THREE.Matrix4; parent?: THREE.Object3D; w: number; h: number; outside: boolean };

/** A phone on its side is too short to stand in the shop, so it gets the plain page. */
const SHORT = "(max-height: 479px) and (orientation: landscape)";
const watchShort = (fn: () => void) => {
  const query = matchMedia(SHORT);
  query.addEventListener("change", fn);
  return () => query.removeEventListener("change", fn);
};

const SIGN_PPM = 200;
const BOARD_PPM = 260;

export default function Shop() {
  const section = useRef<HTMLElement>(null);
  const stage = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const heroTop = useRef<HTMLDivElement>(null);
  const heroFoot = useRef<HTMLDivElement>(null);
  const sign = useRef<HTMLDivElement>(null);
  const board = useRef<HTMLDivElement>(null);
  const open = useRef<HTMLDivElement>(null);
  const [labels] = useState(() => Array.from({ length: 6 }, () => ({ current: null as HTMLElement | null })));
  const menu = useRef<HTMLElement>(null);
  const receipt = useRef<HTMLElement>(null);
  const seat = useRef<HTMLElement>(null);
  const swingSign = useRef<() => void>(() => {});
  const [visitor, setVisitor] = useState(-1);
  const [noWebgl, setNoWebgl] = useState(false);
  const short = useSyncExternalStore(watchShort, () => matchMedia(SHORT).matches, () => false);
  const flat = noWebgl || short;

  useGSAP(
    () => {
      if (flat) return;
      const el = stage.current!;
      let renderer: THREE.WebGLRenderer;
      try {
        renderer = new THREE.WebGLRenderer({ canvas: canvas.current!, antialias: true, alpha: true });
      } catch {
        // No WebGL: the same words and pictures become an ordinary page.
        setNoWebgl(true);
        return;
      }
      const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
      const hour = new Date().getHours();
      const night = hour >= 18 || hour < 7;
      const camera = new THREE.PerspectiveCamera(50, 1, 0.05, 60);
      const ray = new THREE.Raycaster();
      const signTurn = { angle: 0 };

      let shop: Built | null = null;
      let walk: ReturnType<typeof planWalk>;
      let panels: Panel[] = [];
      let [width, height] = [0, 0];
      let goal = 0;
      let now = 0;
      let dirty = true;
      let onScreen = true;
      let busyUntil = 0;
      let spot: Spot | null = null;
      let isIn = false;
      let served = false;
      let printed = false;
      let active = -1;
      let hover = -1; // index of a frame, or 6 for the cat
      let frame = 0;
      let nextFrame = 0;
      let blinkAt = 2;
      const mouse = { x: 0, y: 0, over: false, moved: false };
      const eased = { x: 0, y: 0 };
      const lift = [0, 0, 0, 0, 0, 0];
      const turn = [0, 0, 0, 0, 0, 0];

      const layout = () => {
        width = el.clientWidth;
        height = el.clientHeight;
        const narrow = width < 1024;
        if (!shop || walk.narrow !== narrow) {
          if (shop) disposeShop(shop);
          shop = buildShop({ narrow, night, onLoad: () => void (dirty = true) });
          shop.art.forEach((a, i) => (turn[i] = a.tilt));
          spot = null;
        }
        renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
        renderer.setSize(width, height, false);
        setInkSize(width, height, narrow ? 0.72 : width < 1200 ? 0.88 : 1);

        const size = (n: HTMLElement) => ({ w: n.offsetWidth, h: n.offsetHeight });
        const [m, r, s] = [menu.current!, receipt.current!, seat.current!].map(size);
        walk = planWalk(width, height, {
          labels: labels.map((l) => size(l.current!)),
          menu: m,
          receipt: r,
          seat: s,
          heroBottom: heroTop.current!.offsetTop + heroTop.current!.offsetHeight,
          heroFoot: heroFoot.current!.offsetHeight,
        });
        const { mounts } = walk;
        const pin = (n: HTMLElement, mount: Mount, more: Partial<Panel> & { pitch?: number } = {}): Panel => {
          const { w, h } = size(n);
          return { el: n, w, h, outside: false, ...more, local: mountMatrix(mount, more.pitch) };
        };
        const flatMount = (x: number, y: number, z: number, ppm: number): Mount => ({ x, y, z, yaw: 0, ppm });
        const half = (n: HTMLElement, ppm: number) => n.offsetWidth / 2 / ppm;
        panels = [
          ...labels.map((l, i) => pin(l.current!, mounts.labels[i])),
          pin(menu.current!, mounts.menu),
          pin(receipt.current!, mounts.receipt),
          pin(seat.current!, mounts.seat),
          pin(sign.current!, flatMount(-half(sign.current!, SIGN_PPM), 0, 0.07, SIGN_PPM), { parent: shop.sign, outside: true }),
          pin(board.current!, flatMount(BOARD.x - half(board.current!, BOARD_PPM), BOARD.top, BOARD.z - 0.15, BOARD_PPM), {
            outside: true,
            pitch: -BOARD.lean,
          }),
          pin(open.current!, flatMount((DOOR.left - DOOR.right) / 2 - half(open.current!, SIGN_PPM), 1.825, 0.014, SIGN_PPM), {
            parent: shop.door,
            outside: true,
          }),
        ];
        const pad = narrow ? 0.09 : 0.16;
        const [bw, bh] = [m.w / mounts.menu.ppm, m.h / mounts.menu.ppm];
        shop.board.scale.set(bw + pad, bh + pad, 1);
        shop.board.position.set(0, mounts.menu.y - bh / 2, ROOM.back + 0.05);
        dirty = true;
      };

      const project = new THREE.Matrix4();
      const toScreen = new THREE.Matrix4();
      const full = new THREE.Matrix4();
      const corner = new THREE.Vector4();

      const placePanels = (z: number) => {
        project.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse);
        toScreen.set(width / 2, 0, 0, width / 2, 0, -height / 2, 0, height / 2, 0, 0, 1, 0, 0, 0, 0, 1);
        project.premultiply(toScreen);
        // The canvas can't hide HTML behind the shopfront, so the words inside fade up in the doorway.
        const indoors = smooth((0.35 - z) / 0.9);
        for (const p of panels) {
          full.copy(project);
          if (p.parent) full.multiply(p.parent.matrixWorld);
          full.multiply(p.local);
          let near = Infinity;
          let [x0, x1] = [Infinity, -Infinity];
          const xs: number[] = [];
          for (const [cx, cy] of [[0, 0], [p.w, 0], [p.w, p.h], [0, p.h]]) {
            corner.set(cx, cy, 0, 1).applyMatrix4(full);
            near = Math.min(near, corner.w);
            x0 = Math.min(x0, corner.x / corner.w);
            x1 = Math.max(x1, corner.x / corner.w);
            xs.push(corner.x / corner.w);
          }
          const base = p.outside ? 1 - smooth((0.9 - z) / 0.5) : indoors;
          // The menu wipes clean behind the receipt, so only one thing asks to be read.
          const alpha = p.el === menu.current ? base * (1 - smooth((now - receiptWindow[0]) / 0.4)) : base;
          // Hidden panels keep opacity 0 rather than display none, so the text stays reachable.
          const shown = alpha > 0.01 && near > 0.12 && xs[1] > xs[0] && x1 > 0 && x0 < width;
          p.el.style.opacity = shown ? alpha.toFixed(3) : "0";
          if (!shown) {
            p.el.style.transform = "translate(-9999px, 0)";
            continue;
          }
          const k = 1 / full.elements[15];
          p.el.style.transform = `matrix3d(${full.elements.map((v) => Number((v * k).toPrecision(9))).join()})`;
        }
      };

      const pick = () => {
        if (!shop) return;
        let next = -1;
        if (mouse.over && camera.position.z < 6) {
          ray.setFromCamera(new THREE.Vector2(mouse.x, -mouse.y), camera);
          const hits = ray.intersectObjects(shop.scene.children, true);
          for (let o: THREE.Object3D | null = hits[0]?.object ?? null; o; o = o.parent) {
            if (o === shop.cat.group) next = 6;
            if (typeof o.userData.art === "number") next = o.userData.art;
          }
        }
        if (next === hover) return;
        hover = next;
        el.style.cursor = hover >= 0 ? "pointer" : "";
        if (hover >= 0 && hover < 6) sound.knock(mouse.x * 0.5);
        if (hover === 6) {
          sound.purr();
          blinkAt = 0;
        }
      };

      const draw = (time: number, ease: number) => {
        const s = shop!;
        const pose = calm ? walk.nearestStop(now) : walk.pose(now);
        camera.position.set(pose.x + eased.x * 0.05, pose.y - eased.y * 0.03, pose.z);
        camera.rotation.set(-eased.y * 0.006, pose.yaw - eased.x * 0.012, 0, "YXZ");
        camera.fov = walk.fov;
        camera.aspect = width / height;
        camera.setViewOffset(width, height, 0, pose.shift, width, height);
        camera.updateMatrixWorld();

        const { z } = pose;
        s.door.rotation.y = 1.68 * smooth((5 - z) / 2.6) * (1 - smooth((-1.6 - z) / 0.6));
        s.sign.rotation.z = signTurn.angle;

        const next: Spot = z > 0.4 && now < 3 ? "street" : now < catLeavesCounter ? "counter" : "sill";
        if (next !== spot) s.moveCat((spot = next), walk.narrow);
        s.cat.group.rotation.y = Math.atan2(camera.position.x - s.cat.group.position.x, camera.position.z - s.cat.group.position.z);
        s.cat.look.position.x = eased.x * 0.017;
        s.cat.look.position.y = s.cat.lookY - eased.y * 0.012;
        s.cat.eyes.scale.y = time > blinkAt && time < blinkAt + 0.16 ? 0.12 : 1;
        if (time > blinkAt + 0.16) blinkAt = time + 2 + Math.random() * 4;

        s.art.forEach(({ group, tilt }, i) => {
          const straight = i === active || i === hover;
          turn[i] += ((straight ? 0 : tilt) - turn[i]) * ease * 0.8;
          lift[i] += ((i === hover ? 1 : 0) - lift[i]) * ease;
          group.rotation.z = turn[i];
          group.position.z = lift[i] * 0.09;
        });
        s.steam.forEach((g, i) => (g.visible = i === frame % s.steam.length));
        s.scene.updateMatrixWorld();

        const paper = calm ? (now > receiptWindow[0] ? 1 : 0) : smooth((now - receiptWindow[0]) / (receiptWindow[1] - receiptWindow[0]));
        receipt.current!.style.setProperty("--out", `${((1 - paper) * 100).toFixed(2)}%`);

        const leave = calm ? (now > 0.45 ? 1 : 0) : smooth(now * 2.4 - 0.12);
        for (const [n, dir] of [[heroTop.current!, -1], [heroFoot.current!, 1]] as const) {
          n.style.opacity = String(1 - leave);
          n.style.transform = `translate3d(0, ${(calm ? 0 : dir * leave * 70).toFixed(1)}px, 0)`;
          n.inert = leave > 0.6;
        }
        el.dataset.away = String(leave > 0.6);

        placePanels(z);
        renderer.render(s.scene, camera);
        return z;
      };

      const cues = (z: number, time: number) => {
        sound.place(smooth((2 - z) / 3));
        if (!isIn && z < 3.4) {
          isIn = true;
          sound.bell();
          if (!calm) {
            busyUntil = time + 2.6;
            shop!.lamps.forEach((l, i) => gsap.fromTo(l.rotation, { x: 0.07 - i * 0.02 }, { x: 0, duration: 2.6, ease: "elastic.out(1.4, .16)" }));
          }
        } else if (isIn && z > 5) isIn = false;
        const atMenu = Math.abs(now - stopAt["#services"]) < 0.45;
        if (atMenu && !served) sound.espresso();
        served = atMenu;
        const out = now > receiptWindow[0] + 0.1;
        if (out && !printed && now < receiptWindow[1] + 0.8) sound.print();
        printed = out;
        const near = [0, 1, 2, 3, 4, 5].find((i) => Math.abs(now - artStop(i)) < 0.42) ?? -1;
        if (near !== active) {
          active = near;
          if (near >= 0) sound.knock(near < 3 ? -0.2 : 0.2);
          busyUntil = Math.max(busyUntil, time + 0.9);
        }
      };

      const tick = (time: number, ms: number) => {
        if (!onScreen || !shop) return;
        const ease = 1 - Math.exp(-ms / 110);
        const gap = goal - now;
        const [dx, dy] = [mouse.x - eased.x, mouse.y - eased.y];
        if (!calm && time > nextFrame) {
          // Steam and blinks are drawn a few times a second, like a flip book.
          nextFrame = time + 0.16;
          frame++;
          dirty = true;
        }
        const moving = Math.abs(gap) > 1e-4 || Math.abs(dx) + Math.abs(dy) > 2e-3;
        if (!moving && !dirty && time > busyUntil) return;
        now = calm || Math.abs(gap) < 1e-4 ? goal : now + gap * ease;
        if (!calm) {
          eased.x += dx * ease * 0.6;
          eased.y += dy * ease * 0.6;
        }
        dirty = false;
        const z = draw(time, calm ? 1 : ease);
        cues(z, time);
        if (mouse.moved || moving) {
          const before = hover;
          mouse.moved = false;
          pick();
          if (before !== hover) busyUntil = Math.max(busyUntil, time + 0.8);
        }
      };

      const read = (y: number) => {
        goal = Math.min(LENGTH, Math.max(0, (y - section.current!.offsetTop) / height));
      };
      const onMove = (e: PointerEvent) => {
        if (e.pointerType !== "mouse") return;
        const box = el.getBoundingClientRect();
        mouse.x = ((e.clientX - box.left) / width) * 2 - 1;
        mouse.y = ((e.clientY - box.top) / height) * 2 - 1;
        mouse.over = !(e.target as Element).closest?.("a, button, input, header");
        mouse.moved = true;
        dirty = true;
      };
      const onClick = (e: MouseEvent) => {
        if ((e.target as Element).closest("a, button, input, label")) return;
        const box = el.getBoundingClientRect();
        mouse.x = ((e.clientX - box.left) / width) * 2 - 1;
        mouse.y = ((e.clientY - box.top) / height) * 2 - 1;
        mouse.over = true;
        pick();
        if (hover >= 0 && hover < 6) walkTo(artStop(hover));
      };
      /** Tabbing into the form from elsewhere walks you to the window seat. */
      const onFocus = (e: FocusEvent) => {
        if (seat.current!.contains(e.target as Node) && Math.abs(goal - stopAt["#call"]) > 0.4) walkTo(stopAt["#call"], 1);
      };

      layout();
      const trigger = ScrollTrigger.create({
        trigger: section.current,
        start: "top top",
        end: "bottom bottom",
        onRefresh: (self) => read(self.scroll()),
        onUpdate: (self) => read(self.scroll()),
      });
      read(trigger.scroll());
      now = goal;
      isIn = now > 0.9;
      printed = now > receiptWindow[0];
      draw(0, 1);
      el.dataset.ready = "true";

      swingSign.current = () => {
        sound.creak();
        dirty = true;
        if (calm) return;
        busyUntil = gsap.ticker.time + 1.3;
        gsap.fromTo(signTurn, { angle: -0.05 }, { angle: 0, duration: 1.2, ease: "elastic.out(1.2, .3)" });
      };

      const resize = new ResizeObserver(() => {
        layout();
        read(trigger.scroll());
      });
      for (const n of [el, heroTop.current!, heroFoot.current!, menu.current!, receipt.current!, seat.current!]) resize.observe(n);
      for (const l of labels) resize.observe(l.current!);
      const seen = new IntersectionObserver(([entry]) => (onScreen = entry.isIntersecting));
      seen.observe(el);
      gsap.ticker.add(tick);
      addEventListener("pointermove", onMove, { passive: true });
      el.addEventListener("click", onClick);
      el.addEventListener("focusin", onFocus);

      return () => {
        gsap.ticker.remove(tick);
        resize.disconnect();
        seen.disconnect();
        removeEventListener("pointermove", onMove);
        el.removeEventListener("click", onClick);
        el.removeEventListener("focusin", onFocus);
        if (shop) disposeShop(shop);
        renderer.dispose();
        for (const n of [heroTop.current, heroFoot.current]) if (n) n.inert = false;
        delete el.dataset.ready;
      };
    },
    { scope: section, dependencies: [flat], revertOnUpdate: true },
  );

  // The new lettering has to be on the sign before it swings.
  useEffect(() => {
    if (visitor >= 0) swingSign.current();
  }, [visitor]);

  const { sign: lettering, board: chalk } = visitors[Math.max(0, visitor)];

  return (
    <section
      ref={section}
      id="top"
      data-walk={flat ? "flat" : "3d"}
      aria-label="The shop"
      className="walk relative"
      style={flat ? undefined : { height: `${(LENGTH + 1) * 100}svh` }}
    >
      <div ref={stage} className="stage">
        <canvas ref={canvas} aria-hidden className="absolute inset-0 h-full w-full" />
        <div className="panels">
          <div ref={sign} aria-hidden className="panel signboard" style={{ width: (FRONT.x - 0.24) * 2 * SIGN_PPM }}>
            {lettering}
          </div>
          <div ref={board} aria-hidden className="panel chalk">
            <b>Today</b>
            {chalk.map((c) => (
              <span key={c}>{c}</span>
            ))}
          </div>
          <div ref={open} aria-hidden className="panel open-sign">Open</div>
          <h2 className="sr-only">Work</h2>
          <Labels refs={labels} />
          <Menu ref={menu} />
          <Receipt ref={receipt} />
          <Seat ref={seat} />
        </div>
        <div ref={heroTop} className="hero-top">
          <HeroTop />
        </div>
        <div ref={heroFoot} className="hero-foot">
          <HeroFoot visitor={visitor} onPick={setVisitor} />
        </div>
      </div>
    </section>
  );
}
