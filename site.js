// Page-specific behaviour. The engine (scrollcraft.js) stays untouched.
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
      });
    }, { rootMargin: '-45% 0px -45% 0px' });
    chapters.forEach(function (c) { io.observe(c); });
  }
})();
