// Penyunting thumbnail YouTube (1280 x 720) dan poster TikTok (1080 x 1350, nisbah 4:5). Kedua-duanya berkongsi skrin ini;
// MOD menyimpan apa yang berbeza. Kedudukan dikira dalam ruang W x H, kemudian dibesarkan semasa eksport.
import { bahasa, t as tr } from './bahasa.js';
import { $, bukaBorang, jagaSentuhan, keBlob, muatTurun } from './util.js';
import { pasangKongsi } from './kongsi.js';
import { TEMPLAT, TEMPLAT_POSTER } from './templat.js';
import { bukaWarna, warnaKini, catatWarna, warnaTerkini, petakWarna, keHex } from './warna.js';
import { potong } from './crop.js';
import { buangRekod, letakRekod, semua } from './simpanan.js';
import { buangBersama, buangDrafBersama, simpanBersama } from './kongsi-data.js';
import { sambungan } from './selaras.js';

const MAKS_APP = 3, MAKS_TEKS = 8, MAKS_IKON = 6;
const FON = '"Luckiest Guy"';
const WARNA = [['#FFFFFF', tr('Putih')], ['#FFE600', tr('Kuning')], ['#FF2A1F', tr('Merah')], ['#2BD94A', tr('Hijau')], ['#19B5FF', tr('Biru')], ['#FF7A00', tr('Oren')], ['#FF4FB0', tr('Merah jambu')], ['#000000', tr('Hitam')]];
const seksyen = $('thumbnail'), pentas = $('n-pentas'), kanvas = $('n-kanvas'), kotak = $('n-kotak');
const kanvasBaru = (w, h) => Object.assign(document.createElement('canvas'), { width: Math.max(1, Math.ceil(w)), height: Math.max(1, Math.ceil(h)) });
const MOD = {
  thumbnail: {
    W: 1280, H: 720, bait: 2e6, benda: 'thumbnail', default: 'setempat-thumbnail-default', simpan: 'setempat-templat-app', susunan: TEMPLAT, lebarBaris: () => 700, minApp: 15, kecil: [504, 283],
    langkah: { latar: tr('1. Latar'), teks: tr('2. Teks'), app: tr('3. App'), simpan: tr('4. Simpan') }, terus: { teks: tr('teks'), app: tr('gambar app'), simpan: tr('simpan') },
    teks: (n) => ({ x: n ? 420 : 430, y: n ? 560 : 330, saiz: n ? 84 : 128 }), pilihApp: tr('Pilih screenshot app'), outline: 'Outline',
  },
  poster: {
    W: 1080, H: 1350, bait: 5e6, benda: 'poster', default: 'setempat-poster-default', simpan: 'setempat-poster-susunan', susunan: TEMPLAT_POSTER, lebarBaris: (saiz) => 97200 / saiz, minApp: 5, kecil: [270, 360],
    langkah: { latar: tr('Latar'), teks: tr('Teks'), app: tr('Gambar'), ikon: tr('Ikon'), simpan: tr('Simpan') }, terus: { teks: tr('teks'), app: tr('gambar'), ikon: tr('ikon'), simpan: tr('simpan') },
    teks: (n) => ({ x: 540, y: n ? 440 : 250, saiz: n ? 84 : 130 }), pilihApp: tr('Pilih gambar'), outline: 'Stroke',
  },
};
// Ikon langkah bagi poster. Nama langkah semasa ditunjukkan dalam bar tajuk.
const IKON_LANGKAH = {
  latar: '<path d="M3 4H21V20H3Z"/><path d="M3 17L9 11L13 15L16 12L21 17"/><circle cx="15.5" cy="8.5" r="1.5"/>',
  teks: '<path d="M5 8V5H19V8M12 5V19M9 19H15"/>',
  app: '<path d="M7 3H21V16H7Z"/><path d="M17 20H3V8"/><path d="M14 6.5V12.5M11 9.5H17"/>',
  ikon: '<path d="M9 13V6.5A1.5 1.5 0 0 1 12 6.5V11L17.5 12.2A2 2 0 0 1 19 14.5L18 21H11L6.5 16.5A1.4 1.4 0 0 1 9 14.6"/><path d="M6 6.5H4M10.5 2.5V1.5M15 6.5H17M7.3 3.3L6.3 2.3M13.7 3.3L14.7 2.3"/>',
  simpan: '<path d="M12 3V15M7 10.5L12 15.5L17 10.5M4 20H20"/>',
};
let M = MOD.thumbnail, { W, H } = M, LANGKAH = Object.keys(M.langkah);
const iaPoster = () => M === MOD.poster;
const had = (v, a, b) => Math.min(b, Math.max(a, v));

/* Default pengguna bagi setiap langkah: { latar, teks, app, simpan }. Disimpan dalam pelayar sahaja. */
const LAMA = 1920; // tinggi poster sebelum 4:5. Rekod tanpa H disimpan dalam ukuran itu
/** Default poster yang disimpan dalam ukuran 1080 x 1920 dimampatkan ke tinggi baharu. */
function lalaiBaharu(d) {
  if (!iaPoster() || d.H === H) return d; const k = H / (d.H || LAMA), n = (v) => Math.round(v * 10) / 10, gambar = (a) => ({ ...a, y: n(a.y * k), t: n(a.t * k) });
  return { ...d, H, ...(d.teks && { teks: d.teks.map((t) => ({ ...t, y: n(t.y * k), saiz: n(t.saiz * 0.85) })) }), ...(d.app && { app: Object.fromEntries(Object.entries(d.app).map(([b, x]) => [b, x.map(gambar)])) }), ...(d.ikon && { ikon: d.ikon.map(gambar) }) };
}
const bacaLalai = () => { try { const d = JSON.parse(localStorage.getItem(M.default)); if (d && typeof d === 'object') return lalaiBaharu(d); } catch { /* simpanan disekat */ } return {}; };
let lalai = bacaLalai();
const simpanLalai = () => { try { localStorage.setItem(M.default, JSON.stringify(iaPoster() ? { ...lalai, H } : lalai)); return true; } catch { return false; } };

const awal = () => ({ latar: null, kabur: lalai.latar?.kabur ?? 35, gelap: lalai.latar?.gelap ?? 20, zum: 100, px: 0, py: 0, teks: [], app: [], ikon: [] });
let turunSiap = null; // reka bentuk yang baru dimuat turun: butang Tutup ditunjukkan
let s = awal(), pilih = null, langkah = 'latar', gaya = 'warna', latarSimpan = null, nanti = 0, padam = false;
let pemilih = null; // skrin warna yang terbuka: 'warna', 'tiru' atau null

/* ---------- Lukisan ---------- */
function tempatLatar() {
  const i = s.latar, k = Math.max(W / i.width, H / i.height) * s.zum / 100, w = i.width * k, h = i.height * k;
  s.px = had(s.px, -(w - W) / 2, (w - W) / 2); s.py = had(s.py, -(h - H) / 2, (h - H) / 2);
  return [(W - w) / 2 + s.px, (H - h) / 2 + s.py, w, h];
}
function lukisLatar(c, S) {
  if (!s.latar) { c.fillStyle = '#1B2340'; c.fillRect(0, 0, W * S, H * S); return; }
  const [x, y, w, h] = tempatLatar(), b = s.kabur * 0.4;
  if (b < 0.5) { c.drawImage(s.latar, x * S, y * S, w * S, h * S); } else {
    // Latar kabur cukup dilukis pada 1280 x 720, walaupun untuk 4K.
    const kunci = [x, y, w, h, b].join();
    if (latarSimpan?.kunci !== kunci || latarSimpan.img !== s.latar) {
      const p = Math.ceil(b * 3), a = kanvasBaru(W + 2 * p, H + 2 * p), ac = a.getContext('2d');
      const e = 1 + 2.4 * p / H; // isi luar tepi supaya kabur tak menjadi lutsinar
      ac.drawImage(s.latar, p + W / 2 - (W / 2 - x) * e, p + H / 2 - (H / 2 - y) * e, w * e, h * e);
      ac.drawImage(s.latar, x + p, y + p, w, h);
      const k = kanvasBaru(W, H), kc = k.getContext('2d');
      if ('filter' in kc) { kc.filter = `blur(${b}px)`; kc.drawImage(a, -p, -p); } else {
        const f = 1 / (1 + b * 0.5), m = kanvasBaru(a.width * f, a.height * f), mc = m.getContext('2d');
        mc.imageSmoothingQuality = kc.imageSmoothingQuality = 'high'; mc.drawImage(a, 0, 0, m.width, m.height); kc.drawImage(m, -p, -p, a.width, a.height);
      }
      latarSimpan = { kunci, img: s.latar, k };
    }
    c.imageSmoothingQuality = 'high'; c.drawImage(latarSimpan.k, 0, 0, W * S, H * S);
  }
  if (s.gelap) { c.fillStyle = `rgba(0,0,0,${s.gelap / 100})`; c.fillRect(0, 0, W * S, H * S); }
}

const ukur = kanvasBaru(1, 1).getContext('2d');
function baris(t) { // thumbnail: susunan baris tak berubah bila teks dibesarkan. Poster: baris dibungkus supaya muat lebar poster
  ukur.font = `100px ${FON}`;
  const hasil = [], maks = M.lebarBaris(t.saiz);
  for (const b of (t.isi || ' ').split('\n')) {
    let kini = '';
    for (const p of b.split(/\s+/)) { const cuba = kini ? `${kini} ${p}` : p; if (kini && ukur.measureText(cuba).width > maks) { hasil.push(kini); kini = p; } else kini = cuba; }
    hasil.push(kini);
  }
  return { baris: hasil, lebar: Math.max(...hasil.map((b) => ukur.measureText(b).width), 40) / 100 };
}
// Jarak antara baris (1 = saiz huruf). Outline yang tebal menambah jarak supaya baris atas dan bawah tak bertindih.
const JARAK = 1.18, TINGGI = 0.96;
const jarakBaris = (t) => JARAK + Math.max(0, t.garisTebal - 55) / 100 * 0.34;
const tinggiTeks = (t, n) => (n - 1) * jarakBaris(t) + TINGGI;
/** Topeng eraser. Calitan disimpan relatif kepada teks (1 = saiz huruf), jadi ia ikut bila teks digerak, dibesarkan atau diputar. */
function topengPadam(t, w, h, f) {
  const k = kanvasBaru(w, h), c = k.getContext('2d'); c.lineCap = c.lineJoin = 'round';
  for (const p of t.padam) {
    c.globalCompositeOperation = p.pulih ? 'destination-out' : 'source-over'; c.lineWidth = p.saiz * f; c.beginPath();
    p.titik.forEach(([x, y], i) => { const a = k.width / 2 + x * f, b = k.height / 2 + y * f; if (i) c.lineTo(a, b); else { c.moveTo(a, b); c.lineTo(a + 0.01, b); } });
    c.stroke();
  }
  return k;
}
function lukisTeks(c, t, S) {
  const { baris: b, lebar } = baris(t), f = t.saiz * S, jarak = f * jarakBaris(t), p = f * 0.9;
  const k = kanvasBaru(lebar * f + 2 * p, tinggiTeks(t, b.length) * f + 2 * p), x = k.getContext('2d');
  x.font = `${f}px ${FON}`; x.textAlign = 'center'; x.textBaseline = 'alphabetic'; x.lineJoin = 'round';
  const tebal = t.garisTebal / 100 * f * 0.34;
  const tulis = (isi, garis) => b.forEach((l, i) => {
    const y = p + i * jarak + f * 0.83;
    if (garis && tebal) { x.lineWidth = tebal; x.strokeStyle = garis; x.strokeText(l, k.width / 2, y); }
    if (isi) { x.fillStyle = isi; x.fillText(l, k.width / 2, y); }
  });
  if (t.glow) { x.shadowColor = t.glowWarna; x.shadowBlur = t.glow / 100 * f * 0.75; for (let i = 0; i < 3; i++) tulis(t.glowWarna, t.glowWarna); x.shadowBlur = 0; x.shadowColor = 'transparent'; }
  if (t.bayang) {
    const j = t.bayang / 100 * f * 0.16;
    x.save(); x.translate(j * 0.55, j); x.shadowColor = t.bayangWarna; x.shadowBlur = j * 0.5; tulis(t.bayangWarna, t.bayangWarna); x.restore();
  }
  tulis(null, t.garis); tulis(t.warna);
  c.save(); c.translate(t.x * S, t.y * S); c.rotate(t.r * Math.PI / 180);
  if (t.padam?.length) {
    if (padam && t === pilih && modPulih()) { c.globalAlpha = 0.3; c.drawImage(k, -k.width / 2, -k.height / 2); c.globalAlpha = 1; } // bayangan bahagian yang boleh dipulihkan
    x.globalCompositeOperation = 'destination-out'; x.drawImage(topengPadam(t, k.width, k.height, f), 0, 0);
  }
  c.drawImage(k, -k.width / 2, -k.height / 2); c.restore();
}
/* Telefon dilukis dengan kod supaya tajam pada 4K. Hanya tangan menggunakan foto. */
const TANGAN = { x: -1.71, y: -1.5595, w: 2.3941, h: 3.2212 }; // relatif kepada tengah bawah telefon, unit = lebar telefon
const fotoTangan = new Image();
const nisbahSkrin = (img) => (img ? had(img.width / img.height, 0.42, 0.58) : 0.45);
const lebarTelefon = (a) => a.t / (0.92 / nisbahSkrin(a.img) + 0.08);
function lukisTelefon(c, w, h, img, butang) {
  const kotakB = (e, j) => { c.beginPath(); c.roundRect(-w / 2 + e, -h / 2 + e, w - 2 * e, h - 2 * e, j); };
  if (butang) { c.fillStyle = '#2A2E35'; for (const [x, y, t] of [[1, 0.24, 0.07], [1, 0.34, 0.12], [-1, 0.27, 0.1]]) { c.beginPath(); c.roundRect(x * w / 2 - w * 0.012, -h / 2 + h * y, w * 0.024, h * t, w * 0.01); c.fill(); } }
  const g = c.createLinearGradient(-w / 2, 0, w / 2, 0);
  for (const [p, q] of [[0, '#5B616B'], [0.02, '#E4E8EE'], [0.05, '#3A3F47'], [0.5, '#14161A'], [0.95, '#3A3F47'], [0.98, '#C9CED6'], [1, '#4A4F58']]) g.addColorStop(p, q);
  kotakB(0, w * 0.145); c.fillStyle = g; c.fill();
  c.shadowColor = 'transparent';
  kotakB(w * 0.016, w * 0.13); c.fillStyle = '#050607'; c.fill();
  const b = w * 0.04, sw = w - 2 * b, sh = h - 2 * b;
  c.save(); kotakB(b, w * 0.11); c.clip();
  if (img) { // penuhkan skrin; jika perlu, potong bahagian bawah dan tepi, bukan atas
    const k = Math.max(sw / img.width, sh / img.height); c.imageSmoothingQuality = 'high';
    c.drawImage(img, -img.width * k / 2, -sh / 2, img.width * k, img.height * k);
  } else { c.fillStyle = '#E9EEF8'; c.fillRect(-w, -h, 2 * w, 2 * h); c.fillStyle = '#1747D1'; c.fillRect(-sw / 2, -sh / 2, sw, sh * 0.3); c.fillStyle = '#fff'; for (let i = 0; i < 4; i++) c.fillRect(-sw * 0.4, -sh * 0.12 + i * sh * 0.15, sw * 0.8, sh * 0.11); }
  c.restore();
}
function lukisApp(c, a, S) {
  const [w, h] = saizItem(a).map((v) => v * S), tangan = a.jenis === 'kiri' || a.jenis === 'kanan';
  const bayang = (k) => { if (a.bayang) { c.shadowColor = 'rgba(0,0,0,.55)'; c.shadowBlur = h * 0.06 * k; c.shadowOffsetY = h * 0.02 * k; } };
  c.save(); c.translate(a.x * S, a.y * S); c.rotate(a.r * Math.PI / 180);
  if (a.jenis === 'asal') { bayang(1); c.imageSmoothingQuality = 'high'; c.drawImage(a.img, -w / 2, -h / 2, w, h); c.restore(); return; }
  if (tangan && fotoTangan.complete && fotoTangan.naturalWidth) {
    const k = w * 0.985;
    c.save(); bayang(1); c.imageSmoothingQuality = 'high'; if (a.jenis === 'kanan') c.scale(-1, 1);
    c.drawImage(fotoTangan, TANGAN.x * k, h / 2 + TANGAN.y * k, TANGAN.w * k, TANGAN.h * k); c.restore();
  }
  bayang(tangan ? 0.3 : 1); lukisTelefon(c, w, h, a.img, !tangan); c.restore();
}
function gubah(c, S) { lukisLatar(c, S); s.app.forEach((a) => lukisApp(c, a, S)); s.teks.forEach((t) => lukisTeks(c, t, S)); s.ikon.forEach((a) => lukisApp(c, a, S)); }
function saizItem(i) {
  if (i.jenis) return [i.jenis === 'asal' ? i.t * i.img.width / i.img.height : lebarTelefon(i), i.t];
  const b = baris(i); return [(b.lebar + 0.16) * i.saiz, (tinggiTeks(i, b.baris.length) + 0.1) * i.saiz];
}
function lukis() {
  nanti ||= requestAnimationFrame(() => {
    nanti = 0; kongsi.semula();
    gubah(kanvas.getContext('2d'), 1); jadualDraf(); jadualSejarah();
    kotak.hidden = !pilih || padam || !!pemilih || langkah === 'simpan' || langkah === 'latar';
    if (pilih) { const [w, h] = saizItem(pilih); Object.assign(kotak.style, { left: pilih.x / W * 100 + '%', top: pilih.y / H * 100 + '%', width: w / W * 100 + '%', height: h / H * 100 + '%', transform: `translate(-50%,-50%) rotate(${pilih.r}deg)` }); } letakPangkah();
    if (langkah === 'simpan') for (const k of seksyen.querySelectorAll('[data-kecil]')) { const c = k.getContext('2d'); c.imageSmoothingQuality = 'high'; const w = iaPoster() ? H * 3 / 4 : W; c.drawImage(kanvas, (W - w) / 2, 0, w, H, 0, 0, k.width, k.height); } // grid profil TikTok memotong 3:4 di tengah
  });
}

/* ---------- Langkah ---------- */
function pergi(l) {
  if (l !== 'latar' && !s.latar) return;
  tamatPadam(); tamatWarna(true); langkah = l; turunSiap = null;
  if (l === 'teks') { if (!s.teks.length) tambahTeks(); if (!s.teks.includes(pilih)) pilih = s.teks[0]; }
  if (l === 'app' && !fotoTangan.src) fotoTangan.src = 'gambar/tangan.webp';
  if (l === 'app' && !s.app.includes(pilih)) pilih = s.app[0] || null;
  if (l === 'ikon' && !s.ikon.includes(pilih)) pilih = s.ikon[0] || null;
  segar();
}
function segar() {
  const i = LANGKAH.indexOf(langkah); segarSejarah();
  for (const b of seksyen.querySelectorAll('[data-l]')) { if (b.dataset.l === langkah) b.setAttribute('aria-current', 'step'); else b.removeAttribute('aria-current'); b.disabled = b.dataset.l !== 'latar' && !s.latar; }
  for (const p of seksyen.querySelectorAll('[data-p]')) p.hidden = p.dataset.p !== (pemilih || (padam ? 'padam' : langkah));
  $('langkah-kini').textContent = iaPoster() && s.latar ? (pemilih ? tr('Warna') : padam ? 'Eraser' : M.langkah[langkah]) : '';
  $('n-tiada').hidden = !!s.latar; $('n-ada').hidden = !s.latar; $('n-ajak').hidden = !!s.latar;
  $('n-balik').hidden = !i || padam || !!pemilih; $('n-terus').hidden = langkah === 'simpan' || padam || !!pemilih;
  $('n-batalwarna').hidden = $('n-gunawarna').hidden = !pemilih; $('n-sensor').hidden = pemilih !== 'tiru'; seksyen.classList.toggle('pilih-warna', !!pemilih);
  $('n-zumskrin').hidden = !bolehZum(); if (!padam && zum.s > 1 && !bolehZum()) tetapZum(1, 0, 0);
  $('n-undurpadam').hidden = $('n-siappadam').hidden = !padam; $('n-berus').hidden = !padam;
  if (padam) { $('n-undurpadam').disabled = !pilih.padam?.length; $('n-pulihsemua').hidden = !pilih.padam?.length; } $('n-terus').disabled = !s.latar;
  $('n-terus').textContent = tr('Seterusnya: {0}', M.terus[LANGKAH[i + 1]] || '');
  const tutup = langkah === 'simpan' && turunSiap === s; $('n-tutup').hidden = !tutup; $('n-turun').classList.toggle('dua', tutup); if (tutup) $('n-balik').hidden = true;
  $('n-turun').hidden = langkah !== 'simpan'; $('n-kongsikotak').hidden = langkah !== 'simpan';
  for (const k of ['kabur', 'gelap', 'zum']) letak(`n-${k}`, s[k]);
  if (langkah === 'teks') segarTeks();
  if (langkah === 'app') segarApp();
  if (langkah === 'ikon') segarIkon();
  segarTemplat();
  segarLalai();
  lukis(); selarasLaluan();
}
const nilaiEl = (e) => e.closest('.luncur').querySelector('output');
function hujung(e) { const [a, b] = e.parentElement.querySelectorAll('button'); a.disabled = Number(e.value) <= Number(e.min); b.disabled = Number(e.value) >= Number(e.max); }
function letak(id, v) { $(id).value = v; nilaiEl($(id)).textContent = Math.round(v); hujung($(id)); }
function gelongsor(id, fn) { $(id).oninput = (e) => { fn(Number(e.target.value)); nilaiEl(e.target).textContent = Math.round(e.target.value); hujung(e.target); lukis(); }; }
// Butang - dan +: sekali tekan satu langkah, tekan lama untuk terus bergerak.
for (const b of seksyen.querySelectorAll('[data-langkah]')) {
  const e = b.parentElement.querySelector('input');
  let masa;
  const henti = () => clearTimeout(masa);
  const gerakkan = () => { const v = had(Math.round(Number(e.value)) + Number(b.dataset.langkah), Number(e.min), Number(e.max)); if (v === Number(e.value)) return false; e.value = v; e.dispatchEvent(new Event('input')); return true; };
  b.onpointerdown = (p) => { if (p.button > 0) return; henti(); gerakkan(); let jeda = 400; const ulang = () => { if (!gerakkan()) return; jeda = jeda > 100 ? 80 : Math.max(25, jeda - 3); masa = setTimeout(ulang, jeda); }; masa = setTimeout(ulang, jeda); };
  b.onpointerup = b.onpointerleave = b.onpointercancel = henti;
  b.onclick = (k) => { if (!k.detail) gerakkan(); }; // papan kekunci
  b.oncontextmenu = (k) => k.preventDefault();
}

/* ---------- 1. Latar ---------- */
async function buka(fail) {
  try { const b = await createImageBitmap(fail); const k = Math.min(1, 3840 / Math.max(b.width, b.height)); if (k === 1) return b; const c = kanvasBaru(b.width * k, b.height * k); c.getContext('2d').drawImage(b, 0, 0, c.width, c.height); b.close(); return c; } catch { salah(tr('Gambar ini tak dapat dibuka. Cuba JPG, PNG atau WebP.')); return null; }
}
function salah(t) { $('n-salah').textContent = t; $('n-salah').hidden = !t; }
async function pilihLatar(e) {
  const f = e.target.files[0]; e.target.value = ''; if (!f) return;
  const i = await buka(f); if (!i) return;
  salah(''); s.latar = i; s.zum = 100; s.px = s.py = 0; latarSimpan = null; seksyen.dataset.keadaan = 'edit'; segar();
}
$('n-latar1').onchange = $('n-latar2').onchange = pilihLatar;
gelongsor('n-kabur', (v) => { s.kabur = v; }); gelongsor('n-gelap', (v) => { s.gelap = v; }); gelongsor('n-zum', (v) => { s.zum = v; });

/* ---------- 2. Teks ---------- */
function tambahTeks() {
  const n = s.teks.length, asal = s.teks.at(-1);
  pilih = { ...M.teks(n), r: 0, isi: n ? tr('Teks baharu') : tr('Tajuk awak'), warna: n ? '#FFFFFF' : '#FFE600', garis: '#000000', garisTebal: 55, bayangWarna: '#000000', bayang: 55, glowWarna: '#FF7A00', glow: 0, ...(asal && { garis: asal.garis, garisTebal: asal.garisTebal }), ...lalai.teks?.[n] };
  s.teks.push(pilih);
}
const GAYA = { warna: ['warna'], outline: ['garis', 'garisTebal', tr('Tebal')], shadow: ['bayangWarna', 'bayang', tr('Kuat')], glow: ['glowWarna', 'glow', tr('Kuat')] };
function cip(senarai, nama, el) {
  el.replaceChildren(...senarai.map((t, i) => { const b = document.createElement('button'); b.type = 'button'; b.textContent = nama(t, i); b.setAttribute('aria-pressed', t === pilih); b.onclick = () => { pilih = t; segar(); }; return b; }));
}
function segarTeks() {
  const t = pilih;
  cip(s.teks, (x) => x.isi.replace(/\s+/g, ' ').slice(0, 14) || tr('Kosong'), $('n-cipteks'));
  $('n-tambahteks').hidden = $('n-dupteks').hidden = s.teks.length >= MAKS_TEKS;
  if ($('n-isi').value !== t.isi) $('n-isi').value = t.isi;
  const g = GAYA[gaya];
  $('n-warna').hidden = $('n-tiru').hidden = $('n-kuatkotak').hidden = !g; $('n-warnabaris').hidden = !g || !warnaTerkini().length; $('n-saizkotak').hidden = !!g;
  if (!g) { letak('n-saizteks', t.saiz); letak('n-putarteks', t.r); return; }
  $('n-kuatkotak').hidden = !g[1];
  if (g[1]) { $('n-kuatnama').textContent = g[2]; $('n-kuat').setAttribute('aria-label', g[2]); letak('n-kuat', t[g[1]]); }
  for (const b of $('n-warna').querySelectorAll('[data-w]')) b.setAttribute('aria-pressed', b.dataset.w === t[g[0]]);
  $('n-warnalain').classList.toggle('aktif', !WARNA.some(([w]) => w === t[g[0]]) && !warnaTerkini().includes(t[g[0]]));
  $('n-terkini').replaceChildren(...warnaTerkini().map((w) => petakWarna(w, tetapWarna, t[g[0]])));
}
function tetapWarna(w) {
  const g = GAYA[gaya]; pilih[g[0]] = w;
  if (g[1] && !pilih[g[1]]) pilih[g[1]] = 50; // memilih warna menghidupkan kesan yang tertutup
  segarTeks(); lukis();
}
$('n-warna').prepend(...WARNA.map(([w, n]) => { const b = document.createElement('button'); b.type = 'button'; b.dataset.w = w; b.style.background = w; b.setAttribute('aria-label', n); b.onclick = () => tetapWarna(w); return b; }));
/* Pemilih warna dan sensor tiru warna. Teks berubah terus semasa memilih; Batal memulangkan warna asal. */
let warnaAsal = null, salinan = null, sensor = { x: W / 2, y: H / 2 }, tarikSensor = null, ditiru = '#FFFFFF';
function cubaWarna(w) { const g = GAYA[gaya]; pilih[g[0]] = w; if (g[1] && !pilih[g[1]]) pilih[g[1]] = 50; lukis(); }
function bukaPemilih(apa) {
  const g = GAYA[gaya];
  warnaAsal ||= { i: pilih, nilai: Object.fromEntries([g[0], g[1]].filter(Boolean).map((k) => [k, pilih[k]])) };
  if (apa === 'warna') bukaWarna(pilih[g[0]], cubaWarna);
  pemilih = apa; segar();
  if (apa === 'tiru') { // salinan gambar yang nampak sekarang, supaya warna yang ditiru tak berubah bila teks bertukar warna
    salinan = kanvasBaru(W, H).getContext('2d', { willReadFrequently: true }); gubah(salinan, 1);
    sensor = { x: W / 2, y: H / 2 }; gerakSensor();
  }
  scrollTo(0, 0);
}
function tamatWarna(guna) {
  if (!pemilih) return;
  const { i, nilai } = warnaAsal, k = Object.keys(nilai)[0];
  if (!guna) Object.assign(i, nilai); else if (i[k] !== nilai[k] && !WARNA.some(([w]) => w === i[k])) catatWarna(i[k]);
  pemilih = warnaAsal = salinan = tarikSensor = null;
}
function gerakSensor() {
  sensor = { x: had(sensor.x, 0, W - 1), y: had(sensor.y, 0, H - 1) };
  const x = Math.round(sensor.x), y = Math.round(sensor.y), t = salinan.getImageData(x, y, 1, 1).data, d = salinan.getImageData(had(x - 1, 0, W - 3), had(y - 1, 0, H - 3), 3, 3).data, j = [0, 0, 0];
  let bil = 0; // purata 3 x 3 piksel melicinkan bintik foto, tapi piksel di seberang tepi warna tak dikira
  for (let n = 0; n < 36; n += 4) if (Math.abs(d[n] - t[0]) + Math.abs(d[n + 1] - t[1]) + Math.abs(d[n + 2] - t[2]) < 45) { bil++; for (let c = 0; c < 3; c++) j[c] += d[n + c]; }
  ditiru = keHex(...j.map((v) => v / bil));
  const e = $('n-sensor'), kaca = $('n-kanta'), c = kaca.getContext('2d'), w = 13 * W / pentas.clientWidth, px = x / W * pentas.clientWidth, py = y / H * pentas.clientHeight;
  c.fillStyle = '#0A1024'; c.fillRect(0, 0, 220, 220); c.imageSmoothingEnabled = false; c.drawImage(salinan.canvas, x - w / 2, y - w / 2, w, w, 0, 0, 220, 220);
  c.lineWidth = 8; c.strokeStyle = '#000'; c.strokeRect(96, 96, 28, 28); c.lineWidth = 4; c.strokeStyle = '#fff'; c.strokeRect(96, 96, 28, 28);
  e.style.left = px + 'px'; e.style.top = py + 'px'; kaca.style.borderColor = ditiru;
  kaca.style.left = had(-47, 4 - px, pentas.clientWidth - px - 98) + 'px'; kaca.style.top = (py > 122 ? -118 : 24) + 'px'; // kanta di atas sensor, atau di bawah bila dekat tepi atas
  $('n-contohtiru').style.background = ditiru; $('n-kodtiru').textContent = ditiru;
  cubaWarna(ditiru);
}
const sensorTurun = (e) => { if (e.button > 0 || tarikSensor) return; e.preventDefault(); try { pentas.setPointerCapture(e.pointerId); } catch { /* penunjuk sudah tiada */ } tarikSensor = { id: e.pointerId, p: titik(e), s: { ...sensor }, x: e.clientX, y: e.clientY }; };
function sensorGerak(e) {
  const t = tarikSensor; if (t?.id !== e.pointerId) return;
  if (!t.jalan && Math.hypot(e.clientX - t.x, e.clientY - t.y) < 6) return;
  t.jalan = true; const p = titik(e); sensor = { x: t.s.x + p.x - t.p.x, y: t.s.y + p.y - t.p.y }; gerakSensor();
}
function sensorNaik(e) { const t = tarikSensor; if (t?.id !== e.pointerId) return; tarikSensor = null; if (!t.jalan && e.type === 'pointerup') { sensor = t.p; gerakSensor(); } }
$('n-warnalain').onclick = () => bukaPemilih('warna');
$('n-tiru').onclick = $('w-tiru').onclick = () => bukaPemilih('tiru');
$('n-batalwarna').onclick = () => { tamatWarna(false); segar(); };
$('n-gunawarna').onclick = () => { if (pemilih === 'warna') cubaWarna(warnaKini()); tamatWarna(true); segar(); };
$('n-isi').oninput = (e) => { pilih.isi = e.target.value; cip(s.teks, (x) => x.isi.replace(/\s+/g, ' ').slice(0, 14) || tr('Kosong'), $('n-cipteks')); lukis(); };
$('n-tambahteks').onclick = () => { tambahTeks(); segar(); $('n-isi').focus({ preventScroll: true }); $('n-isi').select(); };
$('n-dupteks').onclick = () => { // salinan penuh, dialihkan sedikit supaya kedua-duanya nampak
  const [, t] = saizItem(pilih), beza = baris(pilih).baris.length * jarakBaris(pilih) * pilih.saiz, bawah = pilih.y + beza;
  const baru = { ...pilih, padam: pilih.padam?.map((p) => ({ ...p, titik: [...p.titik] })), x: pilih.x, y: bawah + t / 2 <= H ? bawah : had(pilih.y - beza, t / 2, H) };
  s.teks.splice(s.teks.indexOf(pilih) + 1, 0, baru); pilih = baru; segar();
};
for (const r of seksyen.querySelectorAll('input[name=ngaya]')) r.onchange = () => { gaya = r.value; segarTeks(); };
gelongsor('n-kuat', (v) => { pilih[GAYA[gaya][1]] = v; });
gelongsor('n-saizteks', (v) => { pilih.saiz = v; }); gelongsor('n-putarteks', (v) => { pilih.r = v; });

/* ---------- 3. Gambar app ---------- */
const bacaSendiri = () => { try { return JSON.parse(localStorage.getItem(M.simpan)) || []; } catch { return []; } };
let sendiri = bacaSendiri();
const simpanSendiri = () => { try { localStorage.setItem(M.simpan, JSON.stringify(sendiri)); } catch { /* simpanan disekat */ } };
let dipilih = {}; // templat terakhir bagi setiap bilangan gambar
function guna(t) { dipilih[s.app.length] = t; s.app.forEach((a, i) => { const o = t.slot[i]; Object.assign(a, { x: o.x * W, y: o.y * H, t: muatLebar(a, o.t * H), r: o.r }); }); }
// Gambar melintang dalam poster menegak: kecilkan supaya lebarnya muat.
const muatLebar = (a, t) => (iaPoster() && a.jenis === 'asal' ? Math.min(t, 0.86 * W * a.img.height / a.img.width) : t);
const JENIS = [['kiri', tr('Tangan kiri')], ['kanan', tr('Tangan kanan')], ['bingkai', tr('Bingkai telefon')], ['asal', tr('Tanpa bingkai')]];
let jenisAkhir = lalai.app?.[1]?.[0]?.jenis || 'kiri';
fotoTangan.onload = () => { if (langkah === 'app') segarJenis(); lukis(); };
/** Kad jenis menunjukkan screenshot pengguna sendiri. "Tanpa bingkai" hanya untuk gambar lutsinar. */
function segarJenis() {
  const kini = pilih?.jenis || jenisAkhir;
  $('n-jenis').replaceChildren(...JENIS.filter(([j]) => j !== 'asal' || iaPoster() || (pilih?.img && pilih.lutsinar)).map(([j, nama]) => {
    const b = document.createElement('button'), k = kanvasBaru(220, 250), c = k.getContext('2d');
    c.fillStyle = '#C9D6F5'; c.fillRect(0, 0, 220, 250);
    if (j !== 'asal' || pilih?.img) lukisApp(c, { img: pilih?.img, jenis: j, x: 110, y: j === 'asal' ? 125 : 110, t: j === 'asal' ? Math.min(180, 190 * pilih.img.height / pilih.img.width) : 180, r: 0 }, 1);
    b.type = 'button'; b.append(k, j === 'asal' && iaPoster() ? tr('Gambar biasa') : nama); b.setAttribute('aria-pressed', j === kini);
    b.onclick = () => { if (j !== 'asal') jenisAkhir = j; if (pilih) pilih.jenis = j; segarApp(); lukis(); };
    return b;
  }));
}
function segarApp() {
  const n = s.app.length;
  cip(s.app, (_, i) => tr('Gambar {0}', i + 1), $('n-cipapp'));
  $('n-tambahapp').hidden = n >= MAKS_APP; $('n-tambahapp').firstChild.textContent = n ? tr('Tambah') : M.pilihApp; $('n-tambahapp').classList.toggle('btn', !n);
  $('n-appada').hidden = $('n-alatapp').hidden = !n; $('n-ajakgambar').hidden = !iaPoster() || n > 0;
  const senarai = [...M.susunan, ...sendiri].filter((t) => t.slot.length === Math.max(1, n));
  segarJenis();
  $('n-templat').replaceChildren(...senarai.map((t) => {
    const b = document.createElement('button'), milik = sendiri.includes(t), [kw, kh] = iaPoster() ? [90, 113] : [160, 90], k = kanvasBaru(kw, kh), c = k.getContext('2d');
    c.fillStyle = '#1747D1'; c.fillRect(0, 0, kw, kh);
    t.slot.forEach((o) => { c.save(); c.translate(o.x * kw, o.y * kh); c.rotate(o.r * Math.PI / 180); c.fillStyle = '#fff'; c.strokeStyle = '#0B1F5E'; c.lineWidth = 2.5; const h = o.t * kh, w = h * 0.5; c.beginPath(); c.roundRect(-w / 2, -h / 2, w, h, 5); c.fill(); c.stroke(); c.restore(); });
    b.type = 'button'; b.append(k, t.nama); b.disabled = !n; b.setAttribute('aria-pressed', n > 0 && dipilih[n] === t);
    b.onclick = () => { guna(t); $('n-buangtemplat').hidden = !milik; $('n-buangtemplat').onclick = () => { sendiri.splice(sendiri.indexOf(t), 1); simpanSendiri(); dipilih[n] = null; segar(); }; segar(); };
    return b;
  }));
  $('n-buangtemplat').hidden = !sendiri.includes(dipilih[n]);
  if (!pilih) return;
  letak('n-saizapp', pilih.t / H * 100); letak('n-putarapp', pilih.r);
  $('n-bayangapp').checked = pilih.bayang;
}
$('n-app').onchange = async (e) => {
  const ada = s.app.length;
  const fail = [...e.target.files].slice(0, MAKS_APP - s.app.length); e.target.value = '';
  for (const f of fail) {
    const milik = s; let img = await buka(f), asal = null, kotak = null; if (!img) continue;
    if (iaPoster()) { const h = await potong(img); if (!h || s !== milik) continue; asal = img; ({ img, kotak } = h); }
    salah(''); pilih = { img, x: W / 2, y: H / 2, t: H * 0.8, r: 0, jenis: /png|webp/.test(f.type) && lutsinar(img) ? 'asal' : jenisAkhir, bayang: true }; pilih.lutsinar = pilih.jenis === 'asal'; if (iaPoster()) Object.assign(pilih, { jenis: 'asal', asal, kotak }); s.app.push(pilih);
  }
  if (s.app.length === ada) return;
  const n = s.app.length, d = lalai.app?.[n];
  if (d && !dipilih[n]) {
    const baru = n - ada;
    s.app.forEach((a, i) => { const { jenis, ...o } = d[i]; Object.assign(a, o); if (i >= n - baru && !a.lutsinar && jenis !== 'asal' && !iaPoster()) a.jenis = jenis; a.t = muatLebar(a, a.t); });
    segar(); return;
  }
  guna(dipilih[n] || [...M.susunan, ...sendiri].find((t) => t.slot.length === s.app.length)); segar();
};
function lutsinar(i) { const k = kanvasBaru(24, 24), c = k.getContext('2d'); c.drawImage(i, 0, 0, 24, 24); const d = c.getImageData(0, 0, 24, 24).data; let n = 0; for (let j = 3; j < d.length; j += 4) n += d[j] < 40; return n > 40; }
gelongsor('n-saizapp', (v) => { pilih.t = v / 100 * H; }); gelongsor('n-putarapp', (v) => { pilih.r = v; });
$('n-bayangapp').onchange = (e) => { pilih.bayang = e.target.checked; lukis(); };
$('n-simpantemplat').onclick = () => {
  const b = (v) => Math.round(v * 1000) / 1000, t = { nama: tr('Templat saya {0}', sendiri.length + 1), slot: s.app.map((a) => ({ x: b(a.x / W), y: b(a.y / H), t: b(a.t / H), r: Math.round(a.r) })) };
  sendiri.push(t); dipilih[s.app.length] = t; simpanSendiri(); segar();
  $('n-templat').lastElementChild.scrollIntoView({ inline: 'end', block: 'nearest' });
};

// Tukar gambar sahaja. Kedudukan, putaran dan ruang yang diambil kekal.
$('n-tukarapp').onchange = async (e) => {
  const f = e.target.files[0], a = pilih; e.target.value = ''; if (!f) return;
  const img = await buka(f); if (!img) return;
  if (!iaPoster()) { // telefon: skrin baharu dalam bingkai yang sama. Gambar tanpa bingkai: muat dalam ruang yang sama
    const [w, t] = saizItem(a); if (a.jenis === 'asal') a.t = Math.min(t, w * img.height / img.width); else a.lutsinar = lutsinar(img);
    a.img = img; salah(''); segar(); return;
  }
  const [w, t] = saizItem(a), h = await potong(img, { nisbahSama: w / t }); if (!h) return;
  a.t = Math.min(t, w * h.img.height / h.img.width); Object.assign(a, { jenis: 'asal', asal: img, kotak: h.kotak, img: h.img }); salah(''); segar();
};
$('n-cropapp').onclick = async () => {
  const a = pilih, penuh = a.asal || a.img, lama = a.kotak || { x: 0, y: 0, w: penuh.width, h: penuh.height }, h = await potong(penuh, { kotak: lama }); if (!h) return;
  a.t = had(a.t * h.kotak.h / lama.h, M.minApp / 100 * H, 1.8 * H); Object.assign(a, { jenis: 'asal', asal: penuh, kotak: h.kotak, img: h.img }); segar(); // skala kekal, hanya bahagian yang dipotong berubah
};

/* ---------- Ikon (poster sahaja) ---------- */
const IKON = [['klik-jari', tr('Jari klik'), 'webp'], ['klik-kursor', tr('Kursor klik'), 'svg'], ['klik-bulat', tr('Bulatan'), 'svg']].map(([id, nama, jenis]) => ({ id, nama, url: `ikon/${id}.${jenis}` }));
let ikonSendiri = null;
const fotoDari = async (url) => { const i = new Image(); i.src = url; await i.decode(); return i; };
async function muatIkon() {
  if (ikonSendiri) return;
  ikonSendiri = [];
  try { for (const r of await semua('ikon')) ikonSendiri.push({ id: r.id, nama: r.nama, url: URL.createObjectURL(r.blob) }); } catch { /* simpanan disekat */ }
  if (langkah === 'ikon') segarIkon();
}
async function tambahIkon(o) {
  if (s.ikon.length >= MAKS_IKON) return;
  const milik = s, img = o.img ||= await fotoDari(o.url), n = milik.ikon.length;
  pilih = { img, ikon: o.id, jenis: 'asal', x: W * 0.7, y: H * 0.72, t: H * 0.2, r: 0, bayang: true, ...(lalai.ikon?.[n] || (n && { x: W / 2, y: H / 2 })) };
  milik.ikon.push(pilih); segar();
}
function segarIkon() {
  const n = s.ikon.length;
  cip(s.ikon, (_, i) => tr('Ikon {0}', i + 1), $('n-cipikon')); $('n-cipikon').parentElement.hidden = !n;
  $('n-pustaka').replaceChildren(...[...IKON, ...(ikonSendiri || [])].map((o) => {
    const b = document.createElement('button'), i = document.createElement('img');
    b.type = 'button'; i.src = o.url; i.alt = ''; b.setAttribute('aria-label', tr('Tambah ikon: {0}', o.nama)); b.disabled = n >= MAKS_IKON; b.append(i); b.onclick = () => tambahIkon(o); return b;
  }), $('n-pustaka').lastElementChild);
  $('n-ikonada').hidden = !pilih;
  if (!pilih) return;
  letak('n-saizikon', pilih.t / H * 100); letak('n-putarikon', pilih.r); $('n-bayangikon').checked = pilih.bayang;
  $('n-padamikon').hidden = !ikonSendiri?.some((o) => o.id === pilih.ikon);
}
$('n-ikon').onchange = async (e) => {
  const f = e.target.files[0]; e.target.value = ''; if (!f) return;
  const img = await buka(f); if (!img) return;
  const blob = await keFail(img, 800), o = { nama: f.name.replace(/\.[^.]+$/, ''), url: URL.createObjectURL(blob) };
  try { o.id = await simpanBersama('ikon', { nama: o.nama, blob }); salah(''); } catch { o.id = `s${Date.now()}`; salah(tr('Ikon boleh diguna sekarang, tapi pelayar tak benarkan ia disimpan.')); }
  ikonSendiri.push(o); tambahIkon(o);
};
gelongsor('n-saizikon', (v) => { pilih.t = v / 100 * H; }); gelongsor('n-putarikon', (v) => { pilih.r = v; });
$('n-bayangikon').onchange = (e) => { pilih.bayang = e.target.checked; lukis(); };
$('n-padamikon').onclick = async () => { const id = pilih.ikon; ikonSendiri = ikonSendiri.filter((o) => o.id !== id); segar(); try { await buangBersama('ikon', id); } catch { /* sudah tiada */ } };

/* ---------- Templat poster: seluruh reka bentuk, disimpan dalam telefon ---------- */
let templat = null, templatKini = null; // semua rekod kedua-dua alat; rekod yang sedang digunakan
const milikAlat = () => (templat || []).filter((r) => (r.jenis || 'poster') === M.benda);
async function keFail(img, maks) {
  const w = img.naturalWidth || img.width, h = img.naturalHeight || img.height, k = Math.min(1, maks / Math.max(w, h)), c = kanvasBaru(w * k, h * k), x = c.getContext('2d');
  x.imageSmoothingQuality = 'high'; x.drawImage(img, 0, 0, c.width, c.height); return keBlob(c, 'image/webp', 0.9);
}
async function muatTemplat() {
  if (templat) return;
  templat = [];
  try { templat = await semua('templat'); } catch { /* simpanan disekat */ }
  segarTemplat(); tukarTemplatLama();
}
/** Muatkan reka bentuk 1080 x 1920 ke dalam 1080 x 1350. Kandungan dikecilkan hanya jika perlu, susunannya kekal, dan benda yang rapat ke tepi terus rapat ke tepi. */
function tukarSaiz(x, dari = LAMA) {
  const item = [...x.app, ...x.teks, ...x.ikon], k0 = Math.max(W / x.latar.width, dari / x.latar.height), k1 = Math.max(W / x.latar.width, H / x.latar.height); x.px *= k1 / k0; x.py *= k1 / k0; if (!item.length) return x;
  const petak = item.map(kotakNampak), atas = Math.max(0, Math.min(...petak.map((p) => p.y - p.h / 2))), bawah = Math.min(dari, Math.max(...petak.map((p) => p.y + p.h / 2))), tinggi = Math.max(1, bawah - atas), a = atas, b = dari - bawah;
  const k = Math.min(1, (H - Math.min(a, 48) - Math.min(b, 48)) / tinggi), mula = a + b > 0 ? (H - tinggi * k) * a / (a + b) : 0;
  item.forEach((i, n) => {
    const p = petak[n], kiri = p.x - p.w / 2, kanan = p.x + p.w / 2, susunan = i.img ? null : baris(i).baris.join('\n');
    i.x = kiri <= 2 && kanan < W - 2 ? (kiri + p.w / 2) * k : kanan >= W - 2 && kiri > 2 ? W - (W - p.x) * k : W / 2 + (p.x - W / 2) * k; i.y = mula + (i.y - atas) * k;
    if (i.img) i.t *= k; else { i.saiz *= k; if (baris(i).baris.join('\n') !== susunan) i.isi = susunan; } // baris teks kekal terbahagi di tempat yang sama
  });
  return x;
}
/** Templat lama ditukar sekali sahaja, termasuk gambar kecilnya. Susunan asal disimpan dalam rekaLama. */
let sedangTukar = false;
async function tukarTemplatLama() {
  if (sedangTukar || !iaPoster()) return; const lama = milikAlat().filter((r) => r.reka?.H !== H); if (!lama.length) return; sedangTukar = true; let ubah = false;
  await document.fonts.load(`100px ${FON}`).catch(() => {});
  for (const r of lama) {
    try {
      const x = await bukaReka(r); if (!iaPoster()) break; if (!templat.includes(r) || r.reka.H === H) continue;
      const k = kanvasBaru(270, 338), simpan = [s, pilih, latarSimpan, padam]; try { s = x; pilih = null; latarSimpan = null; padam = false; gubah(k.getContext('2d'), 270 / W); } finally { [s, pilih, latarSimpan, padam] = simpan; }
      const kecil = await keBlob(k, 'image/jpeg', 0.85); if (!templat.includes(r) || r.reka.H === H) continue;
      if (r.url) URL.revokeObjectURL(r.url); Object.assign(r, { kecil, url: '', rekaLama: r.reka, reka: rekaDari(x), ...(r.masa && { masa: r.masa + 1 }) }); // masa + 1: templat yang dibuang atau diubah di device lain tetap menang
      const { url, ...rekod } = r; await letakRekod('templat', rekod); ubah = true;
      for (const g of [x.latar, ...x.app.map((a) => a.img), ...x.ikon.map((a) => a.img)]) g.close?.();
    } catch (e) { console.warn('tukar templat', e); } // cuba lagi nanti; gunaTemplat tetap menukarnya semasa dibuka
  }
  sedangTukar = false; if (ubah) { segarTemplat(); dispatchEvent(new Event('setempat-ubah')); }
}
/** Tekan biasa atau tekan lama (setengah saat). Klik kanan dan kekunci Delete juga dikira tekan lama. */
function tekanLama(b, klik, lama) {
  let masa = 0, mula = null, sudah = false;
  const henti = () => { clearTimeout(masa); masa = 0; b.classList.remove('ditekan'); };
  const cetus = () => { henti(); if (sudah) return; sudah = true; navigator.vibrate?.(15); lama(); };
  b.onpointerdown = (e) => { sudah = false; if (e.button) return; mula = [e.clientX, e.clientY]; b.classList.add('ditekan'); masa = setTimeout(cetus, 500); };
  b.onpointermove = (e) => { if (masa && Math.hypot(e.clientX - mula[0], e.clientY - mula[1]) > 10) henti(); };
  b.onpointerup = b.onpointercancel = b.onpointerleave = henti;
  b.oncontextmenu = (e) => { e.preventDefault(); cetus(); };
  b.onkeydown = (e) => { sudah = false; if (e.key === 'Delete') lama(); };
  b.onclick = () => { if (sudah) { sudah = false; return; } klik(); };
}
/* Tekan lama pada templat: duplikat atau buang. */
const menuT = $('n-menu'), dialogS = $('n-dialogsalin'); let dipegang = null; jagaSentuhan(menuT);
function bukaMenuTemplat(r) { dipegang = r; $('n-imejmenu').src = r.url; $('n-namamenu').textContent = r.nama; bukaBorang(menuT); }
$('n-batalmenu').onclick = () => menuT.close(); menuT.onclick = (e) => { if (e.target === menuT) menuT.close(); };
$('n-buangmenu').onclick = () => { menuT.close(); tanyaBuang(dipegang); };
/** "Thumbnail 2" jadi "Thumbnail 2 salinan", kemudian "Thumbnail 2 salinan 2". */
function namaSalinan(nama) { const ada = new Set(milikAlat().map((r) => r.nama.toLowerCase())), asas = tr('{0} salinan', nama.slice(0, 28)); let n = asas; for (let i = 2; ada.has(n.toLowerCase()); i++) n = `${asas} ${i}`; return n; }
$('n-duplikat').onclick = () => { menuT.close(); $('n-imejsalin').src = dipegang.url; $('n-namasalin').value = namaSalinan(dipegang.nama); $('n-gagalsalin').hidden = true; bukaBorang(dialogS); };
$('n-namasalin').onfocus = (e) => e.target.select();
$('n-batalsalin').onclick = () => dialogS.close(); dialogS.onclick = (e) => { if (e.target === dialogS) dialogS.close(); };
$('n-borangsalin').onsubmit = async (e) => {
  e.preventDefault(); const r = dipegang, b = $('n-sahsalin'); if (b.disabled) return; b.disabled = true;
  try {
    const { nama, kecil, jenis, latar, app, ikon, reka } = r, baru = { nama: $('n-namasalin').value.trim() || namaSalinan(nama), kecil, jenis, latar, app: [...app], ikon: [...ikon], reka: structuredClone(reka) };
    baru.id = await simpanBersama('templat', baru); templat.push(baru); dialogS.close(); segarTemplat();
    const j = $('n-senaraitemplat').lastElementChild; j.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); j.focus({ preventScroll: true }); $('n-statussalin').textContent = tr('"{0}" disimpan.', baru.nama);
  } catch (x) { console.warn(x); $('n-gagalsalin').hidden = false; }
  b.disabled = false;
};
let akanBuang = null, sentuhBaharu = false;
function tanyaBuang(r) {
  akanBuang = r; $('n-imejbuang').src = r.url; $('n-tanyabuang').textContent = tr('Buang "{0}"?', r.nama); $('n-gagalbuang').hidden = true;
  $('n-kesanbuang').textContent = sambungan() ? tr('Templat ini akan hilang di semua device awak. Ia tak boleh dipulihkan.') : tr('Templat ini tak boleh dipulihkan.');
  sentuhBaharu = false; $('n-dialogbuang').showModal(); $('n-batalbuang').focus();
}
// Jari yang diangkat selepas tekan lama menghasilkan klik pada dialog. Abaikan selagi tiada sentuhan baharu di dalamnya.
$('n-dialogbuang').addEventListener('pointerdown', () => { sentuhBaharu = true; }, true);
$('n-dialogbuang').addEventListener('click', (e) => { if (e.detail && !sentuhBaharu) { e.stopPropagation(); e.preventDefault(); } }, true);
$('n-batalbuang').onclick = () => $('n-dialogbuang').close();
$('n-dialogbuang').onclick = (e) => { if (e.target === e.currentTarget) e.currentTarget.close(); };
$('n-sahbuang').onclick = async () => {
  const r = akanBuang, b = $('n-sahbuang'); b.disabled = true;
  try {
    await buangBersama('templat', r.id);
    templat.splice(templat.indexOf(r), 1); if (templatKini === r) templatKini = null; $('n-dialogbuang').close(); segarTemplat(); URL.revokeObjectURL(r.url);
  } catch (e) { console.warn(e); $('n-gagalbuang').textContent = tr('Templat tak dapat dibuang. Cuba lagi.'); $('n-gagalbuang').hidden = false; }
  b.disabled = false;
};
function segarTemplat() {
  const senarai = milikAlat(), ada = !!senarai.length;
  $('n-templatkosong').hidden = ada; $('n-petuabuang').hidden = !ada;
  $('n-senaraitemplat').replaceChildren(...senarai.map((r) => {
    const b = document.createElement('button'), i = document.createElement('img');
    r.url ||= URL.createObjectURL(r.kecil); i.src = r.url; i.alt = ''; i.draggable = false; b.type = 'button'; b.append(i, r.nama); tekanLama(b, () => gunaTemplat(r), () => bukaMenuTemplat(r)); return b;
  }));
  $('n-kemastemplat').hidden = $('n-hapustemplat').hidden = !templatKini;
  if (templatKini) $('n-kemastemplat').textContent = tr('Kemas kini "{0}"', templatKini.nama);
}
async function bukaReka(r) {
  const d = r.reka, baru = { ...awal(), ...d.latar };
  baru.latar = await createImageBitmap(r.latar);
  baru.teks = d.teks.map((t) => ({ ...t }));
  baru.app = await Promise.all(d.app.map(async (a, i) => ({ ...a, img: await createImageBitmap(r.app[i]) })));
  baru.ikon = await Promise.all(d.ikon.map(async (a, i) => ({ ...a, img: r.ikon[i] ? await createImageBitmap(r.ikon[i]) : await fotoDari(IKON.find((o) => o.id === a.ikon).url) })));
  if (iaPoster() && d.H !== H) { await document.fonts.load(`100px ${FON}`).catch(() => {}); tukarSaiz(baru, d.H); }
  return baru;
}
async function gunaTemplat(r) {
  let baru; try { baru = await bukaReka(r); } catch (e) { console.warn(e); salah(tr('Templat ini tak dapat dibuka.')); return; }
  s = baru; pilih = null; latarSimpan = null; templatKini = r; dipilih = {}; salah('');
  if (s.app.some((a) => a.jenis === 'kiri' || a.jenis === 'kanan')) fotoTangan.src ||= 'gambar/tangan.webp';
  $('n-namatemplat').value = ''; notaTemplat(''); seksyen.dataset.keadaan = 'edit'; pergi('latar'); scrollTo(0, 0);
}
const notaTemplat = (t) => { $('n-notatemplat').textContent = t; $('n-notatemplat').hidden = !t; };
const GAMBAR = ['x', 'y', 't', 'r', 'jenis', 'bayang', 'lutsinar'];
// Calitan eraser tak disimpan: ia dibuat untuk gambar dan teks yang lama. H menandakan ukuran poster.
const rekaDari = (x) => ({ ...(iaPoster() && { H }), latar: petik(x, ['kabur', 'gelap', 'zum', 'px', 'py']), teks: x.teks.map((t) => petik(t, ['isi', ...STAIL])), app: x.app.map((a) => petik(a, GAMBAR)), ikon: x.ikon.map((a) => petik(a, [...GAMBAR, 'ikon'])) });
async function simpanTemplat(lama) {
  const [kw, kh] = iaPoster() ? [270, 338] : [480, 270], k = kanvasBaru(kw, kh), tajam = iaPoster() ? 1 : 1.5; // thumbnail dieksport hingga 4K
  k.getContext('2d').drawImage(kanvas, 0, 0, kw, kh);
  const nama = $('n-namatemplat').value.trim() || lama?.nama || s.teks[0]?.isi.replace(/\s+/g, ' ').trim().slice(0, 30) || tr('Templat');
  try {
    const r = {
      nama, kecil: await keBlob(k, 'image/jpeg', 0.85), jenis: M.benda, latar: await keFail(s.latar, 2560 * tajam),
      app: await Promise.all(s.app.map((a) => keFail(a.img, 1920 * tajam))),
      ikon: await Promise.all(s.ikon.map((a) => (IKON.some((o) => o.id === a.ikon) ? null : keFail(a.img, 800)))),
      reka: rekaDari(s),
    };
    if (lama) r.id = lama.id;
    r.id = await simpanBersama('templat', r);
    if (lama) { URL.revokeObjectURL(lama.url); templat.splice(templat.indexOf(lama), 1, r); } else templat.push(r);
    templatKini = r; $('n-namatemplat').value = ''; segarTemplat(); notaTemplat(tr(iaPoster() ? '"{0}" disimpan. Ia ada di skrin mula Poster TikTok.' : '"{0}" disimpan. Ia ada di skrin mula Thumbnail YouTube.', nama));
  } catch (e) { console.warn(e); notaTemplat('Templat tak dapat disimpan. Semak ruang telefon, atau sama ada awak guna mod Incognito.'); }
}
$('n-simpanreka').onclick = () => simpanTemplat();
$('n-kemastemplat').onclick = () => simpanTemplat(templatKini);
let sahHapus;
$('n-hapustemplat').onclick = async () => {
  const b = $('n-hapustemplat'), asal = tr('Buang templat ini');
  if (!sahHapus) { b.textContent = tr('Tekan lagi untuk buang templat'); sahHapus = setTimeout(() => { sahHapus = 0; b.textContent = asal; }, 4000); return; }
  clearTimeout(sahHapus); sahHapus = 0; b.textContent = asal;
  const r = templatKini; templatKini = null; templat.splice(templat.indexOf(r), 1); segarTemplat(); notaTemplat(tr(`Templat dibuang. ${Benda()} ini masih ada.`));
  try { await buangBersama('templat', r.id); } catch { /* sudah tiada */ }
};

/* ---------- Undur dan buat semula: satu sejarah bagi setiap alat, hanya selagi app terbuka ---------- */
const sejarah = {}, RALIT = ['kabur', 'gelap', 'zum', 'px', 'py'], HAD_SEJARAH = 60; let tundaSejarah = 0;
const salinS = (x) => ({ ...petik(x, RALIT), latar: x.latar, teks: structuredClone(x.teks), app: x.app.map((a) => ({ ...a })), ikon: x.ikon.map((a) => ({ ...a })) });
const tandaS = (x) => JSON.stringify([petik(x, RALIT), x.teks, x.app.map(tanpaImg), x.ikon.map(tanpaImg), noImg(x.latar), x.app.map((a) => noImg(a.img)), x.ikon.map((a) => noImg(a.img))]);
function jadualSejarah() { clearTimeout(tundaSejarah); if (s.latar) tundaSejarah = setTimeout(catatSejarah, 350); segarSejarah(); }
function catatSejarah() {
  clearTimeout(tundaSejarah); if (!s.latar) return;
  if (jari.size || pemilih || padam) { tundaSejarah = setTimeout(catatSejarah, 350); return; } // tunggu gerakan, warna atau eraser selesai
  let h = sejarah[M.benda]; const tanda = tandaS(s);
  if (h?.s !== s) h = sejarah[M.benda] = { s, senarai: [], i: -1 }; // gambar baharu, templat atau draf lain
  if (h.senarai[h.i]?.tanda === tanda) return;
  h.senarai.splice(h.i + 1); h.senarai.push({ tanda, isi: salinS(s) }); if (h.senarai.length > HAD_SEJARAH) h.senarai.shift();
  h.i = h.senarai.length - 1; segarSejarah();
}
function lompatSejarah(d) {
  catatSejarah(); const h = sejarah[M.benda], r = h?.senarai[h.i + d]; if (!r || h.s !== s) return;
  const kumpulan = ['teks', 'app', 'ikon'].find((k) => s[k].includes(pilih)), n = kumpulan ? s[kumpulan].indexOf(pilih) : -1;
  h.i += d; Object.assign(s, salinS(r.isi)); pilih = s[kumpulan]?.[Math.min(n, s[kumpulan].length - 1)] || s[langkah]?.[0] || null;
  if (langkah === 'teks' && !pilih) langkah = 'latar';
  segar();
}
function segarSejarah() {
  const h = sejarah[M.benda], sah = h?.s === s;
  $('n-ubah').hidden = !s.latar || padam || !!pemilih; $('n-undur').disabled = !(sah && h.i > 0); $('n-buatsemula').disabled = !(sah && h.i < h.senarai.length - 1);
}
$('n-undur').onclick = () => lompatSejarah(-1);
$('n-buatsemula').onclick = () => lompatSejarah(1);
addEventListener('keydown', (e) => {
  if (!(e.ctrlKey || e.metaKey) || seksyen.hidden || $('n-ubah').hidden || e.target.matches('input[type=text],textarea') || document.querySelector('dialog[open]')) return;
  const k = e.key.toLowerCase(), d = k === 'z' ? (e.shiftKey ? 1 : -1) : k === 'y' ? 1 : 0; if (d) { e.preventDefault(); lompatSejarah(d); }
});

/* ---------- Draf: kerja semasa disimpan sendiri dalam peranti ini, satu bagi setiap alat ---------- */
let draf = {}, tundaDraf = 0;
const giliranDraf = { thumbnail: 0, poster: 0 };
const bloban = new WeakMap(), tandaDraf = { thumbnail: '', poster: '' }, tanpaImg = ({ img, ...a }) => a;
const keBlobSekali = (img, maks) => { if (!bloban.has(img)) bloban.set(img, keFail(img, maks)); return bloban.get(img); };
const nomborImg = new WeakMap(); let bilImg = 0;
const noImg = (i) => { if (!nomborImg.has(i)) nomborImg.set(i, ++bilImg); return nomborImg.get(i); };
function jadualDraf() { if (!s.latar) return; clearTimeout(tundaDraf); tundaDraf = setTimeout(simpanDraf, 1200); }
async function simpanDraf() {
  clearTimeout(tundaDraf); tundaDraf = 0; if (!s.latar) return;
  const id = M.benda, kini = s, reka = JSON.parse(JSON.stringify({ ...(iaPoster() && { H }), ...petik(s, ['kabur', 'gelap', 'zum', 'px', 'py']), langkah, teks: s.teks, app: s.app.map(tanpaImg), ikon: s.ikon.map(tanpaImg) }));
  const tanda = JSON.stringify([{ ...reka, langkah: 0 }, noImg(s.latar), s.app.map((a) => noImg(a.img)), s.ikon.map((a) => noImg(a.img))]);
  if (tanda === tandaDraf[id]) return;
  const g = ++giliranDraf[id], [kw, kh] = iaPoster() ? [180, 225] : [320, 180], k = kanvasBaru(kw, kh), tajam = iaPoster() ? 1 : 1.5;
  k.getContext('2d').drawImage(kanvas, 0, 0, kw, kh);
  try {
    const r = { id, masa: Date.now(), reka, kecil: await keBlob(k, 'image/jpeg', 0.8), latar: await keBlobSekali(kini.latar, 2560 * tajam), app: await Promise.all(kini.app.map((a) => keBlobSekali(a.img, 1920 * tajam))), ikon: await Promise.all(kini.ikon.map((a) => (IKON.some((o) => o.id === a.ikon) ? null : keBlobSekali(a.img, 800)))) };
    if (g !== giliranDraf[id]) return; // ada perubahan lebih baharu, atau draf sudah dibuang
    await letakRekod('draf', r); draf[id] = r; tandaDraf[id] = tanda;
  } catch (e) { console.warn('draf', e); }
}
async function buangDraf(id = M.benda) {
  giliranDraf[id]++; clearTimeout(tundaDraf); tundaDraf = 0; delete draf[id]; tandaDraf[id] = ''; segarDraf();
  try { const lama = (await semua('draf')).find((x) => x.id === id); await buangRekod('draf', id); if (lama) await buangDrafBersama(id, lama.masa); } catch { /* simpanan disekat */ }
}
function segarDraf() {
  const r = draf[M.benda]; $('n-draf').hidden = !r; if (!r) return;
  r.url ||= URL.createObjectURL(r.kecil); $('n-drafgambar').src = r.url;
  $('n-drafmasa').textContent = tr('Disimpan {0}', new Date(r.masa).toLocaleString(bahasa === 'en' ? 'en-GB' : 'ms-MY', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }));
}
async function sambungDraf() {
  const r = draf[M.benda], m = M; if (!r) return;
  const gambar = async (blob, maks) => { const i = await createImageBitmap(blob); bloban.set(i, Promise.resolve(blob)); return i; }, d = r.reka, baru = { ...awal(), ...petik(d, ['kabur', 'gelap', 'zum', 'px', 'py']) };
  try {
    baru.latar = await gambar(r.latar); baru.teks = d.teks;
    baru.app = await Promise.all(d.app.map(async (a, i) => ({ ...a, img: await gambar(r.app[i]) })));
    baru.ikon = await Promise.all(d.ikon.map(async (a, i) => ({ ...a, img: r.ikon[i] ? await gambar(r.ikon[i]) : await fotoDari(IKON.find((o) => o.id === a.ikon).url) })));
    if (m === MOD.poster && d.H !== m.H) { await document.fonts.load(`100px ${FON}`).catch(() => {}); if (M === m) tukarSaiz(baru, d.H); }
  } catch (e) { console.warn(e); salah(tr('Kerja ini tak dapat dibuka.')); return; }
  if (M !== m) return;
  s = baru; pilih = null; latarSimpan = null; templatKini = null; dipilih = {}; salah('');
  if (s.app.some((a) => a.jenis === 'kiri' || a.jenis === 'kanan')) fotoTangan.src ||= 'gambar/tangan.webp';
  seksyen.dataset.keadaan = 'edit'; pergi(M.langkah[d.langkah] ? d.langkah : 'latar'); scrollTo(0, 0);
}
$('n-sambungdraf').onclick = sambungDraf;
$('n-buangdraf').onclick = () => buangDraf();
document.addEventListener('visibilitychange', () => { if (document.hidden && tundaDraf) simpanDraf(); });
// Draf dihantar ke device lain selepas keluar dari alat, bukan pada setiap perubahan, supaya repo tak cepat membesar
let drafDihantar = ''; const masaDraf = () => Object.values(draf).map((r) => r.masa).join();
addEventListener('hashchange', async () => { if (['#thumbnail', '#poster'].includes(location.hash.split('/')[0])) return; if (tundaDraf) await simpanDraf(); const m = masaDraf(); if (m !== drafDihantar) { drafDihantar = m; dispatchEvent(new Event('setempat-ubah')); } });
semua('draf').then((x) => { for (const r of x) draf[r.id] ||= r; drafDihantar = masaDraf(); segarDraf(); }, () => {});

/* ---------- 4. Simpan ---------- */
async function eksport() {
  await document.fonts.load(`100px ${FON}`);
  if (s.app.some((a) => a.jenis === 'kiri' || a.jenis === 'kanan')) await fotoTangan.decode();
  const S = iaPoster() ? 1 : Number(saizEksport()), k = kanvasBaru(W * S, H * S);
  gubah(k.getContext('2d', { alpha: false }), S);
  let blob;
  for (const m of [0.93, 0.88, 0.8, 0.7, 0.6, 0.45, 0.3]) { blob = await keBlob(k, 'image/jpeg', m); if (blob.size <= M.bait) break; }
  const nama = (s.teks[0]?.isi || M.benda).toLowerCase().replace(/[^\p{L}\p{N}]+/gu, '-').replace(/^-|-$/g, '').slice(0, 50) || 'reka';
  $('n-nota').textContent = `${k.width} × ${k.height}, ${(blob.size / 1e6).toFixed(1)} MB.`;
  return { blob, nama: `${M.benda}-${nama}.jpg` };
}
const kongsi = pasangKongsi($('n-kongsi'), async () => [await eksport()]);
$('n-turun').onclick = async () => { $('n-turun').disabled = true; try { const h = await eksport(); muatTurun(h.blob, h.nama); turunSiap = s; segar(); } finally { $('n-turun').disabled = false; } };
/** Balik ke skrin mula alat. Kerja tadi kekal sebagai Kerja terakhir. */
function tutupReka() {
  const simpan = simpanDraf(); s = awal(); pilih = null; latarSimpan = null; dipilih = {}; templatKini = null; notaTemplat(''); $('n-namatemplat').value = ''; $('n-nota').textContent = '';
  seksyen.dataset.keadaan = 'mula'; pergi('latar'); scrollTo(0, 0); simpan.then(segarDraf);
}
$('n-tutup').onclick = tutupReka;
/* Skrin edit ada laluan sendiri (#poster/edit), jadi butang back membawa ke skrin mula alat, bukan terus ke skrin utama.
   history.state.reka menandakan skrin sebelum ini ialah skrin mula alat yang sama. */
let tungguLaluan = false; addEventListener('hashchange', () => { tungguLaluan = false; });
function selarasLaluan() {
  const asas = `#${M.benda}`, edit = seksyen.dataset.keadaan === 'edit'; if (tungguLaluan || seksyen.hidden) return;
  if (edit && location.hash === asas) { location.hash = `${asas}/edit`; history.replaceState({ reka: 1 }, ''); } else if (!edit && location.hash === `${asas}/edit`) {
    if (history.state?.reka) { tungguLaluan = true; history.back(); } else { history.replaceState(null, '', asas); document.querySelector('.balik').href = '#utama'; }
  }
}
for (const r of seksyen.querySelectorAll('input[name=nsaiz]')) r.onchange = () => { kongsi.semula(); $('n-nota').textContent = ''; };
/* ---------- Default ---------- */
const STAIL = ['x', 'y', 'r', 'saiz', 'warna', 'garis', 'garisTebal', 'bayangWarna', 'bayang', 'glowWarna', 'glow'];
const petik = (o, k) => Object.fromEntries(k.map((x) => [x, typeof o[x] === 'number' ? Math.round(o[x] * 10) / 10 : o[x]]));
const ISI_LALAI = { latar: tr('Tahap kabur dan gelap'), teks: tr('Gaya, saiz dan kedudukan teks'), app: tr('Jenis, saiz dan kedudukan gambar'), simpan: tr('Saiz gambar'), ikon: tr('Saiz dan kedudukan ikon') };
const saizEksport = () => seksyen.querySelector('input[name=nsaiz]:checked').value;
const AMBIL = {
  latar: () => petik(s, ['kabur', 'gelap']),
  teks: () => s.teks.map((t) => petik(t, STAIL)),
  app: () => ({ ...lalai.app, [s.app.length]: s.app.map((a) => petik(a, ['x', 'y', 't', 'r', 'jenis', 'bayang'])) }), // satu susunan bagi setiap bilangan gambar
  simpan: () => ({ saiz: saizEksport() }),
  ikon: () => s.ikon.map((a) => petik(a, ['x', 'y', 't', 'r', 'bayang'])),
};
const Benda = () => M.benda[0].toUpperCase() + M.benda.slice(1);
const adaLalai = () => (langkah === 'app' ? !!lalai.app?.[s.app.length] : !!lalai[langkah]);
function segarLalai(mesej) {
  $('n-lalai').hidden = !s.latar || padam || !!pemilih || (langkah === 'app' && !s.app.length) || (langkah === 'ikon' && !s.ikon.length) || (iaPoster() && langkah === 'simpan');
  $('n-lalaiisi').textContent = mesej || `${langkah === 'app' && iaPoster() ? tr('Saiz dan kedudukan gambar') : ISI_LALAI[langkah]}${langkah === 'app' && s.app.length > 1 ? tr(' bagi {0} gambar', s.app.length) : ''}. ${adaLalai() ? tr('Default awak sudah disimpan.') : tr(`Simpan untuk ${M.benda} seterusnya.`)}`;
  $('n-tetaplalai').textContent = adaLalai() ? tr('Kemas kini default') : tr('Jadikan default');
  $('n-buanglalai').hidden = !adaLalai();
}
$('n-tetaplalai').onclick = () => {
  lalai[langkah] = AMBIL[langkah]();
  if (langkah === 'app') { dipilih[s.app.length] = null; if (s.app[0].jenis !== 'asal') jenisAkhir = s.app[0].jenis; }
  const ok = simpanLalai(); segar(); segarLalai(ok ? tr(`Disimpan. ${Benda()} seterusnya akan bermula begini.`) : tr('Pelayar tak benarkan simpan. Semak sama ada awak guna mod Incognito.'));
};
$('n-buanglalai').onclick = () => {
  if (langkah === 'app') { delete lalai.app[s.app.length]; if (!Object.keys(lalai.app).length) delete lalai.app; } else delete lalai[langkah];
  simpanLalai(); segarLalai(tr(`Default dibuang. ${Benda()} seterusnya guna tetapan asal app.`));
};
if (['1', '3'].includes(lalai.simpan?.saiz)) seksyen.querySelector(`input[name=nsaiz][value="${lalai.simpan.saiz}"]`).checked = true;

let sah;
$('n-baharu').onclick = () => {
  if (!sah) { $('n-baharu').textContent = tr('Tekan lagi untuk padam semua'); sah = setTimeout(() => { sah = 0; $('n-baharu').textContent = tr(`${Benda()} baharu`); }, 4000); return; }
  buangDraf(); clearTimeout(sah); sah = 0; $('n-baharu').textContent = tr(`${Benda()} baharu`); s = awal(); pilih = null; latarSimpan = null; dipilih = {}; templatKini = null; notaTemplat(''); $('n-nota').textContent = ''; seksyen.dataset.keadaan = 'mula'; pergi('latar');
};

/* ---------- Seret, cubit dan putar terus pada gambar ---------- */
const jari = new Map();
let gerak = null;
const titik = (e) => { const r = isian.getBoundingClientRect(); return { x: (e.clientX - r.left) / r.width * W, y: (e.clientY - r.top) / r.height * H }; };
function kena(p) {
  return [...s.app, ...s.teks, ...s.ikon].reverse().find((i) => { const [w, h] = saizItem(i), a = -i.r * Math.PI / 180, x = p.x - i.x, y = p.y - i.y; return Math.abs(x * Math.cos(a) - y * Math.sin(a)) <= w / 2 && Math.abs(x * Math.sin(a) + y * Math.cos(a)) <= h / 2; });
}

/* Eraser teks */
const isian = $('n-isian'), berus = $('n-berus');
let zum = { s: 1, x: 0, y: 0 }, calit = null, cubitZum = null;
const jariPadam = new Map();
const modPulih = () => seksyen.querySelector('input[name=npadam]:checked').value === 'pulih';
const saizBerus = () => Number($('n-saizberus').value) / zum.s; // kekal sama besar pada skrin, jadi lebih halus bila dizum
function tetapZum(z, x, y) {
  const w = pentas.clientWidth, h = pentas.clientHeight; z = had(z, 1, 6);
  zum = { s: z, x: had(x, w * (1 - z), 0), y: had(y, h * (1 - z), 0) };
  isian.style.transform = z === 1 ? '' : `translate(${zum.x}px,${zum.y}px) scale(${z})`;
  isian.style.setProperty('--zs', z); const b = $('n-zumskrin'); b.setAttribute('aria-pressed', z > 1); b.setAttribute('aria-label', z > 1 ? tr('Tutup zum') : tr('Zum skrin'));
  letak('n-zumpadam', z * 100); letakBerus(); letakPangkah();
}
function tamatPadam() { if (!padam) return; padam = false; calit = cubitZum = null; jariPadam.clear(); tetapZum(1, 0, 0); }
const setempatTeks = (p) => { const a = -pilih.r * Math.PI / 180, x = p.x - pilih.x, y = p.y - pilih.y; return [(x * Math.cos(a) - y * Math.sin(a)) / pilih.saiz, (x * Math.sin(a) + y * Math.cos(a)) / pilih.saiz]; };
const duaJari = (m = jariPadam) => { const r = pentas.getBoundingClientRect(), [a, b] = [...m.values()]; return { d: Math.hypot(a.x - b.x, a.y - b.y) || 1, x: (a.x + b.x) / 2 - r.left, y: (a.y + b.y) / 2 - r.top }; };
let titikBerus = { x: W / 2, y: H / 2 };
function letakBerus(p = titikBerus) { // di luar lapisan zum supaya bulatan kekal bulat
  titikBerus = { x: p.x, y: p.y };
  berus.style.left = zum.x + p.x / W * pentas.clientWidth * zum.s + 'px'; berus.style.top = zum.y + p.y / H * pentas.clientHeight * zum.s + 'px';
  berus.style.width = $('n-saizberus').value / W * 100 + '%';
}
function undurPadam() { pilih.padam.pop(); segar(); }
function padamTurun(e) {
  if (e.button > 0) return;
  e.preventDefault(); try { pentas.setPointerCapture(e.pointerId); } catch { /* penunjuk sudah tiada */ }
  jariPadam.set(e.pointerId, { x: e.clientX, y: e.clientY });
  if (jariPadam.size === 2) { if (calit && calit.titik.length < 8) undurPadam(); calit = null; cubitZum = { ...duaJari(), z: { ...zum } }; return; }
  if (jariPadam.size > 2) return;
  const p = titik(e); letakBerus(p);
  calit = { pulih: modPulih(), saiz: saizBerus() / pilih.saiz, titik: [setempatTeks(p)] };
  (pilih.padam ||= []).push(calit); lukis();
}
function cubitSkrin(c, t) { const z = had(c.z.s * t.d / c.d, 1, 6), k = z / c.z.s; tetapZum(z, t.x - (c.x - c.z.x) * k, t.y - (c.y - c.z.y) * k); }
function padamGerak(e) {
  if (jariPadam.has(e.pointerId)) jariPadam.set(e.pointerId, { x: e.clientX, y: e.clientY });
  if (cubitZum && jariPadam.size === 2) { cubitSkrin(cubitZum, duaJari()); return; }
  if (jariPadam.size > 1) return;
  const p = titik(e); letakBerus(p);
  if (calit) { calit.titik.push(setempatTeks(p)); lukis(); }
}
function padamNaik(e) { jariPadam.delete(e.pointerId); if (jariPadam.size < 2) cubitZum = null; if (calit) { calit = null; segar(); } }
$('n-eraser').onclick = () => { padam = true; tetapZum(1, 0, 0); letakBerus(pilih); segar(); };
$('n-siappadam').onclick = () => { tamatPadam(); segar(); };
$('n-undurpadam').onclick = undurPadam;
$('n-pulihsemua').onclick = () => { pilih.padam = []; segar(); };
for (const i of seksyen.querySelectorAll('input[name=npadam]')) i.onchange = lukis;
gelongsor('n-saizberus', () => letakBerus());
gelongsor('n-zumpadam', (v) => { // zum ke arah teks yang dipilih
  const z = v / 100, w = pentas.clientWidth, h = pentas.clientHeight;
  tetapZum(z, w / 2 - pilih.x / W * w * z, h / 2 - pilih.y / H * h * z);
});

/* Zum skrin: dekatkan pandangan supaya teks dan ikon kecil senang diseret. Reka bentuk dan fail tak berubah.
   Cubit di tempat kosong, atau tekan kanta. Semasa dizum: dua jari sentiasa zum dan alih pandangan, satu jari di tempat kosong mengalih pandangan. */
const layar = new Map();
/* Pangkah di bucu benda yang dipilih. Ia di luar lapisan zum supaya saiznya kekal, dan sentiasa ditolak masuk ke dalam pentas. */
const pangkah = $('n-pangkah'), jenisPilih = () => (pilih.ikon ? 'ikon' : pilih.img ? 'app' : 'teks');
/** Teks atau ikon kecil yang sedang dipilih boleh dipegang walaupun jari tersasar sedikit (22px pada skrin). */
function dekatPilih(p) {
  if (!pilih || !(langkah === 'teks' || langkah === 'ikon')) return false; const f = pentas.clientWidth / W * zum.s, [w, h] = saizItem(pilih).map((v) => v * f); if (Math.min(w, h) >= 44) return false;
  const a = -pilih.r * Math.PI / 180, x = (p.x - pilih.x) * f, y = (p.y - pilih.y) * f; return Math.abs(x * Math.cos(a) - y * Math.sin(a)) <= Math.max(w / 2, 22) && Math.abs(x * Math.sin(a) + y * Math.cos(a)) <= Math.max(h / 2, 22);
}
function letakPangkah() {
  pangkah.hidden = true; if (!pilih || !s.latar || padam || pemilih || gerak?.jalan || langkah === 'simpan' || langkah === 'latar') return;
  if (jenisPilih() === 'teks' && s.teks.length < 2 && !pilih.isi) return; // satu-satunya teks sudah kosong
  const pw = pentas.clientWidth, ph = pentas.clientHeight, f = pw / W * zum.s, [w, h] = saizItem(pilih).map((v) => v * f), a = pilih.r * Math.PI / 180, x = zum.x + pilih.x * f, y = zum.y + pilih.y * f, kecil = Math.min(w, h) < 64, t = kecil ? 18 : 0;
  kotak.classList.toggle('kecil', kecil); pangkah.classList.toggle('kecil', kecil); const jauh = Math.hypot(w, h) / 2; if (x + jauh < 0 || x - jauh > pw || y + jauh < 0 || y - jauh > ph) return; // dizum ke tempat lain
  const bucu = (i, j) => { const u = i * (w / 2 + t), v = j * (h / 2 + t); return [x + u * Math.cos(a) - v * Math.sin(a), y + u * Math.sin(a) + v * Math.cos(a)]; }, tangkai = bucu(1, 1);
  const calon = [[-1, -1], [1, -1], [-1, 1]].map(([i, j], n) => { const [p, q] = bucu(i, j), l = had(p, 19, pw - 19), m = had(q, 19, ph - 19); return { l, m, kos: Math.hypot(p - l, q - m) + n * 6 + (Math.hypot(l - tangkai[0], m - tangkai[1]) < 40 ? 500 : 0) }; }).sort((p, q) => p.kos - q.kos)[0];
  pangkah.style.transform = `translate(${calon.l}px,${calon.m}px)`; pangkah.setAttribute('aria-label', { teks: tr('Buang teks'), app: tr('Buang gambar'), ikon: tr('Buang ikon') }[jenisPilih()]); pangkah.hidden = false;
}
pangkah.onpointerdown = (e) => e.stopPropagation(); // jangan mulakan seretan
pangkah.onclick = () => {
  catatSejarah(); const j = jenisPilih(); // supaya butang undur boleh kembalikannya
  if (j === 'teks' && s.teks.length < 2) { pilih.isi = ''; pilih.padam = []; segar(); } else { s[j].splice(s[j].indexOf(pilih), 1); pilih = s[j][0] || null; segar(); }
};
function bolehZum() { return !!s.latar && !padam && !pemilih && ['teks', 'app', 'ikon'].includes(langkah); }
$('n-zumskrin').onclick = () => {
  if (zum.s > 1) { tetapZum(1, 0, 0); return; }
  const i = pilih || { x: W / 2, y: H / 2 }, z = pilih ? had(0.5 * W / Math.max(...saizItem(pilih)), 2, 4) : 2, w = pentas.clientWidth, h = pentas.clientHeight; tetapZum(z, w / 2 - i.x / W * w * z, h / 2 - i.y / H * h * z);
};
let lebarPentas = innerWidth; addEventListener('resize', () => { if (innerWidth !== lebarPentas) { lebarPentas = innerWidth; if (zum.s > 1) tetapZum(1, 0, 0); } });
const pasang = () => { const [a, b] = [...jari.values()]; return { d: Math.hypot(a.x - b.x, a.y - b.y) || 1, a: Math.atan2(b.y - a.y, b.x - a.x) * 180 / Math.PI }; };
const ambilSaiz = (i) => (i.img ? i.t : i.saiz);
function tetapSaiz(i, v) { if (i.img) i.t = had(v, (i.ikon ? 3 : M.minApp) / 100 * H, (i.ikon ? 0.6 : 1.8) * H); else i.saiz = had(v, 30, 320); }
const putar = (r) => { const x = ((r + 180) % 360 + 360) % 360 - 180; return Math.abs(x) < 3 ? 0 : had(x, -90, 90); };
/* Panduan jajaran: item yang diseret melekat pada tepi dan tengah item lain, atau pada gambar. */
/** Kotak yang nampak pada mata: teks tanpa ruang kosong di keliling huruf, dan putaran diambil kira. */
function kotakNampak(i) {
  let [w, h] = saizItem(i);
  if (!i.img) { const b = baris(i); w = b.lebar * i.saiz; h = ((b.baris.length - 1) * jarakBaris(i) + 0.7) * i.saiz; }
  const a = i.r * Math.PI / 180, c = Math.abs(Math.cos(a)), d = Math.abs(Math.sin(a));
  return { x: i.x, y: i.y, w: w * c + h * d, h: w * d + h * c };
}
const tigaGaris = (k, p, s) => [k[p] - k[s] / 2, k[p], k[p] + k[s] / 2];
/** Alihkan item ke jajaran terdekat dan pulangkan garisan untuk dilukis. */
function jajar(item) {
  const lain = [...s.app, ...s.teks, ...s.ikon].filter((i) => i !== item).map(kotakNampak), dekat = 5 * W / pentas.clientWidth / zum.s, garis = [];
  for (const [p, sz, P, SZ, had2] of [['x', 'w', 'y', 'h', W], ['y', 'h', 'x', 'w', H]]) {
    const sasar = [0, had2 / 2, had2].map((v) => ({ v })); // tepi dan tengah gambar
    if (p === 'x' && iaPoster()) sasar.push({ v: (W - H * 3 / 4) / 2 }, { v: (W + H * 3 / 4) / 2 }); // tepi grid profil TikTok
    for (const k of lain) for (const v of tigaGaris(k, p, sz)) sasar.push({ v, k });
    let beza = null;
    for (const g of tigaGaris(kotakNampak(item), p, sz)) for (const t of sasar) { const d = t.v - g; if (Math.abs(d) <= dekat && (beza === null || Math.abs(d) < Math.abs(beza))) beza = d; }
    if (beza === null) continue;
    item[p] += beza;
    const kini = kotakNampak(item);
    for (const g of tigaGaris(kini, p, sz)) {
      const kena2 = sasar.filter((t) => Math.abs(t.v - g) < 0.6); if (!kena2.length) continue;
      const penuh = kena2.some((t) => !t.k), semuaK = [kini, ...kena2.filter((t) => t.k).map((t) => t.k)], L = p === 'x' ? H : W; // L: panjang sepanjang garisan
      garis.push({ p, v: g, a: penuh ? 0 : Math.min(...semuaK.map((k) => k[P] - k[SZ] / 2)) / L, b: penuh ? 1 : Math.max(...semuaK.map((k) => k[P] + k[SZ] / 2)) / L });
    }
  }
  return garis;
}
function garisan(garis = [], seret) {
  $('n-grid').hidden = !(seret && iaPoster());
  $('n-panduan').replaceChildren(...garis.map(({ p, v, a, b }) => {
    const e = document.createElement('i'), pc = (n) => n * 100 + '%'; e.className = p;
    Object.assign(e.style, p === 'x' ? { left: pc(v / W), top: pc(a), height: pc(b - a) } : { top: pc(v / H), left: pc(a), width: pc(b - a) }); return e;
  }));
}

function seretItem(p) { const i = gerak.item; i.x = had(gerak.x + p.x - gerak.mula.x, 0, W); i.y = had(gerak.y + p.y - gerak.mula.y, 0, H); garisan(jajar(i), true); }
/* Semasa dizum, jari yang sampai ke tepi menggerakkan pandangan supaya benda yang diseret boleh terus pergi jauh. */
let gilirTepi = 0;
function gerakTepi() {
  gilirTepi = 0; if (!gerak?.jalan || !gerak.item || !gerak.mula || zum.s <= 1 || jari.size !== 1) return;
  const [q] = layar.values(), r = pentas.getBoundingClientRect(), laju = (d) => (d < 36 ? (36 - Math.max(d, 0)) / 36 * 7 : 0), { x, y } = zum;
  const dx = laju(q.x - r.left) - laju(r.right - q.x), dy = laju(q.y - r.top) - laju(r.bottom - q.y); if (!dx && !dy) return;
  tetapZum(zum.s, x + dx, y + dy); if (zum.x === x && zum.y === y) return;
  seretItem(titik({ clientX: q.x, clientY: q.y })); lukis(); gilirTepi = requestAnimationFrame(gerakTepi);
}

pentas.onpointerdown = (e) => {
  if (pemilih) { if (pemilih === 'tiru') sensorTurun(e); return; }
  if (padam) { padamTurun(e); return; }
  if (!s.latar || langkah === 'simpan' || e.button > 0) return;
  e.preventDefault(); try { pentas.setPointerCapture(e.pointerId); } catch { /* penunjuk sudah tiada */ }
  const p = titik(e); jari.set(e.pointerId, p); layar.set(e.pointerId, { x: e.clientX, y: e.clientY });
  if (jari.size === 2 && bolehZum() && (zum.s > 1 || !gerak?.item)) { garisan(); gerak = { zum: { ...duaJari(layar), z: { ...zum } } }; return; }
  if (jari.size === 2) { const i = gerak?.item; gerak = { cubit: pasang(), item: i, saiz: i ? ambilSaiz(i) : s.zum, r: i?.r || 0 }; return; }
  if (jari.size > 2) return;
  if (e.target === $('n-pemegang')) { gerak = { item: pilih, pegang: { d: Math.hypot(p.x - pilih.x, p.y - pilih.y) || 1, a: Math.atan2(p.y - pilih.y, p.x - pilih.x) * 180 / Math.PI }, saiz: ambilSaiz(pilih), r: pilih.r }; return; }
  const i = dekatPilih(p) ? pilih : kena(p);
  if (zum.s > 1 && (!i || (i.img && !i.ikon && i !== pilih))) { gerak = { geser: { x: e.clientX, y: e.clientY, z: { ...zum } }, tekan: i }; return; } // gambar besar: seret mengalih pandangan, tekan memilihnya
  if (i) { pilih = i; langkah = i.ikon ? 'ikon' : i.img ? 'app' : 'teks'; gerak = { item: i, mula: p, x: i.x, y: i.y }; segar(); } else gerak = langkah === 'latar' ? { mula: p, x: s.px, y: s.py } : null;
};
pentas.onpointermove = (e) => {
  if (pemilih) { sensorGerak(e); return; }
  if (padam) { padamGerak(e); return; }
  if (!jari.has(e.pointerId)) return; layar.set(e.pointerId, { x: e.clientX, y: e.clientY }); if (!gerak || gerak.habis) return;
  if (gerak.zum) { if (jari.size === 2) cubitSkrin(gerak.zum, duaJari(layar)); return; }
  if (gerak.geser) { const g = gerak.geser, dx = e.clientX - g.x, dy = e.clientY - g.y; if (gerak.jalan ||= Math.hypot(dx, dy) > 6) tetapZum(g.z.s, g.z.x + dx, g.z.y + dy); return; }
  const p = titik(e), i = gerak.item; jari.set(e.pointerId, p);
  if (gerak.cubit) {
    if (jari.size < 2) return;
    const n = pasang(), k = n.d / gerak.cubit.d;
    if (i) { tetapSaiz(i, gerak.saiz * k); i.r = putar(gerak.r + n.a - gerak.cubit.a); } else if (langkah === 'latar') s.zum = had(gerak.saiz * k, 100, 300);
  } else if (gerak.pegang) {
    tetapSaiz(i, gerak.saiz * Math.hypot(p.x - i.x, p.y - i.y) / gerak.pegang.d); i.r = putar(gerak.r + Math.atan2(p.y - i.y, p.x - i.x) * 180 / Math.PI - gerak.pegang.a);
  } else {
    const dx = p.x - gerak.mula.x, dy = p.y - gerak.mula.y;
    if (!gerak.jalan && Math.hypot(dx, dy) < 8) return;
    gerak.jalan = true;
    if (i) { seretItem(p); if (zum.s > 1) gilirTepi ||= requestAnimationFrame(gerakTepi); } else { s.px = gerak.x + dx; s.py = gerak.y + dy; }
  }
  lukis();
};
pentas.onpointerup = pentas.onpointercancel = (e) => {
  if (pemilih) { sensorNaik(e); return; }
  if (padam) { padamNaik(e); return; }
  layar.delete(e.pointerId); if (!jari.delete(e.pointerId)) return;
  if (gerak?.zum && jari.size) { gerak = { habis: true }; return; }
  if (gerak?.geser && !gerak.jalan && gerak.tekan && e.type === 'pointerup') { pilih = gerak.tekan; langkah = 'app'; }
  if (!jari.size) { if (gerak) { garisan(); if (langkah !== 'latar' || gerak.cubit || gerak.habis) segar(); } gerak = null; } else if (gerak?.cubit) gerak = { cubit: null, mula: null, item: null, habis: true };
};

for (const b of seksyen.querySelectorAll('[data-l]')) b.onclick = () => pergi(b.dataset.l);
$('n-terus').onclick = () => pergi(LANGKAH[LANGKAH.indexOf(langkah) + 1]);
$('n-balik').onclick = () => pergi(LANGKAH[LANGKAH.indexOf(langkah) - 1]);
/** Tukar antara thumbnail dan poster. Kerja dalam kedua-duanya kekal. */
export function modPenyunting(id, dalamAlat) {
  if (M === MOD[id]) { if (dalamAlat && seksyen.dataset.keadaan === 'edit' && location.hash === `#${id}`) tutupReka(); else selarasLaluan(); return; } // back dari skrin edit
  if (tundaDraf) simpanDraf();
  tamatPadam(); tamatWarna(true); Object.assign(M, { kini: { s, pilih, langkah, dipilih, jenisAkhir, templatKini } });
  seksyen.dataset.lain = s.latar ? '1' : ''; notaTemplat(''); $('n-namatemplat').value = '';
  M = MOD[id]; ({ W, H } = M); LANGKAH = Object.keys(M.langkah); lalai = bacaLalai(); sendiri = bacaSendiri(); latarSimpan = null; gerak = null; jari.clear(); layar.clear();
  ({ s, pilih, langkah, dipilih, jenisAkhir, templatKini } = M.kini || { templatKini: null, s: awal(), pilih: null, langkah: 'latar', dipilih: {}, jenisAkhir: lalai.app?.[1]?.[0]?.jenis || 'kiri' });
  Object.assign(kanvas, { width: W, height: H }); kanvas.setAttribute('aria-label', tr(`Pratonton ${M.benda}`));
  for (const k of seksyen.querySelectorAll('[data-kecil]')) [k.width, k.height] = M.kecil;
  for (const b of seksyen.querySelectorAll('[data-l]')) { b.hidden = !M.langkah[b.dataset.l]; const n = M.langkah[b.dataset.l] || ''; if (iaPoster()) { b.innerHTML = `<svg viewBox="0 0 24 24" aria-hidden="true">${IKON_LANGKAH[b.dataset.l]}</svg>`; b.setAttribute('aria-label', n); b.title = n; } else { b.textContent = n; b.removeAttribute('aria-label'); b.removeAttribute('title'); } }
  for (const e of seksyen.querySelectorAll('[data-hanya]')) e.hidden = e.dataset.hanya !== id;
  $('n-namastroke').textContent = M.outline; $('n-saizapp').min = M.minApp; $('n-baharu').textContent = tr(`${Benda()} baharu`); $('n-nota').textContent = ''; salah('');
  seksyen.dataset.keadaan = s.latar ? 'edit' : 'mula'; $('n-gambarkosong').src = `ikon/petak-${M.benda}.svg`;
  muatTemplat(); tukarTemplatLama(); segarDraf(); if (iaPoster()) muatIkon();
  segar();
}
tetapZum(1, 0, 0); segar(); muatTemplat();
document.fonts.load(`100px ${FON}`).then(lukis, () => {});
