(function () {
  'use strict';
  var S = window.SITE || {};
  var reduced = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var esc = function (t) { return String(t == null ? '' : t).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };

  /* Theme */
  document.documentElement.setAttribute('data-theme', S.theme === 'ember' ? 'ember' : 'navy');

  /* Links from config.js. Links with no value are hidden. */
  var wa = S.whatsappNumber ? 'https://wa.me/' + String(S.whatsappNumber).replace(/\D/g, '') : '';
  var mail = S.email ? 'mailto:' + S.email : '';
  var links = {
    portal: S.portalUrl,
    signin: S.portalUrl ? S.portalUrl + (/^https?:/.test(S.portalUrl) ? '' : '#signin') : '',
    register: S.portalUrl ? S.portalUrl + (/^https?:/.test(S.portalUrl) ? '' : '#register') : '',
    pdf: S.profilePdfUrl, email: mail, linkedin: S.linkedinUrl,
    credly: S.credlyUrl, mslearn: S.msLearnTranscriptUrl, whatsapp: wa,
    ask: wa || (S.email ? 'mailto:' + S.email + '?subject=' + encodeURIComponent('Question about training and certification') : '')
  };
  $$('[data-link]').forEach(function (a) {
    var url = links[a.getAttribute('data-link')];
    if (!url) { a.classList.add('is-hidden'); return; }
    a.href = url;
    if (/^https?:/.test(url)) { a.target = '_blank'; a.rel = 'noopener'; }
  });
  $$('[data-text="email"]').forEach(function (el) { el.textContent = S.email || ''; });
  var yr = $('#year'); if (yr) yr.textContent = new Date().getFullYear();

  /* Google Analytics (only when an ID is set) */
  function track(name) { if (window.gtag) window.gtag('event', name, { link_text: name }); }
  if (S.gaMeasurementId) {
    var g = document.createElement('script');
    g.async = true; g.src = 'https://www.googletagmanager.com/gtag/js?id=' + encodeURIComponent(S.gaMeasurementId);
    document.head.appendChild(g);
    window.dataLayer = window.dataLayer || [];
    window.gtag = function () { window.dataLayer.push(arguments); };
    window.gtag('js', new Date()); window.gtag('config', S.gaMeasurementId);
  }
  document.addEventListener('click', function (e) {
    var el = e.target.closest && e.target.closest('[data-track]');
    if (el) track(el.getAttribute('data-track'));
  });

  /* Mobile menu */
  var btn = $('#menuBtn'), menu = $('#menu');
  if (btn) {
    btn.addEventListener('click', function () {
      var open = menu.classList.toggle('open');
      btn.setAttribute('aria-expanded', open ? 'true' : 'false');
      btn.textContent = open ? 'Close' : 'Menu';
    });
    menu.addEventListener('click', function (e) {
      if (e.target.tagName === 'A') { menu.classList.remove('open'); btn.setAttribute('aria-expanded', 'false'); btn.textContent = 'Menu'; }
    });
  }

  /* Count-up numbers */
  function countUp() {
    $$('[data-count]').forEach(function (el) {
      var target = +el.getAttribute('data-count'), suf = el.getAttribute('data-suffix') || '';
      if (reduced) { el.textContent = target.toLocaleString('en-US') + suf; return; }
      var t0 = null;
      function step(now) {
        if (t0 === null) t0 = now;
        var t = Math.min(1, (now - t0) / 1800), e = 1 - Math.pow(1 - t, 3);
        el.textContent = Math.round(target * e).toLocaleString('en-US') + suf;
        if (t < 1) requestAnimationFrame(step);
      }
      el.textContent = '0' + suf;
      requestAnimationFrame(step);
    });
  }
  countUp();

  function getJSON(path) {
    return fetch(path, { cache: 'no-cache' }).then(function (r) { if (!r.ok) throw new Error(path); return r.json(); });
  }

  /* Courses */
  var state = { area: 'All', q: '', all: false }, DATA = null;
  function renderCourses() {
    if (!DATA) return;
    var C = DATA.courses, q = state.q.toLowerCase().trim();
    $$('.area').forEach(function (b) { b.setAttribute('aria-pressed', b.dataset.area === state.area ? 'true' : 'false'); });
    var match = C.filter(function (c) {
      return (state.area === 'All' || c.area === state.area) && (!q || (c.name + ' ' + c.code + ' ' + c.area).toLowerCase().indexOf(q) > -1);
    });
    var collapsed = state.area === 'All' && !q && !state.all;
    var shown = collapsed ? match.slice(0, 10) : match;
    $('#courseList').innerHTML = shown.length ? shown.map(function (c) {
      return '<li><span class="course-name">' + esc(c.name) + (c.new ? '<span class="tag-new">New</span>' : '') +
        '</span><span class="course-meta">' + esc(c.code) + ' · ' + esc(c.area) + '</span></li>';
    }).join('') : '<li class="empty">No course matches that search. I also build custom programmes, so ask me.</li>';
    var sa = $('#showAllBtn'); sa.hidden = !collapsed; sa.textContent = 'Show all ' + C.length + ' courses';
    $('#clearBtn').hidden = state.area === 'All' && !q;
    $('#countText').textContent = shown.length + ' of ' + C.length + ' courses shown.';
  }
  getJSON('data/courses.json').then(function (d) {
    DATA = d;
    $('#courseTotal').textContent = d.courses.length;
    $('#areas').innerHTML = d.areas.map(function (a) {
      var n = d.courses.filter(function (c) { return c.area === a.name; }).length;
      return '<button type="button" class="area" data-area="' + esc(a.name) + '" aria-pressed="false">' +
        '<span class="area-top"><span class="area-name">' + esc(a.name) + '</span><span class="area-count">' + n + ' courses</span></span>' +
        '<span class="area-sum">' + esc(a.summary) + '</span></button>';
    }).join('');
    $$('.area').forEach(function (b) {
      b.addEventListener('click', function () {
        state.area = state.area === b.dataset.area ? 'All' : b.dataset.area; state.q = ''; $('#q').value = ''; state.all = false;
        track('area_' + b.dataset.area.toLowerCase().replace(/[^a-z]+/g, '_'));
        renderCourses();
      });
    });
    renderCourses();
  }).catch(function () { $('#courseList').innerHTML = '<li class="empty">The course list could not load. Please refresh the page.</li>'; });
  $('#q').addEventListener('input', function (e) { state.q = e.target.value; renderCourses(); });
  $('#clearBtn').addEventListener('click', function () { state.area = 'All'; state.q = ''; $('#q').value = ''; state.all = false; renderCourses(); });
  $('#showAllBtn').addEventListener('click', function () { state.all = true; renderCourses(); });

  /* Badges */
  getJSON('data/badges.json').then(function (d) {
    var html = d.badges.map(function (b) {
      return '<a class="badge" href="' + esc(links.credly || '#creds') + '"' + (links.credly ? ' target="_blank" rel="noopener"' : '') + ' data-track="credly_badge">' +
        '<img class="badge-img" src="' + esc(b.image) + '" alt="' + esc(b.name + ' badge, ' + b.issuer) + '" width="112" height="112" loading="lazy">' +
        '<span class="badge-name">' + esc(b.name) + '</span><span class="badge-issuer">' + esc(b.issuer) + '</span></a>';
    }).join('');
    var track = $('#badgeTrack');
    track.innerHTML = html + (reduced ? '' : html.replace(/<a class="badge"/g, '<a class="badge" aria-hidden="true" tabindex="-1"'));
    $$('.badge-img', track).forEach(function (img) {
      img.addEventListener('error', function () {
        var f = document.createElement('span'); f.className = 'badge-fallback'; f.textContent = 'Badge';
        img.replaceWith(f);
      });
    });
  }).catch(function () { $('#badgeStrip').hidden = true; });

  /* Deliveries: top line + Active delivery section */
  var line = $('#topline');
  function fallbackLine() { line.innerHTML = '<a href="#how" class="lnk">Now taking bookings ›</a>'; }
  getJSON('data/deliveries.json').then(function (d) {
    var up = d.upcoming || [], rec = d.recent || [];
    if (up.length) {
      var i = 0;
      var show = function () {
        var u = up[i % up.length];
        line.innerHTML = '<a href="#delivery" class="swap"><b>Upcoming delivery</b> · ' + esc(u.month) + ' · ' + esc(u.course) + ' · <i>Private corporate session</i></a>';
        i++;
      };
      show();
      if (up.length > 1) setInterval(show, 4500);
    } else { fallbackLine(); }
    if (up.length || rec.length) {
      var li = function (x) { return '<li><span class="when">' + esc(x.month) + '</span><span class="what">' + esc(x.course) + (x.detail ? ' · ' + esc(x.detail) : '') + '</span></li>'; };
      $('#upcomingList').innerHTML = up.map(li).join('');
      $('#recentList').innerHTML = rec.map(li).join('');
      $('#upcomingCol').hidden = !up.length;
      $('#recentCol').hidden = !rec.length;
      if (!up.length || !rec.length) $('#deliveryCols').style.gridTemplateColumns = '1fr';
      $('#delivery').hidden = false;
    }
  }).catch(fallbackLine);
})();
