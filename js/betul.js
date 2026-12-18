// Betulkan video: info atau link lama yang masih tertulis dalam tajuk, description atau skrip video sendiri. Description dibaca terus dari YouTube dan dicari dalam telefon; app tak mengubah apa-apa di YouTube.
import { bahasa, t as tr } from './bahasa.js';
import { $, bukaBorang, RalatPengguna } from './util.js';
import { masukSisi, susunLembut } from './gerakan.js';
import { bacaSkrip } from './skrip.js';
import { salin } from './tag.js';
import { bukaYouTube, dataVideo, kunciYouTube } from './youtube.js';

// KUNCI (diselaraskan): id -> { lama, baharu, siap: { idVideo: 1 }, tambah: [idVideo], dibuat, m }. SEMAK (device ini): { t, p: { id: { idVideo: 'td' } } }, t tajuk dan d description.
const KUNCI = 'setempat-betul', SEMAK = 'setempat-betul-semak', LUPUT = 90 * 864e5, SEHARI = 20 * 36e5, dialog = $('be-dialog');
const objek = (k) => { try { const d = JSON.parse(localStorage.getItem(k)); return d && typeof d === 'object' && !Array.isArray(d) ? d : {}; } catch { return {}; } };
const buat = (n, sifat = {}, ...anak) => { const e = Object.assign(document.createElement(n), sifat); e.append(...anak.filter((x) => x || x === 0)); return e; };

/* ---------- Cari dan ganti ---------- */
export const iaLink = (t) => /^(https?:\/\/)?([\w-]+\.)+[a-z]{2,}([/?#]\S*)?$/i.test(t.trim());
const teras = (t) => t.trim().replace(/^https?:\/\//i, '').replace(/^www\./i, '').replace(/\/+$/, ''), kebal = (t) => t.replace(/[\\^$.*+?()[\]{}|/]/g, '\\$&');
/** Link: dengan atau tanpa https dan www. Info: tanpa kira huruf besar dan jarak, dan RM10 tak sepadan dengan RM100 atau RM10.50. */
function corak(lama) {
  if (iaLink(lama)) return new RegExp(`(?<![\\w./@-])(?:https?:\\/\\/)?(?:www\\.)?${kebal(teras(lama))}\\/?(?![\\w/?=&%#~+@-]|\\.\\w)`, 'gi');
  const isi = lama.trim().split(/\s+|(?<=\p{L})(?=\d)|(?<=\d)(?=\p{L})/u).map(kebal).join('\\s*');
  return new RegExp(`(?<![\\p{L}\\p{N}]|\\d[.,])${isi}(?![\\p{L}\\p{N}]|[.,]\\d)`, 'giu');
}
// Jika yang baharu mengandungi yang lama (contohnya RM10 kepada RM10 + RM5), bahagian yang sudah dibetulkan tak disentuh.
const asing = (f) => f.baharu && corak(f.lama).test(f.baharu);
export const adaLama = (teks, f) => !!teks && corak(f.lama).test(asing(f) ? teks.split(f.baharu).join('\n') : teks);
export function gantiLama(teks, f) { const g = (t) => t.replace(corak(f.lama), () => f.baharu); return asing(f) ? teks.split(f.baharu).map(g).join(f.baharu) : g(teks); }
// Laman yang dikongsi ramai app: link yang berbeza di sini bukan tanda link referral lama
const UMUM = /(^|\.)(bit\.ly|play\.google\.com|apps\.apple\.com|linktr\.ee|wa\.me|t\.me|youtu\.be|youtube\.com|tiktok\.com|facebook\.com|instagram\.com|google\.com|forms\.gle|tinyurl\.com|s\.id|shopee\.com\.my|shp\.ee|lazada\.com\.my)$/i;
const bentuk = (t) => { try { const u = new URL(/^https?:/i.test(t) ? t : `https://${t}`), p = u.pathname.split('/').filter(Boolean); return { hos: u.hostname.replace(/^www\./, '').toLowerCase(), p, q: u.search }; } catch { return null; } };
/** Link dalam video yang bentuknya sama dengan link referral sekarang tetapi kodnya lain. */
export function linkLapuk(app, huraian) {
  const h = new Map(); for (const x of app) {
    const a = x.link && bentuk(x.link); if (!a || UMUM.test(a.hos) || (!a.p.length && !a.q)) continue;
    for (const [id, teks] of huraian) for (const l of new Set((teks.match(/https?:\/\/[^\s<>"')\]]+/gi) || []).map((y) => y.replace(/[.,!?;:]+$/, '')))) {
      const b = bentuk(l); if (!b || b.hos !== a.hos || teras(l) === teras(x.link) || b.p.length !== a.p.length || b.p.slice(0, -1).join('/') !== a.p.slice(0, -1).join('/') || (a.q && b.p.join('/') !== a.p.join('/')) || (!!a.q !== !!b.q)) continue;
      const k = teras(l), y = h.get(k) || { app: x.app, lama: l, baharu: x.link, video: new Set() }; y.video.add(id); h.set(k, y);
    }
  } return [...h.values()].sort((a, b) => b.video.size - a.video.size);
}

/* ---------- Data ---------- */
let sedang = false, ralat = '', isi = new Map(), masaIsi = 0, kini = null, pilihVideo = false, cari = '', undur = () => {};
const aktif = () => Object.entries(objek(KUNCI)).filter(([, f]) => !f.padam).sort((a, b) => b[1].dibuat - a[1].dibuat);
const videoSaya = () => { const m = new Map(); for (const k of ['setempat-paid', 'setempat-trend']) for (const [id, x] of Object.entries(objek(k))) if (id.startsWith('yt:') && !x.padam) m.set(id.slice(3), { tajuk: x.tajuk || tr('Video YouTube'), tarikh: x.tarikh || '' }); return m; };
function tulis(id, fn) {
  const d = objek(KUNCI), lama = d[id]; d[id] = { ...fn(lama?.padam ? {} : lama || {}), m: Math.max(Date.now(), (lama?.m || 0) + 1) }; for (const [k, x] of Object.entries(d)) if (x.padam && Date.now() - x.m > LUPUT) delete d[k];
  try { localStorage.setItem(KUNCI, JSON.stringify(d)); } catch { ralat = tr('Ruang telefon penuh.'); papar(); return false; } dispatchEvent(new Event('setempat-ubah')); papar(); return true;
}
/** Tempat jumpaan bagi satu pembetulan: Map idVideo -> { t, d, s, u } (tajuk, description, skrip, ditambah sendiri). */
function jumpaan(id, f, video = videoSaya()) {
  const h = new Map(), tanda = (v, k) => { if (video.has(v)) h.set(v, { ...h.get(v), [k]: 1 }); };
  if (masaIsi) { for (const [v, x] of isi) { if (adaLama(x.tajuk, f)) tanda(v, 't'); if (adaLama(x.huraian, f)) tanda(v, 'd'); } } else for (const [v, y] of Object.entries(objek(SEMAK).p?.[id] || {})) for (const k of y) tanda(v, k);
  const jadual = objek('setempat-jadual'); for (const s of Object.values(bacaSkrip())) { const v = !s.padam && s.video && jadual[s.video]; if (v && !v.padam && v.trend && s.isi && adaLama(s.isi, f)) tanda(v.trend.replace(/^yt:/, ''), 's'); }
  for (const v of f.tambah || []) tanda(v, 'u'); return h;
}
const tinggal = (id, f, video) => [...jumpaan(id, f, video)].filter(([v]) => !f.siap?.[v]);
async function semak(paksa) {
  const v = [...videoSaya().keys()]; if (sedang || !kunciYouTube() || !v.length || (!paksa && masaIsi && Date.now() - masaIsi < 3e5)) return; if (!navigator.onLine) { if (paksa) { ralat = tr('Tiada internet. Cuba lagi nanti.'); papar(); } return; }
  sedang = true; ralat = ''; papar();
  try {
    const m = await dataVideo(v); isi = new Map([...m].map(([k, x]) => [k, { tajuk: x.tajuk, huraian: x.huraian }])); masaIsi = Date.now(); const p = {};
    for (const [id, f] of aktif()) p[id] = Object.fromEntries([...jumpaan(id, f)].map(([k, x]) => [k, `${x.t ? 't' : ''}${x.d ? 'd' : ''}`]).filter(([, x]) => x)); localStorage.setItem(SEMAK, JSON.stringify({ t: masaIsi, p })); for (const [id, f] of aktif()) if (!f.jumpa && Object.keys(p[id]).length) tulis(id, (x) => ({ ...x, jumpa: 1 }));
  } catch (e) { if (!(e instanceof RalatPengguna)) console.warn('betul', e); ralat = e instanceof RalatPengguna ? `${e.message} ${e.cara || ''}`.trim() : tr('Tak menjadi. Cuba lagi.'); }
  sedang = false; papar();
}
const samaLama = (a, b) => (iaLink(a) && iaLink(b) ? teras(a) === teras(b) : a.trim().toLowerCase() === b.trim().toLowerCase());
/** Dipanggil apabila link referral satu app ditukar. Memulangkan id rekod baharu, atau '' jika tak perlu. */
export function linkBertukar(lama, baharu) {
  if (!lama || !baharu || teras(lama) === teras(baharu)) return ''; const d = aktif(); for (const [id, f] of d) if (samaLama(f.lama, baharu)) buang(id); // ditukar balik kepada yang asal
  for (const [id, f] of d) if (iaLink(f.baharu) && samaLama(f.baharu, lama) && !samaLama(f.lama, baharu)) tulis(id, (x) => ({ ...x, baharu, siap: {} })); // link ditukar dua kali: sasaran lama turut dikemas kini
  const ada = d.find(([id, f]) => samaLama(f.lama, lama)), id = ada?.[0] || idBaharu(); return tulis(id, (x) => ({ dibuat: Date.now(), tambah: [], ...x, lama, baharu, siap: {} })) ? id : '';
}
const idBaharu = () => `b${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;
export const buang = (id) => tulis(id, () => ({ padam: 1 }));

/* ---------- Paparan ---------- */
const bilVideo = (n) => (n === 1 ? tr('1 video') : tr('{0} video', n)), SIAP = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12.5L10 17.5L19 7"/></svg>';
const tukaran = (f) => buat('span', { className: 'be-tukar' }, buat('s', {}, f.lama.replace(/^https?:\/\//i, '')), buat('b', {}, f.baharu.replace(/^https?:\/\//i, '')));
const jam = (t) => { const w = new Date(t); return `${w.toDateString() === new Date().toDateString() ? '' : `${w.toLocaleDateString(bahasa === 'en' ? 'en-GB' : 'ms-MY', { day: 'numeric', month: 'short' })}, `}${String(w.getHours()).padStart(2, '0')}:${String(w.getMinutes()).padStart(2, '0')}`; };
async function tekanSalin(b, teks) { const ok = await salin(teks), asal = b.textContent; b.textContent = ok ? tr('Disalin') : tr('Tak dapat disalin'); setTimeout(() => { b.textContent = asal; }, 1800); }
function kadVideo(id, f, v, di, x) {
  const ada = isi.get(v), img = buat('img', { alt: '', src: `https://i.ytimg.com/vi/${v}/mqdefault.jpg`, referrerPolicy: 'no-referrer', onerror: () => img.remove() }), b = (t, teks) => buat('button', { type: 'button', className: 'pautan', onclick: (e) => tekanSalin(e.currentTarget, teks()) }, t);
  const tempat = [di.t && tr('tajuk'), di.d && tr('description'), di.s && tr('skrip')].filter(Boolean).join(', '), baru = di.d && ada ? gantiLama(ada.huraian, f) : '';
  const li = buat('li', {}, buat('div', { className: 'be-video' }, buat('span', { className: 'g-gambar' }, img), buat('span', {}, buat('b', {}, x.tajuk), buat('small', {}, tempat ? tr('Dijumpai dalam {0}', tempat) : tr('Awak tambah sendiri')))),
    baru.length > 5000 && buat('p', { className: 'salah' }, tr('Description baharu melebihi had YouTube, 5000 huruf.')),
    buat('div', { className: 'be-aksi' }, di.d && ada && b(tr('Salin description'), () => baru), di.t && ada && b(tr('Salin tajuk'), () => gantiLama(ada.tajuk, f)), !di.d && !di.t && b(tr('Salin komen'), () => tr('Kemas kini: {0} dalam video ini kini {1}.', f.lama, f.baharu)),
      buat('a', { className: 'pautan', href: di.d || di.t ? `https://studio.youtube.com/video/${v}/edit` : `https://www.youtube.com/watch?v=${v}`, target: '_blank', rel: 'noopener noreferrer' }, di.d || di.t ? tr('Buka Studio') : tr('Buka video')),
      buat('button', { type: 'button', className: 'be-siap', ariaLabel: tr('Tanda siap: {0}', x.tajuk), innerHTML: SIAP, onclick: () => { tulis(id, (y) => ({ ...y, siap: { ...y.siap, [v]: 1 } })); } })));
  li.dataset.id = v; return li;
}
let pernah = false;
function papar() {
  const s = aktif(), video = videoSaya(), semuaT = s.map(([id, f]) => [id, f, tinggal(id, f, video)]), n = new Set(semuaT.flatMap(([, , t]) => t.map(([v]) => v))).size, b = $('be-buka');
  $('be-bil').hidden = !n; $('be-bil').textContent = n > 99 ? '99+' : n || ''; b.ariaLabel = n ? tr('Betulkan video, {0} perlu dibetulkan', bilVideo(n)) : tr('Betulkan video'); if (!dialog.open) return;
  const f = kini && objek(KUNCI)[kini], satu = !!f && !f.padam, ada = !!kunciYouTube(), t = masaIsi || objek(SEMAK).t || 0; if (!satu) { kini = null; pilihVideo = false; }
  $('be-balik').hidden = !satu; $('be-kepala').textContent = pilihVideo ? tr('Tambah video') : tr('Betulkan video'); $('be-utama').hidden = satu; $('be-satu').hidden = !satu; $('be-sambung').hidden = ada; $('be-salah').textContent = ralat; $('be-salah').hidden = !ralat;
  $('be-bawah').hidden = !ada || !video.size; $('be-segar').classList.toggle('pusing', sedang); $('be-segar').disabled = sedang; $('be-masa').textContent = sedang ? tr('Membaca description') : t ? tr('Disemak {0}', jam(t)) : '';
  const letak = (e, fn) => (pernah ? susunLembut(e, fn) : fn());
  if (!satu) {
    const app = Object.values(objek('setempat-reward')).filter((x) => !x.padam && x.app && x.link), c = masaIsi ? linkLapuk(app, [...isi].filter(([k]) => video.has(k)).map(([k, x]) => [k, x.huraian])).filter((x) => !s.some(([, y]) => samaLama(y.lama, x.lama))).slice(0, 4) : [];
    $('be-kotakcadang').hidden = !c.length; $('be-cadang').replaceChildren(...c.map((x) => buat('button', { type: 'button', className: 'be-kad', onclick: () => mula(x.lama, x.baharu) }, buat('span', {}, buat('b', {}, tr('{0}: link lain dalam {1}', x.app, bilVideo(x.video.size))), buat('small', {}, x.lama.replace(/^https?:\/\//i, ''))))));
    letak($('be-senarai'), () => $('be-senarai').replaceChildren(...semuaT.map(([id, y, baki]) => { const d = Object.keys(y.siap || {}).length, e = buat('li', {}, buat('button', { type: 'button', className: 'be-kad', onclick: () => { kini = id; pernah = false; papar(); dialog.scrollTop = 0; masukSisi($('be-satu'), 1); } }, buat('span', {}, tukaran(y), buat('small', { className: baki.length ? '' : 'siap' }, baki.length ? tr('{0} perlu dibetulkan', bilVideo(baki.length)) : sedang || (!t && ada) ? tr('Sedang dicari') : d || y.jumpa ? tr('Semua dah dibetulkan') : tr('Tiada video yang guna ini'))))); e.dataset.id = id; return e; })));
  } else {
    const semua = jumpaan(kini, f, video), baki = [...semua].filter(([v]) => !f.siap?.[v]), siap = [...semua.keys()].filter((v) => f.siap?.[v]).length;
    $('be-tukaran').replaceChildren(tukaran(f)); $('be-tukaran').hidden = $('be-isi').hidden = $('be-kakisatu').hidden = pilihVideo; $('be-pilih').hidden = !pilihVideo;
    $('be-nota').textContent = baki.length ? tr('Salin, buka, tampal, kemudian tekan tanda siap.') : sedang ? '' : siap || f.jumpa ? tr('Semua dah dibetulkan') : tr('Tiada video yang guna ini. Jika disebut dalam video sahaja, tambah video itu sendiri.'); $('be-nota').hidden = pilihVideo;
    if (!pilihVideo) letak($('be-isi'), () => $('be-isi').replaceChildren(...baki.sort((x, y) => (video.get(y[0]).tarikh).localeCompare(video.get(x[0]).tarikh)).map(([v, di]) => kadVideo(kini, f, v, di, video.get(v)))));
    else { const q = cari.trim().toLowerCase(); $('be-video').replaceChildren(...[...video].filter(([v, x]) => !semua.has(v) && x.tajuk.toLowerCase().includes(q)).sort((x, y) => y[1].tarikh.localeCompare(x[1].tarikh)).slice(0, 40).map(([v, x]) => buat('li', {}, buat('button', { type: 'button', className: 'be-kad', onclick: () => { pilihVideo = false; pernah = false; tulis(kini, (y) => ({ ...y, jumpa: 1, tambah: [...new Set([...(y.tambah || []), v])] })); } }, buat('span', {}, x.tajuk))))); }
  } pernah = true;
}
/** Simpan satu pembetulan dan terus buka senarai videonya. */
function mula(lama, baharu) {
  const ada = aktif().find(([, f]) => samaLama(f.lama, lama)), id = ada?.[0] || idBaharu(); kini = id; pernah = false; if (!tulis(id, (x) => ({ dibuat: Date.now(), tambah: [], siap: {}, ...x, lama, baharu }))) { kini = null; return; } $('be-lama').value = $('be-baharu').value = ''; dialog.scrollTop = 0; masukSisi($('be-satu'), 1); semak();
}
const salahBorang = (t, k) => { ralat = t; papar(); if (k) $(k).focus(); };
$('be-borang').onsubmit = (e) => {
  e.preventDefault(); ralat = ''; const a = $('be-lama').value.trim(), z = $('be-baharu').value.trim(); if (!a) return salahBorang(tr('Tulis yang lama dahulu.'), 'be-lama'); if (!z) return salahBorang(tr('Tulis yang baharu dahulu.'), 'be-baharu');
  if (a.length < 3) return salahBorang(tr('Tulis sekurang-kurangnya 3 huruf supaya carian tepat.'), 'be-lama'); if (samaLama(a, z)) return salahBorang(tr('Yang lama dan baharu masih sama.'), 'be-baharu'); document.activeElement?.blur(); return mula(a, z);
};
for (const k of ['be-lama', 'be-baharu']) $(k).oninput = () => { if (ralat) { ralat = ''; $('be-salah').hidden = true; } };
$('be-buka').onclick = () => { kini = null; pilihVideo = false; pernah = false; ralat = ''; bukaBorang(dialog); papar(); semak(); };
$('be-balik').onclick = () => { if (pilihVideo) pilihVideo = false; else kini = null; pernah = false; papar(); masukSisi($(kini ? 'be-satu' : 'be-utama'), -1); };
$('be-tambah').onclick = () => { pilihVideo = true; cari = $('be-cari').value = ''; papar(); }; $('be-cari').oninput = () => { cari = $('be-cari').value; papar(); };
$('be-padam').onclick = () => { const id = kini, f = objek(KUNCI)[id]; kini = null; pernah = false; buang(id); dialog.close(); undur(tr('{0} dipadam.', f.lama.replace(/^https?:\/\//i, '').slice(0, 40)), () => tulis(id, () => f)); };
$('be-segar').onclick = () => semak(true); $('be-tutup').onclick = () => dialog.close(); $('be-sambung').onclick = () => { dialog.close(); bukaYouTube(); }; dialog.onclick = (e) => { if (e.target === dialog) dialog.close(); };
for (const n of ['setempat-jadual', 'setempat-youtube']) addEventListener(n, papar); document.addEventListener('visibilitychange', () => { if (!document.hidden && dialog.open && masaIsi && Date.now() - masaIsi > 2e4) semak(true); }); // kembali dari YouTube: yang sudah ditukar hilang sendiri
/** Dipanggil bila Trend dibuka: disemak sekali sehari jika ada pembetulan. */
export function segarBetul() { papar(); if (aktif().length && Date.now() - (objek(SEMAK).t || 0) > SEHARI) semak(); }
export const sediaBetul = (x) => { undur = x.undur; }, tutupBetul = () => { if (dialog.open) dialog.close(); };
