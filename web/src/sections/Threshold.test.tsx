import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import sample from "../fixtures/results.sample.json";
import type { Results } from "../results";
import { Threshold } from "./Threshold";

afterEach(cleanup);

const results = sample as unknown as Results;
const { rows, default_threshold } = results.threshold_curve;
const start = rows.reduce(
  (best, r, i) =>
    Math.abs(r.threshold - default_threshold) < Math.abs(rows[best].threshold - default_threshold) ? i : best,
  0,
);

const shown = (name: string) => screen.getByTestId(name).textContent;

describe("Threshold", () => {
  it("starts at the default threshold and shows that step's numbers", () => {
    render(<Threshold results={results} />);
    const r = rows[start];
    expect(shown("threshold")).toBe(r.threshold.toFixed(2));
    expect(shown("precision")).toBe(`${(r.precision * 100).toFixed(1)}%`);
    expect(shown("recall")).toBe(`${(r.recall * 100).toFixed(1)}%`);
    expect(shown("f1")).toBe(r.f1.toFixed(2));
    expect(shown("flagged")).toBe(r.flagged.toLocaleString("en-US"));
  });

  it("arrow keys move the slider and show the fixture's values for that step", () => {
    render(<Threshold results={results} />);
    const slider = screen.getByRole("slider");
    // Find a step where precision or recall differs from the start, moving right.
    let i = start;
    let pressed = 0;
    while (i < rows.length - 1) {
      fireEvent.keyDown(slider, { key: "ArrowRight" });
      i += 1;
      pressed += 1;
      const r = rows[i];
      expect(shown("threshold")).toBe(r.threshold.toFixed(2));
      expect(shown("precision")).toBe(`${(r.precision * 100).toFixed(1)}%`);
      expect(shown("recall")).toBe(`${(r.recall * 100).toFixed(1)}%`);
    }
    expect(pressed).toBeGreaterThan(0);
    fireEvent.keyDown(slider, { key: "ArrowLeft" });
    const back = rows[rows.length - 2];
    expect(shown("precision")).toBe(`${(back.precision * 100).toFixed(1)}%`);
    expect(shown("recall")).toBe(`${(back.recall * 100).toFixed(1)}%`);
  });

  it("writes a plain sentence, a chart, the framings and the closing lines", () => {
    render(<Threshold results={results} />);
    const text = document.body.textContent ?? "";
    expect(text).toMatch(/Flag [\d,]+ customers: [\d.]+% of them visit, and you catch [\d.]+% of all visitors\./);
    expect(screen.getByRole("img").getAttribute("aria-label")).toMatch(/Precision/);
    expect(text).toContain("Only time for a few calls? Raise the threshold: fewer, surer flags.");
    expect(text).toContain("Missing a likely buyer is costly? Lower it: catch more, accept false alarms.");
    expect(text).toContain("of the customers flagged, how many really visited?");
    expect(text).toContain("of the customers who really visited, how many were flagged?");
    expect(text).toContain("In plain English:");
    expect(text).toContain("Why it matters for a sales team:");
  });
});
