# Datenschutz, Sicherheit und Voraussetzungen (Buchungssystem)

> Keine Rechtsberatung. Die Texte und Maßnahmen sind eine technisch sorgfältige Grundlage; **Prüfung durch Datenschutzbeauftragte/Anwalt vor dem Livegang** wird empfohlen (Gesundheitsbezug: Praxis für Physiotherapie).

## 1. Welche Daten verarbeitet das System
| Daten | Zweck | Wo | Dauer |
|---|---|---|---|
| Name, Telefon, E-Mail | Terminvergabe, Bestätigung, Rückfragen | SQLite auf dem Backend-Server | 90 Tage nach dem Termin, dann automatische Löschung |
| Adresse (nur Hausbesuch) | Anfahrt | dito | dito |
| Terminart, Zeit | Terminplanung | dito | dito |
| Token (nur als SHA-256-Hash) | Ändern/Absagen durch Patient | dito | dito |
| IP-Adresse | Rate-Limit (nur im Arbeitsspeicher), Hoster-Logs | RAM / Hoster | Hoster-abhängig |
Das Formular fordert **keine Diagnosen/Gesundheitsangaben** und warnt ausdrücklich davor. „Terminart“ (z. B. Lymphdrainage) kann dennoch Rückschlüsse zulassen → als besondere Kategorie (Art. 9 DSGVO) behandeln, Hoster/Mail-Dienst entsprechend verpflichten.

## 2. Technische Schutzmaßnahmen (im Code umgesetzt und getestet)
- **Sichere Reservierung/Doppelbuchungsschutz:** Prüfung und Einfügen in einer exklusiven Transaktion (`BEGIN IMMEDIATE`), Slots werden bei der Buchung serverseitig erneut validiert; 8 parallele Anfragen auf einen Slot → genau 1 Erfolg (Test).
- **Zugriffsschutz:** Patienten-Token (zufällig, 192 Bit) nur als Hash gespeichert, im URL-Fragment (nicht in Server-Logs); Verwaltung nur mit `ADMIN_TOKEN` (≥ 16 Zeichen, sonst gesperrt; konstantzeitiger Vergleich); CORS nur für die eigene Website-Origin; Rate-Limits; Request-Größenlimit; `Cache-Control: no-store`; keine personenbezogenen Daten in Logs; keine Cookies, kein Tracking, keine Drittanbieter-Skripte.
- **Proxy-Härtung:** Client-IP aus `X-Forwarded-For` nur mit `TRUST_PROXY=1` und nur der konfigurierte Eintrag von rechts (nicht fälschbar durch den Client).
- **Datensparsamkeit & Löschung:** automatische Löschung (Standard 90 Tage), Backups mit Rotation (`BACKUP_KEEP_DAYS`).
- Grenzen: einzelnes Verwaltungs-Geheimnis (kein 2FA/keine Benutzerkonten), SQLite nicht anwendungsseitig verschlüsselt (Verschlüsselung des Datenträgers = Aufgabe des Hosters), kein externer Penetrationstest.

## 3. Verträge und Unterlagen, die VOR dem Livegang vorliegen müssen
1. **AVV (Art. 28 DSGVO) mit dem Hoster** des Backends (z. B. Render – Region Frankfurt wählen; Standardvertragsklauseln/Transfer-Garantien prüfen).
2. **AVV mit dem E-Mail-Dienstleister** (SMTP-Anbieter der Bestätigungsmails; bevorzugt EU).
3. **AVV/Hinweis zum Hosting der statischen Website** (Render Static oder anderer Anbieter; bei GitHub Pages Text in der Datenschutzerklärung beachten).
4. **Verzeichnis von Verarbeitungstätigkeiten** (Art. 30), **TOMs** (Art. 32), ggf. **Datenschutz-Folgenabschätzung** und Benennung eines Datenschutzbeauftragten (je nach Praxisgröße/Umfang der Gesundheitsdaten).
5. **Datenschutzerklärung und Impressum** prüfen: Abschnitt „Hosting“ wird über `HOSTING`/`HOSTING_REGION` erzeugt, Abschnitt 4a (Online-Terminbuchung) über `BOOKING_PROVIDER_COMPANY`. Bei anderem Hoster Text anpassen.
6. **Betroffenenrechte** organisatorisch regeln (Auskunft/Löschung auf Anfrage: Buchung in der Verwaltung stornieren; Löschung früher als 90 Tage = Eintrag per SQLite-Zugriff entfernen oder Backup/Restore-Prozess definieren).
7. **Backups** zugriffsgeschützt und in der EU; Wiederherstellungsprozess testen.
8. Der Build verhindert die Aktivierung der Buchung ohne `BOOKING_AVV_CONFIRMED=yes` – dieser Schalter ist eine **Selbstverpflichtung**: nur setzen, wenn Punkte 1–3 erledigt sind.

## 4. Zugangsdaten
Die ZIP enthält keine Zugangsdaten. `ADMIN_TOKEN`, `SMTP_USER`, `SMTP_PASS` werden ausschließlich im Dashboard des Hosters gesetzt. Wurde ein Geheimnis versehentlich im Chat/Repo veröffentlicht: sofort ändern.
