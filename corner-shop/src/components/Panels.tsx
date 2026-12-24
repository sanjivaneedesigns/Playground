"use client";

import { useState, type Ref } from "react";
import { projects, services, steps } from "@/content/site";
import { sound } from "@/lib/sound";

/** The words in the shop. They are ordinary HTML that the scene pins to the walls. */

export function Labels({ refs }: { refs: Ref<HTMLElement>[] }) {
  return projects.map((p, i) => (
    <article key={p.id} ref={refs[i]} className="panel label" id={i === 0 ? "work" : undefined}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={p.image.src} alt={p.image.alt} loading="lazy" className="flat-only" />
      <h3 className="font-display text-[27px] leading-[1.08] md:text-[36px]">{p.title}</h3>
      <p className="mt-1 text-[15px] font-bold">{p.kind}</p>
      <p className="mt-2 leading-normal md:mt-3.5 md:text-[18px]">{p.line}</p>
      {p.quote && (
        <blockquote className="mt-3 border-t-2 border-ink pt-3 md:mt-5 md:pt-4 md:text-[18px]">
          “{p.quote.text}”<footer className="mt-1 text-[15px]">{p.quote.by}</footer>
        </blockquote>
      )}
      {p.proof && <p className="mt-3 border-t-2 border-ink pt-2.5 text-[15px] text-balance md:mt-5 md:pt-3">{p.proof}</p>}
    </article>
  ));
}

export function Menu({ ref }: { ref: Ref<HTMLElement> }) {
  return (
    <section ref={ref} id="services" className="panel menu">
      <h2 className="text-center font-display text-[28px] leading-none md:text-[42px]">The menu</h2>
      <ul className="mt-3 grid md:mt-6 md:grid-cols-3 md:gap-x-9">
        {services.map((s) => (
          <li key={s.title} className="border-t-2 border-paper py-2.5 md:pb-0 md:pt-4">
            <h3 className="font-display text-[21px] leading-[1.15] md:text-[27px]">{s.title}</h3>
            <p className="mt-0.5 text-[15px] font-bold leading-snug text-balance md:mt-2 md:text-[17px]">{s.who}</p>
            <p className="mt-1 hidden text-[17px] leading-snug md:block">{s.includes}</p>
          </li>
        ))}
      </ul>
      <p className="border-t-2 border-paper pt-2.5 text-center text-[15px] md:mt-6 md:pt-4 md:text-[17px]">
        One fixed quote after the first call.
      </p>
    </section>
  );
}

export function Receipt({ ref }: { ref: Ref<HTMLElement> }) {
  return (
    <section ref={ref} id="about" className="panel receipt">
      <div className="slip">
        <h2 className="font-display text-[29px] leading-[1.05]">One person behind the counter</h2>
        <p className="mt-2.5 text-[15px] leading-snug">Nothing gets lost between a strategist, a designer and a developer.</p>
        <ol className="mt-3 border-t-2 border-dashed border-ink">
          {steps.map((s) => (
            <li key={s.title} className="flex items-baseline justify-between gap-3 border-b border-dashed border-ink py-[7px]">
              <span className="font-display text-[19px]">{s.title}</span>
              <span className="text-right text-[14px] leading-tight">{s.text}</span>
            </li>
          ))}
        </ol>
        <p className="flex justify-between pt-3 font-bold">
          <span>Handled by</span>
          <span>Sanjivanee</span>
        </p>
      </div>
    </section>
  );
}

export function Seat({ ref }: { ref: Ref<HTMLElement> }) {
  const [sent, setSent] = useState(false);
  return (
    <section ref={ref} id="call" className="panel seat">
      <h2 className="font-display text-[46px] leading-none md:text-[76px]">Pull up a chair.</h2>
      <p className="mx-auto mt-3 max-w-[34ch] md:mt-4 md:text-[19px]">Send me your current site. I&apos;ll look at it before we talk.</p>
      <form
        className="mx-auto mt-4 flex flex-col gap-2.5 md:mt-6 md:w-[430px] md:flex-row md:gap-0"
        onSubmit={(e) => {
          e.preventDefault();
          // TODO: connect to a calendar or inbox before launch.
          setSent(true);
          sound.tick();
        }}
      >
        <label htmlFor="site" className="sr-only">Your current site</label>
        <input id="site" name="site" autoComplete="url" placeholder="yoursite.com" className="min-h-[52px] min-w-0 flex-1 border-2 border-ink bg-paper px-4 placeholder:text-ink/70" />
        <button type="submit" className="btn min-h-[52px] cursor-pointer px-7 font-bold">Book a call</button>
      </form>
      <p aria-live="polite" className="mt-2 min-h-[1.5em] text-[15px]">{sent && "This is a preview, so nothing was sent."}</p>
    </section>
  );
}
