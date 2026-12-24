import About from "@/components/About";
import Contact from "@/components/Contact";
import DrawerScene from "@/components/DrawerScene";
import Header from "@/components/Header";
import Services from "@/components/Services";
import SmoothScroll from "@/components/SmoothScroll";

export default function Home() {
  return (
    <>
      <SmoothScroll />
      <Header />
      <main>
        <DrawerScene />
        <About />
        <Services />
        <Contact />
      </main>
      <footer className="mx-auto flex max-w-[1080px] flex-wrap justify-between gap-x-8 gap-y-2 border-t-[1.5px] border-ink px-6 pb-[34px] pt-[22px] text-[15px]">
        <span className="font-bold">sanjivanee.designs</span>
        <span>Websites, product design, workshops</span>
        <a href="#top" className="link">Back to top</a>
      </footer>
    </>
  );
}
