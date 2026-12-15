import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import sample from "../fixtures/results.sample.json";
import { SECTIONS } from "../copy";
import type { Results } from "../results";
import { Glossary } from "./Glossary";

afterEach(cleanup);

describe("Glossary", () => {
  it("has all 21 terms in alphabetical order, each linking to a real section", () => {
    render(<Glossary results={sample as unknown as Results} />);
    const terms = Array.from(document.querySelectorAll("dt"));
    expect(terms).toHaveLength(21);
    const names = terms.map((t) => t.textContent!);
    expect(names[0]).toBe("AUC");
    expect(names[20]).toBe("validation set");
    const sorted = [...names].sort((a, b) => a.toLowerCase().localeCompare(b.toLowerCase()));
    expect(names).toEqual(sorted);
    const ids = new Set(SECTIONS.map((s) => s.id));
    const links = screen.getAllByRole("link");
    expect(links).toHaveLength(21);
    for (const a of links) {
      const id = a.getAttribute("href")!.slice(1);
      expect(ids.has(id as (typeof SECTIONS)[number]["id"])).toBe(true);
    }
    for (const dd of document.querySelectorAll("dd")) expect(dd.textContent!.length).toBeGreaterThan(10);
  });
});
