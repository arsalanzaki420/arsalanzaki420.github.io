// Reading markers for PostHog. Sends nothing unless the PostHog snippet is on the page.
(function () {
  var q = new URLSearchParams(location.search), base = { page: location.pathname };
  ['utm_source', 'utm_medium', 'utm_campaign', 'utm_content'].forEach(function (k) { if (q.get(k)) base[k] = q.get(k); });
  function send(name, extra) {
    if (window.posthog) window.posthog.capture(name, Object.assign({}, base, extra || {}));
  }
  var article = document.querySelector('body > article');
  if (article) {
    var marks = [25, 50, 75, 100], active = 0;
    var check = function () {
      if (!window.posthog) return;
      var r = article.getBoundingClientRect();
      var seen = Math.min(100, Math.max(0, (window.innerHeight - r.top) / r.height * 100));
      while (marks.length && seen >= marks[0]) send('read_' + marks.shift());
    };
    addEventListener('scroll', check, { passive: true });
    var timer = setInterval(function () {
      if (document.visibilityState === 'visible' && ++active === 60) { send('active_60s'); clearInterval(timer); }
    }, 1000);
  }
  document.addEventListener('click', function (e) {
    var a = e.target.closest && e.target.closest('a[href]');
    if (a && a.host && a.host !== location.host) send('outbound_click', { to: a.host });
  });
})();
