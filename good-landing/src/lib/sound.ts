/**
 * All sound is synthesised, so there are no audio files to load. Nothing plays
 * until the visitor asks for it (the sound switch).
 */
const KEY = "good-landing-sound";
const listeners = new Set<() => void>();

let on = false;
let ctx: AudioContext | null = null;
let out: GainNode;
let noise: AudioBuffer;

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

  tick() {
    if (!on) return;
    burst({ length: 0.025, from: 2200, q: 2, level: 0.22 });
    thud(320, 210, 0.03, 0.08);
  },

  /** One paw put down. `pan` runs from -1 to 1 across the screen. */
  step(pan = 0) {
    if (!on) return;
    burst({ length: 0.035, from: vary(420), q: 1.4, level: 0.09, pan });
  },

  /** Four paws arriving. */
  land(weight = 1, pan = 0) {
    if (!on) return;
    thud(vary(150), 62, 0.11, 0.32 * weight);
    burst({ length: 0.06, from: 700, to: 300, level: 0.2 * weight, pan });
    burst({ at: 0.045, length: 0.05, from: 520, to: 260, level: 0.12 * weight, pan });
  },

  whoosh(pan = 0) {
    if (!on) return;
    burst({ length: 0.24, attack: 0.09, from: 500, to: 1500, q: 0.7, level: 0.09, pan });
  },

  /** A paw meeting yarn. */
  bat(pan = 0) {
    if (!on) return;
    thud(vary(210), 120, 0.06, 0.14);
    burst({ length: 0.05, from: 900, to: 500, level: 0.14, pan });
  },

  /** A pencil against the table. */
  pencil(pan = 0) {
    if (!on) return;
    ring(vary(1250), 0.07, 0.09, 0, pan);
    burst({ length: 0.03, from: vary(2600), q: 3, level: 0.18, pan });
  },

  /** A mug being pushed along wood. */
  scrape(pan = 0) {
    if (!on) return;
    burst({ length: 0.3, attack: 0.06, from: 900, to: 1200, q: 5, level: 0.16, pan });
    burst({ length: 0.3, attack: 0.06, from: 260, q: 2, level: 0.18, pan });
  },

  /** The same mug, a moment later. */
  crash(pan = 0) {
    if (!on) return;
    burst({ length: 0.12, from: 2600, to: 900, q: 0.5, level: 0.5, pan });
    for (const [at, pitch, level] of [[0, 2300, 0.13], [0.03, 3400, 0.1], [0.09, 2900, 0.07], [0.17, 4100, 0.05], [0.27, 3600, 0.03]]) {
      ring(vary(pitch), 0.16, level, at, pan);
    }
  },

  purr() {
    if (!on) return;
    for (let i = 0; i < 30; i++) burst({ at: i * 0.042, length: 0.036, attack: 0.01, from: i % 15 < 8 ? 150 : 120, q: 1.2, level: 0.42 });
  },
};
