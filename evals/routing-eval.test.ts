import { describe, expect, it } from "vitest";
import { loadEvalCases, runRoutingEval } from "@/evals/run-routing-eval";

describe("ClearBill routing eval harness", () => {
  it("loads at least 10 synthetic routing cases", () => {
    const cases = loadEvalCases();
    expect(cases.length).toBeGreaterThanOrEqual(10);
  });

  it("passes the full routing eval suite", () => {
    const summary = runRoutingEval();
    const failures = summary.results
      .filter((result) => !result.passed)
      .map((result) => `${result.id}: ${result.failures.join("; ")}`);

    expect(failures, failures.join("\n")).toEqual([]);
    expect(summary.passRate).toBe(1);
  });
});
