"use client";

import { useState } from "react";
import { sound } from "@/lib/sound";
import Words from "./Words";

const line = { fill: "none", stroke: "#14130f", strokeWidth: 2.4, strokeLinecap: "round", strokeLinejoin: "round" } as const;
const box = "18 160 280 126";

/** The box is two drawings, so both cats fit between its back and its front. */
function Box() {
  return (
    <div aria-hidden className="relative mt-40 w-full max-w-[430px] flex-none md:mt-0 md:w-[400px]">
      <svg viewBox={box} className="block w-full overflow-visible">
        <path d="M52 198L104 184L272 190L214 204Z" {...line} fill="#14130f" />
        <path d="M52 198L20 180L74 168L104 184Z" {...line} fill="#d89b63" />
        <g data-friend transform="translate(108 262) scale(.56)" />
      </svg>
      {/* Where the cat's feet go, inside. */}
      <div data-perch="box" className="absolute inset-x-[12%] bottom-[15%]" />
      <svg viewBox={box} className="pointer-events-none absolute inset-0 z-6 w-full overflow-visible">
        <path d="M52 198L214 204V282L56 272Z" {...line} fill="#d89b63" />
        <path d="M214 204L272 190V262L214 282Z" {...line} fill="#c4844f" />
        <path d="M214 204L250 224L296 208L272 190Z" {...line} fill="#e6b07c" />
        <path d="M80 236C96 230 100 244 116 238M80 250H150" {...line} strokeWidth="1.4" />
      </svg>
    </div>
  );
}

export default function Call() {
  const [sent, setSent] = useState(false);
  return (
    <section id="call" className="border-t-2 border-ink bg-tomato">
      <div className="wrap pb-7 pt-[clamp(72px,8vw,120px)]">
        <div className="flex flex-col gap-x-16 md:min-h-[420px] md:flex-row md:items-end md:justify-between">
          <div className="min-w-0 md:flex-1">
            <h2 className="mb-6 text-[clamp(44px,5.4vw,78px)] leading-[.98] tracking-[-.03em]">
              <span data-perch="room">
                <Words>Room for one more.</Words>
              </span>
            </h2>
            <p className="mb-[22px] max-w-[30ch] text-xl leading-[1.45]">Send me your current site. I&apos;ll look at it before we talk.</p>
            <form
              className="flex max-w-[520px] flex-col gap-3 sm:flex-row"
              onSubmit={(e) => {
                e.preventDefault();
                // TODO: connect to a calendar or inbox before launch.
                setSent(true);
                sound.purr();
              }}
            >
              <label htmlFor="site" className="sr-only">Your current site</label>
              <input id="site" name="site" autoComplete="url" placeholder="yoursite.com" className="min-h-[56px] min-w-0 flex-1 rounded-full border-2 border-ink bg-paper px-6 placeholder:text-ink/65" />
              <button type="submit" className="btn min-h-[56px] px-8 font-medium">Book a call</button>
            </form>
            <p aria-live="polite" className="mt-2 min-h-[1.5em] text-base">{sent && "This is a preview, so nothing was sent."}</p>
          </div>
          <Box />
        </div>
        <footer className="mt-14 flex flex-wrap justify-between gap-x-7 gap-y-1.5 text-base">
          <span>sanjivanee.designs</span>
          <span>Websites, product design, workshops</span>
        </footer>
      </div>
    </section>
  );
}
