"use client";

import { useSyncExternalStore } from "react";
import { AnimatePresence, motion } from "motion/react";
import { visitors } from "@/content/site";
import { walkTo } from "@/lib/scroll";
import { sound } from "@/lib/sound";
import { stopAt } from "@/scene/walk";

const greeting = () => {
  const h = new Date().getHours();
  return h < 5 ? "Up late?" : h < 12 ? "Good morning." : h < 18 ? "Good afternoon." : "Good evening.";
};
const never = () => () => {};

export function HeroTop() {
  return (
    <>
      <h1 className="font-display text-[min(8.1vw,42px)] leading-[1.06] tracking-[-.015em] md:text-[clamp(38px,min(5vw,8svh),76px)]">
        I create websites
        <br />
        that help you win clients.
      </h1>
      <p className="mx-auto mt-3 max-w-[62ch] md:max-w-none text-[16px] leading-normal md:mt-4 md:text-[19px]">
        Easy to find on search and AI, memorable for visitors. I handle it all:{" "}
        <span className="whitespace-nowrap">Copy → Design → Build → Launch</span>
      </p>
    </>
  );
}

export function HeroFoot({ visitor, onPick }: { visitor: number; onPick: (i: number) => void }) {
  const hello = useSyncExternalStore(never, greeting, () => "Hello.");
  const reply = visitor < 0 ? "What brings you in?" : visitors[visitor].reply;
  return (
    <div className="mx-auto max-w-[1240px] px-[18px] pb-4 text-center md:px-6 md:pb-6">
      <div aria-live="polite" className="grid min-h-[2.9em] place-items-center text-[16px] font-medium leading-snug md:min-h-[2em] md:text-[19px]">
        <AnimatePresence mode="wait" initial={false}>
          <motion.p key={reply} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} transition={{ duration: 0.18 }}>
            {visitor < 0 && `${hello} `}
            {reply}
          </motion.p>
        </AnimatePresence>
      </div>
      <div className="flex flex-wrap justify-center gap-2 max-md:grid max-md:grid-cols-2">
        {visitors.map((v, i) => (
          <button key={v.label} type="button" aria-pressed={i === visitor} onClick={() => onPick(i)} className="chip">
            {v.label}
          </button>
        ))}
        <button
          type="button"
          className="btn min-h-[46px] cursor-pointer px-7 font-bold max-md:col-span-2"
          onClick={() => {
            sound.set(true);
            walkTo(stopAt["#work"], 4.2);
          }}
        >
          Come in
        </button>
      </div>
    </div>
  );
}
