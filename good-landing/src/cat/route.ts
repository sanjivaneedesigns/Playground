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
  /** How it gets down to the next stop. Hops unless it says so. */
  leave?: "hang";
  only?: "wide" | "narrow";
};

export const route: Stop[] = [
  { id: "table", on: "edge", land: 0.47 },
  { id: "work", on: "letters", land: 0.66, then: 0.88, rest: "peek" },
  { id: "axcess-title", on: "letters", land: 0.5 },
  { id: "grace-top", on: "edge", land: 0.18, then: 0.1, rest: "peek", leave: "hang" },
  { id: "grace-title", on: "letters", land: 0.6 },
  { id: "unfold-top", on: "edge", land: 0.78, then: 0.9, rest: "peek", leave: "hang" },
  { id: "unfold-title", on: "letters", land: 0.5 },
  { id: "more", on: "edge", land: 0.88, then: "scroll", to: 0.12 },
  { id: "more-2", on: "edge", land: 0.14, only: "narrow" },
  { id: "more-3", on: "edge", land: 0.86, only: "narrow" },
  { id: "more-4", on: "edge", land: 0.14, only: "narrow" },
  { id: "more-5", on: "edge", land: 0.86, only: "narrow" },
  { id: "more-6", on: "edge", land: 0.14, only: "narrow" },
  { id: "process", on: "letters", land: 0.3 },
  { id: "steps", on: "edge", land: 0.08, then: "scroll", to: 0.9, leave: "hang", only: "wide" },
  { id: "steps", on: "edge", land: 0.08, then: "scroll", to: 0.9, only: "narrow" },
  { id: "steps-2", on: "edge", land: 0.86, only: "narrow" },
  { id: "steps-3", on: "edge", land: 0.86, only: "narrow" },
  { id: "steps-4", on: "edge", land: 0.86, only: "narrow" },
  { id: "steps-5", on: "edge", land: 0.86, leave: "hang", only: "narrow" },
  { id: "websites", on: "letters", land: 0.5, only: "narrow" },
  { id: "building", on: "edge", land: 0.8, only: "narrow" },
  { id: "product", on: "edge", land: 0.7, then: 0.35, rest: "peek", leave: "hang" },
  { id: "workshops", on: "edge", land: 0.8 },
  { id: "about", on: "letters", land: 0.62 },
  { id: "quote", on: "edge", land: 0.8, rest: "peek" },
  { id: "room", on: "letters", land: 0.5 },
  { id: "box", on: "edge", land: 0.7, rest: "box" },
];
