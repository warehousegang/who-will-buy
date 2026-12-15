import { BarChart } from "../charts/BarChart";
import type { Results } from "../results";
import { Takeaways } from "../Takeaways";
import { Section } from "./Stub";

const FAMILIES: Record<string, { name: string; how: string }> = {
  logistic: {
    name: "Logistic regression",
    how: "Gives each input a weight, adds them up, and squeezes the total into a 0–1 probability.",
  },
  boosting: {
    name: "Gradient boosting",
    how: "Builds hundreds of small decision trees, each one correcting the mistakes of the ones before.",
  },
  neural_net: {
    name: "Neural network",
    how: "Layers of simple units, each combining the layer before.",
  },
};

export function Models({ results }: { results: Results }) {
  const { models, roc } = results;
  const entries = Object.entries(models.results);
  const label = (k: string) => FAMILIES[k]?.name ?? k;
  const bars = [
    ...entries.map(([k, m]) => {
      const chosen = k === models.chosen;
      return {
        label: label(k),
        value: m.test.auc,
        color: chosen ? "var(--cyan)" : "var(--violet)",
        emphasis: chosen,
      };
    }),
    { label: roc.best_baseline.name, value: roc.best_baseline.auc, color: "var(--grey)" },
  ];
  return (
    <Section id="models" title="Three models">
      <p className="lede">
        I trained three kinds of model, put them next to the simple rules, and kept the one I could defend.
        <em> AUC</em> scores how well a model ranks visitors above non-visitors (higher is better).
        The <em>Brier score</em> is the average squared gap between its probability and what
        happened (lower is better). <em>Validation</em> customers are used to choose; <em>test</em>{" "}
        customers are used once at the end.
      </p>
      <table>
        <thead>
          <tr>
            <th>Model</th>
            <th>How it works</th>
            <th>Validation AUC</th>
            <th>Test AUC</th>
            <th>Brier</th>
          </tr>
        </thead>
        <tbody>
          {entries.map(([k, m]) => {
            const chosen = k === models.chosen;
            return (
              <tr key={k} className={chosen ? "chosen" : undefined} aria-current={chosen || undefined}>
                <td>
                  {label(k)}
                  {chosen && (
                    <>
                      {" "}
                      <span className="badge badge--chosen">kept</span>
                    </>
                  )}
                </td>
                <td>{FAMILIES[k]?.how ?? ""}</td>
                <td>{m.val.auc.toFixed(3)}</td>
                <td>{m.test.auc.toFixed(3)}</td>
                <td>{m.test.brier.toFixed(3)}</td>
              </tr>
            );
          })}
        </tbody>
      </table>
      <p>{models.reason}</p>
      <p>
        The rule: start with logistic regression. Keep a more complex model only if it beats it on
        held-out data by enough to give up the easier explanation.
      </p>
      <BarChart bars={bars} max={1} />
      <Takeaways
        plain="I tried three ways of learning from the data and kept the simplest one that was clearly good enough."
        sales="A model you can explain is easier to trust and to act on, so a fancier one must earn its place."
      />
    </Section>
  );
}
