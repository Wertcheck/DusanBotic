// Prüft den Schalter für externe Online-Buchung: Build mit BOOKING_URL → Dialog-Hinweis vor der Weiterleitung.
// Baut nach dem Test wieder ohne BOOKING_URL (dist/ ist ein lokales Entwicklungsartefakt).
const { chromium } = require('playwright');
const { execSync } = require('child_process');
const path = require('path');
const root = path.join(__dirname, '..');
const URL_ = 'https://booking.example.invalid/test-praxis';
let fail = 0; const ok = (n, c, d = '') => { console.log(`${c ? 'PASS' : 'FAIL'}  ${n}  ${d}`); if (!c) fail++; };
(async () => {
  execSync('node -e "import(\'./build.mjs\').then(m=>m.build())"', { cwd: root, env: { ...process.env, SITE_URL: 'http://localhost', BOOKING_URL: URL_, BOOKING_AVV_CONFIRMED: 'yes', BOOKING_PROVIDER: 'TestAnbieter' }, stdio: 'ignore' });
  const b = await chromium.launch(); const p = await (await b.newContext()).newPage();
  await p.goto('file://' + path.join(root, 'dist/index.html'));
  const a = await p.evaluate(() => [...document.querySelectorAll('a[data-ext]')].map((e) => e.textContent.trim()));
  ok('Buchung: CTAs wechseln auf "Online-Termin buchen"', a.length >= 3 && a.every((t) => /online/i.test(t)), a.join('|'));
  await p.click('.hero a[data-ext]');
  const open = await p.evaluate(() => document.getElementById('extDialog').open);
  ok('Buchung: Klick öffnet Hinweisdialog, keine direkte Weiterleitung', open && p.url().startsWith('file:'));
  const txt = await p.textContent('#extDialog');
  ok('Buchung: Dialog nennt Anbieter + Datenschutz-Hinweis', /TestAnbieter/.test(txt) && /Datenschutz/.test(txt));
  const href = await p.getAttribute('#extGo', 'href'); ok('Buchung: Ziel-Link korrekt, noopener', href === URL_ && /noopener/.test(await p.getAttribute('#extGo', 'rel')));
  await p.keyboard.press('Escape'); ok('Buchung: Escape schließt Dialog', !(await p.evaluate(() => document.getElementById('extDialog').open)));
  // Positionen: Header, Hero, Kontakt, mobiles Menü, dauerhafte mobile Leiste, Footer
  const pos = await p.evaluate(() => ({ header: !!document.querySelector('.site-header a.nav-cta[data-ext]'), hero: !!document.querySelector('.hero a[data-ext]'), bar: !!document.querySelector('.mobile-bar a.mb-book[data-ext]'), footer: !!document.querySelector('footer a[data-ext]') }));
  ok('Buchung: Buttons in Header, Hero, mobiler Leiste, Footer', Object.values(pos).every(Boolean), JSON.stringify(pos));
  await p.goto('file://' + path.join(root, 'dist/kontakt.html'));
  ok('Buchung: Kontaktseite hat prominenten Buchungsbutton', (await p.$$('.book-block a[data-ext]')).length === 1);
  const m = await b.newContext({ viewport: { width: 390, height: 844 } }); const mp = await m.newPage(); await mp.goto('file://' + path.join(root, 'dist/index.html'));
  const barVis = await mp.evaluate(() => { const e = document.querySelector('.mobile-bar'); const r = e.getBoundingClientRect(); return getComputedStyle(e).position === 'fixed' && r.bottom <= innerHeight + 1 && r.height > 40; });
  await mp.click('#navToggle'); await mp.waitForTimeout(700);
  const menuCta = await mp.evaluate(() => { const e = document.querySelector('#mainNav a.nav-cta[data-ext]'); return !!e && e.getBoundingClientRect().height >= 44 && getComputedStyle(e).visibility === 'visible'; });
  ok('Buchung: mobile Leiste dauerhaft sichtbar, CTA im geöffneten Menü', barVis && menuCta, JSON.stringify({ barVis, menuCta }));
  await b.close();
  execSync('node -e "import(\'./build.mjs\').then(m=>m.build())"', { cwd: root, env: { ...process.env, SITE_URL: 'http://localhost:8765' }, stdio: 'ignore' });
  process.exit(fail ? 1 : 0);
})();
