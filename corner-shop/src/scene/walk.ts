/**
 * The route through the shop. Scroll maps to `t` (in screen heights), and `t` maps to a camera pose.
 * Every stop is worked out from the size of the panel being read there, so text lands at
 * exactly its CSS size on any screen.
 */
import { DOOR, FRAME, HANGING, ROOM, TILL, WINDOW } from "./plan";

export type Pose = { x: number; y: number; z: number; yaw: number; shift: number };
export type Size = { w: number; h: number };
export type Sizes = { labels: Size[]; menu: Size; receipt: Size; seat: Size; heroBottom: number; heroFoot: number };
/** Where a panel is fixed: its top left corner, the way it faces, and CSS pixels per metre. */
export type Mount = { x: number; y: number; z: number; yaw: number; ppm: number };
type Key = Pose & { t: number; rest: boolean };

const LEFT = Math.PI / 2;
const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

/** Scroll position of each stop and how long it holds still, in screen heights. */
const TIMES = {
  doorstep: 0.95,
  inside: [1.55, 0.12],
  art: [2.4, 3.5, 4.6, 7.95, 9.05, 10.15],
  artRest: 0.4,
  menu: [5.7, 0.5],
  receipt: [6.75, 0.5],
  seat: 11.3,
};
export const LENGTH = TIMES.seat + 0.35;

export const stopAt = {
  "#top": 0,
  "#work": TIMES.art[0] + 0.12,
  "#services": TIMES.menu[0] + 0.12,
  "#about": TIMES.receipt[0] + 0.3,
  "#call": LENGTH,
};
export const artStop = (i: number) => TIMES.art[i] + 0.12;
export const catLeavesCounter = TIMES.art[4];
export const receiptWindow: [number, number] = [TIMES.menu[0] + TIMES.menu[1] + 0.12, TIMES.receipt[0] + 0.2];

export function planWalk(width: number, height: number, sizes: Sizes) {
  const narrow = width < 1024;
  const header = narrow ? 60 : 72;
  const fov = narrow ? 62 : 50;
  const f = height / 2 / Math.tan((fov * Math.PI) / 360);
  const mid = (header + height) / 2;
  /** Lens shift that puts world height `y` at screen height `at`. */
  const shift = (y: number, at: number, eye: number, ppm: number) => height / 2 - (y - eye) * ppm - at;

  const keys: Key[] = [];
  const stop = (t: number, hold: number, pose: Pose) => {
    keys.push({ ...pose, t, rest: true });
    if (hold) keys.push({ ...pose, t: t + hold, rest: true });
  };

  // The street: the whole shopfront fits between the headline and the choices below it.
  const room = height - sizes.heroBottom - sizes.heroFoot - (narrow ? 30 : 34);
  const streetPpm = Math.min(room / 4.95, (width * (narrow ? 1.06 : 0.96)) / 6.3);
  const slack = Math.max(0, room - streetPpm * 4.95);
  const pavement = height - sizes.heroFoot - streetPpm * 0.3 - slack * 0.35;
  stop(0, 0, { x: narrow ? 0.12 : 0, y: 1.5, z: f / streetPpm, yaw: 0, shift: shift(0, pavement, 1.5, streetPpm) });
  keys.push({ x: DOOR.centre, y: 1.6, z: 1.7, yaw: 0, shift: 0, t: TIMES.doorstep, rest: false });
  stop(TIMES.inside[0], TIMES.inside[1], { x: narrow ? 0.9 : 1.15, y: 1.66, z: -0.95, yaw: narrow ? 0.05 : 0.13, shift: 0 });

  const labels: Mount[] = [];
  HANGING.forEach(({ side, z }, i) => {
    const label = sizes.labels[i];
    const gap = narrow ? 18 : 40;
    let ppm: number, at: number, along: number, eye: number;
    if (narrow) {
      const zone = height - header - 28;
      ppm = Math.min((width - 36) / FRAME.width, Math.max(90, zone - gap - label.h) / FRAME.height);
      const total = ppm * FRAME.height + gap + label.h;
      at = mid - total / 2 + (ppm * FRAME.height) / 2;
      along = 0;
      eye = 1.5;
    } else {
      const spare = Math.min(width - 96, 1140) - label.w - gap;
      ppm = Math.min(spare / FRAME.width, ((height - header) * 0.68) / FRAME.height);
      at = mid;
      along = (gap + label.w) / 2 / ppm;
      eye = 1.68;
    }
    const yaw = side < 0 ? LEFT : -LEFT;
    const right = side < 0 ? -1 : 1; // which way along z is "right" when facing this wall
    stop(TIMES.art[i], TIMES.artRest, {
      x: side * (ROOM.x - f / ppm),
      y: eye,
      z: z + right * along,
      yaw,
      shift: shift(FRAME.y, at, eye, ppm),
    });
    labels.push({
      x: side * (ROOM.x - 0.012),
      y: narrow ? FRAME.y - FRAME.height / 2 - gap / ppm : FRAME.y + label.h / 2 / ppm,
      z: z + right * (narrow ? -label.w / 2 / ppm : FRAME.width / 2 + gap / ppm),
      yaw,
      ppm,
    });
  });

  // The menu hangs on the back wall and the counter stays in view under it.
  const menuPpm = Math.min(sizes.menu.w / (narrow ? 2.35 : 5.1), sizes.menu.h / 1.45);
  const menuTop = 3.42;
  const menuEye = 1.9;
  const menuAt = header + clamp((height - header) * 0.07, 16, 64) + sizes.menu.h / 2;
  const menuMid = menuTop - sizes.menu.h / 2 / menuPpm;
  stop(TIMES.menu[0], TIMES.menu[1], {
    x: 0,
    y: menuEye,
    z: ROOM.back + f / menuPpm,
    yaw: 0,
    shift: shift(menuMid, menuAt, menuEye, menuPpm),
  });
  const menu: Mount = { x: -sizes.menu.w / 2 / menuPpm, y: menuTop, z: ROOM.back + 0.09, yaw: 0, ppm: menuPpm };

  // The till prints the receipt upwards. Keep its slot just above the bottom of the screen.
  const receiptPpm = 760;
  const receiptAt = Math.min(mid, height - 70 - sizes.receipt.h / 2);
  const receiptMid = TILL.slot + sizes.receipt.h / 2 / receiptPpm;
  stop(TIMES.receipt[0], TIMES.receipt[1], {
    x: narrow ? TILL.x : TILL.x - 0.22,
    y: receiptMid,
    z: TILL.z + f / receiptPpm,
    yaw: 0,
    shift: shift(receiptMid, receiptAt, receiptMid, receiptPpm),
  });
  const receipt: Mount = {
    x: TILL.x - sizes.receipt.w / 2 / receiptPpm,
    y: TILL.slot + sizes.receipt.h / receiptPpm,
    z: TILL.z,
    yaw: 0,
    ppm: receiptPpm,
  };

  // The window seat, looking back out at the street.
  const glassTop = WINDOW.top - 0.46; // under the transom bar
  const glass = glassTop - WINDOW.bottom;
  const seatPpm = Math.max((sizes.seat.h + 36) / glass, narrow ? 0 : Math.min(230, width / 6));
  const seatMid = (glassTop + WINDOW.bottom) / 2;
  const seatX = (WINDOW.left + WINDOW.right) / 2;
  stop(TIMES.seat, 0.35, {
    x: seatX,
    y: 1.6,
    z: -0.12 - f / seatPpm,
    yaw: -Math.PI,
    shift: shift(seatMid, header + (height - header) * 0.44, 1.6, seatPpm),
  });
  const seat: Mount = {
    x: seatX + sizes.seat.w / 2 / seatPpm,
    y: seatMid + sizes.seat.h / 2 / seatPpm,
    z: -0.12,
    yaw: Math.PI,
    ppm: seatPpm,
  };

  keys.sort((a, b) => a.t - b.t);

  return {
    fov,
    narrow,
    streetPpm,
    mounts: { labels, menu, receipt, seat },
    pose: (t: number) => sample(keys, t),
    nearestStop: (t: number) => sample(keys, keys.reduce((a, b) => (b.rest && Math.abs(b.t - t) < Math.abs(a.t - t) ? b : a)).t),
  };
}

const AXES = ["x", "y", "z", "yaw", "shift"] as const;

/** Cubic easing between keys: still at rests, and flowing through the ones that are only passed. */
function sample(keys: Key[], t: number): Pose {
  const last = keys.length - 1;
  if (t <= keys[0].t) return keys[0];
  if (t >= keys[last].t) return keys[last];
  const i = keys.findIndex((k) => k.t > t) - 1;
  const a = keys[i];
  const b = keys[i + 1];
  const dt = b.t - a.t;
  const u = (t - a.t) / dt;
  const pose = {} as Pose;
  for (const axis of AXES) {
    const slope = (j: number) => {
      const k = keys[j];
      if (k.rest) return 0;
      const before = (k[axis] - keys[j - 1][axis]) / (k.t - keys[j - 1].t);
      const after = (keys[j + 1][axis] - k[axis]) / (keys[j + 1].t - k.t);
      // Never overshoot, or the camera would clip the door frame.
      return before * after <= 0 ? 0 : (2 * before * after) / (before + after);
    };
    const d = b[axis] - a[axis];
    const m0 = slope(i) * dt;
    const m1 = slope(i + 1) * dt;
    pose[axis] = a[axis] + m0 * u + (3 * d - 2 * m0 - m1) * u * u + (m0 + m1 - 2 * d) * u * u * u;
  }
  return pose;
}
