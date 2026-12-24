/* eslint-disable @next/next/no-img-element -- the shared preview is a static export with relative paths */
import { more, projects } from "@/content/site";
import Words from "./Words";

export default function Work() {
  return (
    <section id="work" className="border-t-2 border-ink bg-desk">
      <div className="wrap pb-[clamp(56px,5vw,72px)] pt-[clamp(120px,11vw,160px)]">
        <h2 data-perch="work" className="big mb-[clamp(32px,3vw,44px)]">
          <Words>Every one landed on its feet.</Words>
        </h2>
        <div className="flex flex-col gap-[clamp(48px,4vw,56px)] max-md:gap-[92px]">
          {projects.map((p, i) => (
            <article key={p.id} className={`flex flex-col gap-x-[72px] gap-y-[84px] md:items-end ${i % 2 ? "md:flex-row-reverse" : "md:flex-row"}`}>
              <div data-perch={`${p.id}-top`} className="w-full min-w-0 border-2 border-ink md:flex-1">
                <img src={p.image.src} alt={p.image.alt} className="block aspect-[16/10] w-full object-cover object-top" />
              </div>
              <div className="md:w-[270px] md:flex-none">
                <h3 className="text-[clamp(32px,2.8vw,40px)] leading-[1.1] tracking-[-.03em]">
                  <span data-perch={`${p.id}-title`}>
                    <Words>{p.title}</Words>
                  </span>
                </h3>
                <p className="mt-3">{p.line}</p>
              </div>
            </article>
          ))}
        </div>
        <ul data-perch="more" className="mt-[clamp(120px,11vw,150px)] grid md:grid-cols-3">
          {more.map((m, i) => (
            <li key={m.title} data-perch={i ? `more-${i + 1}` : undefined} className="border-t-2 border-ink pb-9 pr-[104px] pt-5 md:pr-8 leading-[1.4]">
              <h3>{m.title}</h3>
              <p>{m.line}</p>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
