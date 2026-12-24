"use client";

import { useEffect } from "react";
import Lenis from "lenis";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { scrollToHash, setLenis } from "@/lib/scroll";
import { sound } from "@/lib/sound";

/** Page-wide plumbing: smooth scrolling, in-page links and audio housekeeping. */
export default function SmoothScroll() {
  useEffect(() => {
    gsap.registerPlugin(ScrollTrigger);
    const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
    let lenis: Lenis | null = null;
    const raf = (time: number) => lenis?.raf(time * 1000);

    if (!calm) {
      lenis = new Lenis({ lerp: 0.11 });
      setLenis(lenis);
      lenis.on("scroll", ScrollTrigger.update);
      gsap.ticker.add(raf);
      gsap.ticker.lagSmoothing(0);
    }

    const onClick = (e: MouseEvent) => {
      if (e.defaultPrevented || e.metaKey || e.ctrlKey || e.shiftKey) return;
      const link = (e.target as Element).closest?.<HTMLAnchorElement>('a[href^="#"]');
      if (!link) return;
      e.preventDefault();
      sound.tick();
      scrollToHash(link.hash);
    };
    const restore = () => {
      if (sound.wasOn()) sound.set(true);
      removeEventListener("pointerup", restore);
      removeEventListener("keydown", restore);
    };
    const onHide = () => sound.pause(document.hidden);

    document.addEventListener("click", onClick);
    document.addEventListener("visibilitychange", onHide);
    addEventListener("pointerup", restore);
    addEventListener("keydown", restore);
    if (location.hash === "#work") scrollToHash("#work", 0.01);

    return () => {
      document.removeEventListener("click", onClick);
      document.removeEventListener("visibilitychange", onHide);
      removeEventListener("pointerup", restore);
      removeEventListener("keydown", restore);
      gsap.ticker.remove(raf);
      lenis?.destroy();
      setLenis(null);
    };
  }, []);

  return null;
}
