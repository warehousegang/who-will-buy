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
    expect(text).toContain("In plain English");
    expect(text).toContain("Why it matters for a sales team");
  });

  it("marks only the chosen model with a 'kept' badge", () => {
    const { container } = render(<Models results={results} />);
    const badges = container.querySelectorAll(".badge--chosen");
    expect(badges).toHaveLength(1);
    expect(badges[0].textContent).toBe("kept");
    const row = within(screen.getByRole("table")).getAllByRole("row")[keys.indexOf(results.models.chosen) + 1];
    expect(row.contains(badges[0])).toBe(true);
    expect(document.body.textContent).not.toContain("(kept)");
  });

  it("uses plain model names, never the raw keys", () => {
    render(<Models results={results} />);
    const shown = (screen.getByRole("table").textContent ?? "") + (screen.getByRole("img").textContent ?? "");
    expect(shown).not.toContain("neural_net");
    expect(shown).not.toMatch(/logistic(?! regression)/);
    expect(shown).not.toMatch(/(?<!Gradient )boosting/);
    expect(shown).toContain("Logistic regression");
    expect(shown).toContain("Gradient boosting");
    expect(shown).toContain("Neural network");
  });

  it("colours the chosen bar cyan, the others violet and the baseline grey", () => {
    const { container } = render(<Models results={results} />);
    const colors = [...container.querySelectorAll("linearGradient")].map(
      (g) => (g.querySelector("stop") as SVGElement | null)?.style.stopColor,
    );
    const expected = [...keys.map((k) => (k === results.models.chosen ? "var(--cyan)" : "var(--violet)")), "var(--grey)"];
    expect(colors).toEqual(expected);
  });

  it("opens with a lede", () => {
    const { container } = render(<Models results={results} />);
    expect(container.querySelector("section > .lede")).toBeTruthy();
  });
});
