export interface Bar {
  label: string;
  value: number;
  low?: number;
  high?: number;
}

const W = 480;
const ROW = 32;
const M = { l: 150, r: 48, t: 8, b: 8 };

/** Horizontal bars with value labels and optional error bars. Scales through the viewBox. */
export function BarChart({ bars, max }: { bars: Bar[]; max?: number }) {
  const top = max ?? Math.max(...bars.map((b) => b.high ?? b.value), 1e-9);
  const H = M.t + M.b + ROW * bars.length;
  const x = (v: number) => M.l + (Math.max(v, 0) / top) * (W - M.l - M.r);
  const label = `Bar chart. ${bars.map((b) => `${b.label}: ${b.value.toFixed(2)}`).join("; ")}.`;
  return (
    <svg role="img" aria-label={label} viewBox={`0 0 ${W} ${H}`} style={{ width: "100%", height: "auto" }}>
      {bars.map((b, i) => {
        const y = M.t + i * ROW;
        const mid = y + ROW / 2;
        return (
          <g key={b.label} fontSize="12" fill="#333">
            <text x={M.l - 8} y={mid + 4} textAnchor="end">{b.label}</text>
            <rect x={M.l} y={y + 6} width={x(b.value) - M.l} height={ROW - 12} fill="#1f3a2e" />
            {b.low !== undefined && b.high !== undefined && (
              <g stroke="#b5651d" strokeWidth={2}>
                <line className="errbar" x1={x(b.low)} x2={x(b.high)} y1={mid} y2={mid} />
                <line x1={x(b.low)} x2={x(b.low)} y1={mid - 4} y2={mid + 4} />
                <line x1={x(b.high)} x2={x(b.high)} y1={mid - 4} y2={mid + 4} />
              </g>
            )}
            <text x={x(b.high ?? b.value) + 6} y={mid + 4}>{b.value.toFixed(2)}</text>
          </g>
        );
      })}
    </svg>
  );
}
