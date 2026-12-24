# Good Landing

A third take on sanjivanee.designs: cream paper, black ink and one cat. It walks in along the header line, hops onto the headline, drops to the table and, as the page scrolls, knocks things off it. Then it goes down the page from project title to project picture to project title, and ends in a box with somebody else already in it.

Next.js, Tailwind CSS, Motion (menu and sound switch), Lenis (smooth scroll). The cat is a small drawn skeleton animated in code, with no animation files, and all sound is generated in the browser.

```bash
npm install
npm run dev
```

## Where things are

- `src/content/site.ts`: projects, the shorter list, process steps, menu.
- `src/cat/route.ts`: every stop the cat makes, in order, and where on it to land. `leave: "hang"` makes it hang from the edge and drop to the next one.
- `src/cat/cat.ts`: what it does: the entrance, jumps, hanging and dropping, the table, idling.
- `src/cat/pose.ts`: the poses and the walk. `src/cat/rig.ts` draws them.
- `src/cat/skin.ts`: wraps one continuous outline around the body, legs and tail, so no joints show.
- `src/cat/surface.ts`: finds the tops of letters so paws stand on them.
- `src/cat/letters.ts`: lifts a single letter out of a line so it can be patted, tossed, tipped or kneaded, then turns it back into plain text.
- `src/cat/desk.ts`: the yarn, the pencil and the mug.
- `src/lib/sound.ts`: every sound. Off until the visitor turns it on.

To add a stop, mark an element with `data-perch="name"` and add that name to `route.ts`.

When the scroll pauses, the cat plays with the nearest text: the title it is on, the headings under a line, or, from a picture, the closest title in view.

Scroll decides where the cat should be; it gets there in its own time. If the page is ahead of it, it drops in from the top of the screen. With reduced motion on, it sits at each stop without jumping.

`STATIC_PREVIEW=1 npm run build` writes a shareable static copy to `out/`.

## Before launch

- Connect the "Book a call" form (`src/components/Call.tsx`)
- Remove `robots: noindex` in `src/app/layout.tsx`
- Decide what clicking a project does

## Look

Each section has its own colour (tokens in `src/app/globals.css`), headings are Fraunces, and everything decorative is code-drawn SVG. The three project windows (`Shot.tsx`) scroll through full-page screenshots in `public/work/`, cropped above client testimonials and pricing. `Art.tsx` has the drawings on the six small cards, `Sticky.tsx` the draggable notes.
