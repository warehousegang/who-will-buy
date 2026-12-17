import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import sample from "../fixtures/results.sample.json";
import type { Results } from "../results";
import { Confounding } from "./Confounding";

afterEach(cleanup);
const results = sample as unknown as Results;
const num = (x: number, d: number) => (x < 0 ? "−" : "+") + Math.abs(x * 100).toFixed(d);
const fmt = (x: number, d: number) => num(x, d) + " pts";

function withConfounding(patch: Partial<Results["confounding"]>): Results {
  return { ...results, confounding: { ...results.confounding, ...patch } } as Results;
}

describe("Confounding", () => {
  it("opens with a lede and ends with takeaways", () => {
    const { container } = render(<Confounding results={results} />);
    expect(container.querySelector("p.lede")).toBeTruthy();
    expect(container.querySelector(".takeaways")).toBeTruthy();
  });

  it("renders four bars formatted as points, with the labelled truth band", () => {
    render(<Confounding results={results} />);
    const svg = screen.getByRole("img");
    const label = svg.getAttribute("aria-label")!;
    for (const name of ["True effect", "Naive", "Stratified", "Weighted (IPW)"]) {
      expect(label).toContain(name);
    }
    expect(label).toContain("the right answer (randomized test)");
    expect(svg.querySelectorAll("rect.bar").length).toBe(4);
    expect(svg.querySelectorAll("rect.band").length).toBe(1);
    expect(svg.querySelectorAll("line.errbar").length).toBe(4);
    expect(svg.textContent).toContain("the right answer (randomized test)");
    const c = results.confounding;
    for (const k of ["true", "naive", "stratified", "ipw"] as const) {
      expect(svg.textContent).toContain(fmt(c[k][0], 2));
    }
    const colors = Array.from(svg.querySelectorAll("stop")).map((s) => s.getAttribute("style") ?? "");
    expect(colors.some((s) => s.includes("--pink"))).toBe(true);
    expect(colors.some((s) => s.includes("--grey"))).toBe(true);
    expect(colors.some((s) => s.includes("--cyan"))).toBe(true);
  });

  it("verdict numbers come from the fixture and both adjusted estimates are inside", () => {
    render(<Confounding results={results} />);
    const c = results.confounding;
    const v = screen.getByTestId("verdict").textContent!;
    expect(v).toContain(`A careless comparison says ${fmt(c.naive[0], 1)}.`);
    expect(v).toContain(`Adjusting brings it back to about ${num(c.stratified[0], 1)} to ${fmt(c.ipw[0], 1)}.`);
    expect(v).toContain(`The truth is ${num(c.true[0], 1)}.`);
    expect(v).toContain("Both land inside the truth's range.");
  });

  it("verdict names the estimate that misses the range", () => {
    const r = withConfounding({
      true: [0.045, 0.044, 0.046],
      naive: [0.073, 0.06, 0.08],
      stratified: [0.04, 0.03, 0.05],
      ipw: [0.039, 0.03, 0.05],
    });
    render(<Confounding results={r} />);
    let v = screen.getByTestId("verdict").textContent!;
    expect(v).toContain("A careless comparison says +7.3 pts.");
    expect(v).toContain("Adjusting brings it back to about +3.9 to +4.0 pts.");
    expect(v).toContain("The truth is +4.5.");
    expect(v).toContain("Both miss the truth's range.");
    expect(v).not.toContain("Both land inside");
    cleanup();
    render(<Confounding results={withConfounding({ true: [0.045, 0.03, 0.06], stratified: [0.04, 0.03, 0.05], ipw: [0.09, 0.03, 0.05] })} />);
    v = screen.getByTestId("verdict").textContent!;
    expect(v).toContain("Weighted (IPW) misses the truth's range.");
    cleanup();
    render(<Confounding results={withConfounding({ true: [0.045, 0.03, 0.06], stratified: [0.01, 0, 0.05], ipw: [0.04, 0.03, 0.05] })} />);
    expect(screen.getByTestId("verdict").textContent).toContain("Stratified misses the truth's range.");
  });

  it("tells four numbered steps as cards and keeps the note and sales example", () => {
    const { container } = render(<Confounding results={results} />);
    expect(container.querySelectorAll("ol > li.card")).toHaveLength(4);
    expect(document.body.textContent).toContain(results.confounding.note);
    expect(document.body.textContent).toMatch(/ask about budget/);
    expect(document.body.textContent).toMatch(/third thing drives both/);
    // The note comes from results.json, so it is not this file's copy.
    const copy = container.textContent!.replace(results.confounding.note, "");
    expect(copy).not.toMatch(/\b(we|our|us)\b/i);
  });
});
