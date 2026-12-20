// Keyboard arrows, swipe left/right, and preloading the next photo.
(function () {
  var nav = window.SMR || {};
  function go(u) { if (u) window.location.href = u; }
  document.addEventListener('keydown', function (e) {
    if (e.altKey || e.ctrlKey || e.metaKey || e.target.tagName == 'VIDEO') return;
    go({ ArrowLeft: nav.prev, ArrowRight: nav.next, Home: nav.first, End: nav.last }[e.key]);
  });
  var el = document.querySelector('.media');
  if (el) {
    var x0, y0, t0, ok = false;
    el.addEventListener('touchstart', function (e) {
      var t = e.touches[0];
      ok = e.touches.length == 1 && !(window.visualViewport && visualViewport.scale > 1.05);
      if (!ok) return;
      x0 = t.clientX; y0 = t.clientY; t0 = Date.now();
      var v = e.target.closest && e.target.closest('video');
      if (v && t.clientY > v.getBoundingClientRect().bottom - 70) ok = false; // leave the video's controls alone
    }, { passive: true });
    el.addEventListener('touchmove', function (e) { if (e.touches.length > 1) ok = false; }, { passive: true });
    el.addEventListener('touchend', function (e) {
      if (!ok) return;
      ok = false;
      var t = e.changedTouches[0], dx = t.clientX - x0, dy = t.clientY - y0;
      if (Math.abs(dx) > 50 && Math.abs(dx) > 1.5 * Math.abs(dy) && Date.now() - t0 < 1000) go(dx < 0 ? nav.next : nav.prev);
    }, { passive: true });
  }
  if (nav.preload) { var i = new Image(); i.src = nav.preload; }
})();
