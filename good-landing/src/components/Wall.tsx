const line = { fill: "none", stroke: "#14130f", strokeWidth: 2.4, strokeLinecap: "round", strokeLinejoin: "round" } as const;

/** The wall behind the table: a window with the sun going by, and a lamp. Wide screens only. */
export default function Wall() {
  return (
    <svg aria-hidden viewBox="0 0 460 560" className="absolute bottom-[99px] right-[9%] hidden h-[min(66svh,620px)] max-w-[36vw] md:block" preserveAspectRatio="xMidYMax meet">
      {/* Sky through an arched window. */}
      <path d="M60 470V190C60 92 136 20 230 20S400 92 400 190V470Z" fill="#b9d6e4" />
      <g className="turning" style={{ transformOrigin: "296px 176px" }}>
        {Array.from({ length: 12 }, (_, i) => (
          <path key={i} d="M296 118V100" {...line} stroke="#14130f" strokeWidth="3" transform={`rotate(${i * 30} 296 176)`} />
        ))}
      </g>
      <circle cx="296" cy="176" r="44" {...line} fill="#f5c04e" />
      <path d="M60 396C110 340 150 352 196 386C250 330 320 318 400 384V470H60Z" {...line} fill="#c3d3a0" />
      <path d="M118 210Q128 190 148 198Q160 176 184 190Q206 188 202 210Z" {...line} fill="#f4efe2" />
      <path d="M60 470V190C60 92 136 20 230 20S400 92 400 190V470Z" {...line} strokeWidth="9" stroke="#f4efe2" />
      <path d="M60 470V190C60 92 136 20 230 20S400 92 400 190V470ZM230 20V470M60 260H400" {...line} />
      <path d="M36 470H424V492H36Z" {...line} fill="#d89b63" />
    </svg>
  );
}
