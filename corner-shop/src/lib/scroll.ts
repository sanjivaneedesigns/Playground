import type Lenis from "lenis";
import { stopAt } from "@/scene/walk";

let lenis: Lenis | null = null;
export const setLenis = (next: Lenis | null) => {
  lenis = next;
};

const section = () => document.querySelector<HTMLElement>("[data-walk]");
const isStop = (hash: string): hash is keyof typeof stopAt => hash in stopAt;

function go(top: number, duration: number) {
  if (lenis) lenis.scrollTo(top, { duration });
  else window.scrollTo({ top });
}

/** Walks to a point in the shop, given in screen heights from the street. */
export function walkTo(t: number, duration = 1.4) {
  const el = section();
  if (el) go(el.offsetTop + t * (el.firstElementChild as HTMLElement).clientHeight, duration);
}

export function scrollToHash(hash: string, duration = 2) {
  if (isStop(hash) && section()?.dataset.walk !== "flat") walkTo(stopAt[hash], duration);
  else {
    const el = document.getElementById(hash.slice(1));
    if (el) go(el.getBoundingClientRect().top + window.scrollY - 90, duration);
  }
  history.replaceState(null, "", hash === "#top" ? location.pathname : hash);
}
