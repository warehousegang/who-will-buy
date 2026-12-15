import { BarChart } from "../charts/BarChart";
import { pct } from "../copy";
import type { Results } from "../results";
import { Section } from "./Stub";

export function Baselines({ results }: { results: Results }) {
  const { baselines, meta } = results;
  return (
    <Section id="baselines" title="Bars to beat">
      <p>
        This section shows the simple rules a model has to beat. A <em>baseline</em> is a simple rule
        a model has to beat, or it isn't worth having.
      </p>
      <p>
        We score each rule with <em>AUC</em>, a number from 0 to 1 for how well it puts people who
        visit ahead of people who don't. 0.5 is a coin flip and 1 is perfect. These scores come from
        the test set, the customers we held back.
      </p>
      <BarChart bars={baselines.map((b) => ({ label: b.name, value: b.auc }))} max={1} />
      <p>
        "Nobody visits" is right about {pct(1 - meta.visit_rate, 0)} of the time and still useless:
        it never finds a single visitor. That is why <em>accuracy</em>, the share of guesses that are
        right, can mislead when one outcome is much more common than the other.
      </p>
      <p className="plain">
        <strong>In plain English:</strong> before trusting a model, check it does better than a rule
        anyone could write in a minute.
      </p>
      <p className="plain">
        <strong>Why it matters for a sales team:</strong> if a model barely beats a simple rule, it
        is not worth the cost of running it.
      </p>
    </Section>
  );
}
