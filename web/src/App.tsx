import { useEffect, useState } from "react";
import { Hero } from "./Hero";
import { Toc } from "./Toc";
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
    <>
      <Hero results={results} />
      <div className="frame">
        <Toc />
        <main className="chapters">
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
      </div>
      <footer className="site-footer">
        <p>
          Data: Kevin Hillstrom's{" "}
          <a href="https://blog.minethatdata.com/2008/03/minethatdata-e-mail-analytics-and-data.html">
            MineThatData email challenge
          </a>
          .
        </p>
        <p>
          Built by <a href="https://thomashoward.dev">Thomas Howard</a>'s agent swarm. Code on{" "}
          <a href="https://github.com/warehousegang/who-will-buy">GitHub</a>.
        </p>
      </footer>
    </>
  );
}
