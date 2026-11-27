import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { analyzeDocument } from "@/server/analyze/run-analysis";
import type { Actor, EOBDocument, FixType } from "@/shared/types/eob";

export type EvalCase = {
  id: string;
  name: string;
  document: EOBDocument;
  expected: {
    fixType: FixType;
    actor: Actor;
    carcMatched?: string;
    primary?: string;
  };
};

export type EvalCaseResult = {
  id: string;
  name: string;
  passed: boolean;
  expected: EvalCase["expected"];
  actual: {
    fixType: FixType;
    actor: Actor;
    carcMatched?: string;
    primary: string;
  };
  failures: string[];
};

export type EvalSummary = {
  total: number;
  passed: number;
  failed: number;
  passRate: number;
  results: EvalCaseResult[];
};

const evalDir = path.dirname(fileURLToPath(import.meta.url));

export function loadEvalCases(
  casesPath = path.join(evalDir, "cases.json"),
): EvalCase[] {
  const raw = fs.readFileSync(casesPath, "utf8");
  return JSON.parse(raw) as EvalCase[];
}

export function evaluateRoutingCase(evalCase: EvalCase): EvalCaseResult {
  const analysis = analyzeDocument(evalCase.document);
  const actual = {
    fixType: analysis.route.fixType,
    actor: analysis.route.actor,
    carcMatched: analysis.route.carcMatched,
    primary: analysis.route.primary,
  };

  const failures: string[] = [];
  if (actual.fixType !== evalCase.expected.fixType) {
    failures.push(
      `fixType: expected ${evalCase.expected.fixType}, got ${actual.fixType}`,
    );
  }
  if (actual.actor !== evalCase.expected.actor) {
    failures.push(
      `actor: expected ${evalCase.expected.actor}, got ${actual.actor}`,
    );
  }
  if (
    evalCase.expected.carcMatched &&
    actual.carcMatched !== evalCase.expected.carcMatched
  ) {
    failures.push(
      `carcMatched: expected ${evalCase.expected.carcMatched}, got ${actual.carcMatched ?? "undefined"}`,
    );
  }
  if (evalCase.expected.primary && actual.primary !== evalCase.expected.primary) {
    failures.push(
      `primary: expected ${evalCase.expected.primary}, got ${actual.primary}`,
    );
  }

  return {
    id: evalCase.id,
    name: evalCase.name,
    passed: failures.length === 0,
    expected: evalCase.expected,
    actual,
    failures,
  };
}

export function runRoutingEval(cases = loadEvalCases()): EvalSummary {
  const results = cases.map(evaluateRoutingCase);
  const passed = results.filter((result) => result.passed).length;
  const total = results.length;
  return {
    total,
    passed,
    failed: total - passed,
    passRate: total === 0 ? 0 : passed / total,
    results,
  };
}

function printSummary(summary: EvalSummary): void {
  console.log("ClearBill routing eval");
  console.log("======================");
  console.log(
    `Pass rate: ${(summary.passRate * 100).toFixed(1)}% (${summary.passed}/${summary.total})`,
  );
  console.log("");

  for (const result of summary.results) {
    const mark = result.passed ? "PASS" : "FAIL";
    console.log(`[${mark}] ${result.id} — ${result.name}`);
    if (!result.passed) {
      for (const failure of result.failures) {
        console.log(`       ${failure}`);
      }
    }
  }
}

const isDirectRun = process.argv[1]
  ? path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)
  : false;

if (isDirectRun) {
  const summary = runRoutingEval();
  printSummary(summary);
  if (summary.failed > 0) {
    process.exitCode = 1;
  }
}
