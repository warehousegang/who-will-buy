import { cleanup, render, screen, within } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { SECTIONS } from "./copy";
import { Toc } from "./Toc";

afterEach(cleanup);

describe("Toc", () => {
  it("lists 10 numbered links in order, none highlighted without IntersectionObserver", () => {
    render(<Toc />);
    const nav = screen.getByRole("navigation", { name: "Contents" });
    const links = within(nav).getAllByRole("link");
    expect(links).toHaveLength(10);
    expect(links[0].textContent).toContain("01");
    expect(links[9].textContent).toContain("10");
    links.forEach((a, i) => {
      expect(a.getAttribute("href")).toBe(`#${SECTIONS[i].id}`);
      expect(a.getAttribute("aria-current")).toBeNull();
    });
  });
});
