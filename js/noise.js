// Buang Noise: satu-satunya alat yang menghantar fail keluar. Audio dihantar ke Auphonic menggunakan API key pengguna sendiri.
// Dokumen API: https://auphonic.com/help/api/
import { pasangBalik } from './balik.js';
import { t as tr } from './bahasa.js';
import { $, RalatPengguna, keadaan, tunjukRalat, namaAsas, bersihNama, muatTurun, nombor } from './util.js';
import { adaPenghubung, audioAuphonic } from './carian.js';
import { bolehKongsi, pasangKongsi } from './kongsi.js';

const API = 'https://auphonic.com/api/', KUNCI = 'setempat-auphonic-key', TUNGGU = 'setempat-auphonic-kerja', TETAPAN = 'setempat-auphonic-tetapan';
const seksyen = $('noise');
const baca = (k) => { try { return localStorage.getItem(k) || ''; } catch { return ''; } };
const tulis = (k, v) => { try { if (v) localStorage.setItem(k, v); else localStorage.removeItem(k); return true; } catch { return false; } };
const objek = (k) => { try { return JSON.parse(baca(k)) || {}; } catch { return {}; } };
let kunci = baca(KUNCI), akaun = null, fail = null, hasil = null, henti = null, tunda = null; // tunda: rakaman yang menunggu akaun disambung

/* ---------- Auphonic ---------- */
const perluKunci = () => Object.assign(new RalatPengguna(tr('API key ini tak diterima.'), tr('Salin semula key dari akaun Auphonic, kemudian tampal di sini.')), { kunci: true });
const tiadaSambungan = () => new RalatPengguna(tr('Auphonic tak dapat dihubungi.'), tr('Semak internet, kemudian cuba lagi.'));
function semakJawapan(status, d) {
  if (status === 401 || status === 403) throw perluKunci();
  if (status >= 400) throw new RalatPengguna(tr('Auphonic menolak permintaan ini.'), String(d?.error_message || d?.form_errors && JSON.stringify(d.form_errors) || status).slice(0, 240));
}
async function tanya(laluan, { isyarat, isi } = {}) {
  let r;
  try { r = await fetch(API + laluan, { method: isi ? 'POST' : 'GET', headers: { Authorization: `Bearer ${kunci}`, ...(isi && { 'Content-Type': 'application/json' }) }, body: isi && JSON.stringify(isi), signal: isyarat, cache: 'no-store' }); } catch (e) { if (isyarat?.aborted) throw e; throw tiadaSambungan(); }
  const d = await r.json().catch(() => ({})); semakJawapan(r.status, d); return d.data;
}
function hantarFail(uuid, f, isyarat, maju) {
  return new Promise((ok, gagal) => { // XMLHttpRequest, sebab fetch tak melaporkan kemajuan muat naik
    const x = new XMLHttpRequest(), isi = new FormData(); isi.append('input_file', f, f.name);
    x.open('POST', `${API}production/${encodeURIComponent(uuid)}/upload.json`); x.setRequestHeader('Authorization', `Bearer ${kunci}`);
    x.upload.onprogress = (e) => { if (e.lengthComputable) maju(e.loaded / e.total); };
    x.onload = () => { let d = {}; try { d = JSON.parse(x.responseText); } catch { /* bukan JSON */ } try { semakJawapan(x.status, d); ok(); } catch (e) { gagal(e); } };
    x.onerror = () => gagal(tiadaSambungan()); x.onabort = () => gagal(isyarat.reason);
    isyarat.addEventListener('abort', () => x.abort(), { once: true }); x.send(isi);
  });
}
const iaAuphonic = (u) => /^https:\/\/(?:[\w-]+\.)*auphonic\.com\//.test(u || '');
const rehat = (ms, isyarat) => new Promise((ok, gagal) => { const t = setTimeout(ok, ms); isyarat.addEventListener('abort', () => { clearTimeout(t); gagal(isyarat.reason); }, { once: true }); });

/* ---------- Akaun ---------- */
async function muatAkaun() {
  if (!kunci) { segarMula(); return; }
  try { akaun = await tanya('user.json'); } catch (e) { if (e.kunci) { lupaKunci(); ralatKunci(e); return; } }
  segarMula();
}
function segarMula() {
  $('a-kunci').hidden = !!kunci; $('a-pilih').hidden = !kunci;
  const baki = akaun && Number.isFinite(Number(akaun.credits)) ? tr('Baki Auphonic: {0} jam.', nombor(Number(akaun.credits), 1)) : '';
  for (const e of seksyen.querySelectorAll('[data-baki]')) { e.textContent = baki; e.hidden = !baki; }
  for (const e of seksyen.querySelectorAll('[data-jingle]')) e.hidden = !akaun || !!akaun.is_paying_user;
}
function lupaKunci() { kunci = ''; akaun = null; tulis(KUNCI, ''); }
function ralatKunci(e) { keadaan(seksyen, 'mula'); segarMula(); $('a-salah').textContent = `${e.message} ${e.cara}`; $('a-salah').hidden = false; }
$('a-kunci').onsubmit = async (e) => {
  e.preventDefault(); const b = $('a-simpan'), k = $('a-key').value.trim().replace(/^bearer\s+/i, ''); if (!k) return;
  b.disabled = true; $('a-salah').hidden = true; kunci = k;
  try { akaun = await tanya('user.json'); $('a-key').value = ''; tulis(KUNCI, k); segarMula(); if (tunda) { const f = tunda; tunda = null; bukaAudio(f); } } catch (x) { kunci = ''; akaun = null; $('a-salah').textContent = `${x.message} ${x.cara || ''}`; $('a-salah').hidden = false; } finally { b.disabled = false; }
};
export function putusAuphonic() { lupaKunci(); tulis(TUNGGU, ''); $('a-salah').hidden = true; segarMula(); }
$('a-keluar').onclick = putusAuphonic;
export const akaunAuphonic = () => kunci;
export async function semakAuphonic() { akaun = await tanya('user.json'); return akaun; }

/* ---------- Pilih dan tetapan ---------- */
const pilihan = { cara: 'speech_isolation', format: 'mp3', kuat: true, ...objek(TETAPAN) };
for (const r of seksyen.querySelectorAll('input[name=acara],input[name=aformat]')) { const k = r.name.slice(1); r.checked = r.value === pilihan[k]; r.onchange = () => { pilihan[k] = r.value; tulis(TETAPAN, JSON.stringify(pilihan)); }; }
$('a-kuat').checked = pilihan.kuat; $('a-kuat').onchange = (e) => { pilihan.kuat = e.target.checked; tulis(TETAPAN, JSON.stringify(pilihan)); };
const jam = (s) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;

async function bukaAudio(f) {
  const url = URL.createObjectURL(f), a = new Audio(); a.preload = 'metadata';
  try {
    const tempoh = await new Promise((ok, gagal) => { a.onloadedmetadata = () => ok(a.duration); a.onerror = () => gagal(new RalatPengguna(tr('Audio ini tak dapat dibuka.'), tr('Cuba fail MP3, M4A, WAV atau OGG.'))); setTimeout(() => gagal(new Error('audio lambat')), 20000); a.src = url; });
    lepas(); fail = { f, url, tempoh };
    $('a-info').textContent = Number.isFinite(tempoh) ? `${f.name}, ${jam(tempoh)}` : f.name;
    const kurang = akaun && Number.isFinite(tempoh) && Number(akaun.credits) < tempoh / 3600; $('a-kurang').hidden = !kurang;
    keadaan(seksyen, 'kemas'); scrollTo(0, 0);
  } catch (e) { URL.revokeObjectURL(url); tunjukRalat(seksyen, e); }
}
function lepas() { henti?.abort(); henti = null; mainan.berhenti(); for (const x of [fail, hasil]) if (x?.f) URL.revokeObjectURL(x.url); fail = hasil = null; }
$('a-fail').onchange = (e) => { const f = e.target.files[0]; e.target.value = ''; if (f) bukaAudio(f); };
for (const b of seksyen.querySelectorAll('[data-semula]')) b.onclick = () => $('a-fail').click();

/* ---------- Proses ---------- */
function status(t, nota, maju) { $('a-status').textContent = t; $('a-nota').textContent = nota; if (maju === null) $('a-maju').removeAttribute('value'); else $('a-maju').value = maju; }
$('a-mula').onclick = async () => {
  if (!fail) return;
  const { f } = fail, kerja = henti = new AbortController(), isyarat = kerja.signal, nama = bersihNama(namaAsas(f.name)) || 'audio';
  keadaan(seksyen, 'kerja'); status(tr('Menghantar audio ke Auphonic'), tr('Biarkan halaman ini terbuka.'), 0);
  try {
    const p = await tanya('productions.json', { isyarat, isi: {
      metadata: { title: nama }, output_basename: `${nama}-bersih`,
      output_files: [pilihan.format === 'wav' ? { format: 'wav' } : { format: 'mp3', bitrate: '192' }],
      algorithms: { denoise: true, denoisemethod: pilihan.cara, denoiseamount: 0, leveler: pilihan.kuat, normloudness: pilihan.kuat, ...(pilihan.kuat && { loudnesstarget: -14 }), filtering: true }, // -14 LUFS: kekuatan rujukan YouTube
    } });
    await hantarFail(p.uuid, f, isyarat, (n) => status(tr('Menghantar audio ke Auphonic'), tr('Biarkan halaman ini terbuka.'), n));
    await tanya(`production/${encodeURIComponent(p.uuid)}/start.json`, { isyarat, isi: {} });
    tulis(TUNGGU, JSON.stringify({ uuid: p.uuid, nama, masa: Date.now() }));
    await tungguHasil(p.uuid, nama, isyarat);
  } catch (e) { gagal(e, isyarat); } finally { if (henti === kerja) henti = null; }
};
function gagal(e, isyarat) { if (isyarat.aborted) return; if (e.kunci) { lupaKunci(); ralatKunci(e); } else tunjukRalat(seksyen, e); }

async function tungguHasil(uuid, nama, isyarat) {
  status(tr('Auphonic sedang membuang noise'), tr('Biasanya beberapa minit. Awak boleh tutup app, dan sambung kemudian di sini.'), null);
  let d, putus = 0;
  for (let n = 0; ; n++) {
    await rehat(n < 10 ? 3000 : 8000, isyarat);
    try { d = await tanya(`production/${encodeURIComponent(uuid)}.json`, { isyarat }); putus = 0; } catch (e) { isyarat.throwIfAborted(); if (e.kunci || ++putus > 5) throw e; continue; } // internet telefon kadang-kadang terputus seketika
    if (d.status === 3) break; // 3: siap
    if (d.error_message) { tulis(TUNGGU, ''); throw new RalatPengguna(tr('Auphonic tak dapat memproses audio ini.'), String(d.error_message).slice(0, 240)); }
    if (d.status_string) $('a-nota').textContent = tr('Status Auphonic: {0}', d.status_string);
  }
  const o = d.output_files?.find((x) => x.download_url); if (!o) throw new RalatPengguna(tr('Auphonic tak dapat memproses audio ini.'), '');
  status(tr('Memuat turun hasil'), '', null);
  const laman = iaAuphonic(d.status_page) ? d.status_page : 'https://auphonic.com/engine/'; $('a-laman').href = laman;
  if (!iaAuphonic(o.download_url)) { tulis(TUNGGU, ''); hasil = { f: null, url: o.download_url, nama }; keadaan(seksyen, 'luar'); return; } // key hanya dihantar kepada Auphonic
  // Auphonic menghala fail ini ke Amazon S3, jadi CSP dalam index.html perlu membenarkan kedua-duanya.
  // Cara kedua dan ketiga meletakkan key dalam alamat, seperti dalam dokumen Auphonic, sebab sesetengah pelayar menyekat muat turun yang menggunakan header.
  const alamat = new URL(o.download_url); alamat.searchParams.set('bearer_token', kunci);
  const ambil = async (url, headers) => { const r = await fetch(url, { headers, signal: isyarat, credentials: 'omit', referrerPolicy: 'no-referrer' }); if (!r.ok) throw new Error(r.status); return r.blob(); };
  let blob = null;
  for (const cuba of [() => ambil(o.download_url, { Authorization: `Bearer ${kunci}` }), () => ambil(alamat.href), ...(adaPenghubung() ? [() => audioAuphonic(o.download_url, kunci, isyarat)] : [])]) { try { blob = await cuba(); break; } catch (e) { isyarat.throwIfAborted(); console.warn('Muat turun', e); } }
  tulis(TUNGGU, ''); const jenis = /\.wav$/i.test(o.filename || '') || o.format === 'wav' ? 'wav' : 'mp3';
  if (blob) { blob = new Blob([blob], { type: jenis === 'wav' ? 'audio/wav' : 'audio/mpeg' }); hasil = { f: blob, url: URL.createObjectURL(blob), nama: `${nama}-bersih.${jenis}` }; } else hasil = { f: null, url: alamat.href, nama: `${nama}-bersih.${jenis}` }; // dimainkan dan dimuat turun terus dari Auphonic
  kongsi.semula(); if (!blob) $('a-kongsi').hidden = true; else $('a-kongsi').hidden = !bolehKongsi; $('a-terus').hidden = !!blob; $('a-tiadakongsi').hidden = !!blob || !bolehKongsi; $('a-tiadakongsi').textContent = adaPenghubung() ? tr('Kongsi tak dapat disediakan sebab audio gagal diambil. Muat turun dahulu, kemudian kongsi dari telefon.') : tr('Untuk guna butang Kongsi, sambung penghubung Cloudflare dalam Tetapan.'); $('a-banding').hidden = !fail; $('a-siap').textContent = hasil.nama; keadaan(seksyen, 'hasil'); scrollTo(0, 0);
  mainan.buka(fail?.url, hasil.url, !blob); muatAkaun();
}
$('a-batal').onclick = () => { henti?.abort(); henti = null; keadaan(seksyen, fail ? 'kemas' : 'mula'); segarSambung(); };
const kerjaLama = () => { const k = objek(TUNGGU); return k.uuid && Date.now() - k.masa < 7 * 864e5 ? k : null; };
function segarSambung() { const k = kunci && kerjaLama(); $('a-sambung').hidden = !k || seksyen.dataset.tahan === 'kerja'; if (k) $('a-namasambung').textContent = k.nama; }
$('a-teruskan').onclick = async () => {
  const k = kerjaLama(); if (!k) return; henti?.abort(); const kerja = henti = new AbortController(); keadaan(seksyen, 'kerja');
  try { await tungguHasil(k.uuid, k.nama, kerja.signal); } catch (e) { gagal(e, kerja.signal); } finally { if (henti === kerja) henti = null; }
};
$('a-lupakan').onclick = () => { tulis(TUNGGU, ''); segarSambung(); };

/* ---------- Dengar dan banding ---------- */
const mainan = (() => {
  const asal = new Audio(), bersih = new Audio(), btn = $('a-main'), geser = $('a-geser'), kanvas = $('a-gelombang'); let kini = bersih, puncak = new Map(), nombor2 = 0;
  const segar = () => {
    btn.setAttribute('aria-label', kini.paused ? tr('Main') : tr('Henti')); btn.classList.toggle('henti', !kini.paused);
    const t = Number.isFinite(kini.duration) ? kini.duration : 0; geser.max = t || 1; geser.value = kini.currentTime; $('a-masa').textContent = `${jam(kini.currentTime)} / ${jam(t)}`; lukis(t ? kini.currentTime / t : 0);
  };
  function lukis(p) {
    const d = Math.min(devicePixelRatio || 1, 2), w = kanvas.clientWidth * d, h = kanvas.clientHeight * d; if (!w) return;
    if (kanvas.width !== Math.round(w) || kanvas.height !== Math.round(h)) { kanvas.width = w; kanvas.height = h; }
    const c = kanvas.getContext('2d'), n = Math.floor(w / (6 * d)), a = puncak.get(kini); c.clearRect(0, 0, w, h);
    for (let i = 0; i < n; i++) { const v = a ? a[Math.floor(i / n * a.length)] : 0.06, t = Math.max(3 * d, v * h * 0.94); c.fillStyle = i / n < p ? '#F2BE3A' : '#fff'; c.fillRect(i * 6 * d, (h - t) / 2, 3.5 * d, t); }
  }
  async function kira(el, url, n) { // bentuk gelombang. Fail sangat besar dilangkau supaya telefon tak kehabisan memori
    try {
      const b = await (await fetch(url)).arrayBuffer(); if (b.byteLength > 40e6) return;
      const k = new OfflineAudioContext(1, 1, 22050), s = (await k.decodeAudioData(b)).getChannelData(0), a = new Float32Array(160), l = s.length / a.length; let m = 0.05;
      for (let i = 0; i < a.length; i++) { let j = 0, z = 0; for (let q = Math.floor(i * l); q < (i + 1) * l; q += 8) { j += s[q] * s[q]; z++; } a[i] = Math.sqrt(j / (z || 1)); m = Math.max(m, a[i]); }
      if (n === nombor2) { puncak.set(el, a.map((v) => v / m)); segar(); }
    } catch (e) { console.warn('Gelombang', e); }
  }
  for (const a of [asal, bersih]) { a.preload = 'auto'; for (const p of ['play', 'pause', 'ended', 'timeupdate', 'loadedmetadata']) a.addEventListener(p, () => { if (a === kini) segar(); }); }
  bersih.addEventListener('error', () => { if (hasil && !hasil.f && bersih.src === hasil.url && seksyen.dataset.keadaan === 'hasil') keadaan(seksyen, 'luar'); }); // jalan terakhir: ambil di laman Auphonic
  btn.onclick = () => { if (kini.paused) kini.play().catch((e) => console.warn(e)); else kini.pause(); };
  geser.oninput = () => { kini.currentTime = Number(geser.value); segar(); };
  for (const r of seksyen.querySelectorAll('input[name=adengar]')) r.onchange = () => { const lama = kini, jalan = !lama.paused; kini = r.value === 'asal' ? asal : bersih; lama.pause(); kini.currentTime = Math.min(lama.currentTime, Number.isFinite(kini.duration) ? kini.duration : lama.currentTime); if (jalan) kini.play().catch(() => {}); segar(); };
  new ResizeObserver(segar).observe(kanvas);
  return {
    buka(a, b, luar) { const n = ++nombor2; puncak = new Map(); kini = bersih; seksyen.querySelector('input[name=adengar][value=hasil]').checked = true; if (a) { asal.src = a; kira(asal, a, n); } bersih.src = b; if (!luar) kira(bersih, b, n); segar(); },
    berhenti() { nombor2++; asal.pause(); bersih.pause(); },
  };
})();
const kongsi = pasangKongsi($('a-kongsi'), async () => [{ blob: hasil.f, nama: hasil.nama }]);
$('a-turun').onclick = $('a-turun2').onclick = () => {
  if (hasil.f) { muatTurun(hasil.f, hasil.nama); return; }
  const a = Object.assign(document.createElement('a'), { href: hasil.url, download: hasil.nama, target: '_blank', rel: 'noopener noreferrer' }); document.body.append(a); a.click(); a.remove();
};

/** Terima rakaman daripada Rakam Suara. Jika akaun belum disambung, audio dibuka selepas itu. */
export function terimaAudio(f) { if (kunci) bukaAudio(f); else { lepas(); tunda = f; keadaan(seksyen, 'mula'); segarMula(); } }
pasangBalik(['noise'], seksyen, () => { mainan.berhenti(); return false; });
/** Dipanggil setiap kali skrin dibuka atau ditinggalkan. */
export function modNoise(buka) { if (!buka) { mainan.berhenti(); return; } segarMula(); segarSambung(); if (kunci && !akaun) muatAkaun(); }
