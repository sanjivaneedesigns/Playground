"use client";

import { useRef } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useGSAP } from "@gsap/react";
import { steps } from "@/content/site";
import { sound } from "@/lib/sound";

gsap.registerPlugin(useGSAP, ScrollTrigger);

export default function About() {
  const root = useRef<HTMLElement>(null);

  useGSAP(
    () => {
      const mm = gsap.matchMedia();
      mm.add("(prefers-reduced-motion: no-preference)", () => {
        const cards = gsap.utils.toArray<HTMLElement>(".step");
        const first = cards[0];
        // Five index cards start as one pile and get dealt out.
        gsap.from(cards, {
          x: (_i, el: HTMLElement) => first.offsetLeft - el.offsetLeft,
          y: (i, el: HTMLElement) => first.offsetTop - el.offsetTop - i * 3,
          rotate: (i) => (i % 2 ? 2.5 : -2) * (i ? 1 : 0),
          duration: 0.75,
          ease: "power3.out",
          stagger: { each: 0.09, onStart: () => sound.rustle() },
          scrollTrigger: { trigger: ".steps", start: "top 78%", invalidateOnRefresh: true },
        });
      });
    },
    { scope: root },
  );

  return (
    <section ref={root} id="about" className="mx-auto max-w-[1128px] px-[18px] pt-[clamp(72px,9vw,128px)] md:px-6">
      <h2 className="mb-7 max-w-[27ch] text-[clamp(28px,3.6vw,48px)] font-medium leading-[1.15] tracking-[-.04em]">
        One senior designer, from positioning to launch.
      </h2>
      <ol className="steps relative grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
        {steps.map((s, i) => (
          <li key={s.title} className="step relative border-[1.5px] border-ink bg-paper p-[18px] pb-6" style={{ zIndex: steps.length - i }}>
            <h3 className="mb-3 border-b-[1.5px] border-ink pb-2 text-xl font-bold">{s.title}</h3>
            <p className="text-[15px]">{s.text}</p>
          </li>
        ))}
      </ol>
      <figure className="mt-6 border-[1.5px] border-ink p-[clamp(20px,3.4vw,44px)]">
        <blockquote className="max-w-[34ch] text-[clamp(20px,2.7vw,34px)] font-medium leading-[1.35] tracking-[-.03em]">
          “The entire experience has been seamless, collaborative, and stress-free.”
        </blockquote>
        <figcaption className="mt-8 border-t-[1.5px] border-dotted border-ink pt-3">
          Jyoti Irani, Founder, Grace by Design
        </figcaption>
      </figure>
    </section>
  );
}
