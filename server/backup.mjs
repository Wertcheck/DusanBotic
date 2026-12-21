// Konsistente Sicherung der Datenbank (ohne Betriebsunterbrechung): node server/backup.mjs [Zielordner]
// Nutzt SQLite "VACUUM INTO" (atomar, konsistent auch bei laufendem Server). Backups enthalten personenbezogene Daten → verschlüsselt/EU/zugriffsgeschützt ablegen
// und nach retentionDays (Standard 90 Tagen) ebenfalls löschen.
import { DatabaseSync } from 'node:sqlite'; import { mkdirSync, existsSync, readdirSync, statSync, rmSync } from 'node:fs'; import { join } from 'node:path';
const src = process.env.DB_FILE || 'data/bookings.sqlite'; const dir = process.argv[2] || process.env.BACKUP_DIR || 'backups';
const keep = +(process.env.BACKUP_KEEP_DAYS || 14);
if (!existsSync(src)) { console.error('Datenbank nicht gefunden: ' + src); process.exit(1); }
mkdirSync(dir, { recursive: true });
const out = join(dir, `bookings-${new Date().toISOString().replace(/[:.]/g, '-')}.sqlite`);
const db = new DatabaseSync(src); db.exec('PRAGMA busy_timeout=5000'); db.exec(`VACUUM INTO '${out.replace(/'/g, "''")}'`); db.close();
for (const f of readdirSync(dir)) { const p = join(dir, f); if (/^bookings-.*\.sqlite$/.test(f) && Date.now() - statSync(p).mtimeMs > keep * 86400000) rmSync(p); }
console.log('Backup geschrieben: ' + out);
