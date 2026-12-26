// Auto Sensor: baca teks dalam screenshot, tandakan maklumat peribadi, kemudian kaburkan atau buang.
import { pasangBalik } from './balik.js';
import { t as tr } from './bahasa.js';
import { dedah } from './gerakan.js';
import { $, RalatPengguna, keadaan, tunjukRalat, namaAsas, muatTurun, keBlob } from './util.js';
import { bacaTsv, gabung, cariPeribadi } from './kesan.js';
import { pasangKongsi } from './kongsi.js';
import { potong } from './crop.js';
import { iaVideo } from './terima.js';
import { batalVideo, bukaSensorVideo } from './sensor-video.js';

const seksyen = $('sensor'), pentas = $('s-pentas'), isi = $('s-isi'), kanvas = $('s-kanvas'), lapis = $('s-lapis');
const ASAS = new URL('../', import.meta.url).href;
const JENIS = { nama: tr('Nama'), ic: tr('No. IC'), telefon: tr('Telefon'), emel: tr('Emel'), alamat: tr('Alamat'), akaun: tr('No. akaun'), lahir: tr('Tarikh lahir'), kad: tr('No. kad'), wang: tr('Jumlah RM'), qr: tr('Kod QR'), sendiri: tr('Sendiri') };
const had = (v, a, b) => Math.min(b, Math.max(a, v));
const kanvasBaru = (w, h) => Object.assign(document.createElement('canvas'), { width: Math.max(1, Math.round(w)), height: Math.max(1, Math.round(h)) });
let asal = null, fail, kotak = [], cara = 'blur', henti = null, pekerja = null, nombor = 0;

/* ---------- Membaca teks ---------- */
function baca(pgm, psm, isyarat, maklum) {
  return new Promise((ok, gagal) => {
    pekerja ??= new Worker(new URL('pekerja-ocr.js', import.meta.url));
    const p = pekerja, id = ++nombor;
    const tamat = (fn, v) => { p.removeEventListener('message', mesej); p.removeEventListener('error', rosak); isyarat.removeEventListener('abort', batal); fn(v); };
    const mesej = ({ data: d }) => { if (d.id !== id) return; if (d.tsv !== undefined) tamat(ok, d.tsv); else if (d.ralat) tamat(gagal, new Error(d.ralat)); else maklum(d); };
    const rosak = (e) => { e.preventDefault?.(); tamat(gagal, new Error(e.message || 'pekerja')); };
    const batal = () => { p.terminate(); pekerja = null; tamat(gagal, isyarat.reason); };
    p.addEventListener('message', mesej); p.addEventListener('error', rosak); isyarat.addEventListener('abort', batal);
    p.postMessage({ id, pgm, psm, asas: ASAS });
  });
}
/** Gambar kelabu (PGM) pada saiz yang sesuai untuk dibaca. */
function kelabu(sumber) {
  const { width: w, height: h } = sumber, skala = Math.min(w < 900 ? Math.min(2, 1200 / w) : 1, 3200 / Math.max(w, h)), k = kanvasBaru(w * skala, h * skala), c = k.getContext('2d', { willReadFrequently: true });
  c.imageSmoothingQuality = 'high'; c.fillStyle = '#fff'; c.fillRect(0, 0, k.width, k.height); c.drawImage(sumber, 0, 0, k.width, k.height);
  const d = c.getImageData(0, 0, k.width, k.height).data, kepala = new TextEncoder().encode(`P5\n${k.width} ${k.height}\n255\n`), pgm = new Uint8Array(kepala.length + d.length / 4);
  pgm.set(kepala); for (let i = 0, o = kepala.length; i < d.length; i += 4) pgm[o++] = d[i] * 0.299 + d[i + 1] * 0.587 + d[i + 2] * 0.114;
  return { pgm, skala };
}
async function cariQr(sumber) {
  try {
    if (!('BarcodeDetector' in self)) return [];
    const k = await new BarcodeDetector({ formats: ['qr_code'] }).detect(sumber);
    return k.map(({ boundingBox: b }) => ({ jenis: 'qr', x: b.x - b.width * 0.06, y: b.y - b.height * 0.06, w: b.width * 1.12, h: b.height * 1.12 }));
  } catch { return []; }
}
async function buka(f) {
  let i;
  try { i = await createImageBitmap(f, { imageOrientation: 'from-image' }); } catch { throw new RalatPengguna(tr('Gambar ini tak dapat dibuka.'), tr('Cuba gambar JPG, PNG atau WebP. Gambar HEIC dari iPhone perlu ditukar kepada JPG dahulu di pelayar ini.')); }
  const s = Math.min(1, 6000 / Math.max(i.width, i.height), Math.sqrt(16e6 / (i.width * i.height))), k = kanvasBaru(i.width * s, i.height * s);
  k.getContext('2d').drawImage(i, 0, 0, k.width, k.height); i.close(); return k;
}
function status(t, nota, maju) { $('s-status').textContent = t; $('s-nota').textContent = nota; if (maju === null) $('s-maju').removeAttribute('value'); else $('s-maju').value = maju; }

export async function bukaSensor(f) {
  if (iaVideo(f)) { henti?.abort(); bukaSensorVideo(f); return; }
  batalVideo(); seksyen.dataset.fail = 'gambar'; henti?.abort(); const kerja = henti = new AbortController(), { signal } = kerja;
  const dulu = seksyen.dataset.keadaan === 'hasil' || seksyen.dataset.tahan === 'hasil' ? 'hasil' : 'mula'; // dipulangkan jika crop dibatalkan
  status(tr('Membuka fail'), '', null); keadaan(seksyen, 'kerja');
  try {
    const penuh = await buka(f); signal.throwIfAborted();
    const dipotong = await potong(penuh); signal.throwIfAborted();
    if (!dipotong) { keadaan(seksyen, dulu); return; }
    const k = dipotong.img;
    asal = k; fail = f; kotak = []; kongsi.semula();
    let gagal = false;
    const qr = cariQr(k), { pgm, skala } = kelabu(k), mula = { n: 0 };
    const maklum = (d) => {
      if (d.maju) status(tr('Memuat turun alat, {0} daripada {1} MB', Math.round(d.maju[0] / 1e6), Math.round(d.maju[1] / 1e6)), tr('Sekali sahaja. Lain kali alat ini terus sedia, walaupun tanpa internet.'), d.maju[0] / d.maju[1]);
      else if (d.sedia || d.peratus !== undefined) status(tr('Mencari maklumat peribadi'), tr('Screenshot awak dibaca dalam telefon ini sahaja.'), (mula.n + (d.peratus || 0) / 100) / 2);
    };
    try {
      const satu = await baca(pgm, 11, signal, maklum); mula.n = 1; const dua = await baca(pgm, 3, signal, maklum); // dua cara membaca susun atur, supaya kurang yang terlepas
      kotak = cariPeribadi(gabung(bacaTsv(satu, skala), bacaTsv(dua, skala)));
    } catch (e) { signal.throwIfAborted(); console.warn('Pembaca teks gagal', e); pekerja?.terminate(); pekerja = null; gagal = true; }
    kotak.push(...await qr); signal.throwIfAborted();
    kotak = kotak.map((b) => kemas(b)).filter(Boolean);
    $('s-gagal').hidden = !gagal; zum = { s: 1, x: 0, y: 0 };
    keadaan(seksyen, 'hasil'); susun(); segar(); dedah([...lapis.children].map((e, i) => [e, kotak[i].x, kotak[i].y, kotak[i].w, kotak[i].h]), asal);
  } catch (e) { if (signal.aborted) return; tunjukRalat(seksyen, e); } finally { if (henti === kerja) henti = null; }
}
function kemas(b) {
  const x = had(Math.floor(b.x), 0, asal.width), y = had(Math.floor(b.y), 0, asal.height), w = had(Math.ceil(b.x + b.w), 0, asal.width) - x, h = had(Math.ceil(b.y + b.h), 0, asal.height) - y;
  return w > 2 && h > 2 ? { ...b, x, y, w, h, aktif: true } : null;
}

/* ---------- Menutup maklumat ---------- */
/** Kabur yang tak boleh dipulihkan: hanya beberapa petak warna purata diambil, kemudian susunannya diacak. */
function kaburkan(c, b) {
  const baris = 2, lajur = Math.max(4, Math.round(b.w / b.h * 2)), k = kanvasBaru(lajur, baris), x = k.getContext('2d'), d = asal.getContext('2d').getImageData(b.x, b.y, b.w, b.h).data, n = lajur * baris;
  const j = new Float64Array(n * 4);
  for (let py = 0, i = 0; py < b.h; py++) for (let px = 0; px < b.w; px++, i += 4) { const o = (Math.floor(py * baris / b.h) * lajur + Math.floor(px * lajur / b.w)) * 4; j[o] += d[i]; j[o + 1] += d[i + 1]; j[o + 2] += d[i + 2]; j[o + 3]++; }
  if (!b.acak) { b.acak = [...Array(n).keys()]; for (let i = n - 1; i > 0; i--) { const r = crypto.getRandomValues(new Uint32Array(1))[0] % (i + 1); [b.acak[i], b.acak[r]] = [b.acak[r], b.acak[i]]; } }
  const p = x.createImageData(lajur, baris);
  b.acak.forEach((o, i) => { const z = j[o * 4 + 3] || 1; for (let q = 0; q < 3; q++) p.data[i * 4 + q] = j[o * 4 + q] / z; p.data[i * 4 + 3] = 255; });
  x.putImageData(p, 0, 0); c.imageSmoothingEnabled = true; c.imageSmoothingQuality = 'high';
  c.drawImage(k, 0.25, 0.25, lajur - 0.5, baris - 0.5, b.x, b.y, b.w, b.h);
}
const tengah = (a) => a.sort((p, q) => p - q)[a.length >> 1];
/** Tampal dengan warna latar di keliling kotak. Latar berperingkat diikut baris demi baris. */
function buangkan(c, b) {
  const g = Math.max(2, Math.round(b.h * 0.1)), X = Math.max(0, b.x - g), Y = Math.max(0, b.y - g), w = Math.min(asal.width, b.x + b.w + g) - X, h = Math.min(asal.height, b.y + b.h + g) - Y, d = asal.getContext('2d').getImageData(X, Y, w, h).data;
  const di = (x, y) => { const i = (had(y, 0, h - 1) * w + had(x, 0, w - 1)) * 4; return [d[i], d[i + 1], d[i + 2]]; }, tepi = [];
  const l = b.x - X, t = b.y - Y;
  for (let x = 0; x < w; x++) for (let n = 0; n < g; n++) { if (t) tepi.push(di(x, n)); if (t + b.h < h) tepi.push(di(x, h - 1 - n)); }
  for (let y = 0; y < h; y++) for (let n = 0; n < g; n++) { if (l) tepi.push(di(n, y)); if (l + b.w < w) tepi.push(di(w - 1 - n, y)); }
  const med = [0, 1, 2].map((q) => tengah(tepi.map((p) => p[q]))), jauh = (p) => Math.abs(p[0] - med[0]) + Math.abs(p[1] - med[1]) + Math.abs(p[2] - med[2]);
  if (tepi.filter((p) => jauh(p) < 14).length > tepi.length * 0.75) { c.fillStyle = `rgb(${med})`; c.fillRect(b.x, b.y, b.w, b.h); return; }
  const sisi = (dari) => Array.from({ length: b.h }, (_, y) => { const a = []; for (let v = -2; v <= 2; v++) for (let n = 0; n < g; n++) a.push(di(dari + n, t + y + v)); return [0, 1, 2].map((q) => tengah(a.map((p) => p[q]))); });
  const ada = [l > 0, l + b.w < w], kiri = sisi(ada[0] ? 0 : w - g), kanan = sisi(ada[1] ? w - g : 0), o = c.createImageData(b.w, b.h);
  for (let y = 0, i = 0; y < b.h; y++) for (let x = 0; x < b.w; x++, i += 4) { const f = b.w > 1 ? x / (b.w - 1) : 0; for (let q = 0; q < 3; q++) o.data[i + q] = kiri[y][q] + (kanan[y][q] - kiri[y][q]) * f; o.data[i + 3] = 255; }
  c.putImageData(o, b.x, b.y);
}

/* ---------- Skrin ---------- */
let zum = { s: 1, x: 0, y: 0 }, lukisan = null;
function susun() {
  if (!asal) return;
  const s = Math.min(pentas.clientWidth / asal.width, pentas.clientHeight / asal.height);
  Object.assign(isi.style, { width: asal.width * s + 'px', height: asal.height * s + 'px' }); letakZum();
}
function letakZum() {
  const w = isi.offsetWidth, h = isi.offsetHeight, W = pentas.clientWidth, H = pentas.clientHeight, had2 = (v, n, N) => (n * zum.s <= N ? (N - n * zum.s) / 2 : had(v, N - n * zum.s, 0));
  zum.x = had2(zum.x, w, W); zum.y = had2(zum.y, h, H);
  isi.style.transform = `translate(${zum.x}px,${zum.y}px) scale(${zum.s})`; isi.style.setProperty('--z', zum.s);
  $('s-zumteks').textContent = Math.round(zum.s * 100) + '%'; $('s-zumkurang').disabled = zum.s <= 1; $('s-zumtambah').disabled = zum.s >= 6;
}
function zumKe(s, px = pentas.clientWidth / 2, py = pentas.clientHeight / 2) { s = had(s, 1, 6); const k = s / zum.s; zum = { s, x: px - (px - zum.x) * k, y: py - (py - zum.y) * k }; letakZum(); }
const letak = (e, b) => Object.assign(e.style, { left: b.x / asal.width * 100 + '%', top: b.y / asal.height * 100 + '%', width: b.w / asal.width * 100 + '%', height: b.h / asal.height * 100 + '%' });
function lukis() {
  if (kanvas.width !== asal.width || kanvas.height !== asal.height) { kanvas.width = asal.width; kanvas.height = asal.height; }
  const c = kanvas.getContext('2d'); c.clearRect(0, 0, kanvas.width, kanvas.height); c.drawImage(asal, 0, 0);
  for (const b of kotak) if (b.aktif) (cara === 'blur' ? kaburkan : buangkan)(c, b);
}
function segar() {
  kongsi.semula(); lukis();
  lapis.replaceChildren(...kotak.map((b) => { const e = document.createElement('i'); e.className = b.aktif ? '' : 'mati'; letak(e, b); return e; }));
  const n = kotak.filter((b) => b.jenis !== 'sendiri').length;
  $('s-tajuk').textContent = n ? tr('{0} maklumat dijumpai', n) : tr('Tiada maklumat dikesan');
  $('s-jenis').replaceChildren(...Object.keys(JENIS).filter((j) => kotak.some((b) => b.jenis === j)).map((j) => {
    const k = kotak.filter((b) => b.jenis === j), hidup = k.some((b) => b.aktif), b = document.createElement('button');
    b.type = 'button'; b.textContent = `${JENIS[j]} ${k.length}`; b.setAttribute('aria-pressed', hidup); b.onclick = () => { k.forEach((x) => { x.aktif = !hidup; }); segar(); }; return b;
  }));
}
for (const r of seksyen.querySelectorAll('input[name=scara]')) r.onchange = () => { cara = r.value; segar(); };

/* Satu jari: tekan kotak untuk hidup/mati, seret untuk kotak baharu. Dua jari: zum dan gerak. */
const jari = new Map(); let cubit = null;
const titik = (e) => { const r = isi.getBoundingClientRect(); return { x: had((e.clientX - r.left) / r.width, 0, 1) * asal.width, y: had((e.clientY - r.top) / r.height, 0, 1) * asal.height }; };
const buangLukisan = () => { lukisan?.e?.remove(); lukisan = null; };
pentas.onpointerdown = (e) => {
  if (e.button > 0 || !asal) return;
  e.preventDefault(); try { pentas.setPointerCapture(e.pointerId); } catch { /* penunjuk sudah tiada */ }
  jari.set(e.pointerId, { x: e.clientX, y: e.clientY });
  if (jari.size === 2) { buangLukisan(); const [a, b] = [...jari.values()], r = pentas.getBoundingClientRect(); cubit = { d: Math.hypot(a.x - b.x, a.y - b.y) || 1, x: (a.x + b.x) / 2 - r.left, y: (a.y + b.y) / 2 - r.top, z: { ...zum } }; }
  else if (jari.size === 1) lukisan = { id: e.pointerId, p: titik(e), x: e.clientX, y: e.clientY };
};
pentas.onpointermove = (e) => {
  if (!jari.has(e.pointerId)) return;
  jari.set(e.pointerId, { x: e.clientX, y: e.clientY });
  if (cubit) {
    if (jari.size < 2) return;
    const [a, b] = [...jari.values()], r = pentas.getBoundingClientRect(), s = had(cubit.z.s * Math.hypot(a.x - b.x, a.y - b.y) / cubit.d, 1, 6), k = s / cubit.z.s;
    zum = { s, x: (a.x + b.x) / 2 - r.left - (cubit.x - cubit.z.x) * k, y: (a.y + b.y) / 2 - r.top - (cubit.y - cubit.z.y) * k }; letakZum(); return;
  }
  const l = lukisan; if (!l || l.id !== e.pointerId || (!l.e && Math.hypot(e.clientX - l.x, e.clientY - l.y) < 7)) return;
  if (!l.e) { l.e = document.createElement('i'); l.e.className = 'baharu'; lapis.append(l.e); }
  const p = titik(e); l.b = { x: Math.min(p.x, l.p.x), y: Math.min(p.y, l.p.y), w: Math.abs(p.x - l.p.x), h: Math.abs(p.y - l.p.y) }; letak(l.e, l.b);
};
pentas.onpointerup = pentas.onpointercancel = (e) => {
  if (!jari.delete(e.pointerId)) return;
  if (cubit) { if (!jari.size) cubit = null; return; }
  const l = lukisan; if (!l || l.id !== e.pointerId) return;
  buangLukisan(); if (e.type === 'pointercancel') return;
  if (l.b) { const b = kemas({ ...l.b, jenis: 'sendiri' }); if (b) { kotak.push(b); segar(); } return; }
  const ruang = 8 * asal.width / isi.getBoundingClientRect().width; // senang ditekan walaupun kotaknya kecil
  const kena = kotak.filter((b) => l.p.x > b.x - ruang && l.p.x < b.x + b.w + ruang && l.p.y > b.y - ruang && l.p.y < b.y + b.h + ruang).sort((a, b) => a.w * a.h - b.w * b.h)[0];
  if (!kena) return;
  if (kena.jenis === 'sendiri') kotak.splice(kotak.indexOf(kena), 1); else kena.aktif = !kena.aktif;
  segar();
};
pentas.onwheel = (e) => { if (!asal) return; e.preventDefault(); const r = pentas.getBoundingClientRect(); zumKe(zum.s * (e.deltaY < 0 ? 1.2 : 1 / 1.2), e.clientX - r.left, e.clientY - r.top); };
$('s-zumtambah').onclick = () => zumKe(zum.s * 1.5); $('s-zumkurang').onclick = () => zumKe(zum.s / 1.5);
new ResizeObserver(susun).observe(pentas);

/* ---------- Simpan ---------- */
// Fail dilukis semula dari awal, jadi maklumat asal dan data tersembunyi (EXIF) tak ikut sekali.
const namaFail = (j) => `${namaAsas(fail.name)}-sensor.${j === 'image/jpeg' ? 'jpg' : 'png'}`;
async function hasil() { lukis(); const j = fail.type === 'image/jpeg' ? 'image/jpeg' : 'image/png'; return { blob: await keBlob(kanvas, j, 0.93), nama: namaFail(j) }; }
const kongsi = pasangKongsi($('s-kongsi'), async () => [await hasil()]);
$('s-turun').onclick = async () => { const h = await hasil(); muatTurun(h.blob, h.nama); };
$('s-batal').onclick = () => { if (batalVideo()) return; henti?.abort(); henti = null; keadaan(seksyen, 'mula'); };
$('s-fail').onchange = (e) => { const f = e.target.files[0]; e.target.value = ''; if (f) bukaSensor(f); };
for (const b of seksyen.querySelectorAll('[data-semula]')) b.onclick = () => $(seksyen.dataset.fail === 'video' ? 'sv-fail' : 's-fail').click();
pasangBalik(['sensor'], seksyen);
