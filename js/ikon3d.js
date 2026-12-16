// Ikon 3D: sediakan ikon untuk AI, kemudian buang latar warna kunci daripada hasilnya dalam pelayar.
import { keBlob } from './util.js';
import { bersihPantulan, kesanWarna, topengWarna } from './kunci.js';

const SISI = 504, KUNCI = { hijau: '#00B140', merah: '#FF00C8' }; // model menerima rujukan di bawah 512 piksel
const kanvas = (w, h) => Object.assign(document.createElement('canvas'), { width: w, height: h });
const konteks = (k) => { const c = k.getContext('2d', { willReadFrequently: true }); c.imageSmoothingQuality = 'high'; return c; };
async function buka(fail) { // <img> supaya SVG juga boleh dibuka
  const url = URL.createObjectURL(fail), i = new Image(); i.src = url;
  try { await i.decode(); } finally { setTimeout(() => URL.revokeObjectURL(url), 1000); }
  return [i, i.naturalWidth || SISI, i.naturalHeight || SISI];
}
/** Warna kunci mesti jauh daripada warna ikon: hijau, kecuali ikon itu sendiri hijau. */
function pilihKunci(p) {
  let hijau = 0, merah = 0, n = 0;
  for (let i = 0; i < p.length; i += 4) {
    if (p[i + 3] < 128) continue; n++; const [r, g, b] = [p[i], p[i + 1], p[i + 2]];
    if (g > 70 && g > r * 1.25 && g > b * 1.15) hijau++; else if (r > 120 && b > 80 && r > g * 1.5 && b > g * 1.3) merah++;
  }
  return hijau > n * 0.02 && hijau > merah ? 'merah' : 'hijau';
}
const BESAR = 768;
export async function sediaIkon(fail) {
  const [g, gw, gh] = await buka(fail), sisi = 614, s0 = sisi / Math.max(gw, gh), kasar = !/svg/.test(fail.type) && Math.max(gw, gh) < 300;
  let w = Math.max(1, Math.round(gw * s0)), h = Math.max(1, Math.round(gh * s0)), k = kanvas(w, h); konteks(k).drawImage(g, 0, 0, w, h);
  const tepi = kesanWarna(k, w, h), sudut = konteks(k).getImageData(0, 0, 1, 1).data; // JPG dengan latar putih: buang putih di sekeliling ikon
  if (sudut[3] > 250 && tepi.sesuai && !tepi.tepu && Math.min(...tepi.warna) > 238) k = topengWarna(k, tepi, 0.15);
  const d = konteks(k).getImageData(0, 0, w, h).data, kunci = pilihKunci(d); let x0 = w, y0 = h, x1 = -1, y1 = -1; // ruang kosong di sekeliling ikon tak dikira
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (d[(y * w + x) * 4 + 3] > 24) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
  if (x1 < 0) throw new Error('ikon kosong');
  w = x1 - x0 + 1; h = y1 - y0 + 1;
  const lukis = (n, warna) => { const o = kanvas(n, n), c = konteks(o), z = n * 0.8 / Math.max(w, h); if (warna) { c.fillStyle = warna; c.fillRect(0, 0, n, n); } c.drawImage(k, x0, y0, w, h, (n - w * z) / 2, (n - h * z) / 2, w * z, h * z); return o; };
  return { kunci, kasar, besar: lukis(BESAR), url: lukis(SISI).toDataURL(), b64: lukis(SISI, KUNCI[kunci]).toDataURL('image/jpeg', 0.94).split(',')[1] };
}
/** Versi lutsinar dan putih. Jika AI tak membuat latar sekata, gambar asal dikekalkan ({}). */
export async function siapIkon(blob) {
  const g = await createImageBitmap(blob), w = g.width, h = g.height, kesan = kesanWarna(g, w, h);
  if (!kesan.tepu || !kesan.sesuai) { g.close(); return {}; }
  const k = kanvas(w, h), c = konteks(k); c.drawImage(g, 0, 0); g.close();
  const t = topengWarna(k, kesan, 0.3); bersihPantulan(k, kesan, 0.3); c.globalCompositeOperation = 'destination-in'; c.drawImage(t, 0, 0);
  const p = kanvas(w, h), d = konteks(p); d.fillStyle = '#fff'; d.fillRect(0, 0, w, h); d.drawImage(k, 0, 0);
  const jadi = async (x) => { const b = await keBlob(x, 'image/png'); return { blob: b, url: URL.createObjectURL(b) }; };
  return { lutsinar: await jadi(k), putih: await jadi(p), latar: 'lutsinar' };
}
