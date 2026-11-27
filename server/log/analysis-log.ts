import type { AnalysisResult, EOBDocument } from "@/shared/types/eob";

const PREFIX = "[ClearBill]";

function emit(step: string, details: Record<string, unknown>) {
  console.log(`${PREFIX} ${step} ${JSON.stringify(details)}`);
}

export function summarizeDocument(document: EOBDocument) {
  const carcCodes = [
    ...new Set(document.lines.flatMap((line) => line.carc ?? [])),
  ];
  const rarcCodes = [
    ...new Set(document.lines.flatMap((line) => line.rarc ?? [])),
  ];

  return {
    extractionMode: document.extractionMode,
    docType: document.docType,
    payer: document.payer ?? null,
    claimNumber: document.claimNumber ?? null,
    lineCount: document.lines.length,
    carcCodes,
    rarcCodes,
    extractionConfidence: document.extractionConfidence,
    lines: document.lines.map((line) => ({
      lineNumber: line.lineNumber,
      cptHcpcs: line.cptHcpcs ?? null,
      description: line.description ?? null,
      paid: line.paid ?? null,
      patientResponsibility: line.patientResponsibility ?? null,
      carc: line.carc ?? [],
      rarc: line.rarc ?? [],
    })),
  };
}

export function logAnalyzeStart(details: {
  demo: boolean;
  fileName?: string;
  mimeType?: string;
  fileSizeBytes?: number;
}) {
  emit("analyze:start", details);
}

export function logExtractStart(details: {
  mode: "demo" | "live";
  reason?: string;
  mimeType?: string;
  fileSizeBytes?: number;
  model?: string;
}) {
  emit("extract:start", details);
}

export function logExtractComplete(details: {
  mode: "demo" | "live";
  durationMs: number;
  document: ReturnType<typeof summarizeDocument>;
}) {
  emit("extract:complete", details);
}

export function logRouteComplete(details: {
  caseId: string;
  carcCodesFound: string[];
  route: {
    primary: string;
    fixType: string;
    actor: string;
    headline: string;
    carcMatched?: string;
  };
  totalPatientResponsibility: number;
  fallbackNote?: string;
}) {
  emit("route:complete", details);
}

export function logAnalyzeComplete(details: {
  caseId: string;
  extractionMode: "live" | "demo";
  durationMs: number;
  payer?: string | null;
  claimNumber?: string | null;
  primaryCode?: string;
  route: string;
}) {
  emit("analyze:complete", details);
}

export function logAnalyzeError(details: {
  stage: string;
  message: string;
  durationMs?: number;
}) {
  console.error(`${PREFIX} analyze:error ${JSON.stringify(details)}`);
}

export function logAnalysisResult(analysis: AnalysisResult, durationMs: number) {
  logRouteComplete({
    caseId: analysis.caseId,
    carcCodesFound: analysis.carcCodesFound,
    route: {
      primary: analysis.route.primary,
      fixType: analysis.route.fixType,
      actor: analysis.route.actor,
      headline: analysis.route.headline,
      carcMatched: analysis.route.carcMatched,
    },
    totalPatientResponsibility: analysis.totalPatientResponsibility,
    fallbackNote: analysis.fallbackNote,
  });

  logAnalyzeComplete({
    caseId: analysis.caseId,
    extractionMode: analysis.document.extractionMode,
    durationMs,
    payer: analysis.document.payer ?? null,
    claimNumber: analysis.document.claimNumber ?? null,
    primaryCode: analysis.route.carcMatched ?? analysis.carcCodesFound[0],
    route: analysis.route.primary,
  });
}
