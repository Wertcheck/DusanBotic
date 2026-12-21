# Dusan Botic Physiotherapie – Brand Guidelines (Corporate Identity v2)

Stand: Redesign-Runde 2. Alle Dateien liegen unter `assets/brand/`, Entwürfe unter `docs/brand/concepts/`, Generator: `tools/make-logos.cjs`.

## 1. Markenidee
**„Bewegung, die wieder trägt.“** Ruhig, vertrauenswürdig, klinisch-warm – mit einem Impuls von Dynamik. Redaktionelle Typografie (Serif), klare Linien, ein einziger warmer Akzent. Keine Stockfotos, keine Verläufe, keine Fitness-Ästhetik.

## 2. Logo
**Symbol:** abstrakte, geometrische Figur im **Ausfallschritt mit erhobenen Armen** (Mobilisations-/Dehnposition). Kapselförmige Gliedmaßen, keine Anatomie, keine Details; Kopf in Akzentfarbe, geschwungene Standlinie in Akzentfarbe (Boden/Halt). Funktioniert ohne Wortmarke (bis 24 px erkennbar).
**Wortmarke:** „Dusan Botic“ in Instrument Serif, Zusatz „PHYSIOTHERAPIE · BERLIN“ in Manrope (Versalien, gesperrt). Text ist in Pfade umgewandelt (keine Schriftabhängigkeit).

| Variante | Datei (hell / dunkel) | Einsatz |
|---|---|---|
| Horizontal (Hauptlogo) | `logo-horizontal.svg` / `-dark.svg` | Header, Footer, Dokumente |
| Kompakt (Symbol + Name, gestapelt) | `logo-compact.svg` / `-dark.svg` | Schmale/quadratische Flächen |
| Symbol | `logo-symbol.svg` / `-dark.svg` | Avatare, Siegel, Stempel |
| Favicon | `favicon.svg`, `icon-tile.svg` | Browser-Tab (Tinte-Kachel, ohne Standlinie) |
| PNG-Icons | `apple-touch-icon.png` (180), `icon-192/512.png`, `social-icon-1024.png` | Homescreen, Social Media |

**Schutzzone:** mindestens die Höhe des Kopfkreises (≈ 1/8 der Symbolhöhe) rundum – praktisch: 1× Kopfdurchmesser frei.
**Mindestgrößen:** Horizontal ≥ 120 px Breite (Tagline ab ≈ 160 px lesbar), Symbol ≥ 24 px, Favicon-Kachel ≥ 16 px. Unter 160 px Breite Kompakt/Symbol statt Horizontal.
**Verboten:** Verzerren, Drehen, Verläufe/Schatten, Akzent- oder Fremdfarben ändern, Logo auf unruhigem Hintergrund, Symbol-Elemente trennen, Standlinie weglassen (außer Favicon).

### Konzeptbewertung (Entwürfe in `docs/brand/concepts/`)
Kriterien 1–5 (5 = best): Erkennbarkeit bei 24 px · Eindeutig physiotherapeutisch (nicht Sport/Tanz) · Eigenständigkeit · Passung zur Marke · Vektor-Sauberkeit.

| Entwurf | Idee | Erk. | Physio | Eigen. | Passung | Summe | Urteil |
|---|---|---|---|---|---|---|---|
| A | Ausfallschritt mit Reichweite | 4 | 3 | 3 | 3 | 13 | wirkt wie Turner/Strichmännchen |
| B | Brücke | 3 | 5 | 3 | 3 | 14 | Übung klar, Silhouette unruhig |
| C | Seitliche Reichweite | 4 | 4 | 2 | 3 | 13 | elegant, aber Clip-Art |
| D | Sitzende Kniebeugung | 2 | 4 | 3 | 2 | 11 | sperrig |
| E | Ausfallschritt mit Rotation | 3 | 2 | 3 | 3 | 11 | liest sich als Laufen/Tanzen |
| F/G | Seitneigung / Kreis + Stand | 3 | 3 | 3 | 3 | 12 | unklar |
| H/I | Blatt-Torso mit Bogen | 3 | 2 | 4 | 3 | 12 | Bogen liest sich als Bogenschütze → verworfen |
| J1/J2 | Ausfallschritt, Arme V | 4 | 4 | 3 | 4 | 15 | gut, Arme zu symmetrisch |
| **K** | **Kapselfigur, Ausfallschritt, Arme diagonal, Standlinie** | **5** | **4** | **4** | **5** | **18** | **gewählt** |

## 3. Farben
Die Phase‑1‑Palette (Petrol/Salbei) wurde kritisch geprüft: Petrol-Tinte und Papier tragen Vertrauen und Lesbarkeit (Kontrast 12:1), Salbei ist nur als Tönung brauchbar (zu geringer Kontrast für Text/Akzent), Ton-Rot ist der einzige Akzent – er setzt die Marke von der üblichen Medizin-Blau/-Grün-Welt ab. Beibehalten, Rollen geschärft.

| Rolle | Name | HEX | Verwendung |
|---|---|---|---|
| Primär | Tinte | `#0b2f31` | Text, dunkle Flächen, Header-CTA |
| Primär | Papier | `#f6f2ea` | Hintergrund |
| Sekundär | Knochen | `#e8e0d1` | Wechsel-Sektionen |
| Sekundär | Salbei | `#cfe0d8` | nur Illustrations-Tönung (kein Text) |
| Akzent | Ton | `#a8421d` (hover `#8a3416`) | CTAs, Logo-Kopf/Standlinie, Kursiv-Akzente |
| Akzent auf Dunkel | Ton hell | `#f0b494` | Akzente auf Tinte |

Kontrast: Weiß auf Ton 6,07:1 · Tinte auf Papier ≈ 12:1 · Ton auf Papier ≥ 4,5:1 (automatisch geprüft). **Keine Verläufe.** Maximal 5 Farben je Ansicht.

## 4. Typografie
Instrument Serif (Display/Headlines, Kursiv für ein Schlüsselwort je Headline) + Manrope Variable (Text, Navigation, Labels). Beide selbst gehostet (`assets/fonts`, OFL). Skala: Hero `clamp(3.6rem, 8.6vw, 8rem)`, Sektions-H2 `clamp(2.2rem, 4.6vw, 4rem)`, Lead 1.15–1.3rem, Text 1.0625rem/1.65, Labels 0.75rem Versalien +0.18em.

## 5. Icon-System
21 Linien-Icons im SVG-Sprite (`SPRITE` in `build.mjs`): 24-px-Raster, 1.7 px Strich, runde Enden, `currentColor`. Aufruf `{{i:name}}`. Farbe: Akzent auf Hell, Ton hell auf Dunkel. Immer dekorativ (`aria-hidden`), nie allein bedeutungstragend.

## 6. Bildsprache
Keine Stockfotos. Eigene Linien-/Flächenillustration: Markenfigur auf organischer Salbei-Fläche mit fließenden Konturlinien (Hero), Wellenlinien (Onkologie/Lymphe), Strahlenrouten (Hausbesuche). Strichfarbe Tinte, ein Akzent. **Offen:** echte Praxis-/Teamfotos des Inhabers (Einwilligung nötig) würden die Wirkung steigern.

## 7. Grafische Elemente
Haarlinien (1 px), nummerierte Listen (`01 …`), Wellen-Sektionsübergänge, Laufband mit Leistungsnamen (scroll-gekoppelt), Hero-Chips mit hartem Offset-Schatten (ein Stilmittel, sparsam), Akzentfläche für den Buchungsabschnitt.

## 8. Buttons & Interaktion
Primär: Ton-Fläche, weiße Schrift, 48 px hoch, Pfeil rückt 5 px bei Hover. Sekundär: Haarlinien-Outline (auf Dunkel Papierfarbe). Auf Akzentfläche: Papier-Button. Fokus: 3 px Outline in Akzent (auf Akzent: Weiß), niemals entfernt. Hover = Farbwechsel/Verschiebung ≤ 6 px, Dauer 0,3–0,5 s. Bewegung (Parallax, Blob, Laufband, Seitenübergang) entfällt bei `prefers-reduced-motion`.
