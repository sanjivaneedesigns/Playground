import { sound } from "@/lib/sound";
import type { Surface } from "./surface";

type Name = "yarn" | "pencil" | "mug";

/** Something on the table that can be pushed, flipped or knocked off. */
export class Prop {
  x = 0; y = 0; vx = 0; vy = 0; turn = 0; spin = 0;
  half = 0;
  tall = 0;
  gone = false;
  private tableY = 0;
  private falling = false;
  private crashed = false;

  constructor(readonly name: Name, readonly el: SVGSVGElement) {}

  get resting() {
    return !this.falling && this.y === 0 && this.vy === 0;
  }

  reset(x: number) {
    Object.assign(this, { x, y: 0, vx: 0, vy: 0, turn: 0, spin: 0, gone: false, falling: false, crashed: false });
    const style = getComputedStyle(this.el);
    this.half = parseFloat(style.width) / 2;
    this.tall = parseFloat(style.height);
    this.draw(0);
  }

  /** `y` is measured up from the table top. */
  step(dt: number, table: Surface, pan: (x: number) => number, depth: number) {
    if (this.gone) return;
    const round = this.name === "yarn";
    const moving = this.vx || this.vy || this.spin || this.y || this.falling;
    if (!moving) return;

    this.x += this.vx * dt;
    if (!this.falling && this.x > table.right) {
      this.falling = true;
      if (!round) this.spin = this.name === "mug" ? 210 : 420;
      this.vx = Math.max(this.vx, 70);
    }
    if (this.falling || this.y > 0 || this.vy > 0) {
      this.vy -= 2300 * dt;
      this.y += this.vy * dt;
      this.turn += (round ? (this.vx / this.half) * 57 : this.spin) * dt;
    }
    if (!this.falling) {
      if (this.y <= 0) {
        if (this.vy < -90) {
          this.vy *= -0.32;
          this.spin *= 0.4;
          if (this.name === "pencil") sound.pencil(pan(this.x));
        } else this.vy = 0;
        this.y = 0;
        if (!round) {
          // Settle flat, whichever way up is nearest.
          const flat = this.name === "pencil" ? Math.round(this.turn / 180) * 180 : 0;
          this.turn += (flat - this.turn) * Math.min(1, dt * 16);
          if (Math.abs(flat - this.turn) < 0.3) {
            this.turn = flat;
            this.spin = 0;
          }
        }
      }
      if (this.y === 0) {
        if (round) this.turn += (this.vx / this.half) * 57 * dt;
        this.vx -= this.vx * Math.min(1, dt * (round ? 0.55 : 6));
        if (Math.abs(this.vx) < 6) this.vx = 0;
      }
    } else if (-this.y > depth + this.tall * 2) {
      if (!this.crashed) {
        this.crashed = true;
        if (this.name === "mug") sound.crash(pan(this.x));
        else if (this.name === "pencil") sound.pencil(pan(this.x));
      }
      this.gone = true;
    }
    this.draw(table.y(0));
  }

  draw(tableY: number) {
    if (tableY) this.tableY = tableY;
    this.el.style.transform = `translate(${(this.x - this.half).toFixed(1)}px, ${(this.tableY - this.tall - this.y).toFixed(1)}px) rotate(${this.turn.toFixed(1)}deg)`;
    this.el.style.visibility = this.gone ? "hidden" : "visible";
  }
}

/** Where things start, as a share of the table's width. */
const PLACES: Record<Name, number> = { yarn: 0.58, pencil: 0.735, mug: 0.9 };

/** The loose things on the table, and the thread the yarn leaves behind. */
export class Desk {
  readonly props: Record<Name, Prop>;
  private from = 0;
  private thread: SVGPathElement;

  constructor(hero: HTMLElement, private table: Surface) {
    const find = (name: Name) => new Prop(name, hero.querySelector<SVGSVGElement>(`[data-prop="${name}"]`)!);
    this.props = { yarn: find("yarn"), pencil: find("pencil"), mug: find("mug") };
    this.thread = hero.querySelector<SVGPathElement>("[data-thread]")!;
  }

  reset() {
    for (const p of Object.values(this.props)) {
      p.draw(this.table.y(0));
      p.reset(this.table.x(PLACES[p.name]));
    }
    // The mug sits a fixed step from the edge, so three pushes always do it.
    this.props.mug.reset(this.table.right - this.props.mug.half * 2.1);
    this.from = this.props.yarn.x;
    this.drawThread();
  }

  get dirty() {
    return this.props.yarn.x !== this.from || Object.values(this.props).some((p) => p.gone);
  }

  /** Everything hops when the cat lands. */
  shake() {
    for (const p of Object.values(this.props)) if (p.resting) p.vy = 95;
  }

  /** The cat walks through, and things get out of its way. */
  brush(x: number, speed: number) {
    const { yarn, pencil } = this.props;
    if (yarn.resting && speed > 0 && Math.abs(yarn.x - x) < yarn.half * 1.3) yarn.vx = Math.max(yarn.vx, speed * 1.5);
    if (pencil.resting && speed > 0 && Math.abs(pencil.x - x) < 12) {
      pencil.vy = 210;
      pencil.vx = 90;
      pencil.spin = 300;
    }
  }

  step(dt: number, width: number, height: number) {
    const depth = height - this.table.y(0);
    const pan = (x: number) => (x / width) * 1.6 - 0.8;
    for (const p of Object.values(this.props)) p.step(dt, this.table, pan, depth);
    this.drawThread();
  }

  private drawThread() {
    const { yarn } = this.props;
    const y = this.table.y(0) - 1.5;
    const end = Math.min(yarn.x, this.table.right + 2);
    const gone = end - this.from;
    if (gone < 2) return this.thread.setAttribute("d", "");
    const tail = this.from - yarn.half * 0.6;
    let d = `M${tail - 16} ${y}c6 -9 14 -8 16 0`;
    const waves = Math.max(1, Math.round((end - tail) / 74));
    const w = (end - tail) / waves;
    for (let i = 0; i < waves; i++) {
      const h = [7, 3, 9, 4][i % 4] * Math.min(1, gone / 90);
      d += `q${w / 2} ${-h * 2} ${w} 0`;
    }
    if (yarn.x > this.table.right) {
      const x = yarn.gone ? end + 14 : yarn.x, drop = Math.max(26, -yarn.y);
      d += `Q${end + 9} ${y} ${end + 10} ${y + 26}Q${end + 12} ${y + drop * 0.7} ${x} ${y + drop}`;
    }
    this.thread.setAttribute("d", d);
  }
}
