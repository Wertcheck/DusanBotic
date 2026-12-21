// API-Tests des Buchungs-Backends (nur Testdaten, Test-Konfiguration, Mock-SMTP). Keine echten Patientendaten.
const net = require('net'); const fs = require('fs'); const os = require('os'); const path = require('path');
let fail = 0; const ok = (n, c, d = '') => { console.log(`${c ? 'PASS' : 'FAIL'}  ${n}  ${d}`); if (!c) fail++; };
(async () => {
  const { createServer } = await import('../server/server.mjs');
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'bk-'));
  // Mock-SMTP
  const mails = []; const smtp = net.createServer((s) => { let data = ''; let inData = false; s.write('220 mock\r\n'); s.on('data', (d) => { data += d; while (true) { if (inData) { const i = data.indexOf('\r\n.\r\n'); if (i < 0) return; mails.push(data.slice(0, i)); data = data.slice(i + 5); inData = false; s.write('250 ok\r\n'); continue; } const j = data.indexOf('\r\n'); if (j < 0) return; const l = data.slice(0, j); data = data.slice(j + 2); if (/^DATA/i.test(l)) { inData = true; s.write('354 go\r\n'); } else if (/^QUIT/i.test(l)) { s.end('221 bye\r\n'); } else s.write('250 ok\r\n'); } }); }).listen(0);
  await new Promise((r) => smtp.once('listening', r));
  const env = { CONFIG_FILE: path.join(__dirname, 'fixtures/test-config.json'), DB_FILE: path.join(tmp, 'b.sqlite'), ADMIN_TOKEN: 'test-admin-token-0123456789', FAKE_NOW: '2030-01-07T08:00:00Z', MAIL_MODE: 'smtp', SMTP_HOST: '127.0.0.1', SMTP_PORT: String(smtp.address().port), SMTP_STARTTLS: '0', SMTP_FROM: 'termin@test.invalid', SITE_URL: 'https://site.test', ALLOW_ORIGIN: 'https://site.test' };
  const srv = createServer(env); await new Promise((r) => srv.listen(0, r)); const base = `http://127.0.0.1:${srv.address().port}`;
  const call = async (m, p, body, h = {}) => { const r = await fetch(base + p, { method: m, headers: { 'content-type': 'application/json', ...h }, body: body ? JSON.stringify(body) : undefined }); let j = {}; try { j = await r.json(); } catch {} return { s: r.status, j, h: r.headers }; };
  const A = { authorization: 'Bearer ' + env.ADMIN_TOKEN };
  const person = (o = {}) => ({ treatment: 'kg', name: 'Test Person', phone: '030 1234567', email: 'test@example.invalid', consent: true, ...o });

  // 1 Konfiguration & Slots
  const cfg = (await call('GET', '/api/config')).j; ok('Config: konfiguriert, 3 Terminarten, Dauer sichtbar', cfg.configured && cfg.treatments.length === 3 && cfg.treatments[0].durationMin === 30);
  const sl = (await call('GET', '/api/slots?treatment=kg&from=2030-01-07&to=2030-01-14')).j.slots;
  ok('Slots: nur in Arbeitszeit (Di 09:00–12:00 lokal; Mo-Pause 10:30–11:00 ausgespart; Sommer-/Winterzeit korrekt)', sl.includes('2030-01-08T08:00:00.000Z') && sl.includes('2030-01-08T10:30:00.000Z') && !sl.includes('2030-01-08T11:00:00.000Z') && sl.includes('2030-01-14T09:00:00.000Z') && !sl.includes('2030-01-14T09:30:00.000Z') && sl.includes('2030-01-14T10:00:00.000Z') && !sl.includes('2030-01-14T11:30:00.000Z') && sl.includes('2030-01-14T12:00:00.000Z'), `n=${sl.length}`);
  const lead = sl.filter((s) => s.startsWith('2030-01-07')); ok('Slots: heute erst ab Jetzt+2h (09:00 UTC=10:00 lokal frühestens)', lead.every((s) => s >= '2030-01-07T10:00:00.000Z'), lead[0]);
  ok('Slots: Wochenende leer', (await call('GET', '/api/slots?treatment=kg&from=2030-01-12&to=2030-01-13')).j.slots.length === 0);
  const hbSl = (await call('GET', '/api/slots?treatment=hb&from=2030-01-08&to=2030-01-08')).j.slots; ok('Hausbesuch mit 45+15 min Puffer: Slot passt nur wenn Dauer in Fenster', hbSl.length > 0 && !hbSl.includes('2030-01-08T10:30:00.000Z'), hbSl.slice(-1)[0]);

  // 2 Buchung
  const slot = '2030-01-08T09:00:00.000Z'; // Di 10:00 lokal (Winterzeit UTC+1)
  const b1 = await call('POST', '/api/book', person({ start: slot }));
  ok('Buchung: 201 mit Referenz + Token', b1.s === 201 && b1.j.booking.id && b1.j.token.length > 20, b1.s);
  ok('Slot danach nicht mehr angeboten', !(await call('GET', '/api/slots?treatment=kg&from=2030-01-08&to=2030-01-08')).j.slots.includes(slot));
  await new Promise((r) => setTimeout(r, 300)); const dec = (m) => Buffer.from(m.split('\r\n\r\n')[1].replace(/\r\n/g, ''), 'base64').toString(); ok('Bestätigungs-E-Mail per SMTP zugestellt: Empfänger, Zeit, Verwaltungslink im Fragment', mails.length === 1 && /RCPT|To: test@example\.invalid/.test(mails[0]) && /Ihr Termin ist gebucht/.test(dec(mails[0])) && /Dienstag, 8\. Januar 2030/.test(dec(mails[0])) && /termin-buchen\.html#manage=/.test(dec(mails[0])), mails.length);
  const d1 = await call('POST', '/api/book', person({ start: slot, name: 'Zweite Person' })); ok('Doppelbuchung desselben Slots: 409', d1.s === 409 && d1.j.code === 'taken');
  // Überlappung durch andere Terminart (60 min ab 09:30 UTC überlappt 09:00–09:30? nein; 08:30 überlappt)
  const ov = await call('POST', '/api/book', person({ treatment: 'lym', start: '2030-01-08T08:30:00.000Z' })); ok('Überlappender Termin anderer Art: 409', ov.s === 409);
  // Parallelität: 8 gleichzeitige Buchungen auf denselben Slot → genau 1 Erfolg
  const par = await Promise.all(Array.from({ length: 8 }, (_, i) => call('POST', '/api/book', person({ start: '2030-01-09T09:00:00.000Z', name: 'Parallel ' + i }))));
  const okN = par.filter((r) => r.s === 201).length; ok('Parallel: 8 gleichzeitige Buchungen → genau 1 erfolgreich', okN === 1 && par.filter((r) => r.s === 409).length === 7, `ok=${okN}`);
  ok('Außerhalb der Arbeitszeit gebucht: abgelehnt', (await call('POST', '/api/book', person({ start: '2030-01-08T04:00:00.000Z' }))).s === 409);
  ok('Vergangenheit/Vorlauf: abgelehnt', (await call('POST', '/api/book', person({ start: '2030-01-07T08:30:00.000Z' }))).s === 409);
  // Validierung
  const v = await call('POST', '/api/book', { treatment: 'kg', start: slot, name: 'x', phone: 'abc', email: 'kaputt', consent: false }); ok('Validierung: Fehler je Feld (name, phone, email, consent)', v.s === 422 && ['name', 'phone', 'email', 'consent'].every((k) => v.j.errors[k]), Object.keys(v.j.errors || {}).join());
  ok('Hausbesuch verlangt Adresse', (await call('POST', '/api/book', person({ treatment: 'hb', start: '2030-01-08T09:00:00.000Z' }))).j.errors?.address);
  ok('Unbekannte Terminart: 400', (await call('POST', '/api/book', person({ treatment: 'xyz', start: slot }))).s === 400);
  ok('Zu großer Body: 413', (await call('POST', '/api/book', { x: 'a'.repeat(20000) })).s === 413);

  // 3 Verwaltung (Praxis)
  ok('Admin ohne Token: 401', (await call('GET', '/api/admin/bookings')).s === 401); ok('Admin mit falschem Token: 401', (await call('GET', '/api/admin/bookings', null, { authorization: 'Bearer falsch' })).s === 401);
  const list = (await call('GET', '/api/admin/bookings?from=2030-01-07T00:00:00Z&to=2030-01-20T00:00:00Z', null, A)).j; ok('Praxiskalender zeigt Buchung (Name, Terminart, Zeit)', list.bookings.some((x) => x.id === b1.j.booking.id && x.name === 'Test Person' && x.treatmentLabel === 'Testbehandlung A' && x.start === slot));
  const blk = await call('POST', '/api/admin/block', { start: '2030-01-10T08:00:00Z', end: '2030-01-10T12:00:00Z', reason: 'Urlaub' }, A); ok('Praxis blockiert Zeitraum (Urlaub)', blk.s === 201);
  ok('Geblockte Zeit wird nicht angeboten und ist nicht buchbar', (await call('GET', '/api/slots?treatment=kg&from=2030-01-10&to=2030-01-10')).j.slots.length === 0 && (await call('POST', '/api/book', person({ start: '2030-01-10T09:00:00.000Z' }))).s === 409);
  await call('POST', '/api/admin/unblock', { id: blk.j.id }, A); ok('Block aufgehoben → wieder buchbar', (await call('GET', '/api/slots?treatment=kg&from=2030-01-10&to=2030-01-10')).j.slots.length > 0);
  const man = await call('POST', '/api/admin/book', { treatment: 'kg', name: 'Telefon Test', phone: '030 1111111', start: '2030-01-11T09:00:00.000Z' }, A); ok('Manuelle Praxisbuchung + Doppelschutz gilt auch dafür', man.s === 201 && (await call('POST', '/api/admin/book', { treatment: 'kg', name: 'X Y', phone: '030 1111111', start: '2030-01-11T09:00:00.000Z' }, A)).s === 409);

  // 4 Patient: ändern / absagen
  const tok = b1.j.token, id = b1.j.booking.id;
  ok('Termin abrufen mit falschem Token: 404', (await call('POST', '/api/booking', { id, token: 'falsch' })).s === 404); ok('Termin abrufen mit Token', (await call('POST', '/api/booking', { id, token: tok })).j.booking.start === slot);
  ok('Ändern auf belegten Slot: 409', (await call('POST', '/api/reschedule', { id, token: tok, start: '2030-01-09T09:00:00.000Z' })).s === 409);
  const rs = await call('POST', '/api/reschedule', { id, token: tok, start: '2030-01-08T10:00:00.000Z' }); ok('Ändern auf freien Slot', rs.s === 200 && rs.j.booking.start === '2030-01-08T10:00:00.000Z'); ok('Alter Slot wieder frei, neuer belegt', (await call('GET', '/api/slots?treatment=kg&from=2030-01-08&to=2030-01-08')).j.slots.includes(slot) && !(await call('GET', '/api/slots?treatment=kg&from=2030-01-08&to=2030-01-08')).j.slots.includes('2030-01-08T10:00:00.000Z'));
  ok('Absage mit falschem Token: 404', (await call('POST', '/api/cancel', { id, token: 'x' })).s === 404);
  const near = await call('POST', '/api/book', person({ start: '2030-01-07T12:00:00.000Z', name: 'Frist Test' })); const nc = await call('POST', '/api/cancel', { id: near.j.booking.id, token: near.j.token }); ok('Absage innerhalb der Stornofrist (<24 h) online abgelehnt, Hinweis auf Telefon', near.s === 201 && nc.s === 409 && nc.j.code === 'too-late' && /030 000 00 000/.test(nc.j.error));
  const cn = await call('POST', '/api/cancel', { id, token: tok }); ok('Absage mit Token', cn.s === 200); ok('Slot nach Absage wieder frei', (await call('GET', '/api/slots?treatment=kg&from=2030-01-08&to=2030-01-08')).j.slots.includes('2030-01-08T10:00:00.000Z'));
  await new Promise((r) => setTimeout(r, 300)); ok('Änderungs- und Absage-Mails versendet', mails.length === 5 && /geändert/.test(dec(mails[2])) && /abgesagt/.test(dec(mails[4])), mails.length);
  ok('Zweite Absage: 409', (await call('POST', '/api/cancel', { id, token: tok })).s === 409);

  // 5 Sicherheit
  const pre = await fetch(base + '/api/config', { headers: { origin: 'https://evil.test' } }); ok('Fremde Origin: 403', pre.status === 403);
  const okc = await fetch(base + '/api/config', { headers: { origin: 'https://site.test' } }); ok('Erlaubte Origin: CORS-Header gesetzt', okc.headers.get('access-control-allow-origin') === 'https://site.test');
  ok('Antworten ohne Cache, nosniff', okc.headers.get('cache-control') === 'no-store' && okc.headers.get('x-content-type-options') === 'nosniff');
  const dbRow = srv.db.prepare('SELECT token_hash FROM bookings WHERE id=?').get(id); ok('Token nur als Hash gespeichert', dbRow.token_hash !== tok && dbRow.token_hash.length === 64);
  const noAdmin = createServer({ ...env, DB_FILE: path.join(tmp, 'c.sqlite'), ADMIN_TOKEN: 'kurz' }); await new Promise((r) => noAdmin.listen(0, r));
  ok('Schwaches/fehlendes ADMIN_TOKEN: Verwaltung gesperrt', (await fetch(`http://127.0.0.1:${noAdmin.address().port}/api/admin/bookings`, { headers: { authorization: 'Bearer kurz' } })).status === 401);
  // Rate-Limit
  let last = 0; for (let i = 0; i < 35; i++) last = (await call('POST', '/api/cancel', { id: 'x', token: 'y' })).s; ok('Rate-Limit für POST greift (429)', last === 429);
  // Nicht konfiguriert
  const empty = createServer({ ...env, CONFIG_FILE: path.join(__dirname, '../server/practice-config.json'), DB_FILE: path.join(tmp, 'd.sqlite') }); await new Promise((r) => empty.listen(0, r)); const eb = `http://127.0.0.1:${empty.address().port}`;
  const ec = await (await fetch(eb + '/api/config')).json(); const es = await (await fetch(eb + '/api/slots?treatment=krankengymnastik&from=2030-01-07&to=2030-01-20')).json();
  ok('Auslieferungs-Konfiguration (ohne Praxisangaben): configured=false, 0 Terminarten, 0 Slots – nichts erfunden', ec.configured === false && ec.treatments.length === 0 && es.slots.length === 0);
  ok('…und Buchung wird abgelehnt', (await fetch(eb + '/api/book', { method: 'POST', body: JSON.stringify(person({ treatment: 'krankengymnastik', start: '2030-01-08T09:00:00.000Z' })) })).status === 400);
  [srv, noAdmin, empty].forEach((s) => s.close()); smtp.close(); process.exit(fail ? 1 : 0);
})();
