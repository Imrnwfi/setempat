// Berita: tajuk berita terkini tentang app dan website dalam video pengguna. Dicari melalui penghubung Cloudflare; hanya nama app dihantar. App ini memaparkan tajuk, sumber dan tarikh sahaja, dan berita penuh dibuka di laman asalnya.
import { bahasa, t as tr } from './bahasa.js';
import { $, bukaBorang } from './util.js';
import { masukSisi, tenang } from './gerakan.js';
import { adaPenghubung, cariBerita, terjemahTajuk, IKONSAH } from './carian.js';
import { jubin, pecah } from './trend.js';
import { ideaBaharu } from './jadual.js';

// DATA (device ini): { t, s: [{ u, j: tajuk asal, b: tajuk Melayu, a: app, p: sumber, m: masa }] }. ATUR (diselaraskan): app -> { mati, cari, m }. LIHAT: masa berita paling baharu yang sudah dilihat.
const DATA = 'setempat-berita', ATUR = 'setempat-berita-atur', LIHAT = 'setempat-berita-lihat', SELA = 6 * 36e5, UMUR = 30 * 864e5, HAD = 24, seksyen = $('berita'), dialog = $('br-dialog');
const objek = (k) => { try { const d = JSON.parse(localStorage.getItem(k)); return d && typeof d === 'object' && !Array.isArray(d) ? d : {}; } catch { return {}; } };
const simpan = (k, x) => { try { localStorage.setItem(k, typeof x === 'string' ? x : JSON.stringify(x)); return true; } catch { return false; } };
const buat = (n, sifat = {}, ...anak) => { const e = Object.assign(document.createElement(n), sifat); e.append(...anak.filter((x) => x || x === 0)); return e; };

/* ---------- App yang diikuti ---------- */
/** App daripada Trend dan Referral. Yang paling kerap dan paling baharu dalam video didahulukan. */
export function senaraiApp(trend, reward, atur = {}, kini = Date.now()) {
  const m = new Map(), tambah = (nama, nilai) => { const k = nama.toLowerCase(); if (nama.length < 2 || /^(lain|lain-lain|tiada|other)$/i.test(nama)) return; const x = m.get(k) || { k, nama, nilai: 0 }; x.nilai += nilai; m.set(k, x); };
  for (const [id, x] of Object.entries(trend)) if (!x.padam && id) for (const a of pecah(x.app)) { const hari = x.tarikh ? (kini - new Date(`${x.tarikh}T12:00`)) / 864e5 : 365; tambah(a, 1 + 5 / (1 + Math.max(0, hari) / 30)); }
  for (const x of Object.values(reward)) if (!x.padam && x.app) tambah(String(x.app).trim(), 4);
  return [...m.values()].sort((a, b) => b.nilai - a.nilai || a.nama.localeCompare(b.nama)).map((x) => ({ ...x, mati: !!atur[x.k]?.mati, cari: atur[x.k]?.cari || '' }));
}
const rapat = (t) => t.toLowerCase().normalize('NFKD').replace(/[^\p{L}\p{N}]+/gu, '');
/** Tajuk mesti menyebut app itu. Enjin berita turut memulangkan artikel yang hanya menyebutnya sekali di dalam, dan itu selalunya tak berkaitan. */
export function kenaApp(tajuk, app) {
  const sebut = (n) => { const r = rapat(n); if (!r) return false; const p = tajuk.toLowerCase().normalize('NFKD').split(/[^\p{L}\p{N}]+/u).filter(Boolean); for (let i = 0; i < p.length; i++) { let g = ''; for (let j = i; j < p.length && g.length < r.length; j++) { g += p[j]; if (g === r) return true; } } return false; }; // padanan perkataan penuh: 'Versa' tak sepadan dengan 'Versailles', tetapi "Touch 'n Go" sepadan dengan "Touch n Go"
  return app.cari ? app.cari.split(/\s+(?:atau|or)\s+|,/i).some((x) => x.trim().split(/\s+/).every(sebut)) : sebut(app.nama);
}
const apps = () => senaraiApp(objek('setempat-trend'), objek('setempat-reward'), objek(ATUR));
/** Gabungkan hasil semua app: satu berita sekali sahaja, terbaru dahulu. */
export function gabung(hasil, kini = Date.now()) {
  const ada = new Map(); for (const { app, s } of hasil) for (const x of s) {
    if (!(x.masa > kini - UMUR) || x.masa > kini + 36e5 || !/^https:\/\//.test(x.url) || !kenaApp(x.tajuk, app)) continue; const k = rapat(x.tajuk).slice(0, 70), y = ada.get(k);
    if (!y) ada.set(k, { u: x.url, j: x.tajuk, a: [app.nama], p: x.sumber, m: x.masa }); else if (!y.a.includes(app.nama)) y.a.push(app.nama);
  } return [...ada.values()].sort((a, b) => b.m - a.m).slice(0, 150);
}

/* ---------- Ambil ---------- */
let sedang = false, ralat = '', pilih = '', terakhirLihat = 0, pernah = false;
const SEBAB = { lama: () => tr('Worker Cloudflare awak belum dikemas kini. Tunggu beberapa minit, kemudian cuba lagi.'), kunci: () => tr('Kata laluan tak sama dengan yang diisi di Cloudflare.'), luar: () => tr('Tiada internet. Cuba lagi nanti.'), berita: () => tr('Sumber berita tak menjawab. Cuba lagi sebentar.') };
async function ambil(paksa) {
  const a = apps().filter((x) => !x.mati).slice(0, HAD), d = objek(DATA); if (sedang || !adaPenghubung() || !a.length || (!paksa && Date.now() - (d.t || 0) < SELA)) return; if (!navigator.onLine) { if (paksa) { ralat = SEBAB.luar(); papar(); } return; }
  sedang = true; ralat = ''; papar();
  try {
    const hasil = [], gagal = []; let e0 = null; for (let i = 0; i < a.length; i += 6) { const b = a.slice(i, i + 6); try { const r = await cariBerita(b.map((x) => x.cari || x.nama)); b.forEach((app, n) => (r[n] ? hasil.push({ app, s: r[n] }) : gagal.push(app.nama))); } catch (e) { e0 = e; if (e.message !== 'berita') throw e; gagal.push(...b.map((x) => x.nama)); } }
    if (!hasil.length) throw e0 || new Error('berita'); const baharu = gabung(hasil), g = new Set(gagal), sah = new Set(a.map((x) => x.nama)), lama = (d.s || []).filter((x) => x.m > Date.now() - UMUR && x.a.some((n) => g.has(n) && sah.has(n)) && !baharu.some((y) => (y.u === x.u || rapat(y.j) === rapat(x.j)) && (y.a = [...new Set([...y.a, ...x.a.filter((n) => sah.has(n))])]))); // app yang gagal dicari mengekalkan berita lamanya
    const siap = new Map((d.s || []).filter((x) => x.b).map((x) => [x.j, x.b])); for (const x of baharu) if (siap.has(x.j)) x.b = siap.get(x.j);
    simpan(DATA, { t: Date.now(), s: [...baharu, ...lama].sort((x, y) => y.m - x.m) });
  } catch (e) { console.warn('berita', String(e?.message || e)); ralat = (SEBAB[e?.message] || (() => tr('Tak menjadi. Cuba lagi.')))(); }
  sedang = false; papar(); melayukan();
}
/* ---------- Terjemah ---------- */
const MELAYU = /(^|\s)(dan|yang|untuk|dengan|dalam|pada|kepada|akan|tidak|tak|boleh|ini|itu|dari|daripada|di|ke|bagi|oleh|lebih|baharu|baru|anda|rakyat|bawah|selepas|mulai|kini|jadi|lagi|cara|kerana|sebagai)(?=[\s,.:;!?]|$)/i, INGGERIS = /(^|\s)(the|of|to|and|in|for|with|on|is|are|as|by|at|from|your|how|what|its|after|new|will)(?=[\s,.:;!?]|$)/i;
export const sudahMelayu = (t) => MELAYU.test(t) && !INGGERIS.test(t);
let menterjemah = false, rehat = 0, had = false;
/** Tajuk yang dipaparkan sahaja, 15 sekali. Tajuk asal kekal jika nama app hilang dalam terjemahan atau AI tak dapat digunakan. */
async function melayukan() {
  if (menterjemah || sedang || bahasa === 'en' || !adaPenghubung() || !navigator.onLine || Date.now() < rehat) return; menterjemah = true;
  const tulis = (m) => { const d = objek(DATA); for (const x of d.s || []) if (!x.b && m.has(x.j)) x.b = m.get(x.j); simpan(DATA, d); };
  try {
    const perlu = new Set(), ikut = apps(), hidup = new Set(ikut.filter((x) => !x.mati).map((x) => x.nama)), semua = (objek(DATA).s || []).filter((x) => !x.b && x.a.some((n) => hidup.has(n))).slice(0, 80), m0 = new Map(); for (const x of semua) if (sudahMelayu(x.j)) m0.set(x.j, x.j); else perlu.add(x); if (m0.size) tulis(m0);
    const s = [...perlu]; for (let i = 0; i < s.length; i += 15) { const b = s.slice(i, i + 15), r = await terjemahTajuk(b.map((x) => x.j)), m = new Map(); b.forEach((x, n) => { const t = typeof r[n] === 'string' ? r[n].trim().slice(0, 300) : ''; m.set(x.j, t && x.a.every((a) => { const y = ikut.find((z) => z.nama === a); return !y || !kenaApp(x.j, { nama: y.nama }) || kenaApp(t, { nama: y.nama }); }) ? t : x.j); }); tulis(m); had = false; papar(); }
  } catch (e) { console.warn('terjemah', String(e?.message || e)); had = e?.message === 'kuota'; rehat = Date.now() + (had ? 60 : 5) * 6e4; papar(); }
  menterjemah = false;
}
const judul = (x) => (bahasa !== 'en' && x.b) || x.j;

/* ---------- Paparan ---------- */
const lepas = (t) => { const n = Date.now() - t, j = Math.floor(n / 36e5); return j < 1 ? tr('baru tadi') : j < 24 ? tr('{0} jam lepas', j) : j < 48 ? tr('semalam') : tr('{0} hari lepas', Math.floor(j / 24)); };
const hariKe = (t) => Math.round((new Date().setHours(12, 0, 0, 0) - new Date(t).setHours(12, 0, 0, 0)) / 864e5);
const WARNA = ['#2F6BFF', '#D6386C', '#0E8F6B', '#7C4DEB', '#C2640F', '#0B84A6', '#B2348D', '#5F7A14', '#C53A32', '#4A5FD0']; // cukup gelap untuk teks putih
let petaW = new Map(); const warnaApp = (nama) => petaW.get(nama) || WARNA[0], warnakan = (a) => { petaW = new Map(a.map((x) => x.nama).sort((x, y) => x.localeCompare(y)).map((n, i) => [n, WARNA[i % WARNA.length]])); };
const ikonApp = (nama) => { const r = Object.values(objek('setempat-reward')).find((x) => !x.padam && x.ikon && x.app?.toLowerCase() === nama.toLowerCase()); const e = jubin(nama, r && IKONSAH.test(r.ikon) ? r.ikon : ''); e.style.setProperty('--wa', warnaApp(nama)); return e; };
const NOTA = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9.2 17.2V15.6A6 6 0 1 1 14.8 15.6V17.2ZM9.8 20.4H14.2"/></svg>';
const idea = (x) => ideaBaharu({ tajuk: x.a[0] + ': ', nota: `${tr('Berita')}: ${judul(x)}\n${judul(x) === x.j ? '' : `${tr('Tajuk asal')}: ${x.j}\n`}${[x.p, new Date(x.m).toLocaleDateString(bahasa === 'en' ? 'en-GB' : 'ms-MY')].filter(Boolean).join(', ')}\n${x.u}`.slice(0, 1900) });
const baharukah = (x) => x.m > terakhirLihat && x.m > Date.now() - 3 * 864e5, titik = (x) => baharukah(x) && buat('em', {}, tr('Baharu'));
const butangIdea = (x) => buat('button', { type: 'button', ariaLabel: tr('Jadikan idea: {0}', judul(x)), innerHTML: NOTA, onclick: () => idea(x) });
const masaB = (x) => buat('time', { dateTime: new Date(x.m).toISOString() }, lepas(x.m)), pautan = (x, ...isi) => buat('a', { href: x.u, target: '_blank', rel: 'noopener noreferrer' }, ...isi);
const kad = (x) => buat('li', {}, pautan(x, ikonApp(x.a.includes(pilih) ? pilih : x.a[0]), buat('span', {}, buat('b', {}, judul(x)), buat('small', {}, titik(x), buat('span', {}, x.p && `${x.p}, `, masaB(x))))), butangIdea(x));
/** Tiga berita terbaru sebagai kad berwarna yang boleh dileret. */
function sorotan(s) {
  return buat('ul', { id: 'br-sorot', ariaLabel: tr('Terbaru') }, ...s.map((x) => { const k = buat('li', {}, pautan(x, buat('span', {}, ikonApp(x.a[0]), buat('strong', {}, x.a.join(', '))), buat('b', {}, judul(x)), buat('small', {}, titik(x), buat('span', {}, x.p && `${x.p}, `, masaB(x)))), butangIdea(x)); k.style.setProperty('--wa', warnaApp(x.a[0])); return k; }));
}
const baharuBil = () => { const l = Number(localStorage.getItem(LIHAT)) || 0, mati = new Set(apps().filter((x) => x.mati).map((x) => x.nama)); return (objek(DATA).s || []).filter((x) => x.m > l && x.m > Date.now() - 3 * 864e5 && x.a.some((n) => !mati.has(n))).length; };
function lencana() { const n = adaPenghubung() ? baharuBil() : 0, b = $('u-berita'); b.hidden = !n; b.textContent = n > 99 ? '99+' : n || ''; }
function papar() {
  lencana(); if (seksyen.hidden) return; const a = apps(), hidup = a.filter((x) => !x.mati), ada = adaPenghubung(), d = objek(DATA), namaHidup = new Set(hidup.map((x) => x.nama)), s = (Array.isArray(d.s) ? d.s : []).filter((x) => x.a.some((n) => namaHidup.has(n)) && x.m > Date.now() - UMUR);
  const bil = new Map(); for (const x of s) for (const n of x.a) if (namaHidup.has(n)) bil.set(n, (bil.get(n) || 0) + 1); if (pilih && !bil.has(pilih)) pilih = '';
  $('br-segar').hidden = $('br-atur').hidden = !ada || !a.length; $('br-segar').classList.toggle('pusing', sedang); $('br-segar').disabled = sedang; $('br-salah').textContent = ralat; $('br-salah').hidden = !ralat; $('br-sambung').hidden = ada;
  warnakan(a); const cip = (nama, teks) => { const b = buat('button', { type: 'button', onclick: () => { if (pilih === nama) return; pilih = nama; papar(); b.focus({ preventScroll: true }); masukSisi($('br-senarai'), 1); } }, nama && ikonApp(nama), buat('span', {}, teks)); if (nama) b.ariaLabel = teks; b.ariaPressed = String(pilih === nama); b.dataset.n = nama; return b; }, baris = $('br-app'), x0 = baris.scrollLeft;
  baris.hidden = bil.size < 2; baris.replaceChildren(cip('', tr('Semua')), ...[...bil].sort((x, y) => y[1] - x[1]).map(([n, k]) => cip(n, `${n} ${k}`))); baris.scrollLeft = x0; baris.querySelector('[aria-pressed=true]')?.scrollIntoView({ block: 'nearest', inline: 'nearest' });
  const isi = [], senarai = buat('ul', { className: 'br-baris' }), nampak = s.filter((x) => !pilih || x.a.includes(pilih)); const atas = nampak.length > 4 ? 3 : 0; if (atas) isi.push(sorotan(nampak.slice(0, atas))); for (const x of nampak.slice(atas, 80)) { senarai.append(kad(x)); } if (senarai.childElementCount) isi.push(senarai);
  const teks = !ada ? tr('Berita dicari melalui Cloudflare awak. Sambung dahulu untuk guna fungsi ini.') : !a.length ? tr('Belum ada app. Isi nama app pada video dalam Trend, kemudian berita tentangnya keluar di sini.') : !hidup.length ? tr('Semua app ditutup. Tekan ikon tapis untuk hidupkan.') : !nampak.length && !sedang && d.t ? tr('Tiada berita dalam 30 hari ini tentang app awak.') : '';
  $('br-kosong').textContent = teks; $('br-kosong').hidden = !teks; if (sedang && !nampak.length) isi.push(buat('ul', {}, ...[1, 2, 3, 4].map(() => buat('li', { className: 'br-rangka' }, buat('span', { className: 'kilau' }), buat('span', { className: 'kilau' })))));
  $('br-senarai').replaceChildren(...isi); const w = new Date(d.t || 0); $('br-nota').textContent = d.t && ada ? `${tr('Disemak {0}', `${hariKe(d.t) ? `${w.toLocaleDateString(bahasa === 'en' ? 'en-GB' : 'ms-MY', { day: 'numeric', month: 'short' })}, ` : ''}${String(w.getHours()).padStart(2, '0')}:${String(w.getMinutes()).padStart(2, '0')}`)}. ${tr('Semak sumber asal sebelum guna dalam video.')}${s.some((x) => judul(x) !== x.j) ? ` ${tr('Tajuk diterjemah oleh AI.')}` : ''}${had ? ` ${tr('Had AI percuma hari ini dah habis, jadi sebahagian tajuk belum diterjemah.')}` : ''}` : '';
}
/* ---------- Pilih app ---------- */
function tulisAtur(k, x) { const d = objek(ATUR); d[k] = { ...d[k], ...x, m: Math.max(Date.now(), (d[k]?.m || 0) + 1) }; simpan(ATUR, d); dispatchEvent(new Event('setempat-ubah')); papar(); }
let berubah = false;
function paparAtur() {
  $('br-senaraiapp').replaceChildren(...apps().map((x, i) => {
    const s = buat('input', { type: 'checkbox', checked: !x.mati, ariaLabel: x.nama, onchange: () => { berubah = true; tulisAtur(x.k, { mati: s.checked ? 0 : 1 }); tukar.disabled = !s.checked; kotak.hidden = !s.checked || !kotak.value; tukar.ariaExpanded = String(!kotak.hidden); } }); s.setAttribute('role', 'switch');
    const kotak = buat('input', { type: 'text', value: x.cari, maxLength: 60, placeholder: tr('Cari: {0}', x.nama), hidden: !!x.mati || !x.cari, ariaLabel: tr('Perkataan carian untuk {0}', x.nama), autocomplete: 'off', onchange: () => { berubah = true; tulisAtur(x.k, { cari: kotak.value.trim().replace(/["\s]+/g, ' ').trim() }); } });
    const tukar = buat('button', { type: 'button', disabled: !!x.mati, ariaLabel: tr('Tukar carian {0}', x.nama), innerHTML: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M10.5 17a6.5 6.5 0 1 0 0-13 6.5 6.5 0 0 0 0 13ZM15.3 15.3 20 20"/></svg>', onclick: () => { kotak.hidden = !kotak.hidden; tukar.ariaExpanded = String(!kotak.hidden); if (!kotak.hidden) kotak.focus(); } }); tukar.ariaExpanded = String(!kotak.hidden);
    return buat('li', { className: i >= HAD ? 'lebih' : '' }, buat('div', {}, buat('label', { className: 'e-suis' }, buat('span', {}, buat('b', {}, x.nama)), s), tukar), kotak);
  }));
}
$('br-atur').onclick = () => { berubah = false; bukaBorang(dialog); paparAtur(); }; $('br-tutup').onclick = () => dialog.close(); dialog.onclick = (e) => { if (e.target === dialog) dialog.close(); }; dialog.onclose = () => { if (berubah) { berubah = false; ambil(true); } };
$('br-segar').onclick = () => ambil(true);
for (const n of ['setempat-jadual', 'setempat-ubah']) addEventListener(n, lencana);
/** Dipanggil oleh js/app.js setiap kali skrin bertukar. */
export function modBerita(buka) {
  if (!buka) { if (pernah) { pernah = false; const m = (objek(DATA).s || [])[0]?.m; if (m > (Number(localStorage.getItem(LIHAT)) || 0)) simpan(LIHAT, String(m)); } if (dialog.open) dialog.close(); lencana(); return; }
  if (!pernah) { pernah = true; pilih = ''; ralat = ''; terakhirLihat = Number(localStorage.getItem(LIHAT)) || 0; } papar(); ambil(); melayukan();
}
setTimeout(() => { if (!document.hidden) ambil(); }, 6000); // semakan senyap sekali setiap 6 jam, untuk nombor di skrin utama
