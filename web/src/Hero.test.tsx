import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { Hero } from "./Hero";
import sample from "./fixtures/results.sample.json";
import type { Results } from "./results";
// Vitest blanks CSS imports (even ?raw), so read the file from disk. No @types/node here, hence the cast.
const proc = (
  globalThis as unknown as {
    process: {
      cwd(): string;
      getBuiltinModule(id: string): { readFileSync(p: string, enc: string): string };
    };
  }
).process;
const css = proc.getBuiltinModule("node:fs").readFileSync(`${proc.cwd()}/src/styles.css`, "utf8");

afterEach(cleanup);
const results = sample as unknown as Results;
const pts = (x: number) => `${x >= 0 ? "+" : "−"}${Math.abs(x * 100).toFixed(1)} pts`;

describe("Hero", () => {
  it("shows the headline and the four tiles from the results", () => {
    render(<Hero results={results} />);
    expect(screen.getByText("A machine learning case study")).toBeTruthy();
    expect(screen.getByRole("heading", { level: 1, name: "Who Will Buy?" })).toBeTruthy();
    expect(screen.getByText(results.meta.rows.toLocaleString("en-US"))).toBeTruthy();
    expect(screen.getByText(`${(results.meta.visit_rate * 100).toFixed(1)}% visited`)).toBeTruthy();
    expect(screen.getByText(pts(results.confounding.true[0]))).toBeTruthy();
    expect(screen.getByText("what the email really did")).toBeTruthy();
    const naive = screen.getByText(pts(results.confounding.naive[0]));
    expect(naive.className).toContain("stat-value--pink");
    expect(screen.getByText("what a careless analysis says")).toBeTruthy();
  });

  it("does not mask the hero element, so the tiles stay opaque", () => {
    const rule = /(^|\n)\.hero\s*\{[^}]*\}/.exec(css)?.[0] ?? "";
    expect(css.length).toBeGreaterThan(0);
    expect(rule).not.toBe("");
    expect(rule).not.toContain("mask-image");
  });
});
