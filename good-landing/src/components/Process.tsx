import { steps } from "@/content/site";
import Words from "./Words";

const line = { fill: "none", stroke: "#14130f", strokeWidth: 3, strokeLinecap: "round", strokeLinejoin: "round" } as const;

/** One drawing per step, in order. */
const doodles = [
  <g key="0"><circle cx="34" cy="34" r="20" {...line} fill="#f4efe2" /><path d="M49 49L68 68M26 30Q28 24 35 23" {...line} strokeWidth="5" /></g>,
  <g key="1"><path d="M14 62L20 46L56 10L68 22L32 58Z" {...line} fill="#f5c04e" /><path d="M48 18L60 30M14 70Q34 64 44 70T70 68" {...line} /></g>,
  <g key="2"><path d="M8 14H70V64H8Z" {...line} fill="#f4efe2" /><path d="M8 26H70M16 36H36V54H16ZM44 38H62M44 48H56" {...line} /></g>,
  <g key="3"><path d="M10 44H36V70H10ZM40 44H66V70H40Z" {...line} fill="#ee6c45" /><path d="M25 16H51V40H25Z" {...line} fill="#b9d6e4" /></g>,
  <g key="4"><path d="M8 36L72 10L52 68L36 48Z" {...line} fill="#f4efe2" /><path d="M36 48L72 10M8 66L22 56M16 72L28 66" {...line} /></g>,
];
const colors = ["bg-sky", "bg-paper", "bg-blush", "bg-sage", "bg-paper"];

export default function Process() {
  return (
    <section aria-label="Process" className="border-t-2 border-ink bg-marigold">
      <div className="wrap py-[clamp(72px,7vw,110px)]">
        <h2 data-perch="process" className="big mb-[clamp(116px,11vw,160px)]">
          <Words>First sniff to long nap.</Words>
        </h2>
        {/* A washing line: the cat walks along it, the steps hang from it. */}
        <ol data-perch="steps" className="grid gap-y-[92px] md:grid-cols-5">
          {steps.map((s, i) => (
            <li key={s.title} data-perch={i ? `steps-${i + 1}` : undefined} className="border-t-2 border-ink pr-[76px] md:px-2.5">
              <div className="sway relative pt-6" style={{ animationDelay: `${i * -0.8}s` }}>
                <span aria-hidden className="absolute left-1/2 top-[-9px] h-9 w-3.5 -translate-x-1/2 rounded-sm border-2 border-ink bg-wood" />
                <div className={`lift rounded-[20px] px-5 pb-6 pt-7 ${colors[i]}`}>
                  <svg aria-hidden viewBox="0 0 80 80" className="mb-3 size-[72px] overflow-visible">{doodles[i]}</svg>
                  <p className="text-sm font-medium">Step {i + 1}</p>
                  <h3 className="mb-1.5 text-[25px]">{s.title}</h3>
                  <p className="text-[16px] leading-[1.45]">{s.text}</p>
                </div>
              </div>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}
