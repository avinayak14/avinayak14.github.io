/* Home page: the departures board and the map behind it. */
(function () {
  var trips = JSON.parse(document.getElementById('trips-data').textContent);
  var list = document.getElementById('board-rows');
  var status = document.getElementById('board-status');
  var newer = document.getElementById('newer'), older = document.getElementById('older');
  var small = matchMedia('(max-width: 700px)');
  var COLS = [['date', 9], ['from', 3], ['to', 13], ['code', 3], ['mi', 5], ['rem', 22]];
  var page = 0, per = small.matches ? 6 : 8, rows = [];

  trips.sort(function (a, b) { return a.iso < b.iso ? 1 : -1; });

  /* A trip that hasn't left yet says so, until the day it does. */
  var today = new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Los_Angeles' }).format(new Date());
  trips.forEach(function (t) { if (!t.remark && t.iso > today) t.remark = 'Upcoming'; });

  /* Same projection the map dots were drawn with: straight lines from SFO,
     with distance compressed so nearby trips stay legible. */
  function project(lat, lon) {
    var h = Site.fromHub(lat, lon), r = 500 * Math.pow(h.miles / 9600, 0.6);
    return { x: r * Math.sin(h.bearing), y: -r * Math.cos(h.bearing) };
  }
  trips.forEach(function (t) {
    var p = project(t.lat, t.lon), a = Site.AIRPORTS[t.from];
    /* Bay Area trips start at the hub; a connecting leg starts where it began. */
    var o = a && !/^(SFO|SJC|OAK)$/.test(t.from) ? project(a[0], a[1]) : { x: 0, y: 0 };
    t.miles = Site.miles(t.from, t.lat, t.lon);
    t.x = p.x; t.y = p.y; t.x0 = o.x; t.y0 = o.y;
    t.deg = Math.atan2(t.x - t.x0, t.y0 - t.y) * 180 / Math.PI;
  });

  /* ---------- Map ---------- */
  var NS = 'http://www.w3.org/2000/svg';
  var map = document.getElementById('map'), routes = document.getElementById('routes');
  var label = document.getElementById('map-label'), plane = document.getElementById('map-plane');
  var flight, current;

  function svg(tag, attrs, parent) {
    var el = document.createElementNS(NS, tag);
    for (var k in attrs) el.setAttribute(k, attrs[k]);
    return parent.appendChild(el);
  }
  trips.forEach(function (t, i) {
    t.route = svg('g', { 'class': 'route-g' }, routes);
    var len = Math.hypot(t.x - t.x0, t.y - t.y0);
    var line = svg('line', { x1: t.x0.toFixed(1), y1: t.y0.toFixed(1), x2: t.x.toFixed(1), y2: t.y.toFixed(1), 'class': 'route-l' }, t.route);
    line.style.setProperty('--len', len.toFixed(0));
    line.style.animationDelay = (300 + (trips.length - i) * 45) + 'ms';
  });
  trips.forEach(function (t) {
    t.pin = svg('g', { 'class': 'pin', transform: 'translate(' + t.x.toFixed(1) + ' ' + t.y.toFixed(1) + ')' }, routes);
    svg('circle', { r: 14, 'class': 'pin-hit' }, t.pin);
    svg('circle', { r: 5.5, 'class': 'pin-dot' }, t.pin);
    t.pin.addEventListener('pointerenter', function () { show(t); });
    if (t.url) t.pin.addEventListener('click', function () { location.href = t.url; });
  });

  function show(t) {
    if (!t || t === current) return;
    if (current) { current.route.classList.remove('on'); current.pin.classList.remove('on'); }
    current = t;
    t.route.classList.add('on');
    t.pin.classList.add('on');
    routes.appendChild(t.route);
    routes.appendChild(t.pin);
    if (t.url) label.href = t.url; else label.removeAttribute('href');
    label.textContent = '';
    var b = document.createElement('strong');
    b.textContent = t.to;
    label.append(b, t.miles ? t.miles.toLocaleString('en-US') + ' mi' : 'by car');
    label.style.left = ((t.x + 510) / 1020 * 100) + '%';
    label.style.top = ((t.y + 510) / 730 * 100) + '%';
    label.classList.toggle('flip', t.x > 180);
    label.classList.toggle('below', t.y < -400);
    rows.forEach(function (r) { r.a.classList.toggle('on', r.trip === t); });
    if (flight) flight.cancel();
    var at = function (f) { return 'translate(' + (t.x0 + (t.x - t.x0) * f) + 'px,' + (t.y0 + (t.y - t.y0) * f) + 'px) rotate(' + t.deg + 'deg) scale(1.25) translate(-12px,-12px)'; };
    plane.style.transform = at(0.55);
    if (!Site.calm) flight = plane.animate([{ transform: at(0.04), opacity: 0 }, { opacity: 1, offset: 0.2 }, { transform: at(0.55), opacity: 1 }], { duration: 900, easing: 'cubic-bezier(.2,.7,.2,1)' });
  }

  /* The globe follows the actual time of day in San Francisco. */
  var clock = Site.cells(document.getElementById('clock'), 5);
  function time() {
    var p = new Intl.DateTimeFormat('en-GB', { timeZone: 'America/Los_Angeles', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).format(new Date());
    var h = +p.slice(0, 2);
    Site.write(clock, p, 0);
    document.getElementById('clock').setAttribute('aria-label', p);
    map.dataset.phase = h < 5 || h >= 20 ? 'night' : h < 8 ? 'dawn' : h < 17 ? 'day' : 'dusk';
  }
  document.getElementById('clock').setAttribute('role', 'img');
  time();
  setInterval(time, 15000);

  /* ---------- Board ---------- */
  function build() {
    list.textContent = '';
    rows = [];
    for (var r = 0; r < per; r++) (function () {
      var li = document.createElement('li'), a = document.createElement('a'), row = { a: a, cols: {} };
      a.className = 'row';
      COLS.forEach(function (c) {
        var s = document.createElement('span');
        s.className = 'flaps c-' + c[0];
        s.setAttribute('aria-hidden', 'true');
        row.cols[c[0]] = Site.cells(s, c[1]);
        a.appendChild(s);
      });
      a.addEventListener('pointerenter', function () { show(row.trip); });
      a.addEventListener('focus', function () { show(row.trip); });
      li.appendChild(a);
      list.appendChild(li);
      rows.push(row);
    })();
  }

  function render(pick) {
    var pages = Math.ceil(trips.length / per);
    page = Math.max(0, Math.min(page, pages - 1));
    rows.forEach(function (row, i) {
      var t = row.trip = trips[page * per + i], d = i * 55;
      if (t) {
        row.a.removeAttribute('aria-hidden');
        if (t.url) {
          row.a.href = t.url;
          row.a.removeAttribute('role');
          row.a.setAttribute('aria-label', t.title + ': ' + t.to + ', ' + t.region + ', ' + t.day + '. ' + t.remark);
        } else {
          row.a.removeAttribute('href');
          row.a.setAttribute('role', 'img');
          row.a.setAttribute('aria-label', t.to + ', ' + t.region + ', ' + t.day + (t.remark ? '. ' + t.remark : ''));
        }
      } else {
        row.a.removeAttribute('href');
        row.a.removeAttribute('aria-label');
        row.a.setAttribute('aria-hidden', 'true');
      }
      var mi = t && t.miles ? t.miles.toLocaleString('en-US') : '';
      Site.write(row.cols.date, t ? t.date : '', d);
      Site.write(row.cols.from, t ? t.from : '', d + 40);
      Site.write(row.cols.to, t ? t.to : '', d + 80);
      Site.write(row.cols.code, t ? t.code : '', d + 180);
      Site.write(row.cols.mi, mi ? '     '.slice(mi.length) + mi : '', d + 220);
      Site.write(row.cols.rem, t ? t.remark : '', d + 280);
    });
    newer.disabled = page === 0;
    older.disabled = page >= pages - 1;
    status.textContent = 'Page ' + (page + 1) + ' of ' + pages;
    current = current && (current.route.classList.remove('on'), current.pin.classList.remove('on'), null);
    show(pick || trips[page * per]);
  }

  newer.addEventListener('click', function () { page--; render(); });
  older.addEventListener('click', function () { page++; render(); });
  document.getElementById('surprise').addEventListener('click', function () {
    var t;
    do { t = trips[Math.floor(Math.random() * trips.length)]; } while (t === current || !t.url);
    page = Math.floor(trips.indexOf(t) / per);
    render(t);
    status.textContent = 'Now boarding: ' + t.title;
    rows.forEach(function (r) { if (r.trip === t) r.a.focus({ preventScroll: true }); });
  });
  small.addEventListener('change', function () {
    var first = page * per;
    per = small.matches ? 6 : 8;
    page = Math.floor(first / per);
    build();
    render();
  });

  build();
  render();
})();
