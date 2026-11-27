import type { AnalysisResult, EOBLine } from "@/shared/types/eob";

export function formatCaseId(caseId: string): string {
  const year = new Date().getFullYear();
  const suffix = caseId.replace(/-/g, "").slice(0, 4).toUpperCase();
  return `CB-${year}-${suffix}`;
}

export function formatMoney(amount: number): string {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    maximumFractionDigits: 0,
  }).format(amount);
}

export function deniedLineAmount(line: EOBLine): number {
  return line.billed ?? line.allowed ?? line.patientResponsibility ?? 0;
}

export function amountAtStake(analysis: AnalysisResult): number {
  const code = analysis.route.carcMatched;
  if (code) {
    const matched = analysis.document.lines.find((line) => line.carc?.includes(code));
    if (matched) return deniedLineAmount(matched);
  }

  const deniedLines = analysis.document.lines.filter(
    (line) => (line.carc?.length ?? 0) > 0 && (line.paid ?? 0) === 0,
  );

  if (deniedLines.length > 0) {
    return Math.max(...deniedLines.map(deniedLineAmount));
  }

  return analysis.totalPatientResponsibility;
}

export function primaryDeniedLine(analysis: AnalysisResult): EOBLine | undefined {
  const code = analysis.route.carcMatched;
  if (code) {
    return analysis.document.lines.find((line) => line.carc?.includes(code));
  }
  return analysis.document.lines.find((line) => (line.carc?.length ?? 0) > 0);
}

export function decisionHeadline(analysis: AnalysisResult): string {
  const { route } = analysis;
  switch (route.fixType) {
    case "resubmit":
      return "Do not appeal first.\nAsk provider to resubmit.";
    case "appeal":
      return "File an internal appeal\nwith documentation.";
    case "nsa_dispute":
      return "Open a No Surprises Act\ndispute window.";
    case "dispute":
      return "Dispute these charges\nbefore you pay.";
    case "request_reason":
      return "Get a written denial reason\nbefore you act.";
    case "pay":
      return "Amounts look correct.\nPay your provider.";
    default:
      return route.headline;
  }
}

export function decisionSubtext(analysis: AnalysisResult): string {
  const code = analysis.route.carcMatched;
  const { fixType } = analysis.route;

  if (fixType === "resubmit" && code) {
    return `Administrative denial (${code}). Wrong path = wasted weeks. Right path = corrected claim from billing office.`;
  }

  return analysis.route.userAction;
}

export function actorShort(actor: AnalysisResult["route"]["actor"]): string {
  switch (actor) {
    case "provider":
      return "Provider";
    case "plan":
      return "Payer";
    case "member":
      return "You";
  }
}

export function riskLabel(analysis: AnalysisResult): string {
  if (analysis.route.fixType === "appeal") return "Medium";
  if (analysis.route.fixType === "resubmit") return "Low";
  if (analysis.route.fixType === "pay") return "Low";
  return "Review";
}

export function buildCallScript(analysis: AnalysisResult): string {
  const claim = analysis.document.claimNumber ?? "on file";
  const code = analysis.route.carcMatched ?? "the denial code";
  const line = primaryDeniedLine(analysis);
  const cpt = line?.cptHcpcs ? ` on CPT ${line.cptHcpcs}` : "";

  if (analysis.route.fixType === "resubmit") {
    return `Hi, I'm calling about claim ${claim}. My EOB shows denial code ${code}${cpt}. Can your billing team review and send a corrected claim? Should I wait before paying?`;
  }

  if (analysis.route.fixType === "appeal") {
    return `Hi, I'm calling about claim ${claim}. My EOB shows denial code ${code}${cpt}. I'd like to understand what documentation you can provide to support an internal appeal.`;
  }

  return `Hi, I'm calling about claim ${claim}. My EOB shows ${code}${cpt}. Can you help me understand the next step based on this denial?`;
}

export function buildNextMoves(analysis: AnalysisResult): { title: string; detail: string }[] {
  const code = analysis.route.carcMatched ?? "the denial code";
  const claim = analysis.document.claimNumber ?? "your claim";
  const line = primaryDeniedLine(analysis);
  const cpt = line?.cptHcpcs ?? "the service";

  const fill = (text: string) =>
    text.replaceAll("{code}", code).replaceAll("{cpt}", cpt).replaceAll("{claim}", claim);

  if (analysis.route.nextSteps?.length) {
    return analysis.route.nextSteps.map((step) => ({
      title: fill(step.title),
      detail: fill(step.detail),
    }));
  }

  if (analysis.route.fixType === "resubmit") {
    return [
      {
        title: "Call your provider's billing office",
        detail: "Ask for the team that handles insurance claim corrections, not patient payments.",
      },
      {
        title: `Reference ${code} on CPT ${cpt}`,
        detail: `Claim ${claim} · ask what needs correcting.`,
      },
      {
        title: "Ask for a corrected claim",
        detail: "Confirm the date it was resubmitted to your insurer.",
      },
    ];
  }

  if (analysis.route.fixType === "appeal") {
    return [
      {
        title: "Gather clinical records",
        detail: "Ask your doctor for notes supporting medical necessity.",
      },
      {
        title: `File internal appeal for ${code}`,
        detail: "Use your plan's appeal portal or mail form.",
      },
      {
        title: "Track appeal deadline",
        detail: "Missing the window can forfeit your right to appeal.",
      },
    ];
  }

  return [
    {
      title: "Review the recommended route",
      detail: analysis.route.userAction,
    },
    {
      title: "Confirm with your plan",
      detail: "Verify deadlines and required forms before acting.",
    },
    {
      title: "Document everything",
      detail: "Save EOB, call notes, and any letters you send.",
    },
  ];
}

export function whyRouteText(analysis: AnalysisResult): string {
  const code = analysis.route.carcMatched;
  if (code && analysis.route.fixType === "resubmit") {
    return `${code}: ${analysis.route.headline} This is an administrative denial — the claim itself needs correcting, so a member appeal usually isn't the right first step. A corrected claim from the billing office is typically faster.`;
  }
  if (analysis.fallbackNote) return analysis.fallbackNote;
  if (analysis.route.citation) return analysis.route.citation;
  return analysis.narrative.summary.split("\n\n").slice(-1)[0] ?? analysis.route.userAction;
}

export function letterTitle(analysis: AnalysisResult): string {
  return hasLetterTemplate(analysis) ? "Resubmit request letter" : "Call script";
}

export function confidencePercent(analysis: AnalysisResult): number {
  return Math.round(analysis.document.extractionConfidence * 100);
}

export function confidenceLabel(analysis: AnalysisResult): {
  text: string;
  tone: "good" | "warn";
} {
  const confidence = analysis.document.extractionConfidence;
  if (confidence >= 0.85 && analysis.route.carcMatched) {
    return { text: "High confidence", tone: "good" };
  }
  if (confidence >= 0.7) return { text: "Medium confidence", tone: "warn" };
  return { text: "Low confidence — verify", tone: "warn" };
}

export function hasLetterTemplate(analysis: AnalysisResult): boolean {
  return analysis.route.fixType === "resubmit";
}
