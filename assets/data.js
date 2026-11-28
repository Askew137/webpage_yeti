/* Načítá data/clenove.csv (časová osa), data/koncerty.csv (koncerty) a data/historie.csv (příběh kapely) a vykresluje je do stránky. */
(function () {
  'use strict';

  /* ---------- CSV ---------- */
  function decode(buf) {
    try { return new TextDecoder('utf-8', { fatal: true }).decode(buf); }
    catch (e) { return new TextDecoder('windows-1250').decode(buf); } // starší Excel
  }

  function parseCSV(text) {
    text = text.replace(/^﻿/, '');
    var first = text.split(/\r?\n/, 1)[0];
    var delim = [';', ',', '\t'].reduce(function (best, d) {
      return first.split(d).length > first.split(best).length ? d : best;
    }, ';');
    var rows = [], row = [], cell = '', q = false;
    for (var i = 0; i < text.length; i++) {
      var c = text[i];
      if (q) {
        if (c === '"') { if (text[i + 1] === '"') { cell += '"'; i++; } else q = false; }
        else cell += c;
      } else if (c === '"') q = true;
      else if (c === delim) { row.push(cell); cell = ''; }
      else if (c === '\n' || c === '\r') {
        if (c === '\r' && text[i + 1] === '\n') i++;
        row.push(cell); rows.push(row); row = []; cell = '';
      } else cell += c;
    }
    if (cell !== '' || row.length) { row.push(cell); rows.push(row); }
    rows = rows.filter(function (r) { return r.some(function (x) { return x.trim() !== ''; }); });
    if (!rows.length) return [];
    var head = rows.shift().map(function (h) {
      return h.trim().toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');
    });
    return rows.map(function (r) {
      var o = {};
      head.forEach(function (h, i) { o[h] = (r[i] || '').trim(); });
      return o;
    });
  }

  function load(url) {
    return fetch(url, { cache: 'no-cache' })
      .then(function (r) { if (!r.ok) throw new Error(url + ': ' + r.status); return r.arrayBuffer(); })
      .then(function (b) { return parseCSV(decode(b)); });
  }

  /* ---------- Data ---------- */
  function dim(y, m) { return new Date(y, m, 0).getDate(); }

  // Vrací desetinný rok. Podporuje 15.3.2016, 3/2016, 3.2016, 2016 a 2016-03-15.
  function parseDate(s, isEnd) {
    s = (s || '').trim();
    var m;
    if ((m = s.match(/^(\d{1,2})\.\s*(\d{1,2})\.\s*(\d{4})$/))) return dayFrac(+m[3], +m[2], +m[1], isEnd);
    if ((m = s.match(/^(\d{4})-(\d{1,2})-(\d{1,2})$/))) return dayFrac(+m[1], +m[2], +m[3], isEnd);
    if ((m = s.match(/^(\d{1,2})\s*[./]\s*(\d{4})$/))) return +m[2] + (isEnd ? +m[1] : +m[1] - 1) / 12;
    if ((m = s.match(/^(\d{4})-(\d{1,2})$/))) return +m[1] + (isEnd ? +m[2] : +m[2] - 1) / 12;
    if ((m = s.match(/^(\d{4})$/))) return +m[1] + (isEnd ? 1 : 0);
    return null;
  }
  function dayFrac(y, mo, d, isEnd) {
    return y + ((mo - 1) + ((isEnd ? d : d - 1) / dim(y, mo))) / 12;
  }
  function fmtMonth(s) {   // 15.3.2016 -> 3/2016
    var m = (s || '').match(/^(\d{1,2})\.\s*(\d{1,2})\.\s*(\d{4})$/);
    return m ? (+m[2]) + '/' + m[3] : s;
  }
  function nowFrac() {
    var n = new Date();
    return dayFrac(n.getFullYear(), n.getMonth() + 1, n.getDate(), true);
  }

  function el(tag, cls, text, style) {
    var e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text != null) e.textContent = text;
    if (style) e.setAttribute('style', style);
    return e;
  }

  /* ---------- Typografie ---------- */
  // České zvyklosti: za jednopísmennými (k s v z o u a i) a krátkými předložkami (do od na po za ve ze ke se)
  // nesmí řádek skončit, a data jako „15. 3. 2016“ se nelámou. Řeší se pevnou mezerou (U+00A0).
  var NBSP = '\u00A0';
  var SHORT = /(^|[\s(„"])([KkSsVvZzOoUuAaIi]|[Dd]o|[Oo]d|[Nn]a|[Pp]o|[Zz]a|[Vv]e|[Zz]e|[Kk]e|[Ss]e)[ \t\r\n]+/g;
  var DATE = /(\d{1,2})\.[ \t]+(\d{1,2})\.[ \t]+(\d{4})/g;
  function typoText(t) {
    var prev;
    do { prev = t; t = t.replace(SHORT, '$1$2' + NBSP); } while (t !== prev);   // opakovat: „a v lednu“
    return t.replace(DATE, '$1.' + NBSP + '$2.' + NBSP + '$3');
  }
  function typo(root) {
    if (!root || !document.createTreeWalker) return;
    var w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, {
      acceptNode: function (n) {
        var t = n.parentNode && n.parentNode.nodeName;
        return /^(SCRIPT|STYLE|NOSCRIPT|TEXTAREA)$/.test(t) ? NodeFilter.FILTER_REJECT : NodeFilter.FILTER_ACCEPT;
      }
    });
    var nodes = [], n;
    while ((n = w.nextNode())) nodes.push(n);
    nodes.forEach(function (x) {
      var t = typoText(x.nodeValue);
      if (t !== x.nodeValue) x.nodeValue = t;
    });
  }

  /* ---------- Časová osa ---------- */
  var LANE_COLORS = ['--magenta', '--yellow', '--teal', '--orange', '--purple', '--green', '--crimson'];

  function renderTimeline(box, data) {
    var now = nowFrac();
    var lanes = [], laneIdx = {}, people = {};
    var minStart = now;

    data.forEach(function (r) {
      var s = parseDate(r.od, false);
      if (s === null || !r.jmeno || !r.nastroj) return;
      var e = r.do ? parseDate(r.do, true) : now;
      if (e === null) e = now;
      if (s < minStart) minStart = s;
      if (!(r.nastroj in laneIdx)) { laneIdx[r.nastroj] = lanes.length; lanes.push({ name: r.nastroj, rows: [] }); }
      var key = r.nastroj + '|' + r.jmeno;
      if (!people[key]) {
        people[key] = { name: r.jmeno, detail: r.detail, segs: [], host: r.typ.toLowerCase() === 'host' };
        lanes[laneIdx[r.nastroj]].rows.push(people[key]);
      }
      people[key].segs.push({ s: s, e: e, od: r.od, do: r.do, host: r.typ.toLowerCase() === 'host' });
    });

    var Y0 = Math.floor(minStart), Y1 = new Date().getFullYear() + 1, span = Y1 - Y0;
    function pct(x) { return ((x - Y0) / span * 100).toFixed(2) + '%'; }
    function wpct(a, b) { return (Math.max(b - a, 0.04) / span * 100).toFixed(2) + '%'; }

    box.textContent = '';
    box.style.setProperty('--years', span);

    var axis = el('div', 'tl-axis');
    axis.appendChild(el('span', 'tl-lab'));
    var track = el('div', 'tl-track');
    for (var y = Y0; y < Y1; y++) track.appendChild(el('span', 'tl-year', String(y), 'left:' + pct(y)));
    axis.appendChild(track);
    box.appendChild(axis);

    lanes.forEach(function (lane, li) {
      var color = 'var(' + LANE_COLORS[li % LANE_COLORS.length] + ')';
      var lh = el('div', 'tl-lane', null, '--c: ' + color);
      lh.appendChild(el('span', null, lane.name));
      box.appendChild(lh);

      lane.rows.forEach(function (p) {
        var row = el('div', 'tl-row', null, '--c: ' + color);
        var lab = el('span', 'tl-lab');
        var dates = p.segs.map(function (g) {
          return g.do ? fmtMonth(g.od) + ' – ' + fmtMonth(g.do) : 'od ' + fmtMonth(g.od);
        }).join(', ');
        lab.appendChild(el('b', null, p.name));
        lab.appendChild(el('small', null, (p.detail ? p.detail + ' · ' : '') + dates));
        row.appendChild(lab);

        var tr = el('div', 'tl-track');
        p.segs.forEach(function (g, i) {
          var bar = el('i', 'tl-bar' + (g.host ? ' guest' : ''), null, 'left:' + pct(g.s) + ';width:' + wpct(g.s, g.e));
          bar.title = p.name + ': ' + (g.do ? fmtMonth(g.od) + ' – ' + fmtMonth(g.do) : 'od ' + fmtMonth(g.od));
          tr.appendChild(bar);
          if (i > 0 && g.s > p.segs[i - 1].e) {
            tr.appendChild(el('i', 'tl-gap', null, 'left:' + pct(p.segs[i - 1].e) + ';width:' + wpct(p.segs[i - 1].e, g.s)));
          }
        });
        row.appendChild(tr);
        box.appendChild(row);
      });
    });
  }

  /* ---------- Koncerty ---------- */
  function gigItem(g) {
    var li = document.createElement('li');
    var t = el('time', null, g.d.getDate() + '. ' + (g.d.getMonth() + 1) + '. ' + g.d.getFullYear() + (g.r.cas ? ' · ' + g.r.cas : ''));
    t.setAttribute('datetime', g.d.getFullYear() + '-' + ('0' + (g.d.getMonth() + 1)).slice(-2) + '-' + ('0' + g.d.getDate()).slice(-2));
    li.appendChild(t);
    var hasLink = /^https?:\/\//i.test(g.r.odkaz || '');
    function place(text) {                       // místo je proklik, pokud je vyplněný odkaz
      if (!hasLink) return document.createTextNode(text);
      var a = el('a', null, text); a.href = g.r.odkaz; a.target = '_blank'; a.rel = 'noopener noreferrer'; return a;
    }
    var title = el('span', 'gig-title');
    if (g.r.nazev) {
      title.textContent = g.r.nazev;
      li.appendChild(title);
      if (g.r.misto) { var pl = el('span', 'gig-note'); pl.appendChild(place(g.r.misto)); li.appendChild(pl); }
    } else {
      title.appendChild(place(g.r.misto));
      li.appendChild(title);
    }
    if (g.r.poznamka) li.appendChild(el('span', 'gig-note', g.r.poznamka));
    return li;
  }

  function renderGigs(list, data) {
    var today = new Date(); today.setHours(0, 0, 0, 0);
    var upcoming = [], past = [];
    data.forEach(function (r) {
      var m = (r.datum || '').match(/^(\d{1,2})\.\s*(\d{1,2})\.\s*(\d{4})$/);
      if (!m || !(r.nazev || r.misto)) return;
      var d = new Date(+m[3], +m[2] - 1, +m[1]);
      (d < today ? past : upcoming).push({ d: d, r: r });
    });

    if (upcoming.length) {                         // jinak zůstane výchozí text „termíny chystáme“
      upcoming.sort(function (a, b) { return a.d - b.d; });
      list.textContent = '';
      upcoming.forEach(function (g) { list.appendChild(gigItem(g)); });
    }

    var wrap = document.getElementById('past-wrap'), plist = document.getElementById('past-gigs');
    if (wrap && plist && past.length) {
      past.sort(function (a, b) { return b.d - a.d; });   // od nejnovějších
      var year = null;
      past.forEach(function (g) {
        if (g.d.getFullYear() !== year) {
          year = g.d.getFullYear();
          plist.appendChild(el('li', 'past-year', String(year)));
        }
        plist.appendChild(gigItem(g));
      });
      var sum = wrap.querySelector('summary');
      if (sum) sum.textContent = 'Odehrané koncerty (' + past.length + ')';
      wrap.hidden = false;
    }
  }

  function renderHistory(box, data) {
    var colors = ['--yellow', '--orange', '--magenta', '--purple', '--teal', '--green', '--crimson'];
    var items = data.filter(function (r) { return r.datum && r.popis; });
    if (!items.length) return;
    box.textContent = '';
    items.forEach(function (r, i) {
      var li = el('li');
      li.style.setProperty('--c', 'var(' + colors[i % colors.length] + ')');
      li.appendChild(el('time', null, r.datum));
      li.appendChild(el('p', null, r.popis));
      box.appendChild(li);
    });
  }

  /* ---------- Start ---------- */
  typo(document.body);   // statické texty stránky

  var hist = document.getElementById('history');
  if (hist) load(hist.getAttribute('data-src')).then(function (d) { renderHistory(hist, d); typo(hist); })
    .catch(function () { hist.textContent = 'Historii se nepodařilo načíst.'; });

  var tl = document.getElementById('tl-chart');
  if (tl) load(tl.getAttribute('data-src')).then(function (d) { renderTimeline(tl, d); typo(tl); })
    .catch(function () { tl.textContent = 'Časovou osu se nepodařilo načíst.'; });

  var gigs = document.getElementById('gigs');
  if (gigs) load(gigs.getAttribute('data-src')).then(function (d) { renderGigs(gigs, d); typo(document.body); }).catch(function () {});

  /* Záhlaví se po rolování zmenší (s malou hysterezí, aby neblikalo). */
  var header = document.querySelector('.site-header');
  if (header) {
    var onScroll = function () {
      var y = window.pageYOffset || document.documentElement.scrollTop;
      if (y > 80) header.classList.add('compact');
      else if (y < 30) header.classList.remove('compact');
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();
  }
})();
