import { getDb } from "@/server/db/client";
import type { AnalysisResult } from "@/shared/types/eob";

const TTL_MS = 24 * 60 * 60 * 1000;

function purgeExpired(): void {
  const db = getDb();
  db.prepare("DELETE FROM cases WHERE expires_at <= ?").run(
    new Date().toISOString(),
  );
}

export function saveCase(analysis: AnalysisResult): void {
  purgeExpired();

  const db = getDb();
  const expiresAt = new Date(Date.now() + TTL_MS).toISOString();

  db.prepare(
    `INSERT OR REPLACE INTO cases (
      case_id, created_at, expires_at, payer, primary_carc, route_primary,
      extraction_mode, analysis_json
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
  ).run(
    analysis.caseId,
    analysis.createdAt,
    expiresAt,
    analysis.document.payer ?? null,
    analysis.route.carcMatched ?? analysis.carcCodesFound[0] ?? null,
    analysis.route.primary,
    analysis.document.extractionMode,
    JSON.stringify(analysis),
  );
}

export function getCase(caseId: string): AnalysisResult | null {
  purgeExpired();

  const db = getDb();
  const row = db
    .prepare(
      `SELECT analysis_json, expires_at FROM cases WHERE case_id = ? LIMIT 1`,
    )
    .get(caseId) as { analysis_json: string; expires_at: string } | undefined;

  if (!row) return null;

  if (row.expires_at <= new Date().toISOString()) {
    db.prepare("DELETE FROM cases WHERE case_id = ?").run(caseId);
    return null;
  }

  return JSON.parse(row.analysis_json) as AnalysisResult;
}

export function deleteCase(caseId: string): boolean {
  const result = getDb().prepare("DELETE FROM cases WHERE case_id = ?").run(caseId);
  return result.changes > 0;
}
