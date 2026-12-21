// Eigene Linien-Illustrationen (Art Direction „Stille Linie“): reine Strichgrafik,
// Strichstärke 1.5, Farben nur Tinte (currentColor) + Akzent (--clay). Zeichnen sich einmalig ein (data-draw).
const f = (n) => n.toFixed(1);

/** Wirbelsäule: Konturen der Wirbel entlang einer S-Kurve + Akzentlinie durch die Mitten. */
export function spine() {
  const n = 12; let v = ''; const pts = [];
  for (let i = 0; i < n; i++) {
    const t = i * 0.62 + 0.5;
    const x = 190 + 46 * Math.sin(t), y = 36 + i * 44;
    const w = 40 + i * 6.5, rot = 10 * Math.cos(t);
    pts.push([x, y + 13]);
    v += `<rect pathLength="1" style="--d:${(i * 0.09).toFixed(2)}s" x="${f(x - w / 2)}" y="${y}" width="${f(w)}" height="26" rx="12" transform="rotate(${f(rot)} ${f(x)} ${y + 13})"/>`;
  }
  let curve = '';
  for (let s = 0; s <= 80; s++) {
    const k = (s / 80) * (n - 1), i = Math.floor(k), t = i * 0.62 + 0.5;
    const tt = k * 0.62 + 0.5;
    curve += `${s ? 'L' : 'M'}${f(190 + 46 * Math.sin(tt))} ${f(36 + k * 44 + 13)}`;
  }
  return `<svg class="art" viewBox="0 0 380 580" fill="none" stroke="currentColor" stroke-width="1.5" role="img" aria-label="Linienzeichnung einer geschwungenen Wirbelsäule" data-draw>${v}<path pathLength="1" class="accent" style="--d:.4s" d="${curve}"/></svg>`;
}

/** Wege: Linien, die aus allen Richtungen zu einem Punkt (Praxis/Patient) laufen – Sinnbild Hausbesuche. */
export function routes() {
  let p = '<path class="blob" d="M300 14C440 6 580 80 584 200c4 100-110 176-270 176C170 376 20 320 16 200 12 100 150 22 300 14Z" fill="var(--sage)" stroke="none"/>';
  const cx = 300, cy = 190;
  const ends = [[20, 30], [150, 8], [420, 14], [585, 60], [590, 190], [575, 330], [430, 372], [250, 378], [70, 350], [12, 215], [30, 120]];
  ends.forEach(([x, y], i) => {
    const mx = (x + cx) / 2 + (i % 2 ? 40 : -40), my = (y + cy) / 2 + (i % 3 ? -30 : 30);
    p += `<path pathLength="1" style="--d:${(i * 0.08).toFixed(2)}s" d="M${x} ${y}Q${f(mx)} ${f(my)} ${cx} ${cy}"/>`;
    p += `<circle cx="${x}" cy="${y}" r="3.5" fill="currentColor" stroke="none"/>`;
  });
  p += `<circle pathLength="1" cx="${cx}" cy="${cy}" r="34" class="accent"/><circle pathLength="1" cx="${cx}" cy="${cy}" r="62" stroke-dasharray="2 7" style="stroke-dashoffset:0"/>`;
  p += `<g transform="translate(${cx} ${cy}) scale(1.5) translate(${-cx} ${-cy})"><path class="accent" stroke-width="2" d="M${cx - 12} ${cy + 8}V${cy - 6}l12-10 12 10v14z"/></g>`;
  return `<svg class="art" viewBox="0 0 600 390" fill="none" stroke="currentColor" stroke-width="1.5" role="img" aria-label="Linien, die aus allen Richtungen zu einem Haus führen – Hausbesuche in ganz Berlin" data-draw>${p}</svg>`;
}

/** Atem/Lymphe: übereinanderliegende Wellenlinien mit abnehmender Amplitude. */
export function waves() {
  let p = '';
  for (let k = 0; k < 7; k++) {
    const amp = 38 - k * 5, y = 40 + k * 26; let d = '';
    for (let x = 0; x <= 560; x += 8) d += `${x ? 'L' : 'M'}${x} ${f(y + amp * Math.sin(x / 560 * Math.PI * (2 + k * 0.15) + k * 0.5) * (1 - x / 900))}`;
    p += `<path pathLength="1" ${k === 3 ? 'class="accent" ' : ''}style="--d:${(k * 0.12).toFixed(2)}s" d="${d}"/>`;
  }
  return `<svg class="art" viewBox="0 0 560 240" fill="none" stroke="currentColor" stroke-width="1.5" role="img" aria-label="Wellenlinien als Sinnbild für Atmung und Lymphfluss" data-draw>${p}</svg>`;
}

/** Hero-Komposition: organische Fläche, fließende Konturlinien (Parallax-Ebene) und die Markenfigur groß, die sich aufbaut. */
export function heroArt() {
  let lines = '';
  for (let k = 0; k < 9; k++) {
    let d = '';
    for (let x = -20; x <= 540; x += 10) d += `${x > -20 ? 'L' : 'M'}${x} ${f(120 + k * 56 + 26 * Math.sin(x / 90 + k * 0.7) + 14 * Math.sin(x / 41 + k))}`;
    lines += `<path style="--d:${(k * 0.1).toFixed(1)}s" d="${d}" stroke-opacity="${(0.1 + (k % 3) * 0.06).toFixed(2)}"/>`;
  }
  const fig = `<g transform="translate(70 60) scale(3.6)" stroke-linecap="round" stroke-linejoin="round" fill="none">
<path class="fg" style="--d:.2s" stroke-width="11" d="M51 29 L46 52"/>
<path class="fg" style="--d:.45s" stroke-width="8.5" d="M57 29 L78 15"/>
<path class="fg" style="--d:.55s" stroke-width="8.5" d="M45 30 L27 22"/>
<path class="fg" style="--d:.7s" stroke-width="10" d="M52 61 L72 64 L72 86"/>
<path class="fg" style="--d:.85s" stroke-width="10" d="M44 62 L15 84"/>
<path class="fg accent" style="--d:1.2s" stroke-width="3" d="M8 95 C34 91 62 98 92 92"/></g>
<circle class="head" cx="${70 + 53 * 3.6}" cy="${60 + 12 * 3.6}" r="${7.4 * 3.6}" fill="currentColor" stroke="none"/>`;
  return `<svg class="art hero-svg" viewBox="0 0 520 660" fill="none" stroke="currentColor" stroke-width="1.5" role="img" aria-label="Die Markenfigur im Ausfallschritt mit erhobenen Armen, umgeben von fließenden Linien" data-draw>
<path class="blob" d="M262 18C380 8 500 92 506 230c6 120-24 190-70 290-48 104-170 142-262 108C80 594 22 506 20 392 18 270 40 170 120 88 168 40 212 22 262 18Z" fill="var(--sage)" stroke="none"/>
<g class="flow" data-py="0.10" stroke="var(--ink)">${lines}</g>
<g class="figure" data-py="-0.05" stroke="var(--ink)" color="var(--clay)">${fig}</g></svg>`;
}
