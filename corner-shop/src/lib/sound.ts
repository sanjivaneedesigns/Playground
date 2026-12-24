/**
 * All sound is synthesised, so there are no audio files to load. Nothing plays
 * until the visitor asks for it (the sound switch or "Come in").
 */
const KEY = "corner-shop-sound";
const listeners = new Set<() => void>();

let on = false;
let ctx: AudioContext | null = null;
let out: GainNode;
let noise: AudioBuffer;
let street: GainNode | null = null;
let room: GainNode | null = null;
let nextClink = 0;

function makeNoise(c: BaseAudioContext) {
  const buffer = c.createBuffer(1, c.sampleRate * 2, c.sampleRate);
  const data = buffer.getChannelData(0);
  let last = 0;
  for (let i = 0; i < data.length; i++) {
    const white = Math.random() * 2 - 1;
    last = last * 0.7 + white * 0.3; // softened, closer to paper than to static
    data[i] = last * 1.6;
  }
  return buffer;
}

function build() {
  ctx = new AudioContext();
  noise = makeNoise(ctx);
  out = ctx.createGain();
  out.gain.value = 0;
  const limiter = ctx.createDynamicsCompressor();
  limiter.threshold.value = -14;
  out.connect(limiter).connect(ctx.destination);

  street = bed([{ from: 170, q: 0.5, level: 0.5, sway: 0.07 }]);
  // Several overlapping bands that swell at their own pace read as people talking nearby.
  room = bed([
    { from: 310, q: 2.4, level: 0.5, sway: 0.9 },
    { from: 520, q: 3, level: 0.34, sway: 1.7 },
    { from: 840, q: 3.4, level: 0.16, sway: 2.6 },
    { from: 120, q: 0.7, level: 0.3, sway: 0.11 },
  ]);
}

/** A looping background made of noise bands. Starts silent. */
function bed(bands: { from: number; q: number; level: number; sway: number }[]) {
  const c = ctx!;
  const mix = c.createGain();
  mix.gain.value = 0;
  mix.connect(out);
  bands.forEach((b, i) => {
    const source = c.createBufferSource();
    source.buffer = noise;
    source.loop = true;
    source.playbackRate.value = 0.8 + i * 0.07;
    const filter = c.createBiquadFilter();
    filter.type = "bandpass";
    filter.frequency.value = b.from;
    filter.Q.value = b.q;
    const gain = c.createGain();
    gain.gain.value = b.level * 0.6;
    const sway = c.createOscillator();
    sway.frequency.value = b.sway;
    const depth = c.createGain();
    depth.gain.value = b.level * 0.35;
    sway.connect(depth).connect(gain.gain);
    source.connect(filter).connect(gain).connect(mix);
    source.start(0, i * 0.4);
    sway.start();
  });
  return mix;
}

type Burst = {
  at?: number;
  length: number;
  attack?: number;
  from: number;
  to?: number;
  q?: number;
  type?: BiquadFilterType;
  level: number;
  pan?: number;
};

function burst(b: Burst) {
  if (!ctx) return;
  const t = ctx.currentTime + (b.at ?? 0);
  const source = ctx.createBufferSource();
  source.buffer = noise;
  const filter = ctx.createBiquadFilter();
  filter.type = b.type ?? "bandpass";
  filter.Q.value = b.q ?? 0.8;
  filter.frequency.setValueAtTime(b.from, t);
  filter.frequency.exponentialRampToValueAtTime(b.to ?? b.from, t + b.length);
  const gain = ctx.createGain();
  gain.gain.setValueAtTime(0.0001, t);
  gain.gain.exponentialRampToValueAtTime(b.level, t + (b.attack ?? 0.004));
  gain.gain.exponentialRampToValueAtTime(0.0001, t + b.length);
  const pan = ctx.createStereoPanner();
  pan.pan.value = b.pan ?? 0;
  source.connect(filter).connect(gain).connect(pan).connect(out);
  source.start(t, Math.random() * 1.2, b.length + 0.05);
}

function thud(from: number, to: number, length: number, level: number, at = 0) {
  if (!ctx) return;
  const t = ctx.currentTime + at;
  const osc = ctx.createOscillator();
  osc.frequency.setValueAtTime(from, t);
  osc.frequency.exponentialRampToValueAtTime(to, t + length);
  const gain = ctx.createGain();
  gain.gain.setValueAtTime(0.0001, t);
  gain.gain.exponentialRampToValueAtTime(level, t + 0.005);
  gain.gain.exponentialRampToValueAtTime(0.0001, t + length);
  osc.connect(gain).connect(out);
  osc.start(t);
  osc.stop(t + length + 0.05);
}

const vary = (v: number, by = 0.12) => v * (1 + (Math.random() * 2 - 1) * by);

function ring(pitch: number, length: number, level: number, at = 0, pan = 0) {
  if (!ctx) return;
  const t = ctx.currentTime + at;
  const osc = ctx.createOscillator();
  osc.frequency.value = pitch;
  const gain = ctx.createGain();
  gain.gain.setValueAtTime(0.0001, t);
  gain.gain.exponentialRampToValueAtTime(level, t + 0.003);
  gain.gain.exponentialRampToValueAtTime(0.0001, t + length);
  const place = ctx.createStereoPanner();
  place.pan.value = pan;
  osc.connect(gain).connect(place).connect(out);
  osc.start(t);
  osc.stop(t + length + 0.05);
}

function clink(pan = 0, at = 0) {
  const pitch = vary(3100, 0.18);
  ring(pitch, 0.16, 0.035, at, pan);
  ring(pitch * 1.63, 0.09, 0.02, at, pan);
}

export const sound = {
  isOn: () => on,
  subscribe(fn: () => void) {
    listeners.add(fn);
    return () => void listeners.delete(fn);
  },

  /** Must be called from a click, tap or key press, or the browser blocks it. */
  set(next: boolean) {
    if (next === on) return;
    if (next && !ctx) build();
    on = next;
    if (ctx) {
      void ctx.resume();
      out.gain.setTargetAtTime(on ? 0.9 : 0, ctx.currentTime, 0.03);
    }
    try {
      localStorage.setItem(KEY, on ? "on" : "off");
    } catch {}
    listeners.forEach((fn) => fn());
  },

  /** Returning visitors who left sound on get it back with their first click. */
  wasOn() {
    try {
      return localStorage.getItem(KEY) === "on";
    } catch {
      return false;
    }
  },

  /** Stops audio work while the tab is in the background. */
  pause(hidden: boolean) {
    if (!ctx) return;
    if (hidden) void ctx.suspend();
    else if (on) void ctx.resume();
  },

  /** Fades between the street and the room. `inside` runs from 0 to 1. */
  place(inside: number) {
    if (!on || !ctx || !street || !room) return;
    street.gain.setTargetAtTime((1 - inside) * 0.16 + 0.015, ctx.currentTime, 0.25);
    room.gain.setTargetAtTime(inside * 0.2, ctx.currentTime, 0.25);
    if (inside > 0.5 && ctx.currentTime > nextClink) {
      if (nextClink) clink((Math.random() * 2 - 1) * 0.7);
      nextClink = ctx.currentTime + 2.5 + Math.random() * 6;
    }
  },

  /** The bell over the door. */
  bell() {
    if (!on) return;
    for (const [at, level] of [[0, 0.16], [0.13, 0.1], [0.31, 0.06]]) {
      ring(2093, 1.3, level, at);
      ring(2093 * 1.504, 0.8, level * 0.5, at);
      ring(2093 * 2.74, 0.35, level * 0.3, at);
    }
    burst({ at: 0.02, length: 0.35, attack: 0.15, from: 500, to: 260, level: 0.12 });
  },

  /** A frame knocking lightly against the wall. */
  knock(pan = 0) {
    if (!on) return;
    thud(vary(240), 170, 0.07, 0.16);
    burst({ length: 0.04, from: vary(1500), level: 0.12, pan });
  },

  /** Steam wand, then a cup set down. */
  espresso() {
    if (!on) return;
    burst({ length: 1.5, attack: 0.25, from: 5200, to: 3600, q: 0.5, level: 0.11, pan: -0.35 });
    clink(-0.3, 1.45);
  },

  /** The till printing five lines. */
  print() {
    if (!on) return;
    for (let i = 0; i < 16; i++) burst({ at: i * 0.055, length: 0.045, attack: 0.008, from: i % 3 ? 2300 : 1700, q: 3, level: 0.16, pan: 0.2 });
    burst({ at: 0.95, length: 0.13, attack: 0.02, from: 1800, to: 5200, level: 0.2, pan: 0.2 });
  },

  purr() {
    if (!on) return;
    for (let i = 0; i < 26; i++) burst({ at: i * 0.042, length: 0.036, attack: 0.01, from: i < 13 ? 150 : 120, q: 1.2, level: 0.42 });
  },

  /** The painted sign swinging round. */
  creak() {
    if (!on) return;
    burst({ length: 0.2, attack: 0.05, from: 620, to: 940, q: 9, level: 0.2 });
    thud(vary(170), 110, 0.08, 0.2, 0.2);
  },

  tick() {
    if (!on) return;
    burst({ length: 0.025, from: 2200, q: 2, level: 0.22 });
    thud(320, 210, 0.03, 0.08);
  },

  stamp() {
    if (!on) return;
    thud(130, 44, 0.16, 0.8);
    burst({ length: 0.05, from: 1600, to: 500, type: "lowpass", level: 0.6 });
    burst({ at: 0.14, length: 0.09, attack: 0.03, from: 2400, level: 0.08 });
  },
};
