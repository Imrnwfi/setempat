// Fail app sentiasa disemak terus dengan pelayan bila ada internet (simpanan HTTP tidak dipercayai).
// Salinan simpanan hanya digunakan bila tiada internet atau pelayan terlalu lambat.
const APP = 'setempat-v17', ENJIN = 'setempat-enjin-1.23.0', SABAR = 8000;
const FAIL = ['./', 'gaya.css', 'versi.json', 'manifest.webmanifest', 'font/schibsted.woff', 'font/luckiest.woff', 'gambar/tangan.webp', 'ikon/ikon.svg', 'ikon/ikon-192.png', 'ikon/contoh.svg',
  'ikon/petak-video.svg', 'ikon/petak-gambar.svg', 'ikon/petak-teks.svg', 'ikon/petak-tag.svg', 'ikon/petak-thumbnail.svg', 'ikon/petak-latar.svg', 'ikon/petak-huraian.svg', 'ikon/petak-poster.svg', 'ikon/petak-sensor.svg', 'ikon/petak-noise.svg', 'ikon/petak-invois.svg', 'ikon/klik-jari.webp', 'ikon/klik-kursor.svg', 'ikon/klik-bulat.svg',
  'js/app.js', 'js/bahasa.js', 'js/util.js', 'js/model.js', 'js/enjin.js', 'js/pekerja.js', 'js/kunci.js', 'js/latar.js', 'js/video.js', 'js/teks.js', 'js/tag.js', 'js/huraian.js', 'js/thumbnail.js', 'js/templat.js', 'js/simpanan.js', 'js/crop.js', 'js/warna.js', 'js/sensor.js', 'js/noise.js', 'js/invois.js', 'js/invois-pdf.js', 'js/selaras.js', 'js/kesan.js', 'js/pekerja-ocr.js', 'js/kongsi.js', 'js/terima.js', 'js/kemaskini.js', 'js/zip.js'];

self.addEventListener('install', (e) => e.waitUntil(caches.open(APP)
  .then((c) => c.addAll(FAIL.map((f) => new Request(f, { cache: 'reload' })))).then(() => self.skipWaiting())));
self.addEventListener('activate', (e) => e.waitUntil(caches.keys()
  .then((k) => Promise.all(k.filter((n) => n.startsWith('setempat-') && n !== APP && n !== ENJIN).map((n) => caches.delete(n))))
  .then(() => self.clients.claim())));

async function terbaru(e, kunci) {
  const c = await caches.open(APP), henti = new AbortController(), t = setTimeout(() => henti.abort(), SABAR);
  try {
    const r = await fetch(kunci, { cache: 'no-cache', signal: henti.signal });
    clearTimeout(t);
    if (r.ok) e.waitUntil(c.put(kunci, r.clone()));
    return r;
  } catch (ralat) {
    clearTimeout(t);
    const ada = await c.match(kunci) || (e.request.mode === 'navigate' && await c.match(self.registration.scope));
    if (ada) return ada;
    throw ralat;
  }
}

// Android menghantar fail yang dikongsi sebagai POST. Ia berhenti di sini dan tak pernah sampai ke pelayan.
async function terima(req) {
  const laman = self.registration.scope;
  try {
    const f = (await req.formData()).getAll('fail').find((x) => x instanceof File && x.size);
    if (f) {
      const c = await caches.open('terima-setempat');
      await c.put('fail', new Response(f, { headers: { 'content-type': f.type || 'application/octet-stream', 'x-nama': encodeURIComponent(f.name) } }));
    }
    return Response.redirect(laman + '#terima', 303);
  } catch { return Response.redirect(laman, 303); }
}

self.addEventListener('fetch', (e) => {
  if (e.request.method === 'POST' && e.request.url === new URL('terima', self.registration.scope).href) { e.respondWith(terima(e.request)); return; }
  if (e.request.method !== 'GET') return;
  const u = new URL(e.request.url);
  // Enjin dan model tak berubah: simpan sekali, guna semula tanpa internet.
  if (u.href.startsWith('https://cdn.jsdelivr.net/npm/onnxruntime-web@1.23.0/') || (u.origin === location.origin && (u.pathname.endsWith('.onnx') || u.pathname.includes('/ocr/')))) {
    e.respondWith(caches.open(ENJIN).then(async (c) => {
      const ada = await c.match(u.href);
      if (ada) return ada;
      const r = await fetch(u.href, { mode: 'cors', credentials: 'omit' });
      if (r.ok) e.waitUntil(c.put(u.href, r.clone()));
      return r;
    }));
  } else if (u.origin === location.origin) {
    e.respondWith(terbaru(e, u.origin + u.pathname));
  }
});
