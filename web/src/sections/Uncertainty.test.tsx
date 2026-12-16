import { cleanup, render, screen, within } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import sample from "../fixtures/results.sample.json";
import type { Results } from "../results";
import { Uncertainty } from "./Uncertainty";

afterEach(cleanup);

const results = sample as unknown as Results;

describe("Uncertainty", () => {
  it("opens with a lede and ends with takeaways", () => {
    const { container } = render(<Uncertainty results={results} />);
    expect(container.querySelector("p.lede")).toBeTruthy();
    expect(container.querySelector(".takeaways")).toBeTruthy();
    expect(container.querySelector(".takeaways")?.textContent).toContain("In plain English");
  });

  it("shows AUC and Brier as stat tiles with interval bars", () => {
    const { container } = render(<Uncertainty results={results} />);
    const tiles = Array.from(container.querySelectorAll(".stat"));
    expect(tiles.length).toBeGreaterThanOrEqual(2);
    const text = tiles.map((t) => t.textContent).join("|");
    expect(text).toContain("0.50");
    expect(text).toContain("0.00 to 0.50");
    expect(text).toContain("0.205");
    expect(text).toContain("0.100 to 0.310");
    expect(container.querySelectorAll(".stat svg").length).toBeGreaterThanOrEqual(2);
  });

  it("renders five customer cards with low <= high on a shared 0-40% scale", () => {
    render(<Uncertainty results={results} />);
    const cards = screen.getAllByTestId("customer-card");
    expect(cards).toHaveLength(5);
    cards.forEach((c, i) => {
      const e = results.uncertainty.examples[i];
      expect(e.low).toBeLessThanOrEqual(e.high);
      expect(c.classList.contains("card")).toBe(true);
      expect(c.textContent).toContain(`${e.recency} months`);
      expect(c.textContent).toContain(`$${e.history.toFixed(2)}`);
      expect(c.textContent).toMatch(/\d+% to \d+%/);
      expect(within(c).getByRole("img").getAttribute("aria-label")).toContain("scale 0% to 40%");
    });
    expect(cards[0].textContent).toContain("2% to 14%");
  });

  it("shows the abstain share as a big stat beside precision and recall", () => {
    const { container } = render(<Uncertainty results={results} />);
    const card = screen.getByTestId("abstain-card");
    expect(card.classList.contains("card")).toBe(true);
    expect(card.querySelector(".stat-value")?.textContent).toBe("0.0%");
    expect(card.textContent).toContain("Too close to call");
    expect(card.textContent).toContain("28.6%");
    expect(card.textContent).toContain("100.0%");
    expect(container.textContent).not.toMatch(/\b(we|our|us)\b/i);
  });
});
