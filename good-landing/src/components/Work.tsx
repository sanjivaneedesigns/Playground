import { more, projects } from "@/content/site";
import Art from "./Art";
import Shot from "./Shot";
import Words from "./Words";

export default function Work() {
  return (
    <section id="work" className="border-t-2 border-ink bg-paper">
      <div className="wrap pb-[clamp(72px,7vw,100px)] pt-[clamp(120px,11vw,160px)]">
        <h2 data-perch="work" className="big mb-[clamp(56px,6vw,88px)]">
          <Words mark={[2, 3, 4, 5]}>Every one landed on its feet.</Words>
        </h2>
        <div className="flex flex-col gap-14">
          {projects.map((p, i) => (
            <article
              key={p.id}
              className={`lift flex flex-col gap-x-12 gap-y-[92px] rounded-[32px] px-4 pb-9 pt-[104px] md:items-end md:px-12 md:pb-12 md:pt-[132px] ${p.color} ${i % 2 ? "md:flex-row-reverse" : "md:flex-row"}`}
            >
              <div data-perch={`${p.id}-top`} className="lift w-full min-w-0 bg-paper md:flex-1">
                <Shot src={p.image.src} alt={p.image.alt} url={p.url} />
              </div>
              <div className="md:w-[290px] md:flex-none">
                <h3 className="text-[clamp(32px,2.9vw,42px)] leading-[1.1] tracking-[-.02em]">
                  <span data-perch={`${p.id}-title`}>
                    <Words>{p.title}</Words>
                  </span>
                </h3>
                <p className="mt-3">{p.line}</p>
                <ul className="mt-5 flex flex-wrap gap-2" aria-label="What I did">
                  {p.did.map((d) => (
                    <li key={d} className="chip">{d}</li>
                  ))}
                </ul>
              </div>
            </article>
          ))}
        </div>
        <ul data-perch="more" className="mt-[clamp(120px,11vw,150px)] grid gap-x-8 gap-y-[96px] md:grid-cols-3">
          {more.map((m, i) => (
            <li key={m.title} data-perch={i ? `more-${i + 1}` : undefined} className="border-t-2 border-ink">
              <div className={`tile lift mt-4 flex h-[calc(100%-16px)] flex-col rounded-[24px] p-5 transition-transform duration-200 hover:-translate-y-1.5 ${m.color}`}>
                <Art name={m.art} />
                <h3 className="mt-4 text-[24px] leading-[1.15]">{m.title}</h3>
                <p className="mt-1 text-[16px] leading-[1.4]">{m.line}</p>
              </div>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
