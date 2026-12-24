import type Lenis from "lenis";

let lenis: Lenis | null = null;
export const setLenis = (next: Lenis | null) => {
  lenis = next;
};

export function scrollToHash(hash: string, duration = 1.8) {
  const el = document.getElementById(hash.slice(1));
  if (!el) return;
  const top = hash === "#top" ? 0 : el.getBoundingClientRect().top + window.scrollY - (parseFloat(getComputedStyle(document.documentElement).scrollPaddingTop) || 0);
  if (lenis) lenis.scrollTo(top, { duration });
  else window.scrollTo({ top });
  history.replaceState(null, "", hash === "#top" ? location.pathname : hash);
}
