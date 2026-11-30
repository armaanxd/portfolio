// Page-specific behaviour. The engine (scrollcraft.js) stays untouched.
if (window.ScrollCraft) document.documentElement.classList.add('js'); // peak rows hide only when the engine can drive them
(function () {
  // Folio: show the chapter the reader is in.
  var now = document.querySelector('.folio__now');
  var chapters = document.querySelectorAll('[data-folio]');
  if (now && 'IntersectionObserver' in window) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (!e.isIntersecting) return;
        var f = e.target.getAttribute('data-folio').split('|');
        now.querySelector('.folio__n').textContent = f[0];
        now.querySelector('.folio__t').textContent = f[1];
        now.setAttribute('href', '#' + (e.target.id || 'top'));
        document.querySelector('.folio').classList.toggle('folio--plate', e.target.id === 'contact');
      });
    }, { rootMargin: '-45% 0px -45% 0px' });
    chapters.forEach(function (c) { io.observe(c); });
  }
})();

// QuestFit: scroll drives the app tour's playhead on desktop. On phones (touch) it plays once
// when visible, because touch-scrubbing video is unreliable on iOS. Reduced motion keeps the poster.
(function () {
  var act = document.getElementById('questfit');
  var v = act && act.querySelector('.qf__video');
  if (!v) return;
  var reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  var touch = matchMedia('(hover: none)').matches;
  if (reduce) return;
  var loaded = false, running = false, cur = 0;
  function load() { if (loaded) return; loaded = true; v.src = v.getAttribute('data-src'); v.preload = 'auto'; v.load(); }
  function tick() {
    if (!running) return;
    var p = parseFloat(act.style.getPropertyValue('--sc-p')) || 0;
    if (v.duration) {
      var target = Math.min(p * 1.1, 1) * (v.duration - 0.05);
      cur += (target - cur) * 0.2;
      if (Math.abs(v.currentTime - cur) > 0.03 && !v.seeking) v.currentTime = cur;
    }
    requestAnimationFrame(tick);
  }
  new IntersectionObserver(function (es) {
    es.forEach(function (e) {
      if (e.isIntersecting) load();
      if (touch) { if (e.isIntersecting && e.intersectionRatio > 0.5 && !v.dataset.played) { v.dataset.played = '1'; v.play().catch(function () {}); } return; }
      var was = running; running = e.isIntersecting;
      if (running && !was) requestAnimationFrame(tick);
    });
  }, { rootMargin: '50% 0px', threshold: [0, 0.6] }).observe(act);
})();

// The peak: each generator's row arrives at its own point in the act's progress, the end card last.
// Classes are only ever added, so nothing re-animates when the reader scrolls back.
(function () {
  var act = document.getElementById('breaks');
  if (!act) return;
  var rows = act.querySelectorAll('.gen'), end = act.querySelector('.df__end');
  var running = false;
  function showAll() { rows.forEach(function (r) { r.classList.add('is-in'); }); end.classList.add('is-in'); }
  if (location.hash === '#breaks') showAll();
  addEventListener('hashchange', function () { if (location.hash === '#breaks') showAll(); });
  function tick() {
    if (!running) return;
    var p = parseFloat(act.style.getPropertyValue('--sc-p')) || 0;
    rows.forEach(function (r, i) { if (p >= 0.04 + i * 0.08) r.classList.add('is-in'); });
    if (p >= 0.74) end.classList.add('is-in');
    if (end.classList.contains('is-in')) { running = false; return; }
    requestAnimationFrame(tick);
  }
  new IntersectionObserver(function (es) {
    es.forEach(function (e) { var was = running; running = e.isIntersecting; if (running && !was) requestAnimationFrame(tick); });
  }).observe(act);
})();
