// Erzeugt assets/og-image.jpg (1200x630) aus Markenfarben und Schrift. Nutzung: node tools/make-og.cjs
const { chromium } = require('playwright');
const { pathToFileURL } = require('node:url');
const { resolve } = require('node:path');
const root = resolve(__dirname, '..');
const html = `<html><head><style>
@font-face{font-family:IS;src:url('${pathToFileURL(root + '/assets/fonts/instrument-serif-latin-400-normal.woff2')}')}
@font-face{font-family:MR;src:url('${pathToFileURL(root + '/assets/fonts/manrope-latin-wght-normal.woff2')}');font-weight:200 800}
body{margin:0;width:1200px;height:630px;background:#0b2f31;color:#fff;font-family:MR;position:relative;overflow:hidden}
.c{position:absolute;border:2px solid rgba(207,224,216,.18);border-radius:50%}
h1{font-family:IS;font-weight:400;font-size:104px;line-height:1;margin:0 0 24px}
h1 i{color:#f0b494}
p{font-size:34px;margin:0;color:#c3d6d1;max-width:900px;line-height:1.35}
.b{position:absolute;left:84px;top:190px}
.t{position:absolute;left:84px;top:70px;font-weight:800;letter-spacing:.2em;text-transform:uppercase;font-size:22px;color:#a9cfc2}
.f{position:absolute;left:84px;bottom:64px;font-size:28px;font-weight:700}
</style></head><body>
<div class="c" style="width:700px;height:700px;right:-160px;top:-40px"></div><div class="c" style="width:480px;height:480px;right:-50px;top:70px"></div><div class="c" style="width:260px;height:260px;right:60px;top:180px"></div>
<img src="${pathToFileURL(root + '/assets/brand/logo-horizontal-dark.svg')}" style="position:absolute;left:84px;top:56px;height:84px">
<div class="b"><h1>Bewegung,<br>die <i>wieder</i> trägt.</h1><p>Seit mehr als 15 Jahren · Hausbesuche in ganz Berlin</p></div>
<div class="f">030 219 11 777 · Markstraße 14, 13409 Berlin</div>
</body></html>`;
(async () => {
const b = await chromium.launch();
const p = await b.newPage({ viewport: { width: 1200, height: 630 } });
const tmp = require('node:os').tmpdir() + '/og-src.html'; require('node:fs').writeFileSync(tmp, html); await p.goto(pathToFileURL(tmp).href); await p.evaluate(() => document.fonts.ready);
await p.screenshot({ path: root + '/assets/og-image.jpg', type: 'jpeg', quality: 86 });
await b.close();
})();
