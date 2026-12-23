/* Shared by every page: theme, distances, split-flap text, blog filters. */
(function () {
  var root = document.documentElement;

  var Site = window.Site = {
    calm: matchMedia('(prefers-reduced-motion: reduce)').matches,
    HUB: { lat: 37.62, lon: -122.38 },
    AIRPORTS: { SFO: [37.62, -122.38], SJC: [37.36, -121.93], OAK: [37.72, -122.22], MIA: [25.79, -80.29], ORD: [41.98, -87.9] },
    rad: function (d) { return d * Math.PI / 180; },

    /* Distance in miles and compass bearing from SFO. */
    fromHub: function (lat, lon) {
      var a0 = Site.rad(Site.HUB.lat), a = Site.rad(lat), b = Site.rad(lon - Site.HUB.lon);
      var cosc = Math.sin(a0) * Math.sin(a) + Math.cos(a0) * Math.cos(a) * Math.cos(b);
      return {
        miles: Math.acos(Math.max(-1, Math.min(1, cosc))) * 3958.8,
        bearing: Math.atan2(Math.sin(b) * Math.cos(a),
          Math.cos(a0) * Math.sin(a) - Math.sin(a0) * Math.cos(a) * Math.cos(b))
      };
    },

    /* Miles from the airport a trip left from, or null if it wasn't a flight. */
    miles: function (from, lat, lon) {
      var o = Site.AIRPORTS[from];
      if (!o) return null;
      var a = Site.rad(o[0]), b = Site.rad(lat), dl = Site.rad(lon - o[1]);
      return Math.round(Math.acos(Math.min(1, Math.sin(a) * Math.sin(b) + Math.cos(a) * Math.cos(b) * Math.cos(dl))) * 3958.8);
    },

    /* Split-flap cells. Each <i> cycles through a few letters, then lands. */
    cells: function (el, n) {
      el.textContent = '';
      var out = [];
      for (var i = 0; i < n; i++) {
        var c = document.createElement('i');
        c.textContent = '\u00a0';
        el.appendChild(c);
        out.push(c);
      }
      return out;
    },
    write: function (cells, text, delay) {
      text = String(text).toUpperCase();
      for (var i = 0; i < cells.length; i++) flap(cells[i], text[i] && text[i] !== ' ' ? text[i] : '\u00a0', (delay || 0) + i * 14);
    }
  };

  var GLYPHS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789', live = new Map(), running = false;
  function flap(cell, ch, delay) {
    if (cell.target === ch) return;
    cell.target = ch;
    if (Site.calm) { cell.textContent = ch; return; }
    var start = performance.now() + delay;
    live.set(cell, { ch: ch, at: start, end: start + 130 + Math.random() * 210 });
    if (!running) { running = true; requestAnimationFrame(tick); }
  }
  function tick(now) {
    live.forEach(function (s, cell) {
      if (now < s.at) return;
      s.at = now + 42;
      if (now < s.end) {
        cell.textContent = GLYPHS[Math.floor(Math.random() * GLYPHS.length)];
        cell.classList.toggle('turn');
      } else {
        cell.textContent = s.ch;
        cell.className = '';
        live.delete(cell);
      }
    });
    if (live.size) requestAnimationFrame(tick); else running = false;
  }

  document.querySelectorAll('[data-flaps]').forEach(function (el) {
    var text = el.textContent.trim();
    el.setAttribute('role', 'img');
    el.setAttribute('aria-label', text);
    Site.write(Site.cells(el, text.length), text, 200);
  });

  /* Theme */
  var toggle = document.getElementById('theme-toggle');
  if (toggle) toggle.addEventListener('click', function () {
    var next = root.dataset.theme === 'dark' ? 'light' : 'dark';
    root.dataset.theme = next;
    try { localStorage.setItem('theme', next); } catch (e) {}
  });

  /* Post header: miles flown */
  var route = document.querySelector('.route');
  if (route) {
    var mi = Site.miles(route.dataset.from, +route.dataset.lat, +route.dataset.lon);
    if (mi) route.querySelector('.route-miles').textContent = mi.toLocaleString('en-US') + ' miles';
  }

  /* Blog filters, shareable as blog.html#wedding */
  var filters = document.querySelectorAll('[data-filter]');
  if (filters.length) {
    var apply = function (kind) {
      filters.forEach(function (b) { b.setAttribute('aria-pressed', String(b.dataset.filter === kind)); });
      document.querySelectorAll('.year').forEach(function (y) {
        var any = false;
        y.querySelectorAll('li').forEach(function (li) {
          var show = kind === 'all' || li.dataset.kind === kind;
          li.hidden = !show;
          any = any || show;
        });
        y.hidden = !any;
      });
    };
    var fromHash = function () {
      var k = location.hash.slice(1);
      return document.querySelector('[data-filter="' + (/^[a-z]+$/.test(k) ? k : 'all') + '"]') ? k || 'all' : 'all';
    };
    filters.forEach(function (b) {
      b.addEventListener('click', function () {
        apply(b.dataset.filter);
        history.replaceState(null, '', b.dataset.filter === 'all' ? location.pathname : '#' + b.dataset.filter);
      });
    });
    addEventListener('hashchange', function () { apply(fromHash()); });
    apply(fromHash());
  }
})();
