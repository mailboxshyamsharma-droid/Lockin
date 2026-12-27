/* Lets Lock in open without internet: the app's own files are kept here and refreshed quietly. */
const NAME = 'lock-in-1.2.2-ef69825a', READER = 'lockin-ocr-1', FILES = ['./', 'index.html', 'manifest.json', 'icon.png'];
self.addEventListener('install', (e) => { e.waitUntil(caches.open(NAME).then((c) => Promise.all(FILES.map((f) => fetch(f, { cache: 'reload' }).then((r) => { if (r.ok) return c.put(f, r); }).catch(() => {})))).then(() => self.skipWaiting())); });
self.addEventListener('activate', (e) => { e.waitUntil(caches.keys().then((k) => Promise.all(k.filter((x) => x.startsWith('lock-in-') && x !== NAME).map((x) => caches.delete(x)))).then(() => self.clients.claim())); });
self.addEventListener('fetch', (e) => {
  const u = new URL(e.request.url); if (e.request.method !== 'GET' || u.origin !== location.origin) return;
  // the photo reader is large and never changes, so it is fetched once, on first use, and outlives updates
  if (u.pathname.includes('/ocr/')) { e.respondWith(caches.open(READER).then(async (c) => { const old = await c.match(e.request, { ignoreSearch: true }); if (old) return old; const r = await fetch(e.request); if (r.ok) await c.put(e.request, r.clone()); return r; })); return; }
  const page = e.request.mode === 'navigate', key = page ? 'index.html' : e.request;
  e.respondWith(caches.open(NAME).then(async (c) => {
    const old = await c.match(key, { ignoreSearch: true }), was = page && old ? old.clone() : null; // copied now, since handing it to the page uses it up
    const fresh = fetch(page ? 'index.html' : e.request, { cache: 'no-cache' }).then(async (r) => {
      if (!r.ok) return r; const copy = r.clone();
      if (was) { const [a, b] = await Promise.all([was.text(), copy.clone().text()]); if (a !== b) { await c.put(key, copy); const all = await self.clients.matchAll(); all.forEach((x) => x.postMessage('new')); } } else await c.put(key, copy);
      return r;
    });
    if (old) { e.waitUntil(fresh.catch(() => {})); return old; }
    return fresh;
  }));
});
