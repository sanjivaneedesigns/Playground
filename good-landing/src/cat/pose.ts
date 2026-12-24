/**
 * Poses for the cat, in cat units: x points where the cat is facing, y points
 * down, and 0 is the ground under the middle of its body. Every value is a
 * plain number so any two poses can be blended.
 */
export type Pose = {
  /** Spine: rump, middle, chest. Position and thickness. */
  rx: number; ry: number; rr: number;
  mx: number; my: number; mr: number;
  cx: number; cy: number; cr: number;
  /** Head: position, tilt in degrees, and how far the face turns away from us. */
  hx: number; hy: number; ha: number; turn: number;
  /** Feet: front near, front far, hind near, hind far. */
  fnx: number; fny: number; ffx: number; ffy: number;
  hnx: number; hny: number; hfx: number; hfy: number;
  /** Thigh thickness, and how flat the hind foot lies (1 when sitting). */
  th: number; hk: number;
  /** Tail: angle at the root, curl along its length, sway. */
  ta: number; tc: number; ts: number;
  /** Face: ears back, eyelids, smile, pupil offset and size. */
  ear: number; lid: number; joy: number; px: number; py: number; pup: number;
  /** Whole body: pitch in degrees, vertical squash, 1 when the feet follow the ground. */
  pitch: number; sq: number; gnd: number;
};

export const stand: Pose = {
  rx: -45, ry: -70, rr: 32, mx: -6, my: -68, mr: 32, cx: 32, cy: -70, cr: 32,
  hx: 62, hy: -112, ha: 0, turn: 0.8,
  fnx: 34, fny: 0, ffx: 48, ffy: 0, hnx: -52, hny: 0, hfx: -36, hfy: 0,
  th: 27, hk: 0, ta: -2.4, tc: 1.4, ts: 0.14,
  ear: 0, lid: 0, joy: 0, px: 0, py: 0, pup: 1, pitch: 0, sq: 1, gnd: 1,
};

const pose = (change: Partial<Pose>, from = stand): Pose => ({ ...from, ...change });

export const sit = pose({
  rx: -24, ry: -40, rr: 42, mx: -9, my: -62, mr: 40, cx: 8, cy: -80, cr: 34,
  hx: 16, hy: -132, turn: 0.45,
  fnx: 20, ffx: 36, hnx: 2, hfx: 14, th: 36, hk: 1, ta: 2.75, tc: 1.6, ts: 0.06,
});

/** Low and loaded, about to jump. */
export const crouch = pose({
  rx: -42, ry: -54, rr: 36, mx: -6, my: -44, mr: 33, cx: 28, cy: -38, cr: 32,
  hx: 60, hy: -62, turn: 1, fnx: 34, ffx: 48, hnx: -36, hfx: -22, th: 34, hk: 0.6,
  ta: -2.9, tc: 0.7, ts: 0.3, pup: 1.12, ear: 0.15,
});

/** Pushing off: long body, hind legs trailing. */
export const leap = pose({
  rx: -52, ry: -74, rr: 30, mx: -4, my: -80, mr: 29, cx: 40, cy: -82, cr: 30,
  hx: 80, hy: -108, turn: 1, fnx: 104, fny: -72, ffx: 98, ffy: -56,
  hnx: -106, hny: -32, hfx: -96, hfy: -18, ta: 2.9, tc: 0.5, ts: 0.05, gnd: 0, ear: 0.35, pup: 1.05,
});

/** Top of the arc: everything gathered in. */
export const tuck = pose({
  rx: -40, ry: -70, rr: 34, mx: -4, my: -82, mr: 33, cx: 34, cy: -72, cr: 32,
  hx: 68, hy: -104, turn: 0.9, fnx: 58, fny: -24, ffx: 72, ffy: -30,
  hnx: -24, hny: -20, hfx: -10, hfy: -26, th: 30, ta: -2.6, tc: 0.9, ts: 0.08, gnd: 0, ear: 0.1, pup: 1.05,
});

/** Coming down: front paws reaching for the ground. */
export const reach = pose({
  rx: -42, ry: -86, rr: 32, mx: -4, my: -82, mr: 31, cx: 34, cy: -74, cr: 32,
  hx: 68, hy: -104, turn: 0.9, fnx: 58, fny: -2, ffx: 72, ffy: -10,
  hnx: -48, hny: -26, hfx: -34, hfy: -32, ta: -1.9, tc: 0.7, ts: 0.08, gnd: 0, ear: 0.25, pup: 1.1, py: 3,
});

/** The moment of landing. */
export const squash = pose({
  rx: -40, ry: -54, rr: 37, mx: -6, my: -42, mr: 34, cx: 28, cy: -38, cr: 33,
  hx: 58, hy: -58, turn: 0.8, fnx: 40, ffx: 54, hnx: -38, hfx: -24, th: 34, hk: 0.5,
  ta: -1.5, tc: 0.6, ts: 0.1, joy: 1,
});

/** Front half low, rump up, one paw free to play with something ahead of it. */
export const play = pose({
  rx: -44, ry: -74, rr: 35, mx: -10, my: -56, mr: 33, cx: 26, cy: -44, cr: 32,
  hx: 56, hy: -74, ha: 5, turn: 0.9, fnx: 44, ffx: 36, hnx: -48, hfx: -34, th: 30,
  ta: -1.8, tc: 1.5, ts: 0.4, pup: 1.15, px: 4, py: 4,
});

/** Lying at an edge with one paw hanging over it. */
export const dangle = pose({
  rx: -40, ry: -42, rr: 38, mx: -4, my: -40, mr: 36, cx: 26, cy: -36, cr: 33,
  hx: 50, hy: -56, ha: 12, turn: 0.8, fnx: 52, fny: 14, ffx: 30, hnx: -30, hfx: -16, th: 34, hk: 1,
  ta: -2.4, tc: 1.1, ts: 0.35, pup: 1.15, px: 3, py: 5,
});

/** Sitting, one paw lifted to the mouth. */
export const groom = pose({
  hx: 22, hy: -122, ha: 14, turn: 0.75, fnx: 40, fny: -92, lid: 1, ear: 0.1, cx: 10, cy: -78,
}, sit);

/** Sitting, leaning over to see what is below. */
export const peek = pose({
  cx: 18, cy: -70, hx: 46, hy: -98, ha: 12, turn: 0.9, py: 5, px: 4, fnx: 28, ffx: 42, ta: -2.9, tc: 1.4,
}, sit);

/** Sitting in the box, tail up so it stays inside. */
export const boxed = pose({ ta: -1.35, tc: -0.35, ts: 0.14, hk: 0.3, cy: -96, my: -72, hy: -150 }, sit);

/** Lying down with the paws tucked under. */
export const loaf = pose({
  rx: -30, ry: -39, rr: 39, mx: 0, my: -42, mr: 40, cx: 28, cy: -36, cr: 35,
  hx: 46, hy: -58, ha: 3, turn: 0.4, fnx: 44, ffx: 54, hnx: -18, hfx: -6, th: 31, hk: 1,
  ta: 2.9, tc: 1.2, ts: 0.03,
});

export const mix = (a: Pose, b: Pose, t: number): Pose => {
  const out = { ...a };
  for (const k in a) {
    const key = k as keyof Pose;
    out[key] = a[key] + (b[key] - a[key]) * t;
  }
  return out;
};

export const clamp = (v: number, lo = 0, hi = 1) => Math.min(hi, Math.max(lo, v));
export const ease = (t: number) => t * t * (3 - 2 * t);

/**
 * Four legs, each a quarter of a cycle apart, on the ground for most of it.
 * `phase` counts strides and comes from distance walked, so planted feet
 * do not slide.
 */
export function walk(phase: number, stride: number, hurry: number): Pose {
  const duty = 0.64 - hurry * 0.12;
  // A walk is four beats. A trot pairs opposite corners.
  const beat = (offset: number, trot: number) => {
    const p = (((phase + offset + (trot - offset) * hurry) % 1) + 1) % 1;
    const span = stride * duty;
    if (p < duty) return { x: span / 2 - p * stride, y: 0 };
    const s = (p - duty) / (1 - duty);
    return { x: -span / 2 + span * ease(s), y: -Math.sin(Math.PI * s) * (14 + hurry * 8) };
  };
  const hn = beat(0, 0), fn = beat(0.75, 0.5), hf = beat(0.5, 0.5), ff = beat(0.25, 0);
  const w = phase * Math.PI * 2;
  const bob = Math.sin(w * 2) * (2.2 + hurry * 2.4);
  return pose({
    ry: stand.ry + bob + Math.sin(w) * 2, cy: stand.cy + 3 - bob - Math.sin(w) * 2, my: stand.my + 1,
    hy: stand.hy + 5 + Math.sin(w * 2 + 1) * 2, hx: stand.hx + 4, ha: Math.sin(w) * 3,
    fnx: 36 + fn.x, fny: fn.y, ffx: 40 + ff.x, ffy: ff.y,
    hnx: -46 + hn.x, hny: hn.y, hfx: -40 + hf.x, hfy: hf.y,
    ta: -2.35 - hurry * 0.3, tc: 1.35 - hurry * 0.6, ts: 0.16, px: 2,
  });
}
