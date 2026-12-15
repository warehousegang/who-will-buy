import { useState } from "react";
import type { Results } from "../results";
import { Section } from "./Stub";

const LABEL = "Include 'spent money in the next two weeks'";

export function Leakage({ results }: { results: Results }) {
  const [on, setOn] = useState(false);
  const { clean_auc, leaky_auc, flagged } = results.leakage;
  const flag = flagged.spend_positive ?? "known only after the outcome";
  return (
    <Section id="leakage" title="The leakage trap">
      <p>
        This section shows how one bad column can make a model look far better than it is.{" "}
        <em>Leakage</em> is when the model sees information at training time that it won't have when
        it makes a real prediction.
      </p>
      <p>
        <em>AUC</em> is a score from 0 to 1 for how well the model ranks visitors above non-visitors.
        0.5 is a coin flip. Switch the column on and watch the score.
      </p>
      <button
        type="button"
        role="switch"
        aria-checked={on}
        onClick={() => setOn((v) => !v)}
        className="toggle"
      >
        {LABEL}
      </button>
      <p>
        Test AUC, {on ? "with the leaky column" : "clean"}: <strong data-testid="auc">{(on ? leaky_auc : clean_auc).toFixed(3)}</strong>
      </p>
      {on && (
        <p role="status">
          Column <code>spend_positive</code>: <em>{flag}</em>
        </p>
      )}
      <p>
        Why is it a trap? Anyone who spent money must have visited the site. With that column, the
        model is not predicting. It is reading the answer. A score that is too good to be true
        usually is.
      </p>
      <p>Two everyday examples:</p>
      <ul>
        <li>Using a "deal closed" note in a CRM to predict whether the deal closes.</li>
        <li>Using end-of-quarter numbers to forecast that same quarter.</li>
      </ul>
      <p>
        Ask this of every input: <strong>Would I know this at the moment I make the prediction?</strong>
      </p>
      <p className="plain">
        <strong>In plain English:</strong> if a column is only filled in after the thing you want to
        guess has happened, the model cheats, and the score means nothing.
      </p>
      <p className="plain">
        <strong>Why it matters for a sales team:</strong> a model that looks perfect in testing but
        fails with live leads wastes your time. Check each input before you trust the score.
      </p>
    </Section>
  );
}
