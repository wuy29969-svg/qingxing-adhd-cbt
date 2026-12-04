// Clear Step PWA. Only public application-shell assets are cached, never API responses,
// credentials, record data, or sign-in pages. No background sync or notifications.
const CACHE_NAME = 'qingxing-shell-v19';
const SHELL_VERSION = '19';
const SHELL = '/';
const FILES = ['/', '/style.css?v=19', '/motion.js?v=19', '/app.js?v=19',
  '/start-training.js?v=19', '/backup.js?v=19', '/pwa.js?v=19', '/vendor/motion-14.14.0.js',
  '/manifest.webmanifest', '/icons/icon-180.png', '/icons/icon-192.png', '/icons/icon-512.png'];
const CACHEABLE = new Set(FILES);
function isShell(response) {
  return response && response.ok && !response.redirected &&
    response.headers.get('X-Clear-Step-Asset') === SHELL_VERSION;
}
self.addEventListener('install', event => {
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE_NAME);
    try {
      for (const path of FILES) {
        const res = await fetch(path, {cache: 'reload', credentials: 'same-origin'});
        if (!isShell(res)) throw new Error('Unverified application asset');
        await cache.put(path, res);
      }
      // The app loads its assets up front, so claiming an upgraded cache needs no page reload.
      await self.skipWaiting();
    } catch(e) {
      await caches.delete(CACHE_NAME);
      throw e;
    }
  })());
});
self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    for (const name of await caches.keys()) {
      if (name.startsWith('qingxing-shell-') && name !== CACHE_NAME) await caches.delete(name);
    }
    await self.clients.claim();
  })());
});
self.addEventListener('fetch', event => {
  const req = event.request;
  const url = new URL(req.url);
  if (req.method !== 'GET' || url.origin !== self.location.origin) return;
  if (req.mode === 'navigate' && (url.pathname === '/' || url.pathname === '/index.html')) {
    event.respondWith((async () => {
      try {
        // Never replace an actual sign-in, authorization or server error response with a cached page.
        const res = await fetch(req);
        if (isShell(res)) {
          const cache = await caches.open(CACHE_NAME);
          await cache.put(SHELL, res.clone());
        }
        return res;
      } catch(e) {
        return (await caches.match(SHELL, {cacheName: CACHE_NAME})) ||
          new Response('首次使用需要联网打开清行。', {status: 503, headers: {'Content-Type':'text/plain; charset=utf-8'}});
      }
    })());
    return;
  }
  const path = url.pathname + url.search;
  if (!CACHEABLE.has(path) || path === SHELL) return;
  event.respondWith((async () => {
    const cache = await caches.open(CACHE_NAME);
    const stored = await cache.match(path);
    if (stored) return stored;
    const response = await fetch(req);
    if (isShell(response)) await cache.put(path, response.clone());
    return response;
  })());
});
