import { cleanup, render, screen, within } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { App } from "./App";
import { BarChart } from "./charts/BarChart";
import { LineChart } from "./charts/LineChart";
import sample from "./fixtures/results.sample.json";

afterEach(cleanup);

describe("App", () => {
  it("shows Loading… first, then the title", async () => {
    render(<App loader={() => Promise.resolve(sample)} />);
    expect(screen.getByText("Loading…")).toBeTruthy();
    expect(await screen.findByRole("heading", { level: 1, name: "Who Will Buy?" })).toBeTruthy();
    expect(screen.getByText("Predicting who responds to a marketing email, with every step shown")).toBeTruthy();
  });

  it("has 10 TOC links whose targets exist", async () => {
    render(<App loader={() => Promise.resolve(sample)} />);
    const nav = await screen.findByRole("navigation", { name: "Contents" });
    const links = within(nav).getAllByRole("link");
    expect(links).toHaveLength(10);
    expect(links[0].textContent).toContain("The question and the data");
    expect(links[9].textContent).toContain("Glossary");
    for (const a of links) {
      const id = a.getAttribute("href")!.slice(1);
      expect(document.getElementById(id)).not.toBeNull();
    }
  });

  it("has a footer with the data credit and the builder links", async () => {
    render(<App loader={() => Promise.resolve(sample)} />);
    const footer = await screen.findByRole("contentinfo");
    const hrefs = within(footer).getAllByRole("link").map((a) => a.getAttribute("href") ?? "");
    expect(hrefs).toContain("https://thomashoward.dev");
    expect(hrefs.some((h) => h.includes("github.com/warehousegang/who-will-buy"))).toBe(true);
    expect(footer.textContent).toContain("MineThatData");
  });

  it("shows the error message when the loader fails", async () => {
    render(<App loader={() => Promise.reject(new Error("boom"))} />);
    expect((await screen.findByRole("alert")).textContent).toMatch(/Could not load/);
  });

  it("shows the error message when the file fails isResults", async () => {
    render(<App loader={() => Promise.resolve({ nope: 1 })} />);
    expect((await screen.findByRole("alert")).textContent).toMatch(/Could not load/);
  });

  it("intro uses numbers from meta", async () => {
    render(<App loader={() => Promise.resolve(sample)} />);
    await screen.findByRole("navigation", { name: "Contents" });
    expect(document.body.textContent).toContain("47 customers");
    expect(document.body.textContent).toContain("25.5%");
    expect(document.body.textContent).toContain("In plain English:");
    expect(document.body.textContent).toContain("Why it matters for a sales team:");
  });
});

describe("charts", () => {
  it("LineChart renders an svg with an aria-label", () => {
    render(
      <LineChart
        xLabel="x"
        yLabel="y"
        diagonal
        highlight={{ x: 0.5, y: 0.5, label: "here" }}
        series={[{ name: "a", points: [[0, 0], [1, 1]] }]}
      />,
    );
    const svg = screen.getByRole("img");
    expect(svg.getAttribute("aria-label")).toMatch(/a/);
    expect(svg.getAttribute("viewBox")).toBeTruthy();
  });

  it("BarChart renders bars, value labels and error bars", () => {
    render(<BarChart bars={[{ label: "A", value: 0.5, low: 0.4, high: 0.6 }, { label: "B", value: 0.2 }]} />);
    const svg = screen.getByRole("img");
    expect(svg.getAttribute("aria-label")).toMatch(/A/);
    expect(svg.textContent).toContain("0.50");
    expect(svg.querySelectorAll("line.errbar").length).toBe(1);
  });
});
