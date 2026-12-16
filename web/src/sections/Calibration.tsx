import { useState } from "react";
import { LineChart } from "../charts/LineChart";
import type { Results } from "../results";
import { Takeaways } from "../Takeaways";
import { Section } from "./Stub";

const VERSIONS = [
  { key: "raw", label: "Raw" },
  { key: "platt", label: "Platt" },
  { key: "isotonic", label: "Isotonic" },
] as const;
const MIN_COUNT = 50;

export function Calibration({ results }: { results: Results }) {
  const { calibration } = results;
  const [shown, setShown] = useState<(typeof VERSIONS)[number]["key"]>("raw");
  const version = VERSIONS.find((v) => v.key === shown)!;
  const bins = calibration[shown].calibration_bins;
  const points = bins.filter((b) => b.count >= MIN_COUNT).map((b): [number, number] => [b.mean_pred, b.observed]);
  const hidden = bins.filter((b) => b.count < MIN_COUNT).reduce((sum, b) => sum + b.count, 0);
  const kept = VERSIONS.find((v) => v.key === calibration.best);
  return (
    <Section id="calibration" title="Are the probabilities honest?">
      <p className="lede">
        I check whether the model's percentages can be trusted before I act on them. <em>Calibration</em>{" "}
        means that of all the times the model says 30%, about 30% of those customers should visit.
      </p>
      <div className="segmented" role="group" aria-label="Calibration version">
        {VERSIONS.map((v) => (
          <button key={v.key} type="button" aria-pressed={v.key === shown} onClick={() => setShown(v.key)}>
            {v.label}
          </button>
        ))}
      </div>
      <LineChart
        xLabel="predicted chance of a visit"
        yLabel="share who visited"
        legend
        series={[
          { name: `${version.label} model`, color: "var(--cyan)", points },
          { name: "perfectly honest", color: "var(--grey)", points: [[0, 0], [1, 1]], dashed: true },
        ]}
      />
      <p className="note">
        Groups under {MIN_COUNT} customers are hidden; together they hold {hidden.toLocaleString("en-US")} customers.
      </p>
      <p>
        <strong>Dashed line: perfectly honest.</strong> Each point groups customers by the chance the
        model gave them and shows how many really visited. A point below the diagonal means the model is
        overconfident (it promised more visits than happened). Above the diagonal means it is
        underconfident.
      </p>
      <p>
        The <em>Brier score</em> is the average squared gap between the chance given and what happened;
        lower is better. I tried two fixes, both fitted on validation data only, never on the test set:
        Platt scaling bends the raw numbers along a smooth S-curve, and isotonic regression fits a
        staircase that only goes up.
      </p>
      <div className="stat-grid">
        {VERSIONS.map((v) => (
          <div className="stat" key={v.key}>
            <span className="stat-value">{calibration[v.key].brier.toFixed(3)}</span>
            <span className="stat-label">
              {v.label} Brier score
              {v.key === calibration.best && (
                <>
                  {" "}
                  <span className="badge badge--chosen">kept</span>
                </>
              )}
            </span>
          </div>
        ))}
      </div>
      {calibration.best === "raw" ? (
        <p>
          The model's chances were already honest. I tried both fixes on validation data and neither
          improved them, so I kept the raw version. That is a good result, not a failure.
        </p>
      ) : (
        <p>
          I kept the {kept?.label ?? calibration.best} version because it gave the lowest Brier score on
          validation data.
        </p>
      )}
      <Takeaways
        plain="When the model says 30%, about 3 in 10 of those people should visit. I check that, and I only fix the numbers if they are off."
        sales='A manager acts on "80% chance this rep misses quota", so the number has to be honest, not just correctly ranked.'
      />
    </Section>
  );
}
