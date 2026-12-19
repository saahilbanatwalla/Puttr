/*
  Simple drawings of each lie, in Puttr's colours. Decorative: the words beside them carry the meaning.
  The target is drawn to the right (a right-hander's view from behind the ball, side-on).
*/
const SKY = "#164a23";
const TURF = "#3f9a46";
const TURF_DARK = "#2a7a35";
const SAND = "#e8d3a2";
const BALL = "#ffffff";
const FLAG = "#c8f94a";

function Flag({ x, y }: { x: number; y: number }) {
  return (
    <g>
      <line x1={x} y1={y} x2={x} y2={y - 46} stroke="#fff" strokeWidth="2.5" strokeLinecap="round" />
      <path d={`M${x} ${y - 46} l20 7 l-20 7z`} fill={FLAG} />
    </g>
  );
}

export default function LieArt({ id }: { id: string }) {
  return (
    <svg viewBox="0 0 320 120" className="block h-auto w-full" aria-hidden="true">
      <rect width="320" height="120" rx="18" fill={SKY} />
      {id === "fairway" && (
        <>
          <path d="M0 84 H320 V120 H0z" fill={TURF} />
          {[0, 64, 128, 192, 256].map((x) => <rect key={x} x={x} y="84" width="32" height="36" fill={TURF_DARK} opacity="0.55" />)}
          <circle cx="110" cy="78" r="6.5" fill={BALL} />
          <Flag x={262} y={84} />
        </>
      )}
      {id === "rough" && (
        <>
          <path d="M0 84 H320 V120 H0z" fill={TURF_DARK} />
          <circle cx="110" cy="80" r="6.5" fill={BALL} />
          {Array.from({ length: 34 }, (_, i) => {
            const x = 8 + i * 9.4, h = 14 + ((i * 7) % 11);
            return <path key={i} d={`M${x} 86 q${(i % 2 ? 3 : -3)} ${-h / 2} ${(i % 2 ? 6 : -2)} ${-h}`} stroke={TURF} strokeWidth="2.4" fill="none" strokeLinecap="round" />;
          })}
          <Flag x={262} y={84} />
        </>
      )}
      {id === "bunker" && (
        <>
          <path d="M0 74 H70 Q110 104 160 104 Q215 104 240 74 H320 V120 H0z" fill={TURF} />
          <path d="M70 74 Q110 104 160 104 Q215 104 240 74 Q230 116 160 116 Q90 116 70 74z" fill={SAND} />
          <path d="M70 74 Q110 104 160 104 Q215 104 240 74" stroke={TURF_DARK} strokeWidth="3" fill="none" />
          <circle cx="150" cy="99" r="6.5" fill={BALL} />
          <Flag x={286} y={74} />
        </>
      )}
      {id === "uphill" && (
        <>
          <path d="M0 108 L320 52 V120 H0z" fill={TURF} />
          <circle cx="120" cy={108 - (120 * 56) / 320 - 7} r="6.5" fill={BALL} />
          <Flag x={276} y={108 - (276 * 56) / 320} />
          <path d="M40 40 l40 -7" stroke="#fff" strokeWidth="2" strokeDasharray="4 4" opacity="0.7" />
          <text x="18" y="30" fill="#fff" fontSize="12" fontWeight="600" opacity="0.85">Ground rises to target</text>
        </>
      )}
      {id === "downhill" && (
        <>
          <path d="M0 52 L320 108 V120 H0z" fill={TURF} />
          <circle cx="120" cy={52 + (120 * 56) / 320 - 7} r="6.5" fill={BALL} />
          <Flag x={276} y={52 + (276 * 56) / 320} />
          <text x="18" y="30" fill="#fff" fontSize="12" fontWeight="600" opacity="0.85">Ground falls to target</text>
        </>
      )}
    </svg>
  );
}
