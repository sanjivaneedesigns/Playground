/**
 * All sound is synthesised, so there are no audio files to load. Nothing plays
 * until the visitor asks for it (the sound switch or "Open the drawer").
 */
const KEY = "drawer-sound";
const listeners = new Set<() => void>();

let on = false;
let ctx: AudioContext | null = null;
let out: GainNode;
let noise: AudioBuffer;
let slide: { gain: GainNode; tone: BiquadFilterNode } | null = null;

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

  // The drawer runner: a constant rumble whose volume follows how fast it moves.
  const source = ctx.createBufferSource();
  source.buffer = noise;
  source.loop = true;
  source.playbackRate.value = 0.5;
  const tone = ctx.createBiquadFilter();
  tone.type = "lowpass";
  tone.frequency.value = 240;
  const gain = ctx.createGain();
  gain.gain.value = 0;
  source.connect(tone).connect(gain).connect(out);
  source.start();
  slide = { gain, tone };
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

  /** speed: 0 at rest, about 1 for a brisk pull. */
  drawer(speed: number) {
    if (!ctx || !slide) return;
    const v = Math.min(1, speed);
    slide.gain.gain.setTargetAtTime(v * 0.75, ctx.currentTime, 0.05);
    slide.tone.frequency.setTargetAtTime(180 + v * 420, ctx.currentTime, 0.05);
  },

  /** The drawer reaching the end of its runners. */
  clunk() {
    if (!on) return;
    thud(vary(105), 46, 0.22, 0.7);
    burst({ length: 0.07, from: 900, to: 300, type: "lowpass", level: 0.5 });
    thud(vary(430), 390, 0.09, 0.07);
    thud(vary(1180), 1100, 0.06, 0.025);
  },

  /** One folder dropping in front of the next. */
  flip(pan = 0) {
    if (!on) return;
    burst({ length: vary(0.26), attack: 0.07, from: vary(1500), to: 4200, level: 0.42, pan });
    burst({ at: 0.17, length: 0.06, from: 700, to: 300, type: "lowpass", level: 0.4, pan });
    thud(vary(150), 80, 0.09, 0.22, 0.17);
  },

  /** Fingertip on card. */
  rustle(pan = 0) {
    if (!on) return;
    burst({ length: 0.07, attack: 0.012, from: vary(2600), to: 3800, level: 0.16, pan });
    burst({ at: vary(0.045, 0.3), length: 0.05, from: vary(4200), level: 0.09, pan });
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
