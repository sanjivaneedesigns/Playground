# Stairwell

A fourth take on sanjivanee.designs: a dark stairwell with four doors. Each door is a page. The Work door opens onto a gallery with no walls, where projects hang in a night sky and light up as you reach them.

Next.js, Tailwind CSS, Three.js (both scenes), GSAP (going through doors), Lenis (smooth scroll). Everything is drawn in code and all sound is generated in the browser.

```bash
npm install
npm run dev
```

## Where things are

- `src/content/site.ts`: projects, services, steps and page intros.
- `src/scene/stairs.ts`: the floor plan and the doors. Landings are placed by the flights that lead to them, so the plan is a short list of "from here, climb this many steps that way".
- `src/scene/solid.ts`: the flat-coloured blocks and the red line. `RISE` and `RUN` set every step on the site.
- `src/scene/gallery.ts`: where each frame hangs, the route past them, and the way out.
- `src/scene/sky.ts`: the night sky: colours from nightfall to first light, stars, the red moon and the clouds.
- `tools/clouds.py`: renders the cloud pictures in `public/sky`. Only needed to change their shapes.
- `src/scene/engine.ts`: draws both scenes and moves the camera through a door.
- `src/components/`: the words. They are ordinary HTML, so search engines and screen readers get them.
- `src/lib/sound.ts`: every sound. Off until the visitor turns it on.

The stairs are a 3D model seen by a true isometric camera, so stairs, landings and doors always share the same three axes. With the cursor in the middle the view is exactly isometric; it turns a few degrees towards the cursor (`TURN` in `engine.ts`).

A seventh project needs a place to hang: add it to `hung` in `gallery.ts`.

Without WebGL every page still works as plain HTML. With reduced motion on, doors cut straight to their page and nothing drifts.

`STATIC_PREVIEW=1 npm run build` writes a shareable copy to `out/`, where rooms use `#work` instead of `/work`.

## Before launch

- Connect the "Book a call" form (`src/components/Room.tsx`)
- Remove `robots: noindex` in `src/app/layout.tsx`
- Replace the drawn stand-ins in `public/work/*.svg` with real screens
- Fill the Playground page
