import type Lenis from "lenis";
import { OPEN } from "./geometry";

let lenis: Lenis | null = null;
export const setLenis = (next: Lenis | null) => {
  lenis = next;
};

/** Where #work sits: far enough down that the first folder is already up. */
const target = (hash: string) => {
  if (hash === "#top") return 0;
  if (hash === "#work") return Math.round(window.innerHeight * (OPEN + 0.02));
  const el = document.querySelector(hash);
  return el ? el.getBoundingClientRect().top + window.scrollY - 40 : 0;
};

export function scrollToHash(hash: string, duration = 1.3) {
  const top = target(hash);
  if (lenis) lenis.scrollTo(top, { duration });
  else window.scrollTo({ top });
  history.replaceState(null, "", hash === "#top" ? location.pathname : hash);
}
