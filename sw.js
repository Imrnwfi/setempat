// Naikkan nombor versi setiap kali app dikemas kini.
const APP = 'setempat-v3', ENJIN = 'setempat-enjin-1.23.0';
const FAIL = ['./', 'gaya.css', 'manifest.webmanifest', 'font/schibsted.woff', 'ikon/ikon.svg', 'ikon/ikon-192.png', 'ikon/contoh.svg',
  'js/app.js', 'js/util.js', 'js/model.js', 'js/enjin.js', 'js/pekerja.js', 'js/kunci.js', 'js/latar.js', 'js/video.js', 'js/teks.js', 'js/zip.js'];

self.addEventListener('install', (e) => e.waitUntil(caches.open(APP).then((c) => c.addAll(FAIL)).then(() => self.skipWaiting())));
self.addEventListener('activate', (e) => e.waitUntil(caches.keys()
  .then((k) => Promise.all(k.filter((n) => n.startsWith('setempat-') && n !== APP && n !== ENJIN).map((n) => caches.delete(n))))
  .then(() => self.clients.claim())));

self.addEventListener('fetch', (e) => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET') return;
  // Enjin dan model tak berubah: simpan sekali, guna semula tanpa internet.
  if (u.href.startsWith('https://cdn.jsdelivr.net/npm/onnxruntime-web@1.23.0/') || u.pathname.endsWith('.onnx')) {
    e.respondWith(caches.open(ENJIN).then(async (c) => {
      const ada = await c.match(u.href);
      if (ada) return ada;
      const r = await fetch(u.href, { mode: 'cors', credentials: 'omit' });
      if (r.ok) e.waitUntil(c.put(u.href, r.clone()));
      return r;
    }));
  } else if (u.origin === location.origin) {
    // Fail app: ambil yang terbaru, guna salinan jika tiada internet.
    e.respondWith(fetch(e.request).then((r) => {
      if (r.ok) { const s = r.clone(); e.waitUntil(caches.open(APP).then((c) => c.put(e.request, s))); }
      return r;
    }).catch(() => caches.match(e.request, { ignoreSearch: true }).then((r) => r || caches.match('./'))));
  }
});
