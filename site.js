(function () {
  var langs = Array.prototype.map.call(document.querySelectorAll('.langs button'), function (b) { return b.dataset.lang; });
  function pick() {
    var q = new URLSearchParams(location.search).get('lang');
    if (langs.indexOf(q) >= 0) return q;
    try { var s = localStorage.getItem('lang'); if (langs.indexOf(s) >= 0) return s; } catch (e) {}
    var n = (navigator.language || 'en').slice(0, 2).toLowerCase();
    if (n === 'iw') n = 'he';
    if (n === 'pt') n = 'pt-BR';
    return langs.indexOf(n) >= 0 ? n : 'en';
  }
  function show(lang) {
    document.documentElement.lang = lang;
    document.documentElement.dir = lang === 'he' ? 'rtl' : 'ltr';
    document.querySelectorAll('section[lang]').forEach(function (s) {
      var on = s.lang === lang;
      s.classList.toggle('on', on);
      if (on && s.dataset.title) document.title = s.dataset.title;
    });
    document.querySelectorAll('.langs button').forEach(function (b) {
      b.setAttribute('aria-pressed', b.dataset.lang === lang ? 'true' : 'false');
    });
    document.querySelectorAll('[data-' + lang + ']').forEach(function (el) {
      el.textContent = el.getAttribute('data-' + lang);
    });
    try { localStorage.setItem('lang', lang); } catch (e) {}
  }
  document.querySelectorAll('.langs button').forEach(function (b) {
    b.addEventListener('click', function () { show(b.dataset.lang); });
  });
  show(pick());
  // The guide's device switch (§27): #iphone/#ipad/#mac/#tv in the address, the last choice, else the device it is opened on.
  var devs = ['iphone', 'ipad', 'mac', 'tv'];
  if (document.querySelector('.devs')) {
    var guess = function () {
      var h = location.hash.slice(1);
      if (devs.indexOf(h) >= 0) return h;
      try { var s = localStorage.getItem('dev'); if (devs.indexOf(s) >= 0) return s; } catch (e) {}
      var ua = navigator.userAgent;
      if (/iPad/.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1)) return 'ipad';
      if (/Macintosh/.test(ua)) return 'mac';
      if (/AppleTV|tvOS/.test(ua)) return 'tv';
      return 'iphone';
    };
    var setDev = function (d, keep) {
      document.documentElement.setAttribute('data-dev', d);
      document.querySelectorAll('.devs button').forEach(function (b) {
        b.setAttribute('aria-pressed', b.dataset.dev === d ? 'true' : 'false');
      });
      if (keep) { try { localStorage.setItem('dev', d); } catch (e) {} }
    };
    document.querySelectorAll('.devs button').forEach(function (b) {
      b.addEventListener('click', function () { setDev(b.dataset.dev, true); });
    });
    window.addEventListener('hashchange', function () {
      var h = location.hash.slice(1); if (devs.indexOf(h) >= 0) setDev(h, false);
    });
    setDev(guess(), false);
  }
})();
