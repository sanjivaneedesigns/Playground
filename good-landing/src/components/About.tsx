import Words from "./Words";

export default function About() {
  return (
    <section id="about" className="border-t border-ink">
      <div className="wrap pb-[clamp(80px,8vw,120px)] pt-[clamp(124px,12vw,170px)]">
        <p data-perch="about" className="mb-[clamp(56px,5vw,80px)] max-w-[19em] text-balance text-[clamp(30px,3.7vw,54px)] leading-[1.2] tracking-[-.015em]">
          <Words mark={[13, 14, 15, 16]}>I&apos;m Sanjivanee. Strategy, copy, design and build all sit with me, so nothing gets lost in between.</Words>
        </p>
        <div className="flex flex-col gap-12 md:flex-row md:items-end md:justify-between">
          <figure data-perch="quote" className="lift relative max-w-[560px] rounded-[8px] bg-paper px-8 pb-7 pt-10">
            <blockquote className="mb-4 text-[26px] leading-[1.35]">“The entire experience has been seamless, collaborative, and stress-free.”</blockquote>
            <figcaption>Jyoti Irani, Founder, Grace by Design</figcaption>
          </figure>
          <ul className="flex flex-wrap gap-4 md:justify-end" aria-label="What I do">
            {[["Design", "", "-rotate-6"], ["Research", "", "rotate-3"], ["Facilitation", "", "-rotate-2"]].map(([t, c, r], i) => (
              <li key={t} className={r}>
                <span className={`lift bob flex bg-paper size-[118px] items-center justify-center rounded-full text-[18px] ${c}`} style={{ animationDelay: `${i * -1}s` }}>{t}</span>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  );
}
