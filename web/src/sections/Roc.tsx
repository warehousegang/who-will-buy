import { pct } from "../copy";
import { LineChart, type Series } from "../charts/LineChart";
import type { Results } from "../results";
import { Section } from "./Stub";

const COLORS = ["#1f3a2e", "#8a8a80", "#b5651d", "#5b6f8a"]; // same order as LineChart

export function Roc({ results }: { results: Results }) {
  const { best_baseline, ...models } = results.roc;
  const curves = [
    ...Object.entries(models).map(([name, r]) => ({ name, auc: r.auc, points: r.points })),
    { name: `${best_baseline.name} (best baseline)`, auc: best_baseline.auc, points: best_baseline.points },
  ];
  const series: Series[] = curves.map((c, i) => ({
    name: c.name,
    points: c.points,
    dashed: i === curves.length - 1,
  }));
  const rare = results.rare_event;

  return (
    <Section id="roc" title="ROC curve">
      <p>
        This section shows how each model does at every threshold at once. The <em>ROC curve</em> plots
        the share of real visitors we catch (up) against the share of non-visitors we flag by mistake
        (across), as the threshold moves from strict to loose.
      </p>
      <LineChart xLabel="False positive rate" yLabel="True positive rate" series={series} diagonal />
      <ul aria-label="Legend" style={{ listStyle: "none", padding: 0 }}>
        {curves.map((c, i) => (
          <li key={c.name}>
            <span style={{ color: COLORS[i % COLORS.length] }}>■</span> {c.name}: AUC {c.auc.toFixed(2)}
          </li>
        ))}
        <li>
          <span style={{ color: "#8a8a80" }}>┄</span> <span>coin flip</span> (the dashed diagonal)
        </li>
      </ul>
      <p>
        <em>AUC</em> is the area under the ROC curve. In plain terms: pick one customer who visited and
        one who didn't. AUC is the chance the model gave the visitor the higher score. 0.5 is a coin
        flip and 1 is perfect.
      </p>
      <p>
        Caution 1: AUC measures ranking, not whether the probabilities are right. A model can order
        customers well and still say 40% when the true rate is 10%. See the calibration section.
      </p>
      <p>
        Caution 2: when the outcome is rare, AUC can look good while precision is poor. For
        conversions, which happen in {pct(rare.rate)} of customers, the {rare.model} model has a test
        AUC of {rare.test_auc.toFixed(2)}, yet among the top {n(rare.top10_count)} customers it ranks
        highest, only {pct(rare.precision_top10)} really convert.
      </p>
      <p className="plain">
        <strong>In plain English:</strong> AUC says how well a model puts likely visitors ahead of
        unlikely ones. It does not say how many of your flags will be right.
      </p>
      <p className="plain">
        <strong>Why it matters for a sales team:</strong> use AUC to compare models, then check
        precision at the number of customers you can really contact.
      </p>
    </Section>
  );
}

function n(x: number) {
  return x.toLocaleString("en-US");
}
