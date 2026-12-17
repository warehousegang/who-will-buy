import { useState } from "react";
import { pct } from "../copy";
import { LineChart } from "../charts/LineChart";
import type { Results } from "../results";
import { Takeaways } from "../Takeaways";
import { Section } from "./Stub";

const n = (x: number) => x.toLocaleString("en-US");
const MIN_FLAGGED = 50;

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

  // Arrow keys step one row at a time, handled here so every browser behaves the same.
  const onKeyDown = (e: React.KeyboardEvent) => {
    const step = { ArrowRight: 1, ArrowUp: 1, ArrowLeft: -1, ArrowDown: -1 }[e.key];
    if (step === undefined) return;
    e.preventDefault();
    setIndex((i) => clamp(i + step));
  };

  const trusted = rows.filter((r) => r.flagged >= MIN_FLAGGED);
  const tiles = [
    { id: "flagged", label: "Customers flagged", value: n(row.flagged) },
    { id: "precision", label: "Precision", value: pct(row.precision) },
    { id: "recall", label: "Recall", value: pct(row.recall) },
    { id: "f1", label: "F1", value: row.f1.toFixed(2) },
  ];
  const at = `threshold ${row.threshold.toFixed(2)}`;

  return (
    <Section id="threshold" title="Choosing a threshold">
      <p className="lede">
        I flag a customer once their score passes a <em>threshold</em>, and I let you move it, because
        the right cut-off depends on what a wrong call costs. Every customer gets a score between 0 and
        1; a higher threshold flags fewer people and a lower one flags more.
      </p>
      <p>
        <em>Precision</em> is the share of flagged customers who really visited. <em>Recall</em> is the
        share of all real visitors I flagged. <em>F1</em> is one number that balances the two, but it
        hides which mistake I am making.
      </p>
      <div className="card" style={{ display: "flex", alignItems: "center", gap: "1.25rem", flexWrap: "wrap" }}>
        <label style={{ flex: "1 1 14rem" }}>
          Threshold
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
        <span
          data-testid="threshold"
          style={{ fontFamily: "var(--mono)", fontSize: "2.5rem", fontWeight: 800, color: "var(--cyan)" }}
        >
          {row.threshold.toFixed(2)}
        </span>
      </div>
      <div className="stat-grid">
        {tiles.map((t) => (
          <div className="stat" key={t.id}>
            <span className="stat-value" data-testid={t.id}>
              {t.value}
            </span>
            <span className="stat-label">{t.label}</span>
          </div>
        ))}
      </div>
      <p aria-live="polite">
        Flag {n(row.flagged)} customers: {pct(row.precision)} of them visit, and you catch{" "}
        {pct(row.recall)} of all visitors.
      </p>
      <LineChart
        xLabel="Threshold"
        yLabel="Precision and recall"
        legend
        series={[
          { name: "Precision", color: "var(--cyan)", points: trusted.map((r) => [r.threshold, r.precision]) },
          { name: "Recall", color: "var(--violet)", points: rows.map((r) => [r.threshold, r.recall]) },
        ]}
        highlight={
          row.flagged >= MIN_FLAGGED
            ? { x: row.threshold, y: row.precision, label: at }
            : { x: row.threshold, y: row.recall, label: at }
        }
      />
      <p className="note">
        Precision is hidden where fewer than {MIN_FLAGGED} customers are flagged: too few to trust.
      </p>
      <p>I raise the threshold when I only have time for a few calls: fewer, surer flags.</p>
      <p>I lower it when missing a likely buyer is costly: I catch more and accept false alarms.</p>
      <Takeaways
        plain="A higher threshold flags fewer customers and is right more often. A lower one flags more customers and misses fewer visitors."
        sales="Pick the threshold from what a wrong call costs you: a wasted call, or a lost buyer."
      />
    </Section>
  );
}
