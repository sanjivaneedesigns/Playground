"use client";

import { useEffect } from "react";
import Lenis from "lenis";
import { Cat } from "@/cat/cat";
import { scrollToHash, setLenis } from "@/lib/scroll";
import { sound } from "@/lib/sound";

/** Page-wide plumbing: the one frame loop, smooth scrolling, in-page links, audio housekeeping and the cat. */
export default function Stage() {
  useEffect(() => {
    const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
    const lenis = calm ? null : new Lenis({ lerp: 0.11 });
    setLenis(lenis);

    let cat: Cat | null = null;
    let frame = 0, last = 0, ended = false;
    const hero = document.querySelector<HTMLElement>("[data-hero]")!;
    const page = document.querySelector<HTMLElement>("[data-page]")!;

    const loop = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000 || 0.016);
      last = now;
      lenis?.raf(now);
      cat?.tick(dt);
      frame = requestAnimationFrame(loop);
    };

    let narrow = innerWidth < 900;
    const resized = new ResizeObserver(() => {
      if (!cat) return;
      // The two layouts have different stops, so crossing over starts afresh.
      if (narrow !== innerWidth < 900) {
        narrow = !narrow;
        cat.destroy();
        cat = new Cat(hero, page);
      } else cat.measure();
    });

    // Letters have to be in their final shape before anyone stands on them.
    void document.fonts.ready.then(() => {
      if (ended) return;
      if (location.hash) scrollToHash(location.hash, 0.01);
      cat = new Cat(hero, page);
      resized.observe(page);
    });
    frame = requestAnimationFrame(loop);

    const onClick = (e: MouseEvent) => {
      if (e.defaultPrevented || e.metaKey || e.ctrlKey || e.shiftKey) return;
      const link = (e.target as Element).closest?.<HTMLAnchorElement>('a[href^="#"]');
      if (!link) return;
      e.preventDefault();
      sound.tick();
      scrollToHash(link.hash);
    };
    const onMove = (e: PointerEvent) => cat?.look(e.clientX, e.clientY);
    const restore = () => {
      if (sound.wasOn()) sound.set(true);
      removeEventListener("pointerup", restore);
      removeEventListener("keydown", restore);
    };
    const onHide = () => sound.pause(document.hidden);

    document.addEventListener("click", onClick);
    document.addEventListener("visibilitychange", onHide);
    addEventListener("pointermove", onMove, { passive: true });
    addEventListener("pointerup", restore);
    addEventListener("keydown", restore);

    return () => {
      ended = true;
      cancelAnimationFrame(frame);
      resized.disconnect();
      cat?.destroy();
      lenis?.destroy();
      setLenis(null);
      document.removeEventListener("click", onClick);
      document.removeEventListener("visibilitychange", onHide);
      removeEventListener("pointermove", onMove);
      removeEventListener("pointerup", restore);
      removeEventListener("keydown", restore);
    };
  }, []);

  return null;
}
