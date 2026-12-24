# sanjivanee.designs

The Drawer: a black and white filing cabinet that opens as you scroll.

Next.js, Tailwind CSS, GSAP (scroll), Motion (hover and UI), Lenis (smooth scroll). All sound is generated in the browser.

```bash
npm install
npm run dev
```

## Where things are

- `src/content/site.ts`: all projects, services and steps. Add a folder here.
- `src/lib/geometry.ts`: how the drawer and folders are laid out, and how much scroll each folder gets.
- `src/lib/sound.ts`: every sound. Off until the visitor turns it on or opens the drawer.
- `src/components/DrawerScene.tsx`: ties scroll to the drawer.

`STATIC_PREVIEW=1 npm run build` writes a shareable static copy to `out/`.

## Before launch

- Connect the "Book a call" form (`src/components/Contact.tsx`)
- Remove `robots: noindex` in `src/app/layout.tsx`
