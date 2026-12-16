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

  // Dane do uzupełnienia (dane-strony.js): puste wartości ukrywają cały fragment
  var dane = window.WUU_DANE || {};
  var get = function (path) {
    var v = path.split('.').reduce(function (o, k) { return o == null ? o : o[k]; }, dane);
    return v == null ? '' : String(v).trim();
  };
  $$('[data-szablon]').forEach(function (el) {
    var parts = el.dataset.szablon.split('|').map(function (part) {
      var ok = true;
      var out = part.replace(/\{([^}]+)\}/g, function (_, key) { var v = get(key); if (!v) ok = false; return v; });
      return ok ? out : '';
    }).filter(Boolean);
    if (!parts.length) { el.hidden = true; return; }
    el.textContent = (el.dataset.przed || '') + parts.join(el.dataset.sep || ' · ') + (el.dataset.po || '');
    el.hidden = false;
  });
  $$('[data-dane]').forEach(function (el) {
    var v = get(el.dataset.dane);
    el.textContent = v ? v + (el.dataset.po || '') : '';
  });
  $$('[data-dane-gdy]').forEach(function (el) { el.hidden = !get(el.dataset.daneGdy); });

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

  // Powiększanie zdjęć z galerii case study (okno na stronie, bez bibliotek)
  var lbImgs = $$('[data-if^="cs"] img');
  if (lbImgs.length) {
    var lb = document.createElement('div');
    lb.className = 'lb';
    lb.hidden = true;
    lb.setAttribute('role', 'dialog');
    lb.setAttribute('aria-modal', 'true');
    lb.setAttribute('aria-label', 'Powiększone zdjęcie');
    lb.innerHTML = '<div class="lb-bar"><span class="lb-count" aria-live="polite"></span>' +
      '<button type="button" class="lb-btn lb-close" aria-label="Zamknij powiększenie">&times;</button></div>' +
      '<button type="button" class="lb-btn lb-prev" aria-label="Poprzednie zdjęcie">&#8249;</button>' +
      '<figure class="lb-fig"><img alt=""><figcaption></figcaption></figure>' +
      '<button type="button" class="lb-btn lb-next" aria-label="Następne zdjęcie">&#8250;</button>';
    document.body.appendChild(lb);
    var lbImg = $('img', lb), lbCap = $('figcaption', lb), lbCount = $('.lb-count', lb);
    var lbBtns = [$('.lb-close', lb), $('.lb-prev', lb), $('.lb-next', lb)];
    var lbIndex = 0, lbOpener = null;
    var lbOpeners = lbImgs.map(function (img, k) {
      var b = document.createElement('button');
      b.type = 'button';
      b.className = 'lb-open';
      b.setAttribute('aria-label', 'Powiększ zdjęcie: ' + img.alt);
      img.parentNode.insertBefore(b, img);
      b.appendChild(img);
      b.addEventListener('click', function () { lbShow(k, b); });
      return b;
    });
    var lbSet = function (i) {
      var n = lbImgs.length;
      lbIndex = (i + n) % n;
      var src = lbImgs[lbIndex];
      lbImg.src = src.currentSrc || src.src;
      lbImg.alt = src.alt;
      lbCap.textContent = src.alt;
      lbCount.textContent = (lbIndex + 1) + ' / ' + n;
      [1, -1].forEach(function (d) { new Image().src = lbImgs[(lbIndex + d + n) % n].src; });
    };
    var lbShow = function (i, opener) {
      lbOpener = opener;
      lbSet(i);
      var sb = window.innerWidth - document.documentElement.clientWidth;
      document.body.style.overflow = 'hidden';
      if (sb > 0) document.body.style.paddingRight = sb + 'px';
      lb.hidden = false;
      $('.lb-close', lb).focus();
    };
    var lbClose = function () {
      lb.hidden = true;
      document.body.style.overflow = '';
      document.body.style.paddingRight = '';
      if (lbOpener) lbOpener.focus();
    };
    $('.lb-close', lb).addEventListener('click', lbClose);
    $('.lb-prev', lb).addEventListener('click', function () { lbSet(lbIndex - 1); });
    $('.lb-next', lb).addEventListener('click', function () { lbSet(lbIndex + 1); });
    lb.addEventListener('click', function (e) {
      if (e.target === lb || e.target.classList.contains('lb-bar')) lbClose();
    });
    document.addEventListener('keydown', function (e) {
      if (lb.hidden) return;
      if (e.key === 'Escape') { e.preventDefault(); lbClose(); }
      else if (e.key === 'ArrowLeft') { e.preventDefault(); lbSet(lbIndex - 1); }
      else if (e.key === 'ArrowRight') { e.preventDefault(); lbSet(lbIndex + 1); }
      else if (e.key === 'Tab') {   // fokus zostaje w oknie
        var first = lbBtns[0], last = lbBtns[lbBtns.length - 1], now = document.activeElement;
        if (e.shiftKey && now === first) { e.preventDefault(); last.focus(); }
        else if (!e.shiftKey && now === last) { e.preventDefault(); first.focus(); }
        else if (lbBtns.indexOf(now) < 0) { e.preventDefault(); first.focus(); }
      }
    });
    var lbX = null, lbY = null;
    lb.addEventListener('touchstart', function (e) {
      lbX = e.touches[0].clientX; lbY = e.touches[0].clientY;
    }, { passive: true });
    lb.addEventListener('touchend', function (e) {
      if (lbX === null) return;
      var dx = e.changedTouches[0].clientX - lbX, dy = e.changedTouches[0].clientY - lbY;
      lbX = null;
      if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy) * 1.5) lbSet(lbIndex + (dx < 0 ? 1 : -1));
    }, { passive: true });
  }

  // Filtry realizacji
  var categories = [[1, 3, 5], [1, 4], [2, 4], [1], [1, 4]];
  function setFilter(f) {
    $$('[data-act^="flt:"]').forEach(function (b, k) { mark(b, k === f, 'aria-pressed'); });
    var shown = 0;
    categories.forEach(function (c, j) {
      var on = f === 0 || c.indexOf(f) >= 0;
      show('show' + j, on);
      if (on) shown++;
    });
    show('noneShown', shown === 0);
    layoutGrid();
  }

  // Siatka realizacji: równe rzędy bez dziur przy każdym filtrze i szerokości ekranu
  function layoutGrid() {
    var tiles = $$('[data-if^="show"]');
    if (!tiles.length) return;
    var grid = tiles[0].parentElement;
    var vis = tiles.filter(function (t) { return !t.hidden; });
    var gap = 24, cols = Math.max(1, Math.floor((grid.clientWidth + gap) / (300 + gap)));
    grid.style.gridTemplateColumns = 'repeat(' + cols + ',minmax(0,1fr))';
    var all = $$('[data-act="flt:0"]').some(function (b) { return b.classList.contains('is-on'); });
    var spans = vis.map(function (t, k) { return all && k === 0 && cols > 1 ? 2 : 1; });
    var cells = spans.reduce(function (a, b) { return a + b; }, 0), rest = cells % cols;
    if (rest && spans.length) spans[spans.length - 1] += cols - rest;
    vis.forEach(function (t, k) { t.style.gridColumn = 'span ' + spans[k]; t.style.gridRow = 'auto'; });
  }
  window.addEventListener('resize', layoutGrid);
  layoutGrid();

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
    var hidden = $('input[name="odpowiedzi"]');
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

  // Formularze: sprawdzenie pól, potem wysyłka do wyslij.php (e-mail na info@wuu.design).
  // Sukces pokazujemy tylko wtedy, gdy serwer odpowie, że przyjął wiadomość.
  var CONTACT = 'Zadzwoń: +48 780 424 519 lub napisz: info@wuu.design.';
  var MAX_FILE = 5 * 1024 * 1024;
  var isPreview = /(^|\.)github\.io$|^localhost$|^127\.0\.0\.1$/.test(location.hostname);
  $$('form[data-form]').forEach(function (form) {
    var errName = form.dataset.form === 'cmp' ? 'formErr' : 'ftErr';
    var button = form.querySelector('button[type="submit"]');
    var label = button ? button.textContent : '';
    var busy = false;
    var done = function (error) {
      busy = false;
      if (button) { button.disabled = false; button.textContent = label; }
      text(errName, error || '');
    };
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      if (busy) return;
      var f = function (k) { return form.querySelector('[data-f="' + k + '"]'); };
      var v = function (k) { return f(k).value.trim(); };
      var error = '';
      var file = form.querySelector('input[type="file"]');
      if (!v('imie') || !v('tel') || !v('mail')) error = 'Uzupełnij imię i nazwisko, telefon i e-mail.';
      else if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(v('mail'))) error = 'Sprawdź adres e-mail.';
      else if (!f('zgoda').checked) error = 'Zaznacz, że zapoznałeś(-aś) się z Polityką prywatności.';
      else if (file && file.files[0] && file.files[0].size > MAX_FILE) error = 'Plik jest za duży (limit 5 MB).';
      text(errName, error);
      if (error) return;
      busy = true;
      text(errName, '');
      if (button) { button.disabled = true; button.textContent = 'Wysyłanie…'; }
      var ctrl = window.AbortController ? new AbortController() : null;
      var t = ctrl && setTimeout(function () { ctrl.abort(); }, 45000);
      fetch(form.getAttribute('action'), {
        method: 'POST', body: new FormData(form), headers: { Accept: 'application/json' },
        credentials: 'same-origin', signal: ctrl ? ctrl.signal : undefined
      }).then(function (res) {
        return res.json().then(function (j) { return { res: res, json: j }; }, function () { return { res: res, json: null }; });
      }).then(function (r) {
        clearTimeout(t);
        if (r.json && r.json.ok === true && r.res.ok) {
          done();
          if (form.dataset.form === 'cmp') { show('notSent', false); show('sent', true); }
          else {
            show('ftNotSent', false); show('ftSent', true);
            $('[data-if="ftSent"]').scrollIntoView({ block: 'center' });
            form.reset();
          }
        } else if (r.json && r.json.ok === false && r.json.error) {
          done(r.json.error);
        } else if (isPreview) {
          done('To jest podgląd strony: wysyłka formularza działa dopiero na wuu.design. Zgłoszenie NIE zostało wysłane. ' + CONTACT);
        } else {
          done('Nie udało się wysłać zgłoszenia. ' + CONTACT);
        }
      }).catch(function () {
        clearTimeout(t);
        done((isPreview ? 'Nie udało się połączyć z formularzem (podgląd strony). ' : 'Nie udało się wysłać zgłoszenia. ') + CONTACT);
      });
    });
  });
})();
