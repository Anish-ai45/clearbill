export type DocumentType = "eob" | "bill" | "denial" | "unknown";

export type FixType =
  | "resubmit"
  | "appeal"
  | "dispute"
  | "nsa_dispute"
  | "proof"
  | "pay"
  | "verify"
  | "request_reason";

export type Actor = "member" | "provider" | "plan";

export interface EOBLine {
  lineNumber: number;
  serviceDate?: string;
  cptHcpcs?: string;
  description?: string;
  modifiers?: string[];
  billed?: number;
  allowed?: number;
  paid?: number;
  patientResponsibility?: number;
  carc?: string[];
  rarc?: string[];
  prCodes?: string[];
}

export interface EOBDocument {
  docType: DocumentType;
  payer?: string;
  claimNumber?: string;
  serviceDateStart?: string;
  serviceDateEnd?: string;
  denialDate?: string;
  lines: EOBLine[];
  extractionConfidence: number;
  extractionMode: "live" | "demo";
}

export interface DenialCodeEntry {
  code: string;
  plainEnglish: string;
  fixType: FixType;
  actor: Actor;
  deadlineType: "none" | "internal_appeal" | "nsa_dispute";
  priorityRank: number;
  appealLikely: boolean;
  userAction: string;
  letterTemplate: string | null;
  /** Supports {code}, {cpt}, {claim} placeholders. */
  nextSteps?: NextStep[];
}

export interface NextStep {
  title: string;
  detail: string;
}

export interface RouteResult {
  primary: string;
  fixType: FixType;
  actor: Actor;
  priorityRank: number;
  carcMatched?: string;
  letterTemplate: string | null;
  headline: string;
  userAction: string;
  citation?: string;
  nextSteps?: NextStep[];
}

export interface Deadline {
  type: "internal_appeal" | "nsa_dispute";
  label: string;
  dueDate: string;
  daysRemaining: number;
}

export interface AnalysisResult {
  caseId: string;
  createdAt: string;
  document: EOBDocument;
  carcCodesFound: string[];
  denialEntries: DenialCodeEntry[];
  route: RouteResult;
  deadlines: Deadline[];
  totalPatientResponsibility: number;
  narrative: {
    summary: string;
    lineExplanations: string[];
    docTypeNote: string;
  };
  fallbackNote?: string;
}
