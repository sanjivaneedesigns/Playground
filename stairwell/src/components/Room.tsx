"use client";

import { useState } from "react";
import { rooms, services, steps, type Room as Id } from "@/content/site";
import { hrefFor } from "@/lib/places";
import { sound } from "@/lib/sound";
import type { Go } from "./World";

/** The plain rooms behind the other doors, and the booking page. */
export default function Room({ id, go }: { id: Exclude<Id, "work">; go: Go }) {
  return (
    <div className="room">
      <h1 tabIndex={-1} className="display text-[clamp(72px,10vw,144px)] leading-[.9] text-red">{rooms[id].title}</h1>
      <p className="mt-3 max-w-[30em] text-[20px] md:text-[27px]">{rooms[id].lede}</p>
      {id === "services" && <Rows rows={services} />}
      {id === "about" && (
        <>
          <Rows rows={steps} />
          <blockquote className="mt-14 max-w-[26em] text-[22px] leading-snug md:text-[30px]">
            “The entire experience has been seamless, collaborative, and stress-free.”
            <footer className="mt-3 text-[17px]">Jyoti Irani, Founder, Grace by Design</footer>
          </blockquote>
        </>
      )}
      {id === "playground" && <p className="mt-10 border-t-2 border-ink pt-5 text-[18px]">The first experiment is still on the bench.</p>}
      {id === "call" ? (
        <Form />
      ) : (
        <div className="mt-12 flex flex-wrap gap-3">
          <a href={hrefFor("stairs")} onClick={go("stairs")} className="btn btn-ink">Back to the stairs</a>
          {id !== "playground" && <a href={hrefFor("call")} onClick={go("call")} className="btn">Book a call</a>}
        </div>
      )}
    </div>
  );
}

function Rows({ rows }: { rows: { title: string; text: string }[] }) {
  return (
    <ul className="mt-10 border-b-2 border-ink">
      {rows.map((r) => (
        <li key={r.title} className="grid gap-x-8 gap-y-1 border-t-2 border-ink py-5 md:grid-cols-2">
          <h2 className="display text-[34px] leading-none md:text-[42px]">{r.title}</h2>
          <p className="text-[18px] md:text-[20px]">{r.text}</p>
        </li>
      ))}
    </ul>
  );
}

function Form() {
  const [sent, setSent] = useState(false);
  return (
    <form
      className="mt-10 max-w-[600px]"
      onSubmit={(e) => {
        e.preventDefault();
        // TODO: connect to a calendar or inbox before launch.
        setSent(true);
        sound.tick();
      }}
    >
      <label htmlFor="site" className="mb-2 block font-semibold">Your current site</label>
      <div className="flex flex-col gap-3 md:flex-row md:gap-0">
        <input id="site" name="site" autoComplete="url" placeholder="yoursite.com" className="min-h-[54px] min-w-0 flex-1 border-2 border-ink bg-white px-4 text-[18px] placeholder:text-ink/60" />
        <button type="submit" className="btn min-h-[54px]">Book a call</button>
      </div>
      <p aria-live="polite" className="mt-3 min-h-[1.5em]">{sent && "This is a preview, so nothing was sent."}</p>
    </form>
  );
}
