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
  /** 1 when the front paws hold on to an edge above. */
  grip: number;
};

export const stand: Pose = {
  rx: -52, ry: -88, rr: 26, mx: -8, my: -84, mr: 24, cx: 36, cy: -86, cr: 25,
  hx: 72, hy: -128, ha: 0, turn: 0.8,
  fnx: 36, fny: 0, ffx: 52, ffy: 0, hnx: -60, hny: 0, hfx: -42, hfy: 0,
  th: 24, hk: 0, ta: -2.1, tc: 1.3, ts: 0.14,
  ear: 0, lid: 0, joy: 0, px: 0, py: 0, pup: 1, pitch: 0, sq: 1, gnd: 1, grip: 0,
};

const pose = (change: Partial<Pose>, from = stand): Pose => ({ ...from, ...change });

export const sit = pose({
  rx: -26, ry: -36, rr: 36, mx: -14, my: -64, mr: 31, cx: 6, cy: -92, cr: 24,
  hx: 20, hy: -138, turn: 0.45,
  fnx: 20, ffx: 36, hnx: 2, hfx: 14, th: 32, hk: 1, ta: 2.9, tc: 1.7, ts: 0.06,
});

/** Low and loaded, about to jump. */
export const crouch = pose({
  rx: -46, ry: -56, rr: 30, mx: -8, my: -44, mr: 27, cx: 32, cy: -38, cr: 26,
  hx: 68, hy: -62, turn: 1, fnx: 38, ffx: 52, hnx: -42, hfx: -28, th: 29, hk: 0.6,
  ta: -2.9, tc: 0.7, ts: 0.3, pup: 1.12, ear: 0.15,
});

/** Pushing off: long body, hind legs trailing. */
export const leap = pose({
  rx: -62, ry: -74, rr: 24, mx: -8, my: -82, mr: 23, cx: 44, cy: -86, cr: 25,
  hx: 88, hy: -112, turn: 1, fnx: 118, fny: -72, ffx: 108, ffy: -54,
  hnx: -122, hny: -34, hfx: -108, hfy: -16, th: 21, ta: 3, tc: 0.5, ts: 0.05, gnd: 0, ear: 0.35, pup: 1.05,
});

/** Top of the arc: everything gathered in. */
export const tuck = pose({
  rx: -44, ry: -72, rr: 28, mx: -4, my: -88, mr: 27, cx: 36, cy: -76, cr: 26,
  hx: 72, hy: -108, turn: 0.9, fnx: 62, fny: -22, ffx: 78, ffy: -30,
  hnx: -26, hny: -16, hfx: -8, hfy: -24, th: 26, ta: -2.6, tc: 0.9, ts: 0.08, gnd: 0, ear: 0.1, pup: 1.05,
});

/** Coming down: front paws reaching for the ground. */
export const reach = pose({
  rx: -48, ry: -92, rr: 26, mx: -8, my: -86, mr: 25, cx: 36, cy: -78, cr: 25,
  hx: 74, hy: -108, turn: 0.9, fnx: 62, fny: 0, ffx: 78, ffy: -10,
  hnx: -58, hny: -22, hfx: -40, hfy: -30, ta: -1.9, tc: 0.7, ts: 0.08, gnd: 0, ear: 0.25, pup: 1.1, py: 3,
});

/** The moment of landing. */
export const squash = pose({
  rx: -44, ry: -58, rr: 30, mx: -8, my: -44, mr: 28, cx: 30, cy: -38, cr: 27,
  hx: 62, hy: -58, turn: 0.8, fnx: 42, ffx: 56, hnx: -42, hfx: -28, th: 29, hk: 0.5,
  ta: -1.5, tc: 0.6, ts: 0.1, joy: 1,
});

/** Front half low, rump up, one paw free to play with something ahead of it. */
export const play = pose({
  rx: -46, ry: -82, rr: 29, mx: -14, my: -62, mr: 27, cx: 24, cy: -42, cr: 26,
  hx: 54, hy: -70, ha: 5, turn: 0.9, fnx: 44, ffx: 36, hnx: -54, hfx: -38, th: 26,
  ta: -1.7, tc: 1.5, ts: 0.4, pup: 1.15, px: 4, py: 4,
});

/** Lying at an edge with one paw hanging over it. */
export const dangle = pose({
  rx: -44, ry: -36, rr: 31, mx: -6, my: -34, mr: 28, cx: 26, cy: -32, cr: 26,
  hx: 54, hy: -54, ha: 12, turn: 0.8, fnx: 52, fny: 14, ffx: 30, hnx: -30, hfx: -16, th: 29, hk: 1,
  ta: -2.4, tc: 1.1, ts: 0.35, pup: 1.15, px: 3, py: 5,
});

/** Sitting, one paw lifted to the mouth. */
export const groom = pose({
  hx: 24, hy: -130, ha: 16, turn: 0.8, fnx: 74, fny: -92, lid: 1, ear: 0.1, cx: 8, cy: -88,
}, sit);

/** Sitting, leaning over to see what is below. */
export const peek = pose({
  cx: 16, cy: -82, hx: 46, hy: -112, ha: 12, turn: 0.9, py: 5, px: 4, fnx: 28, ffx: 42, ta: -2.9, tc: 1.4,
}, sit);

/** Sitting in the box, tail curled up inside. */
export const boxed = pose({ ta: -0.3, tc: 4, ts: 0.03, hk: 0.3, cy: -98, my: -70, hy: -148 }, sit);

/** Lying down with the paws tucked under. */
export const loaf = pose({
  rx: -34, ry: -34, rr: 32, mx: -2, my: -36, mr: 32, cx: 28, cy: -32, cr: 28,
  hx: 50, hy: -52, ha: 3, turn: 0.4, fnx: 44, ffx: 54, hnx: -18, hfx: -6, th: 28, hk: 1,
  ta: 2.9, tc: 1.2, ts: 0.03,
});

/** A long bow: chest on the floor, rump in the air. */
export const stretch = pose({
  rx: -56, ry: -92, rr: 29, mx: -28, my: -56, mr: 25, cx: 18, cy: -26, cr: 21,
  hx: 50, hy: -50, ha: -5, turn: 0.7, fnx: 128, ffx: 108, hnx: -66, hfx: -46, th: 25,
  ta: -1.5, tc: 2, ts: 0.12, px: 2, py: -4,
});

/** Halloween. */
export const arch = pose({
  rx: -40, ry: -84, rr: 23, mx: -4, my: -122, mr: 22, cx: 30, cy: -86, cr: 23,
  hx: 72, hy: -98, ha: 6, turn: 0.8, fnx: 28, ffx: 42, hnx: -44, hfx: -28, th: 21,
  ta: -1.75, tc: 0.4, ts: 0.1, ear: 0.5, pup: 0.85,
});

/** Holding on by the front paws, everything else below the edge. */
export const hang = pose({
  rx: -10, ry: 150, rr: 25, mx: -8, my: 122, mr: 22, cx: -2, cy: 92, cr: 21,
  hx: 46, hy: 82, ha: 2, turn: 0.5, fnx: -12, fny: 0, ffx: 12, ffy: 0,
  hnx: -26, hny: 224, hfx: 6, hfy: 214, th: 21, ta: 2.1, tc: -1.5, ts: 0.22,
  gnd: 0, grip: 1, pup: 1.1, px: 2, py: 4,
});

/** Falling straight, all four feet looking for the floor. */
export const fall = pose({
  rx: -40, ry: -84, rr: 26, mx: -4, my: -98, mr: 25, cx: 32, cy: -84, cr: 25,
  hx: 62, hy: -120, turn: 0.6, fnx: 54, fny: -8, ffx: 74, ffy: -14, hnx: -62, hny: -10, hfx: -42, hfy: -16,
  ta: -1.6, tc: 0.4, ts: 0.1, gnd: 0, ear: 0.4, pup: 0.9, py: 4,
});

/** The same pose with everything moved up or down. */
export const shift = (p: Pose, dy: number): Pose => ({
  ...p, ry: p.ry + dy, my: p.my + dy, cy: p.cy + dy, hy: p.hy + dy, fny: p.fny + dy, ffy: p.ffy + dy, hny: p.hny + dy, hfy: p.hfy + dy,
});

export const mix = (a: Pose, b: Pose, t: number): Pose => {
  const out = { ...a };
  for (const k in a) {
    const key = k as keyof Pose;
    out[key] = a[key] + (b[key] - a[key]) * t;
  }
  // The tail goes round the back, never through the body.
  const turn = b.ta - a.ta;
  out.ta = a.ta + (turn - Math.round(turn / (Math.PI * 2)) * Math.PI * 2) * t;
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
    fnx: 38 + fn.x, fny: fn.y, ffx: 44 + ff.x, ffy: ff.y,
    hnx: -54 + hn.x, hny: hn.y, hfx: -46 + hf.x, hfy: hf.y,
    ta: -2.35 - hurry * 0.3, tc: 1.35 - hurry * 0.6, ts: 0.16, px: 2,
  });
}
