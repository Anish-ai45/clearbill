import { actorLabel, fixTypeLabel } from "@/server/router/route-denial";
import type { AnalysisResult, EOBDocument } from "@/shared/types/eob";

function formatMoney(amount: number): string {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
  }).format(amount);
}

function docTypeNote(docType: EOBDocument["docType"]): string {
  switch (docType) {
    case "eob":
      return "This looks like an Explanation of Benefits (EOB) — a statement from your insurer, not a bill. Pay your provider based on patient responsibility, not the insurer directly unless instructed.";
    case "bill":
      return "This looks like a provider bill. Compare it to your EOB before paying — the amounts should match what your insurer says you owe.";
    case "denial":
      return "This looks like a denial or adverse determination. Note appeal deadlines and who must take the next step.";
    default:
      return "We couldn't confidently classify this document type. Treat it as financial correspondence and verify before paying.";
  }
}

export function buildTemplateNarrative(
  document: EOBDocument,
  analysis: Pick<
    AnalysisResult,
    "route" | "denialEntries" | "totalPatientResponsibility" | "fallbackNote"
  >,
): AnalysisResult["narrative"] {
  const { route, denialEntries, totalPatientResponsibility, fallbackNote } =
    analysis;

  const codeSummary =
    denialEntries.length > 0
      ? denialEntries.map((e) => `${e.code}: ${e.plainEnglish}`).join(" ")
      : "No standard adjustment codes were found on this document.";

  const paragraph1 = `ClearBill read ${document.lines.length} service line(s)${
    document.payer ? ` from ${document.payer}` : ""
  }. ${docTypeNote(document.docType)}`;

  const paragraph2 = `Total patient responsibility on this document is ${formatMoney(
    totalPatientResponsibility,
  )}. ${codeSummary}`;

  const paragraph3 = `Recommended next step: ${fixTypeLabel(route.fixType)}. ${route.userAction} Who acts next: ${actorLabel(route.actor)}.${
    fallbackNote ? ` Note: ${fallbackNote}` : ""
  }`;

  const lineExplanations = document.lines.map((line) => {
    const codes = [...(line.carc ?? []), ...(line.prCodes ?? [])].join(", ");
    const amount =
      line.patientResponsibility != null
        ? formatMoney(line.patientResponsibility)
        : "amount not parsed";
    return `Line ${line.lineNumber}${
      line.cptHcpcs ? ` (${line.cptHcpcs})` : ""
    }: patient owes ${amount}${codes ? ` — codes: ${codes}` : ""}.`;
  });

  return {
    docTypeNote: docTypeNote(document.docType),
    summary: [paragraph1, paragraph2, paragraph3].join("\n\n"),
    lineExplanations,
  };
}
