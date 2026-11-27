import { getDb } from "@/server/db/client";

export type UserAction =
  | "call_provider"
  | "file_appeal"
  | "pay"
  | "unsure"
  | "other";

export type OutcomeStatus = "won" | "lost" | "pending" | "unknown";

export interface OutcomeRecord {
  id: number;
  caseId: string;
  userAction: UserAction;
  outcome: OutcomeStatus | null;
  notes: string | null;
  recordedAt: string;
}

export function saveOutcome(input: {
  caseId: string;
  userAction: UserAction;
  outcome?: OutcomeStatus | null;
  notes?: string | null;
}): OutcomeRecord {
  const db = getDb();
  const recordedAt = new Date().toISOString();

  const result = db
    .prepare(
      `INSERT INTO outcomes (case_id, user_action, outcome, notes, recorded_at)
       VALUES (?, ?, ?, ?, ?)`,
    )
    .run(
      input.caseId,
      input.userAction,
      input.outcome ?? null,
      input.notes ?? null,
      recordedAt,
    );

  return {
    id: Number(result.lastInsertRowid),
    caseId: input.caseId,
    userAction: input.userAction,
    outcome: input.outcome ?? null,
    notes: input.notes ?? null,
    recordedAt,
  };
}

export function listOutcomesForCase(caseId: string): OutcomeRecord[] {
  const rows = getDb()
    .prepare(
      `SELECT id, case_id, user_action, outcome, notes, recorded_at
       FROM outcomes WHERE case_id = ? ORDER BY recorded_at DESC`,
    )
    .all(caseId) as {
    id: number;
    case_id: string;
    user_action: UserAction;
    outcome: OutcomeStatus | null;
    notes: string | null;
    recorded_at: string;
  }[];

  return rows.map((row) => ({
    id: row.id,
    caseId: row.case_id,
    userAction: row.user_action,
    outcome: row.outcome,
    notes: row.notes,
    recordedAt: row.recorded_at,
  }));
}
