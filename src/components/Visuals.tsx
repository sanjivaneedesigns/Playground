import type { VisualName } from "@/content/site";

/** Line drawings for the folders that have no screenshots yet. */
const line = { fill: "none", stroke: "#111", strokeWidth: 1.5 } as const;

function Plan() {
  return (
    <svg viewBox="0 0 640 440" aria-hidden className="h-full w-full">
      <defs>
        <pattern id="grid" width="20" height="20" patternUnits="userSpaceOnUse">
          <circle cx="1" cy="1" r=".9" fill="#111" opacity=".35" />
        </pattern>
      </defs>
      <rect width="640" height="440" fill="url(#grid)" />
      <g {...line} strokeWidth={5} strokeLinecap="square">
        <path d="M110 90H360V60H530V360H400M340 360H110V250M110 190V90M360 90V170M360 230V360M110 220H200M260 220H360M360 200H440M500 200H530" />
      </g>
      <g {...line}>
        <path d="M400 360A60 60 0 0 0 340 300V360M110 250A60 60 0 0 0 170 190H110M200 220A60 60 0 0 1 260 160V220M440 200A60 60 0 0 0 500 260V200" />
        <path d="M110 40H530M110 32V48M360 32V48M530 32V48M70 90V360M62 90H78M62 220H78M62 360H78" />
        <rect x="140" y="112" width="86" height="58" />
        <path d="M140 132H226M183 112V132" />
        <rect x="392" y="84" width="112" height="34" />
        <circle cx="420" cy="101" r="9" /><circle cx="448" cy="101" r="9" />
        <rect x="150" y="270" width="96" height="56" rx="8" />
        <path d="M150 290H246" />
        <circle cx="452" cy="306" r="30" />
      </g>
      <g fill="#111">
        <rect x="560" y="60" width="50" height="20" /><rect x="560" y="124" width="50" height="20" />
      </g>
      <g fill="#fbfbf8" stroke="#111" strokeWidth="1.5">
        <rect x="560" y="80" width="50" height="34" /><rect x="560" y="144" width="50" height="52" /><rect x="560" y="206" width="50" height="34" />
      </g>
      <path d="M568 92H600M568 102H590M568 158H602M568 170H594M568 182H598M568 218H600M568 228H584" {...line} />
    </svg>
  );
}

function Phones() {
  return (
    <svg viewBox="0 0 640 440" aria-hidden className="h-full w-full">
      <g stroke="#111" strokeWidth="1.5" fill="#fbfbf8">
        <rect x="58" y="104" width="172" height="350" rx="24" />
        <rect x="410" y="104" width="172" height="350" rx="24" />
        <rect x="222" y="42" width="196" height="410" rx="28" fill="#111" />
      </g>
      <g {...line}>
        <rect x="78" y="138" width="132" height="78" rx="8" />
        <path d="M78 164H210M92 196H130" />
        <path d="M78 246H210M78 282H210M78 318H210M78 354H210M78 390H210" />
        <path d="M112 264H160M112 300H150M112 336H168M112 372H146" />
        <circle cx="92" cy="264" r="8" /><circle cx="92" cy="300" r="8" /><circle cx="92" cy="336" r="8" /><circle cx="92" cy="372" r="8" />
        <path d="M430 262L454 236L478 248L506 200L534 214L562 164" strokeWidth="3" />
        <path d="M430 282H562M430 150V282" />
        <rect x="430" y="310" width="60" height="60" rx="8" /><rect x="502" y="310" width="60" height="60" rx="8" />
      </g>
      <g fill="none" stroke="#fbfbf8" strokeWidth="1.5">
        <rect x="296" y="56" width="48" height="12" rx="6" />
        <circle cx="320" cy="168" r="62" />
        <circle cx="320" cy="168" r="46" strokeWidth="14" strokeDasharray="180 110" />
        <rect x="244" y="262" width="104" height="40" rx="14" />
        <rect x="292" y="316" width="104" height="40" rx="14" fill="#fbfbf8" />
        <path d="M258 278H332M258 288H308" />
        <rect x="244" y="378" width="152" height="36" rx="18" />
      </g>
      <path d="M306 332H382M306 342H352" {...line} />
    </svg>
  );
}

const notes = [
  [70, 56, 0], [146, 50, 1], [222, 60, 0], [92, 132, 0], [168, 138, 0],
  [352, 52, 0], [428, 58, 0], [504, 50, 1], [376, 134, 1], [452, 130, 0],
];

function Wall() {
  return (
    <svg viewBox="0 0 640 440" aria-hidden className="h-full w-full">
      <g {...line}>
        <rect x="40" y="26" width="560" height="196" />
        <path d="M320 26V222" strokeDasharray="5 6" />
      </g>
      {notes.map(([x, y, dark], i) => (
        <g key={i} transform={`rotate(${((i * 37) % 9) - 4} ${x + 30} ${y + 30})`}>
          <rect x={x} y={y} width="62" height="62" fill={dark ? "#111" : "#fbfbf8"} stroke="#111" strokeWidth="1.5" />
          <path d={`M${x + 10} ${y + 20}H${x + 50}M${x + 10} ${y + 31}H${x + 42}M${x + 10} ${y + 42}H${x + 47}`} stroke={dark ? "#fbfbf8" : "#111"} strokeWidth="1.5" />
        </g>
      ))}
      <path d="M222 112C280 180 330 180 376 160" {...line} strokeDasharray="3 5" />
      <g fill="#fbfbf8" stroke="#111" strokeWidth="1.5">
        <path d="M120 330L190 270H450L520 330L560 440H80Z" />
        {[150, 250, 350, 450].map((x) => (
          <g key={x}>
            <path d={`M${x - 34} 440V410Q${x - 34} 376 ${x} 376Q${x + 34} 376 ${x + 34} 410V440`} fill="#111" />
            <circle cx={x + 4} cy="350" r="21" />
          </g>
        ))}
        <path d="M220 292H272L262 318H204ZM330 284H372L380 306H332Z" />
      </g>
    </svg>
  );
}

function Blank() {
  return (
    <svg viewBox="0 0 640 440" preserveAspectRatio="none" aria-hidden className="h-full w-full">
      <path d="M0 0L640 440M640 0L0 440" {...line} vectorEffect="non-scaling-stroke" />
    </svg>
  );
}

const all: Record<VisualName, () => React.ReactNode> = { plan: Plan, phones: Phones, wall: Wall, blank: Blank };

export default function Visual({ name }: { name: VisualName }) {
  const Drawing = all[name];
  return <Drawing />;
}
