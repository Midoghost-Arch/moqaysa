/* مقايسة — service worker: تفتح أوفلاين وتجيب أي تحديث أول ما النت يبقى موجود */
const CACHE = 'moqaysa-2026-12-14c';
const SHELL = ['./', './index.html', './manifest.webmanifest', './icon-192.png', './icon-512.png', './apple-touch-icon.png', './favicon-32.png'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(SHELL)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  e.waitUntil(
    caches.keys()
      /* بنمسح كاشات التطبيق ده بس — كاشات مصاريفي والحاسبة وكميات على نفس الدومين مش بتاعتنا */
      .then(keys => Promise.all(keys.filter(k => k.indexOf('kemiyat-') === 0 && k !== CACHE).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

function isShellPage(u) {
  return u.pathname === '/moqaysa/' || u.pathname === '/moqaysa/index.html';
}

self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== location.origin) return;

  if (req.mode === 'navigate') {
    e.respondWith(
      fetch(req, { cache: 'reload' })
        .then(res => {
          let finalUrl;
          try { finalUrl = new URL(res.url || req.url); } catch (_) { finalUrl = url; }
          const ct = (res.headers.get('content-type') || '').toLowerCase();
          /* بنكتب في الكاش بس لو الرد ده فعلًا صفحة التطبيق نفسه */
          if (res.ok && res.type === 'basic' && ct.indexOf('text/html') === 0 && isShellPage(finalUrl)) {
            const copy = res.clone();
            caches.open(CACHE).then(c => c.put('./index.html', copy)).catch(() => { });
          }
          return res;
        })
        .catch(() => caches.match('./index.html').then(hit => hit || caches.match('./')))
    );
    return;
  }

  e.respondWith(
    caches.match(req).then(hit => hit || fetch(req).then(res => {
      if (res.ok && res.type === 'basic') {
        const copy = res.clone();
        caches.open(CACHE).then(c => c.put(req, copy)).catch(() => { });
      }
      return res;
    }))
  );
});
