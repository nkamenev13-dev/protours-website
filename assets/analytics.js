const measurementId = 'G-7ME1SE0XS1';
const storageKey = 'protours-analytics-consent';
const maxAge = 180 * 24 * 60 * 60 * 1000;
const banner = document.querySelector('[data-consent]');
const settings = document.querySelector('[data-cookie-settings]');
window.dataLayer = window.dataLayer || [];
window.gtag = function () { window.dataLayer.push(arguments); };
window.gtag('consent', 'default', {
  analytics_storage: 'denied',
  ad_storage: 'denied',
  ad_user_data: 'denied',
  ad_personalization: 'denied',
});

function savedChoice() {
  try {
    const saved = JSON.parse(localStorage.getItem(storageKey));
    if (['granted', 'denied'].includes(saved?.choice) && Date.now() - saved.time < maxAge) {
      return saved.choice;
    }
  } catch { /* Ask again if storage is unavailable or invalid. */ }
  return null;
}

function loadAnalytics() {
  if (document.getElementById('protours-ga4')) return;
  window.gtag('consent', 'update', { analytics_storage: 'granted' });
  window.gtag('js', new Date());
  window.gtag('config', measurementId);
  const script = document.createElement('script');
  script.id = 'protours-ga4';
  script.async = true;
  script.src = 'https://www.googletagmanager.com/gtag/js?id=' + measurementId;
  document.head.append(script);
}

function removeAnalyticsCookies() {
  for (const cookie of document.cookie.split(';')) {
    const name = cookie.split('=')[0].trim();
    if (!/^_ga(?:_|$)|^_gid$|^_gat(?:_|$)/.test(name)) continue;
    const domains = [null, location.hostname, 'protours.fr'];
    for (const domain of domains) {
      document.cookie = name + '=; Max-Age=0; Path=/' + (domain ? '; Domain=' + domain : '');
    }
  }
}

const choice = location.hash === '#analytics-disabled' ? 'denied' : savedChoice();
if (choice === 'granted') loadAnalytics();
banner.hidden = choice !== null;
settings.hidden = false;
settings.addEventListener('click', () => {
  banner.hidden = false;
  banner.querySelector('button').focus();
});
for (const button of banner.querySelectorAll('[data-consent-choice]')) {
  button.addEventListener('click', () => {
    const next = button.dataset.consentChoice;
    let persisted = false;
    try {
      localStorage.setItem(storageKey, JSON.stringify({ choice: next, time: Date.now() }));
      persisted = true;
    }
    catch { /* The choice still applies on this page. */ }
    banner.hidden = true;
    if (next === 'granted') {
      loadAnalytics();
    } else {
      window.gtag('consent', 'update', { analytics_storage: 'denied' });
      removeAnalyticsCookies();
      if (document.getElementById('protours-ga4')) {
        // A fresh document removes any scripts already loaded by the container.
        // A fragment flag preserves rejection even if local storage is blocked.
        if (!persisted) {
          const url = new URL(location.href);
          url.hash = 'analytics-disabled';
          history.replaceState(null, '', url.href);
        }
        location.reload();
      }
    }
    settings.focus();
  });
}
