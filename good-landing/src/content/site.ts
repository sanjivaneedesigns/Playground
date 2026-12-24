export type Project = {
  id: string;
  title: string;
  line: string;
  image: { src: string; alt: string };
  url: string;
  /** What I did on it. */
  did: string[];
  /** The colour of its card. */
  color: string;
};

/** Shown large, in this order. The cat goes from title to picture to title (see cat/route.ts). */
export const projects: Project[] = [
  {
    id: "axcess",
    title: "Axcess.io",
    line: "Their old site sold services. The company had become a platform, so the new design leads with that.",
    image: { src: "work/axcess.jpg", alt: "The Axcess.io website, dark navy with orange" },
    url: "https://axcess.io",
    did: ["Design", "SEO + AEO", "Design review"],
    color: "bg-marigold",
  },
  {
    id: "grace",
    title: "Grace by Design",
    line: "Went live with one page and one action, then grew into a full site. Copy to launch, all mine.",
    image: { src: "work/grace.jpg", alt: "The Grace by Design website, cream with botanical line drawings" },
    url: "https://gracebydesign.co.in",
    did: ["Copy", "Design", "Build", "Launch"],
    color: "bg-sage",
  },
  {
    id: "unfold",
    title: "Unfold Ideas",
    line: "Explaining an innovation platform simply.",
    image: { src: "work/unfold.jpg", alt: "The Unfold Ideas website, soft green with curving text" },
    url: "https://unfoldideas.in",
    did: ["Design", "SEO + AEO", "Design review"],
    color: "bg-sky",
  },
];

export const more = [
  { title: "BuildX.homes", line: "Project tool for architects and contractors", art: "plan", color: "bg-blush" },
  { title: "Doha Bank", line: "Mobile app, rated 4.6 on Google Play", art: "stars", color: "bg-sky" },
  { title: "HDFC", line: "Developer portal", art: "code", color: "bg-marigold" },
  { title: "Mahindra Finance", line: "Mobile app", art: "coins", color: "bg-sage" },
  { title: "Two banking concepts", line: "One with an AI assistant", art: "chat", color: "bg-tomato" },
  { title: "Design thinking workshops", line: "For teams that need to agree first", art: "notes", color: "bg-paper" },
] as const;

export const steps = [
  { title: "Position", text: "What you say, to whom, and why they should care." },
  { title: "Write", text: "Copy before layout, so the design has something to hold." },
  { title: "Design", text: "Every page, on every screen size." },
  { title: "Build", text: "What you approve is what goes live." },
  { title: "Launch", text: "Ready for search and AI answers from day one." },
];

export const nav = [
  { label: "Home", href: "#top" },
  { label: "Work", href: "#work" },
  { label: "Services", href: "#services" },
  { label: "About", href: "#about" },
];
