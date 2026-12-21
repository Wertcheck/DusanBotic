-- Initiales Schema. Zeitangaben: UTC-Millisekunden (INTEGER). Personenbezogene Daten: name, phone, email, address.
CREATE TABLE IF NOT EXISTS bookings(
  id TEXT PRIMARY KEY,                       -- zufällige UUID
  treatment TEXT NOT NULL,                   -- Terminart (ID aus practice-config.json)
  start_ms INTEGER NOT NULL, end_ms INTEGER NOT NULL,   -- end_ms inkl. Pufferzeit
  name TEXT NOT NULL, phone TEXT NOT NULL, email TEXT, address TEXT,   -- address nur bei Hausbesuch
  token_hash TEXT NOT NULL,                  -- SHA-256 des Verwaltungs-Tokens des Patienten (Klartext wird nie gespeichert)
  status TEXT NOT NULL DEFAULT 'booked',     -- booked | cancelled
  source TEXT NOT NULL DEFAULT 'web',        -- web | admin
  created_ms INTEGER NOT NULL, cancelled_ms INTEGER);
CREATE INDEX IF NOT EXISTS ix_b_time ON bookings(start_ms, end_ms);
CREATE TABLE IF NOT EXISTS blocks(           -- Sperrzeiten (Urlaub, Fortbildung …)
  id TEXT PRIMARY KEY, start_ms INTEGER NOT NULL, end_ms INTEGER NOT NULL, reason TEXT, created_ms INTEGER NOT NULL);
CREATE INDEX IF NOT EXISTS ix_k_time ON blocks(start_ms, end_ms);
