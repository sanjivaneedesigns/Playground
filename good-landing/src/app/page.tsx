import About from "@/components/About";
import Call from "@/components/Call";
import Header from "@/components/Header";
import Hero from "@/components/Hero";
import Process from "@/components/Process";
import Services from "@/components/Services";
import Stage from "@/components/Stage";
import Work from "@/components/Work";

export default function Home() {
  return (
    <>
      <Header />
      <main data-page className="relative overflow-x-clip">
        <Hero />
        <Work />
        <Process />
        <Services />
        <About />
        <Call />
      </main>
      <Stage />
    </>
  );
}
