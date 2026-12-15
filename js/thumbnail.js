// Penyunting thumbnail. Semua kedudukan dikira dalam ruang 1280 x 720, kemudian dibesarkan semasa eksport.
import { $, keBlob, muatTurun } from './util.js';
import { pasangKongsi } from './kongsi.js';
import { TEMPLAT } from './templat.js';

const W = 1280, H = 720, MAKS_BAIT = 2e6, MAKS_APP = 3, MAKS_TEKS = 8, SIMPAN = 'setempat-templat-app';
const FON = '"Luckiest Guy"';
const LANGKAH = ['latar', 'teks', 'app', 'simpan'];
const WARNA = [['#FFFFFF', 'Putih'], ['#FFE600', 'Kuning'], ['#FF2A1F', 'Merah'], ['#2BD94A', 'Hijau'], ['#19B5FF', 'Biru'], ['#FF7A00', 'Oren'], ['#FF4FB0', 'Merah jambu'], ['#000000', 'Hitam']];
const seksyen = $('thumbnail'), pentas = $('n-pentas'), kanvas = $('n-kanvas'), kotak = $('n-kotak');
const kanvasBaru = (w, h) => Object.assign(document.createElement('canvas'), { width: Math.max(1, Math.ceil(w)), height: Math.max(1, Math.ceil(h)) });
const had = (v, a, b) => Math.min(b, Math.max(a, v));

/* Default pengguna bagi setiap langkah: { latar, teks, app, simpan }. Disimpan dalam pelayar sahaja. */
const DEFAULT = 'setempat-thumbnail-default';
let lalai = {};
try { const d = JSON.parse(localStorage.getItem(DEFAULT)); if (d && typeof d === 'object') lalai = d; } catch { /* simpanan disekat */ }
const simpanLalai = () => { try { localStorage.setItem(DEFAULT, JSON.stringify(lalai)); return true; } catch { return false; } };

const awal = () => ({ latar: null, kabur: lalai.latar?.kabur ?? 35, gelap: lalai.latar?.gelap ?? 20, zum: 100, px: 0, py: 0, teks: [], app: [] });
let s = awal(), pilih = null, langkah = 'latar', gaya = 'warna', latarSimpan = null, nanti = 0, padam = false;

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
function baris(t) { // bungkus ikut saiz, jadi susunan baris tak berubah bila teks dibesarkan
  ukur.font = `100px ${FON}`;
  const hasil = [];
  for (const b of (t.isi || ' ').split('\n')) {
    let kini = '';
    for (const p of b.split(/\s+/)) { const cuba = kini ? `${kini} ${p}` : p; if (kini && ukur.measureText(cuba).width > 700) { hasil.push(kini); kini = p; } else kini = cuba; }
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
function gubah(c, S) { lukisLatar(c, S); s.app.forEach((a) => lukisApp(c, a, S)); s.teks.forEach((t) => lukisTeks(c, t, S)); }
function saizItem(i) {
  if (i.jenis) return [i.jenis === 'asal' ? i.t * i.img.width / i.img.height : lebarTelefon(i), i.t];
  const b = baris(i); return [(b.lebar + 0.16) * i.saiz, (tinggiTeks(i, b.baris.length) + 0.1) * i.saiz];
}
function lukis() {
  nanti ||= requestAnimationFrame(() => {
    nanti = 0; kongsi.semula();
    gubah(kanvas.getContext('2d'), 1);
    kotak.hidden = !pilih || padam || langkah === 'simpan' || langkah === 'latar';
    if (pilih) { const [w, h] = saizItem(pilih); Object.assign(kotak.style, { left: pilih.x / W * 100 + '%', top: pilih.y / H * 100 + '%', width: w / W * 100 + '%', height: h / H * 100 + '%', transform: `translate(-50%,-50%) rotate(${pilih.r}deg)` }); }
    if (langkah === 'simpan') for (const k of seksyen.querySelectorAll('[data-kecil]')) { const c = k.getContext('2d'); c.imageSmoothingQuality = 'high'; c.drawImage(kanvas, 0, 0, k.width, k.height); }
  });
}

/* ---------- Langkah ---------- */
function pergi(l) {
  if (l !== 'latar' && !s.latar) return;
  tamatPadam(); langkah = l;
  if (l === 'teks') { if (!s.teks.length) tambahTeks(); if (!s.teks.includes(pilih)) pilih = s.teks[0]; }
  if (l === 'app' && !fotoTangan.src) fotoTangan.src = 'gambar/tangan.webp';
  if (l === 'app' && !s.app.includes(pilih)) pilih = s.app[0] || null;
  segar();
}
function segar() {
  const i = LANGKAH.indexOf(langkah);
  for (const b of seksyen.querySelectorAll('[data-l]')) { if (b.dataset.l === langkah) b.setAttribute('aria-current', 'step'); else b.removeAttribute('aria-current'); b.disabled = b.dataset.l !== 'latar' && !s.latar; }
  for (const p of seksyen.querySelectorAll('[data-p]')) p.hidden = p.dataset.p !== (padam ? 'padam' : langkah);
  $('n-tiada').hidden = !!s.latar; $('n-ada').hidden = !s.latar; $('n-ajak').hidden = !!s.latar;
  $('n-balik').hidden = !i || padam; $('n-terus').hidden = langkah === 'simpan' || padam;
  $('n-undurpadam').hidden = $('n-siappadam').hidden = !padam; $('n-berus').hidden = !padam;
  if (padam) { $('n-undurpadam').disabled = !pilih.padam?.length; $('n-pulihsemua').hidden = !pilih.padam?.length; } $('n-terus').disabled = !s.latar;
  $('n-terus').textContent = ['Seterusnya: teks', 'Seterusnya: gambar app', 'Seterusnya: simpan'][i] || '';
  $('n-turun').hidden = langkah !== 'simpan'; $('n-kongsikotak').hidden = langkah !== 'simpan';
  for (const k of ['kabur', 'gelap', 'zum']) letak(`n-${k}`, s[k]);
  if (langkah === 'teks') segarTeks();
  if (langkah === 'app') segarApp();
  segarLalai();
  lukis();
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
  try { const b = await createImageBitmap(fail); const k = Math.min(1, 3840 / Math.max(b.width, b.height)); if (k === 1) return b; const c = kanvasBaru(b.width * k, b.height * k); c.getContext('2d').drawImage(b, 0, 0, c.width, c.height); b.close(); return c; } catch { salah('Gambar ini tak dapat dibuka. Cuba JPG, PNG atau WebP.'); return null; }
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
  pilih = { x: n ? 420 : 430, y: n ? 560 : 330, r: 0, saiz: n ? 84 : 128, isi: n ? 'Teks baharu' : 'Tajuk awak', warna: n ? '#FFFFFF' : '#FFE600', garis: '#000000', garisTebal: 55, bayangWarna: '#000000', bayang: 55, glowWarna: '#FF7A00', glow: 0, ...(asal && { garis: asal.garis, garisTebal: asal.garisTebal }), ...lalai.teks?.[n] };
  s.teks.push(pilih);
}
const GAYA = { warna: ['warna'], outline: ['garis', 'garisTebal', 'Tebal'], shadow: ['bayangWarna', 'bayang', 'Kuat'], glow: ['glowWarna', 'glow', 'Kuat'] };
function cip(senarai, nama, el) {
  el.replaceChildren(...senarai.map((t, i) => { const b = document.createElement('button'); b.type = 'button'; b.textContent = nama(t, i); b.setAttribute('aria-pressed', t === pilih); b.onclick = () => { pilih = t; segar(); }; return b; }));
}
function segarTeks() {
  const t = pilih;
  cip(s.teks, (x) => x.isi.replace(/\s+/g, ' ').slice(0, 14) || 'Kosong', $('n-cipteks'));
  $('n-tambahteks').hidden = $('n-dupteks').hidden = s.teks.length >= MAKS_TEKS; $('n-buangteks').hidden = s.teks.length < 2;
  if ($('n-isi').value !== t.isi) $('n-isi').value = t.isi;
  const g = GAYA[gaya];
  $('n-warna').hidden = $('n-kuatkotak').hidden = !g; $('n-saizkotak').hidden = !!g;
  if (!g) { letak('n-saizteks', t.saiz); letak('n-putarteks', t.r); return; }
  $('n-kuatkotak').hidden = !g[1];
  if (g[1]) { $('n-kuatnama').textContent = g[2]; $('n-kuat').setAttribute('aria-label', g[2]); letak('n-kuat', t[g[1]]); }
  const ada = WARNA.some(([w]) => w === t[g[0]]);
  for (const b of $('n-warna').querySelectorAll('button')) b.setAttribute('aria-pressed', b.dataset.w === t[g[0]]);
  $('n-warnalain').value = t[g[0]].toLowerCase(); $('n-warnalain').classList.toggle('aktif', !ada);
}
function tetapWarna(w) {
  const g = GAYA[gaya]; pilih[g[0]] = w;
  if (g[1] && !pilih[g[1]]) pilih[g[1]] = 50; // memilih warna menghidupkan kesan yang tertutup
  segarTeks(); lukis();
}
$('n-warna').prepend(...WARNA.map(([w, n]) => { const b = document.createElement('button'); b.type = 'button'; b.dataset.w = w; b.style.background = w; b.setAttribute('aria-label', n); b.onclick = () => tetapWarna(w); return b; }));
$('n-warnalain').oninput = (e) => tetapWarna(e.target.value.toUpperCase());
$('n-isi').oninput = (e) => { pilih.isi = e.target.value; cip(s.teks, (x) => x.isi.replace(/\s+/g, ' ').slice(0, 14) || 'Kosong', $('n-cipteks')); lukis(); };
$('n-tambahteks').onclick = () => { tambahTeks(); segar(); $('n-isi').focus({ preventScroll: true }); $('n-isi').select(); };
$('n-dupteks').onclick = () => { // salinan penuh, dialihkan sedikit supaya kedua-duanya nampak
  const [, t] = saizItem(pilih), beza = baris(pilih).baris.length * jarakBaris(pilih) * pilih.saiz, bawah = pilih.y + beza;
  const baru = { ...pilih, padam: pilih.padam?.map((p) => ({ ...p, titik: [...p.titik] })), x: pilih.x, y: bawah + t / 2 <= H ? bawah : had(pilih.y - beza, t / 2, H) };
  s.teks.splice(s.teks.indexOf(pilih) + 1, 0, baru); pilih = baru; segar();
};
$('n-buangteks').onclick = () => { s.teks.splice(s.teks.indexOf(pilih), 1); pilih = s.teks[0]; segar(); };
for (const r of seksyen.querySelectorAll('input[name=ngaya]')) r.onchange = () => { gaya = r.value; segarTeks(); };
gelongsor('n-kuat', (v) => { pilih[GAYA[gaya][1]] = v; });
gelongsor('n-saizteks', (v) => { pilih.saiz = v; }); gelongsor('n-putarteks', (v) => { pilih.r = v; });

/* ---------- 3. Gambar app ---------- */
let sendiri = [];
try { sendiri = JSON.parse(localStorage.getItem(SIMPAN)) || []; } catch { /* simpanan disekat */ }
const simpanSendiri = () => { try { localStorage.setItem(SIMPAN, JSON.stringify(sendiri)); } catch { /* simpanan disekat */ } };
const dipilih = {}; // templat terakhir bagi setiap bilangan gambar
function guna(t) { dipilih[s.app.length] = t; s.app.forEach((a, i) => { const o = t.slot[i]; Object.assign(a, { x: o.x * W, y: o.y * H, t: o.t * H, r: o.r }); }); }
const JENIS = [['kiri', 'Tangan kiri'], ['kanan', 'Tangan kanan'], ['bingkai', 'Bingkai telefon'], ['asal', 'Tanpa bingkai']];
let jenisAkhir = lalai.app?.[1]?.[0]?.jenis || 'kiri';
fotoTangan.onload = () => { if (langkah === 'app') segarJenis(); lukis(); };
/** Kad jenis menunjukkan screenshot pengguna sendiri. "Tanpa bingkai" hanya untuk gambar lutsinar. */
function segarJenis() {
  const kini = pilih?.jenis || jenisAkhir;
  $('n-jenis').replaceChildren(...JENIS.filter(([j]) => j !== 'asal' || (pilih?.img && pilih.lutsinar)).map(([j, nama]) => {
    const b = document.createElement('button'), k = kanvasBaru(220, 250), c = k.getContext('2d');
    c.fillStyle = '#C9D6F5'; c.fillRect(0, 0, 220, 250);
    lukisApp(c, { img: pilih?.img, jenis: j, x: 110, y: 110, t: 180, r: 0 }, 1);
    b.type = 'button'; b.append(k, nama); b.setAttribute('aria-pressed', j === kini);
    b.onclick = () => { if (j !== 'asal') jenisAkhir = j; if (pilih) pilih.jenis = j; segarApp(); lukis(); };
    return b;
  }));
}
function segarApp() {
  const n = s.app.length;
  cip(s.app, (_, i) => `Gambar ${i + 1}`, $('n-cipapp'));
  $('n-tambahapp').hidden = n >= MAKS_APP; $('n-tambahapp').firstChild.textContent = n ? 'Tambah' : 'Pilih screenshot app'; $('n-tambahapp').classList.toggle('btn', !n);
  $('n-appada').hidden = !n;
  const senarai = [...TEMPLAT, ...sendiri].filter((t) => t.slot.length === Math.max(1, n));
  segarJenis();
  $('n-templat').replaceChildren(...senarai.map((t) => {
    const b = document.createElement('button'), milik = sendiri.includes(t), k = kanvasBaru(160, 90), c = k.getContext('2d');
    c.fillStyle = '#1747D1'; c.fillRect(0, 0, 160, 90);
    t.slot.forEach((o) => { c.save(); c.translate(o.x * 160, o.y * 90); c.rotate(o.r * Math.PI / 180); c.fillStyle = '#fff'; c.strokeStyle = '#0B1F5E'; c.lineWidth = 2.5; const h = o.t * 90, w = h * 0.5; c.beginPath(); c.roundRect(-w / 2, -h / 2, w, h, 5); c.fill(); c.stroke(); c.restore(); });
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
    const img = await buka(f); if (!img) continue;
    salah(''); pilih = { img, x: W / 2, y: H / 2, t: H * 0.8, r: 0, jenis: /png|webp/.test(f.type) && lutsinar(img) ? 'asal' : jenisAkhir, bayang: true }; pilih.lutsinar = pilih.jenis === 'asal'; s.app.push(pilih);
  }
  if (!s.app.length) return;
  const n = s.app.length, d = lalai.app?.[n];
  if (d && !dipilih[n]) {
    const baru = n - ada;
    s.app.forEach((a, i) => { const { jenis, ...o } = d[i]; Object.assign(a, o); if (i >= n - baru && !a.lutsinar && jenis !== 'asal') a.jenis = jenis; });
    segar(); return;
  }
  guna(dipilih[n] || [...TEMPLAT, ...sendiri].find((t) => t.slot.length === s.app.length)); segar();
};
function lutsinar(i) { const k = kanvasBaru(24, 24), c = k.getContext('2d'); c.drawImage(i, 0, 0, 24, 24); const d = c.getImageData(0, 0, 24, 24).data; let n = 0; for (let j = 3; j < d.length; j += 4) n += d[j] < 40; return n > 40; }
gelongsor('n-saizapp', (v) => { pilih.t = v / 100 * H; }); gelongsor('n-putarapp', (v) => { pilih.r = v; });
$('n-bayangapp').onchange = (e) => { pilih.bayang = e.target.checked; lukis(); };
$('n-buangapp').onclick = () => { s.app.splice(s.app.indexOf(pilih), 1); pilih = s.app[0] || null; segar(); };
$('n-simpantemplat').onclick = () => {
  const b = (v) => Math.round(v * 1000) / 1000, t = { nama: `Templat saya ${sendiri.length + 1}`, slot: s.app.map((a) => ({ x: b(a.x / W), y: b(a.y / H), t: b(a.t / H), r: Math.round(a.r) })) };
  sendiri.push(t); dipilih[s.app.length] = t; simpanSendiri(); segar();
  $('n-templat').lastElementChild.scrollIntoView({ inline: 'end', block: 'nearest' });
};

/* ---------- 4. Simpan ---------- */
async function eksport() {
  await document.fonts.load(`100px ${FON}`);
  if (s.app.some((a) => a.jenis === 'kiri' || a.jenis === 'kanan')) await fotoTangan.decode();
  const S = Number(seksyen.querySelector('input[name=nsaiz]:checked').value), k = kanvasBaru(W * S, H * S);
  gubah(k.getContext('2d', { alpha: false }), S);
  let blob;
  for (const m of [0.93, 0.88, 0.8, 0.7, 0.6, 0.45, 0.3]) { blob = await keBlob(k, 'image/jpeg', m); if (blob.size <= MAKS_BAIT) break; }
  const nama = (s.teks[0]?.isi || 'thumbnail').toLowerCase().replace(/[^\p{L}\p{N}]+/gu, '-').replace(/^-|-$/g, '').slice(0, 50) || 'thumbnail';
  $('n-nota').textContent = `${k.width} × ${k.height}, ${(blob.size / 1e6).toFixed(1)} MB.`;
  return { blob, nama: `thumbnail-${nama}.jpg` };
}
const kongsi = pasangKongsi($('n-kongsi'), async () => [await eksport()]);
$('n-turun').onclick = async () => { $('n-turun').disabled = true; try { const h = await eksport(); muatTurun(h.blob, h.nama); } finally { $('n-turun').disabled = false; } };
for (const r of seksyen.querySelectorAll('input[name=nsaiz]')) r.onchange = () => { kongsi.semula(); $('n-nota').textContent = ''; };
/* ---------- Default ---------- */
const STAIL = ['x', 'y', 'r', 'saiz', 'warna', 'garis', 'garisTebal', 'bayangWarna', 'bayang', 'glowWarna', 'glow'];
const petik = (o, k) => Object.fromEntries(k.map((x) => [x, typeof o[x] === 'number' ? Math.round(o[x] * 10) / 10 : o[x]]));
const ISI_LALAI = { latar: 'Tahap kabur dan gelap', teks: 'Gaya, saiz dan kedudukan teks', app: 'Jenis, saiz dan kedudukan gambar', simpan: 'Saiz gambar' };
const saizEksport = () => seksyen.querySelector('input[name=nsaiz]:checked').value;
const AMBIL = {
  latar: () => petik(s, ['kabur', 'gelap']),
  teks: () => s.teks.map((t) => petik(t, STAIL)),
  app: () => ({ ...lalai.app, [s.app.length]: s.app.map((a) => petik(a, ['x', 'y', 't', 'r', 'jenis', 'bayang'])) }), // satu susunan bagi setiap bilangan gambar
  simpan: () => ({ saiz: saizEksport() }),
};
const adaLalai = () => (langkah === 'app' ? !!lalai.app?.[s.app.length] : !!lalai[langkah]);
function segarLalai(mesej) {
  $('n-lalai').hidden = !s.latar || padam || (langkah === 'app' && !s.app.length);
  $('n-lalaiisi').textContent = mesej || `${ISI_LALAI[langkah]}${langkah === 'app' && s.app.length > 1 ? ` bagi ${s.app.length} gambar` : ''}. ${adaLalai() ? 'Default awak sudah disimpan.' : 'Simpan untuk thumbnail seterusnya.'}`;
  $('n-tetaplalai').textContent = adaLalai() ? 'Kemas kini default' : 'Jadikan default';
  $('n-buanglalai').hidden = !adaLalai();
}
$('n-tetaplalai').onclick = () => {
  lalai[langkah] = AMBIL[langkah]();
  if (langkah === 'app') { dipilih[s.app.length] = null; if (s.app[0].jenis !== 'asal') jenisAkhir = s.app[0].jenis; }
  const ok = simpanLalai(); segar(); segarLalai(ok ? 'Disimpan. Thumbnail seterusnya akan bermula begini.' : 'Pelayar tak benarkan simpan. Semak sama ada awak guna mod Incognito.');
};
$('n-buanglalai').onclick = () => {
  if (langkah === 'app') { delete lalai.app[s.app.length]; if (!Object.keys(lalai.app).length) delete lalai.app; } else delete lalai[langkah];
  simpanLalai(); segarLalai('Default dibuang. Thumbnail seterusnya guna tetapan asal app.');
};
if (['1', '3'].includes(lalai.simpan?.saiz)) seksyen.querySelector(`input[name=nsaiz][value="${lalai.simpan.saiz}"]`).checked = true;

let sah;
$('n-baharu').onclick = () => {
  if (!sah) { $('n-baharu').textContent = 'Tekan lagi untuk padam semua'; sah = setTimeout(() => { sah = 0; $('n-baharu').textContent = 'Thumbnail baharu'; }, 4000); return; }
  clearTimeout(sah); sah = 0; $('n-baharu').textContent = 'Thumbnail baharu'; s = awal(); pilih = null; latarSimpan = null; for (const k of Object.keys(dipilih)) delete dipilih[k]; $('n-nota').textContent = ''; seksyen.dataset.keadaan = 'mula'; pergi('latar');
};

/* ---------- Seret, cubit dan putar terus pada gambar ---------- */
const jari = new Map();
let gerak = null;
const titik = (e) => { const r = isian.getBoundingClientRect(); return { x: (e.clientX - r.left) / r.width * W, y: (e.clientY - r.top) / r.height * H }; };
function kena(p) {
  return [...s.app, ...s.teks].reverse().find((i) => { const [w, h] = saizItem(i), a = -i.r * Math.PI / 180, x = p.x - i.x, y = p.y - i.y; return Math.abs(x * Math.cos(a) - y * Math.sin(a)) <= w / 2 && Math.abs(x * Math.sin(a) + y * Math.cos(a)) <= h / 2; });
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
  letak('n-zumpadam', z * 100); letakBerus();
}
function tamatPadam() { if (!padam) return; padam = false; calit = cubitZum = null; jariPadam.clear(); tetapZum(1, 0, 0); }
const setempatTeks = (p) => { const a = -pilih.r * Math.PI / 180, x = p.x - pilih.x, y = p.y - pilih.y; return [(x * Math.cos(a) - y * Math.sin(a)) / pilih.saiz, (x * Math.sin(a) + y * Math.cos(a)) / pilih.saiz]; };
const duaJari = () => { const r = pentas.getBoundingClientRect(), [a, b] = [...jariPadam.values()]; return { d: Math.hypot(a.x - b.x, a.y - b.y) || 1, x: (a.x + b.x) / 2 - r.left, y: (a.y + b.y) / 2 - r.top }; };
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
function padamGerak(e) {
  if (jariPadam.has(e.pointerId)) jariPadam.set(e.pointerId, { x: e.clientX, y: e.clientY });
  if (cubitZum && jariPadam.size === 2) { const t = duaJari(), z = had(cubitZum.z.s * t.d / cubitZum.d, 1, 6), k = z / cubitZum.z.s; tetapZum(z, t.x - (cubitZum.x - cubitZum.z.x) * k, t.y - (cubitZum.y - cubitZum.z.y) * k); return; }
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

const pasang = () => { const [a, b] = [...jari.values()]; return { d: Math.hypot(a.x - b.x, a.y - b.y) || 1, a: Math.atan2(b.y - a.y, b.x - a.x) * 180 / Math.PI }; };
const ambilSaiz = (i) => (i.img ? i.t : i.saiz);
function tetapSaiz(i, v) { if (i.img) i.t = had(v, 0.15 * H, 1.8 * H); else i.saiz = had(v, 30, 320); }
const putar = (r) => { const x = ((r + 180) % 360 + 360) % 360 - 180; return Math.abs(x) < 3 ? 0 : had(x, -90, 90); };
function garisan(x, y) { $('n-gx').hidden = !x; $('n-gy').hidden = !y; }

pentas.onpointerdown = (e) => {
  if (padam) { padamTurun(e); return; }
  if (!s.latar || langkah === 'simpan' || e.button > 0) return;
  e.preventDefault(); try { pentas.setPointerCapture(e.pointerId); } catch { /* penunjuk sudah tiada */ }
  const p = titik(e); jari.set(e.pointerId, p);
  if (jari.size === 2) { const i = gerak?.item; gerak = { cubit: pasang(), item: i, saiz: i ? ambilSaiz(i) : s.zum, r: i?.r || 0 }; return; }
  if (jari.size > 2) return;
  if (e.target === $('n-pemegang')) { gerak = { item: pilih, pegang: { d: Math.hypot(p.x - pilih.x, p.y - pilih.y) || 1, a: Math.atan2(p.y - pilih.y, p.x - pilih.x) * 180 / Math.PI }, saiz: ambilSaiz(pilih), r: pilih.r }; return; }
  const i = kena(p);
  if (i) { pilih = i; langkah = i.img ? 'app' : 'teks'; gerak = { item: i, mula: p, x: i.x, y: i.y }; segar(); } else gerak = langkah === 'latar' ? { mula: p, x: s.px, y: s.py } : null;
};
pentas.onpointermove = (e) => {
  if (padam) { padamGerak(e); return; }
  if (!jari.has(e.pointerId) || !gerak) return;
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
    if (i) { i.x = had(gerak.x + dx, 0, W); i.y = had(gerak.y + dy, 0, H); const gx = Math.abs(i.x - W / 2) < 12, gy = Math.abs(i.y - H / 2) < 12; if (gx) i.x = W / 2; if (gy) i.y = H / 2; garisan(gx, gy); } else { s.px = gerak.x + dx; s.py = gerak.y + dy; }
  }
  lukis();
};
pentas.onpointerup = pentas.onpointercancel = (e) => {
  if (padam) { padamNaik(e); return; }
  if (!jari.delete(e.pointerId)) return;
  if (!jari.size) { if (gerak) { garisan(false, false); if (langkah !== 'latar' || gerak.cubit) segar(); } gerak = null; } else if (gerak?.cubit) gerak = { cubit: null, mula: null, item: null, habis: true };
};

for (const b of seksyen.querySelectorAll('[data-l]')) b.onclick = () => pergi(b.dataset.l);
$('n-terus').onclick = () => pergi(LANGKAH[LANGKAH.indexOf(langkah) + 1]);
$('n-balik').onclick = () => pergi(LANGKAH[LANGKAH.indexOf(langkah) - 1]);
segar();
document.fonts.load(`100px ${FON}`).then(lukis, () => {});
