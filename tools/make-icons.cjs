// Rastert favicon/App-Icons (PNG) aus den SVG-Quellen in assets/brand. Aufruf: node tools/make-icons.cjs
const { chromium } = require('playwright'); const fs = require('node:fs'); const path = require('node:path');
const d = path.resolve(__dirname, '../assets/brand');
(async () => { const b = await chromium.launch(); const p = await b.newPage();
  for (const [file, svg, size] of [['apple-touch-icon.png', 'icon-tile.svg', 180], ['icon-192.png', 'icon-tile.svg', 192], ['icon-512.png', 'icon-tile.svg', 512], ['social-icon-1024.png', 'icon-tile.svg', 1024]]) {
    await p.setViewportSize({ width: size, height: size });
    await p.setContent(`<body style="margin:0"><div style="width:${size}px;height:${size}px">${fs.readFileSync(path.join(d, svg), 'utf8').replace('<svg ', '<svg width="100%" height="100%" ')}</div></body>`);
    await p.screenshot({ path: path.join(d, file) }); }
  await b.close(); console.log('Icons geschrieben'); })();
