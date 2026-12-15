import { useEffect, useState } from "react";
import { SECTIONS, SUBTITLE, TITLE } from "./copy";
import { isResults, type Results } from "./results";
import { Baselines } from "./sections/Baselines";
import { Calibration } from "./sections/Calibration";
import { Confounding } from "./sections/Confounding";
import { Glossary } from "./sections/Glossary";
import { Intro } from "./sections/Intro";
import { Leakage } from "./sections/Leakage";
import { Models } from "./sections/Models";
import { Roc } from "./sections/Roc";
import { Threshold } from "./sections/Threshold";
import { Uncertainty } from "./sections/Uncertainty";
import "./styles.css";

const defaultLoader = async (): Promise<unknown> => {
  const res = await fetch("./results.json");
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  return res.json();
};

type State = { kind: "loading" } | { kind: "error" } | { kind: "ready"; results: Results };

export function App({ loader = defaultLoader }: { loader?: () => Promise<unknown> }) {
  const [state, setState] = useState<State>({ kind: "loading" });
  useEffect(() => {
    let live = true;
    loader().then(
      (data) => live && setState(isResults(data) ? { kind: "ready", results: data } : { kind: "error" }),
      () => live && setState({ kind: "error" }),
    );
    return () => {
      live = false;
    };
  }, [loader]);

  if (state.kind === "loading") return <main><p>Loading…</p></main>;
  if (state.kind === "error")
    return (
      <main>
        <p role="alert">Could not load the results. The file results.json is missing or not in the expected shape.</p>
      </main>
    );
  const { results } = state;
  return (
    <main>
      <header>
        <h1>{TITLE}</h1>
        <p className="subtitle">{SUBTITLE}</p>
        <nav aria-label="Contents">
          <ol>
            {SECTIONS.map((s) => (
              <li key={s.id}><a href={`#${s.id}`}>{s.title}</a></li>
            ))}
          </ol>
        </nav>
      </header>
      <Intro results={results} />
      <Baselines results={results} />
      <Models results={results} />
      <Leakage results={results} />
      <Threshold results={results} />
      <Roc results={results} />
      <Calibration results={results} />
      <Uncertainty results={results} />
      <Confounding results={results} />
      <Glossary results={results} />
    </main>
  );
}
