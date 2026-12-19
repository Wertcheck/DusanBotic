# Bewertungsmatrix – „The $10K Checklist“ (verbindlicher Standard)

Designrichtung: **„Stille Linie“** – redaktionell, ruhig, klinisch-warm. Eine durchgezogene Linie (Wirbelsäule · Atem · Wege) ist das Leitmotiv. Nummerierte Linienlisten statt Kartenraster, große Serifen-Headlines, ein einziger Akzent.

| # | Kriterium | Entscheidung / Ziel (vor Umsetzung festgelegt) | Messbarer Prüfnachweis | Ergebnis |
|---|-----------|-----------------------------------------------|------------------------|----------|
| 1 | Point of view | Redaktioneller Stil, Linien-Leitmotiv, keine Karten-/Pill-/Verlaufs-Optik, eigene Marke (Monogramm aus zwei Schwüngen) | Unabhängiges Design-Review; Screenshot-Sichtung | siehe unten |
| 2 | Typografie | Instrument Serif (Display) + Manrope (Text), beide selbst gehostet; Hierarchie nur über Größe/Gewicht/Kursiv | Computed-Styles: ≤ 2 Familien, definierte Skala; keine Inter/Roboto | siehe unten |
| 3 | Farbsystem | 5 Farben: Tinte-Petrol, Papier, Knochen, Salbei (nur Tönung), Ton-Rot (einziger Akzent). Keine Verläufe | CSS-Audit auf `gradient`; Kontrastberechnung aller Text/Hintergrund-Paare ≥ 4,5:1 (große Schrift ≥ 3:1) | siehe unten |
| 4 | Hierarchie | Primär/Sekundär/Tertiär je Sektion, Weißraum ≥ 96 px Desktop, keine Wände aus Karten | Screenshot-Review; max. 1 Primär-CTA je Viewport | siehe unten |
| 5 | Bildsprache | Keine Stockfotos (keine echten Praxisfotos vorhanden). Eigene Linien-Illustrationen in einheitlicher Art Direction (Strichstärke, Farben) | Alle Bilder = eigene SVGs, 0 Fremdbilder; Fotos als offener Punkt | siehe unten |
| 6 | Motion | Linien zeichnen sich einmal ein, Haarlinien wachsen, Headline-Zeilen steigen im Hero auf, Hover-Unterstreichungen. Kein Fade-up auf Karten | Reduced-Motion-Test (keine Animation, Inhalt sichtbar); Code-Review | siehe unten |
| 7 | Mobile | Eigenes Mobile-Layout: Vollbild-Menü, Fakten-Leiste, feste Anruf-/Termin-Leiste, Listen statt Spalten, Daumen-Ziele ≥ 48 px | Screenshots 360/390/430 px; kein horizontaler Overflow; Tap-Target-Messung | siehe unten |
| 8 | Unsichtbares | < 2 s Laden, WCAG AA, Tastatur, Semantik, Meta/OG/JSON-LD, Sitemap | Gewicht in KB, Lighthouse/Playwright-Messung, axe-artige Checks, Tab-Test | siehe unten |
