// Minimal static-site build: wraps src/pages/*.html in a shared layout.
// No dependencies. Usage: node build.mjs   (env SITE_URL overrides canonical base)
import { readFileSync, writeFileSync, mkdirSync, readdirSync, cpSync, rmSync, existsSync } from 'node:fs';
import { join } from 'node:path';
import { spine, routes, waves, heroArt } from './illustrations.mjs';

const ROOT = new URL('.', import.meta.url).pathname;
const DIST = join(ROOT, 'dist');
const SITE_URL = (process.env.SITE_URL || 'https://wertcheck.github.io/DusanBotic').replace(/\/$/, '');

export const BUSINESS = {
  name: 'Physiotherapie Praxis Dusan Botic',
  street: 'Markstraße 14',
  zip: '13409',
  city: 'Berlin',
  phone: '030 219 11 777',
  phoneHref: '+4930219117777',
  fax: '030 219 11 779',
  email: 'stellabotic@googlemail.com',
};

// Online-Terminbuchung: Solange keine verifizierte Doctolib-/Buchungs-URL der Praxis vorliegt, bleibt die
// datensparsame Terminanfrage aktiv. Mit BOOKING_URL (z. B. Doctolib-Profil der Praxis) schaltet die Seite um.
export const BOOKING = { url: process.env.BOOKING_URL || '', provider: process.env.BOOKING_PROVIDER || 'Doctolib' };
const ext = !!BOOKING.url;
const book = {
  href: ext ? BOOKING.url : 'kontakt.html#termin',
  attrs: ext ? ` data-ext="${BOOKING.provider}" target="_blank" rel="noopener noreferrer"` : '',
  label: ext ? 'Online-Termin buchen' : 'Termin anfragen',
};

const SPRITE = {
  drop: 'M12 3c4 5 6 8 6 11a6 6 0 0 1-12 0c0-3 2-6 6-11Z', breath: 'M3 9h11a3 3 0 1 0-3-3M3 14h15a3 3 0 1 1-3 3M3 19h7', bolt: 'M13 2 5 14h6l-1 8 8-12h-6l1-8Z',
  flame: 'M12 3c1 4 5 6 5 11a5 5 0 0 1-10 0c0-2 1-3 2-4 0 2 1 3 2 3 0-4-1-6 1-10Z', snow: 'M12 3v18M4.5 7.5l15 9M19.5 7.5l-15 9', ring: 'M12 6a6 6 0 1 0 0 12 6 6 0 0 0 0-12ZM12 10a2 2 0 1 0 0 4 2 2 0 0 0 0-4Z',
  bend: 'M13.5 4a1.5 1.5 0 1 1-3 0 1.5 1.5 0 0 1 3 0ZM12 8l-1 5M11 13l4 2v5M11 13l-4 5M12 9l5-3M11.5 9 7 8', group: 'M8 7.5a2.5 2.5 0 1 0 0 .01M16 7.5a2.5 2.5 0 1 0 0 .01M3 19c0-3 2.4-5 5-5s5 2 5 5M11 19c0-3 2.4-5 5-5s5 2 5 5',
  tape: 'M4 8h16v8H4zM8 8v8M12 8v8M16 8v8', hands: 'M7 12V6a1.5 1.5 0 0 1 3 0v5m0 0V4.5a1.5 1.5 0 0 1 3 0V11m0 0V6a1.5 1.5 0 0 1 3 0v8a6 6 0 0 1-6 6h-1a5 5 0 0 1-4-2l-2-3a1.4 1.4 0 0 1 2.2-1.7L7 14',
  home: 'M3 11 12 4l9 7M5 10v10h14V10M10 20v-6h4v6', waves: 'M3 9c3-3 6 3 9 0s6 3 9 0M3 15c3-3 6 3 9 0s6 3 9 0', pull: 'M12 3v18M8 7l4-4 4 4M8 17l4 4 4-4',
  phone: 'M6.6 10.8c1.4 2.8 3.8 5.2 6.6 6.6l2.2-2.2c.3-.3.7-.4 1-.2 1.1.4 2.3.6 3.5.6.6 0 1 .4 1 1V20c0 .6-.4 1-1 1C10.5 21 3 13.5 3 4.1c0-.6.4-1 1-1h3.4c.6 0 1 .4 1 1 0 1.2.2 2.4.6 3.5.1.4 0 .8-.2 1Z',
  cal: 'M3.5 8a3 3 0 0 1 3-3h11a3 3 0 0 1 3 3v10a3 3 0 0 1-3 3h-11a3 3 0 0 1-3-3ZM3.5 9.5h17M8 3v4M16 3v4', mail: 'M3 6h18v12H3zM3 7l9 6 9-6', pin: 'M12 21s7-6 7-11a7 7 0 1 0-14 0c0 5 7 11 7 11ZM12 7.5a2.5 2.5 0 1 0 0 5 2.5 2.5 0 0 0 0-5Z',
  arrow: 'M5 12h14M13 6l6 6-6 6', check: 'M5 12.5 10 17l9-10', shield: 'M12 3 5 6v6c0 4.5 3 7.5 7 9 4-1.5 7-4.5 7-9V6l-7-3Z', senior: 'M12 4.5a1.5 1.5 0 1 1 0 .01M12 8.5v5.5l-3 6M12 14l3 6M16 9l2 11',
};
const sprite = `<svg width="0" height="0" style="position:absolute" aria-hidden="true" focusable="false"><defs>${Object.entries(SPRITE).map(([k, d]) => `<symbol id="i-${k}" viewBox="0 0 24 24"><path d="${d}" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/></symbol>`).join('')}</defs></svg>`;
const ico = (n) => `<svg class="i" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><use href="#i-${n}"/></svg>`;

const NAV = [
  ['index.html', 'Start'],
  ['leistungen.html', 'Leistungen'],
  ['praxis.html', 'Die Praxis'],
  ['karriere.html', 'Karriere'],
  ['kontakt.html', 'Kontakt'],
];



function page(file, meta, body) {
  const url = `${SITE_URL}/${file === 'index.html' ? '' : file}`;
  const isHome = file === 'index.html';
  const nav = NAV.map(([href, label]) => {
    const cur = href === file ? ' aria-current="page"' : '';
    return `<a href="${href}"${cur}>${label}</a>`;
  }).join('');
  const ld = isHome ? `<script type="application/ld+json">${JSON.stringify({
    '@context': 'https://schema.org',
    '@type': 'Physiotherapy',
    name: BUSINESS.name,
    url: SITE_URL + '/',
    telephone: '+49 30 21911777',
    email: BUSINESS.email,
    address: { '@type': 'PostalAddress', streetAddress: BUSINESS.street, postalCode: BUSINESS.zip, addressLocality: BUSINESS.city, addressCountry: 'DE' },
    areaServed: { '@type': 'City', name: 'Berlin' },
    description: meta.description,
    logo: SITE_URL + '/assets/brand/logo-symbol.svg',
    image: SITE_URL + '/assets/og-image.jpg',
  })}</script>` : (meta.noindex ? '' : `<script type="application/ld+json">${JSON.stringify({
    '@context': 'https://schema.org',
    '@graph': [
      { '@type': 'WebPage', '@id': url, url, name: meta.title, description: meta.description, inLanguage: 'de-DE', isPartOf: { '@type': 'WebSite', name: BUSINESS.name, url: SITE_URL + '/' } },
      { '@type': 'BreadcrumbList', itemListElement: [
        { '@type': 'ListItem', position: 1, name: 'Start', item: SITE_URL + '/' },
        { '@type': 'ListItem', position: 2, name: (NAV.find(([h]) => h === file) || [0, meta.title.split(' – ')[0]])[1], item: url },
      ] },
    ],
  })}</script>`);
  const robots = meta.noindex ? '<meta name="robots" content="noindex">' : '';
  return `<!DOCTYPE html>
<html lang="de">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${meta.title}</title>
<meta name="description" content="${meta.description}">
<meta name="theme-color" content="#f6f2ea">
${robots}
${file === '404.html' ? `<base href="${SITE_URL}/">` : ''}
<link rel="canonical" href="${url}">
<link rel="icon" href="assets/brand/favicon.svg" type="image/svg+xml">
<link rel="apple-touch-icon" href="assets/brand/apple-touch-icon.png">
<meta property="og:type" content="website">
<meta property="og:locale" content="de_DE">
<meta property="og:site_name" content="${BUSINESS.name}">
<meta property="og:title" content="${meta.title}">
<meta property="og:description" content="${meta.description}">
<meta property="og:url" content="${url}">
<meta property="og:image" content="${SITE_URL}/assets/og-image.jpg">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta name="twitter:card" content="summary_large_image">
<link rel="preload" href="assets/fonts/manrope-latin-wght-normal.woff2" as="font" type="font/woff2" crossorigin>
<link rel="preload" href="assets/fonts/instrument-serif-latin-400-normal.woff2" as="font" type="font/woff2" crossorigin>
<link rel="stylesheet" href="style.css">
${ld}
</head>
<body${meta.nobar ? ' class="no-bar"' : ''}>
${sprite}
<a class="skip-link" href="#main">Zum Inhalt springen</a>
<header class="site-header" id="siteHeader">
  <div class="wrap header-inner">
    <a class="brand" href="index.html" aria-label="Dusan Botic Physiotherapie – Startseite">
      <img class="brand-logo" src="assets/brand/logo-horizontal.svg" alt="Dusan Botic · Physiotherapie Berlin" width="260" height="56">
    </a>
    <nav class="main-nav" id="mainNav" aria-label="Hauptnavigation">
      ${nav}
      <a class="nav-cta" href="${book.href}"${book.attrs}><span>${book.label}</span>${ico('arrow')}</a>
    </nav>
    <button class="menu-toggle" id="navToggle" aria-expanded="false" aria-controls="mainNav" aria-label="Menü öffnen"><span class="mt-label">Menü</span><span class="mt-lines" aria-hidden="true"><i></i><i></i></span></button>
  </div>
</header>
<main id="main">
${body}
</main>
<footer class="site-footer">
  <div class="wrap">
    <p class="footer-label">Termin vereinbaren</p>
    <a class="footer-big" href="tel:${BUSINESS.phoneHref}">${BUSINESS.phone}</a>
    <p class="footer-sub">Oder <a class="tlink" href="${book.href}"${book.attrs}>${ext ? 'online buchen' : 'Termin online anfragen'}</a> – Hausbesuche in allen Berliner Bezirken.</p>
  </div>
  <div class="wrap footer-grid">
    <div>
      <img class="footer-logo" src="assets/brand/logo-horizontal-dark.svg" alt="Dusan Botic · Physiotherapie Berlin" width="300" height="65" loading="lazy">
      <p class="footer-note">Seit mehr als 15 Jahren im Großraum Berlin. Hausbesuche in allen Bezirken.</p>
    </div>
    <div>
      <h2 class="footer-h">Kontakt</h2>
      <address>${BUSINESS.street}<br>${BUSINESS.zip} ${BUSINESS.city}<br>
      <a href="tel:${BUSINESS.phoneHref}">${BUSINESS.phone}</a><br>
      <a href="mailto:${BUSINESS.email}">${BUSINESS.email}</a></address>
    </div>
    <div>
      <h2 class="footer-h">Seiten</h2>
      <ul class="footer-links">
        ${NAV.map(([h, l]) => `<li><a href="${h}">${l}</a></li>`).join('')}
        <li><a href="impressum.html">Impressum</a></li>
        <li><a href="datenschutz.html">Datenschutz</a></li>
      </ul>
    </div>
  </div>
  <div class="wrap footer-bottom"><span>© <span id="year">2026</span> Physiotherapie Praxis Dusan Botic</span><span>Keine Cookies · kein Tracking</span></div>
</footer>
${meta.nobar ? '' : `<div class="mobile-bar" role="group" aria-label="Schnellkontakt">
  <a class="mb-call" href="tel:${BUSINESS.phoneHref}">${ico('phone')}<span>Anrufen</span></a>
  <a class="mb-book" href="${book.href}"${book.attrs}>${ico('cal')}<span>${book.label}</span></a>
</div>`}
${ext ? `<dialog class="ext-dialog" id="extDialog" aria-labelledby="extTitle"><form method="dialog"><h2 id="extTitle">Weiterleitung zu ${BOOKING.provider}</h2><p>Die Online-Terminbuchung wird von <strong>${BOOKING.provider}</strong> betrieben. Wenn Sie fortfahren, verlassen Sie diese Website; ab dann gelten die Datenschutzhinweise von ${BOOKING.provider}. Dorthin übermittelte Daten sind nicht Teil dieser Seite.</p><div class="btn-row"><a class="btn btn-primary" id="extGo" href="${BOOKING.url}" target="_blank" rel="noopener noreferrer">Weiter zur Buchung</a><button class="btn btn-line" value="cancel">Abbrechen</button></div></form></dialog>` : ''}
<script src="script.js" defer></script>
</body>
</html>
`;
}

function parsePage(src) {
  const m = src.match(/^<!--\s*(\{[\s\S]*?\})\s*-->\s*/);
  if (!m) throw new Error('page missing meta comment');
  return [JSON.parse(m[1]), src.slice(m[0].length)];
}

export function build() {
  rmSync(DIST, { recursive: true, force: true });
  mkdirSync(DIST, { recursive: true });
  const files = readdirSync(join(ROOT, 'src/pages')).filter((f) => f.endsWith('.html'));
  const urls = [];
  for (const f of files) {
    const [meta, body] = parsePage(readFileSync(join(ROOT, 'src/pages', f), 'utf8'));
    const withIcons = body.replaceAll('{{icon:phone}}', ico('phone')).replaceAll('{{icon:cal}}', ico('cal')).replaceAll('{{bookHref}}', book.href).replaceAll('{{bookAttrs}}', book.attrs).replaceAll('{{bookLabel}}', book.label).replaceAll('{{art:hero}}', heroArt()).replace(/\{\{i:([a-z]+)\}\}/g, (_, n) => ico(n))
      .replaceAll('{{phone}}', BUSINESS.phone).replaceAll('{{phoneHref}}', BUSINESS.phoneHref)
      .replaceAll('{{email}}', BUSINESS.email).replaceAll('{{art:spine}}', spine()).replaceAll('{{art:routes}}', routes()).replaceAll('{{art:waves}}', waves());
    writeFileSync(join(DIST, f), page(f, meta, withIcons));
    if (!meta.noindex) urls.push(f === 'index.html' ? '' : f);
  }
  cpSync(join(ROOT, 'src/style.css'), join(DIST, 'style.css'));
  cpSync(join(ROOT, 'src/script.js'), join(DIST, 'script.js'));
  cpSync(join(ROOT, 'assets'), join(DIST, 'assets'), { recursive: true });
  writeFileSync(join(DIST, '.nojekyll'), '');
  writeFileSync(join(DIST, 'robots.txt'), `User-agent: *\nAllow: /\nSitemap: ${SITE_URL}/sitemap.xml\n`);
  writeFileSync(join(DIST, 'sitemap.xml'), `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.map((u) => `  <url><loc>${SITE_URL}/${u}</loc></url>`).join('\n')}\n</urlset>\n`);
  console.log(`built ${files.length} pages → dist/ (base ${SITE_URL})`);
}

if (import.meta.url === `file://${process.argv[1]}`) build();
