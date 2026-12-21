// Mailversand ohne Abhängigkeiten. MAIL_MODE=outbox (Entwicklung/Test: JSON-Zeilen in Datei) oder smtp (SMTP_HOST/PORT/USER/PASS/FROM, TLS).
import net from 'node:net'; import tls from 'node:tls'; import { appendFileSync, mkdirSync } from 'node:fs'; import { dirname } from 'node:path';
const clean = (s) => String(s).replace(/[\r\n]+/g, ' ');
function smtpSend(env, { to, subject, text }) {
  return new Promise((resolve, reject) => {
    const port = +(env.SMTP_PORT || 587), secure = env.SMTP_SECURE === '1' || port === 465;
    const from = env.SMTP_FROM; let sock; let buf = ''; let step = 0; let upgraded = false;
    const cmds = [];
    const msg = [`From: ${clean(from)}`, `To: ${clean(to)}`, `Subject: =?UTF-8?B?${Buffer.from(subject).toString('base64')}?=`, 'MIME-Version: 1.0', 'Content-Type: text/plain; charset=UTF-8', 'Content-Transfer-Encoding: base64', '', Buffer.from(text).toString('base64').replace(/(.{76})/g, '$1\r\n')].join('\r\n');
    const plan = () => {
      const c = [`EHLO praxis.local`];
      if (!secure && env.SMTP_STARTTLS !== '0' && !upgraded) c.push('STARTTLS');
      return c;
    };
    const after = () => { const c = []; if (env.SMTP_USER) c.push('AUTH PLAIN ' + Buffer.from(`\0${env.SMTP_USER}\0${env.SMTP_PASS}`).toString('base64')); c.push(`MAIL FROM:<${clean(from)}>`, `RCPT TO:<${clean(to)}>`, 'DATA', msg + '\r\n.', 'QUIT'); return c; };
    const onData = (d) => {
      buf += d.toString();
      while (/\r?\n/.test(buf)) {
        const line = buf.slice(0, buf.search(/\r?\n/)); buf = buf.slice(buf.search(/\r?\n/)).replace(/^\r?\n/, '');
        if (/^\d{3}-/.test(line)) continue; // Mehrzeilige Antwort
        const code = +line.slice(0, 3);
        if (code >= 400) { sock.destroy(); return reject(new Error('SMTP ' + line)); }
        next(code);
      }
    };
    const queue = []; let phase = 'greet';
    const send = (c) => sock.write(c + '\r\n');
    function next(code) {
      if (phase === 'greet') { phase = 'ehlo'; return send('EHLO praxis.local'); }
      if (phase === 'ehlo') {
        if (!secure && env.SMTP_STARTTLS !== '0' && !upgraded) { phase = 'starttls'; return send('STARTTLS'); }
        queue.push(...after()); phase = 'run'; return send(queue.shift());
      }
      if (phase === 'starttls') { sock.removeAllListeners('data'); const t = tls.connect({ socket: sock, servername: env.SMTP_HOST }, () => { upgraded = true; sock = t; sock.on('data', onData); phase = 'ehlo2'; send('EHLO praxis.local'); }); t.on('error', reject); return; }
      if (phase === 'ehlo2') { queue.push(...after()); phase = 'run'; return send(queue.shift()); }
      if (phase === 'run') { if (!queue.length) { sock.end(); return resolve(); } return send(queue.shift()); }
    }
    const conn = () => { sock.on('data', onData); sock.on('error', reject); };
    if (secure) { sock = tls.connect({ host: env.SMTP_HOST, port, servername: env.SMTP_HOST }); } else { sock = net.connect({ host: env.SMTP_HOST, port }); }
    conn(); sock.setTimeout(15000, () => { sock.destroy(); reject(new Error('SMTP timeout')); });
  });
}
export async function sendMail(env, mail) {
  if (!mail.to) return { sent: false, reason: 'no-recipient' };
  if ((env.MAIL_MODE || 'outbox') === 'smtp') { await smtpSend(env, mail); return { sent: true }; }
  const f = env.OUTBOX_FILE || 'data/outbox.jsonl'; mkdirSync(dirname(f), { recursive: true });
  appendFileSync(f, JSON.stringify({ ...mail, at: new Date().toISOString() }) + '\n'); return { sent: true, outbox: true };
}
