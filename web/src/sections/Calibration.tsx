import { useState } from "react";
import { LineChart } from "../charts/LineChart";
import type { Results } from "../results";
import { Section } from "./Stub";

const VERSIONS = [
  { key: "raw", label: "Raw" },
  { key: "platt", label: "Platt" },
  { key: "isotonic", label: "Isotonic" },
] as const;

export function Calibration({ results }: { results: Results }) {
  const { calibration } = results;
  const [shown, setShown] = useState<(typeof VERSIONS)[number]["key"]>("raw");
  const version = VERSIONS.find((v) => v.key === shown)!;
  const points = calibration[shown].calibration_bins.map((b): [number, number] => [b.mean_pred, b.observed]);
  return (
    <Section id="calibration" title="Are the probabilities honest?">
      <p>
        This section checks whether the model's percentages can be trusted. <em>Calibration</em> means
        that of all the times the model says 30%, about 30% of those customers should visit.
      </p>
      <div role="group" aria-label="Calibration version">
        {VERSIONS.map((v) => (
          <button key={v.key} type="button" aria-pressed={v.key === shown} onClick={() => setShown(v.key)}>
            {v.label}
          </button>
        ))}
      </div>
      <LineChart
        xLabel="predicted chance of a visit"
        yLabel="share who visited"
        series={[
          { name: `${version.label} model`, points },
          { name: "perfectly honest", points: [[0, 0], [1, 1]], dashed: true },
        ]}
      />
      <p>
        <strong>Dashed line: perfectly honest.</strong> Each point groups customers by the chance the
        model gave them and shows how many really visited.
      </p>
      <p data-testid="shown-brier">
        {version.label}: Brier score {calibration[shown].brier.toFixed(3)}
      </p>
      <p>
        To read the chart: a point below the diagonal means the model is overconfident (it promised more
        visits than happened). Above the diagonal means it is underconfident.
      </p>
      <ul>
        <li>Platt scaling fits a smooth S-curve that bends the raw numbers toward the truth.</li>
        <li>Isotonic regression fits a staircase that only ever goes up.</li>
      </ul>
      <p>
        Both fixes were fitted on validation data only, never on the test set. The <em>Brier score</em>{" "}
        is the average squared gap between the chance given and what happened; lower is better. Raw:{" "}
        {calibration.raw.brier.toFixed(3)}. Platt: {calibration.platt.brier.toFixed(3)}. Isotonic:{" "}
        {calibration.isotonic.brier.toFixed(3)}. We kept the {calibration.best} version.
      </p>
      <p className="plain">
        <strong>In plain English:</strong> when the model says 30%, about 3 in 10 of those people should
        visit. We check that, and fix the numbers if they are off.
      </p>
      <p className="plain">
        <strong>Why it matters for a sales team:</strong> a manager acts on "80% chance this rep misses
        quota", so the number has to be honest, not just correctly ranked.
      </p>
    </Section>
  );
}
