export interface Series {
  name: string;
  points: [number, number][];
  dashed?: boolean;
}

interface Props {
  series: Series[];
  xLabel: string;
  yLabel: string;
  diagonal?: boolean;
  highlight?: { x: number; y: number; label: string };
}

const W = 480;
const H = 320;
const M = { l: 48, r: 12, t: 12, b: 40 };
const COLORS = ["#1f3a2e", "#8a8a80", "#b5651d", "#5b6f8a"];
const sx = (x: number) => M.l + x * (W - M.l - M.r);
const sy = (y: number) => H - M.b - y * (H - M.t - M.b);

/** Line chart on a 0 to 1 square. Scales to its container through the viewBox. */
export function LineChart({ series, xLabel, yLabel, diagonal, highlight }: Props) {
  const label =
    `Line chart of ${yLabel} against ${xLabel}. Lines: ${series.map((s) => `${s.name} (${s.points.length} points)`).join(", ")}.` +
    (highlight ? ` Highlighted point: ${highlight.label} at ${highlight.x.toFixed(2)}, ${highlight.y.toFixed(2)}.` : "");
  const ticks = [0, 0.25, 0.5, 0.75, 1];
  return (
    <svg role="img" aria-label={label} viewBox={`0 0 ${W} ${H}`} style={{ width: "100%", height: "auto" }}>
      {ticks.map((t) => (
        <g key={t} fontSize="11" fill="#555">
          <line x1={sx(0)} x2={sx(1)} y1={sy(t)} y2={sy(t)} stroke="#e4e0d6" />
          <text x={M.l - 6} y={sy(t) + 4} textAnchor="end">{t}</text>
          <text x={sx(t)} y={H - M.b + 16} textAnchor="middle">{t}</text>
        </g>
      ))}
      {diagonal && <line x1={sx(0)} y1={sy(0)} x2={sx(1)} y2={sy(1)} stroke="#8a8a80" strokeDasharray="5 4" />}
      {series.map((s, i) => (
        <polyline
          key={s.name}
          fill="none"
          stroke={COLORS[i % COLORS.length]}
          strokeWidth={2}
          strokeDasharray={s.dashed ? "5 4" : undefined}
          points={s.points.map(([x, y]) => `${sx(x)},${sy(y)}`).join(" ")}
        />
      ))}
      {highlight && (
        <g>
          <circle cx={sx(highlight.x)} cy={sy(highlight.y)} r={5} fill="#b5651d" />
          <text x={sx(highlight.x) + 8} y={sy(highlight.y) - 8} fontSize="11" fill="#333">{highlight.label}</text>
        </g>
      )}
      <text x={(M.l + W - M.r) / 2} y={H - 6} textAnchor="middle" fontSize="12" fill="#333">{xLabel}</text>
      <text transform={`translate(12 ${H / 2}) rotate(-90)`} textAnchor="middle" fontSize="12" fill="#333">{yLabel}</text>
    </svg>
  );
}
