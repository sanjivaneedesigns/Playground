"use client";

import { services } from "@/content/site";
import { sound } from "@/lib/sound";

export default function Services() {
  return (
    <section id="services" className="mx-auto max-w-[1128px] px-[18px] pt-[clamp(72px,9vw,128px)] md:px-6">
      <h2 className="mb-7 text-[clamp(28px,3.6vw,48px)] font-medium leading-[1.15] tracking-[-.04em]">
        Three ways to get a website
      </h2>
      <ul className="border-x-[1.5px] border-t-[1.5px] border-ink">
        {services.map((s) => (
          <li
            key={s.title}
            onPointerEnter={(e) => e.pointerType === "mouse" && sound.rustle()}
            className="service grid border-b-[1.5px] border-ink md:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]"
          >
            <div className="service-head p-5">
              <h3 className="mb-1.5 text-[22px] font-semibold leading-tight tracking-[-.03em]">{s.title}</h3>
              <p className="text-[15px]">{s.who}</p>
            </div>
            <p className="self-center p-5 md:pl-8">{s.includes}</p>
          </li>
        ))}
      </ul>
      <p className="mt-[18px]">You get one fixed quote after the first call.</p>
    </section>
  );
}
