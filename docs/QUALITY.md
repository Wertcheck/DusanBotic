# Bewertungsmatrix – „The $10K Checklist“ (Stand: Redesign v2)

Designrichtung v2: **„Stille Linie, in Bewegung“** – redaktionell (Instrument Serif + Manrope), ruhig und klinisch-warm, ergänzt um Dynamik: Markenfigur im Ausfallschritt auf organischer Fläche mit Parallax-Konturlinien, Wellen-Sektionsübergänge, scroll-gekoppeltes Leistungsband, Akzentfläche für Terminwege, clientseitige Orientierungshilfe. Marke: `docs/BRAND_GUIDELINES.md`. Buchung: `docs/BOOKING.md`. Vorher/Nachher: `docs/compare/`.

Bewertung = unabhängiges Review (separater, nur lesender QA-Agent, Screenshots 360–1440 px + automatische Prüfungen), danach Nachbesserung der gefundenen Mängel.

| # | Kriterium | Umsetzung | Prüfnachweis | Review (1–10) |
|---|-----------|-----------|--------------|---------------|
| 1 | Point of view | Eigene Markenfigur (Ausfallschritt, Arme diagonal) als Logo *und* Hero-Bild; Headline „Bewegung, die wieder trägt.“ mit Kursiv-Akzent; kein Karten-Template | Review, Screenshots vorher/nachher | 8 |
| 2 | Typografie | Instrument Serif + Manrope, selbst gehostet, skalierte Hierarchie | Test: 2 Familien, kein Inter/Roboto | 9 |
| 3 | Farbsystem | 5 Farben, ein Akzent (Ton), **0 Verläufe** | Test CSS-Audit `gradient`; Kontrast aller Textknoten auf 8 Seiten ≥ AA (inkl. Akzentfläche) | 8,5 |
| 4 | Hierarchie | Sektionsnummern, Labels, ein Primär-CTA je Bereich; Wellenübergänge | Review | 8 |
| 5 | Bildsprache | Eigene Illustration, keine Stockfotos; Hero mit Figur/Blob/Konturen. **Offen:** echte Praxisfotos; Hausbesuch-Grafik (Strahlenrouten) wirkt noch zurückhaltend | Review | 6,5–7 |
| 6 | Motion | Zeilen-Aufstieg, Linien-Zeichnen, Kopf-Pop, Blob-Drift, Parallax (max. ~0,14 × Scroll), Band, Seitenübergang. Alles aus bei `prefers-reduced-motion` (Band umbrochen statt abgeschnitten) | Test Reduced Motion; Review | 7,5 |
| 7 | Mobile | Eigenes Layout: Vollbild-Menü, feste Anruf-/Termin-Leiste, Listen statt Spalten, Figur schon im ersten Screen sichtbar, Chips neu platziert | Overflow-Test 360–1440 px; Tap-Ziele ≥ 44 px | 7,5–8 |
| 8 | Unsichtbares | Semantik, Tastatur (Finder per Pfeiltasten), Skip-Link, JSON-LD je indexierbarer Seite (Physiotherapy / WebPage + BreadcrumbList), Canonical/OG, 0 externe Anfragen | 105/106 automatische Prüfungen (die verbleibende „keine localhost-URLs“ gilt nur für Produktions-Build und ist dort erfüllt); Phase 1: FCP ≈ 0,8 s, kritisch 94 KB | 7–8 |

## Behobene Review-Befunde
Hero-Chips verdeckten die Figur → neu platziert; Reduced-Motion-Band abgeschnitten → umbrochen; Pfeil-Icon auf hellem Button → Tintenfarbe; doppelte Mobil-CTAs → Hero-Telefon-Button mobil entfernt (Leiste bleibt); `scroll-margin` für Anker/Finder; JSON-LD auf allen indexierbaren Seiten.

## Offene Punkte
Echte Fotos/Teamfotos; Entscheidung zur Online-Buchung (`docs/BOOKING.md`); USt-IdNr. im Impressum; Lighthouse/axe nicht im Container ausgeführt (nach Deployment empfohlen); Logo-Mindestgröße 24 px nur per Sichtprüfung belegt.

## Nachbesserung 3 – Lighthouse & Buchung (lokaler Build, Lighthouse 13, Chromium headless)
| Seite | Profil | Perf | A11y | Best Pr. | SEO | LCP | CLS | TBT |
|---|---|---|---|---|---|---|---|---|
| Start | Mobil | 100 | 100 | 100 | 92* | 1,1 s | 0 | 40 ms |
| Start | Desktop | 100 | 100 | 100 | 92* | 0,3 s | 0 | 0 |
| Kontakt | Mobil / Desktop | 100 / 100 | 100 / 100 | 100 / 100 | 100 / 100 | 1,1 / 0,3 s | 0,002 / 0,004 | 20 / 0 ms |
| Leistungen | Mobil | 100 (vorher 96, CLS 0,128) | 100 | 100 | 100 | 1,1 s | 0 | 0 |
\* „canonical ungültig“ nur im lokalen Build (Canonical zeigt auf `localhost`); gegen die Live-URL nach Deployment erneut messen.
Behoben: Layout-Shift auf Leistungen (kursive Schrift nicht vorgeladen → Preload ergänzt); Hausbesuch-Grafik mit Salbei-Fläche und größerem Haus aufgewertet.
Buchung: Doctolib erneut geprüft (Websuche + Profilseite): weiterhin nur das Profil „Dusan Botic“ mit Seestraße 64, 13347 Berlin – nicht der Praxisstandort; auch die Wix-Seite verlinkt kein Doctolib. Daher keine Verlinkung. Der Buchungsschalter (`BOOKING_URL`) ist per `tests/booking.cjs` geprüft (Header, Hero, Kontakt, Footer, mobile Leiste, Menü, Hinweisdialog).
