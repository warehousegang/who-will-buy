import { useMemo, useState, type KeyboardEvent, type MouseEvent } from "react";
import { C, CYCLE, MONO, useInView } from "./theme";

export interface Series {
  name: string;
  points: [number, number][];
  dashed?: boolean;
  /** Any CSS color. Without one, series cycle cyan, violet, pink, grey. */
  color?: string;
}

interface Props {
  series: Series[];
  xLabel: string;
  yLabel: string;
  diagonal?: boolean;
  /** Text placed on the diagonal. */
  diagonalLabel?: string;
  highlight?: { x: number; y: number; label: string };
  /** Chips under the chart: true uses the series names, a list or a map (series name to shown name) renames them. */
  legend?: boolean | string[] | Record<string, string>;
}

const W = 480;
const H = 320;
const M = { l: 48, r: 12, t: 12, b: 40 };
const sx = (x: number) => M.l + x * (W - M.l - M.r);
const sy = (y: number) => H - M.b - y * (H - M.t - M.b);
const DIAG_ANGLE = (Math.atan2(sy(0) - sy(1), sx(1) - sx(0)) * 180) / Math.PI;

/** Line chart on a 0 to 1 square. Scales to its container through the viewBox. */
export function LineChart({ series, xLabel, yLabel, diagonal, diagonalLabel, highlight, legend }: Props) {
  const { ref, shown, animate } = useInView<SVGSVGElement>();
  const [active, setActive] = useState<number | null>(null);
  const colorOf = (s: Series, i: number) => s.color ?? CYCLE[i % CYCLE.length];

  // Every distinct x in the data, in order: the stops for the arrow keys.
  const xs = useMemo(() => [...new Set(series.flatMap((s) => s.points.map((p) => p[0])))].sort((a, b) => a - b), [series]);
  const nearest = <T,>(items: T[], at: (t: T) => number, v: number) => items.reduce((b, t) => (Math.abs(at(t) - v) < Math.abs(at(b) - v) ? t : b));
  const cursor = active !== null && xs.length ? xs[Math.min(active, xs.length - 1)] : null;
  const hits = series.flatMap((s, i) => {
    if (cursor === null || !s.points.length) return [];
    const [x, y] = nearest(s.points, (q) => q[0], cursor);
    return [{ name: s.name, color: colorOf(s, i), x, y }];
  });

  const onMove = (e: MouseEvent<SVGSVGElement>) => {
    const r = e.currentTarget.getBoundingClientRect();
    if (!r.width || !xs.length) return;
    setActive(xs.indexOf(nearest(xs, (v) => v, (((e.clientX - r.left) / r.width) * W - M.l) / (W - M.l - M.r))));
  };
  const onKey = (e: KeyboardEvent<SVGSVGElement>) => {
    const d = { ArrowRight: 1, ArrowUp: 1, ArrowLeft: -1, ArrowDown: -1 }[e.key];
    if (!d || !xs.length) return;
    e.preventDefault();
    setActive(Math.min(Math.max((active ?? 0) + d, 0), xs.length - 1));
  };

  const label =
    `Line chart of ${yLabel} against ${xLabel}. Lines: ${series.map((s) => `${s.name} (${s.points.length} points)`).join(", ")}.` +
    (highlight ? ` Highlighted point: ${highlight.label} at ${highlight.x.toFixed(2)}, ${highlight.y.toFixed(2)}.` : "");
  const ticks = [0, 0.25, 0.5, 0.75, 1];
  const shownName = (s: Series, i: number) => (Array.isArray(legend) ? legend[i] : typeof legend === "object" ? legend[s.name] : undefined) ?? s.name;
  const chips = legend ? series.map((s, i) => ({ key: s.name, color: colorOf(s, i), text: shownName(s, i) })) : [];
  const tipX = cursor === null ? 0 : (sx(cursor) / W) * 100;

  return (
    <div style={{ position: "relative" }}>
      <svg ref={ref} role="img" aria-label={label} viewBox={`0 0 ${W} ${H}`} tabIndex={0} style={{ width: "100%", height: "auto" }}
        onMouseMove={onMove} onMouseLeave={() => setActive(null)} onFocus={() => setActive((a) => a ?? 0)} onBlur={() => setActive(null)} onKeyDown={onKey}
      >
        {ticks.map((t) => (
          <g key={t} fontSize="11" fill={C.muted} fontFamily={MONO}>
            <line x1={sx(0)} x2={sx(1)} y1={sy(t)} y2={sy(t)} stroke={C.line} />
            <text x={M.l - 6} y={sy(t) + 4} textAnchor="end">{t}</text>
            <text x={sx(t)} y={H - M.b + 16} textAnchor="middle">{t}</text>
          </g>
        ))}
        {diagonal && (
          <g>
            <line x1={sx(0)} y1={sy(0)} x2={sx(1)} y2={sy(1)} stroke={C.subtle} strokeWidth={1.5} strokeDasharray="5 4" />
            {diagonalLabel && (
              <text transform={`translate(${sx(0.5)} ${sy(0.5)}) rotate(${DIAG_ANGLE}) translate(0 -7)`} textAnchor="middle" fontSize="11" fill={C.muted}>{diagonalLabel}</text>
            )}
          </g>
        )}
        {series.map((s, i) => (
          <polyline
            key={s.name}
            fill="none" stroke={colorOf(s, i)} strokeWidth={2.5} strokeLinejoin="round" strokeLinecap="round"
            pathLength={s.dashed ? undefined : 1}
            strokeDasharray={s.dashed ? "5 4" : 1}
            style={{ strokeDashoffset: s.dashed || shown ? 0 : 1, opacity: s.dashed && !shown ? 0 : 1, transition: animate ? "stroke-dashoffset 1100ms ease-out, opacity 1100ms ease-out" : undefined }}
            points={s.points.map(([x, y]) => `${sx(x)},${sy(y)}`).join(" ")}
          />
        ))}
        {highlight && (
          <g>
            <circle className="glow" cx={sx(highlight.x)} cy={sy(highlight.y)} r={10} fill={C.pink} fillOpacity={0.25} style={{ filter: `drop-shadow(0 0 6px ${C.pink})` }} />
            <circle cx={sx(highlight.x)} cy={sy(highlight.y)} r={4.5} fill={C.pink} />
            <text x={sx(highlight.x) + 14} y={sy(highlight.y) - 12} fontSize="11" fill={C.text}>{highlight.label}</text>
          </g>
        )}
        {cursor !== null && (
          <g pointerEvents="none">
            <line x1={sx(cursor)} x2={sx(cursor)} y1={sy(0)} y2={sy(1)} stroke={C.subtle} />
            {hits.map((h) => (
              <circle key={h.name} cx={sx(h.x)} cy={sy(h.y)} r={4} fill={h.color} stroke={C.text} strokeWidth={1.5} />
            ))}
          </g>
        )}
        <text x={(M.l + W - M.r) / 2} y={H - 6} textAnchor="middle" fontSize="12" fill={C.muted}>{xLabel}</text>
        <text transform={`translate(12 ${H / 2}) rotate(-90)`} textAnchor="middle" fontSize="12" fill={C.muted}>{yLabel}</text>
      </svg>
      {cursor !== null && (
        <div
          role="tooltip"
          style={{ position: "absolute", top: 8, left: `${tipX}%`, transform: tipX > 60 ? "translateX(calc(-100% - 10px))" : "translateX(10px)", pointerEvents: "none", padding: "6px 10px", borderRadius: 8, border: `1px solid ${C.line}`, background: "var(--panel, #111a2b)", color: C.text, fontFamily: MONO, fontSize: 12, whiteSpace: "nowrap" }}
        >
          <div style={{ color: C.muted }}>{xLabel} {cursor.toFixed(2)}</div>
          {hits.map((h) => (
            <div key={h.name}>
              <span style={{ color: h.color }}>●</span> {h.name} {h.y.toFixed(2)}
            </div>
          ))}
        </div>
      )}
      {chips.length > 0 && (
        <div style={{ display: "flex", flexWrap: "wrap", gap: "6px 14px", marginTop: 8, fontSize: 13, color: C.muted }}>
          {chips.map((c) => (
            <span key={c.key} style={{ display: "inline-flex", alignItems: "center", gap: 6 }}>
              <span aria-hidden="true" style={{ width: 10, height: 10, borderRadius: "50%", background: c.color }} />
              {c.text}
            </span>
          ))}
        </div>
      )}
    </div>
  );
}
