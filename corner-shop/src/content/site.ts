export type Project = {
  id: string;
  title: string;
  kind: string;
  line: string;
  quote?: { text: string; by: string };
  proof?: string;
  image: { src: string; alt: string };
};

// Hung in this order: three down the left wall, the menu, then three back up the right wall.
export const projects: Project[] = [
  {
    id: "axcess",
    title: "Axcess.io",
    kind: "Website design",
    line: "Their site still sold services. The company had become a platform. The new design leads with that.",
    proof: "35-page audit, 9 unique pages, 7 templates",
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
    image: { src: "work/grace.jpg", alt: "Grace by Design homepage with a botanical line drawing" },
  },
  {
    id: "unfold",
    title: "Unfold Ideas",
    kind: "Website design",
    line: "Explaining an innovation platform simply.",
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
    title: "Launch page",
    who: "For founders who need to be live soon.",
    includes: "One page, one main action, with copy, design and build.",
  },
  {
    title: "Full website",
    who: "For businesses that have outgrown their site.",
    includes: "Positioning, structure, copy, design, build and launch.",
  },
  {
    title: "Design for your dev team",
    who: "For companies with developers.",
    includes: "Audit, structure, design, templates and handoff, then a check of the live build.",
  },
];

export const steps = [
  { title: "Position", text: "What you say, and to whom" },
  { title: "Write", text: "Copy before layout" },
  { title: "Design", text: "Every page, every screen size" },
  { title: "Build", text: "What you approve goes live" },
  { title: "Launch", text: "Ready for search and AI" },
];

/** What the visitor picks outside changes the shop sign, the pavement board and the welcome. */
export const visitors = [
  {
    label: "We've outgrown our site",
    sign: "Design Cafe",
    board: ["Rethink", "Rewrite", "Rebuild"],
    reply: "My favourite kind of project. Axcess.io is the first frame on your left.",
  },
  {
    label: "I need my first one",
    sign: "Start here.",
    board: ["One message", "A few pages", "No fluff"],
    reply: "Start small. Grace by Design opened with one page and one action.",
  },
  {
    label: "It's a product, not a site",
    sign: "Apps, too.",
    board: ["Apps", "Portals", "Tools"],
    reply: "I do those too. They're on the right-hand wall.",
  },
  {
    label: "Just looking",
    sign: "Take your time.",
    board: ["Browse", "Read", "Pet the cat"],
    reply: "No rush. Come in and look around.",
  },
];

export const nav = [
  { label: "Home", href: "#top" },
  { label: "Work", href: "#work" },
  { label: "Services", href: "#services" },
  { label: "About", href: "#about" },
];
