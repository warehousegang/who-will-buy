import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import sample from "../fixtures/results.sample.json";
import type { Results } from "../results";
import { Calibration } from "./Calibration";

afterEach(cleanup);

const results = sample as unknown as Results;
const plotted = () => Array.from(document.querySelectorAll("svg polyline")).map((p) => p.getAttribute("points"));
const label = () => screen.getByRole("img").getAttribute("aria-label") ?? "";

describe("Calibration", () => {
  it("defines calibration, opens with a lede and ends with takeaways", () => {
    render(<Calibration results={results} />);
    const text = document.body.textContent ?? "";
    expect(document.querySelector(".lede")).toBeTruthy();
    expect(text).toContain("of all the times the model says 30%, about 30% of those customers should visit");
    expect(text).toContain("perfectly honest");
    expect(text).toContain("below the diagonal");
    expect(text).toContain("fitted on validation data only");
    expect(text).toContain("lower is better");
    expect(text).toContain("80% chance this rep misses quota");
    expect(text).toContain("In plain English");
    expect(text).not.toMatch(/\b(we|us|our)\b/i);
  });

  it("hides bins under 50 customers and counts them in the note", () => {
    render(<Calibration results={results} />);
    const bins = results.calibration.raw.calibration_bins;
    const total = bins.reduce((s, b) => s + b.count, 0);
    expect(label()).toContain("Raw model (0 points)");
    expect(
      screen.getByText(`Groups under 50 customers are hidden; together they hold ${total} customers.`),
    ).toBeTruthy();
  });

  it("plots bins of 50 or more and counts only the small ones as hidden", () => {
    const counts = [60, 70, 5];
    const bins = counts.map((count, i) => ({ lo: i / 10, hi: (i + 1) / 10, mean_pred: 0.1 * i, observed: 0.1 * i, count }));
    const big = {
      ...results,
      calibration: { ...results.calibration, raw: { ...results.calibration.raw, calibration_bins: bins } },
    } as Results;
    render(<Calibration results={big} />);
    expect(label()).toContain("Raw model (2 points)");
    expect(screen.getByText(/together they hold 5 customers\./)).toBeTruthy();
  });

  it("segmented control switches the series and aria-pressed", () => {
    const withBins = (key: "raw" | "platt", observed: number) => ({
      ...results.calibration[key],
      calibration_bins: [0, 1, 2].map((i) => ({ lo: i / 10, hi: (i + 1) / 10, mean_pred: 0.1 * i, observed, count: 100 })),
    });
    const full = {
      ...results,
      calibration: { ...results.calibration, raw: withBins("raw", 0.2), platt: withBins("platt", 0.5) },
    } as Results;
    render(<Calibration results={full} />);
    expect(document.querySelector(".segmented")).toBeTruthy();
    expect(screen.getByRole("button", { name: "Raw" }).getAttribute("aria-pressed")).toBe("true");
    const raw = plotted();
    fireEvent.click(screen.getByRole("button", { name: "Platt" }));
    expect(plotted()).not.toEqual(raw);
    expect(label()).toContain("Platt model");
    expect(screen.getByRole("button", { name: "Platt" }).getAttribute("aria-pressed")).toBe("true");
    expect(screen.getByRole("button", { name: "Raw" }).getAttribute("aria-pressed")).toBe("false");
    fireEvent.click(screen.getByRole("button", { name: "Isotonic" }));
    expect(label()).toContain("Isotonic");
    expect(screen.getByRole("button", { name: "Isotonic" }).getAttribute("aria-pressed")).toBe("true");
  });

  it("shows three Brier stat tiles with the kept one badged, and no raw keys", () => {
    render(<Calibration results={results} />);
    const tiles = document.querySelectorAll(".stat");
    expect(tiles).toHaveLength(3);
    expect(document.querySelectorAll(".badge--chosen")).toHaveLength(1);
    expect(tiles[0].querySelector(".badge--chosen")).toBeTruthy();
    expect(tiles[1].textContent).toContain(results.calibration.platt.brier.toFixed(3));
    expect(document.body.textContent).not.toMatch(/calibration_bins|mean_pred|neural_net/);
  });

  it("says plainly the chances were already honest when best is raw", () => {
    render(<Calibration results={results} />);
    expect(results.calibration.best).toBe("raw");
    const text = document.body.textContent ?? "";
    expect(text).toContain("already honest");
    expect(text).toContain("neither improved them");
    expect(text).toContain("kept the raw version");
    expect(text).toContain("good result, not a failure");
  });

  it("does not claim the chances were already honest when a fix was kept", () => {
    render(<Calibration results={{ ...results, calibration: { ...results.calibration, best: "platt" } } as Results} />);
    expect(document.body.textContent).not.toContain("already honest");
    expect(document.body.textContent).toContain("I kept the Platt version");
  });
});
