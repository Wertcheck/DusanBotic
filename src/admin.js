// Praxis-Verwaltung (Frontend). Token wird nur im Arbeitsspeicher gehalten (kein Speichern im Browser).
(function () {
  'use strict'; var root = document.getElementById('adminApp'); if (!root) return;
  var API = root.getAttribute('data-api').replace(/\/$/, ''); var token = '';
  function h(s) { return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); }
  function api(m, p, b) { return fetch(API + p, { method: m, headers: { 'content-type': 'application/json', authorization: 'Bearer ' + token }, body: b ? JSON.stringify(b) : undefined }).then(function (r) { return r.json().catch(function () { return {}; }).then(function (j) { return { s: r.status, j: j }; }); }); }
  var f = new Intl.DateTimeFormat('de-DE', { timeZone: 'Europe/Berlin', weekday: 'short', day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' });
  function login(msg) {
    root.innerHTML = '<form id="lf" class="form" novalidate><h2>Anmeldung</h2>' + (msg ? '<p class="notice" role="alert">' + h(msg) + '</p>' : '') + '<div class="field"><label for="tk">Zugangs-Token</label><input id="tk" type="password" autocomplete="off" required></div><button class="btn btn-primary" type="submit">Anmelden</button></form>';
    document.getElementById('lf').onsubmit = function (e) { e.preventDefault(); token = document.getElementById('tk').value; load(); };
  }
  function load() {
    api('GET', '/api/admin/bookings').then(function (r) {
      if (r.s === 401) return login('Token ungültig.'); if (r.s !== 200) return login('Fehler beim Laden.');
      var rows = r.j.bookings.map(function (b) { return '<tr class="' + (b.status !== 'booked' ? 'x' : '') + '"><td>' + h(f.format(new Date(b.start))) + '</td><td>' + h(b.treatmentLabel) + '</td><td>' + h(b.name) + '<br><small>' + h(b.phone) + (b.email ? ' · ' + h(b.email) : '') + (b.address ? '<br>' + h(b.address) : '') + '</small></td><td>' + (b.status === 'booked' ? 'gebucht' : 'abgesagt') + (b.source === 'praxis' ? ' (Praxis)' : '') + '</td><td>' + (b.status === 'booked' ? '<button class="btn btn-line" data-c="' + h(b.id) + '" type="button">Stornieren</button>' : '') + '</td></tr>'; }).join('');
      var blocks = r.j.blocks.map(function (k) { return '<li>' + h(f.format(new Date(k.start))) + ' – ' + h(f.format(new Date(k.end))) + ' · ' + h(k.reason) + ' <button class="btn btn-line" data-u="' + h(k.id) + '" type="button">Aufheben</button></li>'; }).join('');
      root.innerHTML = '<h2>Kalender</h2><div class="table-wrap"><table class="admin-table"><thead><tr><th>Zeit</th><th>Terminart</th><th>Patient</th><th>Status</th><th></th></tr></thead><tbody>' + (rows || '<tr><td colspan="5">Keine Buchungen im Zeitraum.</td></tr>') + '</tbody></table></div><h2>Urlaub / Sperrzeiten</h2><ul class="admin-blocks">' + blocks + '</ul><form id="bk" class="form" novalidate><div class="row-2"><div class="field"><label for="bs">Von</label><input id="bs" type="datetime-local" required></div><div class="field"><label for="be">Bis</label><input id="be" type="datetime-local" required></div></div><div class="field"><label for="br">Grund (intern)</label><input id="br" type="text"></div><button class="btn btn-primary" type="submit">Zeitraum sperren</button></form>';
      root.querySelectorAll('[data-c]').forEach(function (b) { b.onclick = function () { if (confirm('Termin wirklich stornieren? Der Patient wird per E-Mail informiert.')) api('POST', '/api/admin/cancel', { id: b.getAttribute('data-c') }).then(load); }; });
      root.querySelectorAll('[data-u]').forEach(function (b) { b.onclick = function () { api('POST', '/api/admin/unblock', { id: b.getAttribute('data-u') }).then(load); }; });
      document.getElementById('bk').onsubmit = function (e) { e.preventDefault(); var s = document.getElementById('bs').value, en = document.getElementById('be').value; if (!s || !en) return; api('POST', '/api/admin/block', { start: new Date(s).toISOString(), end: new Date(en).toISOString(), reason: document.getElementById('br').value }).then(load); };
    }).catch(function () { login('Keine Verbindung.'); });
  }
  login();
})();
