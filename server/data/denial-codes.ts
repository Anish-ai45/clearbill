import denialCodes from "@/data/denial_codes.json";
import type { DenialCodeEntry } from "@/shared/types/eob";

const entries = denialCodes as DenialCodeEntry[];

const byCode = new Map(entries.map((entry) => [entry.code.toUpperCase(), entry]));

export function getAllDenialCodes(): DenialCodeEntry[] {
  return entries;
}

export function getDenialCode(code: string): DenialCodeEntry | undefined {
  return byCode.get(normalizeCode(code));
}

export function normalizeCode(code: string): string {
  const trimmed = code.trim().toUpperCase();
  if (trimmed.includes("-")) return trimmed;
  const match = trimmed.match(/^([A-Z]{2})(\d+[A-Z]?)$/);
  if (match) return `${match[1]}-${match[2]}`;
  return trimmed;
}

export function collectCarcCodesFromDocument(
  lines: { carc?: string[]; prCodes?: string[] }[],
): string[] {
  const found = new Set<string>();
  for (const line of lines) {
    for (const code of line.carc ?? []) {
      found.add(normalizeCode(code));
    }
    for (const code of line.prCodes ?? []) {
      found.add(normalizeCode(code));
    }
  }
  return [...found];
}
