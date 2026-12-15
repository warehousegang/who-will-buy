import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import sample from "../fixtures/results.sample.json";
import type { Results } from "../results";
import { Leakage } from "./Leakage";

afterEach(cleanup);

// The sample's two AUCs are equal, so give the leaky one a different value to tell them apart.
const results = {
  ...sample,
  leakage: { ...sample.leakage, clean_auc: 0.4, leaky_auc: 0.97 },
} as unknown as Results;

describe("Leakage", () => {
  it("defines leakage, gives examples, the bold test and the closing lines", () => {
    render(<Leakage results={results} />);
    expect(screen.getByRole("heading", { level: 2, name: "The leakage trap" })).toBeTruthy();
    expect(screen.getByText(/information at training time that it won't have/)).toBeTruthy();
    expect(screen.getByText(/deal closed/)).toBeTruthy();
    expect(screen.getByText(/end-of-quarter numbers/)).toBeTruthy();
    expect(screen.getByText("Would I know this at the moment I make the prediction?").tagName).toBe("STRONG");
    expect(screen.getByText("In plain English:")).toBeTruthy();
    expect(screen.getByText("Why it matters for a sales team:")).toBeTruthy();
  });

  it("toggle switches between the clean and leaky AUC from the results", () => {
    render(<Leakage results={results} />);
    const toggle = screen.getByRole("switch", { name: "Include 'spent money in the next two weeks'" });
    expect(toggle.getAttribute("aria-checked")).toBe("false");
    expect(screen.getByTestId("auc").textContent).toBe("0.400");
    expect(screen.queryByText("known only after the outcome")).toBeNull();
    fireEvent.click(toggle);
    expect(toggle.getAttribute("aria-checked")).toBe("true");
    expect(screen.getByTestId("auc").textContent).toBe("0.970");
    expect(screen.getByText("known only after the outcome")).toBeTruthy();
  });

  it("is keyboard operable: it is a focusable button that a key press activates", () => {
    render(<Leakage results={results} />);
    const toggle = screen.getByRole("switch");
    expect(toggle.tagName).toBe("BUTTON");
    toggle.focus();
    expect(document.activeElement).toBe(toggle);
    // A native button turns Enter/Space into a click; jsdom does not, so we send the click.
    fireEvent.keyDown(toggle, { key: "Enter" });
    fireEvent.click(toggle);
    expect(screen.getByTestId("auc").textContent).toBe("0.970");
  });

  it("renders the sample fixture values", () => {
    render(<Leakage results={sample as unknown as Results} />);
    expect(screen.getByTestId("auc").textContent).toBe(sample.leakage.clean_auc.toFixed(3));
    fireEvent.click(screen.getByRole("switch"));
    expect(screen.getByTestId("auc").textContent).toBe(sample.leakage.leaky_auc.toFixed(3));
  });
});
