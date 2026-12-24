"use client";

import { useRef, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useGSAP } from "@gsap/react";
import { projects } from "@/content/site";
import { clamp, drawerShape, folderPose, measure, readScroll, sceneHeight, smooth, type Metrics } from "@/lib/geometry";
import { scrollToHash } from "@/lib/scroll";
import { sound } from "@/lib/sound";
import Folder from "./Folder";

gsap.registerPlugin(useGSAP, ScrollTrigger);

const count = projects.length;

export default function DrawerScene() {
  const section = useRef<HTMLElement>(null);
  const stage = useRef<HTMLDivElement>(null);
  const hero = useRef<HTMLDivElement>(null);
  const files = useRef<HTMLDivElement>(null);
  const face = useRef<HTMLDivElement>(null);
  const handle = useRef<SVGSVGElement>(null);
  const lipPath = useRef<SVGPathElement>(null);
  const panelPath = useRef<SVGPathElement>(null);
  const insidePath = useRef<SVGPathElement>(null);
  const poses = useRef<(HTMLDivElement | null)[]>([]);
  const tilts = useRef<(HTMLDivElement | null)[]>([]);
  const papers = useRef<(HTMLDivElement | null)[]>([]);
  const [active, setActive] = useState(-1);

  useGSAP(
    () => {
      const el = stage.current!;
      const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
      let m: Metrics;
      let goal = { q: 0, p: 0 };
      const now = { q: 0, p: 0, x: 0 };
      const intro = { t: calm ? 1 : 0 };
      let pointer = 0;
      let shown = -1;
      let seated = false;
      let dirty = true;

      const draw = () => {
        const { q, p } = now;
        const shape = drawerShape(m, q);
        const enter = (1 - smooth(intro.t)) * 70;
        for (let i = 0; i < count; i++) {
          const pose = folderPose(i, m, q, p);
          // On load the tabs pop up out of the drawer one after another.
          const pop = 1 - smooth(intro.t * 1.9 - 0.4 - (0.5 * (count - 1 - i)) / count);
          const x = now.x * (i - p) * 2.6;
          poses.current[i]!.style.transform =
            `translate3d(calc(-50% + ${x.toFixed(2)}px), ${(pose.y + pop * 190 + enter).toFixed(2)}px, 0) scale(${pose.scale.toFixed(4)})`;
          tilts.current[i]!.style.transform = pose.tilt ? `perspective(1500px) rotateX(${pose.tilt.toFixed(2)}deg)` : "none";
          papers.current[i]!.style.transform = `translate3d(0, ${pose.paper.toFixed(2)}px, 0)`;
        }
        const drift = -now.x * 5;
        files.current!.style.clipPath = `inset(0 0 ${(m.height - shape.lip - enter).toFixed(1)}px 0)`;
        lipPath.current!.setAttribute("d", shape.lipPath);
        panelPath.current!.setAttribute("d", shape.panelPath);
        insidePath.current!.setAttribute("d", shape.insidePath);
        for (const path of [lipPath, panelPath, insidePath])
          path.current!.setAttribute("transform", `translate(${path === insidePath ? 0 : drift} ${enter})`);
        face.current!.style.transform = `translate3d(${drift}px, ${shape.lip + 12 + enter}px, 0)`;
        face.current!.style.height = `${shape.panel - 12}px`;
        handle.current!.style.display = shape.panel < 118 ? "none" : "";
        hero.current!.style.transform = `translate3d(0, ${-q * m.height * 0.42}px, 0)`;
        hero.current!.style.opacity = String(1 - clamp(q * 1.7 - 0.25));
        hero.current!.inert = q > 0.6;
      };

      const layout = () => {
        const h = hero.current!;
        const header = innerWidth < 768 ? 60 : 72;
        m = measure(el.clientWidth, el.clientHeight, h.offsetTop + h.offsetHeight, header, count);
        el.style.setProperty("--folder-w", `${m.folderWidth}px`);
        el.style.setProperty("--folder-h", `${m.height}px`);
        el.style.setProperty("--tab-h", `${m.tabHeight}px`);
        el.style.setProperty("--paper-h", `${m.paperHeight}px`);
        dirty = true;
      };

      const trigger = ScrollTrigger.create({
        trigger: section.current,
        start: "top top",
        end: "bottom bottom",
        onRefresh: (self) => read(self.scroll()),
        onUpdate: (self) => read(self.scroll()),
      });
      function read(y: number) {
        goal = readScroll(y - (section.current?.offsetTop ?? 0), el.clientHeight, count);
        if (calm) goal = { q: goal.q > 0.35 ? 1 : 0, p: Math.round(goal.p) };
      }

      const tick = (_time: number, ms: number) => {
        const ease = calm ? 1 : 1 - Math.exp(-ms / 95);
        const before = now.q;
        const dq = goal.q - now.q;
        const dp = goal.p - now.p;
        const dx = pointer - now.x;
        if (!dirty && Math.abs(dq) < 1e-4 && Math.abs(dp) < 1e-4 && Math.abs(dx) < 1e-3) {
          sound.drawer(0);
          return;
        }
        now.q += Math.abs(dq) < 1e-4 ? dq : dq * ease;
        now.p += Math.abs(dp) < 1e-4 ? dp : dp * ease;
        now.x += dx * ease * 0.6;
        dirty = false;
        draw();

        sound.drawer(calm ? 0 : (Math.abs(now.q - before) / Math.max(ms, 8)) * 900);
        const open = now.q > 0.97;
        const shut = now.q < 0.02;
        if ((open && !seated) || (shut && seated)) {
          sound.clunk();
          seated = open;
        }
        const next = now.q > 0.72 ? Math.round(now.p) : -1;
        if (next !== shown) {
          if (shown >= 0 && next >= 0) sound.flip(next > shown ? 0.15 : -0.15);
          shown = next;
          setActive(next);
        }
      };

      const onPointer = (e: PointerEvent) => {
        if (e.pointerType === "mouse") pointer = (e.clientX / innerWidth) * 2 - 1;
      };

      layout();
      read(trigger.scroll());
      // Arriving mid-page (a reload or a deep link) should not replay the opening.
      now.q = goal.q;
      now.p = goal.p;
      seated = goal.q > 0.97;
      if (goal.q > 0.05) intro.t = 1;
      draw();
      el.dataset.ready = "true";

      gsap.to(intro, { t: 1, duration: 1.5, delay: 0.25, ease: "none", onUpdate: () => void (dirty = true) });
      gsap.ticker.add(tick);
      if (!calm) addEventListener("pointermove", onPointer, { passive: true });
      const observer = new ResizeObserver(layout);
      observer.observe(el);
      observer.observe(hero.current!);

      return () => {
        gsap.ticker.remove(tick);
        removeEventListener("pointermove", onPointer);
        observer.disconnect();
        sound.drawer(0);
      };
    },
    { scope: section },
  );

  const label = active < 0 ? "Work" : `Now open: ${projects[active].tab}`;

  return (
    <section
      ref={section}
      id="top"
      aria-label="Introduction and work"
      className="relative"
      style={{ height: `${sceneHeight(count) * 100}svh` }}
    >
      <div ref={stage} className="stage sticky top-0 h-svh overflow-hidden">
        <div ref={hero} className="hero absolute inset-x-0 top-[60px] mx-auto max-w-[1128px] px-[18px] pt-5 md:top-[72px] md:px-6 md:pt-[min(4svh,40px)]">
          <h1 className="text-[min(9.2vw,40px)] font-medium leading-[1.18] md:text-[clamp(40px,min(5vw,9.2svh),86px)] tracking-[-.045em]">
            <span className="rise">I create websites</span>
            <span className="rise [animation-delay:.09s]">
              that <span className="inv">help you <br className="md:hidden" />win clients.</span>
            </span>
          </h1>
          <div className="mt-4 flex flex-wrap items-center gap-x-14 gap-y-4 md:mt-7">
            <p className="max-w-[520px] flex-[1_1_300px] text-base md:text-lg">
              Easy to find on search and AI, memorable for visitors. I handle it all:{" "}
              <span className="whitespace-nowrap max-md:text-[15px]">Copy → Design → Build → Launch</span>
            </p>
            <div className="flex items-center gap-6">
              <a href="#call" className="btn px-6 py-3 font-semibold max-md:px-4">
                Book a call
              </a>
              <button
                type="button"
                className="cursor-pointer py-2.5 font-semibold underline underline-offset-4 hover:decoration-2"
                onClick={() => {
                  sound.set(true);
                  scrollToHash("#work", 1.7);
                }}
              >
                Open the drawer
              </button>
            </div>
          </div>
        </div>

        <h2 className="sr-only">Work</h2>
        <svg aria-hidden className="pointer-events-none absolute inset-0 h-full w-full">
          <path ref={insidePath} fill="#111" />
        </svg>
        <div ref={files} className="pointer-events-none absolute inset-0">
          {projects.map((project, i) => (
            <Folder
              key={project.id}
              project={project}
              index={i}
              count={count}
              active={i === active}
              poseRef={(el) => void (poses.current[i] = el)}
              tiltRef={(el) => void (tilts.current[i] = el)}
              paperRef={(el) => void (papers.current[i] = el)}
            />
          ))}
        </div>
        <svg aria-hidden className="pointer-events-none absolute inset-0 h-full w-full">
          <g fill="#fbfbf8" stroke="#111" strokeWidth="1.5" strokeLinejoin="round">
            <path ref={panelPath} />
            <path ref={lipPath} />
          </g>
        </svg>
        <div ref={face} className="pointer-events-none absolute inset-x-0 top-0 flex flex-col items-center justify-center gap-[clamp(8px,1.6svh,18px)]">
          <div className="grid h-[36px] min-w-[210px] place-items-center overflow-hidden border-[1.5px] border-ink bg-paper px-5 font-semibold">
            <AnimatePresence mode="popLayout" initial={false}>
              <motion.span
                key={label}
                initial={{ y: 30 }}
                animate={{ y: 0 }}
                exit={{ y: -30 }}
                transition={{ type: "spring", stiffness: 480, damping: 36 }}
                className="block whitespace-nowrap"
              >
                {label}
              </motion.span>
            </AnimatePresence>
          </div>
          <svg ref={handle} aria-hidden width="190" height="42" viewBox="0 0 240 53" fill="#fbfbf8" stroke="#111" strokeWidth="1.9" className="shrink-0">
            <rect x="2" y="2" width="236" height="49" rx="24.5" />
            <rect x="24" y="13" width="192" height="27" rx="13.5" />
            <circle cx="13" cy="26.5" r="2.5" fill="#111" />
            <circle cx="227" cy="26.5" r="2.5" fill="#111" />
          </svg>
        </div>
      </div>
    </section>
  );
}
