import { computeDeadlines } from "@/server/deadlines/compute-deadlines";
import { extractEOB } from "@/server/ai/extract-eob";
import { logAnalysisResult } from "@/server/log/analysis-log";
import { buildTemplateNarrative } from "@/server/narrate/template-narrative";
import { routeDenial } from "@/server/router/route-denial";
import type { AnalysisResult, EOBDocument } from "@/shared/types/eob";
import { v4 as uuidv4 } from "uuid";

function sumPatientResponsibility(document: EOBDocument): number {
  return document.lines.reduce(
    (total, line) => total + (line.patientResponsibility ?? 0),
    0,
  );
}

export function analyzeDocument(
  document: EOBDocument,
  options?: { caseId?: string; createdAt?: string },
): AnalysisResult {
  const { carcCodesFound, denialEntries, route, fallbackNote } =
    routeDenial(document);
  const totalPatientResponsibility = sumPatientResponsibility(document);
  const deadlines = computeDeadlines(
    route,
    document.serviceDateStart,
    document.denialDate,
  );

  const narrative = buildTemplateNarrative(document, {
    route,
    denialEntries,
    totalPatientResponsibility,
    fallbackNote,
  });

  return {
    caseId: options?.caseId ?? uuidv4(),
    createdAt: options?.createdAt ?? new Date().toISOString(),
    document,
    carcCodesFound,
    denialEntries,
    route,
    deadlines,
    totalPatientResponsibility,
    narrative,
    fallbackNote,
  };
}

export async function runAnalysis(
  buffer: Buffer,
  mimeType: string,
  options?: { demo?: boolean },
): Promise<AnalysisResult> {
  const startedAt = Date.now();
  const document = await extractEOB(buffer, mimeType, options);
  const analysis = analyzeDocument(document);
  logAnalysisResult(analysis, Date.now() - startedAt);
  return analysis;
}
