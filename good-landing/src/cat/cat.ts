import { sound } from "@/lib/sound";
import { Desk } from "./desk";
import { arch, boxed, clamp, crouch, dangle, ease, fall, groom, hang, leap, loaf, mix, peek, play, reach, shift, sit, squash, stand, stretch, tuck, walk, type Pose } from "./pose";
import { lettersOf, Loose } from "./letters";
import { blackCat, creamCat, Rig } from "./rig";
import { route, type Stop } from "./route";
import { Surface } from "./surface";

/** A piece of behaviour. Yields once per frame and gets the frame's length back. */
type Act = Generator<void, void, number>;
type Perch = Stop & { surface: Surface };

const NS = "http://www.w3.org/2000/svg";
const between = (a: number, b: number) => a + Math.random() * (b - a);

/**
 * Runs the cat: decides where it should be from the scroll position, gets it
 * there, and keeps it busy. Everything is drawn from `tick`, once per frame.
 */
export class Cat {
  private x = 0;
  private y = 0;
  private scale = 0.5;
  private dir = 1;
  private flip = 1;

  private rig = new Rig(blackCat);
  private svg = document.createElementNS(NS, "svg");
  private body = document.createElementNS(NS, "g");
  private shown = false;

  private host: HTMLElement;
  private header: Surface;
  private headline: Surface;
  private perches: Perch[];
  private desk: Desk;
  private surface: Surface | null = null;
  private perch = -1;
  /** The stop the scroll position calls for, and the last one it has answered. */
  private goal = 0;
  private home = -1;
  /** Seconds since the page last moved. */
  private paused = 0;
  private lastPlay = "";

  private act: Act;
  /** True when the current act can be dropped for a new one. */
  private free = false;
  private live: (time: number) => Pose = () => stand;
  private from: Pose = stand;
  private pose: Pose = stand;
  private blend = 1;
  private blendTime = 0.2;

  private time = 0;
  private phase = 0;
  private vx = 0;
  private vy = 0;
  private dragX = 0;
  private dragY = 0;
  private stepped = 0;
  private lastX = 0;
  private lastY = 0;
  /** How much the eyes follow the pointer rather than the pose. */
  private curious = 0;
  private pointer: { x: number; y: number } | null = null;
  private petted = 0;
  private done = 0;
  /** Scroll speed, smoothed, in pixels a second. */
  private scrolling = 0;
  private lastScroll = scrollY;
  private width = 0;
  private height = 0;

  private friend: { rig: Rig; el: SVGGElement; awake: number } | null = null;
  private readonly calm = matchMedia("(prefers-reduced-motion: reduce)").matches;

  constructor(private hero: HTMLElement, private page: HTMLElement) {
    this.host = hero;
    this.svg.setAttribute("aria-hidden", "true");
    this.svg.setAttribute("class", "cat");
    this.svg.append(this.body);
    this.body.append(this.rig.el);

    const find = (id: string) => page.querySelector<HTMLElement>(`[data-perch="${id}"]`);
    // The header covers the hero, so the cat has to be inside it to be seen. Both start at the same corner.
    const header = document.querySelector<HTMLElement>("[data-perch='header']")!;
    this.header = new Surface(header, header, false, false, true);
    this.headline = new Surface(find("headline")!, hero, true, true);
    const narrow = innerWidth < 900;
    this.perches = route
      .filter((s) => !s.only || (s.only === "narrow") === narrow)
      .flatMap((s) => {
        const el = find(s.id);
        if (!el) return [];
        const surface = new Surface(el, hero.contains(el) ? hero : page, s.on === "letters", s.on === "letters" || s.id.endsWith("-top"));
        return [{ ...s, surface }];
      });
    this.desk = new Desk(hero, this.perches[0].surface);

    const spot = page.querySelector<SVGGElement>("[data-friend]");
    if (spot) {
      const rig = new Rig(creamCat);
      spot.append(rig.el);
      this.friend = { rig, el: spot, awake: 0 };
    }

    this.measure();
    this.goal = this.wanted();
    if (this.calm) this.act = this.still();
    else if (scrollY > 40) this.act = this.dropIn();
    else this.act = this.arrive();

    this.svg.addEventListener("pointerdown", this.pet);
  }

  destroy() {
    for (const s of [this.headline, ...this.perches.map((p) => p.surface)]) for (const l of s.loose) l.restore();
    this.svg.remove();
    this.friend?.rig.el.remove();
  }

  look(x: number, y: number) {
    this.pointer = { x, y };
  }

  private pet = () => {
    this.petted = 1.8;
    sound.purr();
  };

  measure() {
    const share = this.surface ? (this.x - this.surface.left) / (this.surface.right - this.surface.left || 1) : 0;
    this.width = innerWidth;
    this.height = this.hero.clientHeight;
    for (const s of [this.header, this.headline, ...this.perches.map((p) => p.surface)]) {
      for (const l of s.loose) l.restore();
      s.loose = [];
      s.measure();
    }
    // The things on the table are drawn to the cat's scale.
    this.hero.style.setProperty("--u", this.sizeOn(this.perches[0].surface).toFixed(3));
    // Keep whatever has already been knocked over where it is.
    if (!this.desk.dirty) this.desk.reset();
    if (this.surface) {
      this.x = this.surface.x(share);
      this.y = this.surface.level(this.x);
    }
  }

  // ---- Where to be ----

  private get wide() {
    return this.width >= 900;
  }

  private sizeOn(surface: Surface) {
    const { hero, height } = this;
    if (surface === this.header) return this.wide ? 0.42 : 0.32;
    if (surface === this.headline) return this.wide ? 0.56 : 0.42;
    if (surface.host === hero) return clamp((surface.y(0) - this.headline.y(0)) / height, 0.4, 0.78) * (this.wide ? 1.42 : 0.82);
    if (this.perches.at(-1)?.surface === surface) return surface.el.clientWidth / 330;
    return this.wide ? 0.68 : 0.5;
  }

  private top(surface: Surface) {
    return surface.level(surface.x(0.5)) + surface.host.getBoundingClientRect().top;
  }

  /** The furthest stop that has come far enough up the screen. */
  private wanted() {
    let want = 0;
    for (let i = 1; i < this.perches.length; i++) {
      const last = i === this.perches.length - 1;
      // A little slack stops it hopping back and forth on one spot.
      // When the page is moving fast it aims for where things are about to be.
      const line = (last ? 0.94 : 0.8) + (i <= this.goal ? 0.08 : 0) + clamp(this.scrolling / innerHeight / 2.5, -0.1, 0.16);
      if (this.top(this.perches[i].surface) < innerHeight * Math.min(line, 0.98)) want = i;
    }
    // Rather than sit out of sight above the screen, move on to anything already showing.
    while (want < this.perches.length - 1 && this.top(this.perches[want].surface) < 200 && this.top(this.perches[want + 1].surface) < innerHeight) want++;
    return want;
  }

  private get rushed() {
    return Math.abs(this.scrolling) > 120;
  }

  /** 0 to 1 while the table is held in place. */
  private get held() {
    const room = this.hero.parentElement!.clientHeight - this.height;
    return room > 0 ? clamp(scrollY / room) : 0;
  }

  private get screenY() {
    return this.y + this.host.getBoundingClientRect().top;
  }

  // ---- Small moves ----

  private show(live: (time: number) => Pose, over = 0.22) {
    this.from = this.pose;
    this.live = live;
    this.blend = 0;
    this.blendTime = over;
  }

  private *wait(seconds: number): Act {
    for (let t = 0; t < seconds; ) t += yield;
  }

  private *hold(pose: Pose, seconds: number, over = 0.22): Act {
    this.show(() => pose, over);
    yield* this.wait(seconds);
  }

  private *face(dir: number): Act {
    if (dir === this.dir) return;
    this.dir = dir;
    yield* this.wait(this.rushed ? 0.05 : 0.13);
  }

  private put(surface: Surface, x: number) {
    if (this.host !== surface.host || !this.svg.parentNode) {
      this.host = surface.host;
      surface.host.append(this.svg);
    }
    this.surface = surface;
    this.x = x;
    this.y = surface.level(x, 20 * this.scale);
  }

  /** `speed` is in cat units a second: 230 is a stroll, 480 a run. */
  private *walkTo(target: () => number, speed: number): Act {
    const s = this.surface!;
    if (Math.abs(target() - this.x) < 6) return;
    yield* this.face(Math.sign(target() - this.x));
    let v = 0;
    this.show((t) => {
      const u = Math.abs(v) / this.scale;
      const hurry = clamp((u - 250) / 260);
      return mix({ ...stand, ts: 0.12 + Math.sin(t) * 0.03 }, walk(this.phase, 98 + hurry * 56, hurry), clamp(u / 90));
    }, 0.16);
    for (;;) {
      const dt = yield;
      const to = target();
      const left = (to - this.x) * this.dir;
      if (left < 2) break;
      const top = speed * this.scale * (this.held > 0.9 ? 1.4 : 1);
      v += clamp(Math.min(top, left * 5 + 14) - v, -1400 * dt, 620 * this.scale * 2 * dt);
      const move = v * dt;
      this.x += move * this.dir;
      const hurry = clamp((v / this.scale - 250) / 260);
      this.phase += move / this.scale / (98 + hurry * 56);
      if (Math.floor(this.phase * 2) !== this.stepped) {
        this.stepped = Math.floor(this.phase * 2);
        s.push(this.x, 9);
        sound.step(this.pan);
      }
      if (s === this.perches[0].surface) this.desk.brush(this.x + this.dir * 70 * this.scale, v * this.dir);
    }
    this.show(() => stand, 0.2);
  }

  private get pan() {
    return (this.x / this.width) * 1.6 - 0.8;
  }

  private *jump(to: Surface, x: number): Act {
    this.free = false;
    // Take off from the same place on screen, measured from the new surface's container.
    const shift = this.host.getBoundingClientRect(), base = to.host.getBoundingClientRect();
    const dx0 = x - (this.x + shift.left - base.left);
    if (Math.abs(dx0) > 24) yield* this.face(Math.sign(dx0));
    const y1 = to.level(x, 20 * this.scale);
    const drop = y1 + base.top - this.screenY;
    const far = Math.hypot(dx0, drop);

    // Look, load, wiggle.
    if (this.surface) {
      const low = drop > 60 ? { ...crouch, ha: 12, py: 5, px: 4 } : { ...crouch, ha: -8, py: -4 };
      const big = far > 260;
      this.show((t) => ({ ...low, rx: crouch.rx + Math.sin(t * 30) * (big ? 3 : 0), ry: crouch.ry + Math.cos(t * 30) * (big ? 1.5 : 0) }), 0.16);
      yield* this.wait(this.rushed ? 0.1 : big ? 0.34 : 0.2);
      this.surface.push(this.x, 110);
    }

    const now = this.host.getBoundingClientRect(), then = to.host.getBoundingClientRect();
    const x0 = this.x + now.left - then.left, y0 = this.y + now.top - then.top;
    // Leaving the header, stay in front of it until landing.
    if (this.host !== this.header.host) this.put(to, x0);
    this.x = x0;
    this.y = y0;
    this.surface = null;
    // The headline sits close under the header, so a jump up to it stays low.
    const rise = to === this.headline && y1 < y0 ? 12 : y1 < y0 ? 46 + Math.abs(x - x0) * 0.06 : 26 + Math.min(70, Math.abs(x - x0) * 0.13);
    const peak = Math.min(y0, y1) - rise;
    let g = 2500;
    const flight = () => Math.sqrt((2 * (y0 - peak)) / g) + Math.sqrt((2 * (y1 - peak)) / g);
    if (flight() > 0.76) g *= (flight() / 0.76) ** 2;
    const total = flight(), vy0 = -Math.sqrt(2 * g * (y0 - peak));
    const s0 = this.scale, s1 = this.sizeOn(to);
    const speedX = (x - x0) / total;
    sound.whoosh(this.pan);

    let t = 0;
    this.show(() => {
      const k = t / total;
      const vy = vy0 + g * t;
      const angle = (Math.atan2(vy, Math.abs(speedX) + 380) * 180) / Math.PI;
      const air = k < 0.45 ? mix(leap, tuck, ease(clamp((k - 0.12) / 0.33))) : mix(tuck, reach, ease(clamp((k - 0.45) / 0.35)));
      return { ...air, pitch: clamp(angle * 0.8, -48, 42) * (1 - ease(clamp((k - 0.86) / 0.14)) * 0.6) };
    }, 0.1);
    while (t < total) {
      t = Math.min(total, t + (yield));
      this.x = x0 + speedX * t;
      this.y = y0 + vy0 * t + (g * t * t) / 2;
      this.scale = s0 + (s1 - s0) * ease(t / total);
    }

    yield* this.touchDown(to, x, vy0 + g * total);
  }

  private *touchDown(to: Surface, x: number, speed: number): Act {
    this.scale = this.sizeOn(to);
    this.put(to, x);
    const weight = clamp(speed / 1500, 0.3, 1);
    to.push(x, 260 * weight);
    if (to === this.perches[0].surface) this.desk.shake();
    sound.land(weight, this.pan);
    yield* this.hold(squash, 0.09 + weight * 0.07, 0.07);
    this.show(() => stand, 0.24);
    yield* this.wait(this.rushed ? 0.03 : 0.16);
  }

  /** How far down it is from here to there, on screen. */
  private below(to: Surface, x: number) {
    return to.level(x, 20 * this.scale) + to.host.getBoundingClientRect().top - this.screenY;
  }

  /**
   * Climbs over the edge backwards, hangs by its front paws for a moment, and
   * lets go. If the landing is off to one side it swings itself there. Hops
   * instead when there is no room or no time.
   */
  private *lower(to: Surface, x: number): Act {
    const across = () => this.host.getBoundingClientRect().left - to.host.getBoundingClientRect().left;
    const margin = 70 * this.sizeOn(to);
    // The nearest place to land, rather than the usual one.
    const under = clamp(this.x + across(), to.left + margin, Math.max(to.left + margin, to.right - margin));
    const aside = under - this.x - across(), room = this.below(to, under) / this.scale;
    // Its feet dangle 220 under the edge, and it still needs somewhere to fall.
    if (!this.surface || Math.abs(this.scrolling) > 900 || room < 250 || Math.abs(aside) > 420) return yield* this.jump(to, x);
    this.free = false;
    if (Math.abs(aside) > 20) yield* this.face(Math.sign(aside));

    // A look over the edge first.
    // With the page on the move there is only time for one swing.
    const quick = this.rushed;
    yield* this.hold({ ...crouch, ha: 14, py: 5, px: 3 }, quick ? 0.1 : 0.28, quick ? 0.1 : 0.18);
    this.surface.push(this.x, 60);
    const far = Math.abs(aside) > 60, rate = quick ? 2.7 : 4.6;
    const letGo = (Math.PI * (quick ? 0.5 : 2.5)) / rate;
    let t = 0, slip = 0;
    // Dies down when it only has to drop, builds up when it has to get somewhere.
    const sway = (at: number) => -Math.sin(at * rate) * (far ? (quick ? 26 : 9 + clamp(at / 1.4) * 20) : 15 * Math.exp(-at * 0.6));
    this.show(() => {
      const swing = sway(t), lag = sway(t - 0.2) - swing;
      const kick = Math.sin(t * 11) * 9 * Math.exp(-t * 0.9);
      return {
        ...hang, pitch: swing, rx: hang.rx - lag * 0.5, hnx: hang.hnx - lag + kick, hfx: hang.hfx - lag - kick,
        hny: hang.hny - Math.max(0, kick), hfy: hang.hfy + Math.min(0, kick), ha: hang.ha - swing * 0.6, ta: hang.ta + lag * 0.02,
        ear: clamp(slip * 0.4),
        // Looks at you, then down at the drop.
        ...(t > 0.45 && t < 1.05 ? { turn: 0.1, px: -1, py: -2 } : {}),
        // One paw goes first.
        ffx: hang.ffx + slip * 34, ffy: slip * 62,
      };
    }, quick ? 0.28 : 0.42);
    // Nobody sees the rest once the edge has gone under the header.
    while (t < letGo && !(this.rushed && !quick && t > 0.5) && this.screenY > 60) {
      t += yield;
      slip = ease(clamp((t - letGo + (quick ? 0.16 : 0.42)) / 0.2));
    }

    // Let go. From here the cat is measured from its feet again, without moving on screen.
    const lean = (this.pose.pitch * Math.PI) / 180;
    const now = this.host.getBoundingClientRect(), then = to.host.getBoundingClientRect();
    const s0 = this.scale, s1 = this.sizeOn(to);
    const x0 = this.x + now.left - then.left - this.dir * s0 * 135 * Math.sin(lean);
    const y0 = this.y + now.top - then.top + s0 * (85 + 135 * Math.cos(lean));
    this.pose = { ...shift(this.pose, -220), grip: 0 };
    this.surface.push(this.x, -70);
    if (this.host !== this.header.host) this.put(to, x0);
    this.surface = null;
    this.x = this.lastX = x0;
    this.y = this.lastY = y0;
    const y1 = Math.max(y0 + 10, to.level(under, 20 * s1));
    // Long drops are sped up a little so nobody waits for them.
    const total = Math.min(0.62, Math.sqrt((2 * (y1 - y0)) / 2300)), g = (2 * (y1 - y0)) / total ** 2;
    sound.whoosh(this.pan);
    this.show(() => fall, Math.min(0.26, total * 0.8));
    for (let f = 0; f < total; ) {
      f = Math.min(total, f + (yield));
      this.x = x0 + ((under - x0) * f) / total;
      this.y = y0 + (g * f * f) / 2;
      this.scale = s0 + (s1 - s0) * (f / total);
    }
    yield* this.touchDown(to, under, g * total);
  }

  // ---- What it does ----

  /** The entrance: along the header line, onto the headline, down to the table. */
  private *arrive(): Act {
    const { header, headline } = this;
    this.scale = this.sizeOn(header);
    this.put(header, header.left - 90 * this.scale);
    this.shown = true;
    const start = headline.x(this.wide ? 0.4 : 0.34);
    // Someone already scrolling does not want to wait for a cat.
    const rush = () => scrollY > 30;
    yield* this.wait(0.2);
    yield* this.walkTo(() => (rush() ? this.x : start - 60 * this.scale), 540);
    if (!rush()) {
      yield* this.lower(headline, start + 24);
      yield* this.wait(0.12);
      yield* this.walkTo(() => (rush() ? this.x : headline.x(this.wide ? 0.56 : 0.5)), 380);
    }
    if (!rush()) yield* this.toss();
    if (!rush()) yield* this.hold(peek, 0.4, 0.24);
    this.perch = this.home = 0;
    yield* this.jump(this.perches[0].surface, this.perches[0].surface.x(this.perches[0].land));
    yield* this.wait(0.15);
    yield* this.table();
  }

  /** Falls in from above the screen, feet first, onto wherever the page is. */
  private *dropIn(): Act {
    this.free = false;
    const i = this.goal, { surface, land } = this.perches[i];
    const box = surface.host.getBoundingClientRect();
    const x = surface.x(land);
    this.scale = this.sizeOn(surface);
    this.host = surface.host;
    surface.host.append(this.svg);
    this.surface = null;
    this.x = x - 90 * (this.dir = this.x > x ? -1 : 1);
    this.flip = this.dir;
    const above = this.shown && this.goal < this.perch;
    this.y = above ? innerHeight - box.top + 160 * this.scale : -box.top - 40;
    this.shown = true;
    this.perch = this.home = i;
    yield* this.jump(surface, x);
    yield* this.settle();
  }

  private *still(): Act {
    for (;;) {
      if (this.perch !== this.goal || !this.shown) {
        this.perch = this.goal;
        const { surface, land, rest } = this.perches[this.goal];
        this.scale = this.sizeOn(surface);
        this.put(surface, surface.x(land));
        this.shown = true;
        this.show(() => sit, 0.001);
        if (rest === "box" && this.friend) this.friend.awake = 1;
      }
      yield;
    }
  }

  private *travel(): Act {
    const i = this.goal, next = this.perches[i];
    if (i === this.perch && this.surface === next.surface) {
      this.home = i;
      return yield* this.settle();
    }
    // Behind the header or below the fold: come back in from the edge instead.
    const away = this.screenY < 100 || this.screenY > innerHeight + 200 * this.scale;
    if (away) return yield* this.dropIn();
    const hangs = i === this.perch + 1 && this.perches[this.perch].leave === "hang";
    this.perch = this.home = i;
    if (hangs) yield* this.lower(next.surface, next.surface.x(next.land));
    else yield* this.jump(next.surface, next.surface.x(next.land));
    yield* this.settle();
  }

  private *settle(): Act {
    const { rest, then, to, land, surface } = this.perches[this.perch];
    this.free = true;
    if (rest === "box") return yield* this.boxed();
    if (this.perch === 0) return yield* this.table();
    if (typeof then === "number") {
      yield* this.wait(0.2);
      yield* this.walkTo(() => surface.x(then), 260);
    }
    if (then === "scroll") {
      const at = () => {
        const seen = clamp((innerHeight * 0.74 - this.top(surface)) / (innerHeight * 0.42));
        return surface.x(land + ((to ?? land) - land) * seen);
      };
      for (;;) {
        yield* this.walkTo(at, 400);
        yield* this.idle(sit, () => this.paused === 0 && Math.abs(at() - this.x) > 46);
      }
    }
    yield* this.idle(rest === "peek" ? peek : sit);
  }

  /**
   * Waiting for the page to move. As soon as the scroll pauses it finds some
   * text to play with, and after a good while of that it falls asleep on it.
   */
  private *idle(base: Pose, leave = () => false): Act {
    this.free = true;
    this.show(() => base, 0.36);
    let played = 0;
    while (!leave()) {
      if (this.paused < 0.7) {
        yield;
        continue;
      }
      if (played > 9) {
        this.show(() => ({ ...loaf, lid: 1 }), 0.8);
        while (this.paused > 0) yield;
        played = 0;
        yield* this.stretch();
      } else if (played % 6 === 5) yield* this.stretch();
      else if (played % 6 === 2) yield* this.wash();
      else yield* this.fiddle();
      played++;
      const joy = Math.random() < 0.4 ? 1 : 0;
      yield* this.hold({ ...base, joy, ha: between(-9, 9), turn: between(0.05, 0.6) }, between(0.8, 1.7), 0.3);
      this.show(() => base, 0.3);
    }
  }

  /** A long bow, then the back goes up the other way. */
  private *stretch(): Act {
    this.show((t) => ({ ...stretch, ry: stretch.ry + Math.sin(t * 5) * 1.5, lid: 1 }), 0.5);
    yield* this.wait(0.8);
    yield* this.hold(stretch, 0.6, 0.3);
    yield* this.hold(arch, 0.7, 0.42);
    this.show(() => sit, 0.4);
    yield* this.wait(0.3);
  }

  private *wash(): Act {
    this.show((t) => {
      const lick = Math.sin(t * 9);
      return { ...groom, fny: groom.fny + lick * 7, fnx: groom.fnx - lick * 2, ha: groom.ha + lick * 3, hy: groom.hy - lick * 2 };
    }, 0.34);
    yield* this.wait(1.9);
  }

  /** One swipe with the near paw. Calls back at the moment it connects. */
  private *swipe(reachX: number, height: number, hit: () => void, quick = 1): Act {
    let t = 0;
    const wind = 0.15 / quick, strike = 0.075, back = 0.2 / quick;
    this.show(() => {
      const up = { x: 58, y: -48 }, out = { x: reachX, y: -height };
      const a = ease(clamp(t / wind)), b = clamp((t - wind) / strike), c = ease(clamp((t - wind - strike) / back));
      const x = play.fnx + (up.x - play.fnx) * a + (out.x - up.x) * b + (play.fnx - out.x) * c;
      const y = up.y * a + (out.y - up.y) * b - out.y * c;
      const lean = b * (1 - c);
      return { ...play, fnx: x, fny: y, cx: play.cx + lean * 7, hx: play.hx + lean * 5, ha: play.ha + lean * 5 };
    }, 0.09);
    let landed = false;
    while (t < wind + strike + back) {
      t += yield;
      if (!landed && t >= wind + strike) {
        landed = true;
        hit();
      }
    }
  }

  // ---- Playing with text ----

  /** Lifts one letter out of the line so it can move. */
  private take(mark: ReturnType<typeof lettersOf>[number]) {
    const loose = new Loose(mark);
    this.surface!.loose.push(loose);
    return loose;
  }

  private letGo() {
    for (const s of [this.headline, ...this.perches.map((p) => p.surface)]) for (const l of s.loose) l.release();
  }

  private *fiddle(): Act {
    const { surface } = this;
    if (!surface) return;
    if (surface.letters) {
      const games = { toss: () => this.toss(), pat: () => this.pat(), topple: () => this.topple(), knead: () => this.knead() };
      const names = (Object.keys(games) as (keyof typeof games)[]).filter((n) => n !== this.lastPlay);
      const name = names[Math.floor(Math.random() * names.length)];
      this.lastPlay = name;
      yield* games[name]();
    } else if (!(yield* this.fish())) yield* this.visit();
    this.letGo();
  }

  /** Walks to where a paw reaches a letter, and picks it up. */
  private *approach(gap: number, last = false): Generator<void, Loose | null, number> {
    const surface = this.surface!;
    // Not one from a word that already has a loose letter in it.
    if (surface.loose.length) yield* this.wait(0.4);
    if (surface.loose.length) return null;
    const reachable = (m: { x0: number; x1: number }, dir: number) => {
      const x = (m.x0 + m.x1) / 2 - dir * gap * this.scale;
      return x > surface.left + 8 && x < surface.right - 8;
    };
    const marks = lettersOf(surface.el, surface.host);
    // A full stop is too short to lean on.
    let index = marks.findLastIndex((m) => /\w/.test(m.node.data[m.index])), dir = 1;
    if (!last) {
      const options = marks
        .flatMap((m, i) => [1, -1].map((d) => ({ m, i, d })))
        .filter(({ m, d }) => m.x1 - m.x0 > m.rect.height * 0.14 && reachable(m, d));
      if (!options.length) return null;
      // Nearby ones first. It is a cat, not a proofreader.
      options.sort((a, b) => Math.abs(a.m.x0 - this.x) - Math.abs(b.m.x0 - this.x));
      const pick = options[Math.floor(Math.random() * Math.min(options.length, 12))];
      index = pick.i;
      dir = pick.d;
    }
    const mark = lettersOf(surface.el, surface.host)[index];
    if (!mark) return null;
    const x = (mark.x0 + mark.x1) / 2 - dir * gap * this.scale;
    yield* this.walkTo(() => x, 250);
    yield* this.face(dir);
    return this.take(lettersOf(surface.el, surface.host)[index]);
  }

  /** How far above the cat's own ground the top of a letter is, in cat units. */
  private rise(l: Loose) {
    return (this.y - this.surface!.y(l.mid)) / this.scale;
  }

  /** Soft taps, to see whether it moves. It does. */
  private *pat(): Act {
    const l = yield* this.approach(76);
    if (!l) return;
    yield* this.hold({ ...play, ha: -8 }, 0.45, 0.24);
    for (let i = 0; i < 3; i++) {
      yield* this.swipe(82, this.rise(l) + 4, () => {
        l.tap(this.dir, 0.8 + i * 0.35);
        sound.bat(this.pan);
      });
      yield* this.hold({ ...play, ha: i % 2 ? -9 : 11, py: 3 }, i === 1 ? 0.5 : 0.16, 0.14);
    }
  }

  /** Flicks a letter into the air and watches it drop back into the word. */
  private *toss(): Act {
    const l = yield* this.approach(76);
    if (!l) return;
    // Wiggle first.
    this.show((t) => ({ ...play, rx: play.rx + Math.sin(t * 26) * 4, ry: play.ry + Math.cos(t * 26) * 2 }), 0.18);
    yield* this.wait(0.42);
    yield* this.swipe(82, this.rise(l) + 2, () => {
      l.throwUp(320 + this.scale * 260, this.dir);
      sound.bat(this.pan);
    });
    this.show(() => ({ ...sit, px: 5, py: clamp(3 - l.up / 9, -6, 4), ha: clamp(5 - l.up / 4, -16, 6), hy: sit.hy - 4, pup: 1.15, ta: -2.6 }), 0.12);
    while (l.flying) yield;
    this.surface?.push(l.mid, 90);
    sound.pencil(this.pan);
    // Pleased with that.
    yield* this.hold({ ...sit, joy: 1, ha: -8, ts: 0.2 }, 0.8, 0.2);
  }

  /** Leans on the last letter until it tips, looks at you, and props it back up. */
  private *topple(): Act {
    const l = yield* this.approach(70, true);
    if (!l) return;
    l.pivot(1);
    const top = -this.rise(l) - 6;
    let push = 0;
    const lean = (more: Partial<Pose> = {}) => ({ ...sit, fnx: 56 + push * 18, fny: top + push * 6, cx: sit.cx + 6 + push * 9, hx: sit.hx + 8 + push * 12, hy: sit.hy + push * 8, ha: 7, px: 5, py: 4, ...more });
    this.show(() => lean(), 0.26);
    yield* this.wait(0.34);
    sound.scrape(this.pan);
    for (let t = 0; t < 1; ) {
      t = Math.min(1, t + (yield) / 0.7);
      push = ease(t);
      l.tilt.rest = 58 * push;
    }
    this.show(() => lean({ turn: 0, px: 0, py: 0, ha: -8 }), 0.14);
    yield* this.wait(0.9);
    this.show(() => lean(), 0.14);
    yield* this.wait(0.16);
    for (let t = 0; t < 1; ) {
      t = Math.min(1, t + (yield) / 0.4);
      push = 1 - ease(t);
      l.tilt.rest = 58 * push;
    }
    sound.step(this.pan);
  }

  /** Making biscuits: both front paws, one after the other, on two letters. */
  private *knead(): Act {
    const surface = this.surface!;
    if (surface.loose.length) return;
    const under = (x: number) => lettersOf(surface.el, surface.host).findIndex((m) => x >= m.x0 - 3 && x <= m.x1 + 3);
    const paws = [16, 42];
    // Whichever comes later in the line has to be lifted out first, or the other one's place shifts.
    const found = paws.map((p) => under(this.x + p * this.scale * this.dir));
    const letters: (Loose | null)[] = [null, null];
    for (const k of found[0] > found[1] ? [0, 1] : [1, 0]) {
      if (found[k] < 0 || (k === 1 && found[0] === found[1])) continue;
      letters[k] = this.take(lettersOf(surface.el, surface.host)[found[k]]);
    }
    const start = this.time;
    const beat = (k: number) => Math.sin((this.time - start) * 7.5 + k * Math.PI);
    sound.purr();
    this.show(() => {
      const a = beat(0), b = beat(1);
      return {
        ...sit, joy: 1, cx: sit.cx + 7, cy: sit.cy + 6, hx: sit.hx + 10, hy: sit.hy + 9 + a * a * 2, ha: 5 + a * 5,
        fnx: paws[0], fny: -Math.max(0, a) * 15, ffx: paws[1], ffy: -Math.max(0, b) * 15,
      };
    }, 0.3);
    for (let t = 0; t < 2.6; t += yield) {
      letters.forEach((l, k) => l && (l.tall.rest = 1 - Math.max(0, -beat(k)) * 0.16));
    }
  }

  /** From a line above some text: lies down and fishes for a letter below. */
  private *fish(): Generator<void, boolean, number> {
    const surface = this.surface!;
    const headings = [...surface.el.querySelectorAll<HTMLElement>("h3")];
    const near = headings
      .flatMap((h) => lettersOf(h, surface.host).map((m, i) => ({ h, i, m })))
      .filter(({ m }) => m.top - this.y < 60 && m.x0 > surface.left + 40 && m.x1 < surface.right - 10)
      .sort((a, b) => Math.abs(a.m.x0 - this.x) - Math.abs(b.m.x0 - this.x));
    if (!near.length) return false;
    const pick = near[Math.floor(Math.random() * Math.min(near.length, 6))];
    const mid = (pick.m.x0 + pick.m.x1) / 2;
    const dir = mid - 52 * this.scale > surface.left + 30 && (mid >= this.x || mid + 52 * this.scale > surface.right - 20) ? 1 : -1;
    yield* this.walkTo(() => mid - dir * 54 * this.scale, 260);
    yield* this.face(dir);
    const mark = lettersOf(pick.h, surface.host)[pick.i];
    if (!mark) return true;
    const l = this.take(mark);
    const down = clamp((mark.top + l.size * 0.3 - this.y) / this.scale, 14, 58);
    let paw = 0, last = 0;
    this.show(() => ({ ...dangle, fnx: 52 + Math.sin(paw) * 11, fny: down - (1 - Math.cos(paw * 2)) * 3 }), 0.32);
    yield* this.wait(0.5);
    for (let t = 0; t < 2; ) {
      const dt = yield;
      t += dt;
      paw += dt * 9;
      const side = Math.sign(Math.cos(paw));
      if (side !== last) {
        last = side;
        l.tap(side * this.dir, 1.1);
        sound.bat(this.pan);
      }
    }
    return true;
  }

  /** Nothing to read here, so it goes to the nearest title it can see. */
  private *visit(): Act {
    const seen = [this.perch + 1, this.perch - 1].find((i) => {
      const p = this.perches[i];
      if (!p || !p.surface.letters) return false;
      const y = this.top(p.surface);
      return y > 200 && y < innerHeight * 0.96;
    });
    if (seen === undefined) return yield* this.wash();
    const next = this.perches[seen];
    this.perch = seen;
    yield* this.jump(next.surface, next.surface.x(next.land));
    this.free = true;
    yield* this.fiddle();
  }

  /** The table: yarn, then pencil, then the mug, as the page scrolls. */
  private *table(): Act {
    const { yarn, pencil, mug } = this.desk.props;
    const { surface } = this.perches[0];
    const beside = (x: number, gap: number) => () => clamp(x - gap * this.scale, surface.left + 60, surface.right - 40 * this.scale);
    this.free = true;
    const due = (n: number, at: number) => this.done < n && this.held > at;

    if (this.done === 0 && yarn.resting) {
      // A first pat, without waiting for the scroll.
      yield* this.walkTo(beside(yarn.x - yarn.half, 78), 260);
      yield* this.face(1);
      yield* this.hold(play, 0.45, 0.25);
      yield* this.swipe(86, 24, () => {
        if (yarn.resting) yarn.vx = 46;
        sound.bat(this.pan);
      });
      yield* this.hold({ ...play, py: 3 }, 0.5, 0.2);
      this.show(() => sit, 0.36);
    }

    let bored = 0;
    for (;;) {
      if (due(3, 0.52)) {
        this.done = 3;
        yield* this.shove(mug, beside);
        bored = 0;
      } else if (due(2, 0.27)) {
        this.done = 2;
        if (pencil.resting) {
          yield* this.walkTo(beside(pencil.x - pencil.half, 74), 420);
          yield* this.face(1);
          yield* this.hold(play, 0.12, 0.14);
          yield* this.swipe(82, 8, () => {
            pencil.vx = 26;
            sound.pencil(this.pan);
          }, 1.5);
          yield* this.swipe(88, 10, () => {
            Object.assign(pencil, { vy: 640, vx: 74, spin: 700 });
            sound.pencil(this.pan);
          });
          // Watch it go up and come down.
          this.show(() => ({ ...sit, py: clamp(3 - pencil.y / 16, -5, 4), px: 4, ha: clamp(4 - pencil.y / 9, -14, 5), pup: 1.3, ta: -2.6 }), 0.16);
          yield* this.wait(0.75);
        }
        this.show(() => sit, 0.3);
        bored = 0;
      } else if (due(1, 0.03)) {
        this.done = 1;
        if (yarn.resting) {
          yield* this.walkTo(beside(yarn.x - yarn.half, 78), 420);
          yield* this.face(1);
          yield* this.hold({ ...play, ry: play.ry - 5 }, 0.2, 0.16);
          yield* this.swipe(88, 26, () => {
            yarn.vx = surface.right * 0.62;
            sound.bat(this.pan);
          });
          this.show(() => ({ ...sit, px: 6, py: 2, pup: 1.35, ha: 3, turn: 0.8 }), 0.3);
          yield* this.wait(0.5);
        }
        bored = 0;
      } else {
        bored += yield;
        if (bored > 2.6) {
          bored = 0;
          if (this.paused > 2.5 && this.lastPlay !== "headline") {
            yield* this.climb();
            this.lastPlay = "headline";
            continue;
          }
          this.lastPlay = "";
          if (Math.random() < 0.6) yield* this.wash();
          else yield* this.hold({ ...sit, turn: 0.05, ha: -9 }, 1.4, 0.3);
          this.show(() => sit, 0.34);
        }
      }
    }
  }

  /** Up to the headline for a while, then back down. */
  private *climb(): Act {
    const table = this.perches[0];
    yield* this.jump(this.headline, this.headline.x(between(0.35, 0.65)));
    this.free = true;
    for (let i = 0; i < 3 && this.paused > 0; i++) {
      yield* this.fiddle();
      yield* this.hold(sit, 0.6, 0.3);
    }
    yield* this.hold(peek, 0.4, 0.24);
    this.letGo();
    yield* this.jump(table.surface, table.surface.x(table.land));
    this.free = true;
    this.show(() => sit, 0.3);
  }

  /** Two polite nudges, a look at you, and the mug is gone. */
  private *shove(mug: Desk["props"]["mug"], beside: (x: number, gap: number) => () => number): Act {
    if (!mug.resting) return;
    yield* this.walkTo(beside(mug.x - mug.half, 80), 470);
    yield* this.face(1);
    const paw = { x: 66, y: -34 };
    // Leans in as the paw goes further out.
    const push = () => {
      const lean = 8 + (paw.x - 66) * 0.6;
      return { ...sit, fnx: paw.x, fny: paw.y, cx: sit.cx + lean, cy: sit.cy + lean * 0.4, mx: sit.mx + lean * 0.5, hx: sit.hx + lean * 1.1, hy: sit.hy + lean * 0.5, ha: 6, px: 5, py: 3 };
    };
    this.show(push, 0.24);
    yield* this.wait(0.28);
    const edge = this.perches[0].surface.right;
    const room = edge - mug.x;
    for (const share of [0.34, 0.68, 1.12]) {
      const from = mug.x, to = edge - room * (1 - share);
      const paw0 = paw.x;
      sound.scrape(this.pan);
      for (let t = 0; t < 1; ) {
        t = Math.min(1, t + (yield) / 0.26);
        mug.x = from + (to - from) * ease(t);
        paw.x = paw0 + (mug.x - from) / this.scale;
        mug.draw(0);
      }
      if (share > 1) break;
      // Eye contact.
      this.show(() => ({ ...push(), ha: -8, turn: 0, px: 0, py: 0 }), 0.12);
      yield* this.wait(this.held > 0.95 ? 0.16 : 0.42);
      this.show(push, 0.12);
      yield* this.wait(0.12);
    }
    mug.vx = 80;
    yield* this.hold({ ...peek, ta: -2.2 }, 0.9, 0.2);
    // Nothing happened here.
    yield* this.hold({ ...sit, turn: 0, ha: -4 }, 0.7, 0.26);
    this.show(() => sit, 0.3);
  }

  /** The last stop: a box with somebody already in it. */
  private *boxed(): Act {
    if (this.friend) this.friend.awake = 1;
    yield* this.face(-1);
    yield* this.hold({ ...boxed, ha: 8, turn: 0.9, px: 4 }, 1.4, 0.3);
    for (;;) {
      yield* this.hold({ ...boxed, turn: 0.15 }, between(2.5, 4), 0.4);
      yield* this.hold({ ...boxed, joy: 1, ha: 8, hx: boxed.hx + 9, turn: 0.5 }, between(1.8, 3), 0.35);
    }
  }

  // ---- Every frame ----

  tick(dt: number) {
    this.time += dt;
    this.scrolling += ((scrollY - this.lastScroll) / Math.max(dt, 0.001) - this.scrolling) * Math.min(1, dt * 6);
    this.paused = scrollY === this.lastScroll ? this.paused + dt : 0;
    this.lastScroll = scrollY;
    this.goal = this.wanted();
    if (this.friend && this.goal !== this.perches.length - 1) this.friend.awake = 0;
    if (this.free && this.goal !== this.home) {
      this.letGo();
      this.act = this.travel();
    }
    this.act.next(dt);

    const heroGone = this.hero.getBoundingClientRect().bottom < -20;
    if (heroGone && this.host !== this.hero && this.desk.dirty) {
      this.desk.reset();
      this.done = 0;
    }
    if (!heroGone) this.desk.step(dt, this.width, this.height);

    for (const s of [this.headline, ...this.perches.map((p) => p.surface)]) {
      for (const l of s.loose) l.step(dt);
      if (s.loose.some((l) => l.gone)) s.loose = s.loose.filter((l) => !l.gone);
    }
    for (const s of [this.headline, ...this.perches.map((p) => p.surface)]) s.step(dt, s === this.surface ? this.x : null);
    this.drawFriend(dt);
    if (!this.shown) return;

    if (this.surface) {
      const level = this.surface.level(this.x, 42 * this.scale);
      this.y += (level - this.y) * Math.min(1, dt * 16);
    }
    this.flip += (this.dir - this.flip) * Math.min(1, dt * 22);
    this.blend = Math.min(1, this.blend + dt / this.blendTime);
    this.pose = mix(this.from, this.live(this.time), ease(this.blend));

    // The tail trails behind whatever the body just did.
    const ease2 = Math.min(1, dt * 9);
    this.vx += ((this.x - this.lastX) / Math.max(dt, 0.001) - this.vx) * ease2;
    this.vy += ((this.y - this.lastY) / Math.max(dt, 0.001) - this.vy) * ease2;
    if (Math.abs(this.x - this.lastX) > 200) this.vx = this.vy = 0;
    this.lastX = this.x;
    this.lastY = this.y;
    this.dragX = clamp((-this.vx * this.dir) / 900, -0.8, 0.8);
    this.dragY = clamp(-this.vy / 800, -1, 1);

    this.draw(dt);
  }

  private draw(dt: number) {
    const { scale, surface } = this;
    const flip = Math.abs(this.flip) < 0.16 ? Math.sign(this.flip || 1) * 0.16 : this.flip;
    const p = { ...this.pose };
    const moving = Math.abs(this.vx) > 12 || !surface;

    const eyes = !moving && this.pointer && p.lid < 0.5 && Math.abs(p.px) < 3 ? 1 : 0;
    this.curious += (eyes - this.curious) * Math.min(1, dt * 7);
    if (this.pointer && this.curious > 0.01) {
      const box = this.host.getBoundingClientRect();
      const dx = this.pointer.x - (box.left + this.x + p.hx * scale * this.dir);
      const dy = this.pointer.y - (box.top + this.y + p.hy * scale);
      const far = Math.hypot(dx, dy) || 1, pull = Math.min(1, far / 90);
      p.px += ((dx / far) * 5.5 * pull * this.dir - p.px) * this.curious;
      p.py += ((dy / far) * 5 * pull - p.py) * this.curious;
      p.ha += clamp((dy / far) * 5 * pull, -6, 5) * this.curious;
    }
    if (this.petted > 0) {
      this.petted -= dt;
      const on = Math.min(1, this.petted * 4);
      p.joy = Math.max(p.joy, on);
      p.ha += Math.sin(this.time * 7) * 3 * on;
    }

    const ground = surface ? (lx: number) => (surface.y(this.x + lx * scale * this.dir) - this.y) / scale : () => 0;
    this.rig.draw(p, this.time, ground, this.dragX, this.dragY);
    this.body.setAttribute(
      "transform",
      `translate(${this.x.toFixed(1)} ${this.y.toFixed(1)}) scale(${(flip * scale).toFixed(3)} ${(scale * p.sq).toFixed(3)}) rotate(${p.pitch.toFixed(1)} 0 ${(-85 * (1 - p.grip)).toFixed(1)})`,
    );
  }

  private nap = 0;
  private drawFriend(dt: number) {
    if (!this.friend) return;
    const box = this.friend.el.ownerSVGElement!.getBoundingClientRect();
    if (box.top > innerHeight || box.bottom < 0) return;
    this.nap += (this.friend.awake - this.nap) * Math.min(1, dt * 5);
    const up = this.nap;
    const asleep: Pose = { ...boxed, hy: boxed.hy + 30, hx: boxed.hx + 6, ha: 9, lid: 1, turn: 0.3 };
    const looking: Pose = { ...boxed, ha: 3, turn: 0.9, px: 5, joy: Math.sin(this.time * 0.5) > 0.6 ? 1 : 0 };
    this.friend.rig.draw(mix(asleep, looking, up), this.time + 3, () => 0);
  }
}
