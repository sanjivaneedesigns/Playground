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
      data-perch="header"
      className="fixed inset-x-0 top-0 z-10 border-b-2 border-ink bg-desk"
      onKeyDown={(e) => e.key === "Escape" && setOpen(false)}
    >
      <div className="wrap flex h-[70px] items-center justify-between md:h-[90px]">
        <a href="#top" className="py-2.5 text-[19px] font-semibold">
          sanjivanee.designs
        </a>
        <nav aria-label="Main" className="hidden items-center gap-[30px] md:flex">
          {nav.map((n) => (
            <a key={n.href} href={n.href} className="link py-2.5">
              {n.label}
            </a>
          ))}
          <SoundSwitch />
          <a href="#call" className="btn px-[22px] py-[10px]">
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
            className="btn h-11 px-4 font-medium"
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
            className="absolute inset-x-0 top-full overflow-hidden border-b-2 border-ink bg-desk md:hidden"
          >
            <ul className="px-6 pb-5">
              {[...nav, { label: "Book a call", href: "#call" }].map((n) => (
                <li key={n.href} className="border-t-2 border-ink first:border-t-0">
                  <a href={n.href} onClick={() => setOpen(false)} className="block py-3.5 text-xl font-medium">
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
