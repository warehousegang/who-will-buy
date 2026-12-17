import { MONO } from "../charts/theme";
import type { Results } from "../results";
import { Section } from "./Stub";

const TERMS: [term: string, section: string, meaning: string][] = [
  ["AUC", "roc", "The area under the ROC curve: the chance the model ranks a random visitor above a random non-visitor."],
  ["baseline", "baselines", "A simple guess the model must beat to be worth using."],
  ["Brier score", "calibration", "The average squared gap between a predicted probability and what happened; lower is better."],
  ["calibration", "calibration", "Making predicted probabilities match real rates, so 30% means about 3 in 10."],
  ["classification", "question", "Predicting which of two groups a case belongs to, such as visits or does not visit."],
  ["confounding", "confounding", "Two things move together because a third thing drives both, not because one causes the other."],
  ["F1", "threshold", "One score that blends precision and recall; it is high only when both are."],
  ["gradient boosting", "models", "A model that builds many small decision trees, each one fixing the mistakes of the last."],
  ["isotonic regression", "calibration", "A calibration method that bends the probabilities with a step-shaped curve."],
  ["leakage", "leakage", "When the model sees information it would not have at prediction time, which makes scores look too good."],
  ["logistic regression", "models", "A simple model that adds up weighted clues and turns the total into a probability."],
  ["neural network", "models", "A model made of layers of small connected units that learn patterns from examples."],
  ["Platt scaling", "calibration", "A calibration method that fits a smooth S-shaped curve to the probabilities."],
  ["precision", "threshold", "Of the customers the model flags, the share who really visit."],
  ["recall", "threshold", "Of the customers who really visit, the share the model flags."],
  ["ROC curve", "roc", "A line showing how many true visitors the model catches against how many false alarms it raises."],
  ["test set", "question", "Customers kept hidden until the end, used once for the final honest score."],
  ["threshold", "threshold", "The probability above which a customer is flagged as likely to visit."],
  ["training set", "question", "The customers the model learns from."],
  ["uncertainty interval", "uncertainty", "A range of values that the true score probably falls inside."],
  ["validation set", "question", "Customers used to choose between models and settings, kept apart from the test set."],
];

export function Glossary(_props: { results: Results }) {
  return (
    <Section id="glossary" title="Glossary">
      <p className="lede">Every term on this page, in plain words, with a link to the section that uses it.</p>
      <div className="term-grid">
        {TERMS.map(([term, section, meaning]) => (
          <div key={term} className="card">
            <p className="term" style={{ fontFamily: MONO, fontWeight: 700, margin: "0 0 0.4rem" }}>{term}</p>
            <p className="meaning" style={{ margin: "0 0 0.6rem" }}>{meaning}</p>
            <a href={`#${section}`}>See section →</a>
          </div>
        ))}
      </div>
    </Section>
  );
}
