// Automatisierte QA gegen den gebauten Output (dist/) – Server muss laufen (BASE). Ergebnis: Tabelle + Exit-Code.
const { chromium } = require('playwright');
const fs = require('node:fs'); const path = require('node:path');
const BASE = process.env.BASE || 'http://localhost:8765';
const DIST = path.resolve(__dirname, '../dist');
const pages = fs.readdirSync(DIST).filter((f) => f.endsWith('.html'));
const res = []; const ok = (name, pass, detail = '') => { res.push({ name, pass, detail }); };

function lum(c) { const [r, g, b] = c.map((v) => { v /= 255; return v <= .03928 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4; }); return .2126 * r + .7152 * g + .0722 * b; }
const ratio = (a, b) => { const [l1, l2] = [lum(a), lum(b)].sort((x, y) => y - x); return (l1 + .05) / (l2 + .05); };

(async () => {
  // ---- statische Prüfungen
  const css = fs.readFileSync(path.join(DIST, 'style.css'), 'utf8');
  ok('08 Keine Gradients im CSS (Farbsystem)', !/(linear|radial|conic)-gradient/.test(css), (css.match(/-gradient/g) || []).length + ' Treffer');
  ok('02 Keine Inter/Roboto-Schrift', !/\binter\b|roboto/i.test(css));
  ok('02 Nur 2 Schriftfamilien deklariert', new Set([...css.matchAll(/@font-face\{font-family:'([^']+)'/g)].map((m) => m[1])).size === 2);
  const hexes = new Set([...css.matchAll(/--(ink|paper|bone|sage|clay):(#[0-9a-f]{6})/gi)].map((m) => m[1]));
  ok('03 Farbsystem: genau 5 Kernfarben', hexes.size === 5, [...hexes].join(','));
  for (const f of pages) {
    const h = fs.readFileSync(path.join(DIST, f), 'utf8');
    const t = (h.match(/<title>([^<]+)/) || [])[1] || '';
    const d = (h.match(/name="description" content="([^"]+)/) || [])[1] || '';
    ok(`08 ${f}: Title 15–70 Zeichen`, t.length >= 15 && t.length <= 70, t.length);
    ok(`08 ${f}: Description 70–170 Zeichen`, d.length >= 70 && d.length <= 170, d.length);
    ok(`08 ${f}: genau ein <h1>`, (h.match(/<h1[ >]/g) || []).length === 1);
    ok(`08 ${f}: canonical + og:image + lang=de`, /rel="canonical"/.test(h) && /og:image/.test(h) && /<html lang="de"/.test(h));
    ok(`08 ${f}: <main>, <header>, <nav>, <footer>`, ['<main', '<header', '<nav', '<footer'].every((x) => h.includes(x)));
    ok(`08 ${f}: keine Bilder ohne alt`, !/<img(?![^>]*alt=)/.test(h));
    ok(`08 ${f}: keine externen Ressourcen`, !/(src|href)="https?:\/\/(?!www\.openstreetmap|www\.gesetze)/.test(h.replace(/rel="canonical"[^>]*|property="og:[^>]*|<base[^>]*/g, '')));
    // interne Links
    const hrefs = [...h.matchAll(/href="([^"#:]+\.html)(#[^"]*)?"/g)].map((m) => m[1]);
    const miss = hrefs.filter((x) => !fs.existsSync(path.join(DIST, x)));
    ok(`08 ${f}: interne Links gültig`, miss.length === 0, miss.join(','));
  }
  const all = pages.map((f) => fs.readFileSync(path.join(DIST, f), 'utf8')).join('\n');
  ok('08 Keine Platzhalter außer USt-ID-Hinweis (todo-Marker ≤ 1)', (all.match(/class="todo"/g) || []).length <= 1, (all.match(/class="todo"/g) || []).length + ' Marker');
  ok('08 Keine localhost-URLs im Build (SITE_URL korrekt)', !/localhost/.test(all + fs.readFileSync(path.join(DIST, 'sitemap.xml'), 'utf8')), process.env.SITE_URL || 'default');
  const dsz = (n) => fs.statSync(path.join(DIST, n)).size;
  const critical = dsz('index.html') + dsz('style.css') + dsz('script.js') + dsz('assets/fonts/manrope-latin-wght-normal.woff2') + dsz('assets/fonts/instrument-serif-latin-400-normal.woff2');
  ok('08 Kritisches Gewicht Startseite < 150 KB', critical < 150000, Math.round(critical / 1024) + ' KB (HTML+CSS+JS+2 Fonts)');

  // ---- Browser-Prüfungen
  const b = await chromium.launch();
  // Ladezeit mit gedrosseltem Netz (CDP, Fast-3G-ähnlich) + CPU 4x
  const ctx = await b.newContext({ viewport: { width: 390, height: 844 } });
  const pg = await ctx.newPage(); const cdp = await ctx.newCDPSession(pg);
  await cdp.send('Network.enable'); await cdp.send('Network.emulateNetworkConditions', { offline: false, latency: 150, downloadThroughput: 1.6 * 1024 * 1024 / 8, uploadThroughput: 750 * 1024 / 8 });
  await cdp.send('Emulation.setCPUThrottlingRate', { rate: 4 });
  await pg.goto(BASE + '/index.html', { waitUntil: 'load' });
  await pg.waitForFunction(() => performance.getEntriesByName('first-contentful-paint').length > 0, null, { timeout: 5000 }).catch(() => {});
  const nav = await pg.evaluate(() => { const n = performance.getEntriesByType('navigation')[0]; const fcp = performance.getEntriesByName('first-contentful-paint')[0]; return { load: Math.round(n.loadEventEnd), fcp: Math.round(fcp ? fcp.startTime : -1) }; });
  ok('08 Mobil (Slow-4G, CPU 4x): FCP < 2000 ms', nav.fcp > 0 && nav.fcp < 2000, `FCP ${nav.fcp} ms, load ${nav.load} ms`);
  ok('08 Mobil (Slow-4G, CPU 4x): Load < 2000 ms', nav.load < 2000, `${nav.load} ms`);
  await ctx.close();

  // Kontrast (alle sichtbaren Textknoten) – Desktop
  for (const f of pages) {
    const c = await b.newContext({ viewport: { width: 1280, height: 800 } }); const p = await c.newPage();
    await p.goto(`${BASE}/${f}`, { waitUntil: 'networkidle' });
    await p.evaluate(() => document.querySelectorAll('[data-draw],.shead').forEach((e) => e.classList.add('in')));
    const bad = await p.evaluate(() => {
      const parse = (s) => (s.match(/[\d.]+/g) || []).map(Number);
      const bgOf = (el) => { for (let e = el; e; e = e.parentElement) { const c = parse(getComputedStyle(e).backgroundColor); if (c.length >= 3 && (c[3] === undefined || c[3] > .9)) return c.slice(0, 3); } return [246, 242, 234]; };
      const out = []; const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
      const lumf = (c) => { const [r, g, b] = c.map((v) => { v /= 255; return v <= .03928 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4; }); return .2126 * r + .7152 * g + .0722 * b; };
      while (walker.nextNode()) {
        const n = walker.currentNode; if (!n.textContent.trim()) continue; const el = n.parentElement; const cs = getComputedStyle(el);
        if (cs.visibility === 'hidden' || el.closest('.sr') || !el.getClientRects().length) continue;
        const fg = parse(cs.color).slice(0, 3); const bg = bgOf(el);
        const [a, b2] = [lumf(fg), lumf(bg)].sort((x, y) => y - x); const r = (a + .05) / (b2 + .05);
        const size = parseFloat(cs.fontSize), bold = parseInt(cs.fontWeight) >= 700; const large = size >= 24 || (size >= 18.66 && bold);
        if (r < (large ? 3 : 4.5)) out.push(`${el.tagName}.${el.className} "${n.textContent.trim().slice(0, 24)}" ${r.toFixed(2)}`);
      }
      return out;
    });
    ok(`08 ${f}: Textkontrast WCAG AA`, bad.length === 0, bad.slice(0, 4).join(' | '));
    await c.close();
  }
  // Button weiß auf Clay
  const cr = ratio([255, 255, 255], [0xa8, 0x42, 0x1d]); ok('03 Weiß auf Akzent-Button ≥ 4.5', cr >= 4.5, cr.toFixed(2));

  // Tastatur: Tab durch Startseite – Fokus sichtbar, Skip-Link zuerst, alle interaktiven erreichbar
  { const c = await b.newContext({ viewport: { width: 1280, height: 800 } }); const p = await c.newPage(); await p.goto(BASE + '/index.html', { waitUntil: 'networkidle' });
    await p.evaluate(() => { window.__seen = new Set(); document.addEventListener('focusin', (e) => window.__seen.add(e.target)); });
    const seq = []; for (let i = 0; i < 70; i++) { await p.keyboard.press('Tab'); seq.push(await p.evaluate(() => { const e = document.activeElement; const cs = getComputedStyle(e); return { t: e.tagName, txt: (e.textContent || '').trim().slice(0, 20), outline: cs.outlineStyle !== 'none' && parseFloat(cs.outlineWidth) >= 2 }; })); }
    ok('08 Tastatur: Skip-Link ist erstes Fokusziel', /Zum Inhalt/.test(seq[0].txt), seq[0].txt);
    ok('08 Tastatur: Fokus-Indikator ≥ 2px an allen Zielen', seq.every((s) => s.t === 'BODY' || s.outline), seq.filter((s) => s.t !== 'BODY' && !s.outline).map((s) => s.txt).join(','));
    const r = await p.evaluate(() => { const vis = [...document.querySelectorAll('a[href],button,summary,input,select,textarea')].filter((e) => e.getClientRects().length && getComputedStyle(e).visibility !== 'hidden' && !(e.type === 'radio' && !e.checked) && !(e.closest('details:not([open])') && e.tagName !== 'SUMMARY')); return { n: vis.length, seen: vis.filter((e) => window.__seen.has(e)).length }; });
    ok('08 Tastatur: alle sichtbaren interaktiven Elemente per Tab erreichbar', r.seen === r.n, `${r.seen}/${r.n}`);
    await c.close(); }
  // FAQ per Tastatur
  { const c = await b.newContext(); const p = await c.newPage(); await p.goto(BASE + '/index.html'); await p.focus('summary'); await p.keyboard.press('Enter'); ok('08 FAQ per Enter bedienbar', await p.evaluate(() => document.querySelector('details').open)); await c.close(); }
  // Mobil-Menü
  { const c = await b.newContext({ viewport: { width: 390, height: 844 } }); const p = await c.newPage(); await p.goto(BASE + '/index.html', { waitUntil: 'networkidle' });
    const hidden = await p.evaluate(() => getComputedStyle(document.getElementById('mainNav')).visibility);
    await p.click('#navToggle'); await p.waitForTimeout(700);
    const st = await p.evaluate(() => ({ vis: getComputedStyle(document.getElementById('mainNav')).visibility, exp: document.getElementById('navToggle').getAttribute('aria-expanded') }));
    await p.keyboard.press('Escape'); await p.waitForTimeout(700);
    const after = await p.evaluate(() => document.getElementById('navToggle').getAttribute('aria-expanded'));
    ok('07 Mobil-Menü: geschlossen unsichtbar, öffnet, Escape schließt', hidden === 'hidden' && st.vis === 'visible' && st.exp === 'true' && after === 'false', JSON.stringify({ hidden, st, after }));
    // Tap-Ziele
    const small = await p.evaluate(() => [...document.querySelectorAll('a,button,summary,input:not([type=hidden]),select')].filter((e) => { const r = e.getBoundingClientRect(); const v = getComputedStyle(e); if (!r.width || v.visibility === 'hidden' || e.closest('.main-nav:not(.open)')) return false; if (e.matches('p a, li a, address a, .legal a, .faq a, .footer-links a, .check a')) return false; return r.height < 44; }).map((e) => (e.textContent || e.className).trim().slice(0, 20)));
    ok('07 Mobil: Tap-Ziele ≥ 44 px (außer Fließtext-Links)', small.length === 0, small.slice(0, 5).join(','));
    await c.close(); }
  // Reduced Motion
  { const c = await b.newContext({ reducedMotion: 'reduce', viewport: { width: 1280, height: 800 } }); const p = await c.newPage(); await p.goto(BASE + '/index.html', { waitUntil: 'networkidle' });
    const r = await p.evaluate(() => { const l = document.querySelector('.hero h1 .l>span'); const s = document.querySelector('.hero-svg .fg'); return { t: getComputedStyle(l).transform, off: getComputedStyle(s).strokeDashoffset, an: getComputedStyle(l).animationName }; });
    ok('06 Reduced Motion: keine Animation, Inhalte sichtbar', (r.t === 'none' || r.t === 'matrix(1, 0, 0, 1, 0, 0)') && r.off === '0px' && r.an === 'none', JSON.stringify(r)); await c.close(); }
  // Formular
  { const c = await b.newContext({ viewport: { width: 1280, height: 800 } }); const p = await c.newPage(); await p.goto(BASE + '/kontakt.html', { waitUntil: 'networkidle' });
    await p.click('#requestForm button[type=submit]'); const inv = await p.evaluate(() => document.querySelectorAll('.field.invalid').length);
    ok('08 Formular: leere Absendung zeigt Fehler (4 Pflichtfelder)', inv === 4, inv);
    await p.fill('#f-name', 'Test'); await p.fill('#f-phone', '030 1234567'); await p.selectOption('#f-topic', { index: 1 }); await p.check('#f-consent');
    let url = ''; await p.route('**/*', (r) => r.continue()); p.on('framenavigated', (f) => { url = f.url(); });
    const href = await p.evaluate(() => { let h = ''; const orig = Object.getOwnPropertyDescriptor(window.Location.prototype, 'href'); return 'n/a'; });
    await p.click('#requestForm button[type=submit]'); await p.waitForTimeout(300);
    const status = await p.textContent('#formStatus'); ok('08 Formular: gültige Eingabe → mailto vorbereitet', /E-Mail-Programm/.test(status), status.slice(0, 40)); await c.close(); }
  // Overflow 3 Breiten
  for (const w of [360, 390, 430, 768, 1024, 1440]) { const c = await b.newContext({ viewport: { width: w, height: 800 } }); const p = await c.newPage(); let bad = [];
    for (const f of pages) { await p.goto(`${BASE}/${f}`, { waitUntil: 'networkidle' }); const o = await p.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth); if (o > 0) bad.push(f); }
    ok(`07 Kein horizontaler Overflow @${w}px`, bad.length === 0, bad.join(',')); await c.close(); }
  // --- Phase 2: Marke, Orientierung, Buchung ---
  { const fs = require('fs'); const path = require('path');
    const files = ['logo-horizontal', 'logo-horizontal-dark', 'logo-compact', 'logo-compact-dark', 'logo-symbol', 'logo-symbol-dark', 'favicon', 'icon-tile'].map((n) => `assets/brand/${n}.svg`);
    const miss = files.filter((f) => !fs.existsSync(path.join(__dirname, '..', f)));
    ok('04 Marke: alle 8 SVG-Logovarianten vorhanden', miss.length === 0, miss.join(','));
    const svgs = files.filter((f) => !miss.includes(f)).map((f) => [f, fs.readFileSync(path.join(__dirname, '..', f), 'utf8')]);
    ok('04 Marke: gültiges SVG, ohne Raster/Verlauf/Text-Abhängigkeit', svgs.every(([, s]) => /^<svg[\s>]/.test(s.trim()) && !/<image|Gradient|<text/i.test(s)), svgs.filter(([, s]) => /<image|Gradient|<text/i.test(s)).map(([f]) => f).join(','));
    const pngs = ['apple-touch-icon', 'icon-192', 'icon-512', 'social-icon-1024'].filter((n) => !fs.existsSync(path.join(__dirname, '..', `assets/brand/${n}.png`)));
    ok('04 Marke: PNG-Icons (Apple-Touch, 192, 512, Social) vorhanden', pngs.length === 0, pngs.join(','));
    const c = await b.newContext({ viewport: { width: 1280, height: 800 } }); const p = await c.newPage(); await p.goto(BASE + '/index.html', { waitUntil: 'networkidle' });
    await p.evaluate(() => window.scrollTo(0, document.body.scrollHeight)); await p.waitForTimeout(600);
    const lg = await p.evaluate(() => [...document.querySelectorAll('img.brand-logo,img.footer-logo')].map((i) => i.complete && i.naturalWidth > 0 && !!i.alt));
    ok('04 Marke: Header- und Footer-Logo laden, mit alt-Text', lg.length === 2 && lg.every(Boolean), JSON.stringify(lg));
    const ic = await p.evaluate(() => ['icon', 'apple-touch-icon'].every((r) => document.querySelector(`link[rel="${r}"]`)));
    ok('08 Favicon + Apple-Touch-Icon verlinkt', ic);
    // Orientierungshilfe: Auswahl wechselt Ergebnis, Pfeiltasten funktionieren, keine Netzwerk-/URL-Änderung
    const before = p.url();
    await p.click('label.opt:has(input[value=ortho])');
    const vis = await p.evaluate(() => [...document.querySelectorAll('.fo')].filter((e) => !e.hidden).map((e) => e.dataset.for));
    ok('06 Orientierungshilfe: zeigt genau das gewählte Ergebnis', vis.length === 1 && vis[0] === 'ortho', vis.join(','));
    await p.focus('input[name=topic][value=ortho]'); await p.keyboard.press('ArrowDown');
    const v2 = await p.evaluate(() => [...document.querySelectorAll('.fo')].filter((e) => !e.hidden).map((e) => e.dataset.for));
    ok('08 Orientierungshilfe: per Pfeiltaste bedienbar, URL unverändert', v2[0] === 'frau' && p.url() === before, v2.join(','));
    // Ohne Buchungsanbieter keine externen Links/Dialog
    const ext = await p.evaluate(() => ({ dlg: !!document.getElementById('extDialog'), ex: document.querySelectorAll('a[data-ext]').length }));
    ok('05 Buchung: ohne BOOKING_URL kein externer Link, kein Dialog (keine Schein-Buchung)', !ext.dlg && ext.ex === 0, JSON.stringify(ext));
    const gr = await p.evaluate(() => [...document.styleSheets].flatMap((s) => [...s.cssRules]).some((r) => /gradient/i.test(r.cssText)));
    ok('03 Keine CSS-Verläufe', !gr);
    await c.close(); }
  // ---- Bilder & Hero-Stichpunkte
  {
    const pg2 = await b.newPage({ viewport: { width: 390, height: 844 } });
    for (const u of ['/index.html', '/leistungen.html']) {
      await pg2.goto(BASE + u); await pg2.evaluate(() => document.querySelectorAll('img[loading=lazy]').forEach((i) => (i.loading = 'eager'))); await pg2.waitForTimeout(1200);
      const r = await pg2.evaluate(() => [...document.querySelectorAll('.shot img')].map((i) => ({ alt: (i.alt || '').length, ok: i.complete && i.naturalWidth > 0, wh: !!(i.width && i.height), cap: !!i.closest('figure').querySelector('figcaption'), ov: document.documentElement.scrollWidth > innerWidth })));
      ok('09 Fotos ' + u + ': geladen, Alt-Text, Maße, Bildunterschrift, kein Overflow', r.length > 0 && r.every((x) => x.ok && x.alt > 20 && x.wh && x.cap && !x.ov), r.length + ' Fotos');
    }
    await pg2.goto(BASE + '/index.html'); await pg2.waitForTimeout(1500);
    const hp = await pg2.evaluate(() => { const l = [...document.querySelectorAll('.hero-points li')]; const h1 = document.querySelector('.hero h1').getBoundingClientRect(); return { n: l.length, below: l[0] && l[0].getBoundingClientRect().top >= h1.bottom - 4, lead: !!document.querySelector('.hero-copy .lead'), cta: document.querySelector('.hero .btn-primary').getBoundingClientRect().bottom < innerHeight }; });
    ok('09 Hero: 4 kurze Stichpunkte direkt unter der Überschrift, kein Fließtext, CTA im ersten Screen', hp.n === 4 && hp.below && !hp.lead && hp.cta, JSON.stringify(hp));
    await pg2.close();
  }
  await b.close();

  const w = Math.max(...res.map((r) => r.name.length));
  res.forEach((r) => console.log(`${r.pass ? 'PASS' : 'FAIL'}  ${r.name.padEnd(w)}  ${r.detail}`));
  const f = res.filter((r) => !r.pass).length; console.log(`\n${res.length - f}/${res.length} bestanden`); process.exit(f ? 1 : 0);
})();
