"use client";

import { useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { nav } from "@/content/site";
import { sound } from "@/lib/sound";
import SoundSwitch from "./SoundSwitch";

export default function Header() {
  const [open, setOpen] = useState(false);
  return (
    <header
      // Not fully opaque on purpose: Chrome can trim the bottom of a canvas that sits under a solid bar.
      className="fixed inset-x-0 top-0 z-50 bg-[#f7f6dffe]"
      onKeyDown={(e) => e.key === "Escape" && setOpen(false)}
    >
      <div className="mx-auto flex h-[60px] max-w-[1240px] items-center justify-between px-[18px] md:h-[72px] md:px-6">
        <a href="#top" className="py-2.5 font-display text-[21px] no-underline md:text-[25px]">
          sanjivanee.designs
        </a>
        <nav aria-label="Main" className="hidden items-center gap-7 md:flex">
          {nav.map((n) => (
            <a key={n.href} href={n.href} className="link py-2.5 font-medium">
              {n.label}
            </a>
          ))}
          <SoundSwitch />
          <a href="#call" className="btn px-5 py-[10px] font-medium">
            Book a call
          </a>
        </nav>
        <div className="flex items-center gap-3 md:hidden">
          <SoundSwitch />
          <button
            type="button"
            aria-expanded={open}
            aria-controls="menu"
            onClick={() => {
              setOpen(!open);
              sound.tick();
            }}
            className="h-11 cursor-pointer border-2 border-ink px-3 font-semibold"
          >
            {open ? "Close" : "Menu"}
          </button>
        </div>
      </div>
      <AnimatePresence>
        {open && (
          <motion.nav
            id="menu"
            aria-label="Main"
            initial={{ height: 0 }}
            animate={{ height: "auto" }}
            exit={{ height: 0 }}
            transition={{ type: "spring", stiffness: 380, damping: 38 }}
            className="overflow-hidden border-b-2 border-ink bg-paper md:hidden"
          >
            <ul className="px-[18px] pb-5">
              {[...nav, { label: "Book a call", href: "#call" }].map((n) => (
                <li key={n.href} className="border-t-2 border-ink">
                  <a href={n.href} onClick={() => setOpen(false)} className="block py-3.5 text-xl font-medium no-underline">
                    {n.label}
                  </a>
                </li>
              ))}
            </ul>
          </motion.nav>
        )}
      </AnimatePresence>
    </header>
  );
}
