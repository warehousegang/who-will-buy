import { BarChart } from "../charts/BarChart";
import type { Results } from "../results";
import { Section } from "./Stub";

const pp = (x: number) => (x * 100).toFixed(2);

export function Confounding({ results }: { results: Results }) {
  const c = results.confounding;
  const rows = [
    { key: "true", label: "True effect", note: " (the right answer, from the randomized test)" },
    { key: "naive", label: "Naive", note: "" },
    { key: "stratified", label: "Stratified", note: "" },
    { key: "ipw", label: "Weighted (IPW)", note: "" },
  ] as const;
  const bars = rows.map((r) => {
    const [value, low, high] = c[r.key];
    return { label: r.label, value: value * 100, low: low * 100, high: high * 100 };
  });
  return (
    <Section id="confounding" title="Did the email work?">
      <p>
        This section asks whether the email caused extra visits, and shows how a careless comparison
        gets the answer wrong. <em>Confounding</em> is when two things move together because a third
        thing drives both, not because one causes the other.
      </p>
      <ol>
        <li>The real test sent the email at random, so we know the true effect.</li>
        <li>Now imagine the company had mostly emailed its best customers.</li>
        <li>
          The naive comparison would then credit the email with visits those customers would have made
          anyway.
        </li>
        <li>
          Comparing like with like (same purchase history, same recency) and weighting fixes it. Two
          ways to do that are <em>stratified</em> (compare within matched groups) and <em>weighted</em>{" "}
          (inverse probability weighting, or IPW: count each customer by how unlikely their email
          choice was).
        </li>
      </ol>
      <BarChart bars={bars} />
      <ul>
        {rows.map((r) => (
          <li key={r.key}>
            <strong>{r.label}</strong>
            {r.note}: {pp(c[r.key][0])} percentage points (range {pp(c[r.key][1])} to {pp(c[r.key][2])}).
          </li>
        ))}
      </ul>
      <p>{c.note}</p>
      <p>
        The same trap hides in sales. Reps who ask about budget early close more. But senior reps get
        better territories, and they also ask about budget early. Coach everyone to ask about budget
        and close rates may not move. The fix: compare like with like, or test the coaching on some
        reps and not others.
      </p>
      <p className="plain">
        <strong>In plain English:</strong> a simple comparison can fool you when the people who got the
        treatment were picked. Adjusting for how they were picked gets back to the true answer.
      </p>
      <p className="plain">
        <strong>Why it matters for a sales team:</strong> before you roll out a tactic because winners
        use it, check who was using it. When you can, test it on some people and not others.
      </p>
    </Section>
  );
}
