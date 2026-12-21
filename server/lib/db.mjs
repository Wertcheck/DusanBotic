// SQLite (node:sqlite). Schema-Änderungen ausschließlich als nummerierte Migrationen in server/migrations/NNN_name.sql
// (PRAGMA user_version = Nummer der letzten angewendeten Migration). Migrationen laufen beim Start automatisch, je in einer Transaktion.
// Doppelbuchungsschutz: Prüfung + Einfügen in EINER Transaktion (BEGIN IMMEDIATE serialisiert Schreiber).
import { DatabaseSync } from 'node:sqlite';
import { mkdirSync, readdirSync, readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
const MIGRATIONS = join(dirname(fileURLToPath(import.meta.url)), '../migrations');
export function migrationFiles() {
  return readdirSync(MIGRATIONS).filter((f) => /^\d{3}_[\w-]+\.sql$/.test(f)).sort().map((f) => ({ version: parseInt(f, 10), file: f, sql: readFileSync(join(MIGRATIONS, f), 'utf8') }));
}
export function migrate(db) {
  const cur = db.prepare('PRAGMA user_version').get().user_version; const applied = [];
  for (const m of migrationFiles()) {
    if (m.version <= cur) continue;
    db.exec('BEGIN IMMEDIATE');
    try { db.exec(m.sql); db.exec(`PRAGMA user_version = ${m.version}`); db.exec('COMMIT'); applied.push(m.file); } catch (e) { try { db.exec('ROLLBACK'); } catch {} throw new Error(`Migration ${m.file} fehlgeschlagen: ${e.message}`); }
  }
  return applied;
}
export function openDb(file) {
  if (file !== ':memory:') mkdirSync(dirname(file), { recursive: true });
  const db = new DatabaseSync(file);
  db.exec('PRAGMA journal_mode=WAL; PRAGMA busy_timeout=5000; PRAGMA synchronous=FULL;');
  migrate(db);
  return db;
}
/** Führt fn in einer exklusiven Transaktion aus. */
export function tx(db, fn) {
  db.exec('BEGIN IMMEDIATE');
  try { const r = fn(); db.exec('COMMIT'); return r; } catch (e) { try { db.exec('ROLLBACK'); } catch {} throw e; }
}
