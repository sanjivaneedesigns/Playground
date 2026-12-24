"use client";

import { motion } from "motion/react";
import type { Project } from "@/content/site";
import { sound } from "@/lib/sound";
import Visual from "./Visuals";

const spring = { type: "spring", stiffness: 420, damping: 26 } as const;
const DESKTOP_TABS = [5, 38, 71];
const MOBILE_TABS = [3, 52];

// Folders also pass under a resting cursor while the page scrolls. Only a
// moving hand should make a noise.
let lastMove = 0;
if (typeof window !== "undefined") {
  addEventListener("pointermove", () => (lastMove = performance.now()), { passive: true });
}

type Props = {
  project: Project;
  index: number;
  count: number;
  active: boolean;
  poseRef: (el: HTMLDivElement | null) => void;
  tiltRef: (el: HTMLDivElement | null) => void;
  paperRef: (el: HTMLDivElement | null) => void;
};

export default function Folder({ project, index, count, active, poseRef, tiltRef, paperRef }: Props) {
  const { image, visual } = project;
  const left = DESKTOP_TABS[index % 3];

  return (
    <div
      ref={poseRef}
      className="folder pointer-events-none absolute left-1/2 top-0 will-change-transform"
      style={{ zIndex: count - index }}
      data-active={active}
    >
      <div ref={tiltRef} className="tilt h-full">
        <motion.article
          aria-labelledby={`f-${project.id}`}
          initial="rest"
          animate="rest"
          whileHover="hover"
          onHoverStart={() => performance.now() - lastMove < 90 && sound.rustle((left - 40) / 60)}
          className="h-full"
        >
          <motion.div
            variants={{ rest: { y: 0 }, hover: { y: active ? -10 : -18 } }}
            transition={spring}
            className="relative h-full"
          >
            <div
              className="tab pointer-events-auto"
              style={{ "--tab-d": `${left}%`, "--tab-m": `${MOBILE_TABS[index % 2]}%` } as React.CSSProperties}
            >
              <svg aria-hidden viewBox="0 0 248 46" preserveAspectRatio="none" className="absolute inset-0 h-full w-full overflow-visible">
                <path d="M0 46C14 46 15 1 31 1H217C233 1 234 46 248 46" vectorEffect="non-scaling-stroke" />
              </svg>
              <span className="relative">{project.tab}</span>
            </div>

            <div className="folder-body pointer-events-auto">
              <div ref={paperRef}>
                <motion.div
                  variants={{ rest: { y: 0 }, hover: { y: active ? -8 : 0 } }}
                  transition={{ ...spring, stiffness: 300 }}
                  className="paper"
                >
                  <div className="paper-frame">
                    <div className="visual" style={{ background: image?.tint }}>
                      {image ? (
                        // eslint-disable-next-line @next/next/no-img-element -- already sized and compressed
                        <img src={image.src} alt={image.alt} style={{ objectPosition: image.position }} />
                      ) : (
                        visual && <Visual name={visual} />
                      )}
                    </div>
                    <div className="notes">
                      <div className="border-[1.5px] border-ink">
                        <h3 id={`f-${project.id}`} className="title">
                          {project.title}
                        </h3>
                        <p className="px-3 py-1.5">{project.kind}</p>
                      </div>
                      <p className="line">{project.line}</p>
                      {project.proof && <p className="proof">{project.proof}</p>}
                      {visual === "blank" && (
                        <a href="#call" inert={!active} className="btn mt-auto px-6 py-3 text-center font-semibold">
                          Book a call
                        </a>
                      )}
                    </div>
                  </div>
                </motion.div>
              </div>
            </div>
          </motion.div>
        </motion.article>
      </div>
    </div>
  );
}
