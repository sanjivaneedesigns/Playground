import Words from "./Words";

export default function About() {
  return (
    <section id="about" className="border-t-2 border-ink bg-sage">
      <div className="wrap pb-[clamp(80px,8vw,120px)] pt-[clamp(124px,12vw,170px)]">
        <p data-perch="about" className="serif mb-[clamp(56px,5vw,80px)] max-w-[19em] text-balance text-[clamp(30px,3.7vw,54px)] leading-[1.2] tracking-[-.015em]">
          <Words mark={[13, 14, 15, 16]}>I&apos;m Sanjivanee. Strategy, copy, design and build all sit with me, so nothing gets lost in between.</Words>
        </p>
        <div className="flex flex-col gap-12 md:flex-row md:items-end md:justify-between">
          <figure data-perch="quote" className="lift relative max-w-[560px] rounded-[8px] bg-paper px-8 pb-7 pt-10">
            <span aria-hidden className="absolute -top-4 left-1/2 h-8 w-32 -translate-x-1/2 rotate-2 border border-ink/30 bg-marigold/80" />
            <blockquote className="serif mb-4 text-[26px] leading-[1.35]">“The entire experience has been seamless, collaborative, and stress-free.”</blockquote>
            <figcaption>Jyoti Irani, Founder, Grace by Design</figcaption>
          </figure>
          <ul className="flex flex-wrap gap-4 md:justify-end" aria-label="What I do">
            {[["Design", "bg-marigold", "-rotate-6"], ["Research", "bg-sky", "rotate-3"], ["Facilitation", "bg-blush", "-rotate-2"]].map(([t, c, r], i) => (
              <li key={t} className={r}>
                <span className={`lift serif bob flex size-[118px] items-center justify-center rounded-full text-[18px] ${c}`} style={{ animationDelay: `${i * -1}s` }}>{t}</span>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  );
}
