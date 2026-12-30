// App dibuka terus dari salinan dalam telefon, kemudian versi baharu disemak di belakang.
// Setiap versi ada simpanannya sendiri (APP + versi). Ia dimuat turun penuh dahulu, barulah penunjuk ditukar, jadi fail lama dan baharu tak bercampur.
const BINA = 'setempat-v121', ENJIN = 'setempat-enjin-1.23.0', BAIK = 'setempat-baik', APP = 'setempat-app-', PENUNJUK = 'setempat-penunjuk', SABAR = 8000; // BINA dinaikkan setiap deploy supaya pelayar memasang sw.js baharu
const FAIL = ['./', 'gaya.css', 'versi.json', 'manifest.webmanifest', 'font/schibsted.woff', 'font/luckiest.woff', 'gambar/tangan.webp', 'ikon/ikon.svg', 'ikon/ikon-192.png', 'ikon/lencana.png', 'ikon/alat-berita.svg', 'ikon/alat-balas.svg', 'ikon/alat-kalendar.svg', 'ikon/contoh.svg',
  'ikon/alat-thumbnail.svg', 'ikon/alat-poster.svg', 'ikon/alat-sensor.svg', 'ikon/alat-latar.svg', 'ikon/alat-video.svg', 'ikon/alat-gambar.svg', 'ikon/alat-teks.svg', 'ikon/alat-tag.svg', 'ikon/alat-huraian.svg', 'ikon/alat-noise.svg', 'ikon/alat-invois.svg', 'ikon/alat-jana.svg', 'ikon/alat-rakam.svg', 'ikon/alat-suara.svg', 'ikon/alat-jadual.svg', 'ikon/petak-video.svg', 'ikon/petak-gambar.svg', 'ikon/petak-teks.svg', 'ikon/petak-tag.svg', 'ikon/petak-thumbnail.svg', 'ikon/petak-latar.svg', 'ikon/petak-huraian.svg', 'ikon/petak-poster.svg', 'ikon/petak-sensor.svg', 'ikon/petak-noise.svg', 'ikon/petak-invois.svg', 'ikon/klik-jari.webp', 'ikon/klik-kursor.svg', 'ikon/klik-bulat.svg',
  'js/app.js', 'js/bahasa.js', 'js/util.js', 'js/model.js', 'js/enjin.js', 'js/pekerja.js', 'js/kunci.js', 'js/latar.js', 'js/video.js', 'js/teks.js', 'js/telegram.js', 'js/skrip.js', 'js/suara-ai.js', 'js/jana.js', 'js/ikon3d.js', 'js/ikon-studio.js', 'js/bentuk3d.js', 'js/papar3d.js', 'js/susun.js', 'js/tag.js', 'js/tetapan.js', 'js/carian.js', 'js/huraian.js', 'js/thumbnail.js', 'js/templat.js', 'js/simpanan.js', 'js/crop.js', 'js/warna.js', 'js/sensor.js', 'js/gerakan.js', 'js/komen.js', 'js/tarikh.js', 'js/peringatan.js', 'js/jaga.js', 'js/berita.js', 'js/balas.js', 'js/balik.js', 'js/seret.js', 'js/cuti.js', 'js/kalendar.js', 'js/bacatarikh.js', 'js/kalendartelefon.js', 'js/bawa.js', 'js/betul.js', 'js/sentuhan.js', 'js/awal.js', 'js/sensor-video.js', 'js/jejak.js', 'js/noise.js', 'js/rakam.js', 'js/pekerja-rakam.js', 'js/jadual.js', 'js/trend.js', 'js/bayaran.js', 'js/youtube.js', 'js/menu.js', 'js/gerak.js', 'js/analisis.js', 'js/salinan.js', 'js/ikon-kategori.js', 'js/invois.js', 'js/invois-pdf.js', 'js/selaras.js', 'js/kongsi-data.js', 'js/kesan.js', 'js/pekerja-ocr.js', 'js/kongsi.js', 'js/terima.js', 'js/kemaskini.js', 'js/zip.js'];

// Pelayan GitHub Pages boleh memberi fail lama hingga 10 minit selepas deploy, dan setiap fail lapuk pada masa berbeza.
// versi.json diambil dengan alamat unik, kemudian semua fail diminta dengan versi itu.
const ambilVersi = (signal = AbortSignal.timeout(SABAR)) => fetch(`versi.json?t=${Date.now()}`, { cache: 'no-store', signal });
async function versiPelayan(signal) { const r = await ambilVersi(signal); if (!r.ok) throw new Error(`versi ${r.status}`); return String((await r.json()).versi); }
const versiDalam = async (c) => { const r = await c.match('versi.json'); try { return r ? (await r.clone().json()).versi : ''; } catch { return ''; } };

/* Versi terakhir yang terbukti boleh dibuka disimpan dalam BAIK (js/awal.js memberitahu). 'guna' = versi rosak yang sedang dielakkan; ia dibuang sendiri bila versi yang lebih baharu keluar. */
const bacaElak = async () => { const r = await (await caches.open(BAIK)).match('guna'); return r ? r.text() : ''; };
/* Simpanan yang sedang digunakan: { n: nama, c: simpanan }. Penunjuk dibaca sekali setiap kali laman dibuka, dan semua fail laman itu datang dari simpanan yang sama.
   Membuka atau membuang simpanan bagi setiap fail pernah membuat laman tergantung, jadi jangan lakukannya di sini. */
let guna = null;
async function baca() {
  const r = await (await caches.open(PENUNJUK)).match('kini'); let n = r ? await r.text() : '', c = n ? await caches.open(n) : null; if (c && !await c.match('versi.json')) { n = ''; c = null; }
  if (!n && await bacaElak()) { n = BAIK; c = await caches.open(BAIK); } return { n, c };
}
const kini = (semula) => (semula || !guna ? (guna = baca().catch((e) => { guna = null; throw e; })) : guna);
const tunjuk = async (n) => (await caches.open(PENUNJUK)).put('kini', new Response(n)); // laman yang terbuka kekal dengan simpanannya sehingga dibuka semula
const lengkap = async (c) => { for (const f of FAIL) if (!await c.match(f)) return false; return true; };
/** Laman membawa versinya sendiri, jadi app tahu versi yang sedang berjalan walaupun versi baharu sudah siap di belakang.
    Fail js diberi komen yang panjangnya ikut versi: Chrome boleh menjalankan kod lama yang sudah diproses jika alamat dan panjang fail sama. */
async function tanda(f, r, v) {
  if (f !== './' && !f.endsWith('.js')) return r; const h = new Headers(r.headers); h.delete('content-length'); h.delete('content-encoding'); let t = await r.text();
  if (f === './') t = t.replace('<html', `<html data-versi="${v.replace(/[^\w.-]/g, '')}"`); else t += `\n//${'-'.repeat([...v].reduce((n, x) => (n * 31 + x.charCodeAt(0)) % 1999, 7))}`; return new Response(t, { headers: h });
}

/** Muat turun versi terkini jika belum ada. true: versi terkini sedia digunakan. false: versi itu sedang dielakkan. Ralat: versi semasa kekal. */
async function jalanKemas(penuh) {
  const v = await versiPelayan(), { n, c: ada } = await baca(); if (v === await bacaElak()) return false;
  if (n === APP + v && penuh !== 'paksa' && (!penuh || await lengkap(ada))) return true;
  for (const k of await caches.keys()) if (k.startsWith(APP) && k !== n && k !== APP + v) await caches.delete(k); // versi sebelum ini kekal sehingga kemas kini seterusnya
  const c = await caches.open(APP + v);
  await Promise.all(FAIL.map(async (f) => { const r = await fetch(`${f}?v=${encodeURIComponent(v)}`, { cache: 'reload', signal: AbortSignal.timeout(60000) }); if (!r.ok) throw new Error(f); await c.put(f, await tanda(f, r, v)); }));
  if (await versiPelayan() !== v) throw new Error('deploy berjalan'); if (v === await bacaElak()) return false;
  await tunjuk(APP + v); await (await caches.open(BAIK)).delete('guna');
  return true;
}
let sedang = null; // satu muat turun pada satu masa, walaupun sw.js lama dan baharu berjalan serentak
const kemas = (penuh) => (sedang ||= (self.navigator.locks ? navigator.locks.request('setempat-kemas', () => jalanKemas(penuh)) : jalanKemas(penuh)).finally(() => { sedang = null; }));

// Ambil alih terus: sw.js yang dibiarkan menunggu pernah membuat laman tersekat semasa dimuat semula.
self.addEventListener('install', (e) => e.waitUntil(kemas(true).then(() => self.skipWaiting())));
self.addEventListener('activate', (e) => e.waitUntil((async () => {
  for (const k of await caches.keys()) if (/^setempat-v\d+$/.test(k)) await caches.delete(k); // simpanan cara lama
  await self.clients.claim();
})()));

/** Pelayar tak boleh guna salinan dalam ingatannya tanpa bertanya di sini dahulu. */
function segar(r) { const h = new Headers(r.headers); h.set('Cache-Control', 'no-cache'); return new Response(r.body, { status: r.status, statusText: r.statusText, headers: h }); }

async function simpanBaik() {
  const { n, c: a } = await baca(); if (!n || n === BAIK || await bacaElak()) return; const b = await caches.open(BAIK), v = await versiDalam(a); if (!v || v === await versiDalam(b) || !await lengkap(a)) return; // salinan mesti lengkap
  await b.delete('versi.json'); for (const f of FAIL) if (f !== 'versi.json') await b.put(f, await a.match(f)); await b.put('versi.json', await a.match('versi.json'));
}
self.addEventListener('message', (e) => { const j = e.data?.jenis, jawab = (x) => e.ports?.[0]?.postMessage(x); e.waitUntil((async () => {
  if (j === 'sihat') { await simpanBaik(); jawab(true); } else if (j === 'sedia') jawab(await kemas()); else if (j === 'segar') jawab(await kemas('paksa')); else if (j === 'ada-lama' || j === 'balik') {
    const b = await caches.open(BAIK), lama = await versiDalam(b); let kini = ''; try { kini = await versiPelayan(AbortSignal.timeout(4000)); } catch { /* tiada internet */ } const ada = !!lama && !!kini && lama !== kini;
    if (j === 'balik' && ada) { await b.put('guna', new Response(kini)); await tunjuk(BAIK); } jawab(ada);
  }
})().catch(() => jawab(false))); });

const had = (p, ms) => Promise.race([p, new Promise((_, gagal) => { setTimeout(() => gagal(new Error('simpanan lambat')), ms); })]);
async function failApp(e, kunci) {
  const laman = e.request.mode === 'navigate'; let n = '', c = null, ada; try { ({ n, c } = await had(kini(laman), 4000)); if (c && !kunci.endsWith('/versi.json')) ada = await had(c.match(kunci), 4000); } catch (x) { console.warn(String(x)); } // simpanan tersekat: teruskan dengan internet
  if (kunci.endsWith('/versi.json')) { try { return segar(await ambilVersi()); } catch (ralat) { const luar = c && await c.match(kunci); if (luar) return segar(luar); throw ralat; } }
  if (ada) return segar(ada);
  // Belum ada salinan (kali pertama, selepas pemulihan, atau fail di luar senarai): ambil dari internet.
  try {
    const v = n.startsWith(APP) ? n.slice(APP.length) : await versiPelayan(), r = await fetch(`${kunci}?v=${encodeURIComponent(v)}`, { cache: 'no-cache', signal: AbortSignal.timeout(SABAR) });
    if (r.ok && !laman && n.startsWith(APP)) e.waitUntil(c.put(kunci, r.clone())); return segar(r);
  } catch (ralat) { const asas = laman && c && await c.match(self.registration.scope); if (asas) return segar(asas); throw ralat; }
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
    const r = failApp(e, u.origin + u.pathname); e.respondWith(r);
    if (e.request.mode === 'navigate') e.waitUntil(r.catch(() => {}).then(() => kemas()).catch(() => {})); // semak di belakang selepas laman diberi
  }
});
