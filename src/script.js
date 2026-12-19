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
