const CACHE = 'koster-v7';
const ASSETS = ['/', '/game', '/play', '/css/style.css', '/css/play.css', '/js/common.js', '/js/icons.js', '/js/sprites.js', '/js/auth.js', '/js/game.js', '/js/play.js', '/js/play-gfx.js', '/js/play-survival.js', '/js/play-tutorial.js', '/js/audio.js', '/js/settings.js', '/css/settings.css', '/css/fonts.css', '/fonts/russo-one.woff2', '/fonts/manrope.woff2', '/icons/icon.svg', '/icons/icon-192.png',
  ...['kirill', 'deni', 'andrey', 'maksim', 'pes', 'monster'].flatMap(k => [`/img/sprite-${k}.png`, `/img/portrait-${k}.png`, `/img/face-${k}.png`])];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(ASSETS)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  const url = new URL(e.request.url);
  if (e.request.method !== 'GET' || url.pathname.startsWith('/api') || url.pathname.startsWith('/video/') || e.request.headers.has('range') || url.origin !== location.origin) return;
  e.respondWith(
    fetch(e.request).then(res => {
      const copy = res.clone(); caches.open(CACHE).then(c => c.put(e.request, copy)); return res;
    }).catch(() => caches.match(e.request))
  );
});
