const line = { fill: "none", stroke: "#14130f", strokeWidth: 2.4, strokeLinecap: "round", strokeLinejoin: "round" } as const;
const paper = { ...line, fill: "#f4efe2" };
const dark = { ...line, fill: "#14130f" };

const star = "M0 -13L3.8 -4.5L13 -3.6L6.2 2.6L8 11.6L0 7L-8 11.6L-6.2 2.6L-13 -3.6L-3.8 -4.5Z";

/** Small drawings for the work that has no screenshot. They move while the card is hovered. */
const art = {
  plan: (
    <>
      <path {...paper} d="M30 18H210V126H30Z" />
      <path {...line} d="M30 46H210M70 46V126M110 46V126M150 46V126" strokeWidth="1.2" />
      <path className="bar" {...dark} d="M42 62H104" strokeWidth="13" />
      <path className="bar bar-2" {...line} stroke="#ee6c45" d="M78 86H158" strokeWidth="13" />
      <path className="bar bar-3" {...dark} d="M120 110H196" strokeWidth="13" />
    </>
  ),
  stars: (
    <>
      <path {...paper} d="M80 10H160Q170 10 170 20V140H70V20Q70 10 80 10Z" />
      <path {...line} d="M106 20H134" />
      <text x="120" y="72" textAnchor="middle" fontSize="34" className="serif" fill="#14130f">4.6</text>
      {[0, 1, 2, 3, 4].map((i) => (
        <g key={i} transform={`translate(${88 + i * 16} 98) scale(.55)`}>
          <path className="star" style={{ transitionDelay: `${i * 70}ms` }} {...line} fill="#f5c04e" strokeWidth="3.6" d={star} />
        </g>
      ))}
    </>
  ),
  code: (
    <>
      <path {...dark} d="M28 20H212V128H28Z" />
      <path {...line} stroke="#f4efe2" d="M28 44H212" />
      <g strokeWidth="6" fill="none" strokeLinecap="round">
        <path className="bar" stroke="#f5c04e" d="M46 62H104" />
        <path className="bar bar-2" stroke="#f4efe2" d="M62 80H150" />
        <path className="bar bar-3" stroke="#b9d6e4" d="M62 98H128" />
        <path className="bar" stroke="#f3c6b6" d="M46 114H86" />
      </g>
    </>
  ),
  coins: (
    <>
      <path {...line} d="M24 128H216" />
      {[[54, 3], [104, 5], [154, 7]].map(([x, n], k) => (
        <g key={x} className="stack" style={{ transitionDelay: `${k * 90}ms` }}>
          {Array.from({ length: n }, (_, i) => (
            <path key={i} {...paper} fill="#f5c04e" d={`M${x} ${122 - i * 12}a20 6 0 0 0 40 0v-6a20 6 0 0 0 -40 0Z`} />
          ))}
        </g>
      ))}
    </>
  ),
  chat: (
    <>
      <path className="say" {...paper} d="M34 24H148Q160 24 160 36V56Q160 68 148 68H62L42 82L46 68H34Q22 68 22 56V36Q22 24 34 24Z" />
      <path {...line} d="M42 40H136M42 54H104" />
      <path className="say say-2" {...dark} d="M106 82H206Q218 82 218 94V110Q218 122 206 122H200L206 138L180 122H106Q94 122 94 110V94Q94 82 106 82Z" />
      {[132, 156, 180].map((x, i) => (
        <circle key={x} className="dot" style={{ animationDelay: `${i * 0.15}s` }} cx={x} cy="102" r="5" fill="#f4efe2" />
      ))}
    </>
  ),
  notes: (
    <>
      {[[30, 24, -8, "#f5c04e"], [92, 16, 5, "#f3c6b6"], [154, 28, -3, "#b9d6e4"], [60, 76, 7, "#c3d3a0"], [126, 72, -6, "#ee6c45"]].map(([x, y, r, fill], i) => (
        <g key={i} transform={`translate(${x} ${y}) rotate(${r} 26 26)`}>
          <g className="note" style={{ transitionDelay: `${i * 60}ms` }}>
            <path {...line} fill={String(fill)} d="M0 0H54V54H0Z" />
            <path {...line} strokeWidth="1.6" d="M10 16H42M10 28H34" />
          </g>
        </g>
      ))}
    </>
  ),
};

export default function Art({ name }: { name: keyof typeof art }) {
  return (
    <svg aria-hidden viewBox="0 0 240 150" className="art mx-auto block w-full max-w-[280px] overflow-visible">
      {art[name]}
    </svg>
  );
}
