# Eigenes Buchungs-Backend (`server/`)

> **Deployment-Anleitung (Render, Schritt für Schritt): `DEPLOYMENT.md` im Projektstamm.** Datenschutz/AVV: `docs/DATENSCHUTZ_AVV.md`. Variablen: `.env.example`.

Statt eines fremden Buchungsdienstes betreibt die Praxis ein kleines **eigenes Backend** (Node ≥ 22, **keine Abhängigkeiten**, SQLite). Die statische Website (GitHub Pages) spricht über HTTPS mit dieser API. Es ist **keine Kalenderlogik im Browser**: Verfügbarkeit, Reservierung und Doppelbuchungsschutz passieren ausschließlich serverseitig in einer Datenbanktransaktion.

## Warum diese Lösung
Bewertet wurden Terminland, samedi, Cal.com, SimplyBook/Appointlet (`docs/BOOKING.md`). Alle brauchen ein **Konto + Vertrag/AVV durch den Inhaber** – das darf ich nicht abschließen. Das eigene Backend ist mit den vorhandenen Mitteln **vollständig implementier- und testbar**, hat keine Lizenzkosten und keinen Drittanbieter für Patientendaten. Preis dafür: **Betrieb und Pflege liegen bei der Praxis** (Server, Updates, Backups). Wer das nicht möchte, nimmt weiterhin einen Anbieter (`BOOKING_EMBED_URL`, siehe `docs/BOOKING.md`).

## Funktionen
- Terminarten + Dauer + Pufferzeit (z. B. Hausbesuch) aus `server/practice-config.json`
- Arbeitszeiten je Wochentag (mehrere Fenster), Pausen, Slot-Raster, Vorlaufzeit, maximale Vorausbuchung, Stornofrist, Kapazität (Anzahl Behandler)
- Freie Zeiten aus der Datenbank (nie aus dem Browser); Slots werden bei der Buchung **erneut serverseitig geprüft**
- Verbindliche Buchung (Transaktion `BEGIN IMMEDIATE`; 8 parallele Anfragen auf einen Slot → genau 1 Erfolg)
- Bestätigungs-E-Mail (SMTP/TLS) mit Link zum Ändern/Absagen; Token nur im URL-**Fragment**, in der DB nur als Hash
- Patient: Termin ändern, absagen (Stornofrist konfigurierbar)
- Praxis: Verwaltungsseite `admin.html` (Token-Login): Kalender, Stornieren, Urlaub/Sperrzeiten, manuelle Buchung (API `/api/admin/book`)
- Automatische Löschung nach `retentionDays` (Standard 90 Tage nach dem Termin)
- Schutz: Rate-Limit, Größenlimit, CORS nur für die Website-Origin, `no-store`, Verwaltung ohne starkes `ADMIN_TOKEN` (≥ 16 Zeichen) gesperrt, keine personenbezogenen Daten in Logs

## Konfiguration durch die Praxis (`server/practice-config.json`)
Ausgeliefert **ohne** Arbeitszeiten/Dauern → `configured:false`, das System bietet **keine** Termine an (nichts erfunden). Zu füllen: `slotStepMinutes`, `minLeadHours`, `maxDaysAhead`, `cancelUntilHours`, `capacity`, `hours` (`mon`…`sun`: `[["09:00","12:00"],["13:00","17:00"]]`), `breaks`, je Terminart `durationMin`/`bufferMin`. Liste: `docs/BOOKING_CONFIG.md`.

## Umgebungsvariablen (Server)
| Variable | Bedeutung |
|---|---|
| `ADMIN_TOKEN` | Zugangs-Token der Verwaltung (zufällig, ≥ 16 Zeichen, z. B. `openssl rand -base64 24`) |
| `ALLOW_ORIGIN` | Website-Origin, z. B. `https://wertcheck.github.io` (nur diese Origin darf die API nutzen) |
| `SITE_URL` | Basis-URL der Website inkl. Pfad (für den Link in der Bestätigungsmail), z. B. `https://wertcheck.github.io/DusanBotic` |
| `MAIL_MODE=smtp`, `SMTP_HOST`, `SMTP_PORT` (587/465), `SMTP_USER`, `SMTP_PASS`, `SMTP_FROM` | E-Mail-Versand über ein Praxis-Postfach (TLS/STARTTLS). Ohne `smtp` nur Test-Outbox! |
| `DB_FILE`, `CONFIG_FILE`, `PORT`, `HOST`, `TRUST_PROXY=1` (hinter Reverse-Proxy) | Betrieb |

## Betrieb (Beispiel)
1. EU-Server (z. B. kleiner VPS, ca. 4–6 €/Monat – Richtwert, vorab prüfen) mit **AVV des Hosters**, verschlüsselter Festplatte, regelmäßigen Backups, automatischen Updates.
2. `docker build -t praxis-buchung -f server/Dockerfile .` und `docker run -d --restart=always -p 127.0.0.1:8787:8787 -v praxis-data:/data --env-file buchung.env praxis-buchung` (oder `node server/server.mjs` hinter systemd).
3. HTTPS-Reverse-Proxy (z. B. Caddy: `termin.praxis-domain.de { reverse_proxy 127.0.0.1:8787 }`) – Domain nötig.
4. GitHub → Settings → Secrets and variables → **Variables**: `BOOKING_API_URL=https://termin.praxis-domain.de`, `BOOKING_PROVIDER_COMPANY=<Hoster laut AVV>`, `BOOKING_AVV_CONFIRMED=yes` (erst setzen, wenn AVV mit Hoster und Mail-Dienstleister geschlossen sind). Danach Pages-Workflow ausführen: Alle Buttons heißen dann **„Termin buchen“** und führen zur Buchung.
5. Echt-Test mit **Testdaten** (nie echte Patienten): buchen → Mail → Praxis-Kalender → absagen → Doppelbuchung.

## Datenschutz & Sicherheit (Bewertung)
Stärken: Datensparsam (Name, Telefon, E-Mail, Terminart/-zeit, Adresse nur bei Hausbesuch), ausdrückliche Warnhinweise gegen Diagnoseangaben, kein Browser-Speicher/Cookies, Daten nie in URL-Parametern, Token gehasht, automatische Löschung, CSP für die Buchungsseite (`connect-src` nur Backend-Origin), kein Drittanbieter-Skript.
Pflichten der Praxis: AVV mit Hoster und E-Mail-Dienstleister, Verzeichnis der Verarbeitungstätigkeiten, TOMs (Zugang, Backups, Updates), Datenschutzerklärung 4a juristisch prüfen, Verwaltungs-Token sicher verwahren/rotieren. Die Admin-Authentifizierung ist ein **einzelnes Geheimnis** (kein 2FA, keine Benutzerkonten) – für eine kleine Praxis vertretbar, bei mehreren Mitarbeitenden besser ergänzen. SQLite ist nicht in der Anwendung verschlüsselt (Festplattenverschlüsselung nötig). Ein externes Pentest hat nicht stattgefunden.
