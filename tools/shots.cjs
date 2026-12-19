// Screenshots + Layout-Checks (Overflow, Konsolenfehler, defekte Bilder) auf drei Viewports.
const { chromium } = require('playwright');
const out = process.argv[2] || '/tmp/shots';
const base = process.env.BASE || 'http://localhost:8765';
const pages = ['index', 'leistungen', 'praxis', 'karriere', 'kontakt', 'impressum', 'datenschutz', '404'];
const vps = { desktop: [1440, 900], tablet: [820, 1180], mobile: [390, 844] };
(async () => {
  const b = await chromium.launch(); let bad = 0;
  for (const [n, [w, h]] of Object.entries(vps)) {
    const ctx = await b.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 1 });
    for (const p of pages) {
      const pg = await ctx.newPage(); const errs = [];
      pg.on('console', (m) => m.type() === 'error' && errs.push(m.text()));
      pg.on('pageerror', (e) => errs.push(String(e)));
      pg.on('requestfailed', (r) => errs.push('reqfail ' + r.url()));
      await pg.goto(`${base}/${p}.html`, { waitUntil: 'networkidle' });
      await pg.evaluate(() => document.querySelectorAll('[data-draw],.shead').forEach((e) => e.classList.add('in')));
      const m = await pg.evaluate(() => ({ sw: document.documentElement.scrollWidth, cw: document.documentElement.clientWidth }));
      if (m.sw > m.cw) { bad++; console.log(`OVERFLOW ${n} ${p}: ${m.sw}>${m.cw}`); }
      if (errs.length) { bad++; console.log(`ERR ${n} ${p}`, errs); }
      await pg.screenshot({ path: `${out}/_warm.png` });
      await pg.waitForTimeout(2800);
      await pg.screenshot({ path: `${out}/${n}-${p}.png`, fullPage: true });
      await pg.close();
    }
    await ctx.close();
  }
  await b.close(); console.log(bad ? `${bad} problem(s)` : 'layout checks OK');
  process.exit(bad ? 1 : 0);
})();
