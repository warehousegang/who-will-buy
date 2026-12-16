import { C, MONO } from "../charts/theme";
import { pct } from "../copy";
import type { Results } from "../results";
import { Takeaways } from "../Takeaways";
import { Section } from "./Stub";

const W = 200;
const SCALE_MAX = 0.4;

interface RangeProps {
  low: number;
  middle: number;
  high: number;
  /** The scale runs from 0 to this value; marks past it are clamped to the edge. */
  max: number;
  label: string;
  base?: number;
}

/** A thin interval bar: the range as a band, the best guess as a tick, an optional faint reference line. */
function RangeBar({ low, middle, high, max, label, base }: RangeProps) {
  const x = (v: number) => (Math.min(Math.max(v, 0), max) / max) * W;
  return (
    <svg role="img" aria-label={label} viewBox={`0 0 ${W} 14`} style={{ width: "100%", height: "auto", display: "block" }}>
      <rect x={0} y={5} width={W} height={4} rx={2} style={{ fill: C.line }} />
      {base !== undefined && <line x1={x(base)} x2={x(base)} y1={0} y2={14} strokeDasharray="2 2" style={{ stroke: C.muted, opacity: 0.6 }} />}
      <rect x={x(low)} y={3} width={Math.max(x(high) - x(low), 2)} height={8} rx={3} style={{ fill: C.cyan, opacity: 0.85 }} />
      <line x1={x(middle)} x2={x(middle)} y1={1} y2={13} strokeWidth={2} style={{ stroke: C.text }} />
    </svg>
  );
}

const grid = (min: string) => ({ display: "grid", gap: "0.75rem", gridTemplateColumns: `repeat(auto-fit, minmax(${min}, 1fr))` });

export function Uncertainty({ results }: { results: Results }) {
  const { auc, brier, abstain, examples, examples_note } = results.uncertainty;
  const base = results.meta.visit_rate;
  return (
    <Section id="uncertainty" title="How sure is it?">
      <p className="lede">
        One test set gives one draw of each score, so I report a <em>95% interval</em> with every
        number: a range that would hold the true value in about 95 of 100 repeats.
      </p>
      <div className="stat-grid">
        <div className="stat">
          <span className="stat-value">{auc.point.toFixed(2)}</span>
          <span className="stat-label">AUC, 95% range {auc.low.toFixed(2)} to {auc.high.toFixed(2)}</span>
          <RangeBar low={auc.low} middle={auc.point} high={auc.high} max={1} label={`AUC range ${auc.low.toFixed(2)} to ${auc.high.toFixed(2)} on a scale 0 to 1`} />
        </div>
        <div className="stat">
          <span className="stat-value">{brier.point.toFixed(3)}</span>
          <span className="stat-label">Brier score, 95% range {brier.low.toFixed(3)} to {brier.high.toFixed(3)}</span>
          <RangeBar low={brier.low} middle={brier.point} high={brier.high} max={0.5} label={`Brier range ${brier.low.toFixed(3)} to ${brier.high.toFixed(3)} on a scale 0 to 0.5`} />
        </div>
      </div>
      <h3>Five example customers</h3>
      <p>
        I give each customer a range, not a single number. {examples_note} Each bar runs from 0% to 40%,
        the tick is the best guess and the dashed line is the base visit rate, {pct(base)}.
      </p>
      <div style={grid("13rem")}>
        {examples.map((e, i) => (
          <div key={i} className="card" data-testid="customer-card">
            <strong>Customer {i + 1}</strong>
            <div style={{ fontFamily: MONO, fontSize: "0.85rem", margin: "0.4rem 0" }}>
              {e.recency} months since last buy
              <br />${e.history.toFixed(2)} spent before
            </div>
            <div>
              Visit chance: {pct(e.low, 0)} to {pct(e.high, 0)}
            </div>
            <RangeBar low={e.low} middle={e.middle} high={e.high} max={SCALE_MAX} base={base} label={`Visit chance ${pct(e.low, 0)} to ${pct(e.high, 0)} on a scale 0% to 40%`} />
          </div>
        ))}
      </div>
      <div className="card" data-testid="abstain-card" style={{ marginTop: "1.5rem" }}>
        <h3 style={{ marginTop: 0 }}>Too close to call</h3>
        <p>
          When the chance sits near the threshold, I let the model say "I'm not sure" instead of
          guessing. A confident wrong answer costs money and looks the same as a right one.
        </p>
        <div style={{ display: "flex", flexWrap: "wrap", gap: "1.5rem", alignItems: "center" }}>
          <div>
            <span className="stat-value">{pct(abstain.abstained)}</span>
            <span className="stat-label">of customers left undecided</span>
          </div>
          <div style={{ flex: 1, minWidth: "14rem" }}>
            On the rest, precision is {pct(abstain.precision)} (of those flagged, the share who visit)
            and recall is {pct(abstain.recall)} (of all visitors, the share found).
          </div>
        </div>
      </div>
      <Takeaways
        plain="Every score is a best guess with a margin around it, and the model can admit when a case is a coin flip."
        sales="Send the sure cases straight to action, and give the unsure ones a cheap test or a human look."
      />
    </Section>
  );
}
