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
  rx: -58, ry: -92, rr: 30, mx: -8, my: -89, mr: 29, cx: 42, cy: -93, cr: 31,
  hx: 82, hy: -138, ha: 0, turn: 0.8,
  fnx: 46, fny: 0, ffx: 60, ffy: 0, hnx: -66, hny: 0, hfx: -50, hfy: 0,
  th: 25, hk: 0, ta: -2.5, tc: 1.5, ts: 0.12,
  ear: 0, lid: 0, joy: 0, px: 0, py: 0, pup: 1, pitch: 0, sq: 1, gnd: 1,
};

const pose = (change: Partial<Pose>, from = stand): Pose => ({ ...from, ...change });

export const sit = pose({
  rx: -30, ry: -40, rr: 41, mx: -13, my: -76, mr: 37, cx: 9, cy: -106, cr: 32,
  hx: 22, hy: -164, turn: 0.5,
  fnx: 24, ffx: 40, hnx: 0, hfx: 14, th: 35, hk: 1, ta: 2.75, tc: 1.5, ts: 0.05,
});

/** Low and loaded, about to jump. */
export const crouch = pose({
  rx: -52, ry: -58, rr: 34, mx: -8, my: -52, mr: 31, cx: 34, cy: -46, cr: 30,
  hx: 76, hy: -80, turn: 1, fnx: 40, ffx: 54, hnx: -44, hfx: -30, th: 33, hk: 0.6,
  ta: -2.9, tc: 0.7, ts: 0.3, pup: 1.25, ear: 0.15,
});

/** Pushing off: long body, hind legs trailing. */
export const leap = pose({
  rx: -62, ry: -90, rr: 28, mx: -4, my: -98, mr: 26, cx: 52, cy: -100, cr: 29,
  hx: 98, hy: -130, turn: 1, fnx: 134, fny: -92, ffx: 126, ffy: -74,
  hnx: -128, hny: -38, hfx: -116, hfy: -22, ta: 2.9, tc: 0.5, ts: 0.05, gnd: 0, ear: 0.35, pup: 1.1,
});

/** Top of the arc: everything gathered in. */
export const tuck = pose({
  rx: -50, ry: -86, rr: 32, mx: -4, my: -102, mr: 30, cx: 44, cy: -90, cr: 30,
  hx: 86, hy: -122, turn: 0.9, fnx: 72, fny: -34, ffx: 88, ffy: -42,
  hnx: -30, hny: -28, hfx: -14, hfy: -34, th: 30, ta: -2.6, tc: 0.9, ts: 0.08, gnd: 0, ear: 0.1, pup: 1.1,
});

/** Coming down: front paws reaching for the ground. */
export const reach = pose({
  rx: -52, ry: -104, rr: 30, mx: -4, my: -100, mr: 28, cx: 44, cy: -92, cr: 30,
  hx: 88, hy: -122, turn: 0.9, fnx: 74, fny: -4, ffx: 90, ffy: -12,
  hnx: -58, hny: -30, hfx: -42, hfy: -36, ta: -1.9, tc: 0.7, ts: 0.08, gnd: 0, ear: 0.25, pup: 1.15, py: 3,
});

/** The moment of landing. */
export const squash = pose({
  rx: -48, ry: -62, rr: 35, mx: -8, my: -50, mr: 32, cx: 32, cy: -46, cr: 31,
  hx: 72, hy: -76, turn: 0.8, fnx: 48, ffx: 64, hnx: -46, hfx: -30, th: 33, hk: 0.5,
  ta: -1.5, tc: 0.6, ts: 0.1, lid: 0.4,
});

/** Front half low, one paw free to play with something ahead of it. */
export const play = pose({
  rx: -56, ry: -88, rr: 32, mx: -12, my: -72, mr: 30, cx: 32, cy: -58, cr: 30,
  hx: 68, hy: -92, ha: 4, turn: 0.9, fnx: 52, ffx: 44, hnx: -62, hfx: -46, th: 28,
  ta: -1.9, tc: 1.6, ts: 0.35, pup: 1.3, px: 4, py: 4,
});

/** Sitting, one paw lifted to the mouth. */
export const groom = pose({
  hx: 30, hy: -152, ha: 14, turn: 0.75, fnx: 50, fny: -122, lid: 1, ear: 0.1, cx: 12, cy: -104,
}, sit);

/** Sitting, leaning over to see what is below. */
export const peek = pose({
  cx: 20, cy: -92, hx: 60, hy: -124, ha: 12, turn: 0.9, py: 5, px: 4, fnx: 34, ffx: 48, ta: -2.9, tc: 1.4,
}, sit);

/** Sitting in the box, tail up so it stays inside. */
export const boxed = pose({ ta: -1.35, tc: -0.35, ts: 0.14, hk: 0.3 }, sit);

/** Lying down with the paws tucked under. */
export const loaf = pose({
  rx: -34, ry: -38, rr: 38, mx: 0, my: -42, mr: 38, cx: 32, cy: -36, cr: 32,
  hx: 58, hy: -66, ha: 2, turn: 0.4, fnx: 52, ffx: 62, hnx: -22, hfx: -10, th: 30, hk: 1,
  ta: 2.9, tc: 1.1, ts: 0.03,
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
    return { x: -span / 2 + span * ease(s), y: -Math.sin(Math.PI * s) * (15 + hurry * 9) };
  };
  const hn = beat(0, 0), fn = beat(0.75, 0.5), hf = beat(0.5, 0.5), ff = beat(0.25, 0);
  const w = phase * Math.PI * 2;
  const bob = Math.sin(w * 2) * (1.6 + hurry * 2);
  return pose({
    ry: stand.ry + bob + Math.sin(w) * 2, cy: stand.cy + 3 - bob - Math.sin(w) * 2, my: stand.my + 1,
    hy: stand.hy + 5 + Math.sin(w * 2 + 1) * 2, hx: stand.hx + 4, ha: Math.sin(w) * 1.5,
    fnx: 50 + fn.x, fny: fn.y, ffx: 54 + ff.x, ffy: ff.y,
    hnx: -60 + hn.x, hny: hn.y, hfx: -54 + hf.x, hfy: hf.y,
    ta: -2.35 - hurry * 0.3, tc: 1.35 - hurry * 0.6, ts: 0.16, px: 2,
  });
}
