import Header from "@/components/Header";
import Shop from "@/components/Shop";
import SmoothScroll from "@/components/SmoothScroll";

export default function Home() {
  return (
    <>
      <SmoothScroll />
      <Header />
      <main>
        <Shop />
      </main>
      <footer className="relative bg-ink text-paper">
        <div className="mx-auto flex max-w-[1240px] flex-wrap justify-between gap-x-8 gap-y-2 px-[18px] py-7 md:px-6">
          <span className="font-display text-xl">sanjivanee.designs</span>
          <span>Websites, product design, workshops</span>
          <a href="#top" className="link">Back to the street</a>
        </div>
      </footer>
    </>
  );
}
