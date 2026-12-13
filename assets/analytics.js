// Cookieless visit counting (PostHog EU). Runs only on the live site.
(function () {
  if (location.hostname !== 'arsalanzaki.com') return;
  var s = document.createElement('script');
  s.src = 'https://eu-assets.i.posthog.com/static/array.js';
  s.onload = function () {
    window.posthog.init('phc_rejuK8PJzERfU5PnNybrjxsUjPECS5Wk76s4jvmtzcAn', {
      api_host: 'https://eu.i.posthog.com', defaults: '2026-08-30',
      cookieless_mode: 'always', person_profiles: 'never', autocapture: false,
      disable_session_recording: true, disable_surveys: true, capture_heatmaps: false, capture_performance: false
    });
  };
  document.head.appendChild(s);
})();
