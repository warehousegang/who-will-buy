import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import sample from "../fixtures/results.sample.json";
import type { Results } from "../results";
import { Roc } from "./Roc";

afterEach(cleanup);

const results = sample as unknown as Results;
const models = Object.keys(results.roc).filter((k) => k !== "best_baseline");

describe("Roc", () => {
  it("draws one line per model plus the baseline, named in plain words", () => {
    render(<Roc results={results} />);
    const svg = screen.getByRole("img");
    expect(svg.querySelectorAll("polyline")).toHaveLength(models.length + 1);
    const label = svg.getAttribute("aria-label") ?? "";
    expect(label).toContain("Recent buyers come back (baseline)");
    for (const name of ["Logistic regression", "Gradient boosting", "Neural network"]) expect(label).toContain(name);
    expect(document.body.textContent).not.toContain("neural_net");
  });

  it("colours the chosen model cyan, others violet and pink, baseline grey", () => {
    render(<Roc results={results} />);
    const strokes = Array.from(document.querySelectorAll("svg polyline")).map((p) => p.getAttribute("stroke"));
    expect(strokes).toContain("var(--cyan)");
    expect(strokes).toContain("var(--violet)");
    expect(strokes).toContain("var(--pink)");
    expect(strokes[strokes.length - 1]).toBe("var(--grey)");
  });

  it("labels the diagonal and puts each AUC in the legend", () => {
    render(<Roc results={results} />);
    expect(screen.getByText("coin flip")).toBeTruthy();
    for (const m of models) expect(document.body.textContent).toContain(`AUC ${results.roc[m].auc.toFixed(2)}`);
    const names: Record<string, string> = { logistic: "Logistic regression", boosting: "Gradient boosting", neural_net: "Neural network" };
    for (const m of models) expect(document.body.textContent).toContain(`${names[m]}: AUC ${results.roc[m].auc.toFixed(2)}`);
  });

  it("puts the two cautions in two cards, with rare_event numbers, and ends with takeaways", () => {
    render(<Roc results={results} />);
    expect(document.querySelectorAll(".card:not(.takeaway)")).toHaveLength(2);
    expect(document.querySelector(".lede")).toBeTruthy();
    const text = document.body.textContent ?? "";
    expect(text).toMatch(/chance the model gave the visitor the higher score/);
    expect(text).toContain(`${(results.rare_event.rate * 100).toFixed(1)}%`);
    expect(text).toContain(results.rare_event.test_auc.toFixed(2));
    expect(text).toContain(`${(results.rare_event.precision_top10 * 100).toFixed(1)}%`);
    expect(text).toContain("In plain English");
    expect(text).toContain("Why it matters for a sales team");
    expect(text).not.toMatch(/\b(we|us|our)\b/i);
    expect(text).toMatch(/ranking/);
    expect(text).toMatch(/calibration/);
  });
});
