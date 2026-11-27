import type Database from "better-sqlite3";

export function initSchema(db: Database.Database): void {
  db.exec(`
    CREATE TABLE IF NOT EXISTS cases (
      case_id TEXT PRIMARY KEY,
      created_at TEXT NOT NULL,
      expires_at TEXT NOT NULL,
      payer TEXT,
      primary_carc TEXT,
      route_primary TEXT,
      extraction_mode TEXT NOT NULL,
      analysis_json TEXT NOT NULL
    );

    CREATE INDEX IF NOT EXISTS idx_cases_expires_at ON cases(expires_at);

    CREATE TABLE IF NOT EXISTS outcomes (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      case_id TEXT NOT NULL,
      user_action TEXT NOT NULL,
      outcome TEXT,
      notes TEXT,
      recorded_at TEXT NOT NULL,
      FOREIGN KEY (case_id) REFERENCES cases(case_id)
    );

    CREATE INDEX IF NOT EXISTS idx_outcomes_case_id ON outcomes(case_id);
  `);
}
