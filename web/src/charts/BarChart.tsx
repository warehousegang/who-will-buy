import { useId } from "react";
import { C, MONO, useInView } from "./theme";

export interface Bar {
  label: string;
  value: number;
  low?: number;
  high?: number;
  /** Any CSS color. Defaults to cyan. */
  color?: string;
  /** When any bar is emphasised, the others fade to 0.55. */
  emphasis?: boolean;
}

export interface Band {
  low: number;
  high: number;
  label: string;
}

interface Props {
  bars: Bar[];
  max?: number;
  band?: Band;
  /** Text for the value labels. Default: two decimals. */
  format?: (value: number) => string;
}

const W = 480;
const ROW = 36;
const M = { l: 160, r: 56, t: 26, b: 8 };
const LINE_CHARS = 22;

/** Split a label into at most two lines, breaking at spaces. The words are never dropped. */
function wrap(label: string): string[] {
  const words = label.split(" ");
  let i = 1;
  while (i < words.length - 1 && words.slice(0, i + 1).join(" ").length <= LINE_CHARS) i++;
  return label.length <= LINE_CHARS ? [label] : [words.slice(0, i).join(" "), words.slice(i).join(" ")].filter(Boolean);
}

/** Horizontal bars with value labels, optional error bars and an optional band. Scales through the viewBox. */
export function BarChart({ bars, max, band, format = (v) => v.toFixed(2) }: Props) {
  const uid = useId().replace(/:/g, "");
  const { ref, shown, animate } = useInView<SVGSVGElement>();
  const top = max ?? Math.max(...bars.map((b) => b.high ?? b.value), band?.high ?? 0, 1e-9);
  const H = M.t + M.b + ROW * bars.length;
  const x = (v: number) => M.l + (Math.min(Math.max(v, 0), top) / top) * (W - M.l - M.r);
  const anyEmphasis = bars.some((b) => b.emphasis);
  const label =
    `Bar chart. ${bars.map((b) => `${b.label}: ${format(b.value)}`).join("; ")}.` +
    (band ? ` ${band.label}: ${format(band.low)} to ${format(band.high)}.` : "");
  const fade = animate ? { transition: "opacity 600ms ease 300ms" } : undefined;
  return (
    <svg ref={ref} role="img" aria-label={label} viewBox={`0 0 ${W} ${H}`} style={{ width: "100%", height: "auto" }}>
      <defs>
        {bars.map((b, i) => (
          <linearGradient key={i} id={`${uid}-${i}`} x1="0" x2="1" y1="0" y2="0">
            <stop offset="0" style={{ stopColor: b.color ?? C.cyan, stopOpacity: 0.45 }} />
            <stop offset="1" style={{ stopColor: b.color ?? C.cyan, stopOpacity: 1 }} />
          </linearGradient>
        ))}
      </defs>
      {band && (
        <g>
          <rect className="band" x={x(band.low)} y={M.t - 4} width={Math.max(x(band.high) - x(band.low), 2)} height={H - M.t - M.b + 4} fill={C.pink} fillOpacity={0.2} />
          <text x={Math.min(Math.max((x(band.low) + x(band.high)) / 2, M.l + 40), W - M.r - 20)} y={M.t - 10} textAnchor="middle" fontSize="11" fill={C.pink}>{band.label}</text>
        </g>
      )}
      {bars.map((b, i) => {
        const y = M.t + i * ROW;
        const mid = y + ROW / 2;
        const lines = wrap(b.label);
        const first = mid + 4 - ((lines.length - 1) * 14) / 2;
        return (
          <g key={b.label} fontSize="13" fill={C.text}>
            <text className="bar-label" x={M.l - 10} y={first} textAnchor="end">
              {lines.map((l, k) => (
                <tspan key={k} x={M.l - 10} dy={k === 0 ? 0 : 14}>
                  {k < lines.length - 1 ? l + " " : l}
                </tspan>
              ))}
            </text>
            <g opacity={anyEmphasis && !b.emphasis ? 0.55 : 1}>
              <rect className="bar" x={M.l} y={y + 8} width={Math.max(x(b.value) - M.l, 0)} height={ROW - 16} rx={4} fill={`url(#${uid}-${i})`}
                style={{ transform: `scaleX(${shown ? 1 : 0})`, transformBox: "fill-box", transformOrigin: "left center", transition: animate ? `transform 700ms cubic-bezier(.2,.8,.2,1) ${i * 60}ms` : undefined }}
              />
            </g>
            {b.low !== undefined && b.high !== undefined && (
              <g stroke={C.text} strokeWidth={2} strokeLinecap="round" opacity={shown ? 1 : 0} style={fade}>
                <line className="errbar" x1={x(b.low)} x2={x(b.high)} y1={mid} y2={mid} />
                <line x1={x(b.low)} x2={x(b.low)} y1={mid - 4} y2={mid + 4} />
                <line x1={x(b.high)} x2={x(b.high)} y1={mid - 4} y2={mid + 4} />
              </g>
            )}
            <text x={x(b.high ?? b.value) + 8} y={mid + 4} fontSize="12" fontFamily={MONO} opacity={shown ? 1 : 0} style={fade}>{format(b.value)}</text>
          </g>
        );
      })}
    </svg>
  );
}
