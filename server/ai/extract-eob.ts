import {
  logExtractComplete,
  logExtractStart,
  summarizeDocument,
} from "@/server/log/analysis-log";
import type { EOBDocument, EOBLine } from "@/shared/types/eob";

const EXTRACTION_SCHEMA = `Return ONLY valid JSON matching this shape:
{
  "docType": "eob" | "bill" | "denial" | "unknown",
  "payer": string | null,
  "claimNumber": string | null,
  "serviceDateStart": "YYYY-MM-DD" | null,
  "serviceDateEnd": "YYYY-MM-DD" | null,
  "denialDate": "YYYY-MM-DD" | null,
  "lines": [{
    "lineNumber": number,
    "serviceDate": "YYYY-MM-DD" | null,
    "cptHcpcs": string | null,
    "description": string | null,
    "modifiers": string[],
    "billed": number | null,
    "allowed": number | null,
    "paid": number | null,
    "patientResponsibility": number | null,
    "carc": string[],
    "rarc": string[],
    "prCodes": string[]
  }],
  "extractionConfidence": number between 0 and 1
}
Use CARC format like CO-4, PR-1 for payer adjustment codes in the carc array.
Put remark/alert codes (N522, M15, etc.) in rarc only — never in carc.
Do not invent codes not visible on the document.`;

export function getDemoDocument(): EOBDocument {
  return {
    docType: "eob",
    payer: "Demo Health Plan",
    claimNumber: "DEMO-001",
    serviceDateStart: "2026-03-15",
    denialDate: "2026-04-01",
    lines: [
      {
        lineNumber: 1,
        serviceDate: "2026-03-15",
        cptHcpcs: "99213",
        description: "Office visit",
        modifiers: [],
        billed: 250,
        allowed: 120,
        paid: 96,
        patientResponsibility: 24,
        carc: ["CO-45"],
        rarc: [],
        prCodes: ["PR-2"],
      },
      {
        lineNumber: 2,
        serviceDate: "2026-03-15",
        cptHcpcs: "80053",
        description: "Lab panel",
        modifiers: [],
        billed: 180,
        allowed: 0,
        paid: 0,
        patientResponsibility: 0,
        carc: ["CO-4"],
        rarc: ["N522"],
        prCodes: [],
      },
    ],
    extractionConfidence: 1,
    extractionMode: "demo",
  };
}

function parseJsonFromModel(text: string): Record<string, unknown> {
  const trimmed = text.trim();
  const fenced = trimmed.match(/```(?:json)?\s*([\s\S]*?)```/);
  const raw = fenced ? fenced[1].trim() : trimmed;
  return JSON.parse(raw) as Record<string, unknown>;
}

function normalizeLine(raw: Record<string, unknown>, index: number): EOBLine {
  return {
    lineNumber: Number(raw.lineNumber ?? index + 1),
    serviceDate: (raw.serviceDate as string) ?? undefined,
    cptHcpcs: (raw.cptHcpcs as string) ?? undefined,
    description: (raw.description as string) ?? undefined,
    modifiers: Array.isArray(raw.modifiers) ? (raw.modifiers as string[]) : [],
    billed: typeof raw.billed === "number" ? raw.billed : undefined,
    allowed: typeof raw.allowed === "number" ? raw.allowed : undefined,
    paid: typeof raw.paid === "number" ? raw.paid : undefined,
    patientResponsibility:
      typeof raw.patientResponsibility === "number"
        ? raw.patientResponsibility
        : undefined,
    carc: Array.isArray(raw.carc) ? (raw.carc as string[]) : [],
    rarc: Array.isArray(raw.rarc) ? (raw.rarc as string[]) : [],
    prCodes: Array.isArray(raw.prCodes) ? (raw.prCodes as string[]) : [],
  };
}

function normalizeDocument(
  raw: Record<string, unknown>,
  mode: "live" | "demo",
): EOBDocument {
  const linesRaw = Array.isArray(raw.lines) ? raw.lines : [];
  const docType = raw.docType as EOBDocument["docType"];

  return {
    docType: ["eob", "bill", "denial", "unknown"].includes(docType)
      ? docType
      : "unknown",
    payer: (raw.payer as string) ?? undefined,
    claimNumber: (raw.claimNumber as string) ?? undefined,
    serviceDateStart: (raw.serviceDateStart as string) ?? undefined,
    serviceDateEnd: (raw.serviceDateEnd as string) ?? undefined,
    denialDate: (raw.denialDate as string) ?? undefined,
    lines: linesRaw.map((line, index) =>
      normalizeLine(line as Record<string, unknown>, index),
    ),
    extractionConfidence:
      typeof raw.extractionConfidence === "number"
        ? raw.extractionConfidence
        : 0.5,
    extractionMode: mode,
  };
}

async function extractWithOpenAI(
  buffer: Buffer,
  mimeType: string,
): Promise<EOBDocument> {
  const apiKey = process.env.OPENAI_API_KEY;
  if (!apiKey) throw new Error("OPENAI_API_KEY not configured");

  const model = process.env.OPENAI_MODEL ?? "gpt-4o-mini";
  const startedAt = Date.now();
  logExtractStart({
    mode: "live",
    mimeType,
    fileSizeBytes: buffer.byteLength,
    model,
  });

  const base64 = buffer.toString("base64");
  const isPdf = mimeType === "application/pdf";
  const contentType = isPdf ? "application/pdf" : mimeType;

  const response = await fetch("https://api.openai.com/v1/chat/completions", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${apiKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      model,
      temperature: 0,
      response_format: { type: "json_object" },
      messages: [
        {
          role: "system",
          content: `You extract structured medical billing data from EOBs and denial letters. ${EXTRACTION_SCHEMA}`,
        },
        {
          role: "user",
          content: [
            {
              type: "text",
              text: "Extract all service lines, amounts, and CARC/RARC/PR codes from this document.",
            },
            isPdf
              ? {
                  type: "file",
                  file: {
                    filename: "eob.pdf",
                    file_data: `data:${contentType};base64,${base64}`,
                  },
                }
              : {
                  type: "image_url",
                  image_url: {
                    url: `data:${contentType};base64,${base64}`,
                  },
                },
          ],
        },
      ],
    }),
  });

  if (!response.ok) {
    const errorText = await response.text();
    throw new Error(`OpenAI extraction failed: ${errorText}`);
  }

  const payload = (await response.json()) as {
    choices: { message: { content: string } }[];
  };
  const content = payload.choices[0]?.message?.content;
  if (!content) throw new Error("Empty model response");

  const document = normalizeDocument(parseJsonFromModel(content), "live");
  logExtractComplete({
    mode: "live",
    durationMs: Date.now() - startedAt,
    document: summarizeDocument(document),
  });
  return document;
}

export async function extractEOB(
  buffer: Buffer,
  mimeType: string,
  options?: { demo?: boolean },
): Promise<EOBDocument> {
  const startedAt = Date.now();

  if (options?.demo) {
    const document = getDemoDocument();
    logExtractStart({ mode: "demo", reason: "demo_flag" });
    logExtractComplete({
      mode: "demo",
      durationMs: Date.now() - startedAt,
      document: summarizeDocument(document),
    });
    return document;
  }

  return extractWithOpenAI(buffer, mimeType);
}
