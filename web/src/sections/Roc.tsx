import { pct } from "../copy";
import { LineChart, type Series } from "../charts/LineChart";
import type { Results } from "../results";
import { Takeaways } from "../Takeaways";
import { Section } from "./Stub";

const NAMES: Record<string, string> = {
  logistic: "Logistic regression",
  boosting: "Gradient boosting",
  neural_net: "Neural network",
};
const BASELINE = "Recent buyers come back (baseline)";

export function Roc({ results }: { results: Results }) {
  const { best_baseline, ...models } = results.roc;
  const chosen = results.models.chosen;
  const others = ["var(--violet)", "var(--pink)"];
  let o = 0;
  const curves = [
    ...Object.entries(models).map(([key, r]) => ({
      name: NAMES[key] ?? key,
      auc: r.auc,
      points: r.points,
      color: key === chosen ? "var(--cyan)" : others[o++ % others.length],
      dashed: false,
    })),
    { name: BASELINE, auc: best_baseline.auc, points: best_baseline.points, color: "var(--grey)", dashed: true },
  ];
  const series: Series[] = curves.map((c) => ({ name: c.name, points: c.points, color: c.color, dashed: c.dashed }));
  const legend = Object.fromEntries(curves.map((c) => [c.name, `${c.name}: AUC ${c.auc.toFixed(2)}`]));
  const rare = results.rare_event;

  return (
    <Section id="roc" title="ROC curve">
      <p className="lede">
        I compare models at every threshold at once with a <em>ROC curve</em>. It plots the share of
        real visitors I catch (up) against the share of non-visitors I flag by mistake (across), as the
        threshold moves from strict to loose.
      </p>
      <LineChart
        xLabel="False positive rate"
        yLabel="True positive rate"
        series={series}
        diagonal
        diagonalLabel="coin flip"
        legend={legend}
      />
      <p>
        <em>AUC</em> is the area under the ROC curve. Pick one customer who visited and one who didn't:
        AUC is the chance the model gave the visitor the higher score. 0.5 is a coin flip and 1 is
        perfect.
      </p>
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(16rem, 1fr))", gap: "0.75rem" }}>
        <div className="card">
          <p className="eyebrow">Caution 1</p>
          <p>
            AUC measures ranking, not whether the probabilities are right. A model can order customers
            well and still say 40% when the true rate is 10%. I check that in the calibration section.
          </p>
        </div>
        <div className="card">
          <p className="eyebrow">Caution 2</p>
          <p>
            When the outcome is rare, AUC can look good while precision is poor. Conversions happen in{" "}
            {pct(rare.rate)} of customers. The {NAMES[rare.model] ?? rare.model} model has a test AUC of{" "}
            {rare.test_auc.toFixed(2)}, yet among the top {n(rare.top10_count)} customers it ranks
            highest, only {pct(rare.precision_top10)} really convert.
          </p>
        </div>
      </div>
      <Takeaways
        plain="AUC says how well a model puts likely visitors ahead of unlikely ones. It does not say how many of your flags will be right."
        sales="Use AUC to compare models, then check precision at the number of customers you can really contact."
      />
    </Section>
  );
}

function n(x: number) {
  return x.toLocaleString("en-US");
}
