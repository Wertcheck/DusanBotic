// Erzeugt alle Logo-Dateien als saubere Vektor-SVGs (Schrift in Pfade umgewandelt) – assets/brand/*.svg
// Benötigt (nur zur Erzeugung): opentype.js + wawoff2. Aufruf: FT_MODULES=/pfad/zu/node_modules node tools/make-logos.cjs
const path = require('node:path'); const fs = require('node:fs');
const req = require('node:module').createRequire(path.join(process.env.FT_MODULES || '.', 'x.js'));
const opentype = req('opentype.js'); const wawoff2 = req('wawoff2');
const root = path.resolve(__dirname, '..');
const C = { ink: '#0b2f31', paper: '#f6f2ea', clay: '#a8421d', clayL: '#f0b494' };

async function font(file) { const buf = await wawoff2.decompress(fs.readFileSync(path.join(root, 'assets/fonts', file))); return opentype.parse(buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength)); }
function textPath(f, text, x, y, size, spacing = 0) { // Pfad mit Buchstabenabstand (em/1000)
  let cx = x, d = '';
  for (const ch of text) { const g = f.charToGlyph(ch); d += g.getPath(cx, y, size).toPathData(1); cx += g.advanceWidth * size / f.unitsPerEm + spacing * size / 1000; }
  return { d, width: cx - x };
}
// Symbol (100×100): Kapsel-Figur im Ausfallschritt, Kopf = Akzent, Bodenlinie = Akzent
const symbolBody = (ink, clay, ground = true) => `<circle cx="53" cy="12" r="7.4" fill="${clay}"/><g fill="none" stroke="${ink}" stroke-linecap="round" stroke-linejoin="round"><path stroke-width="11" d="M51 29 L46 52"/><path stroke-width="8.5" d="M57 29 L78 15"/><path stroke-width="8.5" d="M45 30 L27 22"/><path stroke-width="10" d="M52 61 L72 64 L72 86"/><path stroke-width="10" d="M44 62 L15 84"/></g>${ground ? `<path d="M8 95 C34 91 62 98 92 92" fill="none" stroke="${clay}" stroke-width="3" stroke-linecap="round"/>` : ''}`;
const svg = (vb, body, title) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${vb}" role="img" aria-label="${title}"><title>${title}</title>${body}</svg>\n`;
const out = (n, s) => fs.writeFileSync(path.join(root, 'assets/brand', n), s);

(async () => {
  const serif = await font('instrument-serif-latin-400-normal.woff2'); const sans = await font('manrope-latin-wght-normal.woff2');
  const T = 'Dusan Botic – Physiotherapie';
  for (const [suffix, ink, paper, clay] of [['', C.ink, C.paper, C.clay], ['-dark', C.paper, C.ink, C.clayL]]) {
    // 1 Horizontal: Symbol links, Name + Zusatz rechts
    const name = textPath(serif, 'Dusan Botic', 0, 0, 46, -8); const tag = textPath(sans, 'PHYSIOTHERAPIE · BERLIN', 0, 0, 10.5, 190);
    const W = Math.max(name.width, tag.width);
    out(`logo-horizontal${suffix}.svg`, svg(`0 0 ${(78 + W + 4).toFixed(0)} 72`, `<g transform="translate(0 0) scale(.72)">${symbolBody(ink, clay)}</g><path transform="translate(78 44)" fill="${ink}" d="${name.d}"/><path transform="translate(79 63)" fill="${ink}" stroke="${ink}" stroke-width=".55" stroke-linejoin="round" opacity=".85" d="${tag.d}"/>`, T));
    // 2 Kompakt (gestapelt, zentriert)
    const n2 = textPath(serif, 'Dusan Botic', 0, 0, 40, -8), t2 = textPath(sans, 'PHYSIOTHERAPIE', 0, 0, 9.5, 260);
    const W2 = Math.max(n2.width, t2.width) + 8;
    out(`logo-compact${suffix}.svg`, svg(`0 0 ${W2.toFixed(0)} 140`, `<g transform="translate(${(W2 / 2 - 28).toFixed(1)} 0) scale(.56)">${symbolBody(ink, clay)}</g><path transform="translate(${((W2 - n2.width) / 2).toFixed(1)} 100)" fill="${ink}" d="${n2.d}"/><path transform="translate(${((W2 - t2.width) / 2).toFixed(1)} 122)" fill="${ink}" stroke="${ink}" stroke-width=".5" stroke-linejoin="round" opacity=".85" d="${t2.d}"/>`, T));
    // 3 Nur Symbol
    out(`logo-symbol${suffix}.svg`, svg('0 0 100 100', symbolBody(ink, clay), 'Dusan Botic – Markensymbol'));
  }
  // 4 Favicon / App-Icon (Kachel, ohne Bodenlinie für Lesbarkeit bei 16 px) + Social-Icon
  const tile = (r) => `<rect width="100" height="100" rx="${r}" fill="${C.ink}"/><g transform="translate(12 10) scale(.76)">${symbolBody(C.paper, C.clayL, false)}</g>`;
  out('favicon.svg', svg('0 0 100 100', tile(22), 'Dusan Botic'));
  out('icon-tile.svg', svg('0 0 100 100', `<rect width="100" height="100" fill="${C.ink}"/><g transform="translate(14 12) scale(.72)">${symbolBody(C.paper, C.clayL, true)}</g>`, 'Dusan Botic'));
  console.log('Logos geschrieben:', fs.readdirSync(path.join(root, 'assets/brand')).join(', '));
})();
