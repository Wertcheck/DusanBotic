# Deployment – Website + Buchungssystem (Empfehlung: Render)

Diese Anleitung bringt die **statische Website** und das **Buchungs-Backend** gemeinsam online. Sie setzt keine Vorkenntnisse in Node.js voraus, aber ein Konto bei einem Hoster und ein Git-Repository (Render deployt aus Git, nicht aus einer ZIP-Datei).

> **Stand/Ehrlichkeit:** Alles in dieser ZIP wurde lokal getestet (siehe Abschnitt 9). **Nicht getestet** werden konnten ein Deployment bei Render selbst, das Docker-Image (in der Entwicklungsumgebung stand kein Docker-Daemon zur Verfügung), echter SMTP-Versand und echte Domains. Plattform-Einzelheiten (Menüs, Preise, Header-Verhalten) bitte beim ersten Durchlauf gegen die aktuelle Render-Dokumentation prüfen.

---
## 1. Plattformwahl: warum Render

Das Backend ist ein **dauerhaft laufender Node-22-Prozess mit SQLite-Datei** (`node:sqlite`). Der Doppelbuchungsschutz beruht auf einer exklusiven Datenbanktransaktion (`BEGIN IMMEDIATE`) auf **einer** Datenbank. Daraus folgt:

| Anforderung | Render | Cloudflare | Vercel |
|---|---|---|---|
| Laufender Node-22-Prozess | ✅ Docker-/Node-Webservice | ❌ Workers (V8-Isolate, kein `node:sqlite`, kein Dateisystem) | ❌ Serverless-Funktionen |
| Dauerhafte Datei (SQLite) | ✅ Persistent Disk (`/data`) | ❌ (nur D1/KV/Durable Objects → Neuentwicklung) | ❌ (Dateisystem flüchtig) |
| Transaktionale Reservierung unverändert | ✅ | ⚠️ D1 ohne interaktive Transaktionen; nur mit Umbau (Durable Objects) | ⚠️ nur mit externer Datenbank |
| EU-Region wählbar | ✅ Frankfurt | ✅ | ✅ (Funktionsregion) |
| Statische Website | ✅ Static Site (kostenlos) | ✅ Pages (kostenlos) | ✅ |
| **Code unverändert lauffähig** | **✅** | ❌ Rewrite nötig | ❌ Rewrite + externe DB nötig |

**Entscheidung:** Render, **ohne Architekturänderung**. Cloudflare Pages/Vercel wären für die *statische Seite* möglich, das Backend bräuchte dort eine Neuimplementierung gegen eine externe Datenbank – technisch nicht notwendig und mit höherem Risiko (Doppelbuchungsschutz müsste neu entworfen und getestet werden). Ein günstiger EU-VPS mit Docker + Caddy ist die gleichwertige Alternative (Abschnitt 8).

**Kosten (nicht von mir aktiviert, Preise bitte aktuell prüfen):** Static Site: kostenlos. Backend: Plan *Starter* (kostenpflichtig, monatlich) + Persistent Disk (nach GB abgerechnet). Ohne Disk gingen alle Buchungen bei jedem Neustart verloren – deshalb ist der kostenlose Plan nicht geeignet. Zusätzlich: Domain, E-Mail-Postfach mit SMTP.

---
## 2. Inhalt der ZIP

```
build.mjs, illustrations.mjs, src/, assets/    Website (Quellen; Build → dist/)
server/                                       Buchungs-Backend (Node 22, keine Abhängigkeiten)
  server.mjs  lib/  migrations/001_init.sql   API, Logik, Datenbankschema + Migrationen
  practice-config.json                        Praxisangaben (Zeiten/Dauern – vom Inhaber zu füllen!)
  backup.mjs  Dockerfile  docker-entrypoint.sh
render.yaml                                   Render-Blueprint (Website + Backend)
.env.example                                  ALLE Umgebungsvariablen dokumentiert (ohne Werte)
tests/                                        automatisierte Tests
docs/                                         Datenschutz/AVV, Backend, Buchungskonfiguration, Marke, Bilder
.github/workflows/pages.yml                   optional: GitHub-Pages-Deployment (für Render nicht nötig)
```
Es gibt **keine** `node_modules`, **keine** Zugangsdaten und keine vorgebauten Dateien (`dist/` entsteht beim Build). Voraussetzung lokal: **Node.js ≥ 22.13**.

---
## 3. Vorbereitung (einmalig)

1. **Praxisangaben ausfüllen** – `server/practice-config.json`: `slotStepMinutes`, `minLeadHours`, `maxDaysAhead`, `cancelUntilHours`, `capacity`, `hours` (je Wochentag Zeitfenster), `breaks`, je Terminart `durationMin`/`bufferMin`. Erklärung und Beispiel: `docs/BOOKING_CONFIG.md`. **Ohne diese Angaben bietet das System bewusst keinen einzigen Termin an.**
2. **Rechtstexte prüfen** (`src/pages/impressum.html`, `datenschutz.html`) – Details siehe `docs/DATENSCHUTZ_AVV.md`. Fotos: Lizenz klären oder ersetzen (`docs/IMAGES.md`).
3. **Konten/Verträge** (Voraussetzungen, ich konnte/durfte keine abschließen): Render-Konto (+ AVV/DPA), **Domain** (z. B. `www.…` für die Website, `api.…` oder `termin.…` für das Backend), **E-Mail-Postfach mit SMTP-Zugang** bei einem Anbieter mit AVV (bevorzugt EU).
4. **Git-Repository anlegen** (privat), ZIP entpacken, `git init`, committen, pushen. `.env` ist in `.gitignore` und darf nie eingecheckt werden.

---
## 4. Deployment bei Render (Schritt für Schritt)

Empfohlene Reihenfolge: **erst die Website ohne Buchung, dann das Backend, dann die Buchung einschalten.**

1. Render → **New → Blueprint** → Repository wählen. Render liest `render.yaml` und legt an:
   - `praxis-buchung-api` (Docker, Region Frankfurt, Disk 1 GB unter `/data`, Health-Check `/api/health`)
   - `praxis-website` (Static Site, `node build.mjs`, Ausgabe `dist`)
2. Beim Anlegen fragt Render die Werte mit `sync: false` ab. **Erstes Deployment:**
   - Website: `SITE_URL` = vorgesehene öffentliche URL (z. B. `https://www.praxis-domain.de`); `BOOKING_API_URL`, `BOOKING_PROVIDER_COMPANY`, `BOOKING_AVV_CONFIRMED` **leer lassen** → die Seite läuft mit „Termin anfragen“ (E-Mail), nichts wird erfunden.
   - Backend: `ALLOW_ORIGIN` und `SITE_URL` = dieselbe Website-URL (ohne Pfad, ohne Slash am Ende bei `ALLOW_ORIGIN`); SMTP-Werte (`SMTP_HOST`, `SMTP_USER`, `SMTP_PASS`, `SMTP_FROM`) eintragen. `ADMIN_TOKEN` erzeugt Render zufällig.
3. **Domains:** In beiden Diensten *Settings → Custom Domains* hinzufügen und die von Render angezeigten DNS-Einträge beim Domain-Anbieter setzen; HTTPS-Zertifikate stellt Render automatisch aus. (Ohne eigene Domain gehen auch die `*.onrender.com`-Adressen – dann diese URLs in `SITE_URL`/`ALLOW_ORIGIN` verwenden.)
4. **Backend prüfen:** `https://<backend>/api/health` → `{"ok":true}`; `https://<backend>/api/config` → ohne ausgefüllte `practice-config.json` `"configured":false`.
5. **Verträge abschließen** (Abschnitt 5 in `docs/DATENSCHUTZ_AVV.md`): AVV mit Render und dem E-Mail-Anbieter.
6. **Buchung einschalten** (Website-Dienst → Environment): `BOOKING_API_URL=https://<backend-url>` (ohne Slash am Ende), `BOOKING_PROVIDER_COMPANY=Render Services, Inc.` (Name laut AVV), `BOOKING_AVV_CONFIRMED=yes` → **Manual Deploy**. Alle Buttons heißen dann „Termin buchen“. Setzt man `BOOKING_API_URL` ohne `BOOKING_AVV_CONFIRMED=yes`, bricht der Build absichtlich ab.
7. **Abnahme mit Testdaten** (niemals echte Patienten): Termin buchen → Bestätigungsmail kommt an → Link in der Mail öffnet die Verwaltung → Termin verschieben/absagen → zweiten Browser parallel dieselbe Zeit buchen (muss abgelehnt werden) → Verwaltung `https://<website>/admin.html` mit dem `ADMIN_TOKEN` (Render → Backend → Environment) öffnen, Termin sehen, stornieren, Sperrzeit anlegen.
8. **Rate-Limit prüfen:** Das Backend nimmt hinter dem Render-Proxy die Client-IP aus `X-Forwarded-For` (`TRUST_PROXY=1`, `TRUST_PROXY_HOPS=1`). Falls vor Render zusätzlich ein weiterer Proxy/CDN steht, `TRUST_PROXY_HOPS` entsprechend erhöhen. (Die Anzahl der Proxy-Stationen bei Render konnte ich nicht testen – bei auffällig gemeinsamen Limits den Wert anpassen.)

**Wichtig bei Render:** Der Backend-Dienst muss **eine** Instanz bleiben (Disk + SQLite, nicht horizontal skalieren). Während eines Deployments gibt es kurze Unterbrechungen.

---
## 5. Umgebungsvariablen
Vollständige, kommentierte Liste: **`.env.example`**. Geheimnisse (`ADMIN_TOKEN`, `SMTP_USER`, `SMTP_PASS`) nur im Dashboard setzen, nie in Dateien/Repository. Ein automatischer Test stellt sicher, dass jede im Code verwendete Variable dokumentiert ist.

## 6. Datenbank & Migrationen
- Schema: `server/migrations/001_init.sql`. Das Backend wendet fehlende Migrationen **beim Start automatisch** an (je in einer Transaktion; Version in `PRAGMA user_version`). Neue Änderungen = neue Datei `002_….sql`, niemals alte Dateien ändern.
- Manuell: `npm run migrate` (zeigt die Schema-Version).
- **Backup:** `npm run backup` bzw. `node server/backup.mjs <Ordner>` erstellt eine konsistente Kopie (auch im laufenden Betrieb). Auf Render zusätzlich Disk-Snapshots nutzen/prüfen. Backups enthalten Patientendaten → zugriffsgeschützt, in der EU, und ebenfalls nach spätestens 90 Tagen löschen. **Wiederherstellung:** Dienst stoppen, Backup als `/data/bookings.sqlite` einspielen, Dienst starten.
- **Aufbewahrung:** Buchungen werden 90 Tage nach dem Termin automatisch gelöscht (`retentionDays`).

## 7. Betrieb
Updates: neue Version ins Repository pushen → in Render *Manual Deploy*. Token-Wechsel: neuen `ADMIN_TOKEN` setzen, Dienst neu starten. Logs enthalten keine personenbezogenen Daten (nur Buchungs-IDs). Uptime-Überwachung auf `/api/health` einrichten.

## 8. Alternative: eigener EU-Server (VPS)
`docker build -f server/Dockerfile -t praxis-buchung .` · `docker run -d --restart=always -p 127.0.0.1:8787:8787 -v praxis-data:/data --env-file buchung.env praxis-buchung` · Caddy: `api.praxis-domain.de { reverse_proxy 127.0.0.1:8787 }`. Website: `node build.mjs` mit denselben Variablen und `dist/` auf beliebigem Webspace ausliefern (`HOSTING` entsprechend setzen bzw. Datenschutztext anpassen). AVV mit dem Server-Hoster nötig. Details: `docs/BACKEND.md`.

## 9. Tests (lokal, vor dem Export ausgeführt)
`node tests/backend.cjs` (API, Doppelbuchung, Token, Limits, CORS, SMTP-Mock) · `node tests/deploy.cjs` (Migrationen, Backup, Proxy-IP, Prozessstart/SIGTERM, Variablen-Doku, keine Geheimnisse) · Browser-Tests (benötigen `playwright`, nur Entwicklung): `qa.cjs`, `booking.cjs`, `embed.cjs`, `booking-e2e.cjs` – Aufruf siehe `README.md`.

## 10. Was Sie noch liefern müssen (externe Voraussetzungen)
Öffnungszeiten/Dauern · Render-Konto + AVV · Domain · SMTP-Postfach + AVV · Prüfung Impressum/Datenschutzerklärung (ggf. Anwalt/Datenschutzbeauftragte) · Foto-Lizenzen oder eigene Fotos · Verzeichnis der Verarbeitungstätigkeiten/TOMs. Ohne diese Punkte darf die Buchung **nicht** eingeschaltet werden.
