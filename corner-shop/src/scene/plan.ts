/**
 * The floor plan, in metres. x runs left to right, y is up, and the street is at +z.
 * The shopfront stands at z = 0 and the room runs back from it.
 */
export const INK = "#12492f";
export const PAPER = "#f7f6df";
export const TINT = "#e6ebc9";
export const FAINT = "#aebf9f";
export const LAMP = "#f6e58c";
/** Walls after dark, when the lamps are doing the work. */
export const GLOW = "#faf2bd";

export const ROOM = { x: 3.6, back: -12.6, height: 3.8 };
export const FRONT = { x: 3.1, top: 4.62 };
export const DOOR = { left: 1.47, right: 2.63, height: 2.55, centre: 2.05 };
export const WINDOW = { left: -2.6, right: 1.1, bottom: 1.02, top: 3.05 };
export const COUNTER = { left: -2, front: -10, back: -10.7, top: 1.08 };
export const TILL = { x: 1.55, z: -10.3, slot: 1.44 };

export const FRAME = { width: 1.78, height: 1.18, y: 1.74 };
/** Centre of each frame along its wall, in the order of `projects`. */
export const HANGING = [
  { side: -1, z: -2.5 },
  { side: -1, z: -5.4 },
  { side: -1, z: -8.3 },
  { side: 1, z: -8.3 },
  { side: 1, z: -5.4 },
  { side: 1, z: -2.5 },
] as const;

export type Spot = "street" | "counter" | "sill";
export const CAT: Record<Spot, [number, number, number]> = {
  street: [1.18, 0, 0.75],
  counter: [0.84, COUNTER.top, -10.25],
  sill: [-2.15, WINDOW.bottom, -0.2],
};
