import Words from "./Words";

export default function About() {
  return (
    <section id="about" className="border-t-2 border-ink">
      <div className="wrap pb-[clamp(72px,8vw,120px)] pt-[clamp(124px,12vw,170px)]">
        <p data-perch="about" className="mb-[clamp(48px,5vw,80px)] max-w-[19em] text-balance text-[clamp(30px,3.7vw,54px)] font-semibold leading-[1.14] tracking-[-.035em]">
          <Words>I&apos;m Sanjivanee. Strategy, copy, design and build all sit with me, so nothing gets lost in between.</Words>
        </p>
        <figure className="max-w-[560px]">
          <blockquote className="mb-3 text-[23px] leading-[1.4]">“The entire experience has been seamless, collaborative, and stress-free.”</blockquote>
          <figcaption>Jyoti Irani, Founder, Grace by Design</figcaption>
        </figure>
      </div>
    </section>
  );
}
