import { useState } from "react";
import type { Results } from "../results";
import { Takeaways } from "../Takeaways";
import { Section } from "./Stub";

const LABEL = "Include 'spent money in the next two weeks'";

export function Leakage({ results }: { results: Results }) {
  const [on, setOn] = useState(false);
  const { clean_auc, leaky_auc, flagged } = results.leakage;
  const { conversion_rate, visit_rate } = results.meta;
  const flag = flagged.spend_positive ?? "known only after the outcome";
  const oneIn = Math.round(visit_rate / conversion_rate);
  const diff = leaky_auc - clean_auc;
  return (
    <Section id="leakage" title="The leakage trap">
      <p className="lede">
        One bad column can make a model look better than it is, so I check every input for it.{" "}
        <em>Leakage</em> is when the model sees information at training time that it won't have when
        it makes a real prediction.
      </p>
      <p>
        <em>AUC</em> is a score from 0 to 1 for how well the model ranks visitors above non-visitors.
        0.5 is a coin flip. Switch the column on and watch the score.
      </p>
      <p>
        <button
          type="button"
          role="switch"
          aria-checked={on}
          aria-label={LABEL}
          onClick={() => setOn((v) => !v)}
          className="switch"
        />{" "}
        <span aria-hidden="true">{LABEL}</span>
      </p>
      <div className="stat-grid">
        <div className="stat">
          <span className="stat-value" data-testid="auc-clean">
            {clean_auc.toFixed(3)}
          </span>
          <span className="stat-label">Test AUC, clean</span>
        </div>
        <div className="stat">
          <span className={on ? "stat-value stat-value--pink" : "stat-value"} data-testid="auc-leaky">
            {leaky_auc.toFixed(3)}
          </span>
          <span className="stat-label">Test AUC, with the leaky column</span>
          {on && (
            <span className="stat-label" data-testid="auc-diff">
              {`${diff >= 0 ? "+" : "−"}${Math.abs(diff).toFixed(3)}`}
            </span>
          )}
        </div>
      </div>
      {on && (
        <p role="status">
          Column <code>spend_positive</code>: <em>{flag}</em>
        </p>
      )}
      <p>
        Why is it a trap? Anyone who spent money must have visited the site. Only customers who
        bought have spend above zero, and they are about 1 in {oneIn} visitors. So the column gives
        away only part of the answer, and the jump is small. Small jumps are the dangerous kind,
        because nobody questions them. That is why I check every input before I trust a score.
      </p>
      <p>Two everyday examples:</p>
      <ul>
        <li>Using a "deal closed" note in a CRM to predict whether the deal closes.</li>
        <li>Using end-of-quarter numbers to forecast that same quarter.</li>
      </ul>
      <p>
        Ask this of every input: <strong>Would I know this at the moment I make the prediction?</strong>
      </p>
      <Takeaways
        plain="If a column is only filled in after the thing you want to guess has happened, the model cheats, and the score means nothing."
        sales="A model that looks perfect in testing but fails with live leads wastes your time. Check each input before you trust the score."
      />
    </Section>
  );
}
