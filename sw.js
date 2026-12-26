const V = 'jobly-v23';
const SHELL = ["./", "index.html", "styles.css", "app.css", "theme.css", "theme.js", "core.js", "faq.js", "noya-kit.js", "noya-app.js", "play.js", "play.css", "fx.js", "icon.svg", "logo.svg", "icon-180.png", "icon-192.png", "icon-512.png", "manifest.webmanifest", "jobs.js", "practice.js", "app.js"];
self.addEventListener('install', e => { e.waitUntil(caches.open(V).then(c => c.addAll(SHELL))); self.skipWaiting(); });
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(k => Promise.all(k.filter(x => x !== V).map(x => caches.delete(x))))); self.clients.claim(); });
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== location.origin) return;
  e.respondWith(fetch(e.request).then(r => { const cp = r.clone(); caches.open(V).then(c => c.put(e.request, cp)); return r; })
    .catch(() => caches.match(e.request, { ignoreSearch: true }).then(r => r || caches.match('index.html'))));
});
