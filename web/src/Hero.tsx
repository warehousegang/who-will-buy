import { EYEBROW, SUBTITLE, TITLE } from "./copy";
import type { Results } from "./results";

const points = (x: number) => `${x >= 0 ? "+" : "−"}${Math.abs(x * 100).toFixed(1)} pts`;

export function Hero({ results }: { results: Results }) {
  const { meta, confounding } = results;
  return (
    <header className="hero">
      <p className="eyebrow">{EYEBROW}</p>
      <h1>{TITLE}</h1>
      <p className="subtitle">{SUBTITLE}</p>
      <div className="stat-grid">
        <div className="stat">
          <span className="stat-value">{meta.rows.toLocaleString("en-US")}</span>
          <span className="stat-label">customers</span>
        </div>
        <div className="stat">
          <span className="stat-value">{(meta.visit_rate * 100).toFixed(1)}% visited</span>
          <span className="stat-label">in the next two weeks</span>
        </div>
        <div className="stat">
          <span className="stat-value">{points(confounding.true[0])}</span>
          <span className="stat-label">what the email really did</span>
        </div>
        <div className="stat">
          <span className="stat-value stat-value--pink">{points(confounding.naive[0])}</span>
          <span className="stat-label">what a careless analysis says</span>
        </div>
      </div>
    </header>
  );
}
