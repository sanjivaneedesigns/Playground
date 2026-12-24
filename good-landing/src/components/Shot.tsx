/* eslint-disable @next/next/no-img-element -- the shared preview is a static export with relative paths */
"use client";

import { useEffect, useRef } from "react";

/** A whole web page in a window, which scrolls through itself as you scroll past. */
export default function Shot({ src, alt, url }: { src: string; alt: string; url: string }) {
  const view = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const box = view.current!;
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const img = box.querySelector("img")!;
    let near = false;
    const move = () => {
      if (!near) return;
      const r = box.getBoundingClientRect();
      // Starts once the window is well on screen and ends before it leaves.
      const t = Math.min(1, Math.max(0, (innerHeight * 0.65 - r.top) / (innerHeight * 0.75)));
      img.style.objectPosition = `50% ${(t * 100).toFixed(2)}%`;
    };
    const seen = new IntersectionObserver(([e]) => {
      near = e.isIntersecting;
      move();
    });
    seen.observe(box);
    addEventListener("scroll", move, { passive: true });
    return () => {
      seen.disconnect();
      removeEventListener("scroll", move);
    };
  }, []);

  return (
    <a href={url} target="_blank" rel="noreferrer" aria-label={`Visit ${url.slice(8)}`} className="group block">
      <div className="flex items-center gap-2 border-b-2 border-ink bg-paper px-4 py-2.5">
        {["bg-tomato", "bg-marigold", "bg-sage"].map((c) => (
          <span key={c} className={`size-3 rounded-full border-[1.5px] border-ink ${c}`} />
        ))}
        <span className="ml-3 truncate text-sm">{url.slice(8)}</span>
        <span className="ml-auto text-sm font-medium group-hover:underline">Visit ↗</span>
      </div>
      <div ref={view} className="overflow-hidden">
        <img src={src} alt={alt} className="block aspect-[16/10] w-full object-cover object-top" />
      </div>
    </a>
  );
}
