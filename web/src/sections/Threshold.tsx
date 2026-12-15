import { useState } from "react";
import { pct } from "../copy";
import { LineChart } from "../charts/LineChart";
import type { Results } from "../results";
import { Section } from "./Stub";

const n = (x: number) => x.toLocaleString("en-US");

export function Threshold({ results }: { results: Results }) {
  const { rows, default_threshold } = results.threshold_curve;
  const last = rows.length - 1;
  const first = rows.reduce(
    (best, r, i) =>
      Math.abs(r.threshold - default_threshold) < Math.abs(rows[best].threshold - default_threshold) ? i : best,
    0,
  );
  const [index, setIndex] = useState(first);
  const row = rows[index];
  const clamp = (i: number) => Math.max(0, Math.min(last, i));

  // Arrow keys step one row at a time. We handle them ourselves so every browser behaves the same.
  const onKeyDown = (e: React.KeyboardEvent) => {
    const step = { ArrowRight: 1, ArrowUp: 1, ArrowLeft: -1, ArrowDown: -1 }[e.key];
    if (step === undefined) return;
    e.preventDefault();
    setIndex((i) => clamp(i + step));
  };

  return (
    <Section id="threshold" title="Choosing a threshold">
      <p>
        This section lets you choose how picky the model is. The model gives each customer a score
        between 0 and 1. The <em>threshold</em> is the score above which we flag a customer as a likely
        visitor.
      </p>
      <p>
        <em>Precision</em> means: of the customers flagged, how many really visited? <em>Recall</em>{" "}
        means: of the customers who really visited, how many were flagged? <em>F1</em> is one number
        that balances both. It hides which mistake you are making.
      </p>
      <label>
        Threshold{" "}
        <input
          type="range"
          min={0}
          max={last}
          step={1}
          value={index}
          aria-valuetext={row.threshold.toFixed(2)}
          onChange={(e) => setIndex(clamp(Number(e.target.value)))}
          onKeyDown={onKeyDown}
        />
      </label>
      <dl>
        <dt>Threshold</dt>
        <dd data-testid="threshold">{row.threshold.toFixed(2)}</dd>
        <dt>Customers flagged</dt>
        <dd data-testid="flagged">{n(row.flagged)}</dd>
        <dt>Precision</dt>
        <dd data-testid="precision">{pct(row.precision)}</dd>
        <dt>Recall</dt>
        <dd data-testid="recall">{pct(row.recall)}</dd>
        <dt>F1</dt>
        <dd data-testid="f1">{row.f1.toFixed(2)}</dd>
      </dl>
      <p aria-live="polite">
        Flag {n(row.flagged)} customers: {pct(row.precision)} of them visit, and you catch{" "}
        {pct(row.recall)} of all visitors.
      </p>
      <LineChart
        xLabel="Threshold"
        yLabel="Precision and recall"
        series={[
          { name: "Precision", points: rows.map((r) => [r.threshold, r.precision]) },
          { name: "Recall", points: rows.map((r) => [r.threshold, r.recall]) },
        ]}
        highlight={{ x: row.threshold, y: row.precision, label: `threshold ${row.threshold.toFixed(2)}` }}
      />
      <p>Only time for a few calls? Raise the threshold: fewer, surer flags.</p>
      <p>Missing a likely buyer is costly? Lower it: catch more, accept false alarms.</p>
      <p className="plain">
        <strong>In plain English:</strong> a higher threshold flags fewer customers and is right more
        often. A lower one flags more customers and misses fewer visitors.
      </p>
      <p className="plain">
        <strong>Why it matters for a sales team:</strong> pick the threshold from what a wrong call
        costs you: a wasted call, or a lost buyer.
      </p>
    </Section>
  );
}
