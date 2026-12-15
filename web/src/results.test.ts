import { describe, expect, it } from "vitest";
import sample from "./fixtures/results.sample.json";
import { isResults } from "./results";

describe("isResults", () => {
  it("accepts the sample results made by the pipeline", () => {
    expect(isResults(sample)).toBe(true);
  });

  it("rejects a file with a missing key or a wrong type", () => {
    const { meta, ...rest } = sample;
    expect(meta).toBeTruthy();
    expect(isResults(rest)).toBe(false);
    expect(isResults({ ...sample, rare_event: { ...sample.rare_event, test_auc: "high" } })).toBe(false);
    expect(isResults(null)).toBe(false);
  });
});
