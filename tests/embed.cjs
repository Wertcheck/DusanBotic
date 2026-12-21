// Integrationstest der eingebetteten Buchung mit einer MOCK-Attrappe (kein echter Anbieter, keine echten Buchungen).
// Prüft Zwei-Klick-Einwilligung, Sicherheitsattribute, CSP, Datenschutztext, Tastatur, Mobil, Ruhezustand ohne Anbieter.
const { chromium } = require('playwright');
const { execSync } = require('child_process');
const http = require('http'); const fs = require('fs'); const path = require('path');
const root = path.join(__dirname, '..');
let fail = 0; const ok = (n, c, d = '') => { console.log(`${c ? 'PASS' : 'FAIL'}  ${n}  ${d}`); if (!c) fail++; };
const build = (env) => execSync('node -e "import(\'./build.mjs\').then(m=>m.build())"', { cwd: root, env: { ...process.env, SITE_URL: 'http://localhost:8768', ...env }, stdio: 'ignore' });
const serve = (dir, port, hits) => new Promise((r) => { const s = http.createServer((q, res) => { hits && hits.push(q.url); const f = path.join(dir, q.url === '/' ? 'index.html' : q.url.split('?')[0]); fs.readFile(f, (e, d) => { res.writeHead(e ? 404 : 200, { 'content-type': f.endsWith('.html') ? 'text/html' : 'application/octet-stream' }); res.end(d); }); }).listen(port, () => r(s)); });
(async () => {
  const hits = [];
  const mock = await serve(path.join(__dirname, 'fixtures'), 8767, hits);
  // A) ohne Anbieter
  build({}); let site = await serve(path.join(root, 'dist'), 8768);
  const b = await chromium.launch(); let c = await b.newContext(); let p = await c.newPage();
  await p.goto('http://localhost:8768/termin-buchen.html');
  ok('A Ohne Anbieter: ehrlicher Status, keine Schein-Buchung, noindex', /in Vorbereitung/.test(await p.textContent('main')) && !(await p.$('iframe')) && (await p.getAttribute('meta[name=robots]', 'content')) === 'noindex');
  await p.goto('http://localhost:8768/index.html'); ok('A Ohne Anbieter: CTAs bleiben „Termin anfragen“', /Termin anfragen/.test(await p.textContent('.nav-cta')));
  await c.close(); site.close();
  // B) mit eingebettetem MOCK-Anbieter
  build({ BOOKING_EMBED_URL: 'http://localhost:8767/mock-provider.html', BOOKING_PROVIDER: 'MockAnbieter', BOOKING_PROVIDER_COMPANY: 'Mock GmbH', BOOKING_AVV_CONFIRMED: 'yes' }); site = await serve(path.join(root, 'dist'), 8768);
  c = await b.newContext(); p = await c.newPage(); const reqs = []; p.on('request', (r) => reqs.push(r.url()));
  await p.goto('http://localhost:8768/termin-buchen.html', { waitUntil: 'networkidle' });
  ok('B Vor Einwilligung: kein iFrame, keine Anfrage an den Anbieter', !(await p.$('iframe')) && !reqs.some((u) => u.includes(':8767')) && hits.length === 0, `hits=${hits.length}`);
  const csp = await p.getAttribute('meta[http-equiv="Content-Security-Policy"]', 'content');
  ok('B CSP: frame-src nur Anbieter-Origin, default-src self', /frame-src http:\/\/localhost:8767/.test(csp) && /default-src 'self'/.test(csp), csp);
  ok('B Seite ist indexierbar, wenn Buchung aktiv', !(await p.$('meta[name=robots]')));
  // Tastatur: Button per Tab erreichbar, per Enter auslösbar
  await p.focus('#bookLoad'); const focused = await p.evaluate(() => document.activeElement.id); await p.keyboard.press('Enter'); await p.waitForSelector('#bookFrame iframe');
  ok('B Tastatur: Einwilligungsbutton fokussierbar, Enter lädt Kalender', focused === 'bookLoad');
  const fr = await p.evaluate(() => { const f = document.querySelector('#bookFrame iframe'); return { src: f.src, title: f.title, ref: f.getAttribute('referrerpolicy'), sb: f.getAttribute('sandbox'), vis: !document.getElementById('bookFrame').hidden }; });
  ok('B Nach Klick: iFrame mit Titel, no-referrer, sandbox', fr.vis && /mock-provider/.test(fr.src) && fr.title.includes('MockAnbieter') && fr.ref === 'no-referrer' && /allow-scripts/.test(fr.sb) && !/allow-top-navigation/.test(fr.sb), JSON.stringify(fr));
  await p.waitForTimeout(500); ok('B Nach Klick: Anbieter wird erst jetzt kontaktiert', hits.length > 0);
  const store = await p.evaluate(() => ({ ls: localStorage.length, ss: sessionStorage.length, ck: document.cookie })); ok('B Keine Cookies/Speicher durch die Seite (Einwilligung nicht persistiert)', store.ls === 0 && store.ss === 0 && store.ck === '', JSON.stringify(store));
  ok('B URL ohne Parameter/Fragmente mit Daten', p.url() === 'http://localhost:8768/termin-buchen.html');
  await p.goto('http://localhost:8768/index.html');
  const ctas = await p.evaluate(() => ({ h: document.querySelector('.nav-cta').getAttribute('href'), hero: document.querySelector('.hero .btn-primary').getAttribute('href'), bar: document.querySelector('.mb-book').getAttribute('href'), txt: document.querySelector('.nav-cta').textContent.trim(), ext: document.querySelectorAll('a[data-ext]').length }));
  ok('B CTAs (Header, Hero, mobile Leiste) → termin-buchen.html, „Termin online buchen“', ctas.h === 'termin-buchen.html' && ctas.hero === 'termin-buchen.html' && ctas.bar === 'termin-buchen.html' && /Termin online buchen/.test(ctas.txt) && ctas.ext === 0, JSON.stringify(ctas));
  await p.goto('http://localhost:8768/kontakt.html'); ok('B Kontaktseite: Buchungsblock verlinkt intern', (await p.getAttribute('.book-block a', 'href')) === 'termin-buchen.html');
  await p.goto('http://localhost:8768/datenschutz.html'); const ds = await p.textContent('.legal');
  ok('B Datenschutzerklärung nennt Anbieter, Zwei-Klick, Auftragsverarbeitung, Warnung vor Gesundheitsangaben', /MockAnbieter/.test(ds) && /Mock GmbH/.test(ds) && /nachdem Sie auf „Kalender laden“/.test(ds) && /Art\. 28/.test(ds) && /keine Angaben zu Diagnosen/.test(ds));
  await c.close();
  // Mobil
  c = await b.newContext({ viewport: { width: 390, height: 844 } }); p = await c.newPage(); await p.goto('http://localhost:8768/termin-buchen.html', { waitUntil: 'networkidle' });
  await p.click('#bookLoad'); await p.waitForSelector('#bookFrame iframe');
  const m = await p.evaluate(() => ({ o: document.documentElement.scrollWidth - document.documentElement.clientWidth, w: document.querySelector('#bookFrame iframe').getBoundingClientRect().width, bar: !!document.querySelector('.mobile-bar') }));
  ok('B Mobil 390 px: kein Overflow, iFrame passt, mobile Leiste vorhanden', m.o <= 0 && m.w <= 390 && m.bar, JSON.stringify(m));
  await c.close(); await b.close(); site.close(); mock.close();
  build({}); // zurück in den Normalzustand
  process.exit(fail ? 1 : 0);
})();
