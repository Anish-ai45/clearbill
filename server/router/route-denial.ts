import {
  collectCarcCodesFromDocument,
  getDenialCode,
} from "@/server/data/denial-codes";
import type {
  DenialCodeEntry,
  EOBDocument,
  FixType,
  RouteResult,
} from "@/shared/types/eob";

const FALLBACK_ROUTE: RouteResult = {
  primary: "request_written_reason",
  fixType: "request_reason",
  actor: "member",
  priorityRank: 7,
  letterTemplate: "request_denial_reason",
  headline: "Insurer didn't specify a clear reason",
  userAction:
    "Call member services and request a written denial reason with CARC/RARC codes. Many denials (about 36% on ACA plans) arrive as 'other/unspecified.'",
  citation: "KFF ACA marketplace denial data, 2024",
};

const PAY_ROUTE: RouteResult = {
  primary: "pay_if_correct",
  fixType: "pay",
  actor: "member",
  priorityRank: 8,
  letterTemplate: null,
  headline: "No denial code found — review amounts",
  userAction:
    "Compare patient responsibility on this EOB to your plan benefits. If amounts match, pay your provider (not the insurer).",
};

function routeFromEntry(entry: DenialCodeEntry): RouteResult {
  return {
    primary: entry.code.toLowerCase().replace("-", "_"),
    fixType: entry.fixType,
    actor: entry.actor,
    priorityRank: entry.priorityRank,
    carcMatched: entry.code,
    letterTemplate: entry.letterTemplate,
    headline: entry.plainEnglish,
    userAction: entry.userAction,
    citation: `CARC ${entry.code}`,
    nextSteps: entry.nextSteps,
  };
}

function pickPrimaryRoute(entries: DenialCodeEntry[]): RouteResult {
  if (entries.length === 0) return FALLBACK_ROUTE;

  const sorted = [...entries].sort((a, b) => a.priorityRank - b.priorityRank);
  const resubmit = sorted.find((e) => e.fixType === "resubmit");
  if (resubmit) return routeFromEntry(resubmit);

  const nsa = sorted.find((e) => e.fixType === "nsa_dispute");
  if (nsa) return routeFromEntry(nsa);

  const appeal = sorted.find((e) => e.fixType === "appeal");
  if (appeal) return routeFromEntry(appeal);

  return routeFromEntry(sorted[0]);
}

export function routeDenial(document: EOBDocument): {
  carcCodesFound: string[];
  denialEntries: DenialCodeEntry[];
  route: RouteResult;
  fallbackNote?: string;
} {
  const carcCodesFound = collectCarcCodesFromDocument(document.lines);
  const denialEntries = carcCodesFound
    .map((code) => getDenialCode(code))
    .filter((entry): entry is DenialCodeEntry => Boolean(entry));

  if (denialEntries.length === 0) {
    const hasPatientAmount = document.lines.some(
      (line) => (line.patientResponsibility ?? 0) > 0,
    );
    return {
      carcCodesFound,
      denialEntries: [],
      route: hasPatientAmount ? PAY_ROUTE : FALLBACK_ROUTE,
      fallbackNote:
        "No CARC/PR adjustment codes were detected. You may need a clearer scan or the written denial letter.",
    };
  }

  const route = pickPrimaryRoute(denialEntries);
  const hasAppealRoute = route.fixType === "appeal";
  const hasAdminCodes = denialEntries.some((e) => e.fixType === "resubmit");

  let fallbackNote: string | undefined;
  if (hasAppealRoute && hasAdminCodes) {
    fallbackNote =
      "Multiple codes detected. ClearBill prioritized an administrative fix (resubmit) over a clinical appeal.";
  }

  return { carcCodesFound, denialEntries, route, fallbackNote };
}

export function actorLabel(actor: RouteResult["actor"]): string {
  switch (actor) {
    case "member":
      return "You (member)";
    case "provider":
      return "Your provider's billing office";
    case "plan":
      return "Your insurance plan";
  }
}

export function fixTypeLabel(fixType: FixType): string {
  switch (fixType) {
    case "resubmit":
      return "Corrected claim / resubmit";
    case "appeal":
      return "Internal appeal";
    case "dispute":
      return "Dispute charges";
    case "nsa_dispute":
      return "No Surprises Act dispute";
    case "proof":
      return "Request proof of timely filing";
    case "pay":
      return "Pay if amounts look correct";
    case "verify":
      return "Verify against your plan";
    case "request_reason":
      return "Request written denial reason";
  }
}
