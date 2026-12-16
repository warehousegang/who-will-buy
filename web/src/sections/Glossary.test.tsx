import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import sample from "../fixtures/results.sample.json";
import { SECTIONS } from "../copy";
import type { Results } from "../results";
import { Glossary } from "./Glossary";

afterEach(cleanup);

describe("Glossary", () => {
  it("has 21 cards in alphabetical order, each linking to a real section", () => {
    const { container } = render(<Glossary results={sample as unknown as Results} />);
    expect(container.querySelector(".term-grid")).toBeTruthy();
    const cards = container.querySelectorAll(".term-grid > .card");
    expect(cards).toHaveLength(21);
    const names = Array.from(cards).map((c) => c.querySelector(".term")!.textContent!);
    expect(names[0]).toBe("AUC");
    expect(names[20]).toBe("validation set");
    const sorted = [...names].sort((a, b) => a.toLowerCase().localeCompare(b.toLowerCase()));
    expect(names).toEqual(sorted);
    const ids = new Set<string>(SECTIONS.map((s) => s.id));
    const links = screen.getAllByRole("link");
    expect(links).toHaveLength(21);
    for (const a of links) {
      expect(a.textContent).toBe("See section →");
      expect(ids.has(a.getAttribute("href")!.slice(1))).toBe(true);
    }
    for (const c of cards) expect(c.querySelector("p.meaning")!.textContent!.length).toBeGreaterThan(10);
    expect(container.textContent).not.toMatch(/\b(I|we|our|us)\b/);
  });
});
