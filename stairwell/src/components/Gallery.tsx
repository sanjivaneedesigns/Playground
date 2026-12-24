import { projects, rooms } from "@/content/site";
import { hrefFor } from "@/lib/places";
import type { Go } from "./World";

const stops = () => [...document.querySelectorAll<HTMLElement>("[data-stop]")];

/** Where the visitor stands: whole numbers are stops, `creep` is how long they have rested at one. */
export function readScroll() {
  const view = innerHeight;
  const y = Math.max(0, scrollY);
  let t = 0;
  let creep = 0;
  stops().forEach((el, i, all) => {
    const top = el.offsetTop;
    if (y < top && i) return;
    const rest = Math.max(1, el.offsetHeight - view);
    const past = y - top;
    creep = Math.min(1, Math.max(0, past / rest));
    t = i + (i < all.length - 1 ? Math.min(1, Math.max(0, (past - rest) / view)) : 0);
  });
  return { t, creep };
}

export const stopTop = (n: number) => {
  const el = stops()[n];
  return el ? el.offsetTop + Math.max(0, el.offsetHeight - innerHeight) * 0.3 : 0;
};

/** Work. The labels are ordinary page content; the frames they describe hang in the canvas behind. */
export default function Gallery({ go, stop, resting, walkTo }: { go: Go; stop: number; resting: boolean; walkTo: (stop: number) => void }) {
  return (
    <>
      <section data-stop className="stop h-[150svh]">
        <div className="stop-view">
          <div className="gallery-title">
            <h1 tabIndex={-1} className="display">{rooms.work.title}</h1>
            <p>{rooms.work.lede}</p>
            <p className="mt-5 font-semibold">Scroll to walk through</p>
          </div>
        </div>
      </section>
      {projects.map((p, i) => (
        <section key={p.id} data-stop data-near={resting && stop === i + 1 ? true : undefined} className="stop h-[185svh]">
          <div className="stop-view">
            <article className={`label ${i % 2 ? "label-left" : ""}`}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={p.image.src} alt={p.image.alt} className="flat-only" />
              <h2 className="display text-[40px] leading-[.95] md:text-[60px]">{p.title}</h2>
              <p className="font-semibold">{p.kind}</p>
              <p className="mt-2.5 md:mt-4 md:text-[19px]">{p.line}</p>
              {p.quote && (
                <blockquote className="mt-3 border-t-2 border-ink pt-3 md:mt-5 md:pt-4">
                  “{p.quote.text}”<footer className="mt-1 text-[15px]">{p.quote.by}</footer>
                </blockquote>
              )}
              {p.proof && <p className="mt-3 border-t-2 border-ink pt-3 md:mt-5 md:pt-4">{p.proof}</p>}
              {p.link && (
                <a href={p.link} target="_blank" rel="noreferrer" className="visit">
                  Visit the site
                </a>
              )}
            </article>
          </div>
        </section>
      ))}
      <section data-stop data-near={resting && stop === projects.length + 1 ? true : undefined} className="stop h-[125svh]">
        <div className="stop-view">
          <div className="label">
            <h2 className="display text-[40px] leading-[.95] md:text-[60px]">This spot is open</h2>
            <p className="mt-2.5 md:mt-4 md:text-[19px]">Your site could hang here next.</p>
            <div className="mt-4 flex flex-wrap gap-3 md:mt-6">
              <a href={hrefFor("call")} onClick={go("call")} className="btn">Book a call</a>
              <a href={hrefFor("stairs")} onClick={go("stairs")} className="btn btn-ink">Back to the stairs</a>
            </div>
          </div>
        </div>
      </section>
      <nav aria-label="Projects" className="index">
        {projects.map((p, i) => (
          <button key={p.id} type="button" onClick={() => walkTo(i + 1)} aria-current={stop === i + 1 ? "true" : undefined}>
            {p.title}
          </button>
        ))}
      </nav>
    </>
  );
}
