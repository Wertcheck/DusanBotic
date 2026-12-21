// Online-Terminbuchung (Frontend). Spricht ausschließlich mit dem eigenen Buchungs-Backend (data-api). Kein Tracking, kein Speichern im Browser.
(function () {
  'use strict';
  var root = document.getElementById('bookApp'); if (!root) return;
  var API = root.getAttribute('data-api').replace(/\/$/, ''), PHONE = root.getAttribute('data-phone');
  var steps = document.querySelectorAll('#bookSteps li');
  var S = { cfg: null, treatment: null, slots: {}, day: null, start: null, manage: null };
  var TZ = 'Europe/Berlin';

  function h(s) { return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); }
  function api(method, path, body) {
    return fetch(API + path, { method: method, headers: { 'content-type': 'application/json' }, body: body ? JSON.stringify(body) : undefined })
      .then(function (r) { return r.json().catch(function () { return {}; }).then(function (j) { return { s: r.status, j: j }; }); });
  }
  function fmt(opts) { return new Intl.DateTimeFormat('de-DE', Object.assign({ timeZone: TZ }, opts)); }
  var fDay = fmt({ weekday: 'short', day: 'numeric', month: 'short' }), fLong = fmt({ weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }), fTime = fmt({ hour: '2-digit', minute: '2-digit' }), fKey = new Intl.DateTimeFormat('en-CA', { timeZone: TZ });
  function setStep(n) { steps.forEach(function (li) { var on = +li.getAttribute('data-s') === n; li.classList.toggle('on', on); if (on) li.setAttribute('aria-current', 'step'); else li.removeAttribute('aria-current'); }); }
  function view(html, focusSel) { root.innerHTML = html; var t = root.querySelector(focusSel || 'h2'); if (t) { t.setAttribute('tabindex', '-1'); t.focus({ preventScroll: false }); } }
  function offline() { view('<div class="book-msg" role="alert"><h2>Die Buchung ist gerade nicht erreichbar.</h2><p>Bitte versuchen Sie es später erneut oder rufen Sie uns an: <a href="tel:' + h(PHONE.replace(/\s/g, '')) + '">' + h(PHONE) + '</a>.</p><p><button class="btn btn-line" type="button" id="retry">Erneut versuchen</button></p></div>'); document.getElementById('retry').onclick = init; }

  function pickTreatment() {
    setStep(1);
    if (!S.cfg.configured || !S.cfg.treatments.length) return view('<div class="book-msg"><h2>Online-Termine sind derzeit nicht verfügbar.</h2><p>Bitte rufen Sie uns an: <a href="tel:' + h(PHONE.replace(/\s/g, '')) + '">' + h(PHONE) + '</a>.</p></div>');
    var html = '<fieldset class="book-fs"><legend><h2>Welche Behandlung möchten Sie buchen?</h2></legend><div class="bk-opts">';
    S.cfg.treatments.forEach(function (t) { html += '<label class="bk-opt"><input type="radio" name="treatment" value="' + h(t.id) + '"><span><b>' + h(t.label) + '</b><small>' + h(t.durationMin) + ' Min.' + (t.hint ? ' · ' + h(t.hint) : '') + '</small></span></label>'; });
    view(html + '</div></fieldset><p class="bk-hint">Bitte halten Sie Ihre ärztliche Verordnung bereit, falls vorhanden.</p>');
    root.querySelectorAll('input[name=treatment]').forEach(function (r) { r.addEventListener('change', function () { S.treatment = S.cfg.treatments.filter(function (t) { return t.id === r.value; })[0]; loadSlots(); }); });
  }
  function today() { return fKey.format(new Date()); }
  function plus(d, n) { var x = new Date(d + 'T12:00:00Z'); x.setUTCDate(x.getUTCDate() + n); return x.toISOString().slice(0, 10); }
  function loadSlots() {
    setStep(2); view('<p class="bk-hint" role="status">Freie Termine werden geladen …</p>', 'p');
    var from = today(), to = plus(from, Math.min(S.cfg.maxDaysAhead || 28, 60));
    api('GET', '/api/slots?treatment=' + encodeURIComponent(S.treatment.id) + '&from=' + from + '&to=' + to).then(function (r) {
      if (r.s !== 200) return offline();
      S.slots = {}; r.j.slots.forEach(function (iso) { var k = fKey.format(new Date(iso)); (S.slots[k] = S.slots[k] || []).push(iso); });
      S.range = { from: from, to: to }; S.day = null; var ds = Object.keys(S.slots).sort(); S.month = (ds[0] || from).slice(0, 7); pickDay();
    }).catch(offline);
  }
  var MONTHS = ['Januar', 'Februar', 'März', 'April', 'Mai', 'Juni', 'Juli', 'August', 'September', 'Oktober', 'November', 'Dezember'];
  function pickDay() {
    var back = '<button class="bk-link" type="button" id="back1">← Andere Behandlung</button>';
    if (!Object.keys(S.slots).length) { view('<div class="book-msg"><h2>Aktuell keine freien Termine</h2><p>Für „' + h(S.treatment.label) + '“ sind in den nächsten Wochen keine freien Zeiten verfügbar. Bitte rufen Sie uns an: <a href="tel:' + h(PHONE.replace(/\s/g, '')) + '">' + h(PHONE) + '</a>.</p>' + back + '</div>'); document.getElementById('back1').onclick = pickTreatment; return; }
    var y = +S.month.slice(0, 4), m = +S.month.slice(5) - 1, first = new Date(Date.UTC(y, m, 1)), lead = (first.getUTCDay() + 6) % 7, n = new Date(Date.UTC(y, m + 1, 0)).getUTCDate(), t0 = today();
    var minM = S.range.from.slice(0, 7), maxM = S.range.to.slice(0, 7);
    var cal = '<div class="bk-month"><button class="bk-nav" type="button" id="prevM" aria-label="Vorheriger Monat"' + (S.month <= minM ? ' disabled' : '') + '>‹</button><h3 id="monthTitle" aria-live="polite">' + MONTHS[m] + ' ' + y + '</h3><button class="bk-nav" type="button" id="nextM" aria-label="Nächster Monat"' + (S.month >= maxM ? ' disabled' : '') + '>›</button></div><div class="bk-wd" aria-hidden="true"><span>Mo</span><span>Di</span><span>Mi</span><span>Do</span><span>Fr</span><span>Sa</span><span>So</span></div><div class="bk-days" role="group" aria-label="Datum wählen">';
    for (var i = 0; i < lead; i++) cal += '<span></span>';
    for (var d = 1; d <= n; d++) {
      var key = S.month + '-' + (d < 10 ? '0' : '') + d, has = !!S.slots[key];
      cal += '<button type="button" class="bk-day' + (key === S.day ? ' on' : '') + (key === t0 ? ' today' : '') + '" data-d="' + key + '"' + (has ? ' aria-pressed="' + (key === S.day) + '" aria-label="' + h(fLong.format(new Date(key + 'T12:00:00Z'))) + ', ' + S.slots[key].length + ' freie Zeiten"' : ' disabled aria-label="' + h(fLong.format(new Date(key + 'T12:00:00Z'))) + ', nicht verfügbar"') + '>' + d + '</button>';
    }
    cal += '</div>';
    var html = '<div class="bk-top">' + back + '<span class="bk-chip">' + h(S.treatment.label) + ' · ' + h(S.treatment.durationMin) + ' Min.' + (S.manage ? ' · Termin ändern' : '') + '</span></div><h2>Wann passt es Ihnen?</h2><div class="bk-pick"><div class="bk-cal">' + cal + '</div><div class="bk-times" id="times" aria-live="polite"></div></div>';
    view(html, 'h2'); document.getElementById('back1').onclick = pickTreatment;
    document.getElementById('prevM').onclick = function () { S.month = shift(S.month, -1); pickDay(); document.getElementById('prevM').focus(); };
    document.getElementById('nextM').onclick = function () { S.month = shift(S.month, 1); pickDay(); document.getElementById('nextM').focus(); };
    root.querySelectorAll('.bk-day:not(:disabled)').forEach(function (b) { b.onclick = function () { S.day = b.getAttribute('data-d'); root.querySelectorAll('.bk-day').forEach(function (x) { var on = x === b; x.classList.toggle('on', on); if (!x.disabled) x.setAttribute('aria-pressed', on); }); showTimes(); }; });
    showTimes();
  }
  function shift(ym, k) { var y = +ym.slice(0, 4), m = +ym.slice(5) - 1 + k; var d = new Date(Date.UTC(y, m, 1)); return d.toISOString().slice(0, 7); }
  function showTimes() {
    var box = document.getElementById('times');
    if (!S.day) { box.innerHTML = '<p class="bk-hint">Bitte wählen Sie links einen Tag mit freien Zeiten.</p>'; return; }
    var list = S.slots[S.day] || [];
    var html = '<h3>' + h(fLong.format(new Date(list[0]))) + '</h3><div class="bk-slots" role="group" aria-label="Uhrzeit wählen">';
    list.forEach(function (iso) { html += '<button type="button" class="bk-slot" data-t="' + h(iso) + '">' + h(fTime.format(new Date(iso))) + '</button>'; });
    box.innerHTML = html + '</div>';
    box.querySelectorAll('.bk-slot').forEach(function (b) { b.onclick = function () { S.start = b.getAttribute('data-t'); S.manage ? doReschedule() : form(); }; });
  }
  function form(errs, vals) {
    setStep(3); errs = errs || {}; vals = vals || {};
    function f(id, label, type, ac, extra) { var e = errs[id]; return '<div class="bk-f' + (e ? ' invalid' : '') + '"><label for="b-' + id + '">' + label + '</label><input id="b-' + id + '" name="' + id + '" type="' + type + '" autocomplete="' + ac + '" ' + (extra || '') + ' value="' + h(vals[id] || '') + '"' + (e ? ' aria-invalid="true" aria-describedby="e-' + id + '"' : '') + '><span class="err" id="e-' + id + '" role="alert">' + h(e || '') + '</span></div>'; }
    var html = '<div class="bk-sum"><div><small>Wunschtermin</small><b>' + h(S.treatment.label) + '</b><br>' + h(fLong.format(new Date(S.start))) + ' · ' + h(fTime.format(new Date(S.start))) + ' Uhr · ' + h(S.treatment.durationMin) + ' Min.</div><button class="bk-link" type="button" id="back2">Ändern</button></div>' +
      '<form id="bf" novalidate><h2>Ihre Angaben</h2>' + (errs._ ? '<p class="bk-alert" role="alert">' + h(errs._) + '</p>' : '') +
      '<div class="bk-row">' + f('name', 'Name *', 'text', 'name', 'required') + f('phone', 'Telefon *', 'tel', 'tel', 'required inputmode="tel"') + '</div>' + f('email', 'E-Mail * (für die Bestätigung)', 'email', 'email', 'required') +
      (S.treatment.home ? f('address', 'Adresse für den Hausbesuch *', 'text', 'street-address', 'required') : '') +
      '<p class="bk-hint">Bitte geben Sie hier <strong>keine Diagnosen oder Krankheitsangaben</strong> an.</p>' +
      '<div class="bk-f' + (errs.consent ? ' invalid' : '') + '"><label class="bk-check" for="b-consent"><input id="b-consent" name="consent" type="checkbox"' + (vals.consent ? ' checked' : '') + (errs.consent ? ' aria-invalid="true"' : '') + '><span>Ich habe die <a href="datenschutz.html#terminbuchung" target="_blank" rel="noopener">Datenschutzerklärung</a> gelesen und willige in die Verarbeitung meiner Angaben zur Terminvereinbarung ein. *</span></label><span class="err" role="alert">' + h(errs.consent || '') + '</span></div>' +
      '<button class="btn btn-primary" type="submit" id="bsend">Verbindlich buchen</button><p class="bk-status" id="bstatus" role="status" aria-live="polite"></p></form>';
    view(html, 'form h2'); document.getElementById('back2').onclick = function () { pickDay(); };
    var first = root.querySelector('.invalid input'); if (first) first.focus();
    document.getElementById('bf').onsubmit = function (e) {
      e.preventDefault(); var fd = new FormData(e.target); var v = { name: fd.get('name'), phone: fd.get('phone'), email: fd.get('email'), address: fd.get('address') || '', consent: !!fd.get('consent') };
      var btn = document.getElementById('bsend'); btn.disabled = true; btn.textContent = 'Wird gebucht …'; document.getElementById('bstatus').textContent = 'Ihre Buchung wird verbindlich reserviert …';
      api('POST', '/api/book', { treatment: S.treatment.id, start: S.start, name: v.name, phone: v.phone, email: v.email, address: v.address, consent: v.consent }).then(function (r) {
        if (r.s === 201) return done(r.j);
        if (r.s === 422) return form(r.j.errors, v);
        if (r.s === 409) { S.start = null; loadSlots(); return setTimeout(function () { var m = root.querySelector('h2'); if (m) m.insertAdjacentHTML('beforebegin', '<p class="bk-alert" role="alert">' + h(r.j.error) + '</p>'); }, 50); }
        if (r.s === 429) return form({ _: 'Zu viele Versuche. Bitte warten Sie einen Moment oder rufen Sie uns an.' }, v);
        form({ _: 'Die Buchung konnte nicht abgeschlossen werden. Bitte versuchen Sie es erneut oder rufen Sie uns an.' }, v);
      }).catch(function () { form({ _: 'Keine Verbindung zum Buchungssystem. Bitte versuchen Sie es erneut oder rufen Sie uns an: ' + PHONE }, v); });
    };
  }
  function done(j) {
    setStep(4); var b = j.booking;
    view('<div class="book-ok" role="status"><div class="bk-tick" aria-hidden="true">✓</div><h2>Ihr Termin ist gebucht.</h2><p class="bk-big">' + h(b.treatmentLabel) + '<br><b>' + h(fLong.format(new Date(b.start))) + ', ' + h(fTime.format(new Date(b.start))) + ' Uhr</b></p><p>Wir haben Ihnen eine Bestätigung per E-Mail gesendet. Dort finden Sie auch den Link zum Ändern oder Absagen des Termins.</p><p class="bk-hint">Referenz: ' + h(b.id.slice(0, 8)) + ' · Bitte bringen Sie Ihre Verordnung mit, falls vorhanden.</p><p><a class="bk-link" href="index.html">Zur Startseite</a></p></div>');
  }
  // Verwalten: Link #manage=ID.TOKEN aus der Bestätigungs-E-Mail (Token im Fragment, wird nie an einen Server übertragen)
  function manage(id, token) {
    S.manage = { id: id, token: token }; history.replaceState(null, '', location.pathname); setStep(4);
    api('POST', '/api/booking', S.manage).then(function (r) {
      if (r.s !== 200) return view('<div class="book-msg" role="alert"><h2>Termin nicht gefunden.</h2><p>Der Link ist ungültig oder der Termin wurde bereits abgesagt. Rufen Sie uns an: <a href="tel:' + h(PHONE.replace(/\s/g, '')) + '">' + h(PHONE) + '</a>.</p></div>');
      var b = r.j.booking; var cancelled = b.status !== 'booked';
      view('<div class="book-ok"><h2>Ihr Termin</h2><p class="bk-big">' + h(b.treatmentLabel) + '<br><b>' + h(fLong.format(new Date(b.start))) + ', ' + h(fTime.format(new Date(b.start))) + ' Uhr</b></p>' + (cancelled ? '<p class="bk-alert">Dieser Termin wurde abgesagt.</p>' : '<div class="bk-actions"><button class="btn btn-primary" type="button" id="mre">Termin ändern</button><button class="btn btn-line" type="button" id="mca">Termin absagen</button></div><p class="bk-hint" id="mst" role="status" aria-live="polite"></p>') + '</div>');
      if (cancelled) return;
      S.treatment = (S.cfg.treatments.filter(function (t) { return t.id === b.treatment; })[0]) || { id: b.treatment, label: b.treatmentLabel, durationMin: '' };
      document.getElementById('mre').onclick = loadSlots;
      document.getElementById('mca').onclick = function () {
        if (!confirm('Möchten Sie diesen Termin wirklich absagen?')) return;
        api('POST', '/api/cancel', S.manage).then(function (x) { document.getElementById('mst').textContent = x.s === 200 ? 'Ihr Termin wurde abgesagt. Sie erhalten eine Bestätigung per E-Mail.' : (x.j.error || 'Absage nicht möglich.'); if (x.s === 200) { document.getElementById('mre').remove(); document.getElementById('mca').remove(); } });
      };
    }).catch(offline);
  }
  function doReschedule() {
    api('POST', '/api/reschedule', { id: S.manage.id, token: S.manage.token, start: S.start }).then(function (r) {
      if (r.s === 200) return view('<div class="book-ok" role="status"><h2>Ihr Termin wurde geändert.</h2><p class="bk-big">' + h(r.j.booking.treatmentLabel) + '<br><b>' + h(fLong.format(new Date(r.j.booking.start))) + ', ' + h(fTime.format(new Date(r.j.booking.start))) + ' Uhr</b></p><p>Eine Bestätigung ist per E-Mail unterwegs.</p></div>');
      loadSlots(); setTimeout(function () { var m = root.querySelector('h2'); if (m) m.insertAdjacentHTML('beforebegin', '<p class="bk-alert" role="alert">' + h(r.j.error || 'Änderung nicht möglich.') + '</p>'); }, 50);
    }).catch(offline);
  }
  function init() {
    api('GET', '/api/config').then(function (r) {
      if (r.s !== 200) return offline(); S.cfg = r.j; TZ = r.j.timezone || TZ;
      fDay = fmt({ weekday: 'short', day: 'numeric', month: 'short' }); fLong = fmt({ weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }); fTime = fmt({ hour: '2-digit', minute: '2-digit' }); fKey = new Intl.DateTimeFormat('en-CA', { timeZone: TZ });
      var m = /^#manage=([0-9a-f-]{36})\.([\w-]{20,})$/.exec(location.hash); if (m) return manage(m[1], m[2]);
      pickTreatment();
    }).catch(offline);
  }
  window.addEventListener('hashchange', function () { if (/^#manage=/.test(location.hash)) init(); });
  init();
})();
