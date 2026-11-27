import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { beforeEach, describe, expect, it } from "vitest";
import { analyzeDocument } from "@/server/analyze/run-analysis";
import {
  buildProviderResubmitLetter,
  canGenerateProviderResubmitLetter,
} from "@/server/letters/provider-resubmit";
import type { EOBDocument } from "@/shared/types/eob";

const fixturesDir = path.join(
  path.dirname(fileURLToPath(import.meta.url)),
  "../../test-fixtures/synthetic-eobs",
);

type FixtureFile = {
  expectedExtraction: {
    payer?: string;
    claimNumber?: string;
    serviceDateStart?: string;
    carcCodesFound?: string[];
    lines: EOBDocument["lines"];
  };
  expectedRoute: {
    primaryCode?: string;
    primary?: string;
    fixType?: string;
    actor?: string;
    appealFirst?: boolean;
  };
};

function loadFixture(name: string): FixtureFile {
  const raw = fs.readFileSync(path.join(fixturesDir, name), "utf8");
  return JSON.parse(raw) as FixtureFile;
}

function documentFromFixture(fixture: FixtureFile): EOBDocument {
  return {
    docType: "eob",
    payer: fixture.expectedExtraction.payer,
    claimNumber: fixture.expectedExtraction.claimNumber,
    serviceDateStart: fixture.expectedExtraction.serviceDateStart,
    lines: fixture.expectedExtraction.lines,
    extractionConfidence: 0.95,
    extractionMode: "demo",
  };
}

describe("analyzeDocument pipeline fixtures", () => {
  it("routes CO-4 fixture to provider resubmit", () => {
    const fixture = loadFixture("co-4-provider-resubmit.expected.json");
    const analysis = analyzeDocument(documentFromFixture(fixture));

    expect(analysis.route.fixType).toBe("resubmit");
    expect(analysis.route.actor).toBe("provider");
    expect(analysis.route.carcMatched).toBe("CO-4");
    expect(analysis.carcCodesFound).toContain("CO-4");
    expect(analysis.totalPatientResponsibility).toBe(24);
  });

  it("routes CO-50 fixture to member appeal", () => {
    const fixture = loadFixture("co-50-clinical-appeal.expected.json");
    const analysis = analyzeDocument(documentFromFixture(fixture));

    expect(analysis.route.fixType).toBe("appeal");
    expect(analysis.route.actor).toBe("member");
    expect(analysis.route.carcMatched).toBe("CO-50");
  });

  it("falls back when no denial codes are present", () => {
    const fixture = loadFixture("no-codes-fallback.expected.json");
    const analysis = analyzeDocument(documentFromFixture(fixture));

    expect(analysis.route.primary).toBe("request_written_reason");
    expect(analysis.route.fixType).toBe("request_reason");
    expect(analysis.route.actor).toBe("member");
  });

  it("generates a provider resubmit letter for CO-4", () => {
    const fixture = loadFixture("co-4-provider-resubmit.expected.json");
    const analysis = analyzeDocument(documentFromFixture(fixture));

    expect(canGenerateProviderResubmitLetter(analysis)).toBe(true);
    const letter = buildProviderResubmitLetter(analysis);
    expect(letter).toContain("CO-4");
    expect(letter).toContain("DEMO-CO4-0001");
    expect(letter).toContain("not legal or medical advice");
  });
});

describe("case persistence", () => {
  beforeEach(() => {
    const globalDb = globalThis as typeof globalThis & {
      __clearbillDb?: { close: () => void };
    };
    globalDb.__clearbillDb?.close();
    delete globalDb.__clearbillDb;
    process.env.DATABASE_PATH = ":memory:";
  });

  it("saves and loads a case from sqlite", async () => {
    const { saveCase, getCase, deleteCase } = await import("@/server/store/cases");

    const fixture = loadFixture("co-4-provider-resubmit.expected.json");
    const analysis = analyzeDocument(documentFromFixture(fixture), {
      caseId: "test-case-123",
    });

    saveCase(analysis);
    const loaded = getCase("test-case-123");

    expect(loaded?.caseId).toBe("test-case-123");
    expect(loaded?.route.carcMatched).toBe("CO-4");
    deleteCase("test-case-123");
  });
});
