// Data alat selain Invoice yang diselaraskan antara peranti: tetapan (localStorage), templat dan ikon sendiri (IndexedDB).
// Bahasa sengaja tidak termasuk. API key hanya disertakan jika suis dalam Tetapan dihidupkan di device ini.
import { $ } from './util.js';
import { BULANAN, hariKekal, HARIAN, hariLepas } from './gerak.js';
import { lapang } from './kemaskini.js';
import { buangRekod, letakRekod, semua } from './simpanan.js';
import { dari64, ke64, naikAset, turunAset } from './selaras.js';

export const TETAPAN = ['thumbnail-default', 'poster-default', 'templat-app', 'poster-susunan', 'warna-terkini', 'huraian-tetap', 'tag-saluran', 'auphonic-tetapan', 'susunan-utama', 'jadual-ikon', 'telegram', 'hari-upload', 'suara-ai', 'huraian-draf', 'skrip', 'kalendar-atur'].map((k) => `setempat-${k}`);
export const JADUAL = ['setempat-jadual', 'setempat-trend', 'setempat-reward', 'setempat-playlist', 'setempat-ikon-kategori', 'setempat-skrip-senarai', 'setempat-suara-skrip', 'setempat-paid', 'setempat-syarikat', 'setempat-komen-selesai', 'setempat-betul', 'setempat-jawapan', 'setempat-berita-atur', 'setempat-balas', 'setempat-balas-guna', 'setempat-kalendar']; TETAPAN.push(...JADUAL); // senarai berkunci, digabung satu rekod demi satu rekod
const SAMBUNGAN = ['setempat-ai', 'setempat-youtube-key', 'setempat-auphonic-key'], SUIS = 'setempat-selaras-kunci', DRAFTEKS = ['setempat-huraian-draf', 'setempat-skrip'];
const REKOD = 'setempat-selaras-tetapan', KEDAI = ['templat', 'ikon', 'sejarah', 'draf'], SEJARAH = 'setempat-views-sejarah';
const baca = (k) => { try { return localStorage.getItem(k); } catch { return null; } };
let perluMuat = false, tertangguh = false, adaJauh = false, terus = false; // terus: suis baru dihidupkan, jadi key boleh masuk tanpa kembali ke skrin utama
// Suis: 'baharu' (dihidupkan, belum selaras), '1' (hidup), 'buang' (ditutup, key belum dibuang dari GitHub) atau tiada.
const suis = () => baca(SUIS), hidupKunci = () => ['1', 'baharu'].includes(suis()), senaraiKunci = () => (hidupKunci() ? [...TETAPAN, ...SAMBUNGAN] : TETAPAN);
let aset = { senarai: {}, padam: {} }; // senarai: uid -> { jenis, masa, f, k }. f ialah fail dalam repo, k kuncinya. padam: uid -> masa

const iaUtama = () => ['', '#', '#utama'].includes(location.hash);
const bolehGuna = () => (iaUtama() || (terus && location.hash === '#tetapan')) && lapang();
const sedangSunting = () => ['#thumbnail', '#poster'].includes(location.hash.split('/')[0]); // draf yang sedang dibuka tak dihantar atau diganti
export async function muatAset() { const a = (await semua('selaras')).find((x) => x.id === 'aset'); if (a) aset = { senarai: a.senarai, padam: a.padam }; }
const simpanAset = () => letakRekod('selaras', { id: 'aset', ...aset });

// Rekod views harian berada dalam localStorage. Di sini setiap hari yang sudah lepas dilayan sebagai satu rekod; hari ini belum muktamad, jadi ia tak dihantar.
const bacaHari = () => { try { const d = JSON.parse(baca(SEJARAH)); return d && typeof d === 'object' && !Array.isArray(d) ? d : {}; } catch { return {}; } }, tulisHari = (d) => localStorage.setItem(SEJARAH, JSON.stringify(d));
const semuaK = async (kedai) => (kedai === 'draf' ? (sedangSunting() ? [] : (await semua('draf')).filter((x) => ['thumbnail', 'poster'].includes(x.id) && x.masa).map((x) => ({ ...x, uid: `draf-${x.id}` }))) : kedai !== 'sejarah' ? semua(kedai) : Object.entries(bacaHari()).filter(([k, x]) => k < hariLepas(0) && x?.t && x.v).map(([id, x]) => ({ id, uid: `sejarah-${id}`, masa: x.t, v: x.v })));
async function buangK(kedai, id) { if (kedai !== 'sejarah') { await buangRekod(kedai, id); perluMuat = true; return; } const d = bacaHari(); delete d[id]; tulisHari(d); }
/** Hari lama yang tak lagi disimpan dibuang di semua device. */
function kemasHari() {
  const u = Object.entries(aset.senarai).filter(([, x]) => x.jenis === 'sejarah').map(([k]) => k.slice(8)), kekal = hariKekal([...u, ...Object.keys(bacaHari())], hariLepas(HARIAN), hariLepas(BULANAN)); let ubah = false;
  for (const h of u) if (!kekal.has(h)) { const k = `sejarah-${h}`; aset.padam[k] = Math.max(Date.now(), aset.senarai[k].masa + 1); delete aset.senarai[k]; ubah = true; } return ubah;
}

/* ---------- Tetapan ---------- */
/** Catat masa setiap tetapan berubah dengan membandingkannya dengan nilai terakhir dilihat. Memulangkan { rekod, ubah }. */
export function catat() {
  let r; try { r = JSON.parse(baca(REKOD)) || {}; } catch { r = {}; }
  let ubah = false;
  for (const k of senaraiKunci()) { const v = baca(k); if ((r[k]?.v ?? null) !== v) { r[k] = { v, m: r[k] ? Math.max(Date.now(), r[k].m + 1) : 1 }; ubah = true; } }
  if (ubah) tulisRekod(r);
  return { r, ubah };
}
const tulisRekod = (r) => { try { localStorage.setItem(REKOD, JSON.stringify(r)); } catch { /* simpanan disekat */ } };
/** Kali pertama dua peranti bertemu, gabungkan tetapan kedua-duanya supaya tiada yang hilang. */
function satukan(sini, sana) {
  try {
    const a = JSON.parse(sini), b = JSON.parse(sana);
    if (Array.isArray(a) && Array.isArray(b)) { const ada = new Set(b.map((x) => JSON.stringify(x))); return JSON.stringify([...b, ...a.filter((x) => !ada.has(JSON.stringify(x)))]); }
    if (a && b && typeof a === 'object' && typeof b === 'object') return JSON.stringify({ ...a, ...Object.fromEntries(Object.entries(b).filter(([, v]) => v !== '' && v !== null)) });
  } catch { /* teks biasa */ }
  return sana || sini;
}

/** Draf yang sudah ada di dua device sebelum bertemu: kedua-dua teks dikekalkan, satu di bawah yang lain. */
function satukanDraf(sini, sana) {
  try { const a = JSON.parse(sini) || {}, b = JSON.parse(sana) || {}, h = { ...a, ...b }; for (const k of Object.keys(a)) if (typeof a[k] === 'string' && a[k].trim()) { if (!b[k]?.trim()) h[k] = a[k]; else if (['isi', 'app', 'video'].includes(k) && !b[k].includes(a[k])) h[k] = a[k].includes(b[k]) ? a[k] : `${b[k]}\n\n${a[k]}`; } return JSON.stringify(h); } catch { return sana || sini; }
}
/** Suis "Selaraskan sambungan". Bila ditutup, key dibuang daripada fail di GitHub pada selarasan seterusnya; key dalam device ini kekal. */
export const statusKunci = () => ({ hidup: hidupKunci(), adaJauh });
export function aturKunci(hidup) {
  let r; try { r = JSON.parse(baca(REKOD)) || {}; } catch { r = {}; } for (const k of SAMBUNGAN) delete r[k]; tulisRekod(r);
  terus = hidup; localStorage.setItem(SUIS, hidup ? 'baharu' : 'buang');
}
/** Dipanggil selepas selaras berjaya. */
export const kunciSiap = () => { if (suis() === 'baharu') localStorage.setItem(SUIS, '1'); else if (suis() === 'buang') { localStorage.removeItem(SUIS); adaJauh = false; } };

/** Jadual digabung satu demi satu video, jadi dua device boleh menambah serentak. Yang terkini menang. */
export function gabungJadual(a, b) {
  const senarai = (t) => { try { const d = JSON.parse(t); return d && typeof d === 'object' && !Array.isArray(d) ? d : {}; } catch { return {}; } }, x = senarai(a), y = senarai(b), h = {};
  for (const k of [...new Set([...Object.keys(x), ...Object.keys(y)])].sort()) h[k] = !y[k] || x[k]?.m > y[k].m ? x[k] : y[k];
  return JSON.stringify(h);
}
/** Gabung bahagian ini dalam fail utama. Tiada sambungan internet di sini. */
export async function gabungLain(jauh) {
  const { r } = catat(), lain = {}, boleh = bolehGuna(); tertangguh = false;
  adaJauh = SAMBUNGAN.some((k) => jauh?.lain?.[k]?.v);
  if (!suis()) for (const k of SAMBUNGAN) if (jauh?.lain?.[k]) lain[k] = jauh.lain[k]; // device ini tak guna, tapi device lain mungkin guna
  for (const k of senaraiKunci()) {
    const a = r[k], b = jauh?.lain?.[k], sah = b && (b.v === null || typeof b.v === 'string') && Number(b.m) > 0; lain[k] = a;
    if (JADUAL.includes(k) && sah && b.v && a?.v && a.v !== b.v) {
      const v = gabungJadual(a.v, b.v), jadi = { v, m: v === b.v ? b.m : Math.max(a.m, b.m + 1) };
      if (v !== a.v) { localStorage.setItem(k, v); dispatchEvent(new Event('setempat-jadual')); } r[k] = lain[k] = jadi; continue;
    }
    if (JADUAL.includes(k) && sah && b.v && !a?.v) { localStorage.setItem(k, b.v); dispatchEvent(new Event('setempat-jadual')); r[k] = lain[k] = { v: b.v, m: b.m }; continue; }
    if (JADUAL.includes(k) && sah && !b.v) { if (a?.v) r[k] = lain[k] = { v: a.v, m: Math.max(a.m, b.m + 1) }; continue; } // video dipadam satu demi satu, jadi data kosong tak pernah memadam seluruh jadual
    if (SAMBUNGAN.includes(k) && sah && !b.v && a?.v && suis() === 'baharu') { r[k] = lain[k] = { v: a.v, m: b.m + 1 }; continue; } // baru dihidupkan: key di sini mengisi yang kosong
    if (!sah || (a && a.m > b.m) || (a && a.m === b.m && a.v === b.v)) continue;
    const baharu = DRAFTEKS.includes(k) && a?.m === 1 && a.v && b.v ? { v: satukanDraf(a.v, b.v), m: b.m + 1 } : a && a.m === b.m ? { v: satukan(a.v, b.v), m: b.m + 1 } : { v: b.v, m: b.m };
    // Alat yang terbuka memegang nilai lama, jadi tetapan hanya ditukar di skrin utama. Sementara itu nilai jauh dikekalkan.
    if (a?.v === baharu.v) { r[k] = lain[k] = baharu; continue; }
    if (!boleh) { tertangguh = true; lain[k] = { v: b.v, m: b.m }; continue; }
    if (baharu.v === null) localStorage.removeItem(k); else localStorage.setItem(k, baharu.v);
    r[k] = lain[k] = baharu; perluMuat = true;
  }
  for (const k of Object.keys(lain)) if (!lain[k]) delete lain[k];
  tulisRekod(r);
  for (const [u, m] of Object.entries(jauh?.padamAset || {})) aset.padam[u] = Math.max(Number(m) || 0, aset.padam[u] || 0);
  for (const [u, x] of Object.entries(jauh?.aset || {})) if (KEDAI.includes(x?.jenis) && x.masa > (aset.senarai[u]?.masa || 0)) aset.senarai[u] = x;
  for (const u of Object.keys(aset.senarai)) if (aset.padam[u] >= aset.senarai[u].masa) delete aset.senarai[u];
  for (const kedai of KEDAI) for (const x of await semuaK(kedai)) if (x.uid && aset.padam[x.uid] >= x.masa) await buangK(kedai, x.id);
  await simpanAset();
  return { lain, aset: aset.senarai, padamAset: aset.padam };
}
export const tandaLain = (d) => [d.lain, d.aset].map((o) => Object.entries(o || {}).map(([k, x]) => `${k}@${x.m ?? x.masa}`).sort()).concat([Object.entries(d.padamAset || {}).sort()]);

/* ---------- Templat dan ikon: satu fail berkunci bagi setiap rekod ---------- */
const alir = async (b, a) => new Uint8Array(await new Response(new Blob([b]).stream().pipeThrough(a)).arrayBuffer());
export async function keTeks(n) {
  if (n instanceof Blob) return { $fail: ke64(new Uint8Array(await n.arrayBuffer())), jenis: n.type };
  if (Array.isArray(n)) return Promise.all(n.map(keTeks));
  if (n && typeof n === 'object') return Object.fromEntries(await Promise.all(Object.entries(n).map(async ([k, v]) => [k, await keTeks(v)])));
  return n;
}
export function dariTeks(n) {
  if (Array.isArray(n)) return n.map(dariTeks);
  if (n && typeof n === 'object') return '$fail' in n ? new Blob([dari64(n.$fail)], { type: /^image\/(webp|png|jpeg)$/.test(n.jenis) ? n.jenis : 'image/webp' }) : Object.fromEntries(Object.entries(n).map(([k, v]) => [k, dariTeks(v)]));
  return n;
}
const kunciAset = (k, guna) => crypto.subtle.importKey('raw', dari64(k), 'AES-GCM', false, [guna]);
async function hantarRekod(kedai, x) {
  const { id, url, ...isi } = x, k = ke64(crypto.getRandomValues(new Uint8Array(32))), iv = crypto.getRandomValues(new Uint8Array(12));
  const mampat = await alir(new TextEncoder().encode(JSON.stringify(await keTeks(isi))), new CompressionStream('gzip')), sulit = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, await kunciAset(k, 'encrypt'), mampat));
  const bait = new Uint8Array(12 + sulit.length); bait.set(iv); bait.set(sulit, 12);
  aset.senarai[x.uid] = { jenis: kedai, masa: x.masa, f: await naikAset(bait), k }; await simpanAset();
}
async function terimaRekod(uid, e, lama) {
  const b = await turunAset(e.f); if (!b) { console.warn('aset tiada', e.f); return; }
  const r = dariTeks(JSON.parse(new TextDecoder().decode(await alir(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: b.subarray(0, 12) }, await kunciAset(e.k, 'decrypt'), b.subarray(12)), new DecompressionStream('gzip')))));
  if (e.jenis === 'sejarah') { const h = uid.slice(8), d = bacaHari(); if (!/^\d{4}-\d\d-\d\d$/.test(h) || typeof r.v !== 'string' || d[h]?.t >= e.masa) return; d[h] = { t: e.masa, v: r.v }; tulisHari(d); dispatchEvent(new Event('setempat-jadual')); return; }
  if (e.jenis === 'draf' && !['draf-thumbnail', 'draf-poster'].includes(uid)) return;
  // Id ikon hanya bermakna dalam peranti asal. Gambarnya sudah ada dalam templat.
  for (const i of r.reka?.ikon || []) if (typeof i.ikon === 'number') i.ikon = `j${i.ikon}`;
  await letakRekod(e.jenis, { ...r, uid, masa: e.masa, ...(e.jenis === 'draf' ? { id: uid.slice(5) } : lama && { id: lama.id }) }); perluMuat = true;
}
/** Hantar yang baharu di sini, ambil yang baharu di sana. Memulangkan true jika fail utama perlu dikemas kini. */
export async function selarasAset() {
  let naik = kemasHari(); const ada = new Map();
  for (const kedai of KEDAI) {
    for (const x of await semuaK(kedai)) {
      if (aset.padam[x.uid] >= x.masa) continue;
      if (!x.uid) { x.uid = crypto.randomUUID(); x.masa = 1; await letakRekod(kedai, x); }
      ada.set(x.uid, x);
      if (!(aset.senarai[x.uid]?.masa >= x.masa)) { await hantarRekod(kedai, x); naik = true; }
    }
  }
  for (const [uid, e] of Object.entries(aset.senarai)) if (!(ada.get(uid)?.masa >= e.masa) && !(e.jenis === 'draf' && sedangSunting())) await terimaRekod(uid, e, ada.get(uid));
  return naik;
}

/* ---------- Digunakan oleh penyunting thumbnail dan poster ---------- */
const beritahu = () => dispatchEvent(new Event('setempat-ubah'));
/** Simpan templat atau ikon dengan pengenal yang sama di semua peranti. */
export async function simpanBersama(kedai, x) {
  const lama = x.id && (await semua(kedai)).find((y) => y.id === x.id);
  x.uid = lama?.uid || x.uid || crypto.randomUUID(); x.masa = Math.max(Date.now(), (lama?.masa || 0) + 1);
  const id = await letakRekod(kedai, x); beritahu(); return id;
}
export async function buangBersama(kedai, id) {
  const x = (await semua(kedai)).find((y) => y.id === id);
  if (x?.uid) { await muatAset(); aset.padam[x.uid] = Math.max(Date.now(), x.masa + 1); delete aset.senarai[x.uid]; await simpanAset(); }
  await buangRekod(kedai, id); beritahu();
}

/** Draf thumbnail atau poster yang dibuang di sini turut dibuang di device lain. */
export async function buangDrafBersama(id, masa) {
  await muatAset(); const u = `draf-${id}`; aset.padam[u] = Math.max(Date.now(), (masa || 0) + 1, (aset.senarai[u]?.masa || 0) + 1); delete aset.senarai[u]; await simpanAset();
}
let tundaHantar = 0;
/** Selaraskan selepas berhenti menaip. */
export const hantarNanti = (lambat = 4000) => { clearTimeout(tundaHantar); tundaHantar = setTimeout(beritahu, lambat); };

/** Muat semula app supaya alat membaca data baharu, hanya di skrin utama dan bila tiada kerja terbuka. */
export function muatJikaPerlu() { if (perluMuat && bolehGuna() && !$('i-isi').contains(document.activeElement)) { perluMuat = terus = false; location.reload(); } }
export const adaTertangguh = () => tertangguh;
