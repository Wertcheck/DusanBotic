// End-to-End-Test der echten Buchung im Browser: Website (gebaut mit BOOKING_API_URL) + echtes Backend (Test-Konfiguration, Test-Daten).
const { chromium } = require('playwright'); const { execSync } = require('child_process'); const http = require('http'); const fs = require('fs'); const os = require('os'); const path = require('path');
const root = path.join(__dirname, '..'); let fail = 0; const ok = (n, c, d = '') => { console.log(`${c ? 'PASS' : 'FAIL'}  ${n}  ${d}`); if (!c) fail++; };
const SITE = 8771, API = 8772, H = '127.0.0.1', TOKEN = 'e2e-admin-token-0123456789';
(async () => {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'e2e-')); const outbox = path.join(tmp, 'out.jsonl');
  const cfg = JSON.parse(fs.readFileSync(path.join(__dirname, 'fixtures/test-config.json'), 'utf8')); cfg.hours = { mon: [['09:00', '12:00']], tue: [['09:00', '12:00']], wed: [['09:00', '12:00']], thu: [['09:00', '12:00']], fri: [['09:00', '12:00']], sat: [['09:00', '12:00']], sun: [['09:00', '12:00']] }; cfg.minLeadHours = 1; cfg.cancelUntilHours = 1; cfg.breaks = {};
  fs.writeFileSync(path.join(tmp, 'cfg.json'), JSON.stringify(cfg));
  const { createServer } = await import('../server/server.mjs');
  const env = { CONFIG_FILE: path.join(tmp, 'cfg.json'), DB_FILE: path.join(tmp, 'b.sqlite'), ADMIN_TOKEN: TOKEN, MAIL_MODE: 'outbox', OUTBOX_FILE: outbox, SITE_URL: `http://${H}:${SITE}`, ALLOW_ORIGIN: `http://${H}:${SITE}` };
  const api = createServer(env); await new Promise((r) => api.listen(API, H, r));
  execSync('node -e "import(\'./build.mjs\').then(m=>m.build())"', { cwd: root, env: { ...process.env, SITE_URL: `http://${H}:${SITE}`, BOOKING_API_URL: `http://${H}:${API}`, BOOKING_AVV_CONFIRMED: 'yes' }, stdio: 'ignore' });
  const dist = path.join(root, 'dist'); const site = http.createServer((q, s) => { const f = path.join(dist, q.url.split('?')[0] === '/' ? 'index.html' : q.url.split('?')[0]); fs.readFile(f, (e, d) => { s.writeHead(e ? 404 : 200, { 'content-type': { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.woff2': 'font/woff2' }[path.extname(f)] || 'application/octet-stream' }); s.end(d); }); }).listen(SITE, H);
  const B = `http://${H}:${SITE}`; const b = await chromium.launch();
  const admin = (p, body) => fetch(`http://${H}:${API}${p}`, { method: body ? 'POST' : 'GET', headers: { authorization: 'Bearer ' + TOKEN, 'content-type': 'application/json' }, body: body && JSON.stringify(body) }).then((r) => r.json());
  const errs = []; const shot = async (pg, n) => { if (process.env.SHOTS) await pg.screenshot({ path: path.join(process.env.SHOTS, n + '.png'), fullPage: true }); };


  // Hero-Button
  let c = await b.newContext({ viewport: { width: 1280, height: 900 } }); let p = await c.newPage(); p.on('console', (m) => m.type() === 'error' && errs.push(m.text())); p.on('pageerror', (e) => errs.push(String(e)));
  await p.goto(B + '/index.html', { waitUntil: 'networkidle' });
  const hero = await p.evaluate(() => { const a = document.querySelector('.hero .btn-primary'); return { t: a.textContent.trim(), h: a.getAttribute('href') }; });
  ok('Hero-Button heißt „Termin buchen“ und führt zu termin-buchen.html', hero.t === 'Termin buchen' && hero.h === 'termin-buchen.html', JSON.stringify(hero));
  const nav = await p.evaluate(() => ({ header: document.querySelector('.nav-cta').textContent.trim(), bar: document.querySelector('.mb-book span').textContent.trim() })); ok('Header- und mobile Leisten-Buttons „Termin buchen“', nav.header === 'Termin buchen' && nav.bar === 'Termin buchen', JSON.stringify(nav));
  await p.goto(B + '/kontakt.html'); ok('Kontaktseite: „Online Termin buchen“', (await p.textContent('.book-block a')).trim() === 'Online Termin buchen');
  await p.goto(B + '/index.html'); await p.click('.hero .btn-primary'); await p.waitForSelector('input[name=treatment]'); ok('Klick auf Hero-Button → funktionierende Buchungsoberfläche mit Terminarten', (await p.$$('input[name=treatment]')).length === 3 && p.url().endsWith('/termin-buchen.html'));

  // Vollständiger Buchungsablauf (Desktop, Tastatur für Terminart)
  await shot(p, 'e1-treatment'); await p.focus('input[name=treatment][value=kg]'); await p.keyboard.press('Space'); await p.waitForSelector('.bk-day:not(:disabled)');
  ok('Terminart per Tastatur gewählt → freie Tage werden aus dem Backend geladen', (await p.$$('.bk-day:not(:disabled)')).length >= 3);
  const dayBtn = (await p.$$('.bk-day:not(:disabled)'))[1]; const dayKey = await dayBtn.getAttribute('data-d'); await dayBtn.click(); await p.waitForSelector('.bk-slot');
  await shot(p, 'e2-times'); const firstTime = await p.$('.bk-slot'); const iso = await firstTime.getAttribute('data-t'); const label = (await firstTime.textContent()).trim(); await firstTime.click(); await p.waitForSelector('#bf');
  // Fehlerzustand
  await p.click('#bsend'); await p.waitForSelector('.bk-f.invalid'); ok('Fehlerzustand: leere Angaben zeigen Fehler am Feld, Fokus im ersten Fehlerfeld', (await p.$$('.bk-f.invalid')).length === 4 && (await p.evaluate(() => document.activeElement.id)) === 'b-name');
  await shot(p, 'e3-errors'); await p.fill('#b-name', 'Testperson Eins'); await p.fill('#b-phone', '030 1234567'); await p.fill('#b-email', 'patient@example.invalid'); await p.check('#b-consent');
  await p.click('#bsend'); await p.waitForSelector('.book-ok'); await shot(p, 'e4-done');
  ok('Verbindliche Buchung → Bestätigung auf der Seite', /Ihr Termin ist gebucht/.test(await p.textContent('.book-ok')) && (await p.textContent('.book-ok')).includes(label));
  ok('URL enthält keine Daten, kein Browser-Speicher', p.url() === B + '/termin-buchen.html' && (await p.evaluate(() => localStorage.length + sessionStorage.length + document.cookie.length)) === 0);
  const list = (await admin('/api/admin/bookings')).bookings.filter((x) => x.status === 'booked'); ok('Termin in der Praxisverwaltung (API) nachgewiesen', list.length === 1 && list[0].name === 'Testperson Eins' && list[0].start === iso);
  const mail = JSON.parse(fs.readFileSync(outbox, 'utf8').trim().split('\n').pop()); ok('Bestätigungs-E-Mail erzeugt: Empfänger, Zeit, Verwaltungslink', mail.to === 'patient@example.invalid' && /Ihr Termin ist gebucht/.test(mail.text) && /#manage=/.test(mail.text)); const link = /(http\S+#manage=\S+)/.exec(mail.text)[1];
  // Doppelbuchung im UI: zweiter Nutzer wählt denselben Slot (hat die Liste vor der Buchung geladen)
  await c.close();
  // Zweiter Nutzer: Slots laden, dann erster Nutzer bucht → zweiter bekommt Meldung
  const c2 = await b.newContext({ viewport: { width: 390, height: 844 } }); const p2 = await c2.newPage(); p2.on('pageerror', (e) => errs.push(String(e)));
  await p2.goto(B + '/termin-buchen.html'); await p2.click('label.bk-opt:has(input[value=kg])'); await p2.waitForSelector('.bk-day:not(:disabled)'); await p2.click(`.bk-day[data-d="${dayKey}"]`); await p2.waitForSelector('.bk-slot');
  const slot2 = await p2.$$eval('.bk-slot', (els) => els.map((e) => e.dataset.t)); const target = slot2[0];
  await admin('/api/admin/book', { treatment: 'kg', name: 'Praxis Test', phone: '030 7654321', start: target }); // Praxis belegt Slot in der Zwischenzeit
  await p2.click(`.bk-slot[data-t="${target}"]`); await p2.waitForSelector('#bf'); await p2.fill('#b-name', 'Testperson Zwei'); await p2.fill('#b-phone', '030 1234567'); await p2.fill('#b-email', 'zwei@example.invalid'); await p2.check('#b-consent'); await p2.click('#bsend');
  await p2.waitForSelector('.bk-alert[role=alert]'); await shot(p2, 'm1-taken'); ok('Doppelbuchungsschutz im UI: belegter Slot → verständliche Meldung, Rückkehr zur Terminauswahl', /nicht mehr frei/.test(await p2.textContent('.bk-alert[role=alert]')) && (await p2.$$('.bk-day:not(:disabled)')).length > 0);
  ok('Mobil 390 px: Buchungsfluss ohne Overflow, mobile Leiste „Termin buchen“', (await p2.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)) <= 0 && (await p2.textContent('.mb-book')).trim() === 'Termin buchen');
  // Mobile komplett durchspielen
  await p2.click(`.bk-day[data-d="${dayKey}"]`); await p2.waitForSelector('.bk-slot'); const t2 = (await p2.$$eval('.bk-slot', (e) => e.map((x) => x.dataset.t)))[0]; await p2.click(`.bk-slot[data-t="${t2}"]`); await p2.waitForSelector('#bf');
  await p2.fill('#b-name', 'Testperson Zwei'); await p2.fill('#b-phone', '030 1234567'); await p2.fill('#b-email', 'zwei@example.invalid'); await p2.check('#b-consent'); await p2.click('#bsend'); await p2.waitForSelector('.book-ok'); ok('Mobil: vollständige Buchung bis zur Bestätigung', /gebucht/.test(await p2.textContent('.book-ok')));
  await c2.close();
  // Verwalten per Link: absagen
  const c3 = await b.newContext(); const p3 = await c3.newPage(); await p3.goto(link.replace(/^http:\/\/[^/]+/, B)); await p3.waitForSelector('#mca'); ok('Verwaltungslink zeigt den Termin (Token aus Fragment, URL bereinigt)', /Ihr Termin/.test(await p3.textContent('.book-ok')) && !p3.url().includes('manage'));
  p3.on('dialog', (d) => d.accept()); await p3.click('#mca'); await p3.waitForFunction(() => /abgesagt/.test(document.getElementById('mst').textContent));
  const after = (await admin('/api/admin/bookings')).bookings.find((x) => x.start === iso); ok('Absage durch Patient: Status in der Praxisverwaltung „abgesagt“, Slot wieder frei', after.status === 'cancelled' && (await fetch(`http://${H}:${API}/api/slots?treatment=kg&from=${dayKey}&to=${dayKey}`).then((r) => r.json())).slots.includes(iso));
  await p3.goto(B + '/termin-buchen.html#manage=00000000-0000-0000-0000-000000000000.' + 'x'.repeat(30)); await p3.waitForSelector('.book-msg'); ok('Fehlerzustand: ungültiger Verwaltungslink', /nicht gefunden/.test(await p3.textContent('.book-msg')));
  // Praxis-Verwaltungsoberfläche
  await p3.goto(B + '/admin.html'); await p3.fill('#tk', 'falsch'); await p3.click('#lf button'); await p3.waitForSelector('.notice'); ok('Admin-UI: falsches Token abgelehnt', /ungültig/.test(await p3.textContent('.notice')));
  await p3.fill('#tk', TOKEN); await p3.click('#lf button'); await p3.waitForSelector('.admin-table'); ok('Admin-UI: Kalender zeigt Buchungen (Test)', /Testperson Zwei/.test(await p3.textContent('.admin-table')));
  await p3.click('[data-c]'); await p3.waitForTimeout(600); ok('Admin-UI: Stornierung durch die Praxis', (await admin('/api/admin/bookings')).bookings.filter((x) => x.status === 'cancelled').length >= 2);
  ok('Admin-Seite ist noindex und nicht in der Sitemap', (await p3.getAttribute('meta[name=robots]', 'content')) === 'noindex' && !/admin/.test(fs.readFileSync(path.join(dist, 'sitemap.xml'), 'utf8')));
  await c3.close();
  // Backend offline
  api.close(); const c4 = await b.newContext(); const p4 = await c4.newPage(); await p4.goto(B + '/termin-buchen.html'); await p4.waitForSelector('.book-msg'); ok('Fehlerzustand: Backend offline → Hinweis + Telefonnummer + „Erneut versuchen“', /nicht erreichbar/.test(await p4.textContent('.book-msg')) && !!(await p4.$('#retry')) && /030 219 11 777/.test(await p4.textContent('.book-msg')));
  ok('Keine Konsolen-/Seitenfehler im Buchungsablauf (CSP ok)', errs.filter((e) => !/ERR_CONNECTION_REFUSED|Failed to load resource: the server responded with a status of (4\d\d)|Failed to load resource: net::/.test(e)).length === 0, errs.slice(0, 2).join(' | '));
  await b.close(); site.close(); execSync('node -e "import(\'./build.mjs\').then(m=>m.build())"', { cwd: root, stdio: 'ignore' }); process.exit(fail ? 1 : 0);
})();
