// Deployment-Tests: Migrationen, Backup, Proxy-IP, Prozessstart/Health/SIGTERM, Konfigurationsdokumentation, keine Geheimnisse. Nur Testdaten.
const fs = require('fs'); const os = require('os'); const path = require('path'); const { spawn, execFileSync } = require('child_process');
const ROOT = path.join(__dirname, '..'); let fail = 0; const ok = (n, c, d = '') => { console.log(`${c ? 'PASS' : 'FAIL'}  ${n}  ${d}`); if (!c) fail++; };
(async () => {
  const { openDb, migrationFiles } = await import('../server/lib/db.mjs'); const { clientIp } = await import('../server/server.mjs');
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'dp-')); const latest = Math.max(...migrationFiles().map((m) => m.version));
  // Migrationen
  const d1 = openDb(path.join(tmp, 'a.sqlite'));
  ok('Migration: frische DB → neueste Schema-Version', d1.prepare('PRAGMA user_version').get().user_version === latest, 'v' + latest);
  const tabs = d1.prepare("SELECT name FROM sqlite_master WHERE type='table'").all().map((r) => r.name);
  ok('Schema: Tabellen bookings + blocks + Indizes', tabs.includes('bookings') && tabs.includes('blocks') && d1.prepare("SELECT count(*) c FROM sqlite_master WHERE type='index' AND name LIKE 'ix_%'").get().c === 2);
  d1.prepare("INSERT INTO bookings(id,treatment,start_ms,end_ms,name,phone,token_hash,created_ms) VALUES('x','t',1,2,'Test','123456','h',0)").run(); d1.close();
  const d1b = openDb(path.join(tmp, 'a.sqlite')); ok('Migration idempotent: Daten bleiben bei erneutem Start erhalten', d1b.prepare('SELECT count(*) c FROM bookings').get().c === 1); d1b.close();
  const { DatabaseSync } = require('node:sqlite'); const old = new DatabaseSync(path.join(tmp, 'old.sqlite'));
  old.exec("CREATE TABLE bookings(id TEXT PRIMARY KEY, treatment TEXT NOT NULL, start_ms INTEGER NOT NULL, end_ms INTEGER NOT NULL, name TEXT NOT NULL, phone TEXT NOT NULL, email TEXT, address TEXT, token_hash TEXT NOT NULL, status TEXT NOT NULL DEFAULT 'booked', source TEXT NOT NULL DEFAULT 'web', created_ms INTEGER NOT NULL, cancelled_ms INTEGER); INSERT INTO bookings(id,treatment,start_ms,end_ms,name,phone,token_hash,created_ms) VALUES('o','t',1,2,'Alt','123456','h',0)"); old.close();
  const d2 = openDb(path.join(tmp, 'old.sqlite')); ok('Migration: bestehende DB ohne Versionsnummer wird ohne Datenverlust übernommen', d2.prepare('SELECT count(*) c FROM bookings').get().c === 1 && d2.prepare('PRAGMA user_version').get().user_version === latest); d2.close();
  // Proxy-IP
  const rq = (xff, ra = '10.0.0.1') => ({ headers: xff ? { 'x-forwarded-for': xff } : {}, socket: { remoteAddress: ra } });
  ok('Proxy: ohne TRUST_PROXY wird X-Forwarded-For ignoriert (nicht fälschbar)', clientIp(rq('6.6.6.6'), {}) === '10.0.0.1');
  ok('Proxy: 1 Hop → rechter Eintrag (gefälschte linke Einträge zählen nicht)', clientIp(rq('6.6.6.6, 203.0.113.9'), { TRUST_PROXY: '1' }) === '203.0.113.9');
  ok('Proxy: 2 Hops → zweiter von rechts', clientIp(rq('6.6.6.6, 203.0.113.9, 172.16.0.1'), { TRUST_PROXY: '1', TRUST_PROXY_HOPS: '2' }) === '203.0.113.9');
  ok('Proxy: fehlender Header → Socket-Adresse', clientIp(rq(''), { TRUST_PROXY: '1' }) === '10.0.0.1');
  // Backup
  const bdir = path.join(tmp, 'bk'); execFileSync('node', ['--disable-warning=ExperimentalWarning', path.join(ROOT, 'server/backup.mjs'), bdir], { env: { ...process.env, DB_FILE: path.join(tmp, 'a.sqlite') } });
  const files = fs.readdirSync(bdir); const bd = new DatabaseSync(path.join(bdir, files[0]));
  ok('Backup: konsistente, lesbare Kopie mit Daten und Schema-Version', files.length === 1 && bd.prepare('SELECT count(*) c FROM bookings').get().c === 1 && bd.prepare('PRAGMA user_version').get().user_version === latest); bd.close();
  // Prozessstart wie im Container (Umgebungsvariablen), Health, saubere Beendigung
  const port = 20000 + Math.floor(Math.random() * 20000);
  const child = spawn('node', ['--disable-warning=ExperimentalWarning', path.join(ROOT, 'server/server.mjs')], { cwd: tmp, env: { PATH: process.env.PATH, NODE_ENV: 'production', HOST: '127.0.0.1', PORT: String(port), DB_FILE: path.join(tmp, 'data/p.sqlite'), ADMIN_TOKEN: 'prozess-test-token-0123456789', ALLOW_ORIGIN: 'https://site.test', TRUST_PROXY: '1' } });
  let up = false; for (let i = 0; i < 40 && !up; i++) { try { up = (await fetch(`http://127.0.0.1:${port}/api/health`)).ok; } catch { await new Promise((r) => setTimeout(r, 150)); } }
  ok('Prozess: Start mit Produktions-Umgebung, /api/health = 200, DB-Verzeichnis automatisch angelegt', up && fs.existsSync(path.join(tmp, 'data/p.sqlite')));
  const cfgJ = await (await fetch(`http://127.0.0.1:${port}/api/config`, { headers: { origin: 'https://site.test' } })).json();
  ok('Prozess: ausgelieferte Praxis-Konfiguration ohne Zeiten → keine erfundenen Termine', cfgJ.configured === false);
  const fo = await fetch(`http://127.0.0.1:${port}/api/config`, { headers: { origin: 'https://evil.test' } }); ok('CORS: fremde Origin wird abgelehnt (403)', fo.status === 403);
  const code = await new Promise((res) => { child.on('exit', (c) => res(c)); child.kill('SIGTERM'); setTimeout(() => res('timeout'), 6000); });
  ok('Prozess: SIGTERM beendet sauber (Exit 0)', code === 0, String(code));
  // Konfigurationsdoku
  const ex = fs.readFileSync(path.join(ROOT, '.env.example'), 'utf8'); const src = ['server/server.mjs', 'server/lib/mail.mjs', 'server/backup.mjs', 'build.mjs'].map((f) => fs.readFileSync(path.join(ROOT, f), 'utf8')).join('\n');
  const used = [...new Set([...src.matchAll(/(?:process\.env|env)\.([A-Z][A-Z0-9_]+)/g)].map((m) => m[1]))].filter((v) => v !== 'FAKE_NOW');
  const miss = used.filter((v) => !new RegExp('^#?\\s*' + v + '=', 'm').test(ex)); ok('.env.example dokumentiert alle verwendeten Umgebungsvariablen', miss.length === 0, miss.join(',') || used.length + ' Variablen');
  const sec = ['ADMIN_TOKEN', 'SMTP_USER', 'SMTP_PASS', 'BOOKING_AVV_CONFIRMED'].every((k) => new RegExp('^' + k + '=\\s*$', 'm').test(ex)); ok('.env.example enthält keine echten Zugangsdaten (Geheimnisfelder leer)', sec);
  const rend = fs.readFileSync(path.join(ROOT, 'render.yaml'), 'utf8'); ok('render.yaml: keine Geheimnisse, ADMIN_TOKEN generiert, SMTP_PASS nur sync:false', /ADMIN_TOKEN\n\s+generateValue: true/.test(rend) && /SMTP_PASS\n\s+sync: false/.test(rend) && !/(?:password|secret)\s*:\s*\S{8,}/i.test(rend));
  ok('Dockerfile: keine ENV mit Zugangsdaten', !/ENV[^\n]*(TOKEN|PASS|SECRET)/i.test(fs.readFileSync(path.join(ROOT, 'server/Dockerfile'), 'utf8')));
  console.log(fail ? `\n${fail} Test(s) fehlgeschlagen` : '\nAlle Deployment-Tests bestanden'); process.exit(fail ? 1 : 0);
})();
