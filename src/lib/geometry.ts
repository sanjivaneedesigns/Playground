/**
 * Pure maths for the filing drawer. Everything is in stage pixels.
 *
 *   q  0 → 1   the drawer slides open
 *   p  0 → n-1 which folder is up. Whole numbers are at rest, fractions are mid-switch
 *
 * Every folder has two resting slots: one behind the open folder and one in
 * front of it. Switching moves a single folder from its back slot to its front one.
 */
export type Metrics = {
  width: number;
  height: number;
  count: number;
  mobile: boolean;
  folderWidth: number;
  tabHeight: number;
  step: number;
  backTop: number;
  lipClosed: number;
  lipOpen: number;
  paperHeight: number;
};

export const clamp = (v: number, lo = 0, hi = 1) => Math.min(hi, Math.max(lo, v));
export const mix = (a: number, b: number, t: number) => a + (b - a) * t;
export const smooth = (t: number) => {
  const x = clamp(t);
  return x * x * (3 - 2 * x);
};

export function measure(width: number, height: number, heroBottom: number, header: number, count: number): Metrics {
  const mobile = width < 760;
  const tabHeight = mobile ? 32 : 38;
  const step = clamp(height * 0.02, 12, 18);
  const backTop = header + tabHeight + 10;
  const lipOpen = height - clamp(height * 0.16, 92, 146);
  return {
    width,
    height,
    count,
    mobile,
    folderWidth: Math.min(Math.max(1040, height * 1.15), width - (mobile ? 36 : 150)),
    tabHeight,
    step,
    backTop,
    lipClosed: Math.max(heroBottom + 26 + tabHeight + count * step, height * 0.62),
    lipOpen,
    // The tallest sheet that fits under any number of folders in front or behind.
    paperHeight: Math.max(200, lipOpen - backTop - (count - 1) * step - tabHeight - 30),
  };
}

/** Scroll distances, in stage heights. The section's CSS height is built from these. */
export const OPEN = 0.9;
export const SEGMENT = 0.8;
export const TAIL = 0.3;
export const sceneHeight = (count: number) => 1 + OPEN + (count - 1) * SEGMENT + TAIL;

/** Turns raw scroll into q and p. Each folder rests for half its segment. */
export function readScroll(scroll: number, height: number, count: number) {
  const s = scroll / height;
  const raw = clamp((s - OPEN) / SEGMENT, 0, count - 1);
  const base = Math.floor(raw);
  return { q: clamp(s / OPEN), p: base + smooth((raw - base - 0.3) / 0.5) };
}

export function folderPose(i: number, m: Metrics, q: number, p: number) {
  const behind = m.count - 1 - i;
  const back = m.backTop + behind * m.step;
  const front = m.lipOpen - (i + 1) * m.step;
  const peek = m.lipClosed - (i + 1) * m.step;

  const passed = clamp(p - i); // 0 while open or waiting, 1 once filed in front
  const waiting = clamp(i - p, 0, m.count);
  const swing = Math.sin(passed * Math.PI);

  const filed = mix(back, front, smooth(passed)) - swing * 22;
  // The back folders leave first, so opening the drawer riffles through the work.
  const rise = smooth(q * 1.9 - (0.9 * behind) / (m.count - 1 || 1));

  const frontScale = 1.022 + behind * 0.006;
  const backScale = waiting < 1 ? mix(1, 0.965, waiting) : 0.965 - (waiting - 1) * 0.008;
  const openScale = passed > 0 ? mix(1, frontScale, passed) : backScale;

  return {
    y: mix(peek, filed, rise),
    scale: mix(frontScale, openScale, rise),
    tilt: -15 * swing,
    // Sits low while waiting, slides up when opened, tucks away once filed.
    paper: mix(24, clamp(i - p) * 54 + passed * 24, rise),
  };
}

/** Outline of the drawer: lip, front panel and the dark inside. */
export function drawerShape(m: Metrics, q: number) {
  const e = smooth(q);
  const lip = mix(m.lipClosed, m.lipOpen, e);
  const half = mix(Math.min(m.folderWidth * 1.08, m.width - 16), Math.min(m.folderWidth * 1.13, m.width - 8), e) / 2;
  const foot = half - mix(half * 0.03, half * 0.11, e);
  const panel = mix(clamp(m.height * 0.29, 170, 270), m.height - m.lipOpen - 14, e);
  const cx = m.width / 2;
  const bar = 12;
  const backHalf = (m.folderWidth * 0.93) / 2;
  const backY = mix(m.lipClosed - m.step * 2, m.backTop + 26, e);
  return {
    lip,
    panel,
    lipPath: `M${cx - half} ${lip}H${cx + half}V${lip + bar}H${cx - half}Z`,
    panelPath: `M${cx - half} ${lip + bar}H${cx + half}L${cx + foot} ${lip + panel}H${cx - foot}Z`,
    insidePath: `M${cx - half + 6} ${lip}L${cx - backHalf} ${backY}H${cx + backHalf}L${cx + half - 6} ${lip}Z`,
  };
}
