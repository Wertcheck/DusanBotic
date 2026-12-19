// Minimal static-site build: wraps src/pages/*.html in a shared layout.
// No dependencies. Usage: node build.mjs   (env SITE_URL overrides canonical base)
import { readFileSync, writeFileSync, mkdirSync, readdirSync, cpSync, rmSync, existsSync } from 'node:fs';
import { join } from 'node:path';
import { spine, routes, waves } from './illustrations.mjs';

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

const NAV = [
  ['index.html', 'Start'],
  ['leistungen.html', 'Leistungen'],
  ['praxis.html', 'Die Praxis'],
  ['karriere.html', 'Karriere'],
  ['kontakt.html', 'Kontakt'],
];

const icon = {
  phone: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6.6 10.8c1.4 2.8 3.8 5.2 6.6 6.6l2.2-2.2c.3-.3.7-.4 1-.2 1.1.4 2.3.6 3.5.6.6 0 1 .4 1 1V20c0 .6-.4 1-1 1C10.5 21 3 13.5 3 4.1c0-.6.4-1 1-1h3.4c.6 0 1 .4 1 1 0 1.2.2 2.4.6 3.5.1.4 0 .8-.2 1Z" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round"/></svg>',
  cal: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3.5" y="5" width="17" height="16" rx="3" fill="none" stroke="currentColor" stroke-width="1.7"/><path d="M3.5 9.5h17M8 3v4M16 3v4" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"/></svg>',
};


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
  })}</script>` : '';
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
<link rel="icon" href="assets/favicon.svg" type="image/svg+xml">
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
<a class="skip-link" href="#main">Zum Inhalt springen</a>
<header class="site-header" id="siteHeader">
  <div class="wrap header-inner">
    <a class="brand" href="index.html" aria-label="Physiotherapie Dusan Botic – Startseite">
      <svg class="brand-mark" viewBox="0 0 48 48" aria-hidden="true"><rect width="48" height="48" rx="10" fill="currentColor"/><g fill="none" stroke="#f7f3ec" stroke-linecap="round" stroke-width="2.6"><path d="M17 12.5c7 2.2 7 8 0 11.2s-7 8.8 0 11.8" /><path d="M31 12.5c-7 2.2-7 8 0 11.2s7 8.8 0 11.8" opacity=".55"/></g></svg>
      <span class="brand-text"><strong>Dusan Botic</strong><span>Physiotherapie · Berlin</span></span>
    </a>
    <nav class="main-nav" id="mainNav" aria-label="Hauptnavigation">
      ${nav}
      <a class="nav-cta" href="kontakt.html#termin"><span>Termin anfragen</span><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg></a>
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
    <p class="footer-sub">Oder <a class="tlink" href="kontakt.html#termin">Termin online anfragen</a> – Hausbesuche in allen Berliner Bezirken.</p>
  </div>
  <div class="wrap footer-grid">
    <div>
      <p class="footer-brand">Dusan Botic</p>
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
  <a class="mb-call" href="tel:${BUSINESS.phoneHref}">${icon.phone}<span>Anrufen</span></a>
  <a class="mb-book" href="kontakt.html#termin">${icon.cal}<span>Termin anfragen</span></a>
</div>`}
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
    const withIcons = body.replaceAll('{{icon:phone}}', icon.phone).replaceAll('{{icon:cal}}', icon.cal)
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
