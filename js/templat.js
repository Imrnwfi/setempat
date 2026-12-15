/**
 * Kedudukan telefon dalam thumbnail. Jenis gambar (tangan kiri, tangan kanan, bingkai) diurus dalam thumbnail.js.
 * Tambah templat baharu di sini. Satu slot bagi setiap gambar:
 *   x, y = titik tengah gambar (0 hingga 1), t = tinggi (1 = setinggi thumbnail), r = putaran dalam darjah.
 */
export const TEMPLAT = [
  { nama: 'Kanan', slot: [{ x: 0.78, y: 0.5, t: 0.86, r: 0 }] },
  { nama: 'Kanan condong', slot: [{ x: 0.79, y: 0.53, t: 0.9, r: 6 }] },
  { nama: 'Kanan besar', slot: [{ x: 0.79, y: 0.74, t: 1.3, r: 0 }] },
  { nama: 'Kiri', slot: [{ x: 0.22, y: 0.5, t: 0.86, r: 0 }] },
  { nama: 'Kiri condong', slot: [{ x: 0.21, y: 0.53, t: 0.9, r: -6 }] },
  { nama: 'Tengah', slot: [{ x: 0.5, y: 0.56, t: 0.82, r: 0 }] },
  { nama: 'Dua di kanan', slot: [{ x: 0.68, y: 0.56, t: 0.8, r: -8 }, { x: 0.86, y: 0.54, t: 0.86, r: 7 }] },
  { nama: 'Kiri dan kanan', slot: [{ x: 0.14, y: 0.54, t: 0.86, r: -7 }, { x: 0.86, y: 0.54, t: 0.86, r: 7 }] },
  { nama: 'Kipas di kanan', slot: [{ x: 0.6, y: 0.62, t: 0.7, r: -13 }, { x: 0.9, y: 0.62, t: 0.7, r: 13 }, { x: 0.75, y: 0.55, t: 0.82, r: 0 }] },
  { nama: 'Tiga sebaris', slot: [{ x: 0.18, y: 0.58, t: 0.76, r: 0 }, { x: 0.5, y: 0.58, t: 0.76, r: 0 }, { x: 0.82, y: 0.58, t: 0.76, r: 0 }] },
];
