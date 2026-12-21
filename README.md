# Physiotherapie Praxis Dusan Botic – Website

Statische, abhängigkeitsfreie Website (HTML/CSS/Vanilla-JS, Build per Node-Skript). Keine Cookies, kein Tracking, keine externen Schriften.

```
src/pages/*.html   Seiteninhalte (Meta als JSON-Kommentar in Zeile 1)
src/style.css      Designsystem „Stille Linie“
src/script.js      Navigation, Linien-Animation, Formular
illustrations.mjs  Eigene Linien-Illustrationen (SVG)
build.mjs          Layout (Header/Footer/Meta/JSON-LD), Sitemap, robots.txt → dist/
tests/qa.cjs       Automatisierte QA (Meta, Kontrast, Tastatur, Mobil, Reduced Motion, Performance)
docs/QUALITY.md    Bewertungsmatrix „$10K Checklist“
```

**Entwickeln:** `node build.mjs` · `python3 -m http.server 8765 -d dist` · `BASE=http://localhost:8765 node tests/qa.cjs`
(QA und Screenshots benötigen `playwright`.) **Stammdaten** (Adresse, Telefon, E-Mail) stehen zentral in `build.mjs` (`BUSINESS`).
**Deployment:** vollständige Anleitung in `DEPLOYMENT.md` (Empfehlung: Render, `render.yaml`); Variablen: `.env.example`; Datenschutz/AVV: `docs/DATENSCHUTZ_AVV.md`. Optional: GitHub Pages (`.github/workflows/pages.yml`, nur Website).

## Marke & Buchung (Redesign v2)
- Corporate Identity: `docs/BRAND_GUIDELINES.md`, Logos: `assets/brand/`, Generator `tools/make-logos.cjs`, `tools/make-icons.cjs`.
- Online-Buchung: `docs/BOOKING.md` (Anbieterwahl, Architektur, Inbetriebnahme) und `docs/BOOKING_CONFIG.md` (Übergabeliste). Aktivierung per Build-Variablen `BOOKING_EMBED_URL` (iFrame, Zwei-Klick) oder `BOOKING_URL` (Weiterleitung) plus `BOOKING_AVV_CONFIRMED=yes`.
- Tests: `node tests/qa.cjs` (Server auf `BASE`, Build mit `SITE_URL=$BASE`), `node tests/booking.cjs`, `node tests/embed.cjs` (Mock-Anbieter, keine echten Buchungen).
- Eigenes Buchungs-Backend: `server/` (Start `node server/server.mjs`), Doku `docs/BACKEND.md`; Tests `node tests/backend.cjs` (API) und `node tests/booking-e2e.cjs` (Browser, echter Ablauf mit Testdaten).

- Deployment-Tests: `node tests/deploy.cjs` (Migrationen, Backup, Proxy, Prozessstart, Variablen-Doku). Schema: `server/migrations/`. Backup: `npm run backup`.
