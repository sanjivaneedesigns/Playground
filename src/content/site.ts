export type VisualName = "plan" | "phones" | "wall" | "blank";

export type Project = {
  id: string;
  tab: string;
  title: string;
  kind: string;
  line: string;
  proof?: string;
  image?: { src: string; alt: string; tint: string; position: string };
  visual?: VisualName;
};

// Order here is the order the folders open in.
export const projects: Project[] = [
  {
    id: "axcess",
    tab: "Axcess.io",
    title: "Axcess.io",
    kind: "Structure and design",
    line: "From a services-style site to a platform-first story. Designed here, built by their developers, then checked against the design.",
    proof: "35-page audit. 9 unique pages and 7 templates.",
    image: {
      src: "work/axcess.jpg",
      alt: "Axcess.io homepage on a dark navy ground",
      tint: "#050a34",
      position: "40% 50%",
    },
  },
  {
    id: "grace",
    tab: "Grace by Design",
    title: "Grace by Design",
    kind: "Website, end to end",
    line: "Went live with one page and one action, then grew into a full site.",
    proof: "Positioning to launch",
    image: {
      src: "work/grace.jpg",
      alt: "Grace by Design homepage with a line drawing of a butterfly on a branch",
      tint: "#fcf4ea",
      position: "50% 0",
    },
  },
  {
    id: "unfold",
    tab: "Unfold Ideas",
    title: "Unfold Ideas",
    kind: "Website design",
    line: "Explaining an innovation platform simply.",
    proof: "unfoldideas.in",
    image: {
      src: "work/unfold.jpg",
      alt: "Unfold Ideas homepage with a line of text curving across it",
      tint: "#f3eee4",
      position: "25% 0",
    },
  },
  {
    id: "buildx",
    tab: "BuildX.homes",
    title: "BuildX.homes",
    kind: "Product, research to design",
    line: "One place for architects and contractors to run projects.",
    visual: "plan",
  },
  {
    id: "banking",
    tab: "Banking",
    title: "Banking and finance",
    kind: "Product design, snippets",
    line: "Doha Bank mobile app, HDFC Developer Portal, Mahindra Finance and two banking app concepts.",
    proof: "Doha Bank app is rated 4.6 on Google Play",
    visual: "phones",
  },
  {
    id: "workshops",
    tab: "Workshops",
    title: "Workshops",
    kind: "Facilitation",
    line: "Design thinking sessions for teams that need to agree before they build.",
    visual: "wall",
  },
  {
    id: "yours",
    tab: "Your project",
    title: "Your project",
    kind: "Nothing filed yet",
    line: "This one's empty. Tell me what's changed and I'll start the file.",
    visual: "blank",
  },
];

export const steps = [
  { title: "Position", text: "What you say, to whom, and why they should care." },
  { title: "Write", text: "Copy before layout, so the design has something to hold." },
  { title: "Design", text: "Every page, on every screen size." },
  { title: "Build", text: "What you approve is what goes live." },
  { title: "Launch", text: "Ready for search and AI answers from day one." },
];

export const services = [
  {
    title: "Launch page",
    who: "For founders who need to be live soon",
    includes: "One page with one main action. Copy, design and build.",
  },
  {
    title: "Full website",
    who: "For businesses that have outgrown their site",
    includes: "Positioning, structure, copy, design, build and launch.",
  },
  {
    title: "Design for your dev team",
    who: "For companies with developers",
    includes:
      "Audit, structure, design, templates and handoff. Then I check the live build against the design.",
  },
];

export const nav = [
  { label: "Home", href: "#top" },
  { label: "Work", href: "#work" },
  { label: "Services", href: "#services" },
  { label: "About", href: "#about" },
];
