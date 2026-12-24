import { isRoom, type Place } from "@/content/site";

const inHash = process.env.NEXT_PUBLIC_ROOMS_IN_HASH === "1";

export const hrefFor = (place: Place) => (inHash ? "#" : "/") + (place === "stairs" ? "" : place);

export function placeInUrl(): Place {
  const name = inHash ? location.hash.slice(1) : location.pathname.replace(/^\/|\/$/g, "");
  return isRoom(name) ? name : "stairs";
}
