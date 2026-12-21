# Online-Terminbuchung – Entscheidung, Architektur, Inbetriebnahme

**Doctolib ist ausgeschlossen** (Vorgabe). Stand: Dezember 2026.

## Update: eigenes Buchungs-Backend (empfohlener Weg ohne Fremdvertrag)
Zusätzlich zur Anbieter-Einbettung gibt es nun ein **vollständig implementiertes, getestetes eigenes Backend** (`server/`, Beschreibung und Betrieb: `docs/BACKEND.md`). Es braucht keinen Anbietervertrag, aber einen **EU-Server, HTTPS-Domain, SMTP-Postfach und AVVs mit Hoster/Mail-Dienst** – diese liegen beim Inhaber. Aktivierung über `BOOKING_API_URL`; Vorrang vor `BOOKING_EMBED_URL`. Hero/Header/mobil: „Termin buchen“, Kontakt: „Online Termin buchen“.

## Status (ehrlich)
Die **Website-Seite der Buchung ist vollständig umgesetzt und getestet** (Seite `termin-buchen.html`, CTAs, Zwei-Klick-Einwilligung, CSP, Datenschutztext, Tests). Es ist **noch kein Anbieter-Konto vorhanden**: Ich habe weder ein Konto angelegt noch einen Vertrag geschlossen oder Kosten ausgelöst (Vorgabe). Deshalb zeigt die Live-Seite weiterhin „Termin anfragen“ (E-Mail-Anfrage); `termin-buchen.html` zeigt ohne Anbieter einen ehrlichen Hinweis „in Vorbereitung“ und ist `noindex`. Es wird nirgends eine Buchung vorgetäuscht. Die eigentliche Kalenderlogik (Verfügbarkeiten, Reservierung, Doppelbuchungsschutz, Bestätigungs-Mails, Storno, Praxiskalender) liefert bewusst der Anbieter serverseitig – eine eigene Kalenderlogik auf einer statischen Seite wäre unsicher und unzuverlässig.

## Entscheidungsmatrix (Recherche, Quellen teils Wettbewerber → vor Vertragsschluss beim Anbieter prüfen)
| Kriterium | **Terminland** (DE) | samedi (DE, Medizin) | Cal.com | SimplyBook.me / Appointlet |
|---|---|---|---|---|
| Einbettung | iFrame per `mode=frame` (Leitfaden „Einbindung in Ihre Webseite“) | Widget per Button oder iFrame (offizielles PDF) | Embed vorhanden (nicht geprüft) | Widget |
| Serverstandort | Deutschland (laut Vergleichsartikel; bestätigen) | Deutschland (bestätigen) | Free/Standard: **USA**; EU nur „cal.eu“ (Enterprise/≥50 Nutzer, Zukunft unklar) | SimplyBook: unklare Angaben; Appointlet: US-Bezug |
| AVV | „AGB ADV“-Dokument vorhanden (Inhalt prüfen) | bei Heilberufen üblich (anfordern) | DPA öffentlich, aber US-Transfer (DPF rechtlich angegriffen) | nicht belegt |
| Deutsche UI | ja | ja | ja | teils |
| Doppelbuchungsschutz, Bestätigung, Storno/Änderung | ja (Kernfunktion Terminbuchung SaaS) | ja | ja | ja |
| Pausen/Urlaub/Dauer je Terminart | ja | ja | ja | ja |
| Kosten (Richtwerte) | ab ca. **14,90 €/Monat** (DATEV-Marktplatz), Free-Stufe eingeschränkt | ca. **59 €/Monat je Behandler** (Drittquelle) | Free (US) / ab 12 $/Nutzer | ab ca. 9,90 € |
| Aufwand Einbindung | gering | gering (ca. ½ Tag laut Drittquelle) | gering | gering |
| Eignung Patientendaten (DSGVO) | **gut** | **gut** | **kritisch** (US) | **unklar** |

**Empfehlung: Terminland** – niedrigste Kosten, deutscher Anbieter, iFrame-Einbettung, kein Eigenaufbau. **Alternative: samedi**, wenn die Praxis eine medizinisch spezialisierte Lösung (Mehrbehandler, Patientenbenachrichtigungen) wünscht und die höheren Kosten trägt. Cal.com und die übrigen sind für Patientendaten ohne EU-Hosting/AVV-Klärung nicht empfohlen. Quellen: Terminland-Leitfaden/AGB/DATEV-Marktplatz, samedi-Widget-PDF, cal.com/dpa und cal.com/gdpr, Vergleichsartikel (meetergo/Zeeg – Wettbewerber, nur Hinweise).

## Architektur
```
Patient → termin-buchen.html (statisch, GitHub Pages)
            │  Zwei-Klick: iFrame wird erst nach Klick erzeugt (kein Laden vorher)
            ▼
        iFrame (Anbieter, HTTPS) ── Kalender, Reservierung, Doppelbuchungsschutz,
                                    Bestätigungs-Mail, Storno/Änderung (serverseitig beim Anbieter)
Praxis  → Verwaltungsoberfläche des Anbieters (Login + Passwort/2FA beim Anbieter)
```
Härtung auf der Seite: CSP-Meta (`frame-src` nur Anbieter-Origin, `default-src 'self'`), iFrame `sandbox` (ohne `allow-top-navigation`), `referrerpolicy=no-referrer`, kein Speichern der Einwilligung (kein Cookie/localStorage), keine Parameter in der URL, Build bricht ab, wenn Buchung ohne `BOOKING_AVV_CONFIRMED=yes` aktiviert wird. Hinweis: GitHub Pages kann keine HTTP-Header setzen; CSP ist als Meta-Tag umgesetzt (kein `frame-ancestors`).

## Inbetriebnahme (nach Entscheidung des Inhabers)
1. Konto beim Anbieter anlegen (Inhaber), **AVV unterzeichnen**, Terminarten/Zeiten konfigurieren (siehe `docs/BOOKING_CONFIG.md`), im Anbieter-Formular **keine Diagnose-/Freitextfelder** aktivieren.
2. Einbettungs-URL des Anbieters ermitteln (Terminland: Buchungsseiten-URL mit `mode=frame`).
3. Build mit Variablen (z. B. in `.github/workflows/pages.yml` als Repository-Variablen):
```
BOOKING_EMBED_URL=https://…  BOOKING_PROVIDER=Terminland  BOOKING_PROVIDER_COMPANY="<Firma laut AVV>"
BOOKING_PROVIDER_PRIVACY_URL=https://…  BOOKING_AVV_CONFIRMED=yes
```
4. Prüfen: `node tests/embed.cjs`, `node tests/booking.cjs`, danach **Echt-Test mit Testdaten** (Terminart wählen → Termin → Bestätigungs-Mail → im Praxiskalender sichtbar → stornieren → Doppelbuchung desselben Slots in zweitem Browser nicht möglich). Diese Echt-Tests sind erst nach Kontoerstellung möglich und **nicht durchgeführt**.
5. Datenschutzerklärung (Abschnitt 4a) und Impressum final juristisch prüfen lassen.
Falls ein Anbieter iFrames blockiert (`X-Frame-Options`), `BOOKING_URL` statt `BOOKING_EMBED_URL` nutzen (externe Weiterleitung mit Hinweisdialog).

## Doctolib (nur zur Dokumentation)
Ein Profil „Dusan Botic“ unter Seestraße 64, 13347 Berlin gehört nicht eindeutig zur Praxis (Markstraße 14); nicht verlinkt und laut Vorgabe nicht verwendet.
