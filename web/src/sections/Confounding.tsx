import { BarChart } from "../charts/BarChart";
import { C } from "../charts/theme";
import type { Results } from "../results";
import { Takeaways } from "../Takeaways";
import { Section } from "./Stub";

/** Signed percentage points, for example "+4.52 pts". */
const signed = (x: number, digits = 2) => `${x < 0 ? "−" : "+"}${Math.abs(x).toFixed(digits)}`;
const pts = (x: number) => `${signed(x)} pts`;

type Estimate = readonly [value: number, low: number, high: number];

function verdict(c: Results["confounding"]) {
  const inside = (e: Estimate) => e[0] >= c.true[1] && e[0] <= c.true[2];
  const [a, b] = [c.stratified[0], c.ipw[0]].sort((x, y) => x - y).map((v) => v * 100);
  const missed = [
    inside(c.stratified) ? "" : "Stratified",
    inside(c.ipw) ? "" : "Weighted (IPW)",
  ].filter(Boolean);
  const end =
    missed.length === 0
      ? "Both land inside the truth's range."
      : missed.length === 2
        ? "Both miss the truth's range."
        : `${missed[0]} misses the truth's range.`;
  return (
    `A careless comparison says ${signed(c.naive[0] * 100, 1)} pts. ` +
    `Adjusting brings it back to about ${signed(a, 1)} to ${signed(b, 1)} pts. ` +
    `The truth is ${signed(c.true[0] * 100, 1)}. ${end}`
  );
}

const STEPS = [
  "The real test sent the email at random, so I know the true effect.",
  "Then I simulated biased targeting: the best customers got the email.",
  "The naive comparison now credits the email with visits those customers would have made anyway.",
  "Comparing like with like fixes most of it, by stratifying or by weighting.",
];

export function Confounding({ results }: { results: Results }) {
  const c = results.confounding;
  const bars = [
    { label: "True effect", est: c.true, color: C.pink },
    { label: "Naive", est: c.naive, color: C.grey },
    { label: "Stratified", est: c.stratified, color: C.cyan },
    { label: "Weighted (IPW)", est: c.ipw, color: C.cyan },
  ].map(({ label, est, color }) => ({ label, color, value: est[0] * 100, low: est[1] * 100, high: est[2] * 100 }));
  return (
    <Section id="confounding" title="Did the email work?">
      <p className="lede">
        I tested whether the email caused extra visits by comparing a careless method with two fair ones.{" "}
        <em>Confounding</em> is when two things move together because a third thing drives both, not
        because one causes the other.
      </p>
      <p data-testid="verdict" className="verdict" style={{ fontWeight: 700 }}>
        {verdict(c)}
      </p>
      <BarChart bars={bars} band={{ low: c.true[1] * 100, high: c.true[2] * 100, label: "the right answer (randomized test)" }} format={(v) => pts(v)} />
      <ol style={{ listStyle: "none", padding: 0, display: "grid", gap: "0.75rem", gridTemplateColumns: "repeat(auto-fit, minmax(9rem, 1fr))" }}>
        {STEPS.map((s, i) => (
          <li key={i} className="card">
            <span className="stat-label" style={{ marginTop: 0 }}>Step {i + 1}</span>
            <span style={{ fontSize: "0.9rem" }}>{s}</span>
          </li>
        ))}
      </ol>
      <p>
        <em>Stratified</em> means comparing within matched groups. <em>Weighted</em> (inverse
        probability weighting, or IPW) counts each customer by how unlikely their email choice was.
      </p>
      <p>{c.note}</p>
      <p>
        The same trap hides in sales. Reps who ask about budget early close more. But senior reps get
        better territories, and they also ask about budget early. Coach everyone to ask about budget
        and close rates may not move. The fix: compare like with like, or test the coaching on some
        reps and not others.
      </p>
      <Takeaways
        plain="A simple comparison can fool you when the people who got the treatment were picked. Adjusting for how they were picked gets back to the true answer."
        sales="Before you roll out a tactic because winners use it, check who was using it. When you can, test it on some people and not others."
      />
    </Section>
  );
}
