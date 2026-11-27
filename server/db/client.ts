import Database from "better-sqlite3";
import fs from "node:fs";
import path from "node:path";
import { initSchema } from "@/server/db/schema";

const globalDb = globalThis as typeof globalThis & {
  __clearbillDb?: Database.Database;
};

function resolveDbPath(): string {
  const configured = process.env.DATABASE_PATH?.trim();
  if (configured === ":memory:") return ":memory:";
  if (configured) return path.resolve(configured);

  return path.join(process.cwd(), "data", "clearbill.db");
}

export function getDb(): Database.Database {
  if (globalDb.__clearbillDb) return globalDb.__clearbillDb;

  const dbPath = resolveDbPath();
  fs.mkdirSync(path.dirname(dbPath), { recursive: true });

  const db = new Database(dbPath);
  db.pragma("journal_mode = WAL");
  initSchema(db);

  globalDb.__clearbillDb = db;
  return db;
}
