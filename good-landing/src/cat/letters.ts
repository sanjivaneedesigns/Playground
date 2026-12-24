/** Single letters the cat can play with, lifted out of ordinary text and put back afterwards. */

type Mark = { node: Text; index: number; rect: DOMRect; x0: number; x1: number; top: number };

/** The letters on the first line of an element, placed relative to `host`. */
export function lettersOf(el: HTMLElement, host: HTMLElement): Mark[] {
  const origin = host.getBoundingClientRect();
  const walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
  const range = document.createRange();
  const out: Mark[] = [];
  for (let node = walker.nextNode() as Text | null; node; node = walker.nextNode() as Text | null) {
    for (let i = 0; i < node.length; i++) {
      if (!node.data[i].trim()) continue;
      range.setStart(node, i);
      range.setEnd(node, i + 1);
      const rect = range.getBoundingClientRect();
      if (out.length && rect.top > out[0].rect.top + rect.height / 2) return out;
      out.push({ node, index: i, rect, x0: rect.left - origin.left, x1: rect.right - origin.left, top: rect.top - origin.top });
    }
  }
  return out;
}

class Spring {
  value: number;
  speed = 0;
  constructor(public rest: number, private stiff = 260, private damp = 11) {
    this.value = rest;
  }
  step(dt: number) {
    this.speed += ((this.rest - this.value) * this.stiff - this.speed * this.damp) * dt;
    this.value += this.speed * dt;
  }
  get still() {
    return Math.abs(this.speed) < 0.02 * this.stiff && Math.abs(this.rest - this.value) < 0.004 * this.stiff;
  }
}

/**
 * One loose letter. The real one stays where it is, see-through, so the line
 * keeps its spacing and still reads and copies as normal text.
 */
export class Loose {
  /** Tilt in degrees, height as a share of normal, sideways shift in pixels. */
  readonly tilt = new Spring(0, 210, 8);
  readonly tall = new Spring(1, 520, 15);
  readonly shift = new Spring(0, 260, 13);
  /** Pixels above the line, when thrown. */
  up = 0;
  gone = false;
  readonly x0: number;
  readonly x1: number;
  readonly size: number;

  private rise = 0;
  private spin = 0;
  private turn = 0;
  private holder = document.createElement("span");
  private ghost = document.createElement("span");
  private released = false;

  constructor(mark: Mark) {
    this.x0 = mark.x0;
    this.x1 = mark.x1;
    this.size = mark.rect.height;
    const { holder, ghost } = this;
    const letter = mark.node.splitText(mark.index);
    letter.splitText(1);
    const colour = getComputedStyle(letter.parentElement!).color;
    letter.replaceWith(holder);
    holder.append(letter, ghost);
    holder.style.cssText = "position:relative;color:transparent";
    ghost.textContent = letter.data;
    ghost.setAttribute("aria-hidden", "true");
    ghost.style.cssText = `position:absolute;left:0;top:0;line-height:normal;white-space:pre;user-select:none;will-change:transform;color:${colour}`;
    // Line the copy up with the original exactly.
    const range = document.createRange();
    range.selectNodeContents(letter);
    const a = range.getBoundingClientRect();
    range.selectNodeContents(ghost);
    const b = range.getBoundingClientRect();
    ghost.style.left = `${a.left - b.left}px`;
    ghost.style.top = `${a.top - b.top}px`;
    this.pivot(0);
  }

  get mid() {
    return (this.x0 + this.x1) / 2;
  }

  /** Tilts around the foot of the letter: its middle, or the corner on one side. */
  pivot(side: -1 | 0 | 1) {
    this.ghost.style.transformOrigin = `${50 + side * 50}% 79%`;
  }

  /** Knocked by a paw. */
  tap(dir: number, force = 1) {
    this.tilt.speed += dir * 290 * force;
    this.shift.speed += dir * this.size * 1.6 * force;
    this.tall.speed -= 4.2 * force;
  }

  throwUp(speed: number, turns: number) {
    this.rise = speed;
    const air = (2 * speed) / 1500;
    this.spin = (turns * 360) / air;
  }

  get flying() {
    return this.up > 0 || this.rise > 0;
  }

  /** How far the top of the letter has sunk, for paws resting on it. */
  sink(x: number) {
    return x >= this.x0 - 3 && x <= this.x1 + 3 ? Math.max(0, 1 - this.tall.value) * this.size * 0.55 : 0;
  }

  /** Let it settle, then turn it back into plain text. */
  release() {
    this.tilt.rest = 0;
    this.tall.rest = 1;
    this.shift.rest = 0;
    this.released = true;
  }

  step(dt: number) {
    if (this.gone) return;
    if (this.flying) {
      this.rise -= 1500 * dt;
      this.up += this.rise * dt;
      this.turn += this.spin * dt;
      if (this.up <= 0) {
        this.up = this.rise = this.turn = this.spin = 0;
        this.tall.speed -= 7;
        this.tilt.speed += 60;
      }
    }
    for (const s of [this.tilt, this.tall, this.shift]) s.step(dt);
    this.ghost.style.transform = `translate(${this.shift.value.toFixed(1)}px, ${(-this.up).toFixed(1)}px) rotate(${(this.tilt.value + this.turn).toFixed(1)}deg) scale(${(2 - this.tall.value).toFixed(3)}, ${this.tall.value.toFixed(3)})`;
    if (this.released && !this.flying && this.tilt.still && this.tall.still && this.shift.still) this.restore();
  }

  restore() {
    if (this.gone) return;
    this.gone = true;
    const parent = this.holder.parentNode;
    this.holder.replaceWith(this.holder.firstChild!);
    parent?.normalize();
  }
}
