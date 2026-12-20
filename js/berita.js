// Berita: tajuk berita terkini tentang app dan website dalam video pengguna. Dicari melalui penghubung Cloudflare; hanya nama app dihantar. App ini memaparkan tajuk, sumber dan tarikh sahaja, dan berita penuh dibuka di laman asalnya.
import { bahasa, t as tr } from './bahasa.js';
import { $, bukaBorang } from './util.js';
import { masukSisi, tenang } from './gerakan.js';
import { adaPenghubung, cariBerita, terjemahTajuk, cariVersi, ideaBerita, IKONSAH } from './carian.js';
import { jubin, pecah, ringkas } from './trend.js';
import { ideaBaharu } from './jadual.js';

// DATA (device ini): { t, s: [{ u, j: tajuk asal, b: tajuk Melayu, a: app, p: sumber, m: masa, z: 1 jika nota versi app }], tk: masa semakan versi, i: { tajuk: cadangan video } }. ATUR (diselaraskan): app -> { mati, cari, m }. LIHAT: masa berita paling baharu yang sudah dilihat.
const DATA = 'setempat-berita', ATUR = 'setempat-berita-atur', LIHAT = 'setempat-berita-lihat', SELA = 6 * 36e5, UMUR = 30 * 864e5, HAD = 24, seksyen = $('berita'), dialog = $('br-dialog'), lagi = $('br-lagi');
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

/* ---------- Jenis dan berita sama ---------- */
const JENIS = [
  ['amaran', 'Amaran', /\b(scams?|scammers?|fraud\w*|fake|phishing|hack\w*|breach\w*|leak(s|ed)?|warn(s|ed|ing)?|stolen|unlicen[cs]ed|penipuan|penipu|palsu|amaran|godam|digodam|bocor|dibocor\w*|curi|dicuri|tanpa lesen)\b/i],
  ['gangguan', 'Gangguan', /\b(outages?|downtime|(goes|went|is|are|was|apps?|sites?|services?|systems?|still) down|disrupt\w*|maintenance|glitch\w*|suspend(s|ed)?|halt(s|ed)?|gangguan|tergendala|terganggu|penyelenggaraan|digantung|ditangguh\w*)\b/i],
  ['ganjaran', 'Ganjaran', /\b(rewards?|cashbacks?|bonus(es)?|promo(s|tions?)?|vouchers?|rebates?|giveaways?|referrals?|campaigns?|free gifts?|ganjaran|pulangan tunai|promosi|baucar|baucer|rebat|hadiah|kempen|cabutan)\b/i],
  ['yuran', 'Yuran', /\b(fees?|charges?|costs?|pric(e|es|ing)|yuran|caj|fi|kos|bayaran tambahan|percuma)\b/i],
  ['kadar', 'Kadar', /\b(rates?|interest|yields?|dividends?|returns?(?! to\b)|kadar|faedah|dividen|pulangan)\b/i],
  ['ciri', 'Ciri', /\b(launch\w*|introduc\w*|unveil\w*|features?|roll(s|ed)? out|rollout|upgrade[ds]?|adds?|now supports?|limits?|partners?|lancar\w*|dilancar\w*|pelancaran|memperkenal\w*|perkenal\w*|ciri|tambah|kemas kini|naik taraf|kini boleh|had(?= (baharu|harian|pemindahan|transaksi|pengeluaran|simpanan|perbelanjaan|kepada))|kerjasama)\b/i],
];
export const jenisBerita = (x) => (x.z ? 'versi' : JENIS.find(([, , r]) => r.test(`${x.j} ${x.b || ''}`))?.[0] || '');
const namaJenis = (j) => tr(j === 'versi' ? 'Kemas kini' : JENIS.find(([k]) => k === j)[1]);
const BIASA = new Set('yang dan untuk dengan dalam pada kepada akan ini itu dari daripada bagi oleh lebih anda selepas mulai kini jadi lagi telah sudah the and for with from your its after new will has have are was that this into over says said'.split(' '));
/** Cerita yang sama daripada beberapa laman dijadikan satu. s mesti terbaru dahulu; ahli pertama menjadi wakil. Padanan dibuat dengan wakil sahaja supaya cerita berlainan tak bersambung. */
export function kumpulSama(s, teks = (x) => x.b || x.j) {
  const hasil = []; for (const x of s) {
    const namaApp = new Set(x.a.flatMap((a) => a.toLowerCase().split(/[^\p{L}\p{N}]+/u))), w = new Set(teks(x).toLowerCase().replace(/(\d)[,.](?=\d)/g, '$1').split(/[^\p{L}\p{N}]+/u).filter((k) => (k.length > 2 || /\d/.test(k)) && !BIASA.has(k) && !namaApp.has(k))), n = [...w].filter((k) => /\d/.test(k));
    const y = !x.z && hasil.find((h) => { if (h.x.z || Math.abs(h.x.m - x.m) > 4 * 864e5 || !x.a.some((a) => h.x.a.includes(a))) return false; if (n.length && h.n.length && !n.some((k) => h.w.has(k))) return false; let sama = 0; for (const k of w) if (h.w.has(k)) sama++; return sama >= 3 && sama / Math.min(w.size, h.w.size) >= 0.6; });
    if (y) { y.x.g.push(x); for (const a of x.a) if (!y.x.a.includes(a)) y.x.a.push(a); } else hasil.push({ x: { ...x, a: [...x.a], g: [x] }, w, n });
  } return hasil.map((h) => ({ ...h.x, jenis: jenisBerita(h.x) || h.x.g.map(jenisBerita).find(Boolean) || '' }));
}
/** Nota versi tanpa ayat kosong seperti "bug fixes and improvements". '' jika tiada apa yang baharu untuk pengguna. */
export function notaVersi(t) {
  const KOSONG = /\b(bug|bugs|fix(es|ed)?|perform\w*|stability|improve\w*|enhance\w*|optimi[sz]\w*|pepijat|pembaikan|prestasi|penambahbaikan|minor|various|general|thank\w*|terima kasih|rate us|feedback|love hearing|regularly|update[ds]? the app|latest version|contact us|we('re| are) (always|constantly))\b/i;
  return String(t || '').split(/\n+|(?<=[.!?])\s+/).map((b) => b.replace(/^\s*(?:[^\p{L}\p{N}"'“(]+|\d{1,2}[.)]\s+)+/u, '').replace(/\s+/g, ' ').trim()).filter((b) => b.length > 14 && !/[:：]$/.test(b) && !KOSONG.test(b) && !/https?:|www\./i.test(b)).map((b) => (/[.!?]$/.test(b) ? b : `${b}.`)).join(' ').replace(/^(.{0,160})(\s.*)?$/s, (semua, a, b) => (b && semua.length > 160 ? `${a}…` : semua));
}
const videoTerkesan = (x) => { const v = objek('setempat-trend-views'), h = new Date(x.m), hari = `${h.getFullYear()}-${String(h.getMonth() + 1).padStart(2, '0')}-${String(h.getDate()).padStart(2, '0')}`, a = new Set(x.a.map((n) => n.toLowerCase())); return !['amaran', 'yuran', 'kadar', 'ganjaran', 'ciri'].includes(x.jenis) ? [] : Object.entries(objek('setempat-trend')).filter(([id, y]) => id && !y.padam && y.url && (!y.tarikh || y.tarikh <= hari) && pecah(y.app).some((n) => a.has(n.toLowerCase()))).map(([id, y]) => ({ ...y, v: v[id.slice(3)]?.v })).sort((p, q) => (q.v || 0) - (p.v || 0)); };

/* ---------- Ambil ---------- */
let sedang = false, ralat = '', pilih = '', terakhirLihat = 0, pernah = false;
const SEBAB = { lama: () => tr('Worker Cloudflare awak belum dikemas kini. Tunggu beberapa minit, kemudian cuba lagi.'), kunci: () => tr('Kata laluan tak sama dengan yang diisi di Cloudflare.'), luar: () => tr('Tiada internet. Cuba lagi nanti.'), berita: () => tr('Sumber berita tak menjawab. Cuba lagi sebentar.') };
async function ambil(paksa) {
  const a = apps().filter((x) => !x.mati).slice(0, HAD), d = objek(DATA); if (sedang || !adaPenghubung() || !a.length || (!paksa && Date.now() - (d.t || 0) < SELA)) return; if (!navigator.onLine) { if (paksa) { ralat = SEBAB.luar(); papar(); } return; }
  sedang = true; ralat = ''; papar();
  try {
    const hasil = [], gagal = []; let e0 = null; for (let i = 0; i < a.length; i += 6) { const b = a.slice(i, i + 6); try { const r = await cariBerita(b.map((x) => x.cari || x.nama)); b.forEach((app, n) => (r[n] ? hasil.push({ app, s: r[n] }) : gagal.push(app.nama))); } catch (e) { e0 = e; if (e.message !== 'berita') throw e; gagal.push(...b.map((x) => x.nama)); } }
    if (!hasil.length) throw e0 || new Error('berita'); const baharu = gabung(hasil), g = new Set(gagal), sah = new Set(a.map((x) => x.nama)), lama = (d.s || []).filter((x) => !x.z && x.m > Date.now() - UMUR && x.a.some((n) => g.has(n) && sah.has(n)) && !baharu.some((y) => (y.u === x.u || rapat(y.j) === rapat(x.j)) && (y.a = [...new Set([...y.a, ...x.a.filter((n) => sah.has(n))])]))); // app yang gagal dicari mengekalkan berita lamanya
    const siap = new Map((d.s || []).filter((x) => x.b).map((x) => [x.j, x.b])); for (const x of baharu) if (siap.has(x.j)) x.b = siap.get(x.j);
    const versi = await ambilVersi(a, d, paksa); for (const x of versi.s) if (siap.has(x.j)) x.b = siap.get(x.j); const semua = [...baharu, ...lama, ...versi.s].sort((x, y) => y.m - x.m), tajuk = new Set(semua.map((x) => x.j));
    simpan(DATA, { t: Date.now(), tk: versi.t, s: semua, i: Object.fromEntries(Object.entries(objek(DATA).i || {}).filter(([k]) => tajuk.has(k))) });
  } catch (e) { console.warn('berita', String(e?.message || e)); ralat = (SEBAB[e?.message] || (() => tr('Tak menjadi. Cuba lagi.')))(); }
  sedang = false; papar(); melayukan();
}
/** Nota versi app, sekali setiap 12 jam. Kegagalan di sini tak menjejaskan berita. */
async function ambilVersi(a, d, paksa) {
  const sah = new Set(a.map((x) => x.nama)), ada = new Map((d.s || []).filter((x) => x.z && sah.has(x.a[0]) && x.m > Date.now() - UMUR).map((x) => [x.a[0], x])); if (!paksa && Date.now() - (d.tk || 0) < 2 * SELA) return { t: d.tk, s: [...ada.values()] };
  try { for (let i = 0; i < a.length; i += 6) { const b = a.slice(i, i + 6), r = await cariVersi(b.map((x) => x.nama)); b.forEach((app, n) => { const x = r[n]; if (x === null || x === undefined) return; ada.delete(app.nama); const nota = x && x.masa > Date.now() - UMUR && x.masa < Date.now() + 36e5 && /^https:\/\/apps\.apple\.com\//.test(x.url) ? notaVersi(x.nota) : ''; if (nota) ada.set(app.nama, { u: x.url, j: `${app.nama} ${x.versi}: ${nota}`, a: [app.nama], p: 'App Store', m: x.masa, z: 1 }); }); } return { t: Date.now(), s: [...ada.values()] }; } catch (e) { console.warn('versi', String(e?.message || e)); return { t: d.tk, s: [...ada.values()] }; }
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
const lepas = (t) => { const n = Date.now() - t, j = Math.floor(n / 36e5); return j < 1 ? tr('baru tadi') : j < 24 ? tr('{0} jam', j) : j < 48 ? tr('semalam') : tr('{0} hari', Math.floor(j / 24)); };
const hariKe = (t) => Math.round((new Date().setHours(12, 0, 0, 0) - new Date(t).setHours(12, 0, 0, 0)) / 864e5);
const WARNA = ['#2F6BFF', '#D6386C', '#0E8F6B', '#7C4DEB', '#C2640F', '#0B84A6', '#B2348D', '#5F7A14', '#C53A32', '#4A5FD0']; // cukup gelap untuk teks putih
let petaW = new Map(); const warnaApp = (nama) => petaW.get(nama) || WARNA[0], warnakan = (a) => { petaW = new Map(a.map((x) => x.nama).sort((x, y) => x.localeCompare(y)).map((n, i) => [n, WARNA[i % WARNA.length]])); };
const ikonApp = (nama) => { const r = Object.values(objek('setempat-reward')).find((x) => !x.padam && x.ikon && x.app?.toLowerCase() === nama.toLowerCase()); const e = jubin(nama, r && IKONSAH.test(r.ikon) ? r.ikon : ''); e.style.setProperty('--wa', warnaApp(nama)); return e; };
const NOTA = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9.2 17.2V15.6A6 6 0 1 1 14.8 15.6V17.2ZM9.8 20.4H14.2"/></svg>';
const tarikhB = (t) => new Date(t).toLocaleDateString(bahasa === 'en' ? 'en-GB' : 'ms-MY');
const nota = (x) => `${tr('Berita')}: ${judul(x)}\n${judul(x) === x.j ? '' : `${tr('Tajuk asal')}: ${x.j}\n`}${[x.p, tarikhB(x.m)].filter(Boolean).join(', ')}\n${x.u}`;
const mula = (awal) => { lagi.close(); ideaBaharu(awal); };
const baharukah = (x) => x.m > terakhirLihat && x.m > Date.now() - 3 * 864e5, titik = (x) => baharukah(x) && buat('em', {}, tr('Baharu'));
const MENTOL = { type: 'button', innerHTML: NOTA }, butangIdea = (x) => buat('button', { ...MENTOL, className: 'br-mentol', ariaLabel: tr('Jadikan idea: {0}', judul(x)), onclick: () => bukaIdea(x) });
const pautan = (x, ...isi) => buat('a', { href: x.u, target: '_blank', rel: 'noopener noreferrer' }, ...isi);
/** Baris bawah tajuk: jenis, sumber atau bilangan sumber, masa, dan video yang terkesan. */
function butir(x, dalamKad) {
  const n = videoTerkesan(x), masa = buat('time', { dateTime: new Date(x.m).toISOString() }, lepas(x.m)), j = x.jenis && buat('i', {}, namaJenis(x.jenis)); if (j) j.dataset.j = x.jenis;
  return buat('small', {}, titik(x), !dalamKad && j, x.g.length > 1 ? buat('button', { type: 'button', onclick: () => bukaSumber(x) }, tr('{0} sumber', x.g.length)) : x.p && (dalamKad || !n.length) && buat('span', {}, x.p), masa, n.length > 0 && buat('button', { type: 'button', ariaLabel: tr('{0} video awak mungkin terkesan', n.length), onclick: () => bukaTerkesan(x, n) }, tr('{0} video', n.length)));
}
const kad = (x) => buat('li', {}, ikonApp(x.a.includes(pilih) ? pilih : x.a[0]), buat('div', {}, pautan(x, buat('b', {}, judul(x))), butir(x)), butangIdea(x));
/** Tiga berita terbaru sebagai kad berwarna yang boleh dileret. */
function sorotan(s) {
  return buat('ul', { id: 'br-sorot', ariaLabel: tr('Terbaru') }, ...s.map((x) => { const k = buat('li', {}, buat('span', {}, ikonApp(x.a[0]), buat('strong', {}, x.a.join(', ')), x.jenis && buat('i', {}, namaJenis(x.jenis))), pautan(x, buat('b', {}, judul(x))), butir(x, true), butangIdea(x)); k.style.setProperty('--wa', warnaApp(x.a[0])); return k; }));
}
/* ---------- Lembar: sumber, video terkesan, idea ---------- */
function bukaLagi(kepala, x, ...isi) { $('br-lkepala').textContent = kepala; $('br-ltajuk').textContent = judul(x); $('br-lisi').replaceChildren(...isi.filter(Boolean)); if (!lagi.open) bukaBorang(lagi); }
const bukaSumber = (x) => bukaLagi(tr('{0} sumber', x.g.length), x, buat('ul', {}, ...x.g.map((y) => buat('li', {}, pautan(y, buat('b', {}, y.p || new URL(y.u).hostname), buat('small', {}, `${judul(y)}, ${lepas(y.m)}`))))));
const bukaTerkesan = (x, s) => bukaLagi(tr('Video yang mungkin terkesan'), x, buat('ul', {}, ...s.slice(0, 40).map((y) => buat('li', {}, buat('a', { href: /^https:\/\//.test(y.url) ? y.url : '#', target: '_blank', rel: 'noopener noreferrer' }, buat('b', {}, y.tajuk || y.url), buat('small', {}, [typeof y.v === 'number' && tr('{0} views', ringkas(y.v)), y.tarikh && tarikhB(`${y.tarikh}T12:00`)].filter(Boolean).join(', '))), buat('button', { ...MENTOL, ariaLabel: tr('Rancang kemas kini: {0}', y.tajuk || ''), onclick: () => mula({ tajuk: `${tr('Kemas kini')}: ${y.tajuk || x.a[0]}`.slice(0, 120), nota: `${tr('Video lama')}: ${y.url}\n${nota(x)}`.slice(0, 1900) }) })))), buat('p', { className: 'malap' }, tr('Tekan mentol untuk rancang video kemas kini.')));
/** Tiga cadangan AI. Hasil disimpan supaya berita yang sama tak menggunakan had AI dua kali. */
let giliran = 0;
async function bukaIdea(x) {
  const g = ++giliran, sendiri = buat('button', { type: 'button', className: 'btn dua', onclick: () => mula({ tajuk: `${x.a[0]}: `, nota: nota(x).slice(0, 1900) }) }, tr('Tulis sendiri')), papar1 = (s) => bukaLagi(tr('Idea video'), x, buat('ul', { className: 'br-idea' }, ...s.map((y) => buat('li', {}, buat('button', { type: 'button', onclick: () => mula({ tajuk: y.tajuk, nota: `${tr('Pembuka')}: ${y.buka}\n\n${nota(x)}`.slice(0, 1900), pembuka: y.buka }) }, buat('b', {}, y.tajuk), buat('small', {}, y.buka))))), buat('p', { className: 'malap' }, tr('AI hanya baca tajuk berita. Semak faktanya sebelum rakam.')), sendiri);
  const ada = objek(DATA).i?.[x.j]; if (Array.isArray(ada)) return papar1(ada);
  bukaLagi(tr('Idea video'), x, buat('ul', { className: 'br-idea', ariaBusy: 'true', ariaLabel: tr('AI sedang cari idea') }, ...[1, 2, 3].map(() => buat('li', { className: 'br-rangka' }, buat('span', { className: 'kilau' }), buat('span', { className: 'kilau' })))), sendiri);
  try {
    const s = (await ideaBerita(judul(x), x.a.join(', '))).filter((y) => typeof y?.tajuk === 'string' && typeof y.buka === 'string').slice(0, 3); if (!s.length) throw new Error('gagal'); const d = objek(DATA); d.i = { ...d.i, [x.j]: s }; simpan(DATA, d); if (g === giliran && lagi.open) papar1(s);
  } catch (e) { if (g === giliran && lagi.open) bukaLagi(tr('Idea video'), x, buat('p', { className: 'salah', role: 'alert' }, !navigator.onLine ? SEBAB.luar() : e?.message === 'kuota' ? tr('Had AI percuma hari ini dah habis. Cuba esok, atau tulis sendiri.') : tr('AI tak dapat beri idea sekarang. Cuba lagi, atau tulis sendiri.')), sendiri); }
}
lagi.onclick = (e) => { if (e.target === lagi) lagi.close(); }; lagi.onclose = () => { giliran++; }; $('br-ltutup').onclick = () => lagi.close();
const baharuBil = () => { const l = Number(localStorage.getItem(LIHAT)) || 0, mati = new Set(apps().filter((x) => x.mati).map((x) => x.nama)); return kumpulSama((objek(DATA).s || []).filter((x) => !x.z && x.m > l && x.m > Date.now() - 3 * 864e5 && x.a.some((n) => !mati.has(n)))).length; };
function lencana() { const n = adaPenghubung() ? baharuBil() : 0, b = $('u-berita'); b.hidden = !n; b.textContent = n > 99 ? '99+' : n || ''; }
function papar() {
  lencana(); if (seksyen.hidden) return; const a = apps(), hidup = a.filter((x) => !x.mati), ada = adaPenghubung(), d = objek(DATA), namaHidup = new Set(hidup.map((x) => x.nama)), mentah = (Array.isArray(d.s) ? d.s : []).filter((x) => x.a.some((n) => namaHidup.has(n)) && x.m > Date.now() - UMUR), s = kumpulSama(mentah, judul);
  const bil = new Map(); for (const x of s) for (const n of x.a) if (namaHidup.has(n)) bil.set(n, (bil.get(n) || 0) + 1); const bilJ = new Map(); for (const x of s) if (x.jenis) bilJ.set(x.jenis, (bilJ.get(x.jenis) || 0) + 1); const ikutJenis = pilih.startsWith('*'), nJ = [...bilJ.values()].reduce((p, q) => p + q, 0); if (pilih && (ikutJenis ? pilih === '*' ? !nJ : !bilJ.has(pilih.slice(1)) : !bil.has(pilih))) pilih = '';
  $('br-segar').hidden = $('br-atur').hidden = !ada || !a.length; $('br-segar').classList.toggle('pusing', sedang); $('br-segar').disabled = sedang; $('br-salah').textContent = ralat; $('br-salah').hidden = !ralat; $('br-sambung').hidden = ada;
  warnakan(a); const cip = (nama, teks, bulat) => { const b = buat('button', { type: 'button', onclick: () => { if (pilih === nama) return; pilih = nama; papar(); b.focus({ preventScroll: true }); masukSisi($('br-senarai'), 1); } }, bulat && ikonApp(nama), buat('span', {}, teks)); if (bulat) { b.ariaLabel = teks; b.className = 'br-bulat'; } b.ariaPressed = String(pilih === nama); b.dataset.n = nama; return b; }, baris = $('br-app'), x0 = baris.scrollLeft;
  baris.hidden = bil.size < 2 && !nJ; baris.replaceChildren(cip('', tr('Semua')), ...(nJ ? [cip('*', tr('Penting'))] : []), ...(pilih.startsWith('*') ? ['versi', ...JENIS.map(([k]) => k)].filter((k) => bilJ.has(k)).sort((x, y) => bilJ.get(y) - bilJ.get(x)).map((k) => cip(`*${k}`, `${namaJenis(k)} ${bilJ.get(k)}`)) : [...bil].sort((x, y) => y[1] - x[1]).map(([n, k]) => cip(n, `${n} ${k}`, true)))); baris.scrollLeft = x0; baris.querySelector('[aria-pressed=true]')?.scrollIntoView({ block: 'nearest', inline: 'nearest' });
  const isi = [], senarai = buat('ul', { className: 'br-baris' }), nampak = s.filter((x) => !pilih || (pilih === '*' ? x.jenis : pilih.startsWith('*') ? x.jenis === pilih.slice(1) : x.a.includes(pilih))), atas = new Set(nampak.length > 4 && !pilih.startsWith('*') ? nampak.filter((x) => !x.z).slice(0, 3) : []); if (atas.size) isi.push(sorotan([...atas])); for (const x of nampak.filter((y) => !atas.has(y)).slice(0, 80)) { senarai.append(kad(x)); } if (senarai.childElementCount) isi.push(senarai);
  const teks = !ada ? tr('Berita dicari melalui Cloudflare awak. Sambung dahulu untuk guna fungsi ini.') : !a.length ? tr('Belum ada app. Isi nama app pada video dalam Trend, kemudian berita tentangnya keluar di sini.') : !hidup.length ? tr('Semua app ditutup. Tekan ikon tapis untuk hidupkan.') : !nampak.length && !sedang && d.t ? tr('Tiada berita dalam 30 hari ini tentang app awak.') : '';
  $('br-kosong').textContent = teks; $('br-kosong').hidden = !teks; if (sedang && !nampak.length) isi.push(buat('ul', {}, ...[1, 2, 3, 4].map(() => buat('li', { className: 'br-rangka' }, buat('span', { className: 'kilau' }), buat('span', { className: 'kilau' })))));
  $('br-senarai').replaceChildren(...isi); const w = new Date(d.t || 0); $('br-nota').textContent = d.t && ada ? `${tr('Disemak {0}', `${hariKe(d.t) ? `${w.toLocaleDateString(bahasa === 'en' ? 'en-GB' : 'ms-MY', { day: 'numeric', month: 'short' })}, ` : ''}${String(w.getHours()).padStart(2, '0')}:${String(w.getMinutes()).padStart(2, '0')}`)}. ${tr('Semak sumber asal sebelum guna dalam video.')}${mentah.some((x) => judul(x) !== x.j) ? ` ${tr('Tajuk diterjemah oleh AI.')}` : ''}${had ? ` ${tr('Had AI percuma hari ini dah habis, jadi sebahagian tajuk belum diterjemah.')}` : ''}` : '';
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
  if (!buka) { if (pernah) { pernah = false; const m = (objek(DATA).s || [])[0]?.m; if (m > (Number(localStorage.getItem(LIHAT)) || 0)) simpan(LIHAT, String(m)); } if (dialog.open) dialog.close(); if (lagi.open) lagi.close(); lencana(); return; }
  if (!pernah) { pernah = true; pilih = ''; ralat = ''; terakhirLihat = Number(localStorage.getItem(LIHAT)) || 0; } papar(); ambil(); melayukan();
}
setTimeout(() => { if (!document.hidden) ambil(); }, 6000); // semakan senyap sekali setiap 6 jam, untuk nombor di skrin utama
