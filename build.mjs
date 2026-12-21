// Minimal static-site build: wraps src/pages/*.html in a shared layout.
// No dependencies. Usage: node build.mjs   (env SITE_URL overrides canonical base)
import { readFileSync, writeFileSync, mkdirSync, readdirSync, cpSync, rmSync, existsSync } from 'node:fs';
import { join } from 'node:path';
import { spine, routes, waves, heroArt } from './illustrations.mjs';

const ROOT = new URL('.', import.meta.url).pathname;
const DIST = join(ROOT, 'dist');
const SITE_URL = (process.env.SITE_URL || (process.env.VERCEL_PROJECT_PRODUCTION_URL ? 'https://' + process.env.VERCEL_PROJECT_PRODUCTION_URL : '') || 'https://wertcheck.github.io/DusanBotic').replace(/\/$/, '');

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

// Online-Terminbuchung (siehe docs/BOOKING.md). Drei Betriebsarten, gesteuert über Umgebungsvariablen beim Build:
//  1. BOOKING_EMBED_URL  – eingebettete Buchung (iFrame des gewählten Anbieters) auf termin-buchen.html, erst nach Klick (Zwei-Klick-Lösung) geladen.
//  2. BOOKING_URL        – nur externe Weiterleitung mit Hinweisdialog (Fallback, wenn ein Anbieter kein Einbetten erlaubt).
//  3. keine der beiden   – datensparsame Terminanfrage per E-Mail (kein Schein-Buchungssystem).
const envUrl = (v) => { try { const u = new URL(v); return (u.protocol === 'https:' || (u.protocol === 'http:' && ['localhost', '127.0.0.1'].includes(u.hostname))) ? u.href : ''; } catch { return ''; } };
export const BOOKING = {
  url: envUrl(process.env.BOOKING_URL || ''),
  embed: envUrl(process.env.BOOKING_EMBED_URL || ''),
  api: envUrl(process.env.BOOKING_API_URL || ''), // eigenes Buchungs-Backend (server/), siehe docs/BACKEND.md
  provider: process.env.BOOKING_PROVIDER || 'Terminland',
  company: process.env.BOOKING_PROVIDER_COMPANY || '',
  privacy: envUrl(process.env.BOOKING_PROVIDER_PRIVACY_URL || ''),
};
const nat = !!BOOKING.api;
const emb = !nat && !!BOOKING.embed;
// Sicherung: Eine Buchung mit Patientendaten darf nur live gehen, wenn der AVV mit dem Anbieter geschlossen ist.
if ((nat || emb || BOOKING.url) && process.env.BOOKING_AVV_CONFIRMED !== 'yes') throw new Error('Buchung aktiv, aber BOOKING_AVV_CONFIRMED=yes fehlt: Auftragsverarbeitungsvertrag mit dem Anbieter zuerst abschließen (docs/BOOKING.md).');
const ext = !nat && !emb && !!BOOKING.url;
const PHOTO = { krankengymnastik: [2133, 1600], taping: [1280, 1600], seniorengymnastik: [2136, 1602], uebungsbaender: [2400, 1600] };
const photo = (name, alt, cap) => {
  if (!PHOTO[name]) throw new Error('Unbekanntes Foto ' + name); const [w, h] = PHOTO[name];
  const sizes = [480, 800, 1200].map((x) => `assets/photos/${name}-${x}.webp ${x}w`).join(', ');
  return `<figure class="shot shot-${name}"><img src="assets/photos/${name}-800.webp" srcset="${sizes}" sizes="(max-width:700px) 92vw, 560px" width="800" height="${Math.round(800 * h / w)}" alt="${esc(alt)}" loading="lazy" decoding="async"><figcaption>${esc(cap)}</figcaption></figure>`;
};
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');
const book = {
  href: nat || emb ? 'termin-buchen.html' : ext ? BOOKING.url : 'kontakt.html#termin',
  attrs: ext ? ` data-ext="${esc(BOOKING.provider)}" target="_blank" rel="noopener noreferrer"` : '',
  label: nat || emb ? 'Termin buchen' : ext ? 'Online-Termin buchen' : 'Termin anfragen',
};
const live = nat || emb || ext;
const bookBlock = live ? `<div class="book-block"><p class="label">Online</p><a class="btn btn-primary" href="${book.href}"${book.attrs}>${nat || emb ? 'Online Termin buchen' : book.label}</a><p class="hint">${nat || emb ? 'Wählen Sie Behandlung und freien Termin direkt auf unserer Seite.' : `Externe Buchung bei ${esc(BOOKING.provider)} – vor der Weiterleitung erhalten Sie einen Hinweis.`}</p></div>` : '';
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
${meta.csp ? `<meta http-equiv="Content-Security-Policy" content="${meta.csp}">` : ''}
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
<link rel="preload" href="assets/fonts/instrument-serif-latin-400-italic.woff2" as="font" type="font/woff2" crossorigin>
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
    <p class="footer-sub">Oder <a class="tlink" href="${book.href}"${book.attrs}>${live ? 'online buchen' : 'Termin online anfragen'}</a> – Hausbesuche in allen Berliner Bezirken.</p>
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
<script src="script.js" defer></script>${meta.scripts ? meta.scripts.map((s) => `<script src="${s}" defer></script>`).join("") : ""}
</body>
</html>
`;
}

function parsePage(src) {
  const m = src.match(/^<!--\s*(\{[\s\S]*?\})\s*-->\s*/);
  if (!m) throw new Error('page missing meta comment');
  return [JSON.parse(m[1]), src.slice(m[0].length)];
}

function bookStage() {
  if (nat) return `<div class="book-stage">
  <ol class="bk-steps" id="bookSteps" aria-label="Schritte der Buchung"><li data-s="1"><span class="n">1</span>Behandlung</li><li data-s="2"><span class="n">2</span>Termin</li><li data-s="3"><span class="n">3</span>Angaben</li><li data-s="4"><span class="n">4</span>Bestätigung</li></ol>
  <div id="bookApp" class="book-app" data-api="${esc(BOOKING.api)}" data-phone="${BUSINESS.phone}"><p class="hint" role="status">Buchung wird geladen …</p></div>
  <noscript><p class="notice">Für die Online-Buchung wird JavaScript benötigt. Rufen Sie uns an: <a href="tel:${BUSINESS.phoneHref}">${BUSINESS.phone}</a>.</p></noscript>
  <p class="bk-hint" style="max-width:760px">Ihre Daten werden nur zur Terminverwaltung verwendet – siehe <a href="datenschutz.html#terminbuchung">Datenschutzerklärung</a>. Probleme? Rufen Sie uns an: <a href="tel:${BUSINESS.phoneHref}">${BUSINESS.phone}</a>.</p>
</div>`;
  const types = ['Krankengymnastik / Physiotherapie', 'Manuelle Lymphdrainage', 'Atem- &amp; Inhalationstherapie', 'Neurologische und orthopädische Behandlungen', 'Hausbesuch'];
  if (!emb) return `<div class="stage-off"><p class="label">Status</p><h2>Die Online-Buchung ist <em>in Vorbereitung</em>.</h2><p class="lead">Bis dahin erreichen Sie uns am schnellsten telefonisch – oder Sie senden eine datensparsame Terminanfrage.</p><div class="btn-row"><a class="btn btn-primary" href="tel:${BUSINESS.phoneHref}">${ico('phone')}${BUSINESS.phone}</a><a class="btn btn-line" href="kontakt.html#termin">Terminanfrage senden</a></div></div>`;
  const prov = esc(BOOKING.provider);
  return `<div class="book-stage">
  <ol class="book-steps" aria-label="So buchen Sie"><li><span class="n">01</span>Behandlung wählen</li><li><span class="n">02</span>Freien Termin wählen</li><li><span class="n">03</span>Kontaktdaten angeben &amp; bestätigen</li><li><span class="n">04</span>Bestätigung per E-Mail</li></ol>
  <p class="hint">Typische Terminarten: ${types.join(' · ')}. Die genaue Auswahl, Dauer und Verfügbarkeit zeigt der Kalender.</p>
  <div class="consent-card" id="bookConsent">
    <h2>Buchungskalender laden</h2>
    <p>Der Kalender wird von <strong>${prov}</strong>${BOOKING.company ? ` (${esc(BOOKING.company)})` : ''} betrieben. Beim Laden wird Ihre IP-Adresse an den Anbieter übertragen; Ihre Buchungsangaben verarbeitet der Anbieter in unserem Auftrag. Bitte tragen Sie <strong>keine Diagnosen oder Krankheitsangaben</strong> ein. Details: <a href="datenschutz.html#terminbuchung">Datenschutzerklärung</a>.</p>
    <div class="btn-row"><button class="btn btn-primary" type="button" id="bookLoad" aria-controls="bookFrame">${ico('cal')}Kalender laden und Termin wählen</button></div>
  </div>
  <div class="book-frame" id="bookFrame" data-src="${esc(BOOKING.embed)}" data-provider="${prov}" hidden></div>
  <p class="hint">Der Kalender funktioniert nicht? <a href="${esc(BOOKING.embed)}" target="_blank" rel="noopener noreferrer">Direkt bei ${prov} öffnen</a> oder rufen Sie uns an: <a href="tel:${BUSINESS.phoneHref}">${BUSINESS.phone}</a>.</p>
</div>`;
}

// Hosting-Angabe der Datenschutzerklärung (HOSTING=github [Standard] | render). Bei Betreiberwechsel Text rechtlich prüfen!
function hostingBlock() {
  const tail = ' Beim Aufruf der Seiten verarbeitet der Hosting-Anbieter technisch notwendige Verbindungsdaten (insbesondere IP-Adresse, Datum und Uhrzeit, aufgerufene Seite, Browsertyp), um die Seiten auszuliefern und die Sicherheit zu gewährleisten. Rechtsgrundlage ist Art. 6 Abs. 1 lit. f DSGVO (berechtigtes Interesse an einer sicheren und stabilen Bereitstellung der Website).';
  const host = process.env.HOSTING || 'github';
  if (host === 'render' || host === 'vercel') {
    const name = host === 'vercel' ? 'Vercel' : 'Render'; const co = esc(process.env.HOSTING_COMPANY || (host === 'vercel' ? 'Vercel Inc., 440 N Barranca Ave #4133, Covina, CA 91723, USA' : 'Render Services, Inc., 525 Brannan Street, Suite 300, San Francisco, CA 94107, USA')); const reg = esc(process.env.HOSTING_REGION || '');
    return `<p>Die Website${BOOKING.api ? ' und das Buchungssystem werden' : ' wird'} über den Hosting-Anbieter <strong>${name}</strong> bereitgestellt (Anbieter: ${co})${reg ? `; Serverstandort: ${reg}` : ''}. Mit dem Anbieter besteht ein Vertrag zur Auftragsverarbeitung nach Art. 28 DSGVO.${tail} Eine Übermittlung in Drittländer richtet sich nach den Garantien dieses Vertrags (z. B. EU-Standardvertragsklauseln bzw. EU-US Data Privacy Framework). Wir haben keinen Zugriff auf die Logdaten des Anbieters; die Speicherdauer bestimmt der Anbieter.</p>`;
  }
  return `<p>Die Website wird über <strong>GitHub Pages</strong> bereitgestellt (Anbieter: GitHub Inc., 88 Colin P. Kelly Jr. Street, San Francisco, CA 94107, USA, ein Unternehmen der Microsoft-Gruppe).${tail} Eine Übermittlung in die USA kann nicht ausgeschlossen werden; der Anbieter ist nach unserem Kenntnisstand unter dem EU-US Data Privacy Framework zertifiziert. Wir haben keinen Zugriff auf diese Logdaten; die Speicherdauer bestimmt der Hosting-Anbieter. Sollte die Website künftig bei einem anderen Anbieter gehostet werden, passen wir diese Erklärung an.</p>`;
}
function bookPrivacy() {
  if (!live) return '';
  if (nat) return `<h2 id="terminbuchung">4a. Online-Terminbuchung</h2>
<p>Die Terminbuchung wird auf unserem eigenen Buchungssystem verarbeitet. Beim Aufruf der Buchungsseite werden Ihre Anfragen (u. a. IP-Adresse) an unseren Server${BOOKING.company ? ` bei <strong>${esc(BOOKING.company)}</strong>` : ''} übertragen (Hosting als Auftragsverarbeiter, Art. 28 DSGVO). Bei einer Buchung verarbeiten wir die von Ihnen eingegebenen Daten: <strong>Name, Telefonnummer, E-Mail-Adresse, gewählte Terminart und Terminzeit</strong>, bei Hausbesuchen zusätzlich die Adresse. Zweck ist die Vereinbarung und Verwaltung Ihres Termins sowie die Bestätigung per E-Mail (Art. 6 Abs. 1 lit. b DSGVO). <strong>Bitte machen Sie keine Angaben zu Diagnosen oder Krankheiten.</strong></p>
<p>Die Übertragung erfolgt verschlüsselt (HTTPS). Die Bestätigungs-E-Mail enthält keine Gesundheitsangaben; sie wird über unseren E-Mail-Dienstleister versendet. Der Link zum Ändern oder Absagen enthält ein geheimes Token im Fragment der Adresse (nicht in Server-Logs). Buchungsdaten löschen wir automatisch spätestens nach ${'90'} Tagen nach dem Termin bzw. früher auf Anfrage; Eintragungen in die Behandlungsdokumentation unterliegen gesonderten Fristen. Diese Website setzt selbst keine Cookies und speichert nichts in Ihrem Browser.</p>`;
  const prov = esc(BOOKING.provider), co = BOOKING.company ? ` (${esc(BOOKING.company)})` : '';
  const link = BOOKING.privacy ? ` Dessen Datenschutzhinweise finden Sie unter <a href="${esc(BOOKING.privacy)}" target="_blank" rel="noopener noreferrer">${esc(BOOKING.privacy)}</a>.` : '';
  return `<h2 id="terminbuchung">4a. Online-Terminbuchung</h2>
<p>Für die Online-Terminbuchung nutzen wir <strong>${prov}</strong>${co} als Auftragsverarbeiter (Art. 28 DSGVO; Auftragsverarbeitungsvertrag nach Art. 28 DSGVO).${link}</p>
<p>${emb ? 'Der Buchungskalender wird <strong>erst geladen, nachdem Sie auf „Kalender laden“ geklickt haben</strong> (Einwilligung nach § 25 Abs. 1 TDDDG, Art. 6 Abs. 1 lit. a DSGVO für den Abruf; die Verarbeitung Ihrer Buchungsangaben beruht auf Art. 6 Abs. 1 lit. b DSGVO).' : 'Beim Klick auf „Online-Termin buchen“ erhalten Sie zunächst einen Hinweis; erst nach Ihrer Bestätigung werden Sie zum Anbieter weitergeleitet.'} Beim Laden wird Ihre IP-Adresse an den Anbieter übertragen. Bei der Buchung werden die von Ihnen eingegebenen Daten (Name, Telefonnummer, ggf. E-Mail, gewählte Terminart und -zeit) verarbeitet. <strong>Bitte machen Sie keine Angaben zu Diagnosen oder Krankheiten.</strong> Wir speichern und löschen die Buchungsdaten nach Erledigung bzw. gesetzlichen Fristen. Diese Website setzt selbst keine Cookies; ob der Anbieter innerhalb seines Moduls Cookies oder lokale Speicher einsetzt, richtet sich nach dessen Hinweisen.</p>`;
}

export function build() {
  rmSync(DIST, { recursive: true, force: true });
  mkdirSync(DIST, { recursive: true });
  const files = readdirSync(join(ROOT, 'src/pages')).filter((f) => f.endsWith('.html'));
  const urls = [];
  for (const f of files) {
    const [meta, body0] = parsePage(readFileSync(join(ROOT, 'src/pages', f), 'utf8'));
    let body = body0;
    if (f === 'termin-buchen.html') {
      meta.noindex = !(emb || nat); // ohne aktive Buchung keine Indexierung
      if (nat) { meta.scripts = ['booking.js']; meta.csp = `default-src 'self'; connect-src ${new URL(BOOKING.api).origin}; img-src 'self' data:; style-src 'self' 'unsafe-inline'; script-src 'self'; base-uri 'self'; form-action 'self'`; }
      if (emb) meta.csp = `default-src 'self'; img-src 'self' data:; style-src 'self' 'unsafe-inline'; script-src 'self'; frame-src ${new URL(BOOKING.embed).origin}; base-uri 'self'; form-action 'self'`;
      body = body.replace('{{bookStage}}', bookStage());
    }
    if (f === 'admin.html') { meta.scripts = ['admin.js']; if (nat) meta.csp = `default-src 'self'; connect-src ${new URL(BOOKING.api).origin}; img-src 'self' data:; style-src 'self' 'unsafe-inline'; script-src 'self'; base-uri 'self'; form-action 'self'`; body = body.replace('{{adminStage}}', nat ? `<div id="adminApp" data-api="${esc(BOOKING.api)}"></div>` : '<p class="lead">Die Verwaltung ist nur mit angebundenem Buchungs-Backend verfügbar.</p>'); }
    body = body.replace('{{hostingBlock}}', hostingBlock()).replace('{{bookPrivacy}}', bookPrivacy()).replace('{{bookNote2}}', emb ? ` Eine Ausnahme ist die <strong>optionale Online-Terminbuchung</strong>: Sie wird erst geladen, nachdem Sie ausdrücklich zugestimmt haben (siehe Abschnitt 4a).` : '');
    const withIcons = body.replaceAll('{{icon:phone}}', ico('phone')).replaceAll('{{icon:cal}}', ico('cal')).replaceAll('{{bookBlock}}', bookBlock).replaceAll('{{bookHref}}', book.href).replaceAll('{{bookAttrs}}', book.attrs).replaceAll('{{bookLabel}}', book.label).replaceAll('{{art:hero}}', heroArt()).replace(/\{\{i:([a-z]+)\}\}/g, (_, n) => ico(n)).replace(/\{\{photo:([a-z]+)\|([^|}]+)\|([^}]+)\}\}/g, (_, n, a, c) => photo(n, a, c))
      .replaceAll('{{phone}}', BUSINESS.phone).replaceAll('{{phoneHref}}', BUSINESS.phoneHref)
      .replaceAll('{{email}}', BUSINESS.email).replaceAll('{{art:spine}}', spine()).replaceAll('{{art:routes}}', routes()).replaceAll('{{art:waves}}', waves());
    writeFileSync(join(DIST, f), page(f, meta, withIcons));
    if (!meta.noindex) urls.push(f === 'index.html' ? '' : f);
  }
  cpSync(join(ROOT, 'src/style.css'), join(DIST, 'style.css'));
  cpSync(join(ROOT, 'src/script.js'), join(DIST, 'script.js'));
  for (const s of ['booking.js', 'admin.js']) cpSync(join(ROOT, 'src', s), join(DIST, s));
  cpSync(join(ROOT, 'assets'), join(DIST, 'assets'), { recursive: true });
  writeFileSync(join(DIST, '.nojekyll'), '');
  writeFileSync(join(DIST, 'robots.txt'), `User-agent: *\nAllow: /\nSitemap: ${SITE_URL}/sitemap.xml\n`);
  writeFileSync(join(DIST, 'sitemap.xml'), `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.map((u) => `  <url><loc>${SITE_URL}/${u}</loc></url>`).join('\n')}\n</urlset>\n`);
  console.log(`built ${files.length} pages → dist/ (base ${SITE_URL})`);
}

if (import.meta.url === `file://${process.argv[1]}`) build();
