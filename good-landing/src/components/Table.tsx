import type { CSSProperties, ReactNode } from "react";

/** Sizes are in cat units. `--u` is how big the cat is on this screen. */
const size = (w: number): CSSProperties => ({ width: `calc(${w}px * var(--u, 0.8))` });

const line = { fill: "none", stroke: "#14130f", strokeLinecap: "round", strokeLinejoin: "round" } as const;
const solid = { ...line, fill: "#f4efe2", strokeWidth: 2.6 };
const leaf = { ...solid, fill: "#c3d3a0" };

function Prop({ name, w, box, children }: { name: string; w: number; box: string; children: ReactNode }) {
  return (
    <svg data-prop={name} className="prop" style={size(w)} viewBox={box} overflow="visible">
      {children}
    </svg>
  );
}

const leaves = [
  [164, 60, -35, 1.15], [66, 100, -140, 1.2], [204, 108, -20, 1.1], [108, 56, -115, 1],
  [96, 132, 175, 0.9], [178, 136, 20, 0.95], [150, 88, -60, 0.8], [120, 150, -160, 0.7],
];

function Plant() {
  return (
    <svg className="absolute bottom-full left-[3%] md:left-[5%]" style={size(170)} viewBox="6 0 252 283" overflow="visible">
      <path d="M132 196C128 150 138 110 164 60M132 170C112 140 86 130 66 100M134 140C158 128 184 128 204 108M140 112C128 90 112 80 108 56" {...line} strokeWidth="2.6" />
      {leaves.map(([x, y, turn, k], i) => (
        <g key={i} transform={`translate(${x} ${y}) rotate(${turn}) scale(${k})`}>
          <path d="M0 0C10 -20 40 -22 56 -2C40 18 12 18 0 0Z" {...leaf} />
          <path d="M0 0C18 -3 34 -3 52 -2M14 -2L24 -12M26 -2L38 -11M16 -2L26 8M30 -2L40 8" {...line} strokeWidth="1.3" />
        </g>
      ))}
      <path d="M92 204H176L166 282H102Z" {...solid} fill="#ee6c45" strokeWidth="3" />
      <path d="M88 196H180V210H88Z" {...solid} fill="#ee6c45" strokeWidth="3" />
    </svg>
  );
}

function Books() {
  return (
    <svg className="absolute bottom-full left-[21%] hidden md:block" style={size(196)} viewBox="46 202 228 79" overflow="visible">
      <path d="M48 246L250 252V280L52 274Z" {...solid} fill="#ee6c45" />
      <path d="M250 252L272 240V266L250 280Z" {...solid} fill="#ebe5d4" />
      <path d="M60 256L242 262M60 265L242 271" {...line} strokeWidth="1.2" />
      <path d="M60 214L240 220V250L62 244Z" {...solid} fill="#b9d6e4" />
      <path d="M240 220L262 208V236L240 250Z" {...solid} fill="#ebe5d4" />
      <path d="M72 224L232 230M72 233L232 239" {...line} strokeWidth="1.2" />
      <path d="M60 214L84 204L262 208L240 220Z" {...solid} fill="#14130f" />
    </svg>
  );
}

/** The desk along the bottom of the first screen. The loose things on it are moved by cat/desk.ts. */
export default function Table() {
  return (
    <div aria-hidden className="absolute inset-0">
      <div data-perch="table" className="absolute bottom-[72px] left-0 h-[15px] w-[92%] border-2 border-l-0 border-ink bg-wood md:bottom-[84px] md:w-[86%]">
        <Plant />
        <Books />
      </div>
      <div className="absolute bottom-0 left-[80%] h-[73px] w-4 border-x-2 border-ink bg-wood md:left-[79%] md:h-[85px]" />

      <svg className="absolute left-0 top-0 h-px w-px overflow-visible">
        <path data-thread {...line} strokeWidth="1.8" />
      </svg>
      <Prop name="pencil" w={104} box="0 0 104 13">
        <path d="M14 1.3H92V11.7H14L1.5 6.5Z" {...solid} fill="#f5c04e" strokeWidth="2" />
        <path d="M14 1.3L1.5 6.5L14 11.7Z" {...solid} strokeWidth="2" />
        <path d="M5 5L1.5 6.5L5 8Z" fill="#14130f" />
        <path d="M14 4.8H92M14 8.2H92" {...line} strokeWidth="1" />
        <path d="M92 1.3H99Q102.7 1.3 102.7 6.5Q102.7 11.7 99 11.7H92Z" {...solid} fill="#14130f" strokeWidth="2" />
      </Prop>
      <Prop name="yarn" w={56} box="0 0 56 56">
        <circle cx="28" cy="28" r="26.7" {...solid} fill="#ee6c45" />
        <path d="M5 16C20 19 38 32 46 45M3 28C16 30 27 39 32 53M13 7C28 14 44 25 51 38M4 40C16 35 38 21 50 19M12 48C22 38 38 30 53 31M22 3C33 8 45 13 50 18" {...line} strokeWidth="1.5" />
      </Prop>
      <Prop name="mug" w={86} box="0 0 86 82">
        <path d="M20 18C-4 14 -6 58 26 62M21 28C8 26 8 50 25 53" {...line} strokeWidth="2.6" />
        <path d="M18 9H84L79 70Q78 80 68 80H34Q24 80 23 70Z" {...solid} fill="#b9d6e4" />
        <path d="M18 9C18 -1 84 -1 84 9C84 18 18 18 18 9Z" {...solid} fill="#14130f" />
      </Prop>
    </div>
  );
}
