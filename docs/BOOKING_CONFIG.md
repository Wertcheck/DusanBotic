# Übergabeliste – Angaben des Praxisinhabers für die Online-Buchung

Nichts davon wurde erfunden oder veröffentlicht; die Website zeigt keine Verfügbarkeiten, bis der Anbieter sie liefert.

| # | Angabe | Wer / Wo | Status |
|---|---|---|---|
| 1 | Entscheidung für einen Anbieter (Empfehlung Terminland), Kostenübernahme (ab ca. 14,90 €/Monat, vor Vertrag prüfen) | Inhaber | offen |
| 2 | Konto beim Anbieter anlegen, **AVV unterzeichnen** | Inhaber | offen |
| 3 | Arbeitszeiten je Wochentag und je Behandler | Inhaber → Anbieter-Verwaltung | offen |
| 4 | Terminarten + **Dauer** je Art (z. B. Krankengymnastik, Manuelle Lymphdrainage, Atemtherapie, Neurologie/Orthopädie, Hausbesuch) | Inhaber | offen |
| 5 | Pausen, Urlaub, Feiertage, Sperrzeiten | Inhaber | offen |
| 6 | Buchungsregeln: Vorlaufzeit (frühestens/spätestens), max. Termine je Patient, Erstbesuch/Folgetermin | Inhaber | offen |
| 7 | Stornierungsfrist + Hinweistext (bis wann kostenfrei, Ausfallregelung) | Inhaber | offen |
| 8 | Hausbesuche: online buchbar oder nur telefonisch? Fahrzeit-Puffer, Einzugsgebiet (alle Bezirke laut Website) | Inhaber | offen |
| 9 | Verordnung (Rezept): Pflichtangabe/Hinweis im Formular? Keine Diagnosefelder! | Inhaber | offen |
| 10 | E-Mail-Adresse für Buchungsbenachrichtigungen (bisher stellabotic@googlemail.com – bestätigen; Gesundheitsdaten nie unverschlüsselt per Mail) und Telefon (030 219 11 777 – bestätigen) | Inhaber | zu bestätigen |
| 11 | Praxisinterne Zugangsdaten sicher verwalten (starkes Passwort, 2-Faktor, Zugriff nur Berechtigte) | Inhaber | offen |
| 11a | **Betrieb des Backends** (Variante eigenes Backend): EU-Server + Domain + HTTPS, SMTP-Postfach (Zugangsdaten), starkes `ADMIN_TOKEN`, AVV mit Hoster und Mail-Dienstleister, Backup-Konzept, Pflege/Updates (`docs/BACKEND.md`) | Inhaber/IT | offen |
| 12 | Einbettungs-URL, Firmenname und Datenschutz-URL des Anbieters → Build-Variablen (`docs/BOOKING.md`) bzw. bei eigenem Backend `BOOKING_API_URL` | Inhaber/Entwickler | offen |
| 13 | Juristische Prüfung Datenschutzerklärung 4a, Impressum (USt-IdNr.) | Inhaber/Berater | offen |
| 14 | Test mit Testdaten (nie echte Patientendaten) inkl. Doppelbuchung, Storno, Praxiskalender | Entwickler + Inhaber | nach Kontoerstellung |
