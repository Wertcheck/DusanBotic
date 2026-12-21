# Online-Terminbuchung – Status, Befunde, Optionen

## Status
**Keine echte Online-Buchung aktiv.** Es gibt bewusst **keine Schein-Buchung**. Aktiv ist die datensparsame **Terminanfrage** (`kontakt.html#termin`): clientseitige Validierung, öffnet eine vorbereitete E-Mail (mailto), keine Übertragung an Server, keine Diagnosen/Gesundheitsdaten abgefragt (Hinweis im Formular), keine Daten in URL-Parametern. Telefon ist der schnellste Weg und prominent platziert (Hero, Buchungsabschnitt, mobile Leiste).

## Doctolib-Prüfung
- Gefunden: „Herr Dusan Botic, Physiotherapeut in Berlin“ – <https://www.doctolib.de/physiotherapie/berlin/dusan-botic>, aber **Seestraße 64, 13347 Berlin, Tel. +49 30 455 0960**.
- Unsere Praxis: **Markstraße 14, 13409 Berlin, Tel. 030 219 11 777**. Adresse und Telefon stimmen **nicht** überein → nicht als Praxisprofil verifiziert, **nicht verlinkt**. Ob es sich um denselben Inhaber (z. B. früherer Standort) handelt, kann nur der Inhaber bestätigen.
- Laut Doctolib-Community ist der „Website-Button“ ein Link auf das eigene Doctolib-Profil; er setzt einen Doctolib-Account der Praxis voraus (kostenpflichtiger Vertrag).

## So wird eine echte Buchung aktiviert (ohne Code-Umbau)
Build-Variablen setzen, z. B. im Workflow oder lokal:
```
BOOKING_URL=https://www.doctolib.de/…/praxisprofil  BOOKING_PROVIDER=Doctolib node -e "import('./build.mjs').then(m=>m.build())"
```
Dann wechseln alle CTAs auf „Online-Termin buchen“, öffnen **vor** der Weiterleitung einen Hinweisdialog (externer Anbieter, Datenschutz des Anbieters gilt) und verlinken mit `noopener`. Test: `node tests/booking.cjs`. Zusätzlich nötig: Datenschutzerklärung um den Anbieter ergänzen.

## Optionen & Entscheidungen des Inhabers
| Option | Voraussetzung | Datenschutz | Aufwand |
|---|---|---|---|
| Doctolib-Profil verlinken | Praxis hat/ bucht Doctolib-Vertrag, Profil mit korrekter Adresse | AVV/Anbieterhinweis, Doctolib-Datenschutz | gering (nur `BOOKING_URL`) |
| Terminland / Samedi (DE-Anbieter) | Vertrag, Terminarten + Dauern + Kalender einrichten, AVV | DSGVO, Hosting DE | mittel |
| Cal.com (EU-/Self-Host) | Hosting, Pflege | volle Kontrolle | hoch |
| Eigenes Backend | Server, Kalender-Sync, Benachrichtigungen, Stornoregeln, TOMs | höchste Verantwortung | hoch – nicht empfohlen für kleine Praxis |
Für jede echte Buchung müssen festgelegt werden: Terminarten (Praxis / Hausbesuch), Dauer je Leistung, Öffnungszeiten, Vorlaufzeit, Bestätigungs-/Erinnerungs-Mails, Stornierungsfrist, wer Verordnungen prüft. Da die Website statisch ist, braucht Echtzeit-Verfügbarkeit zwingend einen externen Dienst oder ein Backend.
**Zu klären (Inhaber):** (1) Ist das Doctolib-Profil Seestraße 64 die eigene Praxis? (2) Soll ein Anbieter beauftragt werden? (3) Welche Terminarten/Zeiten gelten?
