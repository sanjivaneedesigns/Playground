import { steps } from "@/content/site";

export default function Process() {
  return (
    <section aria-label="Process" className="border-t-2 border-ink">
      <div className="wrap py-[clamp(72px,7vw,110px)]">
        <h2 className="big mb-[clamp(116px,11vw,160px)]">First sniff to long nap.</h2>
        <ol data-perch="steps" className="grid md:grid-cols-5">
          {steps.map((s, i) => (
            <li key={s.title} data-perch={i ? `steps-${i + 1}` : undefined} className="border-t-2 border-ink pb-8 pr-[104px] pt-5 md:pr-7">
              <h3 className="mb-1 text-[21px]">{s.title}</h3>
              <p className="text-[17px] leading-[1.45]">{s.text}</p>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}
