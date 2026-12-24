(function () {
  'use strict';
  var reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  var desktop = matchMedia('(min-width: 1000px) and (pointer: fine)').matches;
  var body = document.body, cfg = window.SITE || {};
  var $ = function (s, c) { return (c || document).querySelector(s); };
  var $$ = function (s, c) { return Array.prototype.slice.call((c || document).querySelectorAll(s)); };

  // Menu
  var burger = $('.burger'), nav = $('#nav');
  function menu(open) { burger.setAttribute('aria-expanded', open); nav.classList.toggle('open', open); }
  burger.addEventListener('click', function () { menu(burger.getAttribute('aria-expanded') !== 'true'); });
  nav.addEventListener('click', function (e) { if (e.target.closest('a')) menu(false); });
  addEventListener('keydown', function (e) { if (e.key === 'Escape') menu(false); });

  // Header shadow and reading progress
  var header = $('.header'), bar = $('.progress');
  function onScroll() {
    var max = document.documentElement.scrollHeight - innerHeight;
    bar.style.transform = 'scaleX(' + (max > 0 ? Math.min(scrollY / max, 1) : 0) + ')';
    header.classList.toggle('stuck', scrollY > 10);
  }
  addEventListener('scroll', onScroll, { passive: true }); onScroll();

  // Legal dialogs and LinkedIn
  $$('[data-open]').forEach(function (b) {
    b.addEventListener('click', function () { document.getElementById(b.dataset.open).showModal(); });
  });
  if (cfg.linkedin) $$('[data-linkedin]').forEach(function (a) { a.href = cfg.linkedin; a.hidden = false; });

  // Enquiry form (AJAX)
  var form = $('.form');
  if (form) form.addEventListener('submit', function (e) {
    e.preventDefault();
    var status = $('.status', form), firstBad = null;
    $$('input,select,textarea', form).forEach(function (f) {
      var note = f.parentNode.querySelector('small');
      if (!note) return;
      var ok = f.checkValidity() && !(f.required && f.type !== 'checkbox' && !f.value.trim());
      note.textContent = ok ? '' : f.type === 'email' ? 'Enter a valid email address.' :
        f.type === 'url' ? 'Start the address with https://' :
        f.type === 'checkbox' ? 'Tick the box to continue.' : 'Fill in this field.';
      f.setAttribute('aria-invalid', !ok);
      if (!ok && !firstBad) firstBad = f;
    });
    status.className = 'status';
    if (firstBad) { status.textContent = 'Check the marked fields.'; firstBad.focus(); return; }
    if (form.company_url_2.value) return; // spam trap
    if (!cfg.formEndpoint) {
      status.textContent = 'Your enquiry was not sent: the form is not connected yet (set formEndpoint in assets/js/config.js).';
      status.classList.add('bad'); return;
    }
    var btn = $('button[type=submit]', form);
    btn.disabled = true; status.textContent = 'Sending…';
    fetch(cfg.formEndpoint, { method: 'POST', body: new FormData(form), headers: { Accept: 'application/json' } })
      .then(function (r) {
        if (!r.ok) throw new Error();
        form.reset(); status.textContent = 'Enquiry sent. We will contact you.'; status.classList.add('good');
      })
      .catch(function () { status.textContent = 'Your enquiry was not sent. Check your connection and try again.'; status.classList.add('bad'); })
      .then(function () { btn.disabled = false; });
  });

  if (reduce) return; // no motion libraries for reduced-motion users

  function motion() {
    // simpleParallax: depth inside artwork frames
    if (window.simpleParallax) {
      // Photos get a smaller scale so people and machines are not cropped.
      [['.art:not(.photo) img.px', 1.15], ['.art.photo:not(.tall):not(.banner) img.px', 1.06]].forEach(function (g) {
        var list = document.querySelectorAll(g[0]);
        if (list.length) new simpleParallax(list, { scale: g[1], delay: 0.4, transition: 'cubic-bezier(0,0,0,1)' });
      });
    }

    // Smooth scrolling: luxy.js on most pages, Rolly (native mode) on Industries.
    // Desktop only, so touch devices keep their normal scroll.
    if (desktop && body.dataset.scroll === 'luxy' && window.luxy) {
      luxy.init({ wrapper: '#luxy', wrapperSpeed: 0.1 });
    }
    if (desktop && body.dataset.scroll === 'rolly' && window.rolly) {
      var smooth = rolly({ view: $('#rolly-view'), native: true, preload: false, ease: 0.1 });
      smooth.init();
      if (window.ResizeObserver) new ResizeObserver(function () { smooth.update(); }).observe($('.scene'));
    }

    // Both libraries fix the page wrapper in place, so the browser can no longer
    // jump to anchors or focused fields by itself. Do it here.
    var view = $('.view');
    function jump(el) {
      // Offset inside the moving element, minus the 80px fixed header (Rolly's scene already starts below it).
      var scene = $('.scene'), moving = scene || view;
      scrollTo(0, el.getBoundingClientRect().top - moving.getBoundingClientRect().top - (scene ? 0 : 80));
    }
    if (desktop) {
      document.addEventListener('click', function (e) {
        var a = e.target.closest('a[href*="#"]');
        if (!a || a.pathname !== location.pathname || !a.hash) return;
        var el = $(a.hash);
        if (el) { e.preventDefault(); history.pushState(null, '', a.hash); jump(el); }
      });
      addEventListener('popstate', function () { if (location.hash && $(location.hash)) jump($(location.hash)); });
      view.addEventListener('focusin', function (e) {
        var r = e.target.getBoundingClientRect();
        if (r.top < 90 || r.bottom > innerHeight) scrollTo(0, scrollY + r.top - innerHeight / 3);
      });
      if (location.hash && $(location.hash)) setTimeout(function () { jump($(location.hash)); }, 150);
    }

    // lax.js: scroll-linked motion
    if (window.lax) {
      lax.init();
      lax.addDriver('scrollY', function () { return window.scrollY; });
      if ($('.orbit')) lax.addElements('.orbit', { scrollY: { rotate: [[0, 1400], [-18, 70]] } });
      $$('.drift-line').forEach(function (el, i) {
        el.id = 'drift' + i;
        lax.addElements('#drift' + i, { scrollY: { translateX: [['elInY', 'elOutY'], [0, -420]] } });
      });
      $$('.track').forEach(function (el, i) {
        el.id = 'track' + i;
        lax.addElements('#track' + i, { scrollY: { scaleX: [['elInY+100', 'elCenterY'], [0.05, 1]] } });
      });
      if ($('.arcs')) lax.addElements('.arcs', { scrollY: { rotate: [['elInY', 'elOutY'], [-20, 25]] } });
    }
  }
  if (document.readyState === 'complete') motion(); else addEventListener('load', motion);
})();
