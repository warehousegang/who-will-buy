import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { BarChart } from "./BarChart";
import { LineChart } from "./LineChart";

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

const LONG = "Everyone at the average rate";

describe("BarChart (restyled)", () => {
  it("renders a long label whole: wrapped on lines, never cut off", () => {
    render(<BarChart bars={[{ label: LONG, value: 0.5 }, { label: "Recent buyers come back", value: 0.2 }]} />);
    const svg = screen.getByRole("img");
    expect(svg.textContent).toContain(LONG);
    expect(svg.textContent).toContain("Recent buyers come back");
    // wrapped: more than one line (tspan) for the long label, none wider than the label column
    const texts = Array.from(svg.querySelectorAll("text.bar-label"));
    expect(texts[0].querySelectorAll("tspan").length).toBe(2);
    for (const t of texts) {
      for (const s of Array.from(t.querySelectorAll("tspan"))) {
        expect((s.textContent ?? "").trim().length).toBeLessThanOrEqual(22);
      }
    }
  });

  it("draws the band with its label", () => {
    render(<BarChart bars={[{ label: "A", value: 0.5 }]} band={{ low: 0.2, high: 0.4, label: "True effect" }} />);
    const svg = screen.getByRole("img");
    expect(svg.querySelector("rect.band")).toBeTruthy();
    expect(svg.querySelector("rect.band")?.getAttribute("fill")).toContain("var(--pink");
    expect(svg.textContent).toContain("True effect");
  });

  it("uses rounded ends, format(), colors and emphasis", () => {
    render(
      <BarChart
        format={(v) => `${v.toFixed(1)}%`}
        bars={[
          { label: "A", value: 0.5, emphasis: true, color: "red" },
          { label: "B", value: 0.2 },
        ]}
      />,
    );
    const svg = screen.getByRole("img");
    const rects = svg.querySelectorAll("rect.bar");
    expect(rects[0].getAttribute("rx")).toBe("4");
    expect(svg.textContent).toContain("0.5%");
    expect(rects[0].parentElement?.getAttribute("opacity")).toBe("1");
    expect(rects[1].parentElement?.getAttribute("opacity")).toBe("0.55");
  });

  it("shows final shapes at once without IntersectionObserver", () => {
    render(<BarChart bars={[{ label: "A", value: 0.5 }]} />);
    const rect = screen.getByRole("img").querySelector("rect.bar") as SVGRectElement;
    expect(rect.style.transform).toBe("scaleX(1)");
  });

  it("grows bars once scrolled into view", () => {
    let cb: IntersectionObserverCallback = () => {};
    vi.stubGlobal(
      "IntersectionObserver",
      class {
        constructor(c: IntersectionObserverCallback) {
          cb = c;
        }
        observe() {}
        disconnect() {}
      },
    );
    render(<BarChart bars={[{ label: "A", value: 0.5 }]} />);
    const rect = screen.getByRole("img").querySelector("rect.bar") as SVGRectElement;
    expect(rect.style.transform).toBe("scaleX(0)");
    act(() => cb([{ isIntersecting: true } as IntersectionObserverEntry], {} as IntersectionObserver));
    expect(rect.style.transform).toBe("scaleX(1)");
  });
});

describe("LineChart (restyled)", () => {
  const series = [
    { name: "a", points: [[0, 0], [0.5, 0.4], [1, 1]] as [number, number][] },
    { name: "b", points: [[0, 0.1], [0.5, 0.7], [1, 0.9]] as [number, number][] },
  ];

  it("shows legend chips with the given names, not raw keys", () => {
    render(<LineChart series={series} xLabel="x" yLabel="y" legend={{ a: "Model A", b: "Model B" }} />);
    expect(screen.getByText("Model A")).toBeTruthy();
    expect(screen.getByText("Model B")).toBeTruthy();
    expect(screen.queryByText("a")).toBeNull();
  });

  it("arrow keys move the tooltip between points", () => {
    render(<LineChart series={series} xLabel="x" yLabel="y" />);
    const svg = screen.getByRole("img");
    expect(svg.getAttribute("tabindex")).toBe("0");
    expect(screen.queryByRole("tooltip")).toBeNull();
    fireEvent.focus(svg);
    const tip = () => screen.getByRole("tooltip").textContent ?? "";
    expect(tip()).toContain("0.00");
    fireEvent.keyDown(svg, { key: "ArrowRight" });
    expect(tip()).toContain("0.50");
    expect(tip()).toContain("0.40");
    expect(tip()).toContain("0.70");
    fireEvent.keyDown(svg, { key: "ArrowRight" });
    expect(tip()).toContain("1.00");
    fireEvent.keyDown(svg, { key: "ArrowLeft" });
    expect(tip()).toContain("0.50");
    fireEvent.blur(svg);
    expect(screen.queryByRole("tooltip")).toBeNull();
  });

  it("labels the diagonal, glows the highlight and shows final lines without IntersectionObserver", () => {
    render(
      <LineChart
        series={series}
        xLabel="x"
        yLabel="y"
        diagonal
        diagonalLabel="Perfect"
        highlight={{ x: 0.5, y: 0.4, label: "here" }}
      />,
    );
    const svg = screen.getByRole("img");
    expect(svg.textContent).toContain("Perfect");
    expect(svg.querySelector("circle.glow")).toBeTruthy();
    const line = svg.querySelector("polyline") as SVGPolylineElement;
    expect(line.getAttribute("stroke")).toContain("var(--cyan");
    expect(line.getAttribute("stroke-width")).toBe("2.5");
    expect(line.style.strokeDashoffset).toBe("0");
  });

  it("rotates the diagonal label up to the right (negative angle)", () => {
    render(<LineChart series={series} xLabel="x" yLabel="y" diagonal diagonalLabel="Perfect" />);
    const text = Array.from(screen.getByRole("img").querySelectorAll("text")).find((t) => t.textContent === "Perfect")!;
    const m = /rotate\((-?[\d.]+)\)/.exec(text.getAttribute("transform") ?? "");
    expect(m).toBeTruthy();
    expect(Number(m![1])).toBeLessThan(0);
  });
});
