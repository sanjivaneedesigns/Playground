import Table from "./Table";
import Words from "./Words";

/** The first screen stays put for a while, so there is time to watch what happens on the table. */
export default function Hero() {
  return (
    <div id="top" className="h-[calc(100svh+110vh)] motion-reduce:h-svh">
      <section data-hero className="sticky top-0 h-svh min-h-[600px] overflow-clip">
        <div className="wrap pt-[calc(70px+clamp(66px,11svh,100px))] md:pt-[calc(90px+clamp(96px,14svh,132px))]">
          <h1
            data-perch="headline"
            className="max-w-[9.6em] text-[clamp(42px,min(5.6vw,10svh),80px)] leading-[1.02] tracking-[-.045em]"
          >
            <Words>I create websites that help you win clients.</Words>
          </h1>
          <p className="mt-5 text-[19px] max-md:leading-[1.45]">
            Easy to find on search and AI, memorable for visitors.
            <br />
            I handle it all: <span className="whitespace-nowrap">Copy → Design → Build → Launch</span>
          </p>
        </div>
        <Table />
      </section>
    </div>
  );
}
