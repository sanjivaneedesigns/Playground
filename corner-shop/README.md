# Corner Shop

A second take on sanjivanee.designs: a green ink coffee shop you walk into as you scroll. Past the door, projects hang on the walls, services are the menu behind the counter, the process prints out of the till, and the call form is the window seat.

Next.js, Tailwind CSS, Three.js (the shop), GSAP (scroll and swings), Motion (UI), Lenis (smooth scroll). Everything in the shop is drawn in code and all sound is generated in the browser.

```bash
npm install
npm run dev
```

## Where things are

- `src/content/site.ts`: projects, services, steps and what the sign says to each visitor.
- `src/scene/plan.ts`: the floor plan in metres.
- `src/scene/shop.ts`: every prop. `src/scene/ink.ts` is the pen that draws them.
- `src/scene/walk.ts`: the camera route, and how long it rests at each stop.
- `src/components/Panels.tsx`: the words on the walls. They are real HTML, so search engines and screen readers get them.
- `src/lib/sound.ts`: every sound. Off until the visitor turns it on or presses "Come in".

A seventh project needs a place on a wall: add it to `HANGING` in `plan.ts` and give it a scroll position in `walk.ts`.

Without WebGL, or on a phone held sideways, the same content shows as a plain page. With reduced motion on, the camera steps between stops instead of gliding.

`STATIC_PREVIEW=1 npm run build` writes a shareable static copy to `out/`.

## Before launch

- Connect the "Book a call" form (`src/components/Panels.tsx`)
- Remove `robots: noindex` in `src/app/layout.tsx`
- Replace the drawn stand-ins in `public/work/*.svg` with real screens
