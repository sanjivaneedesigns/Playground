import Sticky from "./Sticky";

const line = { fill: "none", stroke: "#14130f", strokeWidth: 2.4, strokeLinecap: "round", strokeLinejoin: "round" } as const;

/** A web page putting itself together: words, then blocks, then live. */
function Building() {
  return (
    <svg aria-hidden viewBox="0 0 440 260" className="block w-full max-w-[540px] overflow-visible">
      <path d="M8 8H432V252H8Z" fill="#14130f" transform="translate(7 7)" />
      <path d="M8 8H432V252H8Z" {...line} fill="#f4efe2" />
      <path d="M8 40H432" {...line} />
      {[28, 46, 64].map((x) => <circle key={x} cx={x} cy="24" r="5" {...line} />)}
      <g stroke="#14130f" strokeLinecap="round">
        <path className="grow" d="M36 76H216" strokeWidth="16" />
        <path className="grow" style={{ animationDelay: ".25s" }} d="M36 104H170" strokeWidth="16" />
        <path className="grow" style={{ animationDelay: ".5s" }} d="M36 132H210M36 148H190" strokeWidth="5" />
      </g>
      <g className="pop" style={{ animationDelay: ".3s" }}><path d="M250 62H404V166H250Z" {...line} fill="#b9d6e4" /><circle cx="372" cy="90" r="14" {...line} fill="#f5c04e" /><path d="M250 166L302 112L338 148L364 128L404 166Z" {...line} fill="#c3d3a0" /></g>
      <g className="pop" style={{ animationDelay: ".7s" }}><path d="M36 170H132Q146 170 146 184T132 198H36Q22 198 22 184T36 170Z" {...line} fill="#ee6c45" /></g>
      {[36, 164, 292].map((x, i) => (
        <g key={x} className="pop" style={{ animationDelay: `${1 + i * 0.2}s` }}><path d={`M${x} 214H${x + 112}V238H${x}Z`} {...line} fill="#f3c6b6" /></g>
      ))}
    </svg>
  );
}

export default function Services() {
  return (
    <section id="services" className="border-t-2 border-ink bg-blush">
      <div className="wrap flex flex-wrap items-start gap-x-20 gap-y-[110px] py-[clamp(110px,9vw,130px)]">
        <div className="min-w-0 flex-[2_1_460px] max-md:basis-full">
          <h2 className="mb-[18px] text-[clamp(52px,6.5vw,94px)] leading-none tracking-[-.03em]">
            <span data-perch="websites" className="word">
              Websites
            </span>
          </h2>
          <p className="max-w-[36ch] text-[21px] leading-[1.45]">
            Start with one page or the whole thing. I take it from copy to launch, or design it for your own developers and check the build.
          </p>
          <div data-perch="building" className="mt-24 md:mt-9">
            <Building />
          </div>
        </div>
        <div className="grid min-w-0 flex-[1_1_340px] gap-9 max-md:basis-full">
          <div data-perch="product" className="lift rounded-[24px] bg-sky p-6">
            <h3 className="mb-1 text-[28px]">Product design</h3>
            <p>Apps, portals and internal tools.</p>
            <svg aria-hidden viewBox="0 0 320 130" className="mt-4 block w-full overflow-visible">
              {[[10, "#f4efe2", 0], [116, "#f5c04e", -1], [222, "#f4efe2", -2]].map(([x, fill, d], i) => (
                <g key={i} className="bob" style={{ animationDelay: `${d}s` }} transform={`translate(${x} 0)`}>
                  <path d="M12 6H72Q82 6 82 16V114Q82 124 72 124H12Q2 124 2 114V16Q2 6 12 6Z" {...line} fill={String(fill)} />
                  <path d="M30 16H54M14 34H70V62H14ZM14 76H56M14 88H64" {...line} />
                  <path d="M20 108H64" {...line} strokeWidth="9" />
                </g>
              ))}
            </svg>
          </div>
          <div data-perch="workshops" className="lift rounded-[24px] bg-paper p-6 mt-16">
            <h3 className="mb-1 text-[28px]">Workshops</h3>
            <p>Design thinking sessions for teams that need to agree first.</p>
            <Sticky />
            <p className="mt-1 text-sm">Go on, move them.</p>
          </div>
        </div>
      </div>
    </section>
  );
}
