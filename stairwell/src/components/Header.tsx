import { doors, rooms, type Place } from "@/content/site";
import { hrefFor } from "@/lib/places";
import SoundSwitch from "./SoundSwitch";
import type { Go } from "./World";

export default function Header({ place, go }: { place: Place; go: Go }) {
  return (
    <header className="header">
      <a href={hrefFor("stairs")} onClick={go("stairs")} className="text-[17px] font-semibold md:text-[19px]">
        sanjivanee.designs
      </a>
      {place !== "stairs" && (
        <nav aria-label="Main" className="hidden gap-7 md:flex">
          <a href={hrefFor("stairs")} onClick={go("stairs")} className="link">
            Stairs
          </a>
          {doors.map((d) => (
            <a key={d} href={hrefFor(d)} onClick={go(d)} aria-current={d === place ? "page" : undefined} className="link">
              {rooms[d].title}
            </a>
          ))}
        </nav>
      )}
      <div className="flex items-center gap-2 md:gap-5">
        <SoundSwitch />
        <a href={hrefFor("call")} onClick={go("call")} className="btn">
          Book a call
        </a>
      </div>
    </header>
  );
}
