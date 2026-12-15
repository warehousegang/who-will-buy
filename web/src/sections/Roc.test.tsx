import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import sample from "../fixtures/results.sample.json";
import type { Results } from "../results";
import { Roc } from "./Roc";

afterEach(cleanup);

const results = sample as unknown as Results;
const models = Object.keys(results.roc).filter((k) => k !== "best_baseline");

describe("Roc", () => {
  it("draws one line per model plus the best baseline", () => {
    render(<Roc results={results} />);
    const svg = screen.getByRole("img");
    expect(svg.querySelectorAll("polyline")).toHaveLength(models.length + 1);
    const label = svg.getAttribute("aria-label") ?? "";
    for (const m of models) expect(label).toContain(m);
    expect(label).toContain(results.roc.best_baseline.name);
  });

  it("labels the diagonal and puts each AUC in the legend", () => {
    render(<Roc results={results} />);
    expect(screen.getByText("coin flip")).toBeTruthy();
    const legend = screen.getByRole("list", { name: "Legend" });
    expect(legend.querySelectorAll("li")).toHaveLength(models.length + 2); // models, best baseline, coin flip
    for (const m of models) expect(legend.textContent).toContain(`${m}: AUC ${results.roc[m].auc.toFixed(2)}`);
  });

  it("explains AUC, gives both cautions with rare_event numbers, and ends with the two lines", () => {
    render(<Roc results={results} />);
    const text = document.body.textContent ?? "";
    expect(text).toMatch(/chance the model gave the visitor the higher score/);
    expect(text).toMatch(/ranking/);
    expect(text).toMatch(/calibration/);
    expect(text).toContain(`${(results.rare_event.rate * 100).toFixed(1)}%`);
    expect(text).toContain(results.rare_event.test_auc.toFixed(2));
    expect(text).toContain(`${(results.rare_event.precision_top10 * 100).toFixed(1)}%`);
    expect(text).toContain("In plain English:");
    expect(text).toContain("Why it matters for a sales team:");
  });
});
