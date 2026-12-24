"use client";

import { useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { sound } from "@/lib/sound";

const fields = [
  { id: "name", label: "Name", autoComplete: "name" },
  { id: "site", label: "Site", autoComplete: "url" },
  { id: "changed", label: "Changed", placeholder: "What's different now?", autoComplete: "off" },
];

export default function Contact() {
  const [stamped, setStamped] = useState(false);
  return (
    <section id="call" className="px-4 pb-16 pt-[clamp(72px,9vw,128px)]">
      <form
        onSubmit={(e) => {
          e.preventDefault();
          // TODO: connect to a calendar or inbox before launch.
          setStamped(true);
          sound.stamp();
        }}
        className="mx-auto flex max-w-[1080px] flex-wrap gap-x-14 gap-y-9 border-[1.5px] border-ink bg-paper p-[clamp(20px,4vw,48px)] shadow-[9px_9px_0_#111]"
      >
        <div className="min-w-0 flex-[1_1_300px]">
          <h2 className="mb-[18px] text-[clamp(32px,4.6vw,60px)] font-medium leading-[1.12] tracking-[-.045em]">
            <span className="inv">Open a file.</span>
          </h2>
          <p className="max-w-[36ch] text-[17px]">Three lines are enough. I&apos;ll read your current site before we talk.</p>
          <div aria-live="polite" className="pointer-events-none">
            <AnimatePresence>
              {stamped && (
                <motion.p
                  initial={{ scale: 2.2, opacity: 0, rotate: 2 }}
                  animate={{ scale: 1, opacity: 1, rotate: -5 }}
                  transition={{ type: "spring", stiffness: 700, damping: 32 }}
                  className="mt-9 ml-2 w-fit border-[3px] border-ink px-4 py-2 font-bold outline-[1.5px] outline-offset-4 outline-ink md:text-xl"
                >
                  Preview only, not sent
                </motion.p>
              )}
            </AnimatePresence>
          </div>
        </div>
        <div className="flex min-w-0 flex-[1_1_340px] flex-col">
          <div className="border-[1.5px] border-ink">
            {fields.map((f, i) => (
              <div key={f.id} className={`flex ${i ? "border-t-[1.5px] border-ink" : ""}`}>
                <label htmlFor={f.id} className="w-[92px] flex-none border-r-[1.5px] border-ink px-2.5 py-[13px] md:w-[104px]">
                  {f.label}
                </label>
                <input
                  id={f.id}
                  name={f.id}
                  autoComplete={f.autoComplete}
                  placeholder={f.placeholder}
                  onFocus={() => sound.tick()}
                  className="min-w-0 flex-1 bg-transparent px-2.5 py-3 placeholder:text-ink/60"
                />
              </div>
            ))}
          </div>
          <button type="submit" className="btn mt-[18px] min-h-[52px] cursor-pointer text-[17px] font-semibold">
            Book a call
          </button>
        </div>
      </form>
    </section>
  );
}
