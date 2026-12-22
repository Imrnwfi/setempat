// Trend: kumpul link video YouTube, kira bilangan dan views mengikut kategori dan app, dan tunjuk yang paling naik.
import { bahasa, t as tr } from './bahasa.js';
import { $, bukaBorang, jagaSentuhan, RalatPengguna, tekanLama } from './util.js';
import { salin } from './tag.js';
import { adaPenghubung, gambarIkon, ikonApp, IKONSAH, maklumatVideo } from './carian.js';
import { palingMirip, perluBaharu, waktuTerbaik } from './analisis.js';
import { buatGerak, BULANAN, hariKekal, HARIAN, hariLepas } from './gerak.js';
import { cadangIkon, senaraiIkon, svgIkon } from './ikon-kategori.js';
import { hiasMenu, tutupMenu } from './menu.js';
import { pudar, susunLembut, tarikSegar, timbul } from './gerakan.js';
import { pasangTarikh } from './tarikh.js';
import { buang as buangBetul, linkBertukar } from './betul.js';
import { bukaYouTube, dataPlaylist, dataVideo, kunciYouTube, tutupYouTube } from './youtube.js';

const KUNCI = 'setempat-trend', REWARD = 'setempat-reward', IKUT = 'setempat-playlist', SEMAKAN = 'setempat-playlist-semak', JAM = 36e5, LIHAT = 'setempat-trend-paparan', VIEWS = 'setempat-trend-views', SEJARAH = 'setempat-views-sejarah', IKONKAT = 'setempat-ikon-kategori', LUPUT = 90 * 864e5, SEGAR = 6 * 36e5, SEDIA = ['eWallet', 'Bank', 'Bantuan kerajaan', 'Pelaburan', 'Pinjaman', 'Kad kredit', 'Cukai', 'Shopping', 'Telco'];
const dialog = $('r-dialog'), medan = { app: $('r-app'), kategori: $('r-kategori') };
const buat = (n, sifat = {}, ...anak) => { const e = Object.assign(document.createElement(n), sifat); e.append(...anak.filter((x) => x || x === 0)); return e; };
const bacaObjek = (k) => { try { const d = JSON.parse(localStorage.getItem(k)); return d && typeof d === 'object' && !Array.isArray(d) ? d : {}; } catch { return {}; } };
const baca = () => bacaObjek(KUNCI);
let undur = () => {}, tempoh = 7, ikut = 'kategori', susun = 'views', lihat = 'senarai', dipilih = '', terbuka = new Set();
try { if (localStorage.getItem(LIHAT) === 'gelembung') lihat = 'gelembung'; } catch { /* simpanan disekat */ }
/** Lukis semula paparan yang sedang dibuka sahaja. */
/* ---------- Pencapaian ---------- */
// CAPAI (device ini sahaja): { tahap: { 'yt:id': tahap terakhir }, tunggu: ['yt:id'] }. Kali pertama hanya direkod, supaya video lama tak dikira sebagai berita.
const CAPAI = 'setempat-capai', TAHAP = [1000, 5000, 10000, 50000, 100000, 500000, 1000000]; let tandaSenarai = '';
function paparCapai(ada, simpan) {
  const k = $('r-capai'), d = bacaObjek(CAPAI), pertama = !d.tahap, tahap = { ...d.tahap }, peta = new Map(ada); let ubah = pertama, tunggu = (Array.isArray(d.tunggu) ? d.tunggu : []).filter((id) => peta.has(id));
  for (const [id] of ada) { const v = simpan[id.slice(3)]?.v; if (typeof v !== 'number') continue; const n = TAHAP.filter((x) => v >= x).at(-1) || 0; if (id in tahap ? n > tahap[id] : true) { if (id in tahap && !pertama) tunggu = [...tunggu.filter((x) => x !== id), id]; tahap[id] = n; ubah = true; } }
  const simpanCapai = (t) => { try { localStorage.setItem(CAPAI, JSON.stringify({ tahap, tunggu: t })); } catch { /* ruang penuh: kad keluar lagi nanti */ } }; if (ubah) simpanCapai(tunggu);
  if (k.hidden && tunggu.length) { k.classList.remove('kilat'); void k.offsetWidth; k.classList.add('kilat'); } k.hidden = !tunggu.length; if (k.hidden) return; const s = tunggu.sort((a, b) => tahap[b] - tahap[a]), id = s[0], x = peta.get(id), img = buat('img', { alt: '', referrerPolicy: 'no-referrer', onerror: () => img.remove() }); img.src = `https://i.ytimg.com/vi/${id.slice(3)}/mqdefault.jpg`; pudar(img);
  k.replaceChildren(buat('a', { href: x.url, target: '_blank', rel: 'noopener noreferrer' }, buat('span', { className: 'g-gambar', innerHTML: MAIN }, img), buat('span', {}, buat('b', {}, tr('Cecah {0} views', tahap[id].toLocaleString(bahasa === 'en' ? 'en' : 'ms'))), buat('small', {}, tajukVideo(x)), s.length > 1 && buat('small', {}, tr('dan {0} video lagi', s.length - 1)))),
    buat('button', { type: 'button', ariaLabel: tr('Tutup'), innerHTML: SILANG, onclick: () => { simpanCapai([]); k.hidden = true; } }));
}
let luar = { papar: () => {}, id: () => [], siap: () => {} }; export const sambungLuar = (x) => { luar = x; }; // Paid video (bayaran.js) menumpang views dan paparan di sini
export function segarPaparan() { luar.papar(); if (!$('j-trend').hidden) paparTrend(); if (!$('j-referral').hidden) paparReward(); if (dialogG.open) paparGaris(); if (dialogP.open) paparSenaraiMain(); }
const tempatan = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
function tulis(fn, kunci = KUNCI) {
  const d = bacaObjek(kunci); fn(d); for (const [k, x] of Object.entries(d)) if (x.padam && Date.now() - x.m > LUPUT) delete d[k];
  try { localStorage.setItem(kunci, JSON.stringify(d)); $('j-salah').hidden = true; } catch { $('j-salah').hidden = false; return false; }
  segarPaparan(); dispatchEvent(new Event('setempat-ubah')); return true;
}
const cap = (x) => Math.max(Date.now(), (x?.m || 0) + 1);

/* ---------- Link ---------- */
/** Kenal pasti satu link YouTube. Kunci yang sama bermaksud video yang sama, walaupun bentuk linknya berbeza. */
export function bacaLink(teks) {
  let u; try { u = new URL(/^https?:\/\//i.test(teks) ? teks : `https://${teks}`); } catch { return null; }
  const hos = u.hostname.toLowerCase().replace(/^(www|m|music)\./, ''), p = u.pathname.split('/').filter(Boolean);
  const id = hos === 'youtu.be' ? p[0] : hos === 'youtube.com' ? (p[0] === 'watch' ? u.searchParams.get('v') : ['shorts', 'live', 'embed'].includes(p[0]) ? p[1] : '') : '';
  return /^[\w-]{11}$/.test(id || '') ? { kunci: `yt:${id}`, url: `https://www.youtube.com/watch?v=${id}` } : null;
}
/** ID playlist daripada youtube.com/playlist?list=... Link satu video yang dibuka dari playlist masih dikira satu video. */
export function bacaPlaylist(teks) {
  let u; try { u = new URL(/^https?:\/\//i.test(teks) ? teks : `https://${teks}`); } catch { return ''; }
  const id = u.searchParams.get('list') || ''; return /^(www\.|m\.|music\.)?youtube\.com$/i.test(u.hostname) && /^\/playlist\/?$/.test(u.pathname) && /^[\w-]{2,64}$/.test(id) ? id : '';
}
const pisah = (t) => t.split(/[\s,]+/).filter(Boolean);

/* ---------- Data dari YouTube ---------- */
// Views disimpan berasingan dan tak diselaraskan, supaya kemas kini views tak menimpa suntingan dari device lain.
let sedang = false, ralatViews = '';
const masaViews = () => Math.max(0, ...Object.values(bacaObjek(VIEWS)).map((x) => x.t || 0));
/** Ambil views semua video. paksa: abaikan had 6 jam. */
/* Sejarah views: YouTube hanya memberi jumlah semasa, jadi app merekod satu gambaran sehari.
   'YYYY-MM-DD' -> { t: masa, v: 'id:views;...' } dengan views dalam asas 36. Hari yang sudah lepas diselaraskan sebagai satu fail kecil setiap hari (kongsi-data.js). */
export const bacaGambaran = (x) => new Map(String(x?.v || '').split(';').filter(Boolean).map((y) => [y.slice(0, 11), parseInt(y.slice(12), 36)]));
function rekodHari(v, masa) {
  const isi = Object.entries(v).filter(([, x]) => typeof x.v === 'number').map(([k, x]) => `${k}:${x.v.toString(36)}`).join(';'); if (!isi) return;
  const s = bacaObjek(SEJARAH), had = hariLepas(HARIAN), tua = hariLepas(BULANAN); s[tempatan(new Date(masa))] = { t: masa, v: isi };
  const kekal = hariKekal(Object.keys(s), had, tua); for (const k of Object.keys(s)) if (!kekal.has(k)) delete s[k]; // selepas 62 hari, simpan satu sebulan
  try { localStorage.setItem(SEJARAH, JSON.stringify(s)); } catch (e) { console.warn('sejarah views', e); }
}
if (!Object.keys(bacaObjek(SEJARAH)).length && masaViews()) rekodHari(bacaObjek(VIEWS), masaViews()); // mula daripada views yang sudah ada
setTimeout(() => ambilViews(), 4000); // rekod hari ini walaupun Trend tak dibuka
async function ambilViews(paksa) {
  if (sedang || !kunciYouTube()) return; const lama = bacaObjek(VIEWS), id = [...new Set([...aktif().map(([k]) => k.slice(3)), ...luar.id()])].filter((k) => paksa || !lama[k] || Date.now() - lama[k].t > SEGAR); if (!id.length) return;
  if (!navigator.onLine) { if (paksa) { ralatViews = tr('Tiada internet. Views terakhir masih ditunjuk.'); segarPaparan(); } return; }
  sedang = true; ralatViews = ''; segarPaparan();
  try {
    const m = await dataVideo(id), kini = Date.now(), v = bacaObjek(VIEWS), trend = new Set(aktif().map(([k]) => k.slice(3))), ada = new Set([...trend, ...luar.id()]);
    for (const k of id) v[k] = m.has(k) ? { v: m.get(k).views, t: kini, ...(+m.get(k).tarikh && { w: +m.get(k).tarikh }) } : { v: null, tiada: 1, t: kini }; for (const k of Object.keys(v)) if (!ada.has(k)) delete v[k];
    localStorage.setItem(VIEWS, JSON.stringify(v)); rekodHari(Object.fromEntries(Object.entries(v).filter(([k]) => trend.has(k))), kini); luar.siap(m);
    const d0 = baca(), perlu = [...m].filter(([k]) => d0[`yt:${k}`] && !d0[`yt:${k}`].padam && !d0[`yt:${k}`].rasmi); // tajuk dan tarikh sebenar hanya ditulis sekali
    if (perlu.length) tulis((d) => { for (const [k, h] of perlu) { const x = d[`yt:${k}`]; if (x && !x.padam) d[`yt:${k}`] = { ...x, tajuk: x.tajuk || h.tajuk.slice(0, 150), saluran: h.saluran.slice(0, 80), tarikh: Number.isNaN(+h.tarikh) ? x.tarikh : tempatan(h.tarikh), rasmi: 1, m: cap(x) }; } });
    naikViews = new Map(id.map((k) => [`yt:${k}`, (v[k]?.v ?? 0) - (lama[k]?.v ?? v[k]?.v ?? 0)]).filter(([, n]) => n > 0));
  } catch (e) { if (!(e instanceof RalatPengguna)) console.warn('views', e); ralatViews = e instanceof RalatPengguna ? `${e.message} ${e.cara || ''}`.trim() : tr('Tak menjadi. Cuba lagi.'); }
  sedang = false; segarPaparan(); tunjukNaik();
}
/** Selepas kemas kini, tunjuk sekejap berapa views yang bertambah di sebelah jumlah, kumpulan dan video yang nampak di skrin. */
let naikViews = new Map();
function tunjukNaik() {
  const s = naikViews; naikViews = new Map(); if (!s.size || $('j-trend').hidden || ukur === 'video') return; const tambah = (id) => id.reduce((t, k) => t + (s.get(k) || 0), 0);
  for (const d of $('r-senarai').querySelectorAll('.r-baris')) { const n = ukur === 'views' ? tambah(d.ahli || []) : 0; if (n) timbul(d.querySelector('.r-nilai strong'), `+${ringkas(n)}`); }
  for (const b of $('r-senarai').querySelectorAll('[data-vid]')) { const n = s.get(b.dataset.vid), e = b.querySelector('em'); if (n && e) timbul(e, `+${ringkas(n)}`); }
}
/** Tanpa API key, tajuk masih boleh diambil melalui penghubung Cloudflare. */
async function ambilTajuk(kunci) {
  if (kunciYouTube() || !adaPenghubung() || !navigator.onLine) return;
  for (let i = 0; i < kunci.length; i += 10) {
    const d0 = baca(), ada = kunci.slice(i, i + 10).filter((k) => d0[k] && !d0[k].padam); if (!ada.length) continue;
    let h; try { h = await maklumatVideo(ada.map((k) => d0[k].url)); } catch (e) { console.warn('maklumat video', e); return; }
    if (h.some(Boolean)) tulis((d) => ada.forEach((k, n) => { const x = d[k]; if (h[n] && x && !x.padam) d[k] = { ...x, tajuk: x.tajuk || String(h[n].tajuk || '').slice(0, 150), saluran: String(h[n].pencipta || '').slice(0, 80), m: cap(x) }; }));
  }
}

/* ---------- Playlist yang diikuti ---------- */
// IKUT (diselaraskan): id -> { tajuk, kategori, app, lihat: [id video yang sudah diproses], m }. SEMAKAN (device ini sahaja): id -> { t, ralat }.
const dialogP = $('p-dialog'), aktifMain = () => Object.entries(bacaObjek(IKUT)).filter(([, x]) => !x.padam && x.kategori).sort((a, b) => a[1].tajuk.localeCompare(b[1].tajuk));
const rekodVideo = (x, kategori, app, tarikh) => { const sah = !Number.isNaN(+x.tarikh); return { p: 0, url: `https://www.youtube.com/watch?v=${x.id}`, app, kategori, tarikh: sah ? tempatan(x.tarikh) : tarikh, tajuk: x.tajuk.slice(0, 150), saluran: x.saluran.slice(0, 80), ...(sah && { rasmi: 1 }), dibuat: Date.now() }; };
let sedangMain = false;
/** Icon di kepala berpusing sehingga views dan playlist kedua-duanya siap. */
function tandaSegar() { const b = $('r-segar'); b.disabled = !!(sedang || sedangMain); b.classList.toggle('pusing', b.disabled); }
/** Baca semula playlist yang diikuti, paling kerap sejam sekali. Hanya video yang belum pernah dilihat diproses, jadi video yang dipadam pengguna tak kembali. */
async function semakMain(paksa) {
  if (sedangMain || !kunciYouTube() || !navigator.onLine) return; const s0 = bacaObjek(SEMAKAN), senarai = aktifMain().filter(([id]) => paksa || !(Date.now() - (s0[id]?.t || 0) < JAM)); if (!senarai.length) return;
  sedangMain = true; tandaSegar(); if (dialogP.open) paparSenaraiMain(); const tambah = [], ubah = new Map(), daripada = new Set();
  for (const [id] of senarai) {
    let h = null, salah = ''; try { h = await dataPlaylist(id); } catch (e) { if (!(e instanceof RalatPengguna)) console.warn('playlist', e); salah = e instanceof RalatPengguna ? `${e.message} ${e.cara || ''}`.trim() : tr('Tak menjadi. Cuba lagi.'); }
    const s = bacaObjek(SEMAKAN); s[id] = { t: Date.now(), ralat: salah }; try { localStorage.setItem(SEMAKAN, JSON.stringify(s)); } catch { /* simpanan disekat */ }
    const p = bacaObjek(IKUT)[id]; if (!h || !p || p.padam) continue; // berhenti diikuti semasa sedang dibaca
    const lihat = new Set(p.lihat || []), baharu = h.video.filter((x) => !lihat.has(x.id)); if (!baharu.length && (!h.tajuk || h.tajuk === p.tajuk)) continue;
    const d0 = baca(), perlu = baharu.filter((x) => { const y = d0[`yt:${x.id}`]; return !y || (!y.padam && (cantum(y.kategori, p.kategori) !== cantum(y.kategori) || cantum(y.app, p.app) !== cantum(y.app))); });
    if (perlu.length && !tulis((d) => { for (const x of perlu) { const k = `yt:${x.id}`, y = d[k]; if (y) { if (!ubah.has(k) && !tambah.includes(k)) ubah.set(k, y); d[k] = { ...y, kategori: cantum(y.kategori, p.kategori), app: cantum(y.app, p.app), m: cap(y) }; } else { tambah.push(k); d[k] = { ...rekodVideo(x, p.kategori, p.app, hariLepas(0)), m: cap() }; } daripada.add(h.tajuk || p.tajuk); } })) break; // simpanan penuh: cuba lagi nanti
    tulis((d) => { if (d[id] && !d[id].padam) d[id] = { ...d[id], tajuk: h.tajuk || d[id].tajuk, lihat: [...new Set([...(d[id].lihat || []), ...baharu.map((x) => x.id)])], m: cap(d[id]) }; }, IKUT);
  }
  sedangMain = false; tandaSegar(); if (dialogP.open) paparSenaraiMain(); const n = tambah.length + ubah.size; if (!n) return;
  undur(daripada.size > 1 ? tr('{0} baharu daripada {1} playlist.', video(n), daripada.size) : tr('{0} baharu daripada playlist {1}.', video(n), [...daripada][0]), () => tulis((d) => { for (const k of tambah) if (d[k]) d[k] = { padam: 1, m: cap(d[k]) }; for (const [k, y] of ubah) if (d[k] && !d[k].padam) d[k] = { ...d[k], kategori: y.kategori, app: y.app, m: cap(d[k]) }; })); ambilViews();
}
function paparSenaraiMain() {
  const s = bacaObjek(SEMAKAN), senarai = aktifMain(), t = Math.max(0, ...senarai.map(([id]) => s[id]?.t || 0)), w = new Date(t), b = $('p-semak'); if (!senarai.length) { if (dialogP.open) dialogP.close(); return; }
  $('p-senarai').replaceChildren(...senarai.map(([id, x]) => buat('li', {}, buat('button', { type: 'button', ariaLabel: tr('Ubah {0}', x.tajuk), onclick: () => { dialogP.close(); bukaTrend(null, id); } }, buat('b', {}, x.tajuk || 'Playlist'), buat('span', {}, [x.kategori, x.app].filter(Boolean).join(', ')), buat('small', {}, video((x.lihat || []).length)), s[id]?.ralat && buat('small', { className: 'salah' }, s[id].ralat)))));
  b.disabled = sedangMain; b.classList.toggle('pusing', sedangMain); b.ariaLabel = sedangMain ? tr('Sedang menyemak') : tr('Semak sekarang'); $('p-masa').textContent = sedangMain ? tr('Sedang menyemak') : !kunciYouTube() ? tr('Sambung YouTube dahulu supaya app boleh baca playlist.') : t ? tr('Disemak {0}', `${tempatan(w) === hariLepas(0) ? '' : `${tarikhTeks(tempatan(w))}, `}${String(w.getHours()).padStart(2, '0')}:${String(w.getMinutes()).padStart(2, '0')}`) : '';
}
$('r-main').onclick = () => { paparSenaraiMain(); bukaBorang(dialogP); }; $('p-semak').onclick = () => { if (!navigator.onLine) { $('p-masa').textContent = tr('Tiada internet. Cuba lagi nanti.'); return; } semakMain(true); }; $('p-tutup').onclick = () => dialogP.close();
dialogP.onclick = (e) => { if (e.target === dialogP) dialogP.close(); };
// App yang dibiarkan terbuka: semak bila pengguna kembali daripada YouTube.
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible' && !($('jadual').hidden || ($('j-trend').hidden && $('j-referral').hidden))) { semakMain(); ambilViews(); } });

/* ---------- Kiraan ---------- */
/** Satu video boleh ada beberapa kategori atau app, dipisahkan koma dalam medan yang sama: "Bank, Pelaburan". */
export const pecah = (t) => { const ada = new Set(); return String(t || '').split(',').map((x) => x.trim().replace(/\s+/g, ' ')).filter((x) => x && !ada.has(x.toLowerCase()) && ada.add(x.toLowerCase())); };
const adaNama = (t, nama) => pecah(t).some((x) => x.toLowerCase() === nama.toLowerCase()), cantum = (a, b) => pecah(`${a || ''},${b || ''}`).join(', ');
const aktif = () => Object.entries(baca()).filter(([k, x]) => k.startsWith('yt:') && !x.padam && x.kategori);
/** Kira setiap kumpulan. beza: bilangan video lebih atau kurang berbanding tempoh sebelumnya. Purata hanya mengira video yang viewsnya diketahui. */
export function kira(senarai, medanNama, hari, views = {}, kini = hariLepas(0), lepas = hariLepas) {
  const mula = hari ? lepas(hari - 1) : '', dulu = hari ? lepas(hari * 2 - 1) : '', m = new Map(); let adaDulu = false;
  for (const [id, x] of senarai) {
    if (x.tarikh > kini) continue; for (const nama of pecah(x[medanNama])) {
    const k = m.get(nama.toLowerCase()) || { nama, dulu: 0, views: 0, tahu: 0, video: [] }; m.set(nama.toLowerCase(), k);
    if (x.tarikh >= mula) { const v = views[id.slice(3)]?.v; k.video.push([id, x, v ?? null]); if (typeof v === 'number') { k.views += v; k.tahu++; } } else if (x.tarikh >= dulu) { k.dulu++; adaDulu = true; }
    }
  }
  return { adaDulu, senarai: [...m.values()].map((k) => ({ ...k, jumlah: k.video.length, beza: hari ? k.video.length - k.dulu : 0, purata: k.tahu ? k.views / k.tahu : 0 })).filter((k) => k.jumlah) };
}
let baruMod = false, sumber = {}; // baruMod: senarai menunjukkan views baharu dalam tempoh, bukan jumlah. sumber: id -> { v } yang sedang dipakai
let ukur = 'video'; // ukuran yang benar-benar dipakai: video jika views belum diketahui
const nilai = (k) => (ukur === 'views' ? k.views : ukur === 'purata' ? k.purata : k.jumlah);
/** 12.5k, 1.2 juta atau 1.2M */
export function ringkas(n) { const [b, s] = n >= 999500 ? [1e6, bahasa === 'en' ? 'M' : '\u00a0juta'] : n >= 1000 ? [1e3, 'k'] : [1, '']; const v = n / b; return `${b > 1 && v < 100 ? Math.round(v * 10) / 10 : Math.round(v)}${s}`; }

/* ---------- Naik turun ---------- */
let simpanGerak = { tanda: '', g: null };
/** Gerak dikira semula hanya bila views atau senarai video berubah. */
function gerakKini(ada, views) {
  const t = masaViews(), s = bacaObjek(SEJARAH), tanda = `${t}|${ada.length}|${Object.values(s).map((x) => x.t).join()}`; if (simpanGerak.tanda === tanda) return simpanGerak.g;
  const d = new Map(ada.map(([k, x]) => [k.slice(3), new Date(`${x.tarikh}T00:00`).getTime()])), semasa = { t, v: new Map(Object.entries(views).filter(([, x]) => typeof x.v === 'number').map(([k, x]) => [k, x.v])) };
  const g = buatGerak([...Object.values(s).filter((x) => x.t < t - 6e4).map((x) => ({ t: x.t, v: bacaGambaran(x) })), ...(semasa.v.size ? [semasa] : [])], (id) => d.get(id) ?? 0); simpanGerak = { tanda, g }; return g;
}
const idVideo = (s) => new Set(s.map(([id]) => id.slice(3))), tandaViews = (n) => `${n < 0 ? '−' : '+'}${ringkas(Math.abs(n))}`;
const peratus = (p) => (p === null ? null : buat('em', { className: p > 0 ? 'naik' : p < 0 ? 'turun' : 'sama' }, `${p > 0 ? '▲' : p < 0 ? '▼' : '='} ${Math.min(999, Math.abs(p))}%`, buat('span', { className: 'sr' }, ' ', p > 0 ? tr('lebih daripada sebelumnya') : p < 0 ? tr('kurang daripada sebelumnya') : tr('sama dengan sebelumnya'))));
/** Graf garis views harian. 7 hari terakhir berwarna, minggu sebelumnya malap. Sentuh untuk lihat nilai satu hari. */
function paparGarisViews(h, sorot = 7) {
  const kotak = $('r-garis'), L = 320, T = 96, puncak = Math.max(1, ...h.map((x) => x.n)), x = (i) => i / (h.length - 1) * L, y = (n) => T - 4 - n / puncak * (T - 12), titik = h.map((p, i) => `${x(i).toFixed(1)} ${y(p.n).toFixed(1)}`), b = Math.max(0, h.length - 1 - sorot), dulu = titik.slice(0, b + 1), kini = titik.slice(b), tarikh = (p) => tarikhTeks(tempatan(new Date(p.t)));
  const svg = `<svg viewBox="0 0 ${L} ${T}" preserveAspectRatio="none" aria-hidden="true"><defs><linearGradient id="r-pudar" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="var(--garisviews)" stop-opacity=".3"/><stop offset="1" stop-color="var(--garisviews)" stop-opacity="0"/></linearGradient></defs><path class="kawasan" d="M${kini.join('L')}L${L} ${T}L${x(b).toFixed(1)} ${T}Z"/>${dulu.length > 1 ? `<path class="dulu" d="M${dulu.join('L')}"/>` : ''}<path class="kini" d="M${kini.join('L')}"/></svg>`;
  const bekas = buat('div', { className: 'r-svg', innerHTML: svg }), jarum = buat('i', { className: 'jarum' }), noktah = buat('i', { className: 'noktah' }), label = buat('b', { className: 'r-nilaihari' }); bekas.append(jarum, noktah, label);
  const tunjuk = (i, sentuh) => { const kx = x(i) / L * 100; noktah.style.cssText = `left:${kx}%;top:${y(h[i].n) / T * 100}%`; jarum.style.left = `${kx}%`; jarum.hidden = !sentuh; label.hidden = !sentuh; label.textContent = `${tarikh(h[i])}: ${tandaViews(h[i].n)}`; label.style.cssText = `left:${Math.max(18, Math.min(82, kx))}%`; };
  bekas.onpointermove = bekas.onpointerdown = (e) => { const q = bekas.getBoundingClientRect(); tunjuk(Math.max(0, Math.min(h.length - 1, Math.round((e.clientX - q.left) / q.width * (h.length - 1)))), true); }; bekas.onpointerleave = bekas.onpointercancel = () => tunjuk(h.length - 1, false); tunjuk(h.length - 1, false);
  bekas.setAttribute('role', 'img'); bekas.setAttribute('aria-label', tr('Views baharu setiap hari: {0}', h.map((p) => `${tarikh(p)} ${p.n}`).join(', ')));
  kotak.replaceChildren(bekas, buat('div', { className: 'r-paksi' }, buat('span', {}, tarikh(h[0])), buat('span', {}, tr('Views baharu setiap hari')), buat('span', {}, tempatan(new Date(h.at(-1).t)) === hariLepas(0) ? tr('Hari ini') : tarikh(h.at(-1)))));
}

/* ---------- Paparan ---------- */
const BULAN = bahasa === 'en' ? ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'] : ['Jan', 'Feb', 'Mac', 'Apr', 'Mei', 'Jun', 'Jul', 'Ogos', 'Sep', 'Okt', 'Nov', 'Dis'];
const tarikhTeks = (t) => { const [y, b, h] = t.split('-').map(Number); return `${h} ${BULAN[b - 1]}${y === new Date().getFullYear() ? '' : ` ${y}`}`; };
const video = (n) => (n === 1 ? tr('1 video') : tr('{0} video', n)), tajukVideo = (x) => x.tajuk || tr('Video YouTube');
// Warna melekat pada nama, bukan kedudukan: kategori yang sama sentiasa sama warnanya. Lebih daripada lapan guna kelabu.
const WARNA = ['#F2BE3A', '#8FD9C0', '#A9C4FF', '#F4A6C1', '#F28C38', '#C5D86D', '#C9B3F5', '#7FCDE8', '#FF9C86', '#9ADE9B', '#E6C79C', '#E59BD8', '#F3E27C', '#74B3F0', '#B9C9A8', '#D9A3A3'], LAIN = '#CBD2E3';
function petaWarna(medanNama) {
  const m = new Map(), nama = [...aktif().sort((a, b) => a[1].dibuat - b[1].dibuat).flatMap(([, x]) => pecah(x[medanNama])), ...(medanNama === 'app' ? aktifReward().map(([, x]) => x.app).sort() : [])];
  for (const n of nama) if (n && !m.has(n.toLowerCase())) m.set(n.toLowerCase(), WARNA[m.size % WARNA.length]); return m;
}
/* Ikon kategori: id dalam koleksi, gambar sendiri (data URL), atau 'huruf'. Tanpa pilihan, ikon yang paling sepadan dengan namanya dipakai. App guna ikon dari Referral. */
const ikonKategori = (nama) => bacaObjek(IKONKAT)[nama.toLowerCase()]?.ikon || cadangIkon(nama)[0] || 'huruf';
function avatar(nama, warna, medanNama = ikut) {
  const ikon = medanNama === 'app' ? bacaObjek(REWARD)[nama.toLowerCase()]?.ikon : ikonKategori(nama), gambar = IKONSAH.test(ikon || ''), svg = !gambar && medanNama !== 'app' && svgIkon(ikon);
  const i = buat('i', { className: gambar ? 'av gambar' : 'av', ariaHidden: 'true' }); if (gambar) i.append(buat('img', { src: ikon, alt: '' })); else if (svg) i.innerHTML = svg; else i.textContent = [...nama][0].toUpperCase(); i.style.background = warna; return i;
}
const dialogI = $('ik-dialog'); let namaI = '';
function bukaIkonKategori(nama) { namaI = nama; $('ik-salah').hidden = true; paparIkonKategori(); bukaBorang(dialogI); }
function paparIkonKategori() {
  const kini = ikonKategori(namaI), warna = petaWarna('kategori').get(namaI.toLowerCase()) || LAIN, sesuai = cadangIkon(namaI).slice(0, 8), jubinI = (id) => { const b = buat('button', { type: 'button', innerHTML: svgIkon(id), onclick: () => pilihIkon(id) }); b.setAttribute('aria-pressed', id === kini); b.setAttribute('aria-label', tr('Ikon {0}', senaraiIkon.indexOf(id) + 1)); b.style.setProperty('--wi', warna); return b; };
  $('ik-kepala').textContent = tr('Ikon {0}', namaI); $('ik-kini').replaceChildren(avatar(namaI, warna, 'kategori')); $('ik-kotaksesuai').hidden = !sesuai.length; $('ik-sesuai').replaceChildren(...sesuai.map(jubinI)); $('ik-semua').replaceChildren(...senaraiIkon.filter((x) => !sesuai.includes(x)).map(jubinI)); $('ik-labelsemua').textContent = sesuai.length ? tr('Ikon lain') : tr('Semua ikon'); $('ik-huruf').setAttribute('aria-pressed', kini === 'huruf');
}
function pilihIkon(ikon) { const k = namaI.toLowerCase(), f = document.activeElement?.getAttribute('aria-label'); if (tulis((d) => { d[k] = { ikon, m: cap(d[k]) }; }, IKONKAT)) paparIkonKategori(); if (f) [...dialogI.querySelectorAll('button')].find((b) => b.getAttribute('aria-label') === f)?.focus({ preventScroll: true }); }
$('ik-huruf').onclick = () => pilihIkon('huruf'); $('ik-muat').onclick = () => $('ik-fail').click(); $('ik-siap').onclick = () => dialogI.close(); dialogI.onclick = (e) => { if (e.target === dialogI) dialogI.close(); };
$('ik-fail').onchange = async (e) => { const f = e.target.files[0], nama = namaI; e.target.value = ''; if (!f) return; $('ik-salah').hidden = true; const u = URL.createObjectURL(f); try { const i = await kecilIkon(u); if (dialogI.open && nama === namaI) pilihIkon(i); } catch (x) { console.warn(x); $('ik-salah').hidden = false; } URL.revokeObjectURL(u); };
const anakPanah = (k) => buat('em', { className: k.beza > 0 ? 'naik' : 'turun' }, `${k.beza > 0 ? '▲' : '▼'} ${Math.abs(k.beza)}`, buat('span', { className: 'sr' }, ' ', k.beza > 0 ? tr('video lebih daripada tempoh sebelumnya') : tr('video kurang daripada tempoh sebelumnya')));
/* ---------- Mod pilih: tekan lama untuk pilih beberapa video ---------- */
const TANDA = '<svg viewBox="0 0 24 24"><path d="M6 12.5L10.3 16.8L18.5 8"/></svg>', sahkan = $('r-sahkan'); let pilihan = null;
function barisVideo(id, ...isi) { const b = buat('button', { type: 'button', onclick: () => { if (!pilihan) { bukaTrend(id); return; } if (!pilihan.delete(id)) pilihan.add(id); segarPilih(); } }, ...isi); b.dataset.vid = id; tekanLama(b, () => mulaPilih(b, [id])); return b; }
/** Satu butang di atas senarai setiap kumpulan. Ia hanya kelihatan dalam mod pilih. */
function butangSemua(k) { const id = k.video.map(([x]) => x), b = buat('button', { type: 'button', className: 'r-semua', onclick: () => { if (id.every((x) => pilihan?.has(x))) { for (const x of id) pilihan.delete(x); segarPilih(); } else pilihLagi(id); } }, buat('i', { className: 'r-tanda', ariaHidden: 'true', innerHTML: TANDA }), buat('span', {}, tr('Pilih semua {0}', video(id.length)))); b.kumpulan = id; return b; }
function pilihLagi(id) { pilihan ||= new Set(); for (const x of id) pilihan.add(x); segarPilih(); }
/** Butang "Pilih semua" muncul di atas baris yang ditekan. Skrol dilaras supaya baris itu kekal di bawah jari, dan klik semasa jari diangkat diabaikan. */
let jariLama = false;
function mulaPilih(e, id) { const y = e.getBoundingClientRect().top; jariLama = true; pilihLagi(id); scrollBy({ top: e.getBoundingClientRect().top - y, behavior: 'instant' }); }
addEventListener('pointerdown', () => { jariLama = false; }, true); addEventListener('keydown', () => { jariLama = false; }, true);
$('jadual').addEventListener('click', (e) => { if (jariLama) { jariLama = false; e.preventDefault(); e.stopPropagation(); } }, true);
function tamatPilih() { if (!pilihan) return; pilihan = null; segarPilih(); }
/** Tukar tanda di tempatnya, tanpa melukis semula senarai, supaya kedudukan skrol tak berubah. */
function segarPilih() {
  const t = $('j-trend'), ada = !!pilihan; if (ada) { const d = baca(); for (const x of pilihan) if (!d[x] || d[x].padam) pilihan.delete(x); }
  t.classList.toggle('memilih', ada); $('r-pilihbar').hidden = !ada; $('j-nav').hidden = ada; if (ada) $('j-undur').hidden = true;
  for (const b of t.querySelectorAll('[data-vid]')) if (ada) b.setAttribute('aria-pressed', pilihan.has(b.dataset.vid)); else b.removeAttribute('aria-pressed');
  for (const b of t.querySelectorAll('.r-semua')) b.setAttribute('aria-pressed', ada && b.kumpulan.every((x) => pilihan.has(x)));
  if (ada) { $('r-bilpilih').textContent = tr('{0} dipilih', pilihan.size); $('r-padampilih').disabled = !pilihan.size; }
}
$('r-tutuppilih').onclick = tamatPilih; addEventListener('keydown', (e) => { if (e.key === 'Escape' && pilihan && !document.querySelector('dialog[open]')) tamatPilih(); });
let satuNama = '';
$('r-padampilih').onclick = () => {
  const d = baca(), x = [...pilihan].map((id) => d[id]), sama = pecah(x[0]?.[ikut]).filter((n) => x.every((y) => adaNama(y[ikut], n))); if (!x.length) return;
  // Video yang ada beberapa kategori boleh dikeluarkan daripada satu kategori sahaja. Ditawarkan hanya jika kategorinya jelas.
  const bukaan = [...$('r-senarai').querySelectorAll('details[open]')].map((y) => y.nama), calon = sama.filter((n) => lihat === 'gelembung' || bukaan.some((y) => y.toLowerCase() === n.toLowerCase())), n = calon.length === 1 && ikut === 'kategori' ? x.filter((y) => pecah(y.kategori).length > 1).length : 0;
  satuNama = n ? calon[0] : ''; $('r-tanyapadam').textContent = tr('Padam {0}?', video(x.length)); $('r-kesan').textContent = [tr('Video di YouTube tak terjejas.'), n && tr('{0} juga ada dalam kategori lain. Kalau dibuang dari {1} sahaja, ia kekal dalam kategori lain itu.', video(n), satuNama)].filter(Boolean).join(' ');
  $('r-sahpadam').textContent = tr('Padam {0}', video(x.length)); $('r-keluarkan').hidden = !n; $('r-keluarkan').textContent = tr('Buang dari {0} sahaja', satuNama); bukaBorang(sahkan);
};
function padamPilihan(nama) {
  const id = [...pilihan], d0 = baca(), kekal = (x) => nama && pecah(x.kategori).length > 1; sahkan.close(); pilihan = null;
  if (tulis((d) => { for (const k of id) if (d[k] && !d[k].padam) d[k] = kekal(d[k]) ? { ...d[k], kategori: pecah(d[k].kategori).filter((x) => x.toLowerCase() !== nama.toLowerCase()).join(', '), m: cap(d[k]) } : { padam: 1, m: cap(d[k]) }; })) undur(nama ? tr('{0} dibuang dari {1}.', video(id.length), nama) : tr('{0} dipadam.', video(id.length)), () => tulis((d) => { for (const k of id) if (d0[k]) d[k] = { ...d0[k], m: cap(d[k]) }; }));
  segarPilih();
}
$('r-sahpadam').onclick = () => padamPilihan(''); $('r-keluarkan').onclick = () => padamPilihan(satuNama); $('r-batalpadam').onclick = () => sahkan.close(); sahkan.onclick = (e) => { if (e.target === sahkan) sahkan.close(); };
/** Label cip di kiri, "Tukar ikon" dalam warna kategori di kanan, supaya ia tak dikelirukan dengan cip nama app. */
const PENSEL = '<svg viewBox="0 0 24 24"><path d="M4.5 19.5L5.5 15.3L16 4.8A1.7 1.7 0 0 1 18.4 4.8L19.2 5.6A1.7 1.7 0 0 1 19.2 8L8.7 18.5ZM13.8 7L17 10.2"/></svg>';
function kepalaApp(nama, adaApp) { const b = buat('button', { type: 'button', className: 'r-tukarikon', onclick: () => bukaIkonKategori(nama) }, buat('i', { ariaHidden: 'true', innerHTML: PENSEL }), buat('span', {}, tr('Tukar ikon'))); b.style.setProperty('--wi', petaWarna('kategori').get(nama.toLowerCase()) || LAIN); return buat('div', { className: 'r-kepalaapp' }, buat('span', {}, adaApp ? tr('App dalam kategori ini') : ''), b); }
/** Pecahan app dan senarai video bagi satu kumpulan. */
const itemVideo = ([id, x, v]) => { const li = buat('li', {}, barisVideo(id, buat('i', { className: 'r-tanda', ariaHidden: 'true', innerHTML: TANDA }), buat('span', {}, buat('b', {}, tajukVideo(x)), buat('small', {}, [tarikhTeks(x.tarikh), x.saluran].filter(Boolean).join(', '))), v !== null && buat('em', {}, baruMod ? tandaViews(v) : ringkas(v), buat('small', {}, baruMod ? tr('baharu') : ' views')))); li.dataset.id = id; return li; };
const tapis = new Map(); // "kategori:pelaburan" -> app yang ditapis dalam kumpulan itu
const kunciTapis = (k) => `${ikut}:${k.nama.toLowerCase()}`, lain = () => (ikut === 'kategori' ? 'app' : 'kategori');
/** Video kumpulan yang sedang ditunjuk: semuanya, atau hanya satu app jika cipnya ditekan. */
const videoNampak = (k) => { const n = tapis.get(kunciTapis(k)), s = n ? k.video.filter(([, x]) => adaNama(x[lain()], n)) : k.video; return s.length ? s : k.video; };
function isiKumpulan(k) {
  const kotak = buat('div', { className: 'r-isi' }), bahagi = kira(k.video, lain(), 0, sumber).senarai.sort((a, b) => b.jumlah - a.jumlah), urut = [...k.video].sort((a, b) => (ukur === 'video' ? 0 : (b[2] ?? -1) - (a[2] ?? -1)) || b[1].tarikh.localeCompare(a[1].tarikh) || b[1].dibuat - a[1].dibuat);
  const lukis = () => {
    const ini = bahagi.find((a) => a.nama.toLowerCase() === tapis.get(kunciTapis(k))), ada = new Set(videoNampak(k).map(([id]) => id)), nampak = urut.filter(([id]) => ada.has(id));
    const cip = bahagi.map((a) => { const b = buat('button', { type: 'button', onclick: () => { if (a === ini) tapis.delete(kunciTapis(k)); else tapis.set(kunciTapis(k), a.nama.toLowerCase()); const n = bahagi.indexOf(a); lukis(); kotak.querySelectorAll('.r-app button')[n]?.focus({ preventScroll: true }); } }, `${a.nama} `, buat('b', {}, String(a.jumlah))); b.setAttribute('aria-pressed', a === ini); return b; });
    kotak.replaceChildren(...[ikut === 'kategori' && kepalaApp(k.nama, cip.length > 0), cip.length > 0 && buat('div', { className: 'r-app', role: 'group', ariaLabel: lain() === 'app' ? tr('Tapis ikut app') : tr('Tapis ikut kategori') }, ...cip), ini && buat('p', { className: 'malap r-tapis', role: 'status' }, [`${ini.nama}: ${video(ini.jumlah)}`, ini.tahu > 0 && tr('{0} views', baruMod ? tandaViews(ini.views) : ringkas(ini.views))].filter(Boolean).join(', ')), butangSemua({ video: nampak }),
      buat('ul', {}, ...nampak.map(itemVideo))].filter(Boolean)); if (pilihan) segarPilih();
  };
  lukis(); return kotak;
}
function baris(k, besar, adaKunci, adaDulu, warna) { // anak panah mengira video, jadi ia hanya keluar di sebelah bilangan video
  const kunci = `${ikut}:${k.nama.toLowerCase()}`, palang = buat('i', { className: 'r-palang', ariaHidden: 'true' }, buat('u')); palang.firstChild.style.cssText = `width:${besar ? Math.max(0, nilai(k)) / besar * 100 : 0}%;background:${warna}`;
  const butir = [ukur !== 'video' && video(k.jumlah), baruMod ? k.semua > 0 && tr('{0} views', ringkas(k.semua)) : k.tahu > 0 && ukur !== 'views' && tr('{0} views', ringkas(k.views)), !baruMod && k.tahu > 0 && ukur !== 'purata' && tr('purata {0}', ringkas(k.purata)), adaKunci && !k.tahu && tr('views belum ada')].filter(Boolean).join(', ') || video(k.jumlah);
  const d = buat('details', { className: 'r-baris kad', open: terbuka.has(kunci) }, buat('summary', {}, avatar(k.nama, warna), buat('span', { className: 'r-nama' }, buat('b', {}, k.nama), buat('span', { className: 'r-pecah' }, butir), palang), buat('span', { className: 'r-nilai' }, buat('strong', {}, ukur === 'video' ? String(k.jumlah) : k.tahu ? (baruMod ? tandaViews(Math.round(nilai(k))) : ringkas(nilai(k))) : '–'), k.gerak && ukur !== 'video' && buat('span', { className: 'r-gerak' }, !baruMod && k.gerak.baru ? `${tandaViews(k.gerak.baru)} ` : '', peratus(k.gerak.peratus)), adaDulu && ukur === 'video' && k.beza !== 0 && anakPanah(k))));
  const isi = () => { if (d.children.length < 2) { d.append(isiKumpulan(k)); if (pilihan) segarPilih(); } };
  d.nama = k.nama; d.ahli = k.video.map(([x]) => x); d.dataset.id = `kumpulan:${kunci}`; tekanLama(d.firstChild, () => { d.open = true; terbuka.add(kunci); isi(); mulaPilih(d.firstChild, videoNampak(k).map(([id]) => id)); }); // tekan lama pada kategori: pilih semua videonya
  if (d.open) isi(); d.ontoggle = () => { if (d.open) { terbuka.add(kunci); isi(); } else terbuka.delete(kunci); }; return d;
}

/* ---------- Gelembung ---------- */
/** Susun bulatan rapat tanpa bertindih dalam lebar L. Luas bulatan ikut nilai; yang terlalu kecil dibesarkan supaya boleh ditekan. */
export function susunBulatan(nilai, L) {
  const jumlah = nilai.reduce((a, b) => a + b, 0) || 1, skala = Math.sqrt(L * Math.min(330, L) * 0.5 / Math.PI / jumlah), J = nilai.map((v) => Math.max(25, Math.min(L * 0.3, Math.sqrt(v) * skala))), ada = [], RUANG = 5;
  for (const r of J) {
    if (!ada.length) { ada.push({ x: 0, y: 0, r }); continue; } let baik = null; const cuba = [];
    for (const a of ada) for (let s = 0; s < 72; s++) { const t = s / 72 * 2 * Math.PI, d = a.r + r + RUANG; cuba.push([a.x + Math.cos(t) * d, a.y + Math.sin(t) * d]); }
    const cx = ada.reduce((n, a) => n + a.x * a.r, 0) / ada.reduce((n, a) => n + a.r, 0), cy = ada.reduce((n, a) => n + a.y * a.r, 0) / ada.reduce((n, a) => n + a.r, 0);
    for (const [x, y] of cuba) {
      const kiri = Math.min(x - r, ...ada.map((a) => a.x - a.r)), kanan = Math.max(x + r, ...ada.map((a) => a.x + a.r)); if (kanan - kiri > L || ada.some((a) => Math.hypot(a.x - x, a.y - y) < a.r + r + RUANG - 0.5)) continue;
      const n = (x - cx) ** 2 * 0.75 + (y - cy) ** 2; if (!baik || n < baik[0]) baik = [n, x, y];
    }
    if (baik) ada.push({ x: baik[1], y: baik[2], r }); else ada.push({ x: ada[0].x, y: Math.max(...ada.map((a) => a.y + a.r)) + r + RUANG, r });
  }
  const x0 = Math.min(...ada.map((a) => a.x - a.r)), x1 = Math.max(...ada.map((a) => a.x + a.r)), y0 = Math.min(...ada.map((a) => a.y - a.r)), geser = (L - (x1 - x0)) / 2 - x0;
  return { tinggi: Math.max(...ada.map((a) => a.y + a.r)) - y0, bulatan: ada.map((a) => ({ x: a.x + geser, y: a.y - y0, r: a.r })) };
}
const HADGELEMBUNG = 12;
function paparGelembung(urut, warna, adaDulu) {
  const s = urut.filter((k) => nilai(k) > 0).slice(0, HADGELEMBUNG), kotak = $('r-gelembung'); $('r-gelembung').hidden = $('r-panel').hidden = $('r-soal').hidden = !s.length; if (!s.length) return 0;
  $('r-soal').textContent = { video: tr('Yang paling banyak video'), views: tr('Yang paling banyak ditonton'), purata: tr('Purata views paling tinggi') }[ukur]; if (baruMod && ukur === 'views') $('r-soal').textContent = tr('Views baharu paling banyak');
  const { tinggi, bulatan } = susunBulatan(s.map(nilai), Math.min(520, kotak.clientWidth || 350)), k0 = s.find((k) => k.nama.toLowerCase() === dipilih) || s[0], lebar = Math.min(520, kotak.clientWidth || 350); kotak.style.height = `${tinggi + 8}px`;
  kotak.replaceChildren(...s.map((k, n) => {
    const { x, y, r } = bulatan[n], teks = ukur === 'video' ? String(k.jumlah) : baruMod ? tandaViews(Math.round(nilai(k))) : ringkas(nilai(k)), b = buat('button', { type: 'button', onclick: () => { dipilih = k.nama.toLowerCase(); paparTrend(); $('r-gelembung').children[n]?.focus({ preventScroll: true }); } }, r >= 36 ? buat('b', {}, k.nama) : buat('b', {}, [...k.nama][0].toUpperCase()), r >= 28 && buat('strong', {}, teks));
    b.style.cssText = `left:${((kotak.clientWidth || lebar) - lebar) / 2 + x - r}px;top:${y - r + 4}px;width:${2 * r}px;height:${2 * r}px;background:${warna.get(k.nama.toLowerCase()) || LAIN};--s:${Math.max(12, Math.min(17, r * 0.19))}px;--n:${Math.max(13, r * 0.36)}px`;
    b.setAttribute('aria-pressed', k === k0); b.setAttribute('aria-label', `${k.nama}, ${ukur === 'video' ? video(k.jumlah) : ukur === 'purata' ? tr('purata {0}', teks) : tr('{0} views', teks)}`); return b;
  }));
  const angka = (n, t) => buat('div', {}, buat('strong', {}, n), t);
  $('r-panel').replaceChildren(buat('div', { className: 'r-kepalapanel' }, avatar(k0.nama, warna.get(k0.nama.toLowerCase()) || LAIN), buat('h2', {}, k0.nama), adaDulu && k0.beza !== 0 && buat('span', {}, anakPanah(k0), ' video')), buat('div', { className: 'r-tiga' }, angka(String(k0.jumlah), 'video'), angka(k0.tahu ? (baruMod ? tandaViews(k0.views) : ringkas(k0.views)) : '–', baruMod ? tr('views baharu') : 'views'), angka(k0.tahu ? ringkas(k0.purata) : '–', tr('purata'))), isiKumpulan(k0));
  return urut.length - s.length;
}

/* ---------- Graf ---------- */
/** Bilangan video yang diupload: setiap hari, setiap 5 hari, atau setiap bulan. */
function baldi(senarai) {
  if (tempoh) { const n = tempoh === 7 ? 7 : 6, L = tempoh / n; return { label: tempoh === 7 ? tr('Video setiap hari') : tr('Video setiap {0} hari', L), n: Array.from({ length: n }, (_, i) => { const a = hariLepas((n - i) * L - 1), b = hariLepas((n - 1 - i) * L); return senarai.filter(([, x]) => x.tarikh >= a && x.tarikh <= b).length; }) }; }
  const kini1 = new Date(); return { label: tr('Video setiap bulan'), n: Array.from({ length: 6 }, (_, i) => { const t = tempatan(new Date(kini1.getFullYear(), kini1.getMonth() - 5 + i, 1)).slice(0, 7); return senarai.filter(([, x]) => x.tarikh.startsWith(t)).length; }) };
}
/** Kad yang dilipat: hanya tajuk dan bilangan nampak sehingga ditekan. Kekal terbuka bila paparan dilukis semula. */
function lipat(k, tajuk, bil, ...isi) { const buka = !!k.querySelector('details')?.open; k.replaceChildren(buat('details', { open: buka }, buat('summary', {}, buat('h2', {}, tajuk), buat('span', {}, video(bil))), ...isi)); }
/** Lima video dengan views baharu paling banyak. Tekan untuk buka di YouTube. */
function paparNaik(gerak, ada, n, sejak) {
  const m = gerak?.setiap(n), s = m ? ada.map(([id, x]) => [id, x, m.get(id.slice(3)) || 0]).filter((x) => x[2] > 0).sort((a, b) => b[2] - a[2]).slice(0, 5) : [], k = $('r-naik'); k.hidden = !s.length; if (!s.length) return;
  lipat(k, tr('Video tengah naik'), s.length, buat('p', { className: 'malap' }, tr('Views baharu, {0}', sejak)), buat('ol', {}, ...s.map(([id, x, v]) => { const img = buat('img', { alt: '', loading: 'lazy', referrerPolicy: 'no-referrer', onerror: () => img.remove() }); img.src = `https://i.ytimg.com/vi/${id.slice(3)}/mqdefault.jpg`; pudar(img); return buat('li', {}, buat('a', { href: x.url, target: '_blank', rel: 'noopener noreferrer' }, buat('span', { className: 'g-gambar' }, img), buat('span', { className: 'g-tajuk' }, tajukVideo(x)), buat('strong', {}, tandaViews(v)))); })));
}
/* ---------- Perlu versi baharu, dan hari terbaik upload ---------- */
const SILANGKECIL = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6L18 18M18 6L6 18"/></svg>';
function paparVersi(gerak, ada, n) {
  const simpan = bacaObjek(VIEWS), m = gerak?.setiap(n), k = $('r-versi'), rancangan = Object.values(bacaObjek('setempat-jadual')).filter((x) => !x.padam && x.status < 3).map((x) => String(x.tajuk));
  const s = perluBaharu(ada.map(([id, x]) => ({ id, tajuk: x.tajuk, tarikh: x.tarikh, abai: x.abai, views: simpan[id.slice(3)]?.v, baru: m ? m.get(id.slice(3)) || 0 : null })), rancangan); k.hidden = !s.length; if (!s.length) return;
  lipat(k, tr('Perlu versi baharu'), s.length, buat('p', { className: 'malap' }, tr('Video lama yang masih ditonton. Tekan untuk rancang versi baharu.')), buat('ol', {}, ...s.map((x) => {
    const img = buat('img', { alt: '', loading: 'lazy', referrerPolicy: 'no-referrer', onerror: () => img.remove() }); img.src = `https://i.ytimg.com/vi/${x.id.slice(3)}/mqdefault.jpg`; pudar(img);
    const sebab = [x.sasaran > x.y && x.y === new Date().getFullYear() ? tr('Sediakan versi {0}', x.sasaran) : x.sasaran ? tr('Tajuk sebut {0}', x.y) : tr('Diupload {0}', lepasBerapa(x.tarikh)), m ? tr('{0} views dalam {1} hari', tandaViews(x.baru), Math.min(n, Math.max(1, Math.round(gerak.hari)))) : tr('purata {0} views sehari', ringkas(Math.round(x.views / x.umur)))].join(', ');
    return buat('li', {}, buat('button', { type: 'button', className: 'r-rancang', onclick: () => rancangTajuk(x.tajukBaharu) }, buat('span', { className: 'g-gambar' }, img), buat('span', {}, buat('b', { className: 'g-tajuk' }, x.tajuk), buat('small', {}, sebab))),
      buat('button', { type: 'button', className: 'r-abai', ariaLabel: tr('Jangan cadangkan {0}', x.tajuk), innerHTML: SILANGKECIL, onclick: () => { tulis((d) => { d[x.id] = { ...d[x.id], abai: 1, m: cap(d[x.id]) }; }); undur(tr('Video itu tak akan dicadangkan lagi.'), () => tulis((d) => { const { abai, ...y } = d[x.id]; d[x.id] = { ...y, m: cap(y) }; })); } }));
  })));
}
const HARINAMA = ['Ahad', 'Isnin', 'Selasa', 'Rabu', 'Khamis', 'Jumaat', 'Sabtu'], WAKTU = ['Pagi', 'Tengah hari', 'Petang', 'Malam'], JAMNYA = ['5 - 11 pagi', '11 pagi - 3 petang', '3 - 7 petang', '7 malam - 5 pagi'];
function paparWaktu(ada) {
  const k = $('r-waktu'), simpan = bacaObjek(VIEWS), a = waktuTerbaik(ada.map(([id, x]) => ({ tarikh: x.tarikh, views: simpan[id.slice(3)]?.v, w: simpan[id.slice(3)]?.w }))); k.hidden = !a.cukup; if (!a.cukup) return;
  const beza = (x) => `${x.beza > 0 ? '+' : x.beza < 0 ? '−' : ''}${Math.min(999, Math.abs(x.beza))}%`, h = a.hari.terbaik, w = a.waktu?.terbaik, urut = [1, 2, 3, 4, 5, 6, 0].map((i) => a.hari.h[i]), cukup = urut.filter((x) => x.n >= 8), had = Math.max(10, ...cukup.map((x) => Math.abs(x.beza)));
  const palang = (x) => { const sah = x.n >= 8, t = buat('i', { className: !sah ? 'tiada' : x.beza < 0 ? 'rugi' : '' }); t.style.height = `${sah ? Math.max(3, Math.abs(x.beza) / had * 100) : 3}%`; const li = buat('li', { className: x === h ? 'juara' : '' }, buat('span', { className: 'r-atasgaris' }, ...(sah && x.beza >= 0 ? [buat('b', {}, beza(x)), t] : [])), buat('span', { className: 'r-bawahgaris' }, ...(sah && x.beza < 0 ? [t, buat('b', {}, beza(x))] : [])), buat('small', { ariaHidden: 'true' }, tr(HARINAMA[x.i]).slice(0, 3)), buat('span', { className: 'sr' }, `${tr(HARINAMA[x.i])}, ${sah ? beza(x) : tr('belum cukup video')}`)); return li; };
  // Ringkas: tiga masa paling tinggi. Carta penuh hanya dibuka bila ditekan.
  const pasti = h || w, atas = [...a.hari.h.map((x) => [tr(HARINAMA[x.i]), x, x === h]), ...(a.waktu?.h || []).map((x) => [tr(WAKTU[x.i]), x, x === w])].filter(([, x]) => x.n >= 8 && x.beza > 0).sort((p, q) => q[2] - p[2] || q[1].beza - p[1].beza).slice(0, 3), tinggi = Math.max(1, ...atas.map(([, x]) => x.beza)), buka = !!k.querySelector('details')?.open;
  k.replaceChildren(buat('div', { className: 'r-kepalawaktu' }, buat('h2', {}, tr('Masa terbaik upload')), ...(pasti ? [] : [buat('span', {}, tr('belum pasti'))])), ...(pasti ? [buat('p', { className: 'r-jawab' }, [h && tr(HARINAMA[h.i]), w && (h ? tr(WAKTU[w.i]).toLowerCase() : tr(WAKTU[w.i]))].filter(Boolean).join(', '))] : []),
    atas.length ? buat('ul', { className: 'r-teratas' }, ...atas.map(([nama, x, juara]) => { const i = buat('i', {}); i.style.width = `${Math.max(3, x.beza / tinggi * 100)}%`; return buat('li', { className: juara ? 'juara' : '' }, buat('span', {}, nama), buat('u', { ariaHidden: 'true' }, i), buat('b', {}, beza(x))); })) : buat('p', {}, tr('Views hampir sama pada semua hari, jadi upload bila-bila masa yang senang.')),
    buat('details', { open: buka }, buat('summary', {}, tr('Lihat semua hari dan waktu')), buat('ol', { className: 'r-carta' }, ...urut.map(palang)),
      ...(a.waktu ? [buat('ul', { className: 'r-slot' }, ...a.waktu.h.map((x) => buat('li', { className: x === w ? 'juara' : '' }, buat('span', {}, buat('b', {}, tr(WAKTU[x.i])), ' ', buat('small', {}, tr(JAMNYA[x.i]))), buat('strong', {}, x.n >= 8 ? beza(x) : tr('Belum cukup')))))] : []),
      buat('p', { className: 'malap' }, [tr('Dikira daripada {0}. Setiap video dibandingkan dengan video yang diupload sekitar tarikh yang sama. Ini corak lalu, bukan jaminan.', video(a.bil)), !pasti && tr('Belum pasti bermaksud bezanya masih mungkin kebetulan.')].filter(Boolean).join(' '))));
}
/* ---------- Cari video ---------- */
const HADCARI = 50; let cari = '';
function paparCarian(ada) {
  const k = cari.trim().toLowerCase().split(/\s+/).filter(Boolean), aktifCari = k.length > 0; $('j-trend').classList.toggle('mencari', aktifCari); $('r-kotakcari').hidden = ada.length < 10 && !cari; $('r-jumpa').hidden = !aktifCari; if (!aktifCari) return;
  const simpan = bacaObjek(VIEWS), asal = baruMod, s = ada.filter(([, x]) => { const t = `${x.tajuk} ${x.app || ''} ${x.kategori}`.toLowerCase(); return k.every((y) => t.includes(y)); }).map(([id, x]) => [id, x, simpan[id.slice(3)]?.v ?? null]).sort((a, b) => (b[2] ?? -1) - (a[2] ?? -1) || b[1].tarikh.localeCompare(a[1].tarikh));
  baruMod = false; $('r-jumpa').replaceChildren(buat('p', { className: 'malap', role: 'status' }, s.length ? (s.length > HADCARI ? tr('{0} dijumpai, {1} pertama ditunjuk', video(s.length), HADCARI) : tr('{0} dijumpai', video(s.length))) : tr('Tiada video dengan perkataan itu.')), ...(s.length ? [buat('div', { className: 'kad r-isi' }, butangSemua({ video: s }), buat('ul', {}, ...s.slice(0, HADCARI).map(itemVideo)))] : [])); baruMod = asal;
}
$('r-cari').oninput = (e) => { tamatPilih(); cari = e.target.value; $('r-padamcari').hidden = !cari; paparTrend(); }; $('r-cari').onkeydown = (e) => { if (e.key === 'Enter') e.target.blur(); };
$('r-padamcari').onclick = () => { $('r-cari').value = cari = ''; $('r-padamcari').hidden = true; tamatPilih(); paparTrend(); };
function kad(id, label, nama, teks) { const k = $(id); k.hidden = !nama; k.replaceChildren(buat('p', {}, label), buat('b', {}, nama || ''), buat('p', {}, teks)); }
export function paparTrend() {
  const ada = aktif(), adaKunci = !!kunciYouTube(), nMain = aktifMain().length; $('r-main').hidden = !nMain; $('r-bilmain').textContent = nMain; $('r-kosong').hidden = !!ada.length; $('r-ada').hidden = !ada.length; if (!ada.length) return;
  paparCarian(ada); const n = tempoh || 7, simpan = bacaObjek(VIEWS), g0 = Object.values(simpan).some((x) => typeof x.v === 'number') ? gerakKini(ada, simpan) : null, gerak = g0?.hari >= 0.9 ? g0 : null, bolehBaru = !!tempoh && !!gerak, modBaru = bolehBaru && susun === 'baharu', pilihBaru = $('r-susun').querySelector('[value=baharu]'); pilihBaru.hidden = pilihBaru.disabled = !bolehBaru; $('r-susun').value = susun === 'baharu' && !bolehBaru ? 'views' : susun; $('r-susun').dispatchEvent(new Event('setempat-menu')); // naik turun hanya ditunjuk selepas sekurang-kurangnya sehari direkod
  // 7 atau 30 hari: hanya video yang diupload dalam tempoh itu. Kecuali 'Views baharu': views yang masuk dalam tempoh itu daripada semua video, termasuk yang lama.
  baruMod = modBaru; if (baruMod) { const m = gerak.setiap(n); sumber = Object.fromEntries(Object.entries(simpan).filter(([, x]) => typeof x.v === 'number').map(([k]) => [k, { v: m.get(k) || 0 }])); } else sumber = simpan;
  const hariKira = baruMod ? 0 : tempoh, { senarai, adaDulu } = kira(ada, ikut, hariKira, sumber), dalam = ada.filter(([, x]) => x.tarikh <= hariLepas(0) && (!hariKira || x.tarikh >= hariLepas(hariKira - 1))), vw = dalam.map(([id]) => sumber[id.slice(3)]?.v).filter((v) => typeof v === 'number'), jumlah = dalam.length, tahu = vw.length, views = vw.reduce((a, v) => a + v, 0);
  const sejak = gerak && (gerak.hari >= n - 0.5 ? tr('{0} hari terakhir', n) : tr('sejak {0}', tarikhTeks(tempatan(new Date(gerak.mula))))), idGerak = idVideo(modBaru ? ada : dalam), semuaGerak = gerak?.minggu(idGerak, n);
  if (gerak) for (const k of senarai) { k.gerak = gerak.minggu(idVideo(k.video), n); k.semua = k.video.reduce((t, [id]) => t + (simpan[id.slice(3)]?.v || 0), 0); }
  ukur = !tahu ? 'video' : susun === 'baharu' ? 'views' : susun;
  // Tanpa data tempoh lepas, kita hanya tahu yang paling banyak, bukan yang paling naik.
  const ikutBeza = [...senarai].sort((a, b) => b.beza - a.beza || b.jumlah - a.jumlah), ikutJumlah = [...senarai].sort((a, b) => b.jumlah - a.jumlah), naik = adaDulu && ikutBeza[0]?.beza > 0 ? ikutBeza[0] : null, seri = ikutJumlah.filter((k) => k.jumlah === ikutJumlah[0]?.jumlah);
  kad('r-juara', naik ? tr('Tengah trending') : seri.length > 1 ? tr('Paling banyak, seri') : tr('Paling banyak'), naik ? naik.nama : seri.slice(0, 3).map((k) => k.nama).join(', '), naik ? tr('{0}, {1} lebih daripada sebelumnya', video(naik.jumlah), naik.beza) : seri.length ? video(seri[0].jumlah) : '');
  if (baruMod) { const k = [...senarai].sort((a, b) => b.views - a.views)[0]; if (k?.views > 0) kad('r-juara', tr('Paling banyak views baharu'), k.nama, tandaViews(k.views)); else $('r-juara').hidden = true; }
  const melonjak = gerak && ukur !== 'video' ? [...senarai].filter((k) => k.gerak.peratus > 0).sort((a, b) => b.gerak.peratus - a.gerak.peratus)[0] : null;
  if (melonjak) { kad('r-juara', tr('Paling naik'), melonjak.nama, tr('{0} views baharu', tandaViews(melonjak.gerak.baru))); $('r-juara').append(peratus(melonjak.gerak.peratus)); }
  const tinggi = [...senarai].filter((k) => k.tahu).sort((a, b) => b.purata - a.purata)[0]; kad('r-tinggi', tr('Purata tertinggi'), senarai.length > 1 && tinggi?.nama, tinggi ? tr('{0} setiap video, daripada {1}', baruMod ? tandaViews(Math.round(tinggi.purata)) : ringkas(tinggi.purata), video(tinggi.tahu)) : '');
  const dulu = ada.filter(([, x]) => tempoh && x.tarikh >= hariLepas(tempoh * 2 - 1) && x.tarikh < hariLepas(tempoh - 1)).length, beza = jumlah - dulu, banding = dulu && beza ? (beza > 0 ? tr('{0} lebih daripada sebelumnya', beza) : tr('{0} kurang daripada sebelumnya', -beza)) : '';
  const besarkan = (t) => t.split('\u00a0').map((x, i) => (i ? buat('small', {}, ` ${x}`) : x)), upload = modBaru ? ada.filter(([, x]) => x.tarikh <= hariLepas(0) && x.tarikh >= hariLepas(tempoh - 1)).length : 0;
  if (modBaru) $('r-jumlah').replaceChildren(buat('p', {}, tr('Views baharu')), buat('strong', {}, ...besarkan(tandaViews(semuaGerak.baru))), buat('p', {}, sejak, ' ', peratus(semuaGerak.peratus) || ''));
  else $('r-jumlah').replaceChildren(buat('p', {}, tahu ? tr('Jumlah views') : tr('Jumlah video')), buat('strong', {}, ...besarkan(tahu ? ringkas(views) : String(jumlah))), buat('p', {}, [tahu && video(jumlah), banding].filter(Boolean).join(', ')));
  const hari = gerak ? gerak.harian(idGerak, tempoh === 30 ? 30 : 14) : [], adaGaris = hari.length >= 3; $('r-wira').classList.toggle('ada-garis', adaGaris); $('r-garis').hidden = !adaGaris; $('r-graf').hidden = adaGaris; $('r-gerak').hidden = !gerak; if (adaGaris) paparGarisViews(hari, n);
  if (modBaru) $('r-gerak').replaceChildren(buat('b', {}, ringkas(Object.values(simpan).reduce((t, x) => t + (x.v || 0), 0))), buat('span', {}, tr('jumlah views')), buat('span', {}, tr('{0} diupload', video(upload))));
  else if (gerak) $('r-gerak').replaceChildren(buat('b', {}, tandaViews(semuaGerak.baru)), buat('span', {}, sejak), ...[peratus(semuaGerak.peratus)].filter(Boolean));
  paparNaik(gerak, ada, n, sejak); paparVersi(gerak, ada, n); paparWaktu(ada);
  const g = baldi(ada), puncak = Math.max(1, ...g.n); $('r-labelbar').textContent = g.label; $('r-bar').replaceChildren(...g.n.map((n, i) => { const b = buat('i', { className: i === g.n.length - 1 ? 'kini' : '' }, buat('b', {}, n ? String(n) : '')); b.style.height = `${Math.max(4, n / puncak * 100)}%`; return b; }));
  $('r-susun').parentElement.hidden = !tahu && !gerak; $('r-sambung').hidden = adaKunci; const t = masaViews(), w = new Date(t), b = $('r-segar'), jam = `${String(w.getHours()).padStart(2, '0')}:${String(w.getMinutes()).padStart(2, '0')}`, hariIni = tempatan(w) === hariLepas(0); b.hidden = !adaKunci; tandaSegar();
  // Di kepala: jam jika hari ini, tarikh jika lebih lama. Pembaca skrin dapat ayat penuh.
  $('r-masaviews').textContent = !t ? '' : hariIni ? jam : tarikhTeks(tempatan(w)); b.ariaLabel = sedang ? tr('Mengambil views') : [tr('Kemas kini views'), t && tr('Views dikemas kini {0}', `${hariIni ? '' : `${tarikhTeks(tempatan(w))}, `}${jam}`)].filter(Boolean).join('. '); $('r-ralatviews').textContent = ralatViews; $('r-ralatviews').hidden = !ralatViews;
  const urut = [...senarai].sort((a, c) => nilai(c) - nilai(a) || c.jumlah - a.jumlah || a.nama.localeCompare(c.nama)), besar = Math.max(0, ...urut.map(nilai)), warna = petaWarna(ikut), bulat = lihat === 'gelembung' && urut.length > 0, tanpa = ikut === 'app' ? dalam.filter(([, x]) => !pecah(x.app).length).length : 0, berbilang = dalam.filter(([, x]) => pecah(x[ikut]).length > 1).length, hilang = adaKunci && !sedang ? jumlah - tahu : 0;
  for (const r of document.querySelectorAll('[name=rlihat]')) r.checked = r.value === lihat;
  $('r-atas').hidden = bulat; $('r-senarai').hidden = bulat; $('r-gelembung').hidden = $('r-panel').hidden = $('r-soal').hidden = !bulat; let lebih = 0;
  if (bulat) lebih = paparGelembung(urut, warna, adaDulu);
  else { const letak = () => $('r-senarai').replaceChildren(...(urut.length ? urut.map((k) => baris(k, besar, adaKunci, adaDulu, warna.get(k.nama.toLowerCase()) || LAIN)) : [buat('p', { className: 'malap' }, ikut === 'app' && jumlah ? tr('Belum ada nama app pada video dalam tempoh ini.') : tr('Tiada video dalam tempoh ini.'))])), tanda = [ikut, tempoh, ukur].join(); if (tanda === tandaSenarai) susunLembut($('r-senarai'), letak); else letak(); tandaSenarai = tanda; }
  if (pilihan) segarPilih(); paparCapai(ada, simpan);
  $('r-nota').textContent = [tr('Tekan lama pada video untuk pilih dan padam.'), tempoh && !modBaru && tr('Hanya video yang diupload dalam {0} hari ini dikira.', tempoh), modBaru && tr('Views yang masuk dalam {0} hari ini daripada semua video, termasuk yang lama.', tempoh), adaKunci && g0 && g0.hari < 2 * n - 1 && tr('Views direkod sejak {0}. Peratus naik turun keluar selepas {1} hari.', tarikhTeks(tempatan(new Date(g0.mula))), 2 * n), gerak?.hari >= 2 * n - 1 && tr('Peratus membandingkan views baharu {0} hari ini dengan {0} hari sebelumnya.', n), lebih > 0 && tr('{0} lagi ada dalam paparan Senarai.', lebih), tanpa && urut.length && tr('{0} tiada nama app.', video(tanpa)), berbilang && tr('{0} ada lebih daripada satu {1}. Ia dikira dalam setiap satu, tetapi sekali sahaja dalam jumlah.', video(berbilang), ikut === 'app' ? 'app' : tr('kategori')), hilang && tahu && tr('{0} tak dikira dalam views sebab viewsnya disorok atau video sudah tiada.', video(hilang)), tr('Dikira daripada link yang awak masukkan, bukan semua video di YouTube.')].filter(Boolean).join(' ');
}
$('r-tempoh').onchange = (e) => { tamatPilih(); tempoh = Number(e.target.value); paparTrend(); }; $('r-ikut').onchange = (e) => { tamatPilih(); ikut = e.target.value; paparTrend(); }; $('r-susun').onchange = (e) => { susun = e.target.value; paparTrend(); };
for (const k of ['r-tempoh', 'r-ikut', 'r-susun']) hiasMenu($(k));
for (const r of document.querySelectorAll('[name=rlihat]')) r.onchange = () => { tamatPilih(); lihat = r.value; try { localStorage.setItem(LIHAT, lihat); } catch { /* simpanan disekat */ } paparTrend(); };
let lebarLama = innerWidth; addEventListener('resize', () => { if (innerWidth !== lebarLama) { lebarLama = innerWidth; if (lihat === 'gelembung' && !$('j-trend').hidden) paparTrend(); } });
$('r-segar').onclick = async () => { await ambilViews(true); if (!ralatViews) semakMain(true); }; $('r-sambungkan').onclick = bukaYouTube; // views dahulu; video baharu daripada playlist diambil viewsnya selepas itu

/* ---------- Borang ---------- */
let kini = null, kategoriAuto = '';
const guna = (nama) => { const m = new Map(); for (const [, x] of aktif()) for (const s of pecah(x[nama])) { const k = s.toLowerCase(), y = m.get(k) || { n: 0, nama: s }; y.n++; m.set(k, y); } const s = [...m.values()].sort((a, b) => b.n - a.n).map((x) => x.nama); return nama === 'app' ? [...s, ...aktifReward().map(([, x]) => x.app).filter((x) => !m.has(x.toLowerCase()))] : s; };
/** Ejaan yang sudah ada dikekalkan supaya "tng" dan "TNG" dikira sebagai satu. */
const seragam = (nama, v) => { const t = v.trim().replace(/\s+/g, ' '); return [...guna(nama), ...(nama === 'kategori' ? SEDIA.map((x) => tr(x)) : [])].find((x) => x.toLowerCase() === t.toLowerCase()) || t; };
const seragamSemua = (nama, v) => pecah(v).map((x) => seragam(nama, x)).join(', ');
/** Tekan cip: tambah atau buang nama itu. Tulisan separuh siap yang sepadan diganti. */
const togol = (v, x) => (adaNama(v, x) ? pecah(v).filter((y) => y.toLowerCase() !== x.toLowerCase()) : [...pecah(v).filter((y) => !x.toLowerCase().startsWith(y.toLowerCase())), x]).join(', ');
function cip(nama) {
  const kotak = $(`r-cip${nama}`), v = medan[nama].value, ada = new Set(), senarai = [...guna(nama), ...(nama === 'kategori' ? SEDIA.map((x) => tr(x)) : [])].filter((x) => !ada.has(x.toLowerCase()) && ada.add(x.toLowerCase())).slice(0, 14); kotak.hidden = !senarai.length;
  kotak.replaceChildren(...senarai.map((x) => { const b = buat('button', { type: 'button', onclick: () => { medan[nama].value = togol(medan[nama].value, x); if (nama === 'kategori') kategoriAuto = ''; medan[nama].oninput(); } }, x); b.setAttribute('aria-pressed', adaNama(v, x)); return b; }));
}
medan.app.oninput = () => { // app yang pernah dipakai membawa kategorinya sekali
  const v = pecah(medan.app.value).at(-1), lama = v && aktif().filter(([, x]) => adaNama(x.app, v)).sort((a, b) => b[1].dibuat - a[1].dibuat)[0]?.[1].kategori;
  if (lama && (!medan.kategori.value.trim() || medan.kategori.value === kategoriAuto)) { medan.kategori.value = kategoriAuto = lama; cip('kategori'); } cip('app'); ralat('');
};
medan.kategori.oninput = () => { cip('kategori'); ralat(''); };
const ralat = (t) => { $('r-salah').textContent = t; $('r-salah').hidden = !t; };
/** Playlist dibaca sekali bagi setiap kali borang dibuka, supaya video yang baru dimasukkan di YouTube sentiasa dikesan. */
const playlist = new Map();
async function bacaMain(id) {
  if (playlist.has(id)) return; const p = { sedang: true }; playlist.set(id, p);
  try { Object.assign(p, await dataPlaylist(id)); } catch (e) { if (!(e instanceof RalatPengguna)) console.warn('playlist', e); p.ralat = e instanceof RalatPengguna ? `${e.message} ${e.cara || ''}`.trim() : tr('Tak menjadi. Cuba lagi.'); }
  p.sedang = false; if (dialog.open && playlist.get(id) === p) semakLink();
}
function semakLink() {
  const semua = pisah($('r-link').value), main = [...new Set(semua.map(bacaPlaylist).filter(Boolean))], s = semua.filter((x) => !bacaPlaylist(x)), d = baca(); if (kunciYouTube()) for (const id of main) bacaMain(id);
  const isiMain = main.map((id) => playlist.get(id)).filter(Boolean), dariMain = isiMain.flatMap((p) => (p.video || []).map((x) => ({ kunci: `yt:${x.id}`, url: `https://www.youtube.com/watch?v=${x.id}`, data: x }))), v = s.map(bacaLink), baik = [...dariMain, ...v.filter(Boolean)], tunggu = isiMain.some((p) => p.sedang), n = baik.filter((x, i) => baik.findIndex((y) => y.kunci === x.kunci) === i), lama = n.filter((x) => d[x.kunci] && !d[x.kunci].padam).length;
  const silap = v.filter((x) => !x).length, sama = baik.length - n.length, simpan = $('r-simpan'); simpan.disabled = tunggu; simpan.textContent = tunggu ? tr('Membaca playlist') : n.length - lama > 1 && !kini ? tr('Tambah {0} video', n.length - lama) : tr('Simpan');
  $('r-kenal').textContent = semua.length ? [n.length && video(n.length), lama && tr('{0} sudah ada', lama), sama && tr('{0} link sama dibuang', sama), silap && tr('{0} link tak dikenali', silap)].filter(Boolean).join(', ') : tr('Boleh tampal banyak link sekali gus, atau satu link playlist.');
  $('r-playlist').replaceChildren(...isiMain.map((p) => {
    if (p.sedang) return buat('div', { className: 'r-main' }, buat('p', { className: 'malap' }, tr('Membaca playlist')), buat('div', { className: 'r-jalur', ariaHidden: 'true' }, ...[1, 2, 3, 4].map(() => buat('span', { className: 'kilau' })))); if (p.ralat) return buat('div', { className: 'r-main' }, buat('p', { className: 'salah' }, p.ralat));
    const baharu = p.video.filter((x) => !d[`yt:${x.id}`] || d[`yt:${x.id}`].padam).length, gambar = buat('div', { className: 'r-jalur', ariaHidden: 'true' }, ...p.video.slice(0, 4).map((x) => { const i = buat('img', { alt: '', referrerPolicy: 'no-referrer', onerror: () => i.remove() }); i.src = `https://i.ytimg.com/vi/${x.id}/mqdefault.jpg`; pudar(i); return buat('span', {}, i); }));
    return buat('div', { className: 'r-main' }, buat('b', {}, p.tajuk || 'Playlist'), buat('p', { className: 'malap' }, !p.video.length ? tr('Playlist ini kosong.') : baharu ? (baharu === p.video.length ? tr('{0} akan ditambah', video(baharu)) : tr('{0} baharu akan ditambah. {1} yang sudah ada akan dapat kategori ini juga.', video(baharu), p.video.length - baharu)) : tr('Semua video dalam playlist ini sudah ada. Kategori yang awak pilih akan ditambah padanya.'), p.lebih ? ` ${tr('Hanya {0} video pertama dibaca.', p.video.length)}` : ''), p.video.length > 0 && gambar, p.video.length > 0 && buat('p', { className: 'malap r-auto' }, tr('Video baharu dalam playlist ini akan masuk sendiri dengan kategori yang sama.')));
  })); if (main.length && !kunciYouTube()) $('r-playlist').replaceChildren(buat('div', { className: 'r-main' }, buat('p', { className: 'malap' }, tr('Sambung YouTube dahulu supaya app boleh baca playlist.')), buat('button', { type: 'button', className: 'pautan', onclick: () => { dialog.close(); bukaYouTube(); } }, tr('Sambung YouTube'))));
  return n;
}
$('r-link').oninput = () => { ralat(''); for (const [id, p] of playlist) if (p.ralat) playlist.delete(id); semakLink(); };
let kiniMain = null, dariPapan = null;
const kalR = pasangTarikh('r');
/** Keadaan video Papan dalam Trend: null jika belum ada atau sudah dipadam. */
export function dalamTrend(kunci) { const x = kunci && baca()[kunci]; if (!x || x.padam) return null; const v = bacaObjek(VIEWS)[kunci.slice(3)]?.v; return { url: x.url, teks: typeof v === 'number' ? tr('Dalam Trend, {0} views', ringkas(v)) : tr('Dalam Trend') }; }
/** Borang link untuk video yang siap di Papan. App dan kategori diteka daripada tajuknya; siap(kunci) dipanggil selepas disimpan. */
export function bukaTrendPapan(tajuk, siap) {
  bukaTrend(); dariPapan = siap; $('r-kepala').textContent = tr('Masukkan ke Trend'); $('r-untuk').hidden = false; $('r-untuk').textContent = tajuk;
  const ada = aktif().sort((a, b) => b[1].tarikh.localeCompare(a[1].tarikh)).map(([id, x]) => ({ id, ...x })), kecil = ` ${tajuk.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, ' ')} `, app = guna('app').filter((x) => kecil.includes(` ${x.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, ' ').trim()} `)), mirip = palingMirip(tajuk, ada)[0];
  if (app.length) { medan.app.value = app.slice(0, 3).join(', '); medan.app.oninput(); } if (!medan.kategori.value && mirip) { medan.kategori.value = mirip.kategori; cip('kategori'); } if (!app.length && mirip?.app) { medan.app.value = mirip.app; cip('app'); }
  // Video daripada playlist yang diikuti mungkin sudah masuk sendiri
  const baru = palingMirip(tajuk, ada.filter((x) => x.tarikh >= hariLepas(30)), 0.5).slice(0, 3); $('r-agak').hidden = !baru.length;
  $('r-agak').replaceChildren(buat('p', { className: 'malap' }, tr('Dah ada dalam Trend? Tekan jika ini videonya.')), ...baru.map((x) => buat('button', { type: 'button', className: 'r-rancang', onclick: () => { dialog.close(); siap(x.id); undur(tr('Disambung dengan video dalam Trend.'), () => siap('')); } }, buat('span', { className: 'g-gambar' }, buat('img', { alt: '', src: `https://i.ytimg.com/vi/${x.id.slice(3)}/mqdefault.jpg`, referrerPolicy: 'no-referrer', onerror: (e) => e.target.remove() })), buat('span', {}, buat('b', { className: 'g-tajuk' }, x.tajuk), buat('small', {}, tr('Diupload {0}', lepasBerapa(x.tarikh)))))));
}
/** id: ubah satu video. main: ubah playlist yang diikuti. Kosong: tambah link. */
export function bukaTrend(id, main) {
  const x = id ? baca()[id] : main ? bacaObjek(IKUT)[main] : null; kiniMain = main || null; if (main && (!x || x.padam)) return; if (id && (!x || x.padam)) return; kini = id || null; dariPapan = null; $('r-untuk').hidden = $('r-agak').hidden = true; kategoriAuto = ''; playlist.clear(); ralat('');
  $('r-kepala').textContent = id ? tr('Ubah video') : tr('Tambah link video'); $('r-kotaklink').hidden = !!id; $('r-kotaktajuk').hidden = !id; $('r-ubah').hidden = !id; const auto = id ? !!x.rasmi : !!kunciYouTube(); $('r-kotaktarikh').hidden = auto; $('r-notatarikh').hidden = !auto || !!id; // tarikh sebenar datang dari YouTube
  $('r-link').value = ''; $('r-tajuk').value = x?.tajuk || ''; $('r-buka').href = x?.url || '#'; medan.app.value = x?.app || ''; medan.kategori.value = x?.kategori || ''; $('r-tarikh').value = x?.tarikh || hariLepas(0); $('r-tarikh').max = hariLepas(0); kalR.segar(); cip('app'); cip('kategori'); semakLink();
  $('r-notamain').hidden = !main; $('r-padam').textContent = main ? tr('Berhenti ikut playlist ini') : tr('Padam video ini'); $('r-buka').textContent = main ? tr('Buka playlist') : tr('Buka video');
  if (main) { $('r-kepala').textContent = x.tajuk || 'Playlist'; $('r-kotaklink').hidden = $('r-kotaktarikh').hidden = $('r-notatarikh').hidden = true; $('r-ubah').hidden = false; $('r-buka').href = `https://www.youtube.com/playlist?list=${main}`; }
  bukaBorang(dialog);
}
$('r-borang').onsubmit = (e) => {
  e.preventDefault(); const kategori = seragamSemua('kategori', medan.kategori.value), app = seragamSemua('app', medan.app.value), tarikh = $('r-tarikh').value || hariLepas(0), link = kini || kiniMain ? [] : semakLink();
  if (!kini && !kiniMain && !link.length) { const t = $('r-link').value.trim(); if (pisah(t).some(bacaPlaylist)) { ralat(kunciYouTube() ? tr('Tiada video untuk ditambah daripada playlist ini.') : tr('Sambung YouTube dahulu supaya app boleh baca playlist.')); return; } ralat(/tiktok\.com/i.test(t) ? tr('Trend guna video YouTube sahaja.') : t ? tr('Link ini tak dikenali. Guna link video YouTube.') : tr('Tampal link video dahulu.')); $('r-link').focus(); return; }
  if (!kategori) { ralat(tr('Pilih atau tulis kategori dahulu.')); medan.kategori.focus(); return; }
  if (tarikh > hariLepas(0)) { ralat(tr('Tarikh upload tak boleh selepas hari ini.')); return; }
  if (kiniMain) { const id = kiniMain; tulis((d) => { d[id] = { ...d[id], kategori, app, m: cap(d[id]) }; }, IKUT); dialog.close(); return; }
  if (kini) { const id = kini; tulis((d) => { d[id] = { ...d[id], tajuk: $('r-tajuk').value.trim(), app, kategori, tarikh, m: cap(d[id]) }; }); dialog.close(); return; }
  // Link yang sudah ada tak disimpan dua kali: kategori dan app baharu digabungkan pada video yang sama.
  const d0 = baca(), hidup = (x) => d0[x.kunci] && !d0[x.kunci].padam, baharu = link.filter((x) => !hidup(x)), lama = link.filter((x) => hidup(x) && (cantum(d0[x.kunci].kategori, kategori) !== cantum(d0[x.kunci].kategori) || cantum(d0[x.kunci].app, app) !== cantum(d0[x.kunci].app)));
  const p0 = bacaObjek(IKUT), ikuti = [...playlist].filter(([, p]) => p.video?.length), mula = ikuti.filter(([id]) => !p0[id] || p0[id].padam);
  const siap = dariPapan; if (siap && !baharu.length && !lama.length && !mula.length) { dialog.close(); siap(link[0].kunci); undur(tr('Disambung dengan video dalam Trend.'), () => siap('')); return; }
  if (!baharu.length && !lama.length && !mula.length) { ralat(link.length > 1 ? tr('Semua link ini sudah ada dalam senarai.') : tr('Video ini sudah ada dalam senarai.')); return; }
  if (!tulis((d) => {
    for (const x of baharu) d[x.kunci] = { ...(x.data ? rekodVideo(x.data, kategori, app, tarikh) : { p: 0, url: x.url, app, kategori, tarikh, tajuk: '', saluran: '', dibuat: Date.now() }), m: cap(d[x.kunci]) };
    for (const { kunci: y } of lama) d[y] = { ...d[y], kategori: cantum(d[y].kategori, kategori), app: cantum(d[y].app, app), m: cap(d[y]) };
  })) return;
  if (ikuti.length) { tulis((d) => { for (const [id, p] of ikuti) { const l = d[id]?.padam ? null : d[id]; d[id] = { tajuk: p.tajuk || l?.tajuk || '', kategori: cantum(l?.kategori, kategori), app: cantum(l?.app, app), lihat: [...new Set([...(l?.lihat || []), ...p.video.map((x) => x.id)])], m: cap(d[id]) }; } }, IKUT); const s = bacaObjek(SEMAKAN); for (const [id] of ikuti) s[id] = { t: Date.now(), ralat: '' }; try { localStorage.setItem(SEMAKAN, JSON.stringify(s)); } catch { /* simpanan disekat */ } }
  dialog.close(); siap?.(link[0].kunci); const k = baharu.map((x) => x.kunci), mesej = [baharu.length && (baharu.length > 1 ? tr('{0} video ditambah ke {1}.', baharu.length, kategori) : tr('Video ditambah ke {0}.', kategori)), lama.length && tr('{0} yang sudah ada dikemas kini.', video(lama.length)), mula.length > 0 && tr('Playlist akan dikemas kini sendiri.')].filter(Boolean).join(' ');
  undur(mesej, () => { if (ikuti.length) tulis((d) => { for (const [id] of ikuti) d[id] = { ...(p0[id] && !p0[id].padam ? p0[id] : { padam: 1 }), m: cap(d[id]) }; }, IKUT); tulis((d) => { for (const y of k) if (d[y]) d[y] = { padam: 1, m: cap(d[y]) }; for (const { kunci: y } of lama) if (d[y] && !d[y].padam) d[y] = { ...d[y], kategori: d0[y].kategori, app: d0[y].app, m: cap(d[y]) }; }); siap?.(''); }); ambilViews(); ambilTajuk(k);
};
$('r-batal').onclick = () => dialog.close();
$('r-padam').onclick = () => {
  if (kiniMain) { const id = kiniMain, x = bacaObjek(IKUT)[id]; dialog.close(); tulis((d) => { d[id] = { padam: 1, m: cap(x) }; }, IKUT); undur(tr('Playlist {0} tak lagi diikuti. Videonya kekal.', x.tajuk), () => tulis((d) => { d[id] = { ...x, m: cap(d[id]) }; }, IKUT)); return; }
  const id = kini, x = baca()[id]; dialog.close(); tulis((d) => { d[id] = { padam: 1, m: cap(x) }; }); undur(tr('{0} dipadam.', tajukVideo(x)), () => tulis((d) => { d[id] = { ...x, m: cap(d[id]) }; }));
};
/* ---------- Referral reward ---------- */
const dialogW = $('w-dialog'), dialogG = $('g-dialog'), aktifReward = () => Object.entries(bacaObjek(REWARD)).filter(([, x]) => !x.padam && x.app);
export const rm = (n) => `RM${n.toLocaleString('en-US', { minimumFractionDigits: n % 1 ? 2 : 0, maximumFractionDigits: 2 })}`;
/** "RM1,000.50", "10" atau "10,50" kepada nombor. null jika bukan jumlah yang sah. */
export function bacaRM(t) { let s = t.replace(/rm|\s/gi, ''); s = /^\d+,\d{1,2}$/.test(s) ? s.replace(',', '.') : s.replace(/,(?=\d{3}(\D|$))/g, ''); return /^\d+(\.\d{1,2})?$/.test(s) && Number(s) <= 1e6 ? Number(s) : null; }
const IKONSALIN = '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="8.5" y="8.5" width="11.5" height="11.5" rx="2.5"/><path d="M15.5 8.5V6A2 2 0 0 0 13.5 4H6A2 2 0 0 0 4 6V13.5A2 2 0 0 0 6 15.5H8.5"/><path class="tanda" d="M5 12.5L10 17.5L19.5 7"/></svg>';
function butangSalin(nama, isi, app, papar1 = nama) {
  let masa = 0; const teks = buat('span', {}, papar1), b = buat('button', { type: 'button', className: 'w-salin', innerHTML: IKONSALIN }); b.append(teks); b.setAttribute('aria-label', `${nama}, ${app}`);
  b.onclick = async () => { const jadi = await salin(isi), mesej = jadi ? tr('Sudah disalin') : tr('Tak dapat disalin'), berdua = b.parentNode?.children.length > 1; if (!jadi || !berdua) teks.textContent = mesej; b.classList.toggle('sudah', jadi); $('w-status').textContent = `${mesej}, ${app}`; clearTimeout(masa); masa = setTimeout(() => { teks.textContent = papar1; b.classList.remove('sudah'); }, 2000); }; return b;
}
/** Tiga app yang paling patut dibuat video: reward tinggi, videonya ditonton, dan dah lama tiada video baharu. App yang videonya sudah dirancang dilangkau. */
export function cadangan(senarai, kumpulan, rancangan = Object.values(bacaObjek('setempat-jadual')).filter((x) => !x.padam && x.status < 3).map((x) => ` ${String(x.tajuk).toLowerCase()} `), kini = Date.now()) {
  const tahu = senarai.filter((x) => x.tahu), biasa = tahu.reduce((a, x) => a + x.views, 0) / Math.max(1, tahu.reduce((a, x) => a + x.tahu, 0)) || 1;
  return senarai.filter((x) => x.rm > 0 && !rancangan.some((t) => t.includes(x.app.toLowerCase()))).map((x) => {
    const akhir = kumpulan.get(x.app.toLowerCase())?.video.reduce((a, [, v]) => (v.tarikh > a ? v.tarikh : a), '') || '', bulan = akhir ? (kini - new Date(`${akhir}T12:00`)) / 2.63e9 : 0, purata = x.tahu ? x.views / x.tahu : 0;
    return { ...x, skor: x.rm * Math.sqrt(Math.max(0.25, Math.min(4, (purata || biasa) / biasa))) * (akhir ? Math.min(1.5, 0.3 + bulan / 6) : 1.5), sebab: akhir ? [purata && tr('purata {0} views', ringkas(purata)), tr('video terakhir {0}', lepasBerapa(akhir))].filter(Boolean).join(', ') : tr('Belum ada video') };
  }).sort((a, b) => b.skor - a.skor).slice(0, 3);
}
/** Ikon app, atau huruf pertama namanya jika belum ada ikon. */
export const jubin = (nama, ikon) => (IKONSAH.test(ikon) ? buat('img', { className: 'w-ikon', src: ikon, alt: '' }) : buat('span', { className: 'w-ikon', ariaHidden: 'true' }, (nama.match(/[\p{L}\p{N}]/u)?.[0] || '?').toUpperCase()));
/** Link dengan https. null jika bukan link, '' jika kosong. */
export function bacaLinkReferral(t) { const s = t.trim(); if (!s) return ''; if (/\s/.test(s)) return null; try { const u = new URL(/^[a-z][a-z\d+.-]*:\/\//i.test(s) ? s : `https://${s}`); return /^https?:$/.test(u.protocol) && u.hostname.includes('.') ? u.href : null; } catch { return null; } }
function paparReward() {
  const simpan = bacaObjek(VIEWS), video1 = new Map(kira(aktif(), 'app', 0, simpan).senarai.map((k) => [k.nama.toLowerCase(), k]));
  const senarai = aktifReward().map(([id, x]) => { const k = video1.get(x.app.toLowerCase()); return { id, app: x.app, rm: x.rm, link: x.link, kod: x.kod, ikon: x.ikon, jumlah: k?.jumlah || 0, views: k?.views || 0, tahu: k?.tahu || 0 }; }).sort((a, b) => b.rm - a.rm || b.views - a.views || a.app.localeCompare(b.app)), warna = petaWarna('app'); let sebelum = '';
  $('w-kosong').hidden = !!senarai.length; $('w-ada').hidden = !senarai.length; if (!senarai.length) return;
  const idea = cadangan(senarai, video1); $('w-peluang').hidden = !idea.length; $('w-peluang').replaceChildren(buat('h2', {}, tr('Cadangan video seterusnya')), buat('ul', {}, ...idea.map((x) => buat('li', {}, buat('button', { type: 'button', onclick: () => rancang(x.app) }, jubin(x.app, x.ikon), buat('span', {}, buat('b', {}, `${x.app}, ${rm(x.rm)}`), buat('small', {}, x.sebab)))))));
  lengkapIkon();
  const letakApp = () => $('w-senarai').replaceChildren(...senarai.map((x) => {
    const tekan = buat('button', { type: 'button', ariaLabel: tr('Lihat video {0}', x.app), onclick: () => bukaGaris(x.id, w) }), li = buat('li', {}, tekan, buat('div', { className: 'w-kiri' }, jubin(x.app, x.ikon)),
      buat('div', { className: 'w-kanan' }, buat('div', { className: 'w-nama' }, buat('b', {}, x.app), buat('strong', {}, rm(x.rm))), buat('span', { className: x.jumlah ? 'w-butir' : 'w-butir tiada' }, x.jumlah ? [video(x.jumlah), x.tahu ? tr('{0} views', ringkas(x.views)) : tr('views belum ada')].join(', ') : tr('Belum ada video')), (x.link || x.kod) && buat('div', { className: `w-kod${x.kod?.length > 10 ? ' panjang' : ''}` }, x.kod && butangSalin(tr('Salin kod {0}', x.kod), x.kod, x.app, x.kod), x.link && butangSalin(tr('Salin link'), x.link, x.app, x.kod ? tr('Link') : undefined))));
    let w = warna.get(x.app.toLowerCase()) || LAIN; if (w === sebelum) w = WARNA[(WARNA.indexOf(w) + 5) % WARNA.length]; li.style.background = sebelum = w; // dua kad bersebelahan tak pernah sewarna
    tekanLama(tekan, () => bukaMenu(x.id));
    li.dataset.id = x.id; return li;
  })); if ($('w-senarai').dataset.sedia) susunLembut($('w-senarai'), letakApp); else letakApp(); $('w-senarai').dataset.sedia = '1';
}
let kiniW = null; const ralatW = (t) => { $('w-salah').textContent = t; $('w-salah').hidden = !t; };
function cipW() {
  const v = $('w-app').value.trim().toLowerCase(), ada = new Set(aktifReward().map(([, x]) => x.app.toLowerCase())), s = guna('app').filter((x) => !ada.has(x.toLowerCase())).slice(0, 12); $('w-cip').hidden = !s.length || !!kiniW; // app dalam Trend yang belum ada reward
  $('w-cip').replaceChildren(...s.map((x) => { const b = buat('button', { type: 'button', onclick: () => { $('w-app').value = x; cipW(); ralatW(''); if (!IKONSAH.test(ikonW)) paparIkon(); } }, x); b.setAttribute('aria-pressed', x.toLowerCase() === v); return b; }));
}
export function bukaReward(id) {
  const x = id ? bacaObjek(REWARD)[id] : null; if (id && (!x || x.padam)) return; kiniW = id || null; ralatW(''); $('w-kepala').textContent = id ? tr('Ubah app') : tr('Tambah app'); $('w-padam').hidden = !id;
  $('w-app').value = x?.app || ''; $('w-rm').value = x ? String(x.rm) : ''; $('w-link').value = x?.link || ''; $('w-kod').value = x?.kod || ''; ikonW = x?.ikon || ''; $('w-linkikon').value = ''; linkAkhir = ''; noCari++; $('w-hasilikon').replaceChildren(); statusIkon(''); tamatCari(); paparIkon(); cipW(); bukaBorang(dialogW);
}
let ikonW = '', noCari = 0; const statusIkon = (t) => { $('w-statusikon').textContent = t; $('w-statusikon').hidden = !t; };
const tamatCari = () => { $('w-cariikon').disabled = false; $('w-cariikon').textContent = tr('Cari ikon'); };
function paparIkon() { $('w-ikonkini').replaceChildren(jubin($('w-app').value, ikonW)); $('w-buangikon').hidden = !IKONSAH.test(ikonW); for (const b of $('w-hasilikon').children) b.setAttribute('aria-pressed', b.ikon === ikonW); }
/** Kecilkan kepada 128 piksel segi empat sama supaya ringan untuk disimpan dan diselaraskan. */
export async function kecilIkon(src) {
  const i = new Image(); i.src = src; await i.decode(); const n = 128, w = i.naturalWidth || n, h = i.naturalHeight || n, s = Math.min(w, h), k = buat('canvas', { width: n, height: n }), c = k.getContext('2d'); c.imageSmoothingQuality = 'high'; c.drawImage(i, (w - s) / 2, (h - s) / 2, s, s, 0, 0, n, n); return k.toDataURL('image/webp', 0.9);
}
export const linkDalam = (t) => bacaLinkReferral(t.match(/https?:\/\/\S+/i)?.[0] || t) || ''; // teks kongsi dari Play Store kadang-kadang ada ayat sebelum linknya
const linkKedai = (t) => { try { return /^(play\.google\.com|(apps|itunes)\.apple\.com)$/.test(new URL(linkDalam(t)).hostname); } catch { return false; } };
export const ikonDaripada = async (url) => { const u = URL.createObjectURL(await gambarIkon(url)); try { return await kecilIkon(u); } finally { URL.revokeObjectURL(u); } };
/** auto: link kedai baru ditampal, jadi ikon yang pasti terus dipakai. */
async function cariIkon(auto) {
  const nama = $('w-app').value.trim(), link = linkDalam($('w-linkikon').value) || linkDalam($('w-link').value); if (!nama && !link) { statusIkon(tr('Tulis nama app atau link dahulu.')); $('w-app').focus(); return; }
  if (!adaPenghubung()) { statusIkon(tr('Sambungkan Cloudflare dalam Tetapan dahulu, atau muat naik ikon sendiri.')); return; }
  const no = ++noCari, b = $('w-cariikon'), kotak = $('w-hasilikon'), ada = new Set(), sebab = []; b.disabled = true; b.textContent = tr('Mencari ikon'); statusIkon(''); kotak.replaceChildren();
  const satu = async (tanya) => { // link dan nama ditanya berasingan supaya satu kegagalan tak menjejaskan yang lain
    let h; try { h = await ikonApp(tanya); } catch (e) { console.warn('ikon', e); sebab.push(/^worker/.test(e.message) ? e.message : 'worker'); return; } sebab.push(...h.sebab);
    await Promise.all(h.ikon.map(async (x) => {
      let ikon; try { ikon = await ikonDaripada(x.url); } catch (e) { console.warn('gambar ikon', e); return; } if (no !== noCari || ada.has(ikon)) return; ada.add(ikon);
      const p = buat('button', { type: 'button', onclick: () => { ikonW = ikon; paparIkon(); } }, buat('img', { src: ikon, alt: '' }), buat('span', {}, x.nama)); p.ikon = ikon; if (tanya.link) kotak.prepend(p); else kotak.append(p);
      if (x.pasti && (auto || !IKONSAH.test(ikonW))) ikonW = ikon; paparIkon();
    }));
  };
  await Promise.all([link && satu({ link }), nama && !auto && satu({ nama })]); if (no !== noCari) return; tamatCari(); paparIkon();
  statusIkon(ada.size ? (auto ? tr('Ikon dijumpai.') : tr('Tekan ikon yang betul.')) : sebab.length ? `${tr('Ikon tak dapat dicari sekarang. Cuba lagi, atau muat naik sendiri.')} (${sebab.join(', ')})` : tr('Tiada ikon dijumpai. Cuba nama penuh app, atau muat naik sendiri.'));
}
$('w-cariikon').onclick = () => cariIkon(false);
let linkAkhir = ''; const autoIkon = (k) => { const v = $(k).value.trim(); if (v === linkAkhir || !linkKedai(v) || !adaPenghubung() || (k === 'w-link' && IKONSAH.test(ikonW))) return; linkAkhir = v; cariIkon(true); };
$('w-linkikon').oninput = () => autoIkon('w-linkikon');
/** App yang ada link tetapi belum ada ikon: cuba sekali setiap kali app dibuka. Hanya ikon dari halaman kedai app itu sendiri diterima. */
const dicuba = new Set(); let sedangIkon = false;
async function lengkapIkon() {
  if (sedangIkon || !adaPenghubung() || !navigator.onLine) return; sedangIkon = true;
  for (let n = 0; n < 12; n++) {
    const x = aktifReward().find(([id, y]) => y.link && !y.ikon && !dicuba.has(id + y.link)); if (!x) break; const [id, y] = x; dicuba.add(id + y.link);
    try { const p = (await ikonApp({ link: y.link })).ikon.find((z) => z.pasti), ikon = p && await ikonDaripada(p.url), kini = bacaObjek(REWARD)[id]; if (ikon && kini && !kini.padam && !kini.ikon && kini.link === y.link) tulis((d) => { d[id] = { ...d[id], ikon, m: cap(d[id]) }; }, REWARD); } catch (e) { console.warn('ikon auto', e); }
  }
  sedangIkon = false;
}
$('w-muatikon').onclick = () => $('w-failikon').click();
$('w-failikon').onchange = async (e) => { const f = e.target.files[0]; e.target.value = ''; if (!f) return; const no = noCari, url = URL.createObjectURL(f); try { const i = await kecilIkon(url); if (no === noCari) { ikonW = i; statusIkon(''); paparIkon(); } } catch (x) { console.warn(x); statusIkon(tr('Gambar ini tak dapat dibuka. Cuba JPG, PNG atau WebP.')); } URL.revokeObjectURL(url); };
$('w-buangikon').onclick = () => { ikonW = 'tiada'; noCari++; tamatCari(); paparIkon(); $('w-cariikon').focus(); };
$('w-app').oninput = () => { cipW(); ralatW(''); if (!IKONSAH.test(ikonW)) paparIkon(); }; for (const k of ['w-rm', 'w-link', 'w-kod']) $(k).oninput = () => { ralatW(''); if (k === 'w-link') autoIkon(k); }; $('w-batal').onclick = () => dialogW.close();
$('w-borang').onsubmit = (e) => {
  e.preventDefault(); const app = seragam('app', $('w-app').value), n = bacaRM($('w-rm').value), id = app.toLowerCase(), lamaId = kiniW;
  if (!app) { ralatW(tr('Tulis nama app dahulu.')); $('w-app').focus(); return; } if (n === null) { ralatW(tr('Tulis jumlah dalam nombor, contohnya 10 atau 10.50.')); $('w-rm').focus(); return; }
  const link = bacaLinkReferral($('w-link').value), kod = $('w-kod').value.trim(); if (link === null) { ralatW(tr('Link ini tak lengkap. Salin semula link penuh, atau letak di ruang kod.')); $('w-link').focus(); return; }
  const d0 = bacaObjek(REWARD), asalLink = d0[lamaId || id]?.padam ? '' : d0[lamaId || id]?.link || '', lama = d0[id], ganti = lama && !lama.padam && lamaId !== id; if (lamaId && ganti) { ralatW(tr('App ini sudah ada dalam senarai.')); return; }
  if (!tulis((d) => { if (lamaId && lamaId !== id) d[lamaId] = { padam: 1, m: cap(d[lamaId]) }; const asal = ganti ? lama : {}; d[id] = { app, rm: n, link: link || asal.link || '', kod: kod || asal.kod || '', ikon: ikonW || d[id]?.ikon || '', m: cap(d[id]) }; }, REWARD)) return; dialogW.close(); const betul = link ? linkBertukar(asalLink, link) : '';
  if (betul && !ganti) undur(tr('Video yang guna link lama akan disenaraikan dalam Trend.'), () => buangBetul(betul)); // Undur hanya membatalkan carian, link baharu kekal
  if (ganti) undur(tr('Jumlah {0} ditukar kepada {1}.', app, rm(n)), () => { if (betul) buangBetul(betul); tulis((d) => { d[id] = { ...lama, m: cap(d[id]) }; }, REWARD); });
};
function padamReward(id) { const x = bacaObjek(REWARD)[id]; if (!x || x.padam) return; tulis((d) => { d[id] = { padam: 1, m: cap(x) }; }, REWARD); undur(tr('{0} dipadam.', x.app), () => tulis((d) => { d[id] = { ...x, m: cap(d[id]) }; }, REWARD)); }
$('w-padam').onclick = () => { const id = kiniW; dialogW.close(); padamReward(id); };

/* ---------- Tekan lama: ubah atau padam ---------- */
const menuG = $('g-menu'); let idMenu = null; jagaSentuhan(menuG);
function bukaMenu(id) { const x = bacaObjek(REWARD)[id]; if (!x || x.padam) return; idMenu = id; $('g-ikon').replaceChildren(jubin(x.app, x.ikon)); $('g-nama').textContent = x.app; bukaBorang(menuG); }
menuG.onclick = (e) => { if (e.target === menuG) menuG.close(); }; $('g-batal').onclick = () => menuG.close();
$('g-ubah').onclick = () => { menuG.close(); bukaReward(idMenu); }; $('g-padam').onclick = () => { menuG.close(); padamReward(idMenu); };

/* ---------- Garis masa video bagi satu app ---------- */
let idGaris = null, warnaGaris = LAIN, susunG = 'baharu';
const SILANG = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6L18 18M18 6L6 18"/></svg>', MAIN = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5.5V18.5L19 12Z"/></svg>';
const jarak = new Intl.RelativeTimeFormat(bahasa === 'en' ? 'en' : 'ms', { numeric: 'auto' });
function lepasBerapa(t) { const n = Math.round((new Date(`${hariLepas(0)}T12:00`) - new Date(`${t}T12:00`)) / 864e5); return n < 14 ? jarak.format(-n, 'day') : n < 60 ? jarak.format(-Math.round(n / 7), 'week') : n < 365 ? jarak.format(-Math.round(n / 30.4), 'month') : jarak.format(-Math.round(n / 365), 'year'); }
function bukaGaris(id, w) { idGaris = id; warnaGaris = w; paparGaris(); bukaBorang(dialogG); $('g-isi').scrollTop = 0; ambilViews(); semakMain(); ambilTajuk(aktif().filter(([, x]) => !x.saluran && adaNama(x.app, id)).map(([k]) => k).slice(0, 20)); }
function paparGaris() {
  const r = bacaObjek(REWARD)[idGaris]; if (!r || r.padam) { dialogG.close(); return; }
  const simpan = bacaObjek(VIEWS), k = kira(aktif(), 'app', 0, simpan).senarai.find((x) => x.nama.toLowerCase() === r.app.toLowerCase()), urut = [...(k?.video || [])].sort((a, b) => b[1].tarikh.localeCompare(a[1].tarikh) || b[1].dibuat - a[1].dibuat), juara = k?.tahu > 1 ? [...urut].sort((a, b) => (b[2] ?? -1) - (a[2] ?? -1))[0] : null;
  const tutup = buat('button', { type: 'button', id: 'g-tutup', ariaLabel: tr('Tutup'), innerHTML: SILANG, onclick: () => dialogG.close() }), angka = (n, t) => buat('div', {}, buat('b', {}, n), t), h = $('g-kepala') || buat('h2', { id: 'g-kepala' }); h.textContent = r.app; // tajuk yang sama dikekalkan supaya fokus tak hilang
  if (!h.parentNode) $('g-atas').append(buat('div', { id: 'g-baris' }, buat('span', { id: 'g-jubin' }), h, tutup), buat('div', { id: 'g-angka' }), buat('div', { id: 'g-salin', className: 'w-kod' })); dialogG.style.setProperty('--wg', warnaGaris); $('g-jubin').replaceChildren(jubin(r.app, r.ikon));
  $('g-angka').replaceChildren(angka(rm(r.rm), tr('setiap referral')), angka(String(urut.length), 'video'), angka(k?.tahu ? ringkas(k.views) : '–', 'views'));
  const salinan = [r.kod && ['kod', r.kod], r.link && ['link', r.link]].filter(Boolean), tanda = JSON.stringify(salinan); if ($('g-salin').dataset.isi !== tanda) { $('g-salin').dataset.isi = tanda; $('g-salin').hidden = !salinan.length; $('g-salin').replaceChildren(...salinan.map(([j, v]) => (j === 'kod' ? butangSalin(tr('Salin kod {0}', v), v, r.app, v) : butangSalin(tr('Salin link'), v, r.app)))); } // tak dilukis semula tanpa sebab, supaya tanda "Sudah disalin" tak hilang
  $('g-alat').hidden = !urut.length; if (urut.length) { $('g-akhir').textContent = tr('Video terakhir {0}.', lepasBerapa(urut[0][1].tarikh)); $('g-susun').hidden = !juara; }
  if (!urut.length) { $('g-papar').replaceChildren(buat('div', { className: 'g-kosong' }, buat('b', {}, tr('Belum ada video untuk {0}', r.app)), buat('p', {}, tr('Kalau videonya dah ada di YouTube, tambah linknya dan guna nama app yang sama.')), buat('button', { type: 'button', className: 'btn', onclick: () => { dialogG.close(); bukaTrend(); medan.app.value = r.app; medan.app.oninput(); } }, tr('Tambah link video')), buat('button', { type: 'button', className: 'btn dua', onclick: () => { dialogG.close(); rancang(r.app); } }, tr('Rancang video baharu')))); return; }
  const laku = susunG === 'laku' && !!juara, susunan = laku ? [...urut].sort((a, b) => (b[2] ?? -1) - (a[2] ?? -1)) : urut;
  for (const x of document.querySelectorAll('[name=gsusun]')) x.checked = (x.value === 'laku') === laku;
  const satu = ([id, x, v], n) => { // kad padat, thumbnail di kiri
    const [, bl, hr] = x.tarikh.split('-'), yt = id.slice(3), gambar = buat('span', { className: 'g-gambar', innerHTML: MAIN }), img = buat('img', { alt: '', loading: 'lazy', decoding: 'async', referrerPolicy: 'no-referrer', onerror: () => img.remove() }); img.src = `https://i.ytimg.com/vi/${yt}/mqdefault.jpg`; pudar(img); gambar.append(img);
    const kiri = laku ? buat('span', { className: 'g-tempat' }, String(n + 1)) : buat('time', { dateTime: x.tarikh }, buat('b', {}, String(Number(hr))), BULAN[bl - 1]);
    return buat('li', {}, kiri, buat('a', { href: x.url, target: '_blank', rel: 'noopener noreferrer' }, gambar, buat('span', { className: 'g-teks' }, buat('span', { className: 'g-tajuk' }, tajukVideo(x)), buat('span', { className: 'g-butir' }, buat('b', {}, simpan[yt]?.tiada ? tr('Video tiada di YouTube') : v === null ? tr('views belum ada') : tr('{0} views', ringkas(v))), laku && buat('span', {}, tarikhTeks(x.tarikh)), !laku && juara?.[0] === id && buat('em', {}, tr('Trending')))), buat('span', { className: 'sr' }, tr('Buka di YouTube'))));
  };
  if (laku) { $('g-papar').replaceChildren(buat('ol', { className: 'g-garis laku' }, ...susunan.map(satu))); return; }
  const tahun = new Map(); susunan.forEach((x, n) => { const t = x[1].tarikh.slice(0, 4); tahun.set(t, [...(tahun.get(t) || []), [x, n]]); });
  $('g-papar').replaceChildren(...[...tahun].flatMap(([t, isi]) => { const vw = isi.map(([x]) => x[2]).filter((v) => typeof v === 'number'); return [buat('h3', { className: 'g-tahun' }, t, buat('span', {}, [video(isi.length), vw.length > 0 && tr('{0} views', ringkas(vw.reduce((a, v) => a + v, 0)))].filter(Boolean).join(', '))), buat('ol', { className: 'g-garis' }, ...isi.map(([x, n]) => satu(x, n)))]; }));
}
for (const x of document.querySelectorAll('[name=gsusun]')) x.onchange = () => { susunG = x.value; paparGaris(); };
$('g-rancang').onclick = () => { const r = bacaObjek(REWARD)[idGaris]; dialogG.close(); rancang(r.app); };
dialogG.onclick = (e) => { if (e.target === dialogG) dialogG.close(); };
addEventListener('storage', (e) => { if ([KUNCI, VIEWS, REWARD, IKUT, IKONKAT].includes(e.key)) segarPaparan(); });
addEventListener('setempat-youtube', () => { ralatViews = ''; ambilViews(true); semakMain(true); });
let rancang = () => {}, rancangTajuk = () => {}; export function sediaTrend(x) { undur = x.undur; rancang = x.rancang; rancangTajuk = x.rancangTajuk; }
export const tutupTrend = () => { tutupMenu(); tamatPilih(); $('r-cari').value = cari = ''; $('r-padamcari').hidden = true; if (sahkan.open) sahkan.close(); if (dialog.open) dialog.close(); for (const x of [dialogW, dialogG, dialogP, dialogI, menuG]) if (x.open) x.close(); tutupYouTube(); };
/** Dipanggil apabila Trend dibuka: views yang lebih 6 jam disegarkan, dan tajuk yang belum ada dicuba sekali lagi. */
let sudahCuba = false;
export function segarTrend() { ambilViews(); semakMain(); if (sudahCuba) return; sudahCuba = true; ambilTajuk(aktif().filter(([, x]) => !x.saluran).map(([k]) => k).slice(-40)); }
tarikSegar($('j-trend'), () => !$('r-segar').hidden && !$('r-ada').hidden && !pilihan, () => $('r-segar').click(), () => $('r-segar').classList.contains('pusing'));
