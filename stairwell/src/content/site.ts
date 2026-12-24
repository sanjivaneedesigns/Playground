export type Project = {
  id: string;
  title: string;
  kind: string;
  line: string;
  quote?: { text: string; by: string };
  proof?: string;
  link?: string;
  image: { src: string; alt: string };
};

/** Hung in this order, front to back. */
export const projects: Project[] = [
  {
    id: "axcess",
    title: "Axcess.io",
    kind: "Website design",
    line: "Their site still sold services. The company had become a platform. The new design leads with that.",
    proof: "35-page audit, 9 unique pages, 7 templates",
    link: "https://axcess.io",
    image: { src: "work/axcess.jpg", alt: "Axcess.io homepage on dark navy" },
  },
  {
    id: "grace",
    title: "Grace by Design",
    kind: "Website, end to end",
    line: "Went live with one page and one action, then grew into a full site.",
    quote: {
      text: "The entire experience has been seamless, collaborative, and stress-free.",
      by: "Jyoti Irani, Founder",
    },
    link: "https://gracebydesign.co.in",
    image: { src: "work/grace.jpg", alt: "Grace by Design homepage with a botanical line drawing" },
  },
  {
    id: "unfold",
    title: "Unfold Ideas",
    kind: "Website design",
    line: "Explaining an innovation platform simply.",
    link: "https://unfoldideas.in",
    image: { src: "work/unfold.jpg", alt: "Unfold Ideas homepage with curving text" },
  },
  {
    id: "buildx",
    title: "BuildX.homes",
    kind: "Product, research to design",
    line: "A product, not a website. One place for architects and contractors to run projects.",
    image: { src: "work/buildx.svg", alt: "Line drawing of a house plan with task cards beside it" },
  },
  {
    id: "banking",
    title: "Banking and finance",
    kind: "Product design",
    line: "Doha Bank mobile app, HDFC Developer Portal, Mahindra Finance and two banking app concepts.",
    proof: "Doha Bank app is rated 4.6 on Google Play",
    image: { src: "work/banking.svg", alt: "Line drawing of three banking app screens" },
  },
  {
    id: "workshops",
    title: "Workshops",
    kind: "Facilitation",
    line: "Design thinking sessions for teams that need to agree before they build.",
    image: { src: "work/workshops.svg", alt: "Line drawing of a team facing a wall of sticky notes" },
  },
];

export const services = [
  {
    title: "Websites",
    text: "Copy, design, build, launch. Or design for your developers, then a check of the live build.",
  },
  { title: "Product design", text: "Apps, portals and internal tools." },
  { title: "Workshops", text: "Design thinking for teams that need to agree first." },
];

export const steps = [
  { title: "Position", text: "What you say, and to whom" },
  { title: "Write", text: "Copy before layout" },
  { title: "Design", text: "Every page, every screen size" },
  { title: "Build", text: "What you approve goes live" },
  { title: "Launch", text: "Ready for search and AI" },
];

/** Every place on the site. The first four are behind a door on the stairs. */
export const rooms = {
  work: { title: "Work", lede: "Websites and products that had a job to do." },
  services: { title: "Services", lede: "Three ways to work together." },
  about: { title: "About", lede: "I'm Sanjivanee. Strategy, copy, design and build all sit with me." },
  playground: { title: "Playground", lede: "Where I try things nobody asked for." },
  call: { title: "Book a call", lede: "Send me your current site. I'll look at it before we talk." },
} as const;

export type Room = keyof typeof rooms;
export type Door = Exclude<Room, "call">;
export type Place = "stairs" | Room;
export const doors: Door[] = ["work", "services", "about", "playground"];
export const isRoom = (s: string): s is Room => s in rooms;
