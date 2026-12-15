import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { ComingSoon } from "./ComingSoon";

describe("ComingSoon", () => {
  it("shows the title and says the page is on its way", () => {
    render(<ComingSoon />);
    expect(screen.getByRole("heading", { name: "Who Will Buy?" })).toBeTruthy();
    expect(screen.getByText(/Coming soon/)).toBeTruthy();
  });
});
