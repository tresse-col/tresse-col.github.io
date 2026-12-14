/* ==========================================================
   TRESSÉ — Primera Colección
   Interacciones: revelado al hacer scroll, navegación,
   parallax suave, botón flotante y visor de imágenes.
   ========================================================== */
(function () {
  'use strict';

  var reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---------- 1. Revelado progresivo al hacer scroll ---------- */
  var revealItems = document.querySelectorAll('[data-reveal]');
  if ('IntersectionObserver' in window && !reduceMotion) {
    var revealObserver = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          entry.target.classList.add('in');
          revealObserver.unobserve(entry.target);
        }
      });
    }, { rootMargin: '0px 0px -8% 0px', threshold: 0.12 });
    revealItems.forEach(function (el) { revealObserver.observe(el); });
  } else {
    revealItems.forEach(function (el) { el.classList.add('in'); });
  }

  /* ---------- 2. Navegación ---------- */
  var nav = document.getElementById('nav');
  var toggle = document.getElementById('nav-toggle');
  var links = document.getElementById('nav-links');

  function closeMenu() {
    links.classList.remove('open');
    toggle.setAttribute('aria-expanded', 'false');
    toggle.textContent = 'Menú';
  }
  toggle.addEventListener('click', function () {
    var open = links.classList.toggle('open');
    toggle.setAttribute('aria-expanded', String(open));
    toggle.textContent = open ? 'Cerrar' : 'Menú';
  });
  links.addEventListener('click', function (e) {
    if (e.target.closest('a')) closeMenu();
  });

  // Enlace activo según la sección visible
  var navLinks = links.querySelectorAll('a');
  if ('IntersectionObserver' in window) {
    var sectionObserver = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (!entry.isIntersecting) return;
        navLinks.forEach(function (a) {
          a.classList.toggle('active', a.getAttribute('href') === '#' + entry.target.id);
        });
      });
    }, { rootMargin: '-45% 0px -50% 0px' });
    ['marca', 'coleccion', 'detalle', 'hilos', 'pedidos'].forEach(function (id) {
      var s = document.getElementById(id);
      if (s) sectionObserver.observe(s);
    });
  }

  /* ---------- 3. Scroll: barra, botón flotante y parallax ---------- */
  var waFloat = document.getElementById('wa-float');
  var cover = document.getElementById('inicio');
  var order = document.getElementById('pedidos');
  var bleeds = Array.prototype.slice.call(document.querySelectorAll('.bleed-img img'));
  var ticking = false;

  function onScroll() {
    var y = window.scrollY;
    var vh = window.innerHeight;
    nav.classList.toggle('scrolled', y > 40);

    var pastCover = cover.getBoundingClientRect().bottom < vh * 0.4;
    var orderBox = order.getBoundingClientRect();
    var atOrder = orderBox.top < vh * 0.85 && orderBox.bottom > 0;
    waFloat.classList.toggle('show', pastCover && !atOrder);

    if (!reduceMotion) {
      bleeds.forEach(function (el) {
        var box = el.closest('.bleed').getBoundingClientRect();
        if (box.bottom < 0 || box.top > vh) return;
        var progress = (box.top + box.height / 2 - vh / 2) / (vh + box.height); // -0.5 … 0.5
        el.style.transform = 'translate3d(0,' + (progress * -12).toFixed(2) + '%,0)';
      });
    }
    ticking = false;
  }
  window.addEventListener('scroll', function () {
    if (!ticking) { window.requestAnimationFrame(onScroll); ticking = true; }
  }, { passive: true });
  window.addEventListener('resize', onScroll);
  onScroll();

  /* ---------- 4. Visor de imágenes (lightbox) ---------- */
  var box = document.getElementById('lightbox');
  var imgs = box.querySelectorAll('.lb-img');
  var cap = box.querySelector('.lb-cap');
  var prev = box.querySelector('.lb-prev');
  var next = box.querySelector('.lb-next');
  var closeBtn = box.querySelector('.lb-close');
  var current = { list: [], index: 0 };
  var front = 0;
  var lastFocus = null;

  function groupItems(name) {
    return Array.prototype.slice
      .call(document.querySelectorAll('[data-group="' + name + '"]'))
      .sort(function (a, b) { return a.dataset.index - b.dataset.index; })
      .map(function (el) {
        var im = el.querySelector('img');
        return { src: im.currentSrc || im.src, alt: im.alt, caption: el.dataset.caption || im.alt };
      });
  }

  function show(i, instant) {
    var item = current.list[i];
    if (!item) return;
    current.index = i;
    var incoming = imgs[1 - front];
    var outgoing = imgs[front];
    incoming.src = item.src;
    incoming.alt = item.alt;
    var swap = function () {
      incoming.onload = null;
      incoming.classList.add('on');
      outgoing.classList.remove('on');
      front = 1 - front;
    };
    if (instant || incoming.complete) swap(); else incoming.onload = swap;
    var total = current.list.length;
    cap.textContent = item.caption + (total > 1 ? '  ·  ' + (i + 1) + ' / ' + total : '');
    prev.disabled = i === 0;
    next.disabled = i === total - 1;
  }

  function open(groupName, index) {
    current.list = groupItems(groupName);
    lastFocus = document.activeElement;
    box.hidden = false;
    document.body.classList.add('locked');
    imgs.forEach(function (im) { im.classList.remove('on'); });
    show(index, true);
    requestAnimationFrame(function () { box.classList.add('open'); });
    closeBtn.focus();
  }

  function close() {
    box.classList.remove('open');
    document.body.classList.remove('locked');
    setTimeout(function () { box.hidden = true; }, reduceMotion ? 0 : 450);
    if (lastFocus) lastFocus.focus();
  }

  // Hacer clic (o Enter) en una foto para ampliarla
  document.querySelectorAll('[data-group]').forEach(function (el) {
    if (el.tagName !== 'BUTTON') {
      el.setAttribute('tabindex', '0');
      el.setAttribute('role', 'button');
      el.setAttribute('aria-label', 'Ampliar imagen: ' + (el.dataset.caption || ''));
    }
    el.addEventListener('click', function () { open(el.dataset.group, Number(el.dataset.index)); });
    el.addEventListener('keydown', function (e) {
      if ((e.key === 'Enter' || e.key === ' ') && el.tagName !== 'BUTTON') {
        e.preventDefault();
        open(el.dataset.group, Number(el.dataset.index));
      }
    });
  });

  prev.addEventListener('click', function () { show(current.index - 1); });
  next.addEventListener('click', function () { show(current.index + 1); });
  closeBtn.addEventListener('click', close);
  box.addEventListener('click', function (e) {
    if (e.target === box || e.target.classList.contains('lb-stage')) close();
  });
  document.addEventListener('keydown', function (e) {
    if (box.hidden) {
      if (e.key === 'Escape' && links.classList.contains('open')) closeMenu();
      return;
    }
    if (e.key === 'Escape') close();
    if (e.key === 'ArrowLeft' && current.index > 0) show(current.index - 1);
    if (e.key === 'ArrowRight' && current.index < current.list.length - 1) show(current.index + 1);
  });

  // Deslizar en celular
  var touchX = null;
  box.addEventListener('touchstart', function (e) { touchX = e.touches[0].clientX; }, { passive: true });
  box.addEventListener('touchend', function (e) {
    if (touchX === null) return;
    var dx = e.changedTouches[0].clientX - touchX;
    if (dx > 50 && current.index > 0) show(current.index - 1);
    if (dx < -50 && current.index < current.list.length - 1) show(current.index + 1);
    touchX = null;
  });
})();
