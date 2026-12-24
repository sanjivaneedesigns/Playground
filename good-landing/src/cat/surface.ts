/** Things the cat can stand on: a straight edge, or the tops of letters. */

import type { Loose } from "./letters";

type Part = { el: HTMLElement; x0: number; x1: number; off: number; speed: number };

export class Surface {
  left = 0;
  right = 0;
  /** Letters the cat is playing with, which can sink under a paw. */
  loose: Loose[] = [];
  /** Heights along the surface, one per pixel from `left`. A single value means it is flat. */
  private heights: Float32Array = new Float32Array(1);
  private parts: Part[] = [];

  constructor(
    readonly el: HTMLElement,
    readonly host: HTMLElement,
    readonly letters: boolean,
    private readonly gives: boolean,
    private readonly bottom = false,
  ) {}

  measure() {
    for (const p of this.parts) p.el.style.transform = "";
    const box = this.el.getBoundingClientRect(), origin = this.host.getBoundingClientRect();
    if (this.letters) this.readLetters(origin);
    else {
      this.left = box.left - origin.left;
      this.right = box.right - origin.left;
      this.heights = Float32Array.of((this.bottom ? box.bottom - 2 : box.top) - origin.top);
      this.parts = this.gives ? [{ el: this.el, x0: this.left, x1: this.right, off: 0, speed: 0 }] : [];
    }
  }

  /** Draws the first line of text off screen and reads where the ink starts in every column. */
  private readLetters(origin: DOMRect) {
    const style = getComputedStyle(this.el);
    const walker = document.createTreeWalker(this.el, NodeFilter.SHOW_TEXT);
    const range = document.createRange();
    const marks: { char: string; rect: DOMRect; word: HTMLElement }[] = [];
    for (let node = walker.nextNode(); node; node = walker.nextNode()) {
      const text = node.textContent ?? "";
      for (let i = 0; i < text.length; i++) {
        if (!text[i].trim()) continue;
        range.setStart(node, i);
        range.setEnd(node, i + 1);
        const rect = range.getBoundingClientRect();
        if (marks.length && rect.top > marks[0].rect.top + rect.height / 2) break;
        marks.push({ char: text[i], rect, word: node.parentElement! });
      }
    }
    if (!marks.length) return;
    const first = marks[0].rect, last = marks[marks.length - 1].rect;
    const width = Math.ceil(last.right - first.left), height = Math.ceil(first.height);
    const canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = height;
    const pen = canvas.getContext("2d", { willReadFrequently: true })!;
    pen.font = `${style.fontWeight} ${style.fontSize} ${style.fontFamily}`;
    const m = pen.measureText("x");
    const baseline = (height - m.fontBoundingBoxAscent - m.fontBoundingBoxDescent) / 2 + m.fontBoundingBoxAscent;
    for (const { char, rect } of marks) pen.fillText(char, rect.left - first.left, baseline);

    const data = pen.getImageData(0, 0, width, height).data;
    const raw = new Float32Array(width).fill(Infinity);
    for (let x = 0; x < width; x++) {
      for (let y = 0; y < height; y++) {
        if (data[(y * width + x) * 4 + 3] > 120) {
          raw[x] = y;
          break;
        }
      }
    }
    // A paw is wider than a gap between letters, and stands on the higher one.
    const paw = Math.max(3, Math.round(height * 0.05));
    const wide = raw.map((_, x) => {
      let top = Infinity;
      for (let i = Math.max(0, x - paw); i <= Math.min(width - 1, x + paw); i++) top = Math.min(top, raw[i]);
      return top;
    });
    // Between words the height runs straight from one to the next.
    for (let x = 0; x < width; x++) {
      if (wide[x] !== Infinity) continue;
      let end = x;
      while (end < width && wide[end] === Infinity) end++;
      const a = wide[x - 1] ?? wide[end], b = wide[end] ?? a;
      for (let i = x; i < end; i++) wide[i] = a + ((b - a) * (i - x + 1)) / (end - x + 1);
      x = end;
    }
    this.left = first.left - origin.left;
    this.right = this.left + width;
    this.heights = wide.map((y) => y + first.top - origin.top);

    const words = new Map<HTMLElement, Part>();
    for (const { rect, word } of marks) {
      const x0 = rect.left - origin.left, x1 = rect.right - origin.left;
      const seen = words.get(word);
      if (seen) seen.x1 = x1;
      else words.set(word, { el: word, x0, x1, off: 0, speed: 0 });
    }
    this.parts = this.gives ? [...words.values()] : [];
  }

  private partAt(x: number) {
    return this.parts.find((p) => x < p.x1 + 6) ?? this.parts[this.parts.length - 1];
  }

  y(x: number) {
    const i = Math.min(this.heights.length - 1, Math.max(0, Math.round(x - this.left)));
    let sunk = 0;
    for (const l of this.loose) sunk = Math.max(sunk, l.sink(x));
    return this.heights[this.heights.length > 1 ? i : 0] + (this.partAt(x)?.off ?? 0) + sunk;
  }

  /** Typical height around x, for things wider than a paw. */
  level(x: number, reach = 0) {
    return this.heights.length > 1 ? (this.y(x - reach) + this.y(x) + this.y(x + reach)) / 3 : this.y(x);
  }

  x(fraction: number) {
    return this.left + (this.right - this.left) * fraction;
  }

  push(x: number, speed: number) {
    const part = this.partAt(x);
    if (part) part.speed += speed;
  }

  /** Lets whatever is under the cat give a little, and spring back. */
  step(dt: number, catX: number | null) {
    const under = catX === null ? null : this.partAt(catX);
    for (const p of this.parts) {
      const rest = p === under ? 2 : 0;
      if (!p.speed && Math.abs(p.off - rest) < 0.05) continue;
      p.speed += ((rest - p.off) * 420 - p.speed * 21) * dt;
      p.off += p.speed * dt;
      if (Math.abs(p.speed) < 0.5 && Math.abs(p.off - rest) < 0.05) {
        p.speed = 0;
        p.off = rest;
      }
      p.el.style.transform = p.off ? `translateY(${p.off.toFixed(2)}px)` : "";
    }
  }
}
