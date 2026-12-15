// WUU.DESIGN – zachowanie strony (slajdy, zakładki, filtry, formularze)
(function () {
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var show = function (name, on) { $$('[data-if="' + name + '"]').forEach(function (el) { el.hidden = !on; }); };
  var text = function (name, value) { $$('[data-text="' + name + '"]').forEach(function (el) { el.textContent = value; }); };
  var mark = function (el, on, aria) {
    if (!el) return;
    el.classList.toggle('is-on', on);
    if (aria && el.hasAttribute(aria)) el.setAttribute(aria, on ? 'true' : 'false');
  };

  // Slajdy na górze strony głównej
  var slides = $$('.hs-img'), dots = $$('.hb'), hero = 0, timer;
  var captions = ['Dom jednorodzinny, Lędziny · Salon z jadalnią', 'Dom jednorodzinny, Lędziny · Kuchnia na wymiar',
    'Gabinet · Dębowa zabudowa z ukrytym aneksem', 'Dom jednorodzinny, Jabłonica · Realizacja pod klucz'];
  function setHero(i) {
    hero = i;
    slides.forEach(function (s, k) { mark(s, k === i); });
    dots.forEach(function (d, k) { mark(d, k === i); });
    text('heroCap', captions[i]);
    text('heroNum', '0' + (i + 1) + ' / 0' + captions.length);
  }
  function startHero() {
    clearInterval(timer);
    timer = setInterval(function () { setHero((hero + 1) % captions.length); }, 5500);
  }
  if (slides.length) startHero();

  // Zakładki (po najechaniu, fokusie lub kliknięciu)
  function pickTab(el) {
    $$('[data-pick^="tab:"]', el.parentElement).forEach(function (b) { mark(b, b === el, 'aria-pressed'); });
  }

  // Galeria case study
  var csLabels = $$('[data-pick^="cs:"]').map(function (b) { return b.getAttribute('aria-label').replace('Pokaż: ', ''); });
  var cs = 0;
  function setCs(i) {
    var n = csLabels.length;
    cs = (i + n) % n;
    for (var k = 0; k < n; k++) show('cs' + k, k === cs);
    $$('[data-pick^="cs:"]').forEach(function (b, k) { mark(b, k === cs); });
    text('csNum', '0' + (cs + 1) + ' / 0' + n);
    text('csLabel', csLabels[cs]);
  }

  // Filtry realizacji
  var categories = [[1, 3, 5], [1, 4], [2, 4], [1], [2, 5], [1, 4]];
  function setFilter(f) {
    $$('[data-act^="flt:"]').forEach(function (b, k) { mark(b, k === f, 'aria-pressed'); });
    var shown = 0;
    categories.forEach(function (c, j) {
      var on = f === 0 || c.indexOf(f) >= 0;
      show('show' + j, on);
      if (on) shown++;
    });
    show('noneShown', shown === 0);
  }

  // Zalety pod klucz
  function setBn(i) { $$('[data-act^="bn:"]').forEach(function (b, k) { mark(b, k === i, 'aria-expanded'); }); }
  var bnRow = $('.bn-row');
  if (bnRow) {
    if ('IntersectionObserver' in window) {
      var io = new IntersectionObserver(function (es) {
        if (es.some(function (x) { return x.isIntersecting; })) { bnRow.classList.add('is-seen'); io.disconnect(); }
      }, { threshold: 0.4 });
      io.observe(bnRow);
    } else bnRow.classList.add('is-seen');
  }

  // Porównanie: pod klucz czy zarządzanie i nadzór
  var sel = {};
  var A = 'Realizacja pod klucz', B = 'Zarządzanie i nadzór';
  function pickCmp(btn, row, side) {
    sel[row] = side;
    $$('[data-pick^="cmp:' + row + ':"]').forEach(function (b) {
      var on = b === btn;
      b.classList.toggle('is-sel', on);
      b.setAttribute('aria-pressed', on ? 'true' : 'false');
    });
    var rows = $$('[data-pick$=":a"]'), a = 0, b = 0;
    Object.keys(sel).forEach(function (k) { sel[k] === 'a' ? a++ : b++; });
    var n = a + b, N = rows.length;
    text('cmpStatus', n < N ? 'Wybrano ' + n + ' z ' + N + '.'
      : a === b ? 'Wynik remisowy – omówimy go na konsultacji.'
      : 'Bliżej Ci do: ' + (a > b ? A : B) + ' (' + Math.max(a, b) + ' z ' + N + ').');
    text('cmpReco', a === b ? 'Twoje odpowiedzi rozkładają się po równo – dobierzemy formę współpracy na konsultacji.'
      : 'Twoje odpowiedzi wskazują na: ' + (a > b ? A : B) + '. Potwierdzimy to na bezpłatnej konsultacji.');
    var summary = [];
    rows.forEach(function (_, k) {
      var chosen = sel[k] && $('[data-pick="cmp:' + k + ':' + sel[k] + '"]').lastElementChild.textContent;
      var li = $('[data-chosen="' + k + '"]');
      li.lastElementChild.textContent = chosen || '–';
      summary.push(li.firstElementChild.textContent + ': ' + (chosen || '–'));
    });
    var hidden = $('input[name="Odpowiedzi z porównania"]');
    if (hidden) hidden.value = summary.join('; ');
    var cta = $('.cmp-cta');
    if (cta) cta.disabled = n < N;
  }

  // Okno ze zgłoszeniem po porównaniu
  function modal(open) {
    show('modalOpen', open);
    if (!open) return;
    var overlay = $('[data-if="modalOpen"]'), cta = $('.cmp-cta');
    if (window.innerHeight >= 1400 && !overlay.dataset.pinned) {
      overlay.dataset.pinned = '1';
      overlay.style.position = 'absolute';
      overlay.style.height = document.documentElement.scrollHeight + 'px';
      overlay.style.alignItems = 'flex-start';
      overlay.style.paddingTop = Math.max(16, cta.getBoundingClientRect().top + window.scrollY - 520) + 'px';
    }
  }

  function act(el, value, event) {
    var p = value.split(':'), kind = p[0], arg = p[1];
    if (kind === 'hero') { setHero(+arg); startHero(); }
    else if (kind === 'car') {
      var track = el.closest('section').querySelector('[data-track]');
      if (track) track.scrollBy({ left: +arg * 396, behavior: 'smooth' });
    }
    else if (kind === 'tab') pickTab(el);
    else if (kind === 'cs') setCs(arg === 'prev' ? cs - 1 : arg === 'next' ? cs + 1 : +arg);
    else if (kind === 'flt') setFilter(+arg);
    else if (kind === 'bn') setBn(+arg);
    else if (kind === 'cmp') pickCmp(el, +arg, p[2]);
    else if (kind === 'modal') { if (arg !== 'backdrop' || event.target === el) modal(arg === 'open'); }
    else if (kind === 'form') {
      show('ftSent', false); show('ftNotSent', true);
      $$('form[data-form="main"]').forEach(function (f) { f.reset(); });
    }
  }

  document.addEventListener('click', function (e) {
    var el = e.target.closest('[data-act],[data-pick]');
    if (el) act(el, el.dataset.act || el.dataset.pick, e);
  });
  $$('[data-hover]').forEach(function (el) {
    var run = function (e) { act(el, el.dataset.act || el.dataset.pick, e); };
    el.addEventListener('mouseenter', run);
    el.addEventListener('focus', run);
  });

  // Podświetlanie kroków przy przewijaniu na telefonie
  var coarse = window.matchMedia && window.matchMedia('(hover: none), (pointer: coarse)').matches;
  var steps = $$('.step');
  if (coarse && steps.length) {
    var setActive = function (el) { steps.forEach(function (s) { s.classList.toggle('is-active', s === el); }); };
    var raf = 0;
    var update = function () {
      if (raf) return;
      raf = requestAnimationFrame(function () {
        raf = 0;
        var mid = window.innerHeight / 2, best = null, bestD = Infinity;
        steps.forEach(function (s) {
          var r = s.getBoundingClientRect();
          if (r.bottom < 0 || r.top > window.innerHeight) return;
          var d = mid >= r.top && mid <= r.bottom ? 0 : Math.min(Math.abs(r.top - mid), Math.abs(r.bottom - mid));
          if (d < bestD) { bestD = d; best = s; }
        });
        setActive(best && bestD < window.innerHeight / 4 ? best : null);
      });
    };
    steps.forEach(function (s) { s.addEventListener('touchstart', function () { setActive(s); }, { passive: true }); });
    window.addEventListener('scroll', update, { passive: true, capture: true });
    window.addEventListener('resize', update);
    update();
  }

  // Formularze: sprawdzenie pól, potem wysyłka przez FormSubmit na info@wuu.design
  $$('form[data-form]').forEach(function (form) {
    var errName = form.dataset.form === 'cmp' ? 'formErr' : 'ftErr';
    form.addEventListener('submit', function (e) {
      var f = function (k) { return form.querySelector('[data-f="' + k + '"]'); };
      var v = function (k) { return f(k).value.trim(); };
      var error = '';
      if (!v('imie') || !v('tel') || !v('mail')) error = 'Uzupełnij imię i nazwisko, telefon i e-mail.';
      else if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(v('mail'))) error = 'Sprawdź adres e-mail.';
      else if (!f('zgoda').checked) error = 'Zaznacz, że zapoznałeś(-aś) się z Polityką prywatności.';
      text(errName, error);
      if (error) { e.preventDefault(); return; }
      // po wysłaniu FormSubmit wraca na tę samą stronę
      form.querySelector('[name="_next"]').value =
        location.origin + location.pathname + '?wyslano=' + form.dataset.form;
    });
  });

  // Powrót po wysłaniu: pokaż podziękowanie
  var sent = new URLSearchParams(location.search).get('wyslano');
  if (sent === 'main' && $('[data-if="ftSent"]')) {
    show('ftNotSent', false); show('ftSent', true);
    $('[data-if="ftSent"]').scrollIntoView({ block: 'center' });
  } else if (sent === 'cmp' && $('[data-if="modalOpen"]')) {
    show('modalOpen', true); show('notSent', false); show('sent', true);
  }
  if (sent) history.replaceState(null, '', location.pathname);
})();
