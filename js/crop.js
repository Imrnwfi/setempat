// Skrin crop. potong(img) memulangkan { img, kotak } atau null jika dibatalkan. kotak dalam piksel gambar asal.
import { $ } from './util.js';

const skrin = $('crop'), ruang = $('c-ruang'), isi = $('c-isi'), kanvas = $('c-kanvas'), bingkai = $('c-kotak');
const had = (v, a, b) => Math.min(b, Math.max(a, v));
const MIN = 44, DEKAT = 26; // piksel skrin
let img, k, skala, nisbah, tarik = null, selesai = null;

function lukis() {
  Object.assign(bingkai.style, { left: k.x * skala + 'px', top: k.y * skala + 'px', width: k.w * skala + 'px', height: k.h * skala + 'px' });
  bingkai.classList.toggle('tetap', !!nisbah);
}
function susun() {
  if (!img) return;
  skala = Math.min((ruang.clientWidth - 40) / img.width, (ruang.clientHeight - 40) / img.height);
  const w = img.width * skala, h = img.height * skala, d = Math.min(devicePixelRatio || 1, 2);
  isi.style.width = w + 'px'; isi.style.height = h + 'px';
  kanvas.width = Math.max(1, Math.round(w * d)); kanvas.height = Math.max(1, Math.round(h * d));
  const c = kanvas.getContext('2d'); c.imageSmoothingQuality = 'high'; c.drawImage(img, 0, 0, kanvas.width, kanvas.height);
  lukis();
}
/** Kotak terbesar bagi nisbah yang dipilih, di tengah kotak sekarang. */
function ikutNisbah() {
  if (nisbah) {
    const x = k.x + k.w / 2, y = k.y + k.h / 2, w = Math.min(img.width, img.height * nisbah), h = w / nisbah;
    k = { w, h, x: had(x - w / 2, 0, img.width - w), y: had(y - h / 2, 0, img.height - h) };
  }
  lukis();
}
const titik = (e) => { const r = isi.getBoundingClientRect(); return { x: (e.clientX - r.left) / skala, y: (e.clientY - r.top) / skala }; };
ruang.onpointerdown = (e) => {
  if (tarik || e.button > 0) return;
  const p = titik(e), d = DEKAT / skala, dekat = (a, b) => Math.abs(a - b) <= d;
  if (p.x < k.x - d || p.x > k.x + k.w + d || p.y < k.y - d || p.y > k.y + k.h + d) return;
  let sx = dekat(p.x, k.x + k.w) ? 1 : dekat(p.x, k.x) ? -1 : 0, sy = dekat(p.y, k.y + k.h) ? 1 : dekat(p.y, k.y) ? -1 : 0;
  if (nisbah && !(sx && sy)) sx = sy = 0; // nisbah tetap: hanya bucu yang boleh ditarik
  e.preventDefault(); try { ruang.setPointerCapture(e.pointerId); } catch { /* penunjuk sudah tiada */ }
  tarik = { id: e.pointerId, p, sx, sy, k: { ...k } };
};
ruang.onpointermove = (e) => {
  if (tarik?.id !== e.pointerId) return;
  const p = titik(e), dx = p.x - tarik.p.x, dy = p.y - tarik.p.y, a = tarik.k, { sx, sy } = tarik, W = img.width, H = img.height, min = Math.min(MIN / skala, W, H);
  if (!sx && !sy) k = { ...a, x: had(a.x + dx, 0, W - a.w), y: had(a.y + dy, 0, H - a.h) };
  else {
    const mw = sx > 0 ? W - a.x : a.x + a.w, mh = sy > 0 ? H - a.y : a.y + a.h;
    let w = sx ? had(a.w + sx * dx, min, mw) : a.w, h = sy ? had(a.h + sy * dy, min, mh) : a.h;
    if (nisbah) { w = Math.min(Math.max(w, h * nisbah), mw, mh * nisbah); h = w / nisbah; }
    k = { w, h, x: sx < 0 ? a.x + a.w - w : a.x, y: sy < 0 ? a.y + a.h - h : a.y };
  }
  lukis();
};
ruang.onpointerup = ruang.onpointercancel = (e) => { if (tarik?.id === e.pointerId) tarik = null; };

const pilihan = [...skrin.querySelectorAll('input[name=cnisbah]')];
let sama = 0;
for (const r of pilihan) r.onchange = () => { nisbah = r.value === 'sama' ? sama : Number(r.value); ikutNisbah(); };
function tamat(hasil) { const f = selesai; selesai = null; img = null; tarik = null; if (skrin.open) skrin.close(); f?.(hasil); }
$('c-batal').onclick = () => tamat(null);
skrin.onclose = () => { if (selesai) tamat(null); }; // butang kembali telefon
$('c-guna').onclick = () => {
  const x = Math.round(k.x), y = Math.round(k.y), w = Math.max(1, Math.round(k.w)), h = Math.max(1, Math.round(k.h));
  const c = Object.assign(document.createElement('canvas'), { width: w, height: h });
  c.getContext('2d').drawImage(img, x, y, w, h, 0, 0, w, h);
  tamat({ img: c, kotak: { x, y, w, h } });
};
addEventListener('resize', susun);

/** kotak: crop yang lepas. nisbahSama: kekalkan bentuk gambar yang diganti. */
export function potong(gambar, { kotak, nisbahSama } = {}) {
  selesai?.(null);
  img = gambar; sama = nisbahSama || 0; nisbah = sama;
  k = kotak ? { ...kotak } : { x: 0, y: 0, w: img.width, h: img.height };
  $('c-sama').hidden = !sama;
  for (const r of pilihan) r.checked = r.value === (sama ? 'sama' : '0');
  return new Promise((ok) => { selesai = ok; skrin.showModal(); susun(); if (nisbah) ikutNisbah(); });
}
