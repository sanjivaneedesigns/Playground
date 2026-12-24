"use client";

import { useState } from "react";
import { doors, rooms, type Door } from "@/content/site";
import { hrefFor } from "@/lib/places";
import type { DoorBox } from "@/scene/engine";
import type { Go } from "./World";

/** Home. The doors are drawn on the canvas, and these links sit exactly on top of them. */
export default function StairsPage({ go, boxes, onHover }: { go: Go; boxes: Record<Door, DoorBox> | null; onHover: (d: Door | null) => void }) {
  const [at, setAt] = useState<Door | null>(null);
  const hover = (d: Door | null) => {
    setAt(d);
    onHover(d);
  };
  return (
    <>
      <div className="headline">
        <h1 tabIndex={-1} className="display">I create websites that help you win clients.</h1>
        <p className="mt-3 text-[18px] text-ash md:mt-4 md:text-[22px]">
          Pick a door. {at && <span className="text-glow">{rooms[at].title} is through here.</span>}
        </p>
      </div>
      <nav aria-label="Main" className="doors" data-ready={boxes ? true : undefined}>
        {doors.map((d) => (
          <a
            key={d}
            data-door={d}
            href={hrefFor(d)}
            onClick={go(d)}
            onPointerEnter={(e) => e.pointerType === "mouse" && hover(d)}
            onPointerLeave={() => hover(null)}
            onFocus={(e) => e.currentTarget.matches(":focus-visible") && hover(d)}
            onBlur={() => hover(null)}
            className="door"
            style={boxes ? { left: boxes[d].left, top: boxes[d].top, width: boxes[d].width, height: boxes[d].height } : undefined}
          >
            <span className="display" style={boxes ? { transform: `${boxes[d].label} translate(-50%, -100%)` } : undefined}>
              {rooms[d].title}
            </span>
          </a>
        ))}
      </nav>
      <footer className="home-foot">
        <span>Worked with Axcess.io, Grace by Design, Unfold Ideas, BuildX.homes, Doha Bank, HDFC, Mahindra Finance</span>
        <a href="https://dribbble.com/sanjivanee-designs" target="_blank" rel="noreferrer">Dribbble</a>
      </footer>
    </>
  );
}
