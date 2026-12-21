// SQLite (node:sqlite). Doppelbuchungsschutz: Prüfung + Einfügen in EINER Transaktion (BEGIN IMMEDIATE serialisiert Schreiber).
import { DatabaseSync } from 'node:sqlite';
import { mkdirSync } from 'node:fs';
import { dirname } from 'node:path';
export function openDb(file) {
  if (file !== ':memory:') mkdirSync(dirname(file), { recursive: true });
  const db = new DatabaseSync(file);
  db.exec(`PRAGMA journal_mode=WAL; PRAGMA busy_timeout=5000;
CREATE TABLE IF NOT EXISTS bookings(
  id TEXT PRIMARY KEY, treatment TEXT NOT NULL, start_ms INTEGER NOT NULL, end_ms INTEGER NOT NULL,
  name TEXT NOT NULL, phone TEXT NOT NULL, email TEXT, address TEXT, token_hash TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'booked', source TEXT NOT NULL DEFAULT 'web', created_ms INTEGER NOT NULL, cancelled_ms INTEGER);
CREATE INDEX IF NOT EXISTS ix_b_time ON bookings(start_ms, end_ms);
CREATE TABLE IF NOT EXISTS blocks(id TEXT PRIMARY KEY, start_ms INTEGER NOT NULL, end_ms INTEGER NOT NULL, reason TEXT, created_ms INTEGER NOT NULL);
CREATE INDEX IF NOT EXISTS ix_k_time ON blocks(start_ms, end_ms);`);
  return db;
}
/** Führt fn in einer exklusiven Transaktion aus. */
export function tx(db, fn) {
  db.exec('BEGIN IMMEDIATE');
  try { const r = fn(); db.exec('COMMIT'); return r; } catch (e) { try { db.exec('ROLLBACK'); } catch {} throw e; }
}
