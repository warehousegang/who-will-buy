import { pct } from "../copy";
import type { Results } from "../results";
import { Section } from "./Stub";

const BAR_W = 160;

function RangeBar({ low, middle, high }: { low: number; middle: number; high: number }) {
  return (
    <svg role="img" aria-label={`Range from ${pct(low, 0)} to ${pct(high, 0)}`} viewBox={`0 0 ${BAR_W} 12`} width={BAR_W} height={12}>
      <rect x={0} y={4} width={BAR_W} height={4} fill="#e4e0d6" />
      <rect x={low * BAR_W} y={2} width={Math.max((high - low) * BAR_W, 1)} height={8} fill="#5b6f8a" />
      <line x1={middle * BAR_W} x2={middle * BAR_W} y1={0} y2={12} stroke="#1f3a2e" strokeWidth={2} />
    </svg>
  );
}

export function Uncertainty({ results }: { results: Results }) {
  const { auc, brier, abstain, examples, examples_note } = results.uncertainty;
  return (
    <Section id="uncertainty" title="How sure is it?">
      <p>
        This section shows how much to trust each number. A score from one test set is a single draw, so
        we give a <em>95% interval</em>: a range that would hold the true value in about 95 of 100
        repeats.
      </p>
      <ul>
        <li>
          AUC {auc.point.toFixed(2)}, likely between {auc.low.toFixed(2)} and {auc.high.toFixed(2)}.
        </li>
        <li>
          Brier score {brier.point.toFixed(3)}, likely between {brier.low.toFixed(3)} and{" "}
          {brier.high.toFixed(3)}.
        </li>
      </ul>
      <h3>Five example customers</h3>
      <p>{examples_note} Recency is months since the last purchase; history is dollars spent before.</p>
      <div>
        {examples.map((e, i) => (
          <div key={i} className="card" data-testid="customer-card">
            <strong>Customer {i + 1}</strong>
            <div>
              Last bought {e.recency} months ago, spent ${e.history.toFixed(2)} in the past
            </div>
            <div>
              Visit chance: {pct(e.low, 0)} to {pct(e.high, 0)}
            </div>
            <RangeBar low={e.low} middle={e.middle} high={e.high} />
          </div>
        ))}
      </div>
      <h3>Too close to call</h3>
      <p>
        When the chance sits near the threshold, the model can say "I'm not sure" instead. It abstains on{" "}
        {pct(abstain.abstained)} of customers. On the rest, precision is {pct(abstain.precision)} (of those
        flagged, the share who visit) and recall is {pct(abstain.recall)} (of all visitors, the share
        found). Saying "I'm not sure" beats a confident wrong answer, because a wrong answer costs
        money and you cannot tell it from a right one.
      </p>
      <p className="plain">
        <strong>In plain English:</strong> every score is a best guess with a margin around it, and the
        model can admit when a case is a coin flip.
      </p>
      <p className="plain">
        <strong>Why it matters for a sales team:</strong> send the sure cases straight to action, and
        give the unsure ones a cheap test or a human look.
      </p>
    </Section>
  );
}
