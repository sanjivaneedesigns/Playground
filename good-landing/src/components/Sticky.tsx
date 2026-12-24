"use client";

import { useRef } from "react";
import { motion } from "motion/react";
import { sound } from "@/lib/sound";

const notes = [
  { text: "Users want…", color: "bg-marigold", x: 4, y: 10, turn: -7 },
  { text: "Legal says no", color: "bg-blush", x: 37, y: 2, turn: 5 },
  { text: "What if?", color: "bg-sky", x: 66, y: 14, turn: -3 },
  { text: "Agreed!", color: "bg-sage", x: 30, y: 48, turn: 8 },
];

/** A little workshop wall: the notes can be dragged about. */
export default function Sticky() {
  const wall = useRef<HTMLDivElement>(null);
  return (
    <div ref={wall} className="relative mt-4 h-[190px]">
      {notes.map((n) => (
        <motion.div
          key={n.text}
          drag
          dragConstraints={wall}
          dragElastic={0.12}
          whileDrag={{ scale: 1.1, rotate: 0, zIndex: 2 }}
          whileHover={{ scale: 1.05 }}
          onDragStart={() => sound.tick()}
          initial={{ rotate: n.turn }}
          style={{ left: `${n.x}%`, top: `${n.y}%` }}
          className={`serif absolute flex h-[86px] w-[92px] cursor-grab touch-none select-none items-center justify-center border-2 border-ink p-2 text-center text-[17px] leading-tight shadow-[3px_3px_0_var(--color-ink)] active:cursor-grabbing ${n.color}`}
        >
          {n.text}
        </motion.div>
      ))}
    </div>
  );
}
