// Buchungs-Backend der Praxis (Node ≥ 22, keine Abhängigkeiten). Start: node server/server.mjs
// Umgebungsvariablen: siehe docs/BACKEND.md. Praxisangaben: server/practice-config.json (CONFIG_FILE).
import http from 'node:http'; import { readFileSync } from 'node:fs'; import { createHash, randomBytes, randomUUID, timingSafeEqual } from 'node:crypto';
import { fileURLToPath } from 'node:url'; import { dirname, join } from 'node:path';
import { openDb, tx } from './lib/db.mjs'; import { configState, treatmentOf, slotsFor, isFree, endWithBuffer } from './lib/availability.mjs';
import { localToUtc, localDateOf, addDays } from './lib/time.mjs'; import { sendMail } from './lib/mail.mjs';
const here = dirname(fileURLToPath(import.meta.url));
const sha = (s) => createHash('sha256').update(s).digest('hex');
const safeEq = (a, b) => { const x = Buffer.from(sha(a)), y = Buffer.from(sha(b)); return timingSafeEqual(x, y); };
const MIN = 60000;

/** Client-IP für das Rate-Limit. Hinter Proxy (TRUST_PROXY=1) zählt der n-te Eintrag von RECHTS in X-Forwarded-For (n = TRUST_PROXY_HOPS, Standard 1),
 *  weil linke Einträge vom Client gefälscht sein können. */
export function clientIp(req, env) {
  if (env.TRUST_PROXY === '1') { const parts = String(req.headers['x-forwarded-for'] || '').split(',').map((x) => x.trim()).filter(Boolean); const hops = Math.max(1, +(env.TRUST_PROXY_HOPS || 1)); const ip = parts[parts.length - hops]; if (ip) return ip; }
  return req.socket.remoteAddress || '';
}
export function createServer(env = process.env) {
  const cfg = JSON.parse(readFileSync(env.CONFIG_FILE || join(here, 'practice-config.json'), 'utf8'));
  const db = openDb(env.DB_FILE || join(here, '../data/bookings.sqlite'));
  const adminHash = env.ADMIN_TOKEN && env.ADMIN_TOKEN.length >= 16 ? env.ADMIN_TOKEN : null; // ohne starkes Token: Verwaltung gesperrt
  const origin = env.ALLOW_ORIGIN || '';
  const now = () => (env.FAKE_NOW ? Date.parse(env.FAKE_NOW) : Date.now());
  const hits = new Map();
  const limited = (ip, key, max, windowMs) => { const k = key + ip, t = now(); const a = (hits.get(k) || []).filter((x) => t - x < windowMs); a.push(t); hits.set(k, a); return a.length > max; };
  const label = (id) => (treatmentOf(cfg, id) || {}).label || id;
  const fmtLocal = (ms) => new Intl.DateTimeFormat('de-DE', { timeZone: cfg.timezone, dateStyle: 'full', timeStyle: 'short' }).format(new Date(ms));
  const log = (...a) => console.log(new Date().toISOString(), ...a); // bewusst ohne personenbezogene Daten

  const json = (res, code, body, extra = {}) => { res.writeHead(code, { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store', 'x-content-type-options': 'nosniff', ...extra }); res.end(JSON.stringify(body)); };
  const readBody = (req) => new Promise((resolve, reject) => { let n = 0; const ch = []; let over = false; req.on('data', (c) => { n += c.length; if (n > 10000) { if (!over) { over = true; reject(Object.assign(new Error('too large'), { code: 413 })); } } else ch.push(c); }); req.on('end', () => { try { resolve(ch.length ? JSON.parse(Buffer.concat(ch).toString()) : {}); } catch { reject(Object.assign(new Error('bad json'), { code: 400 })); } }); });
  const str = (v, max) => (typeof v === 'string' ? v.replace(/[\u0000-\u001f\u007f]/g, ' ').trim().slice(0, max) : '');
  const iso = (s) => { const t = Date.parse(s); return Number.isFinite(t) && /^\d{4}-\d\d-\d\dT/.test(s) ? t : NaN; };

  function validate(b, t) {
    const e = {};
    const name = str(b.name, 80), phone = str(b.phone, 30), email = str(b.email, 120), address = str(b.address, 160);
    if (name.length < 2) e.name = 'Bitte geben Sie Ihren Namen an.';
    if (!/^[+0-9()\/\-\s]{6,30}$/.test(phone) || phone.replace(/\D/g, '').length < 6) e.phone = 'Bitte geben Sie eine gültige Telefonnummer an.';
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) e.email = 'Bitte geben Sie eine gültige E-Mail-Adresse an (für die Bestätigung).';
    if (t && t.home && address.length < 6) e.address = 'Für einen Hausbesuch benötigen wir die Adresse.';
    if (b.consent !== true) e.consent = 'Bitte stimmen Sie der Datenverarbeitung zu.';
    return { e, v: { name, phone, email, address: t && t.home ? address : null } };
  }
  const publicView = (r) => ({ id: r.id, treatment: r.treatment, treatmentLabel: label(r.treatment), start: new Date(r.start_ms).toISOString(), end: new Date(r.end_ms).toISOString(), status: r.status });
  const mailBody = (kind, r, token) => {
    const url = env.SITE_URL ? `${env.SITE_URL.replace(/\/$/, '')}/termin-buchen.html#manage=${r.id}.${token}` : null;
    const head = { booked: 'Ihr Termin ist gebucht.', cancelled: 'Ihr Termin wurde abgesagt.', changed: 'Ihr Termin wurde geändert.' }[kind];
    return [`Guten Tag ${r.name},`, '', head, '', `Behandlung: ${label(r.treatment)}`, `Zeit: ${fmtLocal(r.start_ms)}`, r.address ? `Hausbesuch bei: ${r.address}` : `Ort: ${cfg.contact?.address || 'Praxis'}`, '', kind !== 'cancelled' && url ? `Termin ändern oder absagen: ${url}` : '', kind !== 'cancelled' ? 'Bitte bringen Sie Ihre ärztliche Verordnung mit, falls vorhanden.' : '', '', `Fragen? Telefon ${cfg.contact?.phone || ''}`, 'Diese Nachricht enthält keine Gesundheitsangaben.'].filter((x, i, a) => !(x === '' && a[i - 1] === '')).join('\n');
  };
  const notify = (kind, r, token) => sendMail(env, { to: r.email, subject: { booked: 'Terminbestätigung', cancelled: 'Terminabsage', changed: 'Terminänderung' }[kind] + ' – ' + (cfg.contact?.name || 'Praxis'), text: mailBody(kind, r, token) }).catch((e) => log('mail-fehler', e.message));

  function purge() { const cut = now() - (cfg.retentionDays || 90) * 86400000; db.prepare('DELETE FROM bookings WHERE end_ms < ?').run(cut); db.prepare('DELETE FROM blocks WHERE end_ms < ?').run(cut); }
  purge(); const timer = setInterval(purge, 6 * 3600000); timer.unref();

  function rowByToken(id, token) {
    const r = db.prepare('SELECT * FROM bookings WHERE id = ?').get(String(id || ''));
    if (!r || typeof token !== 'string' || !token || !safeEq(sha(token), r.token_hash)) return null; return r;
  }
  function checkWindow(t, startMs, adminOverride) {
    if (!Number.isFinite(startMs)) return 'Ungültiger Zeitpunkt.';
    if (!adminOverride) {
      if (startMs < now() + (cfg.minLeadHours || 0) * 3600000) return 'Dieser Zeitpunkt ist nicht mehr buchbar.';
      if (startMs > now() + (cfg.maxDaysAhead || 28) * 86400000) return 'Dieser Zeitpunkt liegt zu weit in der Zukunft.';
    }
    return null;
  }
  // Prüft, ob start ein vom System erzeugter Slot ist (verhindert Buchung außerhalb der Arbeitszeiten)
  function isOfferedSlot(t, startMs, excludeId) {
    const d = localDateOf(startMs, cfg.timezone);
    return slotsFor(db, cfg, t.id, d, d, now(), excludeId).includes(new Date(startMs).toISOString());
  }

  const routes = {
    'GET /api/config': () => { const st = configState(cfg); return [200, { configured: st.configured, timezone: cfg.timezone, maxDaysAhead: cfg.maxDaysAhead || 28, cancelUntilHours: cfg.cancelUntilHours ?? null, contact: { phone: cfg.contact?.phone || '' }, treatments: cfg.treatments.filter((t) => t.enabled !== false && st.bookable.includes(t.id)).map((t) => ({ id: t.id, label: t.label, durationMin: t.durationMin, home: !!t.home, hint: t.hint || '' })) }]; },
    'GET /api/slots': (req, res, url) => {
      const t = treatmentOf(cfg, url.searchParams.get('treatment')); if (!t) return [400, { error: 'Unbekannte Terminart.' }];
      const from = url.searchParams.get('from') || localDateOf(now(), cfg.timezone); const to = url.searchParams.get('to') || addDays(from, 14);
      if (!/^\d{4}-\d\d-\d\d$/.test(from) || !/^\d{4}-\d\d-\d\d$/.test(to) || to < from || Date.parse(to) - Date.parse(from) > 62 * 86400000) return [400, { error: 'Ungültiger Zeitraum.' }];
      return [200, { slots: slotsFor(db, cfg, t.id, from, to, now()) }];
    },
    'POST /api/book': async (req) => {
      const b = await readBody(req); const t = treatmentOf(cfg, str(b.treatment, 40));
      if (!t || !configState(cfg).bookable.includes(t.id)) return [400, { error: 'Unbekannte Terminart.' }];
      const { e, v } = validate(b, t); if (Object.keys(e).length) return [422, { errors: e }];
      const startMs = iso(str(b.start, 40)); const w = checkWindow(t, startMs); if (w) return [409, { error: w, code: 'unavailable' }];
      const id = randomUUID(); const token = randomBytes(24).toString('base64url');
      const ok = tx(db, () => {
        if (!isOfferedSlot(t, startMs) || !isFree(db, cfg, startMs, endWithBuffer(t, startMs))) return false;
        db.prepare('INSERT INTO bookings(id,treatment,start_ms,end_ms,name,phone,email,address,token_hash,created_ms) VALUES(?,?,?,?,?,?,?,?,?,?)').run(id, t.id, startMs, endWithBuffer(t, startMs), v.name, v.phone, v.email, v.address, sha(token), now()); return true;
      });
      if (!ok) return [409, { error: 'Dieser Termin ist leider nicht mehr frei. Bitte wählen Sie einen anderen.', code: 'taken' }];
      const row = db.prepare('SELECT * FROM bookings WHERE id=?').get(id); log('buchung', id, t.id);
      await notify('booked', row, token);
      return [201, { booking: publicView(row), token, emailSent: true }];
    },
    'POST /api/booking': async (req) => { const b = await readBody(req); const r = rowByToken(b.id, b.token); if (!r) return [404, { error: 'Termin nicht gefunden.' }]; return [200, { booking: publicView(r), cancelUntilHours: cfg.cancelUntilHours ?? null }]; },
    'POST /api/cancel': async (req) => {
      const b = await readBody(req); const r = rowByToken(b.id, b.token); if (!r) return [404, { error: 'Termin nicht gefunden.' }];
      if (r.status !== 'booked') return [409, { error: 'Der Termin ist bereits abgesagt.' }];
      if (cfg.cancelUntilHours != null && r.start_ms - now() < cfg.cancelUntilHours * 3600000) return [409, { error: `Online-Absage ist bis ${cfg.cancelUntilHours} Stunden vor dem Termin möglich. Bitte rufen Sie uns an: ${cfg.contact?.phone || ''}`, code: 'too-late' }];
      db.prepare("UPDATE bookings SET status='cancelled', cancelled_ms=? WHERE id=?").run(now(), r.id); log('absage', r.id); await notify('cancelled', r); return [200, { ok: true }];
    },
    'POST /api/reschedule': async (req) => {
      const b = await readBody(req); const r = rowByToken(b.id, b.token); if (!r || r.status !== 'booked') return [404, { error: 'Termin nicht gefunden.' }];
      if (cfg.cancelUntilHours != null && r.start_ms - now() < cfg.cancelUntilHours * 3600000) return [409, { error: `Änderung online bis ${cfg.cancelUntilHours} Stunden vor dem Termin möglich. Bitte rufen Sie uns an: ${cfg.contact?.phone || ''}`, code: 'too-late' }];
      const t = treatmentOf(cfg, r.treatment); const startMs = iso(str(b.start, 40)); const w = checkWindow(t, startMs); if (w) return [409, { error: w, code: 'unavailable' }];
      const ok = tx(db, () => { if (!isOfferedSlot(t, startMs, r.id) || !isFree(db, cfg, startMs, endWithBuffer(t, startMs), r.id)) return false; db.prepare('UPDATE bookings SET start_ms=?, end_ms=? WHERE id=?').run(startMs, endWithBuffer(t, startMs), r.id); return true; });
      if (!ok) return [409, { error: 'Dieser Termin ist leider nicht mehr frei.', code: 'taken' }];
      const row = db.prepare('SELECT * FROM bookings WHERE id=?').get(r.id); await notify('changed', row, b.token); return [200, { booking: publicView(row) }];
    },
  };
  const admin = {
    'GET /api/admin/bookings': (req, res, url) => { const from = Date.parse(url.searchParams.get('from') || '') || now() - 86400000; const to = Date.parse(url.searchParams.get('to') || '') || from + 62 * 86400000; return [200, { bookings: db.prepare("SELECT id,treatment,start_ms,end_ms,name,phone,email,address,status,source FROM bookings WHERE end_ms > ? AND start_ms < ? ORDER BY start_ms").all(from, to).map((r) => ({ ...r, treatmentLabel: label(r.treatment), start: new Date(r.start_ms).toISOString(), end: new Date(r.end_ms).toISOString() })), blocks: db.prepare('SELECT * FROM blocks WHERE end_ms > ? AND start_ms < ? ORDER BY start_ms').all(from, to).map((k) => ({ id: k.id, reason: k.reason, start: new Date(k.start_ms).toISOString(), end: new Date(k.end_ms).toISOString() })) }]; },
    'POST /api/admin/cancel': async (req) => { const b = await readBody(req); const r = db.prepare('SELECT * FROM bookings WHERE id=?').get(String(b.id || '')); if (!r) return [404, { error: 'nicht gefunden' }]; db.prepare("UPDATE bookings SET status='cancelled', cancelled_ms=? WHERE id=?").run(now(), r.id); await notify('cancelled', r); return [200, { ok: true }]; },
    'POST /api/admin/block': async (req) => { const b = await readBody(req); const s = iso(str(b.start, 40)), e = iso(str(b.end, 40)); if (!(s < e)) return [400, { error: 'Ungültiger Zeitraum.' }]; const id = randomUUID(); db.prepare('INSERT INTO blocks(id,start_ms,end_ms,reason,created_ms) VALUES(?,?,?,?,?)').run(id, s, e, str(b.reason, 80), now()); return [201, { id }]; },
    'POST /api/admin/unblock': async (req) => { const b = await readBody(req); db.prepare('DELETE FROM blocks WHERE id=?').run(String(b.id || '')); return [200, { ok: true }]; },
    'POST /api/admin/book': async (req) => { // manuelle Buchung durch die Praxis (z. B. Telefontermin)
      const b = await readBody(req); const t = treatmentOf(cfg, str(b.treatment, 40)); if (!t) return [400, { error: 'Unbekannte Terminart.' }];
      const name = str(b.name, 80); const phone = str(b.phone, 30); const startMs = iso(str(b.start, 40)); if (name.length < 2 || !Number.isFinite(startMs)) return [422, { error: 'Name und Zeit erforderlich.' }];
      const id = randomUUID(); const token = randomBytes(24).toString('base64url');
      const ok = tx(db, () => { if (!isFree(db, cfg, startMs, endWithBuffer(t, startMs))) return false; db.prepare("INSERT INTO bookings(id,treatment,start_ms,end_ms,name,phone,email,address,token_hash,source,created_ms) VALUES(?,?,?,?,?,?,?,?,?,'praxis',?)").run(id, t.id, startMs, endWithBuffer(t, startMs), name, phone, str(b.email, 120) || null, null, sha(token), now()); return true; });
      return ok ? [201, { id }] : [409, { error: 'Zeitraum belegt.' }];
    },
  };

  const server = http.createServer(async (req, res) => {
    const url = new URL(req.url, 'http://x'); const ip = clientIp(req, env);
    const cors = origin && req.headers.origin === origin ? { 'access-control-allow-origin': origin, vary: 'Origin', 'access-control-allow-headers': 'content-type, authorization', 'access-control-allow-methods': 'GET, POST, OPTIONS' } : {};
    if (req.method === 'OPTIONS') { res.writeHead(204, cors); return res.end(); }
    if (origin && req.headers.origin && req.headers.origin !== origin) return json(res, 403, { error: 'Origin nicht erlaubt.' });
    try {
      if (url.pathname === '/api/health') return json(res, 200, { ok: true }, cors);
      const key = `${req.method} ${url.pathname}`;
      const isAdmin = key in admin; const h = isAdmin ? admin[key] : routes[key];
      if (!h) return json(res, 404, { error: 'Nicht gefunden.' }, cors);
      if (isAdmin) {
        if (limited(ip, 'adm', 60, 60000)) return json(res, 429, { error: 'Zu viele Anfragen.' }, cors);
        const m = /^Bearer (.+)$/.exec(req.headers.authorization || '');
        if (!adminHash || !m || !safeEq(m[1], adminHash)) return json(res, 401, { error: 'Nicht autorisiert.' }, cors);
      } else if (req.method === 'POST' ? limited(ip, 'post', 30, 3600000) : limited(ip, 'get', 240, 60000)) return json(res, 429, { error: 'Zu viele Anfragen. Bitte versuchen Sie es später erneut.' }, cors);
      const [code, body] = await h(req, res, url); return json(res, code, body, cors);
    } catch (e) { if (e.code === 413 || e.code === 400) return json(res, e.code, { error: 'Ungültige Anfrage.' }, cors); log('fehler', e.message); return json(res, 500, { error: 'Interner Fehler.' }, cors); }
  });
  server.db = db; return server;
}
if (import.meta.url === `file://${process.argv[1]}`) {
  const s = createServer(); const port = +(process.env.PORT || 8787);
  const host = process.env.HOST || (process.env.PORT ? '0.0.0.0' : '127.0.0.1'); // Plattformen (Render u. a.) setzen PORT und erwarten Bindung an 0.0.0.0
  s.listen(port, host, () => console.log(`Buchungs-Backend läuft auf Port ${port}`));
  const stop = () => { s.close(() => { try { s.db.close(); } catch {} process.exit(0); }); setTimeout(() => process.exit(0), 8000).unref(); };
  process.on('SIGTERM', stop); process.on('SIGINT', stop);
}
