// Kein Tracking, keine externen Anfragen. Nur Navigation, Reveal-Effekte und Formular-Validierung.
(function () {
  'use strict';
  document.documentElement.classList.add('js');

  var header = document.getElementById('siteHeader');
  var toggle = document.getElementById('navToggle');
  var nav = document.getElementById('mainNav');
  var year = document.getElementById('year');
  if (year) year.textContent = new Date().getFullYear();

  function onScroll() { header.classList.toggle('scrolled', window.scrollY > 8); }
  onScroll();
  window.addEventListener('scroll', onScroll, { passive: true });

  var label = toggle.querySelector('.mt-label');
  function setMenu(open) {
    toggle.setAttribute('aria-expanded', String(open));
    toggle.setAttribute('aria-label', open ? 'Menü schließen' : 'Menü öffnen');
    if (label) label.textContent = open ? 'Schließen' : 'Menü';
    nav.classList.toggle('open', open);
    document.body.style.overflow = open && window.matchMedia('(max-width:860px)').matches ? 'hidden' : '';
  }
  toggle.addEventListener('click', function () { setMenu(toggle.getAttribute('aria-expanded') !== 'true'); });
  nav.addEventListener('click', function (e) { if (e.target.closest('a')) setMenu(false); });
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape' && toggle.getAttribute('aria-expanded') === 'true') { setMenu(false); toggle.focus(); }
  });
  window.matchMedia('(min-width:861px)').addEventListener('change', function () { setMenu(false); });

  // Linienlängen für das Einzeichnen messen (pathLength wird für CSS-Dashes nicht überall normalisiert)
  document.querySelectorAll('[data-draw] path, [data-draw] rect, [data-draw] circle').forEach(function (el) {
    if (el.getTotalLength) el.style.setProperty('--len', Math.ceil(el.getTotalLength()) + 2);
  });

  // Zurückhaltende Bewegung: Linien zeichnen sich einmalig ein, Haarlinien wachsen. Kein Fade-up von Inhalten.
  var items = document.querySelectorAll('[data-draw], .shead');
  if ('IntersectionObserver' in window && !window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) { if (en.isIntersecting) { en.target.classList.add('in'); io.unobserve(en.target); } });
    }, { rootMargin: '0px 0px -12% 0px', threshold: 0.15 });
    items.forEach(function (el) { io.observe(el); });
  } else {
    items.forEach(function (el) { el.classList.add('in'); });
  }


  // Parallax (nur wenn Bewegung erlaubt): Elemente mit data-py verschieben sich minimal gegen die Scrollrichtung
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var py = document.querySelectorAll('[data-py]');
  var band = document.querySelector('[data-band]');
  if (!reduce && (py.length || band)) {
    var ticking = false;
    var update = function () {
      ticking = false;
      var y = window.scrollY, vh = window.innerHeight;
      if (y < vh * 1.6) py.forEach(function (el) {
        var k = parseFloat(el.getAttribute('data-py')) || 0;
        el.style.setProperty('--py', (y * k).toFixed(1) + 'px');
      });
      if (band) {
        var r = band.parentNode.getBoundingClientRect();
        if (r.bottom > 0 && r.top < vh) band.style.setProperty('--bx', (-(vh - r.top) * 0.35).toFixed(1) + 'px');
      }
    };
    window.addEventListener('scroll', function () { if (!ticking) { ticking = true; requestAnimationFrame(update); } }, { passive: true });
    update();
  }

  // Orientierungshilfe: rein clientseitig, keine Übertragung
  var fb = document.getElementById('finder-box');
  if (fb) {
    var panels = fb.querySelectorAll('.fo');
    var show = function (v) { panels.forEach(function (p) { p.hidden = p.getAttribute('data-for') !== v; }); };
    fb.addEventListener('change', function (e) { if (e.target.name === 'topic') show(e.target.value); });
    show(fb.querySelector('input[name=topic]:checked').value);
  }

  // Externe Buchung: Hinweisdialog vor der Weiterleitung (nur wenn BOOKING_URL gesetzt ist)
  var dlg = document.getElementById('extDialog');
  if (dlg && dlg.showModal) {
    document.querySelectorAll('a[data-ext]').forEach(function (a) {
      a.addEventListener('click', function (e) { e.preventDefault(); dlg.showModal(); });
    });
    var go = document.getElementById('extGo');
    if (go) go.addEventListener('click', function () { dlg.close(); });
    dlg.addEventListener('click', function (e) { if (e.target === dlg) dlg.close(); });
  }

  // Eingebettete Buchung (Zwei-Klick): Der Anbieter-iFrame wird erst nach ausdrücklichem Klick erzeugt.
  var bl = document.getElementById('bookLoad');
  if (bl) {
    bl.addEventListener('click', function () {
      var host = document.getElementById('bookFrame');
      var f = document.createElement('iframe');
      f.src = host.getAttribute('data-src');
      f.title = 'Online-Terminbuchung (' + host.getAttribute('data-provider') + ')';
      f.setAttribute('referrerpolicy', 'no-referrer');
      f.setAttribute('sandbox', 'allow-scripts allow-forms allow-same-origin allow-popups allow-popups-to-escape-sandbox');
      f.setAttribute('allow', '');
      host.appendChild(f); host.hidden = false;
      document.getElementById('bookConsent').hidden = true;
      host.setAttribute('tabindex', '-1'); host.focus();
    });
  }

  // Terminanfrage: Validierung + vorbereitete E-Mail (mailto). Es werden keine Daten an Server übertragen.
  var form = document.getElementById('requestForm');
  if (!form) return;
  var status = document.getElementById('formStatus');
  var TO = form.getAttribute('data-to');

  function field(el) { return el.closest('.field') || el.closest('.check'); }
  function validate() {
    var ok = true, first = null;
    form.querySelectorAll('[required]').forEach(function (el) {
      var valid = el.type === 'checkbox' ? el.checked : el.value.trim().length > 0;
      if (el.type === 'tel' && valid) valid = /[0-9]{5,}/.test(el.value.replace(/[\s\-\/()+]/g, ''));
      var wrap = el.closest('.field');
      if (wrap) wrap.classList.toggle('invalid', !valid);
      el.setAttribute('aria-invalid', valid ? 'false' : 'true');
      if (!valid) { ok = false; if (!first) first = el; }
    });
    return { ok: ok, first: first };
  }

  form.addEventListener('submit', function (e) {
    e.preventDefault();
    var v = validate();
    if (!v.ok) { status.textContent = 'Bitte prüfen Sie die markierten Felder.'; v.first.focus(); return; }
    var d = new FormData(form);
    var lines = [
      'Terminanfrage über die Website',
      '',
      'Name: ' + d.get('name'),
      'Telefon: ' + d.get('phone'),
      d.get('email') ? 'E-Mail: ' + d.get('email') : null,
      'Anliegen: ' + d.get('topic'),
      'Hausbesuch gewünscht: ' + (d.get('home') ? 'ja' : 'nein'),
      d.get('when') ? 'Wunschzeitraum: ' + d.get('when') : null,
      d.get('msg') ? '\nNachricht:\n' + d.get('msg') : null,
    ].filter(function (x) { return x !== null; });
    var href = 'mailto:' + TO + '?subject=' + encodeURIComponent('Terminanfrage – ' + d.get('name')) + '&body=' + encodeURIComponent(lines.join('\n'));
    status.textContent = 'Ihr E-Mail-Programm öffnet sich mit der vorbereiteten Anfrage. Bitte senden Sie die E-Mail dort ab – oder rufen Sie uns direkt an.';
    window.location.href = href;
  });
  form.addEventListener('input', function (e) {
    var w = e.target.closest('.field');
    if (w && w.classList.contains('invalid')) validate();
  });
})();
