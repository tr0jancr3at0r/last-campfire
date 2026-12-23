const CACHE = 'koster-v9';
const ASSETS = ['/', '/game', '/play', '/css/fonts.css', '/css/style.css', '/css/play.css', '/css/settings.css',
  '/js/icons.js', '/js/common.js', '/js/audio.js', '/js/settings.js', '/js/scene.js', '/js/auth.js', '/js/projects.js', '/js/landing.js', '/js/game.js', '/js/play-gfx.js', '/js/play-survival.js', '/js/play-tutorial.js', '/js/play.js',
  '/fonts/handjet-cyrillic.woff2', '/fonts/handjet-latin.woff2', '/fonts/golos-cyrillic.woff2', '/fonts/golos-latin.woff2',
  '/icons/icon.svg', '/icons/icon-192.png',
  ...['camp', 'crew', 'foes', 'icons', 'soil', 'soil-edge', 'frame', 'post', 'plank', 'plank-l', 'plank-lit', 'plank-lit-l', 'way', 'way-lit', 'board', 'board-lit'].map(n => `/img/${n}.png`), '/img/steny.jpg', '/img/steny-dark.jpg',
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
