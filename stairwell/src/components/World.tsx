"use client";

import { useCallback, useEffect, useRef, useState, type MouseEvent } from "react";
import Lenis from "lenis";
import { rooms, type Door, type Place } from "@/content/site";
import { hrefFor, placeInUrl } from "@/lib/places";
import { sound } from "@/lib/sound";
import { createEngine, type DoorBox, type Engine } from "@/scene/engine";
import Gallery, { readScroll, stopTop } from "./Gallery";
import Header from "./Header";
import Room from "./Room";
import StairsPage from "./Stairs";

const wait = (ms: number) => new Promise((done) => setTimeout(done, ms));
const isDoor = (p: Place): p is Door => p !== "stairs" && p !== "call";

export type Go = (place: Place) => (e: MouseEvent) => void;

/** One canvas and one page at a time. Going through a door swaps the page while the camera is inside it. */
export default function World({ start }: { start: Place }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const area = useRef<HTMLDivElement>(null);
  const engine = useRef<Engine | null>(null);
  const lenis = useRef<Lenis | null>(null);
  const placeNow = useRef(start);
  const busy = useRef(false);
  const [place, setPlace] = useState(start);
  const [moving, setMoving] = useState(false);
  const [covered, setCovered] = useState(false);
  const [boxes, setBoxes] = useState<Record<Door, DoorBox> | null>(null);
  const [flat, setFlat] = useState(false);
  const [stop, setStop] = useState(0);
  const [resting, setResting] = useState(true);
  const stopNow = useRef(0);

  const onScroll = useCallback(() => {
    if (placeNow.current !== "work" || busy.current) return;
    const { t, creep } = readScroll();
    engine.current?.scroll(t, creep);
    const near = Math.round(t);
    setResting(Math.abs(t - near) < 0.3);
    if (near !== stopNow.current) {
      stopNow.current = near;
      setStop(near);
      if (near) sound.arrive(near - 1);
    }
  }, []);

  const walkTo = useCallback((to: number) => {
    const top = stopTop(to);
    if (lenis.current) lenis.current.scrollTo(top, { duration: 1.8 });
    else window.scrollTo({ top });
  }, []);

  const show = useCallback((next: Place) => {
    placeNow.current = next;
    setPlace(next);
    stopNow.current = 0;
    setStop(0);
    engine.current?.scroll(0, 0);
    if (lenis.current) lenis.current.scrollTo(0, { immediate: true, force: true });
    window.scrollTo(0, 0);
    document.title = next === "stairs" ? "Sanjivanee Designs: websites that help you win clients" : `${rooms[next].title} | Sanjivanee Designs`;
  }, []);

  const travel = useCallback(
    async (next: Place, push = true) => {
      const from = placeNow.current;
      if (busy.current) return;
      if (next === from) return void (lenis.current ? lenis.current.scrollTo(0) : window.scrollTo({ top: 0 }));
      if (push) history.pushState(null, "", hrefFor(next));
      const e = engine.current;
      busy.current = true;
      lenis.current?.stop();
      setMoving(true);
      if (e && from === "stairs" && isDoor(next)) {
        sound.sky(next === "work");
        await e.enter(next);
        show(next);
      } else if (e && isDoor(from) && next === "stairs") {
        await wait(260);
        const leaving = e.leave(from);
        placeNow.current = "stairs";
        sound.sky(false);
        // The page is swapped once the camera has turned away from it.
        setPlace("stairs");
        await leaving;
        show("stairs");
      } else {
        setCovered(true);
        await wait(320);
        sound.sky(next === "work");
        e?.jump(next);
        show(next);
        await wait(80);
        setCovered(false);
      }
      setMoving(false);
      busy.current = false;
      lenis.current?.start();
      requestAnimationFrame(() => document.querySelector<HTMLElement>("h1")?.focus({ preventScroll: true }));
      // Back or forward may have been pressed on the way.
      if (placeInUrl() !== next) queueMicrotask(() => window.dispatchEvent(new PopStateEvent("popstate")));
    },
    [show],
  );

  useEffect(() => {
    const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
    let made: Engine | null = null;
    try {
      made = createEngine({
        canvas: canvas.current!,
        still,
        measure: () => {
          const r = area.current!.getBoundingClientRect();
          const narrow = innerWidth < 900 && innerWidth < innerHeight * 1.05;
          return { area: { left: r.left, top: r.top, width: r.width, height: r.height }, narrow };
        },
        onDoors: setBoxes,
        // Straight to the page, since this can run on every frame.
        onTurn: (now) => {
          for (const el of document.querySelectorAll<HTMLElement>("[data-door]")) {
            const box = now[el.dataset.door as Door];
            for (const side of ["left", "top", "width", "height"] as const) el.style[side] = `${box[side]}px`;
            (el.firstElementChild as HTMLElement).style.transform = `${box.label} translate(-50%, -100%)`;
          }
        },
        onPick: walkTo,
      });
    } catch {
      // No WebGL: every page still works as plain HTML.
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setFlat(true);
    }
    engine.current = made;
    const here = placeInUrl();
    made?.jump(here);
    sound.sky(here === "work");
    if (here !== placeNow.current) show(here);
    if (!still) lenis.current = new Lenis({ autoRaf: true, lerp: 0.09 });

    const onResize = () => (made?.resize(), onScroll());
    const onPop = () => void travel(placeInUrl(), false);
    const onHide = () => sound.pause(document.hidden);
    const wake = () => sound.wasOn() && sound.set(true);
    window.addEventListener("resize", onResize);
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("popstate", onPop);
    document.addEventListener("visibilitychange", onHide);
    window.addEventListener("click", wake, { once: true });
    void document.fonts.ready.then(onResize);
    onScroll();
    return () => {
      window.removeEventListener("resize", onResize);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("popstate", onPop);
      document.removeEventListener("visibilitychange", onHide);
      window.removeEventListener("click", wake);
      lenis.current?.destroy();
      lenis.current = null;
      made?.dispose();
      engine.current = null;
    };
  }, [onScroll, show, travel, walkTo]);

  const go: Go = (next) => (e) => {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.button) return;
    e.preventDefault();
    void travel(next);
  };

  return (
    <div data-place={place} data-moving={moving || undefined} data-flat={flat || undefined} className="world">
      <canvas ref={canvas} aria-hidden className="fixed inset-0 h-lvh w-full" />
      <div ref={area} aria-hidden className="stairs-area" />
      <Header place={place} go={go} />
      <main key={place} className="page">
        {place === "stairs" && <StairsPage go={go} boxes={boxes} onHover={(d) => engine.current?.hover(d)} />}
        {place === "work" && <Gallery go={go} stop={stop} resting={resting} walkTo={walkTo} />}
        {place !== "stairs" && place !== "work" && <Room id={place} go={go} />}
      </main>
      <div aria-hidden className="cover" data-on={covered || undefined} />
    </div>
  );
}
