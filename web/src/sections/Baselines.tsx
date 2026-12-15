import { BarChart } from "../charts/BarChart";
import { pct } from "../copy";
import type { Results } from "../results";
import { Takeaways } from "../Takeaways";
import { Section } from "./Stub";

export function Baselines({ results }: { results: Results }) {
  const { baselines, meta } = results;
  return (
    <Section id="baselines" title="Bars to beat">
      <p className="lede">
        Before training anything, I set the bar: simple rules any model has to beat. A{" "}
        <em>baseline</em> is one of those rules. If a model can't beat it, it isn't worth having.
      </p>
      <p>
        I score each rule with <em>AUC</em>, a number from 0 to 1 for how well it puts people who
        visit ahead of people who don't. 0.5 is a coin flip and 1 is perfect. These scores come from
        the test set, the customers I held back.
      </p>
      <BarChart bars={baselines.map((b) => ({ label: b.name, value: b.auc, color: "var(--grey)" }))} max={1} />
      <div className="card callout">
        <p>
          "Nobody visits" is right about {pct(1 - meta.visit_rate, 0)} of the time and still useless:
          it never finds a single visitor. That is why <em>accuracy</em>, the share of guesses that
          are right, can mislead when one outcome is much more common than the other.
        </p>
      </div>
      <Takeaways
        plain="Before trusting a model, check it does better than a rule anyone could write in a minute."
        sales="If a model barely beats a simple rule, it is not worth the cost of running it."
      />
    </Section>
  );
}
