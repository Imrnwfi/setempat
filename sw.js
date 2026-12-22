// Fail app sentiasa disemak terus dengan pelayan bila ada internet (simpanan HTTP tidak dipercayai).
// Salinan simpanan hanya digunakan bila tiada internet atau pelayan terlalu lambat.
const APP = 'setempat-v101', ENJIN = 'setempat-enjin-1.23.0', BAIK = 'setempat-baik', SABAR = 8000;
const FAIL = ['./', 'gaya.css', 'versi.json', 'manifest.webmanifest', 'font/schibsted.woff', 'font/luckiest.woff', 'gambar/tangan.webp', 'ikon/ikon.svg', 'ikon/ikon-192.png', 'ikon/lencana.png', 'ikon/alat-berita.svg', 'ikon/contoh.svg',
  'ikon/alat-thumbnail.svg', 'ikon/alat-poster.svg', 'ikon/alat-sensor.svg', 'ikon/alat-latar.svg', 'ikon/alat-video.svg', 'ikon/alat-gambar.svg', 'ikon/alat-teks.svg', 'ikon/alat-tag.svg', 'ikon/alat-huraian.svg', 'ikon/alat-noise.svg', 'ikon/alat-invois.svg', 'ikon/alat-jana.svg', 'ikon/alat-rakam.svg', 'ikon/alat-suara.svg', 'ikon/alat-jadual.svg', 'ikon/petak-video.svg', 'ikon/petak-gambar.svg', 'ikon/petak-teks.svg', 'ikon/petak-tag.svg', 'ikon/petak-thumbnail.svg', 'ikon/petak-latar.svg', 'ikon/petak-huraian.svg', 'ikon/petak-poster.svg', 'ikon/petak-sensor.svg', 'ikon/petak-noise.svg', 'ikon/petak-invois.svg', 'ikon/klik-jari.webp', 'ikon/klik-kursor.svg', 'ikon/klik-bulat.svg',
  'js/app.js', 'js/bahasa.js', 'js/util.js', 'js/model.js', 'js/enjin.js', 'js/pekerja.js', 'js/kunci.js', 'js/latar.js', 'js/video.js', 'js/teks.js', 'js/telegram.js', 'js/skrip.js', 'js/suara-ai.js', 'js/jana.js', 'js/ikon3d.js', 'js/ikon-studio.js', 'js/bentuk3d.js', 'js/papar3d.js', 'js/susun.js', 'js/tag.js', 'js/tetapan.js', 'js/carian.js', 'js/huraian.js', 'js/thumbnail.js', 'js/templat.js', 'js/simpanan.js', 'js/crop.js', 'js/warna.js', 'js/sensor.js', 'js/gerakan.js', 'js/komen.js', 'js/tarikh.js', 'js/peringatan.js', 'js/jaga.js', 'js/berita.js', 'js/betul.js', 'js/sentuhan.js', 'js/awal.js', 'js/sensor-video.js', 'js/jejak.js', 'js/noise.js', 'js/rakam.js', 'js/pekerja-rakam.js', 'js/jadual.js', 'js/trend.js', 'js/bayaran.js', 'js/youtube.js', 'js/menu.js', 'js/gerak.js', 'js/analisis.js', 'js/salinan.js', 'js/ikon-kategori.js', 'js/invois.js', 'js/invois-pdf.js', 'js/selaras.js', 'js/kongsi-data.js', 'js/kesan.js', 'js/pekerja-ocr.js', 'js/kongsi.js', 'js/terima.js', 'js/kemaskini.js', 'js/zip.js'];

// Pelayan GitHub Pages boleh memberi fail lama hingga 10 minit selepas deploy, dan setiap fail lapuk pada masa berbeza.
// versi.json diambil dengan alamat unik, kemudian semua fail diminta dengan versi itu supaya fail lama dan baharu tak bercampur.
let versi = '';
async function semakVersi(signal) {
  const r = await fetch(`versi.json?t=${Date.now()}`, { cache: 'no-store', signal });
  if (r.ok) versi = encodeURIComponent((await r.clone().json()).versi);
  return r;
}

self.addEventListener('install', (e) => e.waitUntil(caches.open(APP)
  .then(async (c) => { await semakVersi(); await Promise.all(FAIL.map(async (f) => { const r = await fetch(`${f}?v=${versi}`, { cache: 'reload' }); if (!r.ok) throw new Error(f); await c.put(f, r); })); }).then(() => self.skipWaiting())));
self.addEventListener('activate', (e) => e.waitUntil(caches.keys()
  .then((k) => Promise.all(k.filter((n) => n.startsWith('setempat-') && n !== APP && n !== ENJIN && n !== BAIK).map((n) => caches.delete(n))))
  .then(() => self.clients.claim())));

/** Pelayar tak boleh guna salinan dalam ingatannya tanpa bertanya di sini dahulu. */
function segar(r) { const h = new Headers(r.headers); h.set('Cache-Control', 'no-cache'); return new Response(r.body, { status: r.status, statusText: r.statusText, headers: h }); }

/* Versi terakhir yang terbukti boleh dibuka disimpan dalam BAIK (js/awal.js memberitahu). 'guna' = versi rosak yang sedang dielakkan; ia dibuang sendiri bila versi yang lebih baharu keluar. */
let elak; const bacaElak = async () => { if (elak === undefined) { const r = await (await caches.open(BAIK)).match('guna'); elak = r ? await r.text() : ''; } return elak; };
const versiDalam = async (c) => { const r = await c.match('versi.json'); try { return r ? (await r.clone().json()).versi : ''; } catch { return ''; } };
async function simpanBaik() {
  if (await bacaElak()) return; const a = await caches.open(APP), b = await caches.open(BAIK), v = await versiDalam(a); if (!v || v === await versiDalam(b)) return; for (const f of FAIL) if (!await a.match(f)) return; // salinan mesti lengkap
  await b.delete('versi.json'); for (const f of FAIL) if (f !== 'versi.json') await b.put(f, await a.match(f)); await b.put('versi.json', await a.match('versi.json'));
}
self.addEventListener('message', (e) => { const j = e.data?.jenis, jawab = (x) => e.ports[0]?.postMessage(x); e.waitUntil((async () => {
  if (j === 'sihat') { await simpanBaik(); jawab(true); } else if (j === 'ada-lama' || j === 'balik') {
    const b = await caches.open(BAIK), lama = await versiDalam(b); let kini = ''; try { kini = (await (await semakVersi(AbortSignal.timeout(4000))).json()).versi; } catch { /* tiada internet */ } const ada = !!lama && !!kini && lama !== kini;
    if (j === 'balik' && ada) { await b.put('guna', new Response(kini)); elak = kini; } jawab(ada);
  }
})().catch(() => jawab(false))); });

async function terbaru(e, kunci) {
  if (await bacaElak() && !kunci.endsWith('/versi.json')) {
    const b = await caches.open(BAIK), buka = e.request.mode === 'navigate'; if (buka) try { if ((await (await semakVersi(AbortSignal.timeout(4000))).json()).versi !== elak) { await b.delete('guna'); elak = ''; } } catch { /* tiada internet: kekal dengan versi yang baik */ }
    const ada = elak && (await b.match(kunci) || (buka && await b.match(self.registration.scope))); if (ada) return segar(ada);
  }
  const c = await caches.open(APP), henti = new AbortController(), t = setTimeout(() => henti.abort(), SABAR);
  try {
    const json = kunci.endsWith('/versi.json');
    let r; if (json || e.request.mode === 'navigate' || !versi) r = await semakVersi(henti.signal);
    if (!json) r = await fetch(`${kunci}?v=${versi}`, { cache: 'no-cache', signal: henti.signal });
    clearTimeout(t);
    if (r.ok) e.waitUntil(c.put(kunci, r.clone()));
    return segar(r);
  } catch (ralat) {
    clearTimeout(t);
    const ada = await c.match(kunci) || (e.request.mode === 'navigate' && await c.match(self.registration.scope));
    if (ada) return segar(ada);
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

// Peringatan post: penghubung hanya membangunkan telefon. Senarai video dibaca dari cache yang ditulis oleh js/peringatan.js.
const STOR = 'peringatan-setempat';
/** Device lain mungkin sudah menanda video ini. Jadual terkini dibaca dari repo private pengguna sebelum notifikasi dipaparkan; kunci kekal dalam simpanan app. */
async function jadualJauh() {
  const db = await new Promise((ok, gagal) => { const r = indexedDB.open('setempat'); r.onsuccess = () => ok(r.result); r.onerror = () => gagal(r.error); }); let x;
  try { x = await new Promise((ok, gagal) => { const r = db.transaction('selaras').objectStore('selaras').get('sambungan'); r.onsuccess = () => ok(r.result); r.onerror = () => gagal(r.error); }); } finally { db.close(); } if (!x) return {};
  const dari64 = (t) => Uint8Array.from(atob(t.replace(/\s/g, '')), (c) => c.charCodeAt(0)), asas = `https://api.github.com/repos/${encodeURIComponent(x.pemilik)}/${encodeURIComponent(x.repo)}`, isyarat = AbortSignal.timeout(8000);
  const minta = async (u) => { const r = await fetch(asas + u, { cache: 'no-store', signal: isyarat, headers: { Authorization: `Bearer ${x.token}`, Accept: 'application/vnd.github+json' } }); if (!r.ok) throw new Error(r.status); return r.json(); };
  const c = await minta('/contents/setempat.json'), f = JSON.parse(new TextDecoder().decode(dari64(c.content || (await minta(`/git/blobs/${c.sha}`)).content))); if (f.garam !== x.garam) return {};
  const b = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: dari64(f.iv) }, x.kunci, dari64(f.data)), d = JSON.parse(await new Response(new Blob([b]).stream().pipeThrough(new DecompressionStream('gzip'))).text()); return JSON.parse(d.lain?.['setempat-jadual']?.v || '{}');
}
const NAMA = { y: 'YouTube', 1: 'TikTok 1', 2: 'TikTok 2' };
/** Peraturan sama seperti tempat() dan dahPost() dalam js/jadual.js. */
function ikutJauh(x, r) {
  if (!r || !(r.m > x.m)) return x; if (r.padam || !r.tarikh) return null; const a = r.platform >= 1 ? [...String(r.akaun || '1')].filter((k) => k === '1' || k === '2') : [];
  const ke = [...(r.platform === 1 ? [] : ['y']), ...a].filter((k) => !(r.post ? r.post[k] : r.status === 3) && !(k === 'y' && r.trend)).map((k) => NAMA[k]); return ke.length ? { ...x, tajuk: r.tajuk, tarikh: r.tarikh, ke } : null;
}
self.addEventListener('push', (e) => e.waitUntil((async () => {
  const c = await caches.open(STOR), r = await c.match('data'), d = r ? await r.json() : { senarai: [] }, en = d.en, k = new Date(), tarikh = (x) => `${x.getFullYear()}-${String(x.getMonth() + 1).padStart(2, '0')}-${String(x.getDate()).padStart(2, '0')}`, kini = tarikh(k);
  const tunjuk = (tajuk, body) => self.registration.showNotification(tajuk, { body, tag: 'post', renotify: true, icon: 'ikon/ikon-192.png', badge: 'ikon/lencana.png', lang: en ? 'en' : 'ms' });
  if (Date.now() - (d.uji || 0) < 12e4) { await c.put('data', new Response(JSON.stringify({ ...d, uji: 0 }))); return tunjuk(en ? 'Reminders are working' : 'Peringatan berfungsi', en ? 'This is how late posts will show up.' : 'Macam ini rupanya bila ada video terlewat post.'); }
  k.setDate(k.getDate() - 7); const had = tarikh(k); let jauh = {}; if (d.selaras) try { jauh = await jadualJauh(); } catch (x) { console.warn('jadual jauh', String(x)); }
  const s = d.senarai.map((x) => ikutJauh(x, jauh[x.id])).filter((x) => x && x.tarikh <= kini && x.tarikh >= had); if (!s.length) return undefined;
  const hari = (t) => Math.round((new Date(`${kini}T12:00`) - new Date(`${t}T12:00`)) / 864e5), bila = (t) => { const n = hari(t); return n ? (en ? `${n} day${n > 1 ? 's' : ''} late` : `Lewat ${n} hari`) : en ? 'Due today' : 'Sepatutnya hari ini'; };
  if (s.length === 1) return tunjuk(en ? `Not posted yet: ${s[0].tajuk}` : `Belum post: ${s[0].tajuk}`, `${s[0].ke.join(', ')}. ${bila(s[0].tarikh)}.`);
  return tunjuk(en ? `${s.length} videos not posted yet` : `${s.length} video belum dipost`, s.slice(0, 4).map((x) => `${x.tajuk} (${x.ke.join(', ')})`).join('\n'));
})()));
self.addEventListener('notificationclick', (e) => { e.notification.close(); e.waitUntil((async () => {
  await (await caches.open(STOR)).put('buka', new Response(String(Date.now()))); const t = (await self.clients.matchAll({ type: 'window', includeUncontrolled: true })).find((x) => x.url.startsWith(self.registration.scope)); if (t) return t.focus(); return self.clients.openWindow(`${self.registration.scope}#jadual`);
})()); });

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
