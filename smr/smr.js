/* Saturday Morning Run (added Dec 2026): phone layout for older pages, swipe left/right
   between photos, and a full-screen photo viewer (tap or click a photo). */
(function () {
  var d = document, body = d.body;
  if (!body) return;
  var phone = window.matchMedia && matchMedia('(max-width: 600px)').matches;
  var isNew = !!d.querySelector('.media, .grid');   // galleries built in 2026 have their own layout and swipe
  var page = body.id;                                // 'slide', 'index', or '' for the front and year pages

  function abs(href, base) { try { return href ? new URL(href, base).href : null; } catch (e) { return null; } }
  function navLink(name, doc, base) {
    var i = doc.querySelector('img[name="' + name + '"]'), a = i && i.closest('a');
    return a ? abs(a.getAttribute('href'), base) : null;
  }
  function mainImage(doc) {
    var m = doc.querySelector('.media img, .media video');
    if (m || doc.querySelector('.media')) return m;
    var best = null, bw = 0;
    [].forEach.call(doc.querySelectorAll('img'), function (i) {
      var s = (i.getAttribute('src') || '').toLowerCase();
      if (/(^|\/)res\/|_themes|\.gif$/.test(s)) return;
      var w = +(i.getAttribute('width') || 0) || 1;
      if (w > bw) { best = i; bw = w; }
    });
    return best;
  }
  // Everything the viewer needs to know about one slide page.
  function itemFrom(doc, base) {
    var m = mainImage(doc), it = { url: base, prev: navLink('prev', doc, base), next: navLink('next', doc, base) };
    var cap = doc.querySelector('.cap') || doc.querySelector('td.smalltxt');
    it.cap = cap ? cap.textContent.replace(/\s+/g, ' ').trim() : '';
    if (m && m.tagName == 'VIDEO') it.video = abs(m.getAttribute('src'), base);
    else if (m) {
      it.src = abs(m.getAttribute('src'), base);
      var a = m.closest('a'), h = a && a.getAttribute('href');
      if (h && /\.jpe?g$/i.test(h)) it.src = abs(h, base);     // a few slides link to a larger original
    } else {
      var v = doc.querySelector('a[href$=".mp4" i], a[href$=".mov" i]');
      if (v) it.video = abs(v.getAttribute('href'), base);
    }
    return it;
  }

  /* ---------- Phone layout for the older pages ---------- */
  function vw() { return Math.min(d.documentElement.clientWidth || 9999, window.innerWidth || 9999); }
  function fitWide() {
    var W = vw() - 8;
    var M = page ? W : W - 40;   // the front and year pages put photos inside a padded, bordered frame
    [].forEach.call(d.querySelectorAll('table, td'), function (el) {
      var w = parseInt(el.style.width || el.getAttribute('width') || '', 10);
      if (w > M || (el.style.width || '').indexOf('$') >= 0) { el.style.width = ''; el.removeAttribute('width'); }
    });
    [].forEach.call(d.querySelectorAll('img'), function (i) {
      if (+(i.getAttribute('width') || i.naturalWidth || 0) > M) {
        i.classList.add('smr-fit'); i.removeAttribute('usemap');
        if (!page) { i.style.maxWidth = M + 'px'; i.style.height = 'auto'; }
      }
    });
  }
  function stickyBar() {
    var top = null;
    [].some.call(d.querySelectorAll('table'), function (t) {
      if (/height:\s*54px/.test(t.getAttribute('style') || '')) { top = t; return true; }
    });
    if (!top) return;
    var wrap = d.createElement('div'); wrap.className = 'smr-top';
    top.parentNode.insertBefore(wrap, top); wrap.appendChild(top); top.style.margin = '0 auto';
    var t = top.querySelector('td.osxtitle');
    if (t) [t, t.previousElementSibling, t.nextElementSibling].forEach(function (c) { if (c) c.classList.add('smr-ttl'); });
    var inner = top.querySelector('table') || top;
    inner.style.zoom = 1;
    var w = inner.getBoundingClientRect().width;
    if (w) inner.style.zoom = Math.max(0.75, Math.min(1.5, (vw() - 12) / w));
  }
  function thumbGrids() {
    var done = [];
    [].forEach.call(d.querySelectorAll('img.image'), function (img) {
      var inner = img.closest('table'), cell = inner && inner.parentElement && inner.parentElement.closest('td');
      var grid = cell && cell.closest('table');
      if (!grid || done.indexOf(grid) >= 0) return;
      done.push(grid);
      var box = d.createElement('div'); box.className = 'smr-grid';
      [].forEach.call(grid.rows, function (r) {
        [].forEach.call(r.cells, function (c) {
          if (!c.querySelector('img, a') && !c.textContent.trim()) return;
          var div = d.createElement('div'); div.className = 'smr-cell';
          while (c.firstChild) div.appendChild(c.firstChild);
          box.appendChild(div);
        });
      });
      grid.parentNode.replaceChild(box, grid);
    });
  }
  if (phone && !isNew) {
    try { if (page) { stickyBar(); thumbGrids(); } fitWide(); } catch (e) {}
  }

  /* ---------- Swipe between pages on the older galleries ---------- */
  function onSwipe(el, cb, skip) {
    var x0, y0, t0, ok = false;
    el.addEventListener('touchstart', function (e) {
      var t = e.touches[0];
      ok = e.touches.length == 1 && !(window.visualViewport && visualViewport.scale > 1.05) && !(skip && skip(e, t));
      x0 = t.clientX; y0 = t.clientY; t0 = Date.now();
    }, { passive: true });
    el.addEventListener('touchmove', function (e) { if (e.touches.length > 1) ok = false; }, { passive: true });
    el.addEventListener('touchend', function (e) {
      if (!ok) return; ok = false;
      var t = e.changedTouches[0], dx = t.clientX - x0, dy = t.clientY - y0;
      if (Math.abs(dx) > 50 && Math.abs(dx) > 1.5 * Math.abs(dy) && Date.now() - t0 < 1000) cb(dx < 0 ? 1 : -1);
    }, { passive: true });
  }
  function nearVideoControls(e, t) {
    var v = e.target.closest && e.target.closest('video');
    return v && t.clientY > v.getBoundingClientRect().bottom - 70;
  }
  if (page && !isNew) {
    onSwipe(d, function (dir) {
      if (viewer && viewer.open) return;
      var u = navLink(dir > 0 ? 'next' : 'prev', d, location.href);
      if (u) location.href = u;
    }, function (e) { return (e.target.closest && e.target.closest('.smr-top, #smrv')) || nearVideoControls(e, e.touches[0]); });
  }

  /* ---------- Full-screen viewer ---------- */
  var viewer = null;
  var hero = page == 'slide' ? mainImage(d) : null;
  if (hero && hero.tagName == 'IMG') {
    hero.style.cursor = 'zoom-in';
    hero.addEventListener('click', function (e) { e.preventDefault(); openViewer(); });
  }
  var cache = {};
  function load(url) {
    if (!url) return Promise.resolve(null);
    if (url.split('#')[0] == location.href.split('#')[0]) return Promise.resolve(itemFrom(d, location.href));
    if (!cache[url]) cache[url] = fetch(url).then(function (r) { if (!r.ok) throw 0; return r.text(); })
      .then(function (t) { return itemFrom(new DOMParser().parseFromString(t, 'text/html'), url); })
      .catch(function () { delete cache[url]; return null; });
    return cache[url];
  }
  function warm(url) { load(url).then(function (it) { if (it && it.src) { var i = new Image(); i.src = it.src; } }); }
  function openViewer() {
    if (!viewer) buildViewer();
    viewer.open = true; viewer.el.style.display = 'flex'; d.documentElement.style.overflow = 'hidden';
    history.pushState({ smrv: 1 }, '');
    show(itemFrom(d, location.href));
  }
  function closeViewer() {
    if (!viewer || !viewer.open) return;
    viewer.open = false; viewer.el.style.display = 'none'; d.documentElement.style.overflow = '';
    viewer.box.innerHTML = '';
    var u = viewer.cur && viewer.cur.url;
    if (u && u.split('#')[0] != location.href.split('#')[0]) location.replace(u);
  }
  function show(it) {
    if (!it) return;
    viewer.cur = it;
    var b = viewer.box; b.innerHTML = '';
    var m;
    if (it.video) { m = d.createElement('video'); m.controls = true; m.setAttribute('playsinline', ''); m.preload = 'metadata'; m.src = it.video; }
    else { m = d.createElement('img'); m.src = it.src; m.alt = it.cap; }
    b.appendChild(m);
    viewer.cap.textContent = it.cap; viewer.cap.style.display = it.cap ? 'block' : 'none';
    viewer.prev.style.visibility = it.prev ? 'visible' : 'hidden';
    viewer.next.style.visibility = it.next ? 'visible' : 'hidden';
    warm(it.next); warm(it.prev);
  }
  function step(dir) {
    var c = viewer && viewer.cur; if (!c) return;
    load(dir > 0 ? c.next : c.prev).then(function (it) { if (it && viewer.open) show(it); });
  }
  function buildViewer() {
    var st = d.createElement('style');
    st.textContent =
      '#smrv{position:fixed;inset:0;z-index:2147483000;background:#000;display:none;flex-direction:column;font-family:Verdana,Arial,sans-serif}' +
      '#smrv .bx{flex:1;min-height:0;display:flex;align-items:center;justify-content:center}' +
      '#smrv .bx img,#smrv .bx video{max-width:100%;max-height:100%;object-fit:contain}' +
      '#smrv .cp{flex:none;max-height:32vh;overflow:auto;color:#ccc;font-size:16px;line-height:1.45;text-align:center;padding:10px 14px 16px}' +
      '#smrv button{position:absolute;background:rgba(0,0,0,.45);color:#fff;border:0;border-radius:50%;width:48px;height:48px;font-size:26px;line-height:48px;padding:0;cursor:pointer}' +
      '#smrv .x{top:10px;right:10px}#smrv .pv{left:10px;top:45%}#smrv .nx{right:10px;top:45%}' +
      '@media (hover:none){#smrv .pv,#smrv .nx{display:none}}';
    d.head.appendChild(st);
    var el = d.createElement('div'); el.id = 'smrv';
    el.innerHTML = '<div class="bx"></div><div class="cp"></div>' +
      '<button class="pv" aria-label="Previous photo">&#8249;</button><button class="nx" aria-label="Next photo">&#8250;</button>' +
      '<button class="x" aria-label="Close">&#10005;</button>';
    body.appendChild(el);
    viewer = { el: el, box: el.querySelector('.bx'), cap: el.querySelector('.cp'), prev: el.querySelector('.pv'), next: el.querySelector('.nx'), open: false };
    viewer.prev.onclick = function () { step(-1); };
    viewer.next.onclick = function () { step(1); };
    el.querySelector('.x').onclick = function () { history.back(); };
    onSwipe(el, step, nearVideoControls);
    window.addEventListener('popstate', function () { if (viewer.open) closeViewer(); });
    d.addEventListener('keydown', function (e) {
      if (!viewer.open) return;
      if (e.key == 'Escape') { history.back(); }
      else if (e.key == 'ArrowRight' || e.key == 'ArrowLeft') { step(e.key == 'ArrowRight' ? 1 : -1); }
      else return;
      e.preventDefault(); e.stopImmediatePropagation();
    }, true);
  }
})();
