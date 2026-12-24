"use client";

import { useSyncExternalStore } from "react";
import { sound } from "@/lib/sound";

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
      className="sound"
    >
      <span aria-hidden className="bars">
        <i /><i /><i /><i />
      </span>
      <span aria-hidden className="hidden w-[9ch] text-left md:inline">Sound {on ? "on" : "off"}</span>
    </button>
  );
}
