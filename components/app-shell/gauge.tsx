// The half circle with a needle: ONE drawing for every gauge of the app (the actions of a Growth Plan; how much of a
// risk assessment is the educator's own). Who uses it says what the number means.

const ARC = Math.PI * 68;

export function Gauge({ percent, label, fill = "stroke-nq-acc" }: { percent: number; label: string; /** The colour of the filled part (a stroke class). */ fill?: string }) {
  return (
    <svg width="104" height="64" viewBox="0 0 160 96" role="img" aria-label={label}>
      <path d="M12 84 A68 68 0 0 1 148 84" fill="none" strokeWidth="12" strokeLinecap="round" className="stroke-nq-line" />
      <path
        d="M12 84 A68 68 0 0 1 148 84"
        fill="none"
        strokeWidth="12"
        strokeLinecap="round"
        className={fill}
        strokeDasharray={`${(percent / 100) * ARC} ${ARC + 1}`}
      />
      <g style={{ transformOrigin: "80px 84px", transform: `rotate(${percent * 1.8 - 90}deg)`, transition: "transform .5s" }}>
        <line x1="80" y1="84" x2="80" y2="30" strokeWidth="3" strokeLinecap="round" className="stroke-nq-ink" />
      </g>
      <circle cx="80" cy="84" r="5" className="fill-nq-ink" />
    </svg>
  );
}
