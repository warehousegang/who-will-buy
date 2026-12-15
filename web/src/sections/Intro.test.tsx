import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import sample from "../fixtures/results.sample.json";
import type { Results } from "../results";
import { Intro } from "./Intro";

afterEach(cleanup);
const results = sample as unknown as Results;
const n = (x: number) => x.toLocaleString("en-US");

describe("Intro", () => {
  it("opens with a lede and ends with the takeaways", () => {
    const { container } = render(<Intro results={results} />);
    expect(container.querySelector("section > .lede")).toBeTruthy();
    expect(screen.getByText("In plain English")).toBeTruthy();
    expect(screen.getByText("Why it matters for a sales team")).toBeTruthy();
  });

  it("shows the three split sizes as stat tiles from the fixture", () => {
    const { container } = render(<Intro results={results} />);
    const tiles = [...container.querySelectorAll(".stat-grid .stat")].map((t) => t.textContent ?? "");
    const s = results.meta.split_sizes;
    expect(tiles).toHaveLength(3);
    expect(tiles[0]).toContain(n(s.train));
    expect(tiles[0]).toContain("to learn from");
    expect(tiles[1]).toContain(n(s.validation));
    expect(tiles[1]).toContain("to choose a model");
    expect(tiles[2]).toContain(n(s.test));
    expect(tiles[2]).toContain("for the final check");
  });
});
