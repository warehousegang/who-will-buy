import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import sample from "../fixtures/results.sample.json";
import type { Results } from "../results";
import { Calibration } from "./Calibration";

afterEach(cleanup);

const results = sample as unknown as Results;
const plotted = () =>
  Array.from(document.querySelectorAll("svg polyline")).map((p) => p.getAttribute("points"));

describe("Calibration", () => {
  it("defines calibration and ends with the two plain lines", () => {
    render(<Calibration results={results} />);
    const text = document.body.textContent ?? "";
    expect(text).toContain("of all the times the model says 30%, about 30% of those customers should visit");
    expect(text).toContain("perfectly honest");
    expect(text).toContain("below the diagonal");
    expect(text).toContain("fitted on validation data only");
    expect(text).toContain("lower is better");
    expect(text).toContain("In plain English:");
    expect(text).toContain("80% chance this rep misses quota");
    expect(text).toContain("Why it matters for a sales team:");
  });

  it("states which version was kept", () => {
    render(<Calibration results={results} />);
    expect(screen.getByText(/We kept the raw version/)).toBeTruthy();
  });

  it("switching buttons changes the plotted series and the Brier shown", () => {
    render(<Calibration results={results} />);
    const raw = plotted();
    expect(screen.getByTestId("shown-brier").textContent).toContain(results.calibration.raw.brier.toFixed(3));
    fireEvent.click(screen.getByRole("button", { name: "Platt" }));
    expect(plotted()).not.toEqual(raw);
    expect(screen.getByTestId("shown-brier").textContent).toContain(results.calibration.platt.brier.toFixed(3));
    expect(screen.getByRole("button", { name: "Platt" }).getAttribute("aria-pressed")).toBe("true");
    fireEvent.click(screen.getByRole("button", { name: "Isotonic" }));
    expect(screen.getByTestId("shown-brier").textContent).toContain("Isotonic");
  });
});
