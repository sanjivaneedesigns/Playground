/**
 * All sound is synthesised, so there are no audio files to load. Nothing plays
 * until the visitor asks for it (the sound switch in the header).
 */
const KEY = "stairwell-sound";
const listeners = new Set<() => void>();

let on = false;
let ctx: AudioContext | null = null;
let out: GainNode;
let noise: AudioBuffer;
let hall: GainNode | null = null;
let wind: GainNode | null = null;
let outside = false;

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

  hall = bed([{ from: 95, q: 1.2, level: 0.7, sway: 0.09 }]);
  wind = bed([
    { from: 260, q: 0.6, level: 0.45, sway: 0.07 },
    { from: 620, q: 1.6, level: 0.3, sway: 0.13 },
    { from: 1150, q: 3, level: 0.1, sway: 0.19 },
  ]);
  mixBeds();
}

function mixBeds() {
  if (!ctx || !hall || !wind) return;
  hall.gain.setTargetAtTime(outside ? 0 : 0.12, ctx.currentTime, 0.5);
  wind.gain.setTargetAtTime(outside ? 0.3 : 0, ctx.currentTime, 0.5);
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

  /** Wind once you are through the Work door, a low hall hum otherwise. */
  sky(yes: boolean) {
    outside = yes;
    mixBeds();
  },

  /** A door easing open on its hinges. */
  creak() {
    if (!on) return;
    const pitch = vary(430);
    burst({ length: 0.3, attack: 0.1, from: pitch, to: pitch * 1.5, q: 14, level: 0.24 });
    burst({ at: 0.07, length: 0.2, attack: 0.06, from: pitch * 2.1, to: pitch * 2.7, q: 18, level: 0.1 });
  },

  /** Handle, hinges, then a rush of air. */
  open() {
    if (!on) return;
    thud(210, 120, 0.05, 0.35);
    burst({ length: 0.03, from: 2600, q: 2, level: 0.25 });
    burst({ at: 0.1, length: 0.5, attack: 0.15, from: 330, to: 620, q: 12, level: 0.26 });
    burst({ at: 0.5, length: 1.7, attack: 1, from: 240, to: 900, q: 0.7, level: 0.42 });
  },

  shut() {
    if (!on) return;
    thud(105, 46, 0.22, 0.75);
    burst({ length: 0.06, from: 900, to: 300, type: "lowpass", level: 0.5 });
    burst({ at: 0.05, length: 0.025, from: 2400, q: 2, level: 0.16 });
  },

  /** Arriving at a frame. Each one sits a step higher. */
  arrive(step: number) {
    if (!on) return;
    const pitch = 261.6 * 2 ** ([0, 2, 4, 7, 9, 12, 14][step % 7] / 12);
    ring(pitch, 2.2, 0.075);
    ring(pitch * 2.004, 1.4, 0.03, 0.02);
    ring(pitch * 1.5, 1.8, 0.02, 0.12);
  },

  lift(pan = 0) {
    if (!on) return;
    burst({ length: 0.12, attack: 0.05, from: vary(700), to: 1300, level: 0.1, pan });
  },

  tick() {
    if (!on) return;
    burst({ length: 0.025, from: 2200, q: 2, level: 0.22 });
    thud(320, 210, 0.03, 0.08);
  },
};
