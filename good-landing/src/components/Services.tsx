export default function Services() {
  return (
    <section id="services" className="border-t-2 border-ink">
      <div className="wrap flex flex-wrap items-end gap-x-20 gap-y-[110px] py-[clamp(110px,9vw,130px)]">
        <div className="min-w-0 flex-[2_1_460px] max-md:basis-full">
          <h2 className="mb-[18px] text-[clamp(52px,6.5vw,94px)] leading-none tracking-[-.045em]">
            <span data-perch="websites" className="word">
              Websites
            </span>
          </h2>
          <p className="max-w-[36ch] text-[21px] leading-[1.45]">
            Start with one page or the whole thing. I take it from copy to launch, or design it for your own developers and check the build.
          </p>
        </div>
        <div className="grid min-w-0 flex-[1_1_300px] gap-6 max-md:basis-full">
          <div data-perch="product" className="border-t-2 border-ink pt-[18px]">
            <h3 className="mb-1 text-[21px]">Product design</h3>
            <p>Apps, portals and internal tools.</p>
          </div>
          <div className="border-t-2 border-ink pt-[18px]">
            <h3 className="mb-1 text-[21px]">Workshops</h3>
            <p>Design thinking sessions for teams that need to agree first.</p>
          </div>
        </div>
      </div>
    </section>
  );
}
