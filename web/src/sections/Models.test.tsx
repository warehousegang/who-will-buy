import { cleanup, render, screen, within } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import sample from "../fixtures/results.sample.json";
import type { Results } from "../results";
import { Models } from "./Models";

afterEach(cleanup);
const results = sample as unknown as Results;
const keys = Object.keys(results.models.results);

describe("Models", () => {
  it("renders one row per model and marks the chosen one", () => {
    render(<Models results={results} />);
    const rows = within(screen.getByRole("table")).getAllByRole("row").slice(1);
    expect(rows).toHaveLength(3);
    const chosen = rows.filter((r) => r.getAttribute("aria-current") === "true");
    expect(chosen).toHaveLength(1);
    expect(chosen[0].className).toContain("chosen");
    const i = keys.indexOf(results.models.chosen);
    expect(rows[i]).toBe(chosen[0]);
  });

  it("shows only numbers from the fixture", () => {
    render(<Models results={results} />);
    const rows = within(screen.getByRole("table")).getAllByRole("row").slice(1);
    keys.forEach((k, i) => {
      const m = results.models.results[k];
      const text = rows[i].textContent ?? "";
      expect(text).toContain(m.val.auc.toFixed(3));
      expect(text).toContain(m.test.auc.toFixed(3));
      expect(text).toContain(m.test.brier.toFixed(3));
    });
  });

  it("shows the reason, the rule, the chart and the closing lines", () => {
    render(<Models results={results} />);
    const text = document.body.textContent ?? "";
    expect(text).toContain(results.models.reason);
    expect(text).toContain("start with logistic regression");
    const svg = screen.getByRole("img");
    expect(svg.textContent).toContain(results.roc.best_baseline.name);
    expect(svg.textContent).toContain(results.models.results[keys[0]].test.auc.toFixed(2));
    expect(text).toContain("In plain English:");
    expect(text).toContain("Why it matters for a sales team:");
  });
});
