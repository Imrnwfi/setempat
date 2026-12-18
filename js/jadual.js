// Urus Konten: idea video dan peringkatnya. Disimpan dalam telefon dan diselaraskan bersama data lain.
import { bahasa, t as tr } from './bahasa.js';
import { $, bukaBorang, tekanLama } from './util.js';
import { skripUntuk } from './rakam.js';
import { getar } from './sentuhan.js';
import { kiraNaik, leretTab, masukSisi, susunLembut, tenang, tumbuh } from './gerakan.js';
import { mulaPendapatan, sediaBayaran, tambahPendapatan, tutupBayaran } from './bayaran.js';
import { sediaBetul, segarBetul, tutupBetul } from './betul.js';
import { sediaKomen, segarKomen, tutupKomen } from './komen.js';
import { skripVideo } from './skrip.js';
import { bukaReward, bukaTrend, bukaTrendPapan, dalamTrend, segarPaparan, sediaTrend, segarTrend, tutupTrend } from './trend.js';

const KUNCI = 'setempat-jadual', PAPAR = 'setempat-jadual-paparan', STATUS = ['Idea', 'Rakam', 'Edit', 'Siap'], LUPUT = 90 * 864e5;
const seksyen = $('jadual'), dialog = $('j-dialog');
const buat = (n, sifat = {}, ...anak) => { const e = Object.assign(document.createElement(n), sifat); e.append(...anak); return e; };
// Sentiasa baca semula sebelum menulis, sebab selaras boleh menukar data pada bila-bila masa.
const baca = () => { try { const d = JSON.parse(localStorage.getItem(KUNCI)); return d && typeof d === 'object' && !Array.isArray(d) ? d : {}; } catch { return {}; } };
function tulis(fn) {
  const d = baca(); fn(d); for (const [k, x] of Object.entries(d)) if (x.padam && Date.now() - x.m > LUPUT) delete d[k];
  try { localStorage.setItem(KUNCI, JSON.stringify(d)); $('j-salah').hidden = true; } catch { $('j-salah').hidden = false; return false; }
  papar(); dispatchEvent(new Event('setempat-ubah')); return true;
}
// Video yang baru dijadikan Siap mula dengan tiada tanda post; video yang Siap sebelum fungsi ini ada dikira sudah dipost semuanya.
const ubah = (id, isi) => tulis((d) => { const x = d[id]; d[id] = { ...x, ...(isi.status === 3 && x?.status !== 3 && !x?.post && { post: {} }), ...isi, m: Math.max(Date.now(), (d[id]?.m || 0) + 1) }; });
const tempatan = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const HARI = ['Ahad', 'Isnin', 'Selasa', 'Rabu', 'Khamis', 'Jumaat', 'Sabtu'], BULAN = ['Jan', 'Feb', 'Mac', 'Apr', 'Mei', 'Jun', 'Jul', 'Ogos', 'Sep', 'Okt', 'Nov', 'Dis'];
function masaTeks(t, siap) {
  const d = new Date(`${t}T12:00`); if (!t || Number.isNaN(+d)) return null;
  const n = Math.round((d - new Date(`${tempatan(new Date())}T12:00`)) / 864e5);
  if (!siap && n < 0) return { teks: n === -1 ? tr('Lewat 1 hari') : tr('Lewat {0} hari', -n), lewat: true };
  if (!siap && n < 2) return { teks: n ? tr('Esok') : tr('Hari ini'), dekat: true };
  return { teks: bahasa === 'en' ? d.toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short' }) : `${HARI[d.getDay()]}, ${d.getDate()} ${BULAN[d.getMonth()]}` };
}

const hariLain = (n, dari = new Date()) => { const d = new Date(dari); d.setHours(12, 0, 0, 0); d.setDate(d.getDate() + n); return d; };
const isnin = (n = 0) => hariLain(n * 7 - (new Date().getDay() + 6) % 7);
const PENUH = { ms: ['Januari', 'Februari', 'Mac', 'April', 'Mei', 'Jun', 'Julai', 'Ogos', 'September', 'Oktober', 'November', 'Disember'], en: ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'] }[bahasa === 'en' ? 'en' : 'ms'];
const PENDEK = bahasa === 'en' ? ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'] : ['Ahd', 'Isn', 'Sel', 'Rab', 'Kha', 'Jum', 'Sab'];
const namaHari = (d) => (bahasa === 'en' ? d.toLocaleDateString('en-GB', { weekday: 'long' }) : HARI[d.getDay()]);
/* Tempat siar. platform: 0 YouTube, 1 TikTok, 2 dua-dua (dibaca juga oleh versi lama). akaun: '1', '2' atau '12' untuk TikTok; tiada bermaksud akaun 1. post: { y, 1, 2 } yang sudah dipost. */
const TEMPAT = { y: ['YouTube', 'thumbnail'], 1: ['TikTok 1', 'poster'], 2: ['TikTok 2', 'poster'] };
const tempat = (x) => { const a = x.platform >= 1 ? [...String(x.akaun || '')].filter((k) => k === '1' || k === '2') : []; return [...(x.platform === 1 ? [] : ['y']), ...(x.platform >= 1 && !a.length ? ['1'] : a.sort())]; };
const dahPost = (x, k) => (x.post ? !!x.post[k] : x.status === 3) || (k === 'y' && !!dalamTrend(x.trend)), rekodPost = (x) => Object.fromEntries(tempat(x).filter((k) => dahPost(x, k)).map((k) => [k, 1]));
/** Tekan ikon pada kad: tanda sudah dipost, atau buang tandanya. */
function tukarPost(id, k) {
  const x = baca()[id]; if (!x || x.padam) return; if (k === 'y' && dalamTrend(x.trend)) { undur(tr('Video ini dah ada link YouTube dalam Trend.')); return; } const asal = x.post, post = rekodPost(x), ada = !post[k]; if (ada) post[k] = 1; else delete post[k];
  if (!ubah(id, { post })) return; document.querySelector(`#jadual [data-id="${CSS.escape(id)}"] [data-post="${k}"]`)?.focus({ preventScroll: true }); const habis = ada && x.status !== 3 && tempat(x).every((y) => post[y]);
  undur(ada ? tr('Dah dipost ke {0}.', TEMPAT[k][0]) : tr('{0} belum dipost.', TEMPAT[k][0]), () => ubah(id, { post: asal }), habis && [tr('Pindah ke Siap'), () => ubah(id, { status: 3 })]);
}
// Ikon pilihan pengguna: { thumbnail, poster } sebagai data URL PNG kecil, diselaraskan bersama tetapan lain.
const SIMPANIKON = 'setempat-jadual-ikon';
const ikonSendiri = () => { try { const d = JSON.parse(localStorage.getItem(SIMPANIKON)) || {}; return Object.fromEntries(Object.entries(d).filter(([, v]) => /^data:image\/png;base64,/.test(v))); } catch { return {}; } };
let sendiri = ikonSendiri();
const punca = (k) => sendiri[k] || `ikon/alat-${k}.svg`;
const platform = (id, x) => buat('span', { className: 'j-pf' }, ...tempat(x).map((k) => {
  const ya = dahPost(x, k), b = buat('button', { type: 'button', className: ya ? 'dah' : '', onclick: () => tukarPost(id, k) }, buat('i', {}, buat('img', { src: punca(TEMPAT[k][1]), alt: '' }), ...(k === 'y' ? [] : [buat('u', {}, k)]), ...(ya ? [buat('s', { innerHTML: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 12.5L10.5 17L18.5 8"/></svg>' })] : [])));
  b.dataset.post = k; b.ariaPressed = String(ya); b.ariaLabel = tr('{0}: dah dipost', TEMPAT[k][0]); return b;
}));
const aktif = () => Object.entries(baca()).filter(([, x]) => !x.padam && x.tajuk);
const ikutTarikh = (a, b) => (a[1].tarikh || '9').localeCompare(b[1].tarikh || '9') || a[1].dibuat - b[1].dibuat;

/* ---------- Paparan Minggu ---------- */
const PAPARAN = { minggu: tr('Minggu'), papan: tr('Papan'), trend: tr('Trend'), referral: tr('Pendapatan') };
let minggu = 0, peringkat = -1, paparan = 'minggu'; try { const p = localStorage.getItem(PAPAR); if (Object.hasOwn(PAPARAN, p)) paparan = p; } catch { /* simpanan disekat */ }
/** Petak tarikh kecil di kiri kad. Nama penuh hari dibaca daripada tajuk kumpulannya, jadi petak ini hiasan sahaja. */
const petakTarikh = (t) => { const d = new Date(`${t}T12:00`); return buat('span', { className: 'j-dt', ariaHidden: 'true' }, buat('small', {}, PENDEK[d.getDay()]), buat('b', {}, String(d.getDate()))); };
const kadMinggu = ([id, x]) => { const k = buat('div', { className: `j-m s${x.status}` }, ...(x.tarikh ? [petakTarikh(x.tarikh)] : []), buat('button', { type: 'button', className: 'j-mb', onclick: () => sunting(id) }, buat('b', {}, x.tajuk), buat('small', {}, tr(STATUS[x.status]))), platform(id, x)); k.dataset.id = id; return k; };
const bezaHari = (t) => Math.round((new Date(`${t}T12:00`) - hariLain(0)) / 864e5);
/** Peringatan di atas: video belum siap yang paling hampir tarikhnya. Jika semuanya sudah lewat, yang paling lama lewat. */
function kadSeterus([id, x], punyaId) {
  const n = bezaHari(x.tarikh), d = new Date(`${x.tarikh}T12:00`), bar = buat('span', { className: 'j-bar', ariaHidden: 'true' }, ...STATUS.map((_, i) => buat('i', { className: i <= x.status ? 'ya' : '' })));
  const k = buat('div', { className: `j-m j-seterus s${x.status}${n < 0 ? ' lewat' : ''}` }, buat('p', {}, buat('span', {}, `${tr('Seterusnya')}, ${PENDEK[d.getDay()]} ${d.getDate()} ${bahasa === 'en' ? PENUH[d.getMonth()].slice(0, 3) : BULAN[d.getMonth()]}`), buat('em', {}, n < 0 ? masaTeks(x.tarikh).teks : n === 0 ? tr('Hari ini') : n === 1 ? tr('Esok') : tr('{0} hari lagi', n))),
    buat('button', { type: 'button', className: 'j-mb', onclick: () => sunting(id) }, buat('b', {}, x.tajuk)), buat('div', { className: 'j-kaki' }, bar, buat('small', {}, tr(STATUS[x.status])), platform(id, x))); k.dataset.id = id;
  const luar = buat('div', { className: 'j-hari' }, k); if (punyaId) luar.id = `j-h${x.tarikh}`; return luar;
}
function satuHari(tarikh, senarai, lewat) {
  const d = new Date(`${tarikh}T12:00`), n = bezaHari(tarikh), h = buat('h3', {}, lewat ? tr('Lewat') : n === 0 ? tr('Hari ini') : n === 1 ? tr('Esok') : namaHari(d), buat('small', {}, ` ${d.getDate()} ${bahasa === 'en' ? PENUH[d.getMonth()].slice(0, 3) : BULAN[d.getMonth()]}`));
  return buat('div', { className: `j-hari${lewat ? ' lewat' : n === 0 ? ' kini' : ''}`, id: `j-h${tarikh}` }, h, buat('div', {}, ...senarai.map(kadMinggu)));
}
function ikutHari(senarai, lewat) { const m = new Map(); for (const x of senarai) m.set(x[1].tarikh, [...(m.get(x[1].tarikh) || []), x]); return [...m].map(([t, s]) => satuHari(t, s, lewat)); }
const seksyenBaru = (tajuk, n) => buat('h2', { className: 'j-sek' }, tajuk, ' ', buat('span', {}, String(n)));
/* Hari upload tetap: hari dalam minggu (0 = Ahad). Hari yang belum ada video ditunjuk sebagai petak kosong. */
const UPLOAD = 'setempat-hari-upload', ISNIN = [1, 2, 3, 4, 5, 6, 0], dialogU = $('j-dialogupload');
const hariUpload = () => { try { const d = JSON.parse(localStorage.getItem(UPLOAD)); return Array.isArray(d) ? ISNIN.filter((x) => d.includes(x)) : []; } catch { return []; } };
function petakKosong(t) { const h = satuHari(t, []); h.classList.add('kosong'); h.lastChild.append(buat('button', { type: 'button', className: 'j-petak', onclick: () => sunting(null, { tarikh: t }) }, petakTarikh(t), buat('span', {}, buat('b', {}, tr('Hari upload, belum ada video')), buat('small', {}, tr('Tekan untuk rancang'))))); return h; }
function pilihUpload() {
  const u = hariUpload(); $('j-harihari').replaceChildren(...ISNIN.map((n) => { const nama = namaHari(hariLain(n - 4, new Date(2026, 0, 1))), b = buat('button', { type: 'button', onclick: () => { const k = hariUpload(), baharu = k.includes(n) ? k.filter((x) => x !== n) : [...k, n]; try { if (baharu.length) localStorage.setItem(UPLOAD, JSON.stringify(ISNIN.filter((x) => baharu.includes(x)))); else localStorage.removeItem(UPLOAD); } catch { $('j-salah').hidden = false; return; } b.setAttribute('aria-pressed', baharu.includes(n)); papar(); dispatchEvent(new Event('setempat-ubah')); } }, nama); b.setAttribute('aria-pressed', u.includes(n)); return b; }));
}
$('j-aturupload').onclick = () => { pilihUpload(); bukaBorang(dialogU); }; $('j-siapupload').onclick = () => dialogU.close(); dialogU.onclick = (e) => { if (e.target === dialogU) dialogU.close(); };
function paparMinggu(ada) {
  const upload = hariUpload(); $('j-teksupload').textContent = upload.length ? tr('Hari upload: {0}', upload.map((n) => namaHari(hariLain(n - 4, new Date(2026, 0, 1)))).join(', ')) : tr('Ada hari tetap untuk upload?'); $('j-aturupload').textContent = upload.length ? tr('Ubah') : tr('Pilih hari');
  const mula = isnin(minggu), hari = Array.from({ length: 7 }, (_, i) => hariLain(i, mula)), kini = tempatan(new Date()), [dari, ke] = [tempatan(hari[0]), tempatan(hari[6])];
  $('j-bulan').textContent = mula.getMonth() === hari[6].getMonth() ? PENUH[mula.getMonth()] : `${PENUH[mula.getMonth()].slice(0, 3)} / ${PENUH[hari[6].getMonth()].slice(0, 3)}`; $('j-kini').hidden = !minggu;
  $('j-strip').replaceChildren(...hari.map((d) => {
    const t = tempatan(d), v = ada.filter(([, x]) => x.tarikh === t), b = buat('button', { type: 'button', className: [t === kini && 'kini', t >= kini && !v.length && upload.includes(d.getDay()) && 'perlu'].filter(Boolean).join(' ') }, buat('small', {}, PENDEK[d.getDay()]), buat('b', {}, String(d.getDate())), buat('span', {}, ...v.slice(0, 3).map(([, x]) => buat('i', { className: `s${x.status}` }))));
    b.setAttribute('aria-label', v.length ? tr('{0}, {1} video', `${namaHari(d)} ${d.getDate()}`, v.length) : tr('{0}, kosong. Tambah video', `${namaHari(d)} ${d.getDate()}`));
    b.onclick = () => { const r = $(`j-h${t}`); if (r) { r.scrollIntoView({ block: 'center', behavior: 'smooth' }); r.querySelector('button').focus({ preventScroll: true }); } else sunting(null, { tarikh: t }); }; return b;
  }));
  const susun = [...ada].sort(ikutTarikh), bertarikh = susun.filter(([, x]) => x.tarikh), belum = minggu ? [] : bertarikh.filter(([, x]) => x.status < 3), depan = belum.find(([, x]) => x.tarikh >= kini) || belum[0], bukan = (v) => v !== depan, lewat = belum.filter((v) => bukan(v) && v[1].tarikh < kini), ini = bertarikh.filter((x) => x[1].tarikh >= dari && x[1].tarikh <= ke && !lewat.includes(x) && bukan(x)), nanti = bertarikh.filter((v) => v[1].tarikh > ke && v[1].status < 3 && bukan(v)), tiada = susun.filter(([, x]) => !x.tarikh && x.status < 3), isi = [];
  const petak = hari.filter((d) => upload.includes(d.getDay())).map(tempatan).filter((t) => t >= kini && !ada.some(([, x]) => x.tarikh === t));
  if (depan) isi.push(kadSeterus(depan, ![...lewat, ...ini, ...nanti].some(([, x]) => x.tarikh === depan[1].tarikh)));
  if (!ada.length && !petak.length) isi.push(kosong(tr('Tekan mana-mana hari untuk rancang video pertama awak.')));
  else if (!depan && !lewat.length && !ini.length && !petak.length) isi.push(buat('p', { className: 'malap j-tiada' }, tr('Tiada video minggu ini. Tekan satu hari untuk tambah.')));
  isi.push(...ikutHari(lewat, true), ...[...ikutHari(ini), ...petak.map(petakKosong)].sort((a, b) => a.id.localeCompare(b.id)));
  if (nanti.length) isi.push(seksyenBaru(tr('Selepas minggu ini'), nanti.length), ...ikutHari(nanti));
  if (tiada.length) isi.push(seksyenBaru(tr('Belum ada tarikh'), tiada.length), buat('div', { className: 'j-timbun' }, ...tiada.map(kadMinggu)));
  $('j-senarai').replaceChildren(...isi);
}
const kosong = (teks) => buat('div', { className: 'j-kosong' }, buat('img', { src: 'ikon/alat-jadual.svg', alt: '' }), buat('p', {}, teks));
$('j-dulu').onclick = () => { minggu--; papar(); }; $('j-depan').onclick = () => { minggu++; papar(); }; $('j-kini').onclick = () => { minggu = 0; papar(); };

/* ---------- Paparan Papan ---------- */
function pindah(id, ke) { const x = baca()[id], lama = x.status; ubah(id, { status: ke }); const link = ke === 3 && perluLink(x); undur(link ? tr('Video siap.') : tr('Dipindahkan ke {0}.', tr(STATUS[ke])), () => ubah(id, { status: lama }), link && [tr('Masuk Trend'), () => keTrend(id)]); }
/** Trend hanya untuk YouTube, jadi video TikTok sahaja tak perlu link. */
const perluLink = (x) => x.platform !== 1 && !dalamTrend(x.trend), keTrend = (id) => { const x = baca()[id]; if (x && !x.padam) bukaTrendPapan(x.tajuk, (trend) => { ubah(id, { trend, status: 3 }); }); };
function barisTrend(id, x) {
  if (x.status !== 3 || x.platform === 1) return ''; const d = dalamTrend(x.trend);
  return d ? buat('a', { className: 'j-ketrend ada', href: d.url, target: '_blank', rel: 'noopener noreferrer' }, d.teks) : buat('button', { type: 'button', className: 'j-ketrend', onclick: () => keTrend(id) }, tr('Tampal link YouTube'));
}
function kadPapan([id, x]) {
  const t = masaTeks(x.tarikh, x.status === 3), atas = buat('span', { className: 'j-atas' }, buat('b', {}, x.tajuk)), buka = buat('button', { type: 'button', className: 'j-buka', onclick: () => sunting(id) }, atas), lg = buat('div', { className: 'j-lg' }), pf = platform(id, x); pf.onclick = (e) => { if (e.target === pf) sunting(id); };
  if (t) atas.append(buat('em', { className: t.lewat ? 'lewat' : '' }, t.teks)); if (x.nota) buka.append(buat('span', { className: 'j-nota' }, x.nota));
  STATUS.forEach((s, n) => {
    const ini = n === x.status, b = buat('button', { type: 'button', className: n < x.status ? 'sd' : '' }, tr(s)); if (ini) b.setAttribute('aria-current', 'step'); else b.ariaLabel = tr('Pindahkan {0} ke {1}', x.tajuk, tr(s));
    b.onclick = () => { if (ini) return; pindah(id, n); document.querySelector(`.j-geser[data-id="${CSS.escape(id)}"] [aria-current]`)?.focus({ preventScroll: true }); }; lg.append(b);
  });
  lg.setAttribute('role', 'group'); lg.setAttribute('aria-label', tr('Peringkat'));
  const kad = buat('div', { className: 'j-kb' }, buka, pf, lg, barisTrend(id, x)), luar = buat('div', { className: 'j-geser' }, kad); luar.dataset.id = id; geser(luar, kad, id, x.status); return luar;
}
/** Leret ke kanan untuk maju, ke kiri untuk undur satu peringkat. Tekan lama (atau klik kanan, kekunci Delete) untuk padam. */
function geser(luar, kad, id, status) {
  let m = null, dx = 0, sudah = false, masa = 0;
  const henti = () => { clearTimeout(masa); masa = 0; kad.classList.remove('ditekan'); }, lama = () => { henti(); if (sudah) return; sudah = true; m = null; navigator.vibrate?.(15); tanyaPadam(id); };
  const siap = () => { m = null; kad.classList.add('balik'); kad.style.translate = ''; setTimeout(() => { kad.classList.remove('balik'); luar.classList.remove('kanan', 'kiri'); }, 190); };
  kad.onpointerdown = (e) => { sudah = false; if (!e.button) { m = [e.clientX, e.clientY]; dx = 0; kad.classList.add('ditekan'); masa = setTimeout(lama, 500); } };
  kad.onpointermove = (e) => {
    if (!m) return; if (masa && Math.hypot(e.clientX - m[0], e.clientY - m[1]) > 10) henti(); const x = e.clientX - m[0]; if (!sudah && (Math.abs(x) < 12 || Math.abs(x) < Math.abs(e.clientY - m[1]))) return;
    if (!sudah) { sudah = true; kad.setPointerCapture(e.pointerId); } const ke = status + (x > 0 ? 1 : -1), boleh = ke >= 0 && ke < 4; dx = boleh ? x : x * 0.15;
    kad.style.translate = `${dx}px 0`; luar.classList.toggle('kanan', boleh && x > 0); luar.classList.toggle('kiri', boleh && x < 0); if (boleh) { luar.dataset.ke = tr(STATUS[ke]); luar.style.setProperty('--wk', `var(--w${ke})`); }
  };
  kad.onpointerup = () => { henti(); if (!m) return; if (sudah && Math.abs(dx) > Math.min(120, kad.offsetWidth * 0.3)) { m = null; navigator.vibrate?.(12); pindah(id, status + (dx > 0 ? 1 : -1)); } else if (sudah) siap(); else m = null; };
  kad.onpointercancel = () => { henti(); if (m) siap(); };
  kad.oncontextmenu = (e) => { e.preventDefault(); lama(); };
  kad.onkeydown = (e) => { sudah = false; if (e.key === 'Delete') tanyaPadam(id); };
  luar.addEventListener('click', (e) => { if (sudah) { e.preventDefault(); e.stopPropagation(); sudah = false; } }, true);
}
const tapisPapan = (n) => { peringkat = n; papar(); $('j-tab').children[n + 1].scrollIntoView({ block: 'nearest', inline: 'nearest' }); };
const bukaBulan = new Map(); // bulan yang pengguna buka atau lipat sendiri
/** Video siap dikumpul ikut bulan; bulan ini terbuka, bulan lama dilipat. */
function siapIkutBulan(siap) {
  const m = new Map(), kini = tempatan(new Date()).slice(0, 7), tarikh = (x) => x.tarikh || tempatan(new Date(x.m));
  for (const v of siap.sort((a, b) => tarikh(b[1]).localeCompare(tarikh(a[1])) || b[1].m - a[1].m)) { const k = tarikh(v[1]).slice(0, 7); m.set(k, [...(m.get(k) || []), v]); }
  const asal = [...m.keys()].find((k) => k <= kini);
  return [...m].map(([k, s]) => {
    const [th, bl] = k.split('-'), d = buat('details', { className: 'j-bln', open: bukaBulan.get(k) ?? k >= (asal || '') }, buat('summary', {}, buat('b', {}, `${PENUH[bl - 1]}${th === kini.slice(0, 4) ? '' : ` ${th}`}`), buat('span', {}, tr(s.length === 1 ? '1 video' : '{0} video', s.length))), buat('div', {}, ...s.map(kadPapan)));
    d.firstChild.onclick = () => bukaBulan.set(k, !d.open); return d;
  });
}
function paparPapan(ada) {
  const kira = STATUS.map((_, n) => ada.filter(([, x]) => x.status === n)), tab = $('j-tab');
  if (!tab.children.length) tab.append(...['Semua', ...STATUS].map((_, n) => buat('button', { type: 'button', onclick: () => tapisPapan(n - 1) }))); // butang yang sama dikekalkan supaya fokus tak terputus
  [...tab.children].forEach((b, n) => { b.textContent = `${tr(n ? STATUS[n - 1] : 'Semua')} ${n ? kira[n - 1].length : ada.length - kira[3].length}`; b.setAttribute('aria-pressed', n === peringkat + 1); });
  const belum = ada.length - kira[3].length, isi = peringkat === 3 ? siapIkutBulan(kira[3]) : (peringkat < 0 ? ada.filter(([, x]) => x.status < 3) : kira[peringkat]).sort(ikutTarikh).map(kadPapan);
  if (!isi.length) isi.push(kosong(!ada.length ? tr('Tulis satu idea dahulu. Kemudian gerakkan dari Idea ke Rakam, Edit dan Siap.') : peringkat < 0 && !belum ? tr('Semua video dah siap. Tekan + untuk idea baharu.') : tr('Tiada video di peringkat ini.')));
  else isi.push(buat('p', {}, tr('Tekan peringkat untuk pindahkan video. Tekan lama pada kad untuk padam.')));
  $('j-kad').replaceChildren(...isi);
}
let dilukis = '';
function papar() {
  const tanda = [paparan, minggu, peringkat].join(), sama = tanda === dilukis && !seksyen.hidden; dilukis = tanda; // senarai yang sama dilukis semula: gerakkan perubahannya sahaja
  const ada = aktif(); $('j-minggu').hidden = paparan !== 'minggu'; $('j-papan').hidden = paparan !== 'papan'; $('j-trend').hidden = paparan !== 'trend'; $('j-referral').hidden = paparan !== 'referral';
  if (document.body.dataset.alat === 'jadual') $('tajuk').textContent = PAPARAN[paparan];
  for (const r of seksyen.querySelectorAll('[name=jpapar]')) r.checked = r.value === paparan;
  if (paparan === 'minggu') { if (sama) susunLembut($('j-senarai'), () => paparMinggu(ada)); else paparMinggu(ada); } else if (paparan === 'papan') { if (!seksyen.hidden) segarKomen(); if (sama) susunLembut($('j-kad'), () => paparPapan(ada)); else paparPapan(ada); } else { segarPaparan(); if (!seksyen.hidden) { segarTrend(); if (paparan === 'trend') segarBetul(); } }
}
for (const r of seksyen.querySelectorAll('[name=jpapar]')) r.onchange = () => { const dulu = URUTAN.indexOf(paparan); paparan = r.value; mulaPendapatan(); try { localStorage.setItem(PAPAR, paparan); } catch { /* simpanan disekat */ } papar(); scrollTo(0, 0); hidupkan(); masukSisi($(`j-${paparan}`), URUTAN.indexOf(paparan) - dulu); };
const URUTAN = Object.keys(PAPARAN);
/** Angka mengira naik dan graf tumbuh, sekali setiap kali tab dibuka. */
function hidupkan() { if (paparan === 'trend') { kiraNaik('#r-jumlah strong'); tumbuh($('j-trend')); } else if (paparan === 'referral') hidupkanPendapatan(); }
function hidupkanPendapatan() { kiraNaik('#py-jumlah'); tumbuh($('j-referral')); }
for (const r of seksyen.querySelectorAll('[name=pysegmen]')) r.addEventListener('change', hidupkanPendapatan);
leretTab(seksyen, '.j-geser,#j-strip,#j-nav,#r-garis,#r-gelembung,#py-rakan', (n) => { const r = seksyen.querySelector(`[name=jpapar][value=${URUTAN[URUTAN.indexOf(paparan) + n] || '""'}]`); if (r) r.click(); });

/* ---------- Nombor di petak Urus Konten ---------- */
/** Bilangan video yang belum siap dan tarikhnya sudah lewat, hari ini atau esok. Disorok jika tiada. */
export function ringkasHari() {
  const esok = tempatan(hariLain(1)), n = aktif().filter(([, x]) => x.tarikh && x.tarikh <= esok && x.status < 3).length, b = $('u-bil');
  navigator[n ? 'setAppBadge' : 'clearAppBadge']?.(n || undefined)?.catch?.(() => {}); // Windows dan Mac; Chrome di Android tak menyokongnya
  b.hidden = !n; b.textContent = n > 9 ? '9+' : n || ''; b.setAttribute('role', 'img'); b.ariaLabel = n ? tr('{0} perlu disiapkan', n === 1 ? tr('1 video') : tr('{0} video', n)) : '';
}
for (const n of ['setempat-jadual', 'setempat-ubah']) addEventListener(n, ringkasHari); document.addEventListener('visibilitychange', () => { if (!document.hidden) ringkasHari(); });
let jamUndur = 0;
function undur(teks, fn, lagi) {
  getar();
  const b = $('j-undur'); clearTimeout(jamUndur); b.replaceChildren(buat('span', {}, teks), ...(fn ? [buat('button', { type: 'button', onclick: () => { b.hidden = true; fn(); } }, tr('Undur'))] : []), ...(lagi ? [buat('button', { type: 'button', className: 'lagi', onclick: () => { b.hidden = true; lagi[1](); } }, lagi[0])] : [])); b.hidden = false; jamUndur = setTimeout(() => { b.hidden = true; }, 8000);
}

/* ---------- Ikon sendiri ---------- */
function segarIkon() { for (const i of dialog.querySelectorAll('[data-ikon]')) { i.src = punca(i.dataset.ikon); i.classList.toggle('sendiri', !!sendiri[i.dataset.ikon]); } $('j-ikonasal').hidden = !Object.keys(sendiri).length; }
function simpanIkon(d) {
  try { if (Object.keys(d).length) localStorage.setItem(SIMPANIKON, JSON.stringify(d)); else localStorage.removeItem(SIMPANIKON); } catch { $('j-salahikon').textContent = tr('Ruang telefon penuh, jadi ikon ini tak disimpan.'); $('j-salahikon').hidden = false; return; }
  sendiri = d; $('j-salahikon').hidden = true; segarIkon(); papar(); dispatchEvent(new Event('setempat-ubah'));
}
for (const f of dialog.querySelectorAll('[data-pilih]')) f.onchange = async () => {
  const fail = f.files[0]; f.value = ''; if (!fail) return; const url = URL.createObjectURL(fail), i = new Image(); i.src = url;
  try {
    await i.decode(); const n = 96, k = buat('canvas', { width: n, height: n }), c = k.getContext('2d'), w = i.naturalWidth || n, h = i.naturalHeight || n, z = n / Math.max(w, h); c.imageSmoothingQuality = 'high'; c.drawImage(i, (n - w * z) / 2, (n - h * z) / 2, w * z, h * z); simpanIkon({ ...sendiri, [f.dataset.pilih]: k.toDataURL('image/png') });
  } catch (e) { console.warn(e); $('j-salahikon').textContent = tr('Gambar ini tak dapat dibuka. Cuba JPG, PNG atau WebP.'); $('j-salahikon').hidden = false; }
  URL.revokeObjectURL(url);
};
$('j-ikonasal').onclick = () => simpanIkon({});
segarIkon();

/* ---------- Tambah dan sunting ---------- */
let kini = null, selepas = null; // selepas: dipanggil sekali bila borang baharu ini benar-benar disimpan
const pilih = (n, v) => { for (const r of dialog.querySelectorAll(`[name=${n}]`)) r.checked = Number(r.value) === v; }, nilai = (n) => Number(dialog.querySelector(`[name=${n}]:checked`).value);
const untuk = [...dialog.querySelectorAll('[name=juntuk]')];
for (const r of untuk) { r.onchange = () => { if (!untuk.some((y) => y.checked)) { r.checked = true; getar(); } }; tekanLama(r.parentElement, () => { $('j-tukarikon').hidden = false; $('j-tukarikon').scrollIntoView({ block: 'nearest' }); }); } // sekurang-kurangnya satu tempat; tekan lama untuk tukar ikon
/** id null bermaksud video baharu. */
function sunting(id, awal = {}, siap = null) {
  selepas = siap;
  const x = id ? baca()[id] : { tajuk: '', status: 0, platform: 0, ...awal }; // awal boleh membawa tajuk dan nota
  if (!x || x.padam) return; kini = id;
  $('j-kepala').textContent = id ? tr('Ubah video') : tr('Video baharu'); $('j-padam').hidden = !id; $('j-skrip').textContent = id && skripVideo(id) ? tr('Buka skrip') : tr('Tulis skrip');
  $('j-tajuk').value = x.tajuk; $('j-tarikh').value = x.tarikh || ''; $('j-nota').value = x.nota || ''; const ke = tempat(x); for (const r of untuk) r.checked = ke.includes(r.value); pilih('jstatus', x.status); pantas(); bukaTarikh(false); $('j-tukarikon').hidden = true; $('j-salahikon').hidden = true; bukaBorang(dialog);
}
function pantas() {
  const tk = $('j-tarikh').value, pt = tk && new Date(`${tk}T12:00`); $('j-tekstarikh').textContent = pt && !Number.isNaN(+pt) ? tarikhPenuh(pt) : tr('Pilih tarikh');
  const v = $('j-tarikh').value, h = new Date().getDay(), upload = hariUpload(), penuh = new Set(aktif().filter(([id]) => id !== kini).map(([, x]) => x.tarikh)), d = upload.length ? Array.from({ length: 28 }, (_, i) => hariLain(i)).find((y) => upload.includes(y.getDay()) && !penuh.has(tempatan(y))) : null, senarai = [...(d ? [[`${PENDEK[d.getDay()]}, ${d.getDate()} ${bahasa === 'en' ? PENUH[d.getMonth()].slice(0, 3) : BULAN[d.getMonth()]}`, tempatan(d)]] : []), [tr('Esok'), tempatan(hariLain(1))], ...(d ? [] : [[tr('Sabtu ini'), tempatan(hariLain((6 - h + 7) % 7 || 7))]]), [tr('Minggu depan'), tempatan(isnin(1))], [tr('Tiada'), '']], ada = new Set();
  $('j-pantas').replaceChildren(...senarai.filter(([, t]) => !ada.has(t) && ada.add(t)).map(([n, t]) => { const b = buat('button', { type: 'button', onclick: () => { $('j-tarikh').value = t; pantas(); bukaTarikh(false, true); } }, n); b.setAttribute('aria-pressed', v === t); return b; }));
}
/* Kalendar tarikh siar: titik ialah video yang sudah dirancang, hari upload berlatar. */
const tarikhPenuh = (d) => `${PENDEK[d.getDay()]}, ${d.getDate()} ${bahasa === 'en' ? PENUH[d.getMonth()].slice(0, 3) : BULAN[d.getMonth()]}${d.getFullYear() === new Date().getFullYear() ? '' : ` ${d.getFullYear()}`}`; let bulanKal = null;
$('j-namahari').append(...ISNIN.map((n) => buat('small', {}, PENDEK[n])));
function paparKal() {
  const kini_ = tempatan(new Date()), v = $('j-tarikh').value, upload = hariUpload(), [th, bl] = bulanKal, satu = new Date(th, bl, 1, 12), n = new Date(th, bl + 1, 0, 12).getDate(), ada = new Map();
  for (const [id, x] of aktif()) if (x.tarikh && id !== kini) ada.set(x.tarikh, [...(ada.get(x.tarikh) || []), x]); $('j-namabulan').textContent = `${PENUH[bl]} ${th}`;
  $('j-harian').replaceChildren(...Array.from({ length: n }, (_, i) => {
    const d = new Date(th, bl, i + 1, 12), t = tempatan(d), s = ada.get(t) || [], b = buat('button', { type: 'button', className: [t === kini_ && 'kini', t < kini_ && 'lepas', upload.includes(d.getDay()) && 'up'].filter(Boolean).join(' '), onclick: () => { $('j-tarikh').value = t; pantas(); paparKal(); bukaTarikh(false, true); $('j-bukatarikh').focus({ preventScroll: true }); } }, buat('b', {}, String(i + 1)), buat('span', {}, ...s.slice(0, 3).map((x) => buat('i', { className: `s${x.status}` }))));
    b.dataset.t = t; b.ariaPressed = String(t === v); b.ariaLabel = [`${namaHari(d)}, ${i + 1} ${PENUH[bl]}`, s.length && (s.length === 1 ? tr('1 video') : tr('{0} video', s.length))].filter(Boolean).join(', '); if (!i) b.style.gridColumnStart = (satu.getDay() + 6) % 7 + 1; return b;
  }));
}
function bukaTarikh(buka, lembut) {
  const p = $('j-pilihtarikh'); if (p.hidden === !buka) return; $('j-bukatarikh').ariaExpanded = String(buka); for (const a of p.getAnimations()) a.cancel();
  if (buka) { const v = $('j-tarikh').value, d = v ? new Date(`${v}T12:00`) : new Date(); bulanKal = [d.getFullYear(), d.getMonth()]; paparKal(); p.hidden = false; }
  const h = p.offsetHeight, gaya = [{ height: 0, marginTop: '-14px', opacity: 0 }, { height: `${h}px`, marginTop: 0, opacity: 1 }]; if (!buka && (!lembut || tenang())) { p.hidden = true; return; } if (tenang()) { p.scrollIntoView({ block: 'nearest' }); return; }
  p.style.overflow = 'hidden'; const a = p.animate(buka ? gaya : gaya.reverse(), { duration: 220, easing: 'cubic-bezier(.2,.7,.2,1)' }); a.onfinish = () => { p.style.overflow = ''; if (buka) p.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); else p.hidden = true; };
}
const tukarBulan = (n) => { const d = new Date(bulanKal[0], bulanKal[1] + n, 1); bulanKal = [d.getFullYear(), d.getMonth()]; paparKal(); masukSisi($('j-harian'), n); };
$('j-bukatarikh').onclick = () => bukaTarikh($('j-pilihtarikh').hidden, true); $('j-bulandulu').onclick = () => tukarBulan(-1); $('j-bulandepan').onclick = () => tukarBulan(1);
$('j-harian').onkeydown = (e) => { const n = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -7, ArrowDown: 7 }[e.key], t = e.target.closest('[data-t]')?.dataset.t; if (!n || !t) return; e.preventDefault(); const d = hariLain(n, new Date(`${t}T12:00`)), b = (d.getFullYear() - bulanKal[0]) * 12 + d.getMonth() - bulanKal[1]; if (b) tukarBulan(b); $('j-harian').querySelector(`[data-t="${tempatan(d)}"]`)?.focus(); };
$('j-tambah').onclick = () => { if (paparan === 'trend') bukaTrend(); else if (paparan === 'referral') tambahPendapatan(bukaReward); else sunting(null, { status: paparan === 'papan' ? Math.max(0, peringkat) : 0 }); };
sediaBetul({ undur }); sediaKomen((awal, siap) => { if (paparan !== 'papan') return; sunting(null, awal, siap); }); sediaBayaran({ undur }); sediaTrend({ undur, rancang: (app) => sunting(null, { tajuk: `${app}: ` }), rancangTajuk: (tajuk) => sunting(null, { tajuk }) });
const ikutPilihan = () => { const k = untuk.filter((r) => r.checked).map((r) => r.value), akaun = k.filter((y) => y !== 'y').join(''); return { platform: !akaun ? 0 : k.includes('y') ? 2 : 1, akaun }; };
/** Simpan borang dan pulangkan id video, atau null jika tajuk kosong. */
function simpanBorang() {
  const t = $('j-tajuk').value.trim(); if (!t) { $('j-tajuk').focus(); return null; }
  const isi = { tajuk: t, tarikh: $('j-tarikh').value, nota: $('j-nota').value.trim(), ...ikutPilihan(), status: nilai('jstatus') }, id = kini || crypto.randomUUID(), lama = kini && baca()[kini], dulu = kini && lama.status;
  if (lama && (lama.post || dulu === 3)) { const ada = rekodPost(lama); isi.post = Object.fromEntries(Object.entries(ada).filter(([k]) => tempat(isi).includes(k))); } // akaun yang baru ditambah mula sebagai belum dipost
  if (!ubah(id, kini ? isi : { ...isi, dibuat: Date.now() })) return null; dialog.close(); selepas?.(); selepas = null; if (isi.status === 3 && dulu !== 3 && perluLink(baca()[id])) undur(tr('Video siap.'), () => (dulu === null ? tulis((d) => { d[id] = { padam: 1, m: Math.max(Date.now(), d[id].m + 1) }; }) : ubah(id, { status: dulu })), [tr('Masuk Trend'), () => keTrend(id)]); return id;
}
$('j-borang').onsubmit = (e) => {
  e.preventDefault(); const baharu = !kini, id = simpanBorang(); if (id && baharu && paparan === 'referral') undur(tr('Ditambah ke {0}.', tr(STATUS[baca()[id].status])), () => tulis((d) => { d[id] = { padam: 1, m: Date.now() + 1 }; }));
};
$('j-skrip').onclick = () => { const id = simpanBorang(); if (id) skripUntuk(id); };
$('j-batal').onclick = () => dialog.close();
function padam(id) {
  const x = baca()[id]; if (!x || x.padam) return; tulis((d) => { d[id] = { padam: 1, m: Math.max(Date.now(), x.m + 1) }; });
  undur(tr('{0} dipadam.', x.tajuk), () => tulis((d) => { d[id] = { ...x, m: Math.max(Date.now(), d[id].m + 1) }; }));
}
$('j-padam').onclick = () => { const id = kini; dialog.close(); padam(id); };
const soal = $('j-dialogpadam'); let akanPadam = null, sentuhBaharu = false;
function tanyaPadam(id) { const x = baca()[id]; if (!x || x.padam) return; akanPadam = id; $('j-tanyapadam').textContent = tr('Padam "{0}"?', x.tajuk); sentuhBaharu = false; soal.showModal(); $('j-batalpadam').focus(); }
// Jari yang diangkat selepas tekan lama menghasilkan klik pada dialog. Abaikan selagi tiada sentuhan baharu di dalamnya.
soal.addEventListener('pointerdown', () => { sentuhBaharu = true; }, true);
soal.addEventListener('click', (e) => { if (e.detail && !sentuhBaharu) { e.stopPropagation(); e.preventDefault(); } }, true);
soal.onclick = (e) => { if (e.target === soal) soal.close(); };
$('j-batalpadam').onclick = () => soal.close();
$('j-sahpadam').onclick = () => { soal.close(); padam(akanPadam); };
// App yang dibiarkan terbuka semalaman: tarikh hari ini, Esok dan Lewat dikira semula.
let hari = tempatan(new Date());
document.addEventListener('visibilitychange', () => { const t = tempatan(new Date()); if (document.hidden || t === hari) return; hari = t; minggu = 0; papar(); });
addEventListener('setempat-jadual', papar); // data baharu daripada device lain
addEventListener('storage', (e) => { if (e.key === KUNCI) papar(); });
export function modJadual(buka) { if (buka) { if (!seksyen.dibuka) { seksyen.dibuka = true; minggu = 0; mulaPendapatan(); papar(); hidupkan(); } else papar(); } else { seksyen.dibuka = false; $('j-undur').hidden = true; if (dialog.open) dialog.close(); if (soal.open) soal.close(); tutupTrend(); tutupBayaran(); tutupKomen(); tutupBetul(); } }
