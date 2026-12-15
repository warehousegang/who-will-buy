import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import sample from "../fixtures/results.sample.json";
import type { Results } from "../results";
import { Uncertainty } from "./Uncertainty";

afterEach(cleanup);

const results = sample as unknown as Results;

describe("Uncertainty", () => {
  it("shows AUC and Brier as ranges", () => {
    render(<Uncertainty results={results} />);
    const text = document.body.textContent ?? "";
    expect(text).toContain("AUC 0.50, likely between 0.00 and 0.50");
    expect(text).toContain("Brier score 0.205, likely between 0.100 and 0.310");
  });

  it("renders five customer cards with low <= high", () => {
    render(<Uncertainty results={results} />);
    const cards = screen.getAllByTestId("customer-card");
    expect(cards).toHaveLength(5);
    cards.forEach((c, i) => {
      const e = results.uncertainty.examples[i];
      expect(e.low).toBeLessThanOrEqual(e.high);
      expect(c.textContent).toContain(`${e.recency} months`);
      expect(c.textContent).toMatch(/\d+% to \d+%/);
    });
    expect(cards[0].textContent).toContain("2% to 14%");
  });

  it("explains too close to call and ends with the plain lines", () => {
    render(<Uncertainty results={results} />);
    const text = document.body.textContent ?? "";
    expect(text).toContain("Too close to call");
    expect(text).toContain("0.0% of customers");
    expect(text).toContain("I'm not sure");
    expect(text).toContain("In plain English:");
    expect(text).toContain("Why it matters for a sales team:");
  });
});
