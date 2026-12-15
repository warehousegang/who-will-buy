import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import sample from "../fixtures/results.sample.json";
import type { Results } from "../results";
import { Confounding } from "./Confounding";

afterEach(cleanup);
const results = sample as unknown as Results;

describe("Confounding", () => {
  it("renders four bars with the fixture's values in percentage points", () => {
    render(<Confounding results={results} />);
    const svg = screen.getByRole("img");
    const label = svg.getAttribute("aria-label")!;
    for (const name of ["True effect", "Naive", "Stratified", "Weighted (IPW)"]) {
      expect(label).toContain(name);
    }
    expect(svg.querySelectorAll("rect").length).toBe(4);
    expect(svg.querySelectorAll("line.errbar").length).toBe(4);
    const c = results.confounding;
    for (const k of ["true", "naive", "stratified", "ipw"] as const) {
      expect(svg.textContent).toContain((c[k][0] * 100).toFixed(2));
    }
    expect(screen.getByText(/the right answer, from the randomized test/)).toBeTruthy();
  });

  it("defines confounding, tells four steps, and shows the note and sales example", () => {
    render(<Confounding results={results} />);
    expect(screen.getAllByRole("listitem").length).toBeGreaterThanOrEqual(4);
    expect(document.body.textContent).toContain(results.confounding.note);
    expect(document.body.textContent).toMatch(/ask about budget/);
    expect(document.body.textContent).toMatch(/third thing drives both/);
  });

  it("ends with the two closing lines", () => {
    const { container } = render(<Confounding results={results} />);
    const last = Array.from(container.querySelectorAll("p.plain")).map((p) => p.textContent);
    expect(last[0]).toMatch(/^In plain English:/);
    expect(last[1]).toMatch(/^Why it matters for a sales team:/);
  });
});
