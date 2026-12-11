(function () {
  'use strict';
  var S = window.SITE || {};
  var API = S.portalApiUrl;
  var $ = function (id) { return document.getElementById(id); };
  var esc = function (t) { return String(t == null ? '' : t).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
  document.documentElement.setAttribute('data-theme', S.theme === 'navy' ? 'navy' : 'ember');

  /* ---------- Shared bits: links, footer, menu, analytics ---------- */
  var wa = S.whatsappNumber ? 'https://wa.me/' + String(S.whatsappNumber).replace(/\D/g, '') : '';
  var links = { email: S.email ? 'mailto:' + S.email : '', linkedin: S.linkedinUrl, whatsapp: wa };
  Array.prototype.forEach.call(document.querySelectorAll('[data-link]'), function (a) {
    var url = links[a.getAttribute('data-link')];
    if (!url) { a.classList.add('is-hidden'); return; }
    a.href = url; if (/^https?:/.test(url)) { a.target = '_blank'; a.rel = 'noopener'; }
  });
  Array.prototype.forEach.call(document.querySelectorAll('[data-text="email"]'), function (el) { el.textContent = S.email || ''; });
  $('year').textContent = new Date().getFullYear();
  function track(name) { if (window.gtag) window.gtag('event', name); }
  if (S.gaMeasurementId) {
    var g = document.createElement('script'); g.async = true;
    g.src = 'https://www.googletagmanager.com/gtag/js?id=' + encodeURIComponent(S.gaMeasurementId);
    document.head.appendChild(g);
    window.dataLayer = window.dataLayer || [];
    window.gtag = function () { window.dataLayer.push(arguments); };
    window.gtag('js', new Date()); window.gtag('config', S.gaMeasurementId);
  }
  document.addEventListener('click', function (e) { var el = e.target.closest && e.target.closest('[data-track]'); if (el) track(el.getAttribute('data-track')); });
  var mb = $('menuBtn'), menu = $('menu');
  mb.addEventListener('click', function () { var o = menu.classList.toggle('open'); mb.setAttribute('aria-expanded', o); mb.textContent = o ? 'Close' : 'Menu'; });

  /* ---------- Messages and API calls ---------- */
  function say(id, text, err) { var m = $(id); m.textContent = text || ''; m.hidden = !text; m.className = 'pmsg' + (err ? ' err' : ''); }
  function call(action, payload, btn) {
    if (btn) btn.disabled = true;
    var body = Object.assign({ action: action }, payload || {});
    return fetch(API, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify(body), redirect: 'follow' })
      .then(function (r) { return r.json(); })
      .catch(function () { throw new Error('Could not reach the portal. Please check your connection and try again.'); })
      .then(function (res) {
        if (btn) btn.disabled = false;
        if (!res.ok) {
          if (res.error === 'SESSION') { signedOut(); say('sMsg', 'Your session has ended. Please sign in again.', true); throw new Error('SESSION'); }
          throw new Error(res.error || 'Something went wrong. Please try again.');
        }
        return res.data;
      }, function (e) { if (btn) btn.disabled = false; throw e; });
  }
  function fail(id) { return function (e) { if (e.message !== 'SESSION') say(id, e.message, true); }; }

  /* ---------- Session (kept in this browser for up to 6 hours) ---------- */
  var token = null;
  function store(s) {
    try { if (s) localStorage.setItem('top', JSON.stringify(Object.assign({ at: Date.now() }, s))); else localStorage.removeItem('top'); } catch (e) {}
  }
  function saved() {
    try { var s = JSON.parse(localStorage.getItem('top') || 'null'); return s && s.token && Date.now() - s.at < 6 * 3600 * 1000 ? s : null; } catch (e) { return null; }
  }

  /* ---------- Register ---------- */
  $('regForm').addEventListener('submit', function (e) {
    e.preventDefault();
    var f = { company: $('rCompany').value, contact: $('rContact').value, email: $('rEmail').value, phone: $('rPhone').value,
              country: $('rCountry').value, interests: $('rInterests').value, consent: $('rConsent').checked };
    say('rMsg', 'Sending…');
    call('register', { form: f }, $('regBtn')).then(function (m) { say('rMsg', m); track('register_submitted'); $('regForm').reset(); }, fail('rMsg'));
  });

  /* ---------- Sign in ---------- */
  $('s1').addEventListener('submit', function (e) {
    e.preventDefault();
    var em = $('sEmail').value.trim(); if (!em) { say('sMsg', 'Please enter your email.', true); return; }
    say('sMsg', 'Sending…');
    call('requestCode', { email: em }, $('codeBtn')).then(function (m) { say('sMsg', m); $('s1').hidden = true; $('s2').hidden = false; $('sCode').focus(); }, fail('sMsg'));
  });
  $('s2').addEventListener('submit', function (e) {
    e.preventDefault();
    say('sMsg', 'Checking…');
    call('verifyCode', { email: $('sEmail').value.trim(), code: $('sCode').value.trim() }, $('inBtn'))
      .then(function (s) { store(s); track('sign_in_success'); signedIn(s); }, fail('sMsg'));
  });
  $('diffBtn').addEventListener('click', function () { $('s2').hidden = true; $('s1').hidden = false; say('sMsg', ''); });
  $('outBtn').addEventListener('click', function () { if (token) call('signOut', { token: token }).catch(function () {}); signedOut(); });

  function signedIn(s) {
    token = s.token;
    $('vOut').hidden = true; $('vIn').hidden = false; $('outBtn').hidden = false;
    $('who').textContent = s.company || '';
    $('hello').textContent = 'Welcome, ' + (s.contact || '');
    say('sMsg', ''); tab('Avail'); window.scrollTo(0, 0);
  }
  function signedOut() {
    token = null; store(null);
    $('vOut').hidden = false; $('vIn').hidden = true; $('outBtn').hidden = true; $('who').textContent = '';
    $('s1').hidden = false; $('s2').hidden = true; $('sCode').value = '';
  }

  /* ---------- Tabs ---------- */
  function tab(n) {
    ['Avail', 'Req', 'Docs'].forEach(function (x) { $('t' + x).setAttribute('aria-selected', x === n ? 'true' : 'false'); $('p' + x).hidden = x !== n; });
    if (n === 'Avail') loadAvail(); if (n === 'Req') loadReq(); if (n === 'Docs') loadDocs();
  }
  ['Avail', 'Req', 'Docs'].forEach(function (x) { $('t' + x).addEventListener('click', function () { tab(x); }); });

  /* ---------- Availability ---------- */
  var avail = null, cursor = null, selected = {};
  function setOf(a) { var o = {}; (a || []).forEach(function (d) { o[d] = 1; }); return o; }
  function key(d) { return d.getFullYear() + '-' + ('0' + (d.getMonth() + 1)).slice(-2) + '-' + ('0' + d.getDate()).slice(-2); }
  function loadAvail() {
    call('getAvailability', { token: token }).then(function (a) {
      avail = a; avail.na = setOf(a.notAvailable); avail.hold = setOf(a.onHold); avail.bk = setOf(a.booked);
      var m = a.mine || {}; avail.mReq = setOf(m.requested); avail.mHold = setOf(m.hold); avail.mBk = setOf(m.booked);
      if (!cursor) { var p = a.start.split('-'); cursor = new Date(+p[0], +p[1] - 1, 1); }
      draw();
    }, fail('bMsg'));
  }
  function dayState(k) {
    if (k < avail.start || k > avail.end) return ['na', 'Not available'];
    if (avail.mBk[k]) return ['booked mine', 'Your booking'];
    if (avail.bk[k]) return ['booked', 'Booked'];
    if (avail.mHold[k]) return ['hold mine', 'Your hold'];
    if (avail.hold[k]) return ['hold', 'On hold'];
    if (avail.na[k]) return ['na', 'Not available'];
    if (avail.mReq[k]) return ['req mine', 'Requested'];
    return ['av', 'Available'];
  }
  function draw() {
    var y = cursor.getFullYear(), m = cursor.getMonth();
    $('monthLbl').textContent = cursor.toLocaleString('en-GB', { month: 'long', year: 'numeric' });
    var startCol = (new Date(y, m, 1).getDay() + 6) % 7, days = new Date(y, m + 1, 0).getDate();
    var h = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map(function (d) { return '<div class="dow">' + d + '</div>'; }).join('');
    for (var i = 0; i < startCol; i++) h += '<div class="day blank"></div>';
    for (var d = 1; d <= days; d++) {
      var k = key(new Date(y, m, d)), st = dayState(k), ok = st[0] === 'av';
      var cls = selected[k] ? 'sel' : st[0], lbl = selected[k] ? 'Selected' : st[1];
      h += '<button type="button" class="day ' + cls + '" data-k="' + k + '"' + (ok ? '' : ' disabled') + ' aria-pressed="' + (selected[k] ? 'true' : 'false') + '" aria-label="' + k + ' ' + lbl + '">' + d + '<small>' + lbl + '</small></button>';
    }
    $('cal').innerHTML = h;
    $('prevBtn').disabled = key(new Date(y, m, 1)) <= avail.start.slice(0, 8) + '01';
    $('nextBtn').disabled = key(new Date(y, m + 1, 1)) > avail.end;
    var keys = Object.keys(selected).sort(), n = keys.length;
    $('selInfo').textContent = n ? n + ' day' + (n > 1 ? 's' : '') + ' selected: ' + keys.map(function (k) { var p = k.split('-'); return new Date(+p[0], +p[1] - 1, +p[2]).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' }); }).join(', ') : 'Select available days on the calendar.';
    $('bBtn').disabled = !n;
  }
  $('cal').addEventListener('click', function (e) {
    var b = e.target.closest('button.day'); if (!b || b.disabled) return;
    var k = b.getAttribute('data-k'); if (selected[k]) delete selected[k]; else selected[k] = 1; draw();
  });
  $('prevBtn').addEventListener('click', function () { cursor = new Date(cursor.getFullYear(), cursor.getMonth() - 1, 1); draw(); });
  $('nextBtn').addEventListener('click', function () { cursor = new Date(cursor.getFullYear(), cursor.getMonth() + 1, 1); draw(); });
  $('bForm').addEventListener('submit', function (e) {
    e.preventDefault();
    say('bMsg', 'Sending your request…');
    call('requestSoftBlock', { token: token, dates: Object.keys(selected).sort(), course: $('bCourse').value, notes: $('bNotes').value }, $('bBtn'))
      .then(function (m) { say('bMsg', m); track('soft_block_requested'); selected = {}; $('bForm').reset(); loadAvail(); }, fail('bMsg'));
  });

  /* ---------- My requests ---------- */
  function loadReq() {
    $('reqBody').innerHTML = '<tr><td colspan="5" class="empty">Loading…</td></tr>';
    call('myRequests', { token: token }).then(function (rows) {
      $('reqBody').innerHTML = rows.length ? rows.map(function (r) {
        return '<tr><td>' + esc(r.id) + '</td><td>' + esc(r.dates) + '</td><td>' + esc(r.course) + '</td><td>' + esc(r.requested) +
          '</td><td><span class="status ' + esc(String(r.status).replace(/\s/g, '-')) + '">' + esc(r.status) + '</span></td></tr>';
      }).join('') : '<tr><td colspan="5" class="empty">No requests yet.</td></tr>';
    }, function (e) { if (e.message !== 'SESSION') $('reqBody').innerHTML = '<tr><td colspan="5" class="empty">' + esc(e.message) + '</td></tr>'; });
  }

  /* ---------- Documents ---------- */
  function loadDocs() {
    $('docBody').innerHTML = '<tr><td colspan="3" class="empty">Loading…</td></tr>';
    call('getDocuments', { token: token }).then(function (files) {
      $('docBody').innerHTML = files.length ? files.map(function (f) {
        return '<tr><td>' + esc(f.name) + '</td><td>' + (f.size / 1048576).toFixed(1) + ' MB</td><td class="act">' +
          '<button type="button" class="btn btn-primary btn-sm" data-dl="' + esc(f.id) + '">Download</button>' +
          '<button type="button" class="btn btn-outline btn-sm" data-em="' + esc(f.id) + '">Email to me</button></td></tr>';
      }).join('') : '<tr><td colspan="3" class="empty">No documents have been shared with your account yet.</td></tr>';
    }, fail('dMsg'));
  }
  $('docBody').addEventListener('click', function (e) {
    var b = e.target.closest('button'); if (!b) return;
    if (b.dataset.dl) {
      say('dMsg', 'Preparing download…');
      call('downloadDoc', { token: token, fileId: b.dataset.dl }, b).then(function (f) {
        var bin = atob(f.data), arr = new Uint8Array(bin.length); for (var i = 0; i < bin.length; i++) arr[i] = bin.charCodeAt(i);
        var a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([arr], { type: f.mime })); a.download = f.name;
        document.body.appendChild(a); a.click(); a.remove(); say('dMsg', 'Downloaded ' + f.name + '.'); track('document_download');
      }, fail('dMsg'));
    } else if (b.dataset.em) {
      say('dMsg', 'Sending…');
      call('emailDoc', { token: token, fileId: b.dataset.em }, b).then(function (m) { say('dMsg', m); track('document_email'); }, fail('dMsg'));
    }
  });

  /* ---------- Start ---------- */
  if (!API) { say('sMsg', 'The portal is not configured yet.', true); return; }
  var s = saved();
  if (s) signedIn(s);
  else if (location.hash === '#register') { $('rCompany').focus({ preventScroll: true }); $('register').scrollIntoView(); }
  else if (location.hash === '#signin') { $('sEmail').focus({ preventScroll: true }); $('signin').scrollIntoView(); }
})();
