"use client";

import { useSyncExternalStore } from "react";
import { motion } from "motion/react";
import { sound } from "@/lib/sound";

const bars = [0.45, 1, 0.65, 0.85];

export default function SoundSwitch() {
  const on = useSyncExternalStore(sound.subscribe, sound.isOn, () => false);
  return (
    <button
      type="button"
      role="switch"
      aria-checked={on}
      aria-label="Sound"
      onClick={() => {
        sound.set(!on);
        sound.tick();
      }}
      className="flex h-11 min-w-11 justify-center cursor-pointer items-center gap-2.5 px-2 md:px-1"
    >
      <span aria-hidden className="flex h-4 items-center gap-[3px]">
        {bars.map((h, i) => (
          <motion.span
            key={i}
            className="block h-full w-[2px] bg-ink"
            initial={false}
            animate={{ scaleY: on ? [h, h * 0.4, h] : 0.14 }}
            transition={on ? { duration: 0.8 + i * 0.13, repeat: Infinity, ease: "easeInOut" } : { duration: 0.2 }}
          />
        ))}
      </span>
      <span aria-hidden className="hidden w-[8ch] text-left md:block text-[15px]">
        Sound {on ? "on" : "off"}
      </span>
    </button>
  );
}
