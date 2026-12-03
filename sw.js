const CACHE = 'shepherdex-v6';
const ASSETS = [
  './',
  './index.html',
  './about.html',
  './ministries.html',
  './events.html',
  './sermons.html',
  './contact.html',
  './visit.html',
  './login.html',
  './forgot-password.html',
  './css/style.css',
  './js/main.js',
  './js/admin-crud.js',
  './manifest.json',
  './icons/shepherdex-logo.jpg',
  './icons/shepherdex-app-icon.svg',
  './admin/dashboard.html',
  './admin/members.html',
  './admin/visitors.html',
  './admin/events.html',
  './admin/ministries.html',
  './admin/accountability.html',
  './admin/prayer.html',
  './admin/archives.html',
  './admin/church-card.html',
  './admin/tasks.html',
  './admin/pastoral.html',
  './admin/audit.html',
  './admin/intelligence.html',
  './admin/communication.html',
  './admin/settings.html'
];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(ASSETS)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k)))
    ).then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (e) => {
  if (e.request.method !== 'GET') return;
  e.respondWith(
    caches.match(e.request).then((cached) => {
      const fetched = fetch(e.request)
        .then((res) => {
          if (res && res.status === 200 && res.type === 'basic') {
            const clone = res.clone();
            caches.open(CACHE).then((c) => c.put(e.request, clone));
          }
          return res;
        })
        .catch(() => cached);
      return cached || fetched;
    })
  );
});
