import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { Takeaways } from "./Takeaways";

afterEach(cleanup);

describe("Takeaways", () => {
  it("renders both labels and both texts", () => {
    render(<Takeaways plain="Plain text here." sales="Sales text here." />);
    expect(screen.getByText("In plain English")).toBeTruthy();
    expect(screen.getByText("Why it matters for a sales team")).toBeTruthy();
    expect(screen.getByText("Plain text here.")).toBeTruthy();
    expect(screen.getByText("Sales text here.")).toBeTruthy();
  });
});
