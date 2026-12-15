/**
 * Kedudukan telefon dalam thumbnail. Jenis gambar (tangan kiri, tangan kanan, bingkai) diurus dalam thumbnail.js.
 * Tambah templat baharu di sini. Satu slot bagi setiap gambar:
 *   x, y = titik tengah gambar (0 hingga 1), t = tinggi (1 = setinggi thumbnail), r = putaran dalam darjah.
 */
import { t as tr } from './bahasa.js';
export const TEMPLAT = [
  { nama: tr('Kanan'), slot: [{ x: 0.78, y: 0.5, t: 0.86, r: 0 }] },
  { nama: tr('Kanan condong'), slot: [{ x: 0.79, y: 0.53, t: 0.9, r: 6 }] },
  { nama: tr('Kanan besar'), slot: [{ x: 0.79, y: 0.74, t: 1.3, r: 0 }] },
  { nama: tr('Kiri'), slot: [{ x: 0.22, y: 0.5, t: 0.86, r: 0 }] },
  { nama: tr('Kiri condong'), slot: [{ x: 0.21, y: 0.53, t: 0.9, r: -6 }] },
  { nama: tr('Tengah'), slot: [{ x: 0.5, y: 0.56, t: 0.82, r: 0 }] },
  { nama: tr('Dua di kanan'), slot: [{ x: 0.68, y: 0.56, t: 0.8, r: -8 }, { x: 0.86, y: 0.54, t: 0.86, r: 7 }] },
  { nama: tr('Kiri dan kanan'), slot: [{ x: 0.14, y: 0.54, t: 0.86, r: -7 }, { x: 0.86, y: 0.54, t: 0.86, r: 7 }] },
  { nama: tr('Kipas di kanan'), slot: [{ x: 0.6, y: 0.62, t: 0.7, r: -13 }, { x: 0.9, y: 0.62, t: 0.7, r: 13 }, { x: 0.75, y: 0.55, t: 0.82, r: 0 }] },
  { nama: tr('Tiga sebaris'), slot: [{ x: 0.18, y: 0.58, t: 0.76, r: 0 }, { x: 0.5, y: 0.58, t: 0.76, r: 0 }, { x: 0.82, y: 0.58, t: 0.76, r: 0 }] },
];
/** Kedudukan gambar dalam poster menegak. Ruang atas dibiarkan untuk tajuk. */
export const TEMPLAT_POSTER = [
  { nama: tr('Tengah bawah'), slot: [{ x: 0.5, y: 0.66, t: 0.56, r: 0 }] },
  { nama: tr('Condong'), slot: [{ x: 0.54, y: 0.66, t: 0.58, r: 6 }] },
  { nama: tr('Tengah atas'), slot: [{ x: 0.5, y: 0.36, t: 0.5, r: 0 }] },
  { nama: tr('Dua sebaris'), slot: [{ x: 0.28, y: 0.64, t: 0.42, r: -5 }, { x: 0.72, y: 0.64, t: 0.42, r: 5 }] },
  { nama: tr('Atas dan bawah'), slot: [{ x: 0.3, y: 0.42, t: 0.4, r: 0 }, { x: 0.7, y: 0.72, t: 0.4, r: 0 }] },
  { nama: tr('Tiga'), slot: [{ x: 0.24, y: 0.68, t: 0.36, r: -9 }, { x: 0.76, y: 0.68, t: 0.36, r: 9 }, { x: 0.5, y: 0.62, t: 0.46, r: 0 }] },
];
