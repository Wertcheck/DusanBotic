# Bildmaterial

## Herkunft (Stand: Prüfung der alten Wix-Website)
Die alte Website https://www.physio-praxis-botic.com/ enthält **keine Fotos der Praxis, der Räume oder des Teams**, sondern ausschließlich Stockfotos aus der Wix-Vorlage:

| Verwendet | Original (Wix) | Alt-Text im Original | Einsatz |
|---|---|---|---|
| `krankengymnastik-*.webp` | 5e8fbf2d…png (4992×3328) | „Physiotherapy" | Startseite, Leistungsprofil (Manuelle Therapie/Krankengymnastik) |
| `taping-*.webp` | 5c0f22c0…jpg (5616×3744) | „Child Physiotherapy" | Startseite + Leistungen (Taping) |
| `seniorengymnastik-*.webp` | bb71633f…jpg (7360×4912) | „Senior Physiotherapy" | Leistungen, Gruppen (Seniorengruppengymnastik) |
| `uebungsbaender-*.webp` | 4da96ef2…jpg (5616×3744) | „Exercise Bands" | Leistungen, Bewegung & Atmung |

Nicht übernommen: das „Hände"-Teamfoto (Klischee, kein inhaltlicher Mehrwert) und der Apple-Maps-Screenshot (fremdes Urheberrecht).

## ⚠️ Lizenzstatus: ungeklärt
Die Lizenz der Wix-Stockfotos außerhalb von Wix ist **nicht verifiziert**. Vor der Veröffentlichung bitte klären (Wix-Mediathek-Lizenz / Originalquelle) oder durch eigene Fotos ersetzen. **Empfehlung: echte Fotos von Praxis, Behandlungsräumen und Team** (mit schriftlicher Einwilligung der abgebildeten Personen; keine Patientenfotos).

## Bearbeitung (`tools/make-photos.py`)
Zuschnitt auf feste Seitenverhältnisse (Fokus auf das Motiv), Autokontrast, Duoton Tinte→Papier zu 55 % mit entsättigtem Original gemischt (einheitliche, ruhige Farbwelt passend zur CI), WebP (Qualität 76) in 480/800/1200 px. Gesamt ≈ 300 KB für alle Größen; pro Seitenaufruf werden nur die passenden, `loading="lazy"` geladenen Dateien übertragen. Originale liegen nicht im Repository.

## Einbau
Token `{{photo:name|Alt-Text|Bildunterschrift}}` (build.mjs) → `<figure class="shot">` mit `srcset`, `width`/`height` (kein Layout-Sprung), Alt-Text, Bildunterschrift. Bogen-Anschnitt per CSS. Das Hero lädt bewusst kein Foto (schneller LCP, Markenillustration).

## Austausch durch eigene Fotos
Neue Originale in `tools/make-photos.py` (`JOBS`) eintragen, Skript ausführen (`python3 tools/make-photos.py <Ordner>`), Maße in `PHOTO` in `build.mjs` anpassen, Alt-Texte prüfen (beschreiben, was zu sehen ist).
