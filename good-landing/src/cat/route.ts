/**
 * Where the cat goes, from the top of the page to the bottom. Each stop is an
 * element marked `data-perch`. Positions are shares of that element's width.
 */
export type Stop = {
  id: string;
  /** Stand on the letters themselves, or on the top edge of the box. */
  on: "letters" | "edge";
  land: number;
  /** Where to stroll after landing. "scroll" walks between the two as the page moves. */
  then?: number | "scroll";
  to?: number;
  /** What it does when it gets there. */
  rest?: "sit" | "peek" | "box";
  only?: "wide" | "narrow";
};

export const route: Stop[] = [
  { id: "table", on: "edge", land: 0.47 },
  { id: "work", on: "letters", land: 0.66, then: 0.88, rest: "peek" },
  { id: "axcess-title", on: "letters", land: 0.5 },
  { id: "grace-top", on: "edge", land: 0.45, then: 0.1, rest: "peek" },
  { id: "grace-title", on: "letters", land: 0.6 },
  { id: "unfold-top", on: "edge", land: 0.5, then: 0.9, rest: "peek" },
  { id: "unfold-title", on: "letters", land: 0.5 },
  { id: "more", on: "edge", land: 0.88, then: "scroll", to: 0.12 },
  { id: "more-3", on: "edge", land: 0.86, only: "narrow" },
  { id: "more-5", on: "edge", land: 0.86, only: "narrow" },
  { id: "steps", on: "edge", land: 0.08, then: "scroll", to: 0.9 },
  { id: "steps-3", on: "edge", land: 0.86, only: "narrow" },
  { id: "steps-5", on: "edge", land: 0.86, only: "narrow" },
  { id: "websites", on: "letters", land: 0.5, only: "narrow" },
  { id: "product", on: "edge", land: 0.7, then: 0.35, rest: "peek" },
  { id: "about", on: "letters", land: 0.62 },
  { id: "box", on: "edge", land: 0.7, rest: "box" },
];
