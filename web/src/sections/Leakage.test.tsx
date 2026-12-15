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
const SWITCH = "Include 'spent money in the next two weeks'";

describe("Leakage", () => {
  it("opens with a lede, defines leakage, gives examples, the bold test and the takeaways", () => {
    const { container } = render(<Leakage results={results} />);
    expect(screen.getByRole("heading", { level: 2, name: "The leakage trap" })).toBeTruthy();
    expect(container.querySelector("section > .lede")).toBeTruthy();
    expect(screen.getByText(/information at training time that it won't have/)).toBeTruthy();
    expect(screen.getByText(/deal closed/)).toBeTruthy();
    expect(screen.getByText(/end-of-quarter numbers/)).toBeTruthy();
    expect(screen.getByText("Would I know this at the moment I make the prediction?").tagName).toBe("STRONG");
    expect(screen.getByText("In plain English")).toBeTruthy();
    expect(screen.getByText("Why it matters for a sales team")).toBeTruthy();
  });

  it("switch toggles aria-checked and the shown AUC tile, with the difference", () => {
    render(<Leakage results={results} />);
    const toggle = screen.getByRole("switch", { name: SWITCH });
    expect(toggle.className).toContain("switch");
    expect(toggle.getAttribute("aria-checked")).toBe("false");
    expect(screen.getByTestId("auc-clean").textContent).toBe("0.400");
    const leaky = screen.getByTestId("auc-leaky");
    expect(leaky.className).not.toContain("stat-value--pink");
    expect(screen.queryByText("known only after the outcome")).toBeNull();
    fireEvent.click(toggle);
    expect(toggle.getAttribute("aria-checked")).toBe("true");
    expect(screen.getByTestId("auc-clean").textContent).toBe("0.400");
    expect(leaky.textContent).toBe("0.970");
    expect(leaky.className).toContain("stat-value--pink");
    expect(screen.getByTestId("auc-diff").textContent).toBe("+0.570");
    expect(screen.getByText("known only after the outcome")).toBeTruthy();
    fireEvent.click(toggle);
    expect(toggle.getAttribute("aria-checked")).toBe("false");
    expect(leaky.className).not.toContain("stat-value--pink");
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
    expect(screen.getByTestId("auc-leaky").className).toContain("stat-value--pink");
    expect(toggle.getAttribute("aria-checked")).toBe("true");
  });

  it("computes '1 in N visitors' from the fixture and explains why a small jump is dangerous", () => {
    render(<Leakage results={sample as unknown as Results} />);
    const n = Math.round(sample.meta.visit_rate / sample.meta.conversion_rate);
    expect(n).toBeGreaterThanOrEqual(1);
    const text = document.body.textContent ?? "";
    expect(text).toContain(`1 in ${n} visitors`);
    expect(text).toContain("Small jumps are the dangerous kind");
    expect(text).not.toContain("too good to be true");
  });

  it("renders the sample fixture values", () => {
    render(<Leakage results={sample as unknown as Results} />);
    expect(screen.getByTestId("auc-clean").textContent).toBe(sample.leakage.clean_auc.toFixed(3));
    fireEvent.click(screen.getByRole("switch"));
    expect(screen.getByTestId("auc-leaky").textContent).toBe(sample.leakage.leaky_auc.toFixed(3));
    expect(screen.getByTestId("auc-diff").textContent).toBe("+0.000");
  });
});
