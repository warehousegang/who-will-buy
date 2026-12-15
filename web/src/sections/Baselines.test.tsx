import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import sample from "../fixtures/results.sample.json";
import type { Results } from "../results";
import { Baselines } from "./Baselines";

afterEach(cleanup);
const results = sample as unknown as Results;

describe("Baselines", () => {
  it("defines a baseline and ends with the two plain lines", () => {
    render(<Baselines results={results} />);
    const text = document.body.textContent ?? "";
    expect(text).toContain("a simple rule a model has to beat, or it isn't worth having");
    expect(text).toContain("In plain English");
    expect(text).toContain("Why it matters for a sales team");
  });

  it("opens with a lede and shows the accuracy point in a callout card", () => {
    const { container } = render(<Baselines results={results} />);
    expect(container.querySelector("section > .lede")).toBeTruthy();
    const card = container.querySelector(".card.callout");
    expect(card?.textContent).toContain("Nobody visits");
    expect(card?.textContent).toContain(`${((1 - results.meta.visit_rate) * 100).toFixed(0)}%`);
  });

  it("draws every baseline bar in grey", () => {
    const { container } = render(<Baselines results={results} />);
    const stops = [...container.querySelectorAll("linearGradient stop")];
    expect(stops).toHaveLength(results.baselines.length * 2);
    for (const s of stops) expect((s as SVGElement).style.stopColor).toBe("var(--grey)");
  });

  it("charts every baseline's test AUC from the fixture", () => {
    render(<Baselines results={results} />);
    const svg = screen.getByRole("img");
    for (const b of results.baselines) {
      expect(svg.textContent).toContain(b.name);
      expect(svg.textContent).toContain(b.auc.toFixed(2));
    }
  });

  it("derives the 'nobody visits' accuracy from visit_rate", () => {
    render(<Baselines results={results} />);
    const right = ((1 - results.meta.visit_rate) * 100).toFixed(0);
    expect(document.body.textContent).toContain(`right about ${right}% of the time`);
  });
});
