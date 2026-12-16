// Ikon rata kepada medan jarak (SDF) bagi setiap lapisan, supaya boleh dirender sebagai objek 3D.
// Kawasan warna yang berada di dalam kawasan lain ditimbulkan. Bentuknya diambil terus daripada ikon.
const N = 768, K = 256, KOSONG = 1e9; // N: resolusi medan jarak, K: resolusi mengesan kawasan
const kanvas = (w, h) => Object.assign(document.createElement('canvas'), { width: w, height: h });
const piksel = (g, n) => { const k = kanvas(n, n), c = k.getContext('2d', { willReadFrequently: true }); c.imageSmoothingQuality = 'high'; c.drawImage(g, 0, 0, n, n); return c.getImageData(0, 0, n, n).data; };

/** Jarak kuasa dua ke sel benar yang terdekat, dan indeks sel itu. */
function jarak(benar, n) {
  const d = new Float64Array(n * n), idx = new Int32Array(n * n), f = new Float64Array(n), v = new Int32Array(n), z = new Float64Array(n + 1), fi = new Int32Array(n);
  const lalu = (mula, langkah) => {
    let k = -1;
    for (let q = 0; q < n; q++) { f[q] = d[mula + q * langkah]; fi[q] = idx[mula + q * langkah]; }
    for (let q = 0; q < n; q++) {
      if (f[q] >= KOSONG) continue;
      let s = -Infinity;
      while (k >= 0) { const p = v[k]; s = (f[q] + q * q - f[p] - p * p) / (2 * (q - p)); if (s > z[k]) break; k--; }
      k++; v[k] = q; z[k] = k ? s : -Infinity; z[k + 1] = Infinity;
    }
    if (k < 0) return;
    for (let q = 0, j = 0; q < n; q++) { while (z[j + 1] < q) j++; const p = v[j]; d[mula + q * langkah] = (q - p) ** 2 + f[p]; idx[mula + q * langkah] = fi[p]; }
  };
  for (let i = 0; i < n * n; i++) { d[i] = benar(i) ? 0 : KOSONG; idx[i] = i; }
  for (let x = 0; x < n; x++) lalu(x, n);
  for (let y = 0; y < n; y++) lalu(y * n, 1);
  return { d, idx };
}
/** Jarak bertanda dalam piksel: negatif di dalam. Penjuru tajam dibulatkan sedikit dan gerigi dilicinkan. */
function medan(topeng, n, bulat, licin) {
  let dalam = (i) => topeng[i];
  if (bulat) { const a = jarak((i) => !topeng[i], n).d, b = jarak((i) => a[i] > bulat * bulat, n).d; dalam = (i) => topeng[i] && b[i] <= (bulat + 0.5) ** 2; }
  const luar = jarak(dalam, n).d, di = jarak((i) => !dalam(i), n).d, s = new Float32Array(n * n), t = new Float32Array(n * n);
  for (let i = 0; i < n * n; i++) s[i] = Math.sqrt(Math.min(luar[i], n * n)) - Math.sqrt(Math.min(di[i], n * n));
  const w = [0.06, 0.24, 0.4, 0.24, 0.06];
  for (let ulang = 0; ulang < licin; ulang++) {
    for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { let a = 0; for (let k = -2; k < 3; k++) a += w[k + 2] * s[y * n + Math.min(n - 1, Math.max(0, x + k))]; t[y * n + x] = a; }
    for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { let a = 0; for (let k = -2; k < 3; k++) a += w[k + 2] * t[Math.min(n - 1, Math.max(0, y + k)) * n + x]; s[y * n + x] = a; }
  }
  return s;
}

/** Kawasan rata atau berwarna beransur. Tepi tajam memisahkannya. */
function kawasan(p) {
  const n = K, label = new Int32Array(n * n).fill(-1), beza = (a, b) => Math.max(Math.abs(p[a * 4] - p[b * 4]), Math.abs(p[a * 4 + 1] - p[b * 4 + 1]), Math.abs(p[a * 4 + 2] - p[b * 4 + 2]));
  const padat = (i) => p[i * 4 + 3] > 200, rata = new Uint8Array(n * n);
  for (let y = 1; y < n - 1; y++) for (let x = 1; x < n - 1; x++) { const i = y * n + x; if (padat(i) && beza(i - 1, i + 1) < 26 && beza(i - n, i + n) < 26 && padat(i - 1) && padat(i + 1) && padat(i - n) && padat(i + n)) rata[i] = 1; }
  const hasil = [], baris = new Int32Array(n * n);
  for (let m = 0; m < n * n; m++) {
    if (!rata[m] || label[m] >= 0) continue;
    let a = 0, b = 0; const l = hasil.length, jum = [0, 0, 0]; baris[b++] = m; label[m] = l;
    while (a < b) { const i = baris[a++]; for (let c = 0; c < 3; c++) jum[c] += p[i * 4 + c]; for (const j of [i - 1, i + 1, i - n, i + n]) if (rata[j] && label[j] < 0 && beza(i, j) < 16) { label[j] = l; baris[b++] = j; } }
    hasil.push({ l, luas: b, warna: jum.map((v) => v / b) });
  }
  const jumlah = hasil.reduce((a, h) => a + h.luas, 0), simpan = hasil.filter((h) => h.luas > Math.max(24, jumlah * 0.0025)).sort((a, b) => b.luas - a.luas).slice(0, 16);
  return { label, senarai: simpan };
}

/** g: kanvas segi empat sama yang lutsinar di luar ikon. Memulangkan data tekstur untuk pemapar. */
export function bina(g, kasar = false) {
  const licin = kasar ? 9 : 3; // ikon beresolusi rendah perlukan garis tepi yang lebih dilicinkan
  const p = piksel(g, K), q = piksel(g, N), { label, senarai } = kawasan(p), skala = N / K, M = N * N;
  if (!senarai.length) throw new Error('ikon kosong');
  for (const r of senarai) Object.assign(r, jarak((i) => label[i] === r.l, K));
  // Setiap piksel: kawasan berdekatan yang warnanya paling hampir. Sempadan jatuh di tengah-tengah tepi licin.
  const milik = new Int8Array(M).fill(-1), sel = (i) => Math.min(K - 1, ((i / N) | 0) / skala | 0) * K + Math.min(K - 1, (i % N) / skala | 0);
  for (let i = 0; i < M; i++) {
    if (q[i * 4 + 3] < 128) continue;
    const s = sel(i); let dekat = Infinity; for (const r of senarai) dekat = Math.min(dekat, r.d[s]);
    const had = (Math.sqrt(dekat) + 2.6) ** 2; let baik = Infinity;
    senarai.forEach((r, n) => { if (r.d[s] > had) return; const j = r.idx[s] * 4, b = (q[i * 4] - p[j]) ** 2 + (q[i * 4 + 1] - p[j + 1]) ** 2 + (q[i * 4 + 2] - p[j + 2]) ** 2 + r.d[s]; if (b < baik) { baik = b; milik[i] = n; } });
  }
  // Aras: 0 jika bersentuhan dengan luar ikon, kemudian satu aras bagi setiap kawasan yang bersarang.
  const n = senarai.length, sentuh = new Int32Array(n), jiran = Array.from({ length: n }, () => new Int32Array(n));
  for (let y = 0; y < N - 4; y++) for (let x = 0; x < N - 4; x++) { const i = y * N + x, a = milik[i]; for (const j of [i + 3, i + 3 * N]) { const b = milik[j]; if (a === b) continue; if (a < 0) sentuh[b]++; else if (b < 0) sentuh[a]++; else { jiran[a][b]++; jiran[b][a]++; } } }
  const aras = new Int8Array(n).fill(-1), sama = (a, b) => { // warna a berbanding warna b yang paling dekat dengannya, supaya latar beransur pun dikenali
    let d = 0, c = 0; for (let i = 0; i < K * K; i += 3) { if (label[i] !== senarai[a].l) continue; const j = senarai[b].idx[i] * 4; d += Math.hypot(p[i * 4] - p[j], p[i * 4 + 1] - p[j + 1], p[i * 4 + 2] - p[j + 2]); c++; }
    return c > 0 && d / c < 46;
  };
  for (let a = 0; a < n; a++) { const tepi = sentuh[a], dalam = jiran[a].reduce((x, v) => x + v, 0); if (tepi > 12 && tepi > dalam * 0.5) aras[a] = 0; }
  if (!aras.includes(0)) aras[0] = 0;
  for (let l = 1; l < 5; l++) { const baru = []; for (let a = 0; a < n; a++) if (aras[a] < 0 && jiran[a].some((v, b) => v > 4 && aras[b] === l - 1)) baru.push(a); for (const a of baru) aras[a] = l; }
  for (let a = 0; a < n; a++) if (aras[a] < 0) aras[a] = 1;
  for (let a = 0; a < n; a++) if (aras[a] > 1) for (let b = 0; b < n; b++) if (aras[b] < aras[a] && sama(a, b)) aras[a] = aras[b]; // lubang pada huruf: kembali ke aras latarnya
  for (let a = 0; a < n; a++) aras[a] = Math.min(2, aras[a]);

  const padat = new Uint8Array(M), naik = [new Uint8Array(M), new Uint8Array(M)]; let adaNaik = false;
  for (let i = 0; i < M; i++) if (milik[i] >= 0) { padat[i] = 1; const l = aras[milik[i]]; if (l > 0) { naik[0][i] = 1; adaNaik = true; } if (l > 1) naik[1][i] = 1; }
  const s0 = medan(padat, N, 15, licin), s1 = adaNaik ? medan(naik[0], N, 3, licin) : null, s2 = naik[1].includes(1) ? medan(naik[1], N, 3, licin) : null, sdf = new Float32Array(M * 4), u = 2 / N;
  for (let i = 0; i < M; i++) { sdf[i * 4] = s0[i] * u; sdf[i * 4 + 1] = s1 ? s1[i] * u : 9; sdf[i * 4 + 2] = s2 ? s2[i] * u : 9; }
  // Warna setiap aras, dilanjutkan melepasi tepinya supaya dinding dan tepi bulat tak mengambil warna campuran.
  const warna = [0, 1, 2].map((l) => {
    const ada = senarai.map((r, k) => k).filter((k) => aras[k] === l), w = new Uint8Array(K * 2 * K * 2 * 4), W = K * 2; if (!ada.length) return w;
    for (let i = 0; i < W * W; i++) {
      const x = i % W, y = (i / W) | 0, s = (y >> 1) * K + (x >> 1), j = Math.min(N - 1, (y * N / W) | 0) * N + Math.min(N - 1, (x * N / W) | 0), m = milik[j];
      let r = m >= 0 && aras[m] === l ? senarai[m] : null; if (!r) { let d = Infinity; for (const k of ada) if (senarai[k].d[s] < d) { d = senarai[k].d[s]; r = senarai[k]; } }
      const t = r.idx[s] * 4, tengah = m >= 0 && aras[m] === l && r.d[s] === 0; // dalam kawasan: butiran asal kekal
      for (let c = 0; c < 3; c++) w[i * 4 + c] = tengah ? q[j * 4 + c] : p[t + c]; w[i * 4 + 3] = 255;
    }
    return w;
  });
  return { n: N, sdf, warna, sisiWarna: K * 2, aras: s2 ? 2 : s1 ? 1 : 0 };
}

const SEPARUH = 0.8; // separuh lebar ikon dalam ruang -1 hingga 1
/** Jarak ke petak berbucu bulat (j: jejari bucu). Jejari penuh menjadi bulatan. */
const petak = (x, y, j) => { const a = Math.abs(x) - SEPARUH + j, b = Math.abs(y) - SEPARUH + j; return Math.hypot(Math.max(a, 0), Math.max(b, 0)) + Math.min(Math.max(a, b), 0) - j; };
/** Adakah ikon sudah ada tapak sendiri (petak, bulat), atau hanya simbol tanpa tapak? */
export function adaTapak(asas) {
  const { n, sdf } = asas; let x0 = n, x1 = 0, y0 = n, y1 = 0, luas = 0;
  for (let i = 0; i < n * n; i++) if (sdf[i * 4] < 0) { const x = i % n, y = (i / n) | 0; luas++; if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
  const w = x1 - x0 + 1, h = y1 - y0 + 1; return luas / (w * h) > 0.76 && Math.max(w, h) / Math.min(w, h) < 1.12;
}
/** Warna tapak yang jelas di belakang simbol: putih, atau biru gelap jika simbol itu cerah. */
export function warnaTapak(asas) {
  const { n, sdf, warna, sisiWarna: W } = asas; let j = 0, c = 0;
  for (let y = 0; y < W; y += 4) for (let x = 0; x < W; x += 4) if (sdf[(((y * n / W) | 0) * n + ((x * n / W) | 0)) * 4] < 0) { const k = (y * W + x) * 4; j += warna[0][k] * 0.3 + warna[0][k + 1] * 0.59 + warna[0][k + 2] * 0.11; c++; }
  return c && j / c > 170 ? '#1746d1' : '#ffffff';
}
function kecilkan(w, W, m) { // warna ikut mengecil bersama simbolnya
  const a = kanvas(W, W), b = kanvas(W, W), c = b.getContext('2d', { willReadFrequently: true }); a.getContext('2d').putImageData(new ImageData(new Uint8ClampedArray(w), W), 0, 0);
  c.drawImage(a, 0, 0); c.imageSmoothingQuality = 'high'; c.drawImage(a, W * (1 - m) / 2, W * (1 - m) / 2, W * m, W * m); return new Uint8Array(c.getImageData(0, 0, W, W).data.buffer);
}
/** Tukar tapak ikon. pilih: { bentuk: 'asal'|'petak'|'bulat', bucu: 0-100, tapak: '#rrggbb' }. Hasil bina() tak diubah. */
export function ubahBentuk(asas, { bentuk, bucu, tapak }) {
  if (bentuk === 'asal') return asas;
  const { n, sdf, sisiWarna: W } = asas, j = bentuk === 'bulat' ? SEPARUH : bucu / 100 * 0.56, ada = asas.adaTapak, sal = ada ? 1 : 0, ruang = ada ? 0.06 : 0.1, M = n * n;
  // Saiz terbesar yang masih muat dalam tapak, dengan sedikit ruang di tepi.
  const titik = []; for (let i = 0; i < M; i += 3) { const d = sdf[i * 4 + sal]; if (d < 0 && d > -0.02) titik.push(((i % n) + 0.5) / n * 2 - 1, (((i / n) | 0) + 0.5) / n * 2 - 1); }
  let m = ada ? 1 : 0.76; while (m > 0.3) { let muat = true; for (let i = 0; i < titik.length && muat; i += 2) if (petak(titik[i] * m, titik[i + 1] * m, j) > -ruang) muat = false; if (muat) break; m -= 0.02; }
  const hasil = new Float32Array(M * 4), lapis = [sal, sal + 1];
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
    const i = (y * n + x) * 4; hasil[i] = petak((x + 0.5) / n * 2 - 1, (y + 0.5) / n * 2 - 1, j);
    if (m === 1) { hasil[i + 1] = sdf[i + 1]; hasil[i + 2] = sdf[i + 2]; continue; }
    const u = (x + 0.5 - n / 2) / m + n / 2 - 0.5, v = (y + 0.5 - n / 2) / m + n / 2 - 0.5, a = Math.min(n - 1.001, Math.max(0, u)), b = Math.min(n - 1.001, Math.max(0, v)), luar = Math.hypot(u - a, v - b) * 2 / n;
    const p = a | 0, q = b | 0, f = a - p, g = b - q, k = (q * n + p) * 4, r = k + n * 4;
    for (let l = 0; l < 2; l++) { const s = lapis[l]; hasil[i + 1 + l] = (((sdf[k + s] * (1 - f) + sdf[k + 4 + s] * f) * (1 - g) + (sdf[r + s] * (1 - f) + sdf[r + 4 + s] * f) * g) + luar) * m; }
  }
  if (ada) return { ...asas, sdf: hasil, warna: m === 1 ? asas.warna : [asas.warna[0], kecilkan(asas.warna[1], W, m), kecilkan(asas.warna[2], W, m)] };
  // Simbol tanpa tapak: simbol naik satu aras, dan tapak baharu diletakkan di belakangnya.
  const c = [1, 3, 5].map((k) => parseInt(tapak.slice(k, k + 2), 16)), dasar = new Uint8Array(W * W * 4), atas = new Uint8Array(asas.warna[1]);
  for (let i = 0; i < W * W; i++) { dasar.set(c, i * 4); dasar[i * 4 + 3] = 255; }
  if (asas.aras > 1) for (let y = 0; y < W; y++) for (let x = 0; x < W; x++) if (sdf[(((y * n / W) | 0) * n + ((x * n / W) | 0)) * 4 + 2] < 0) { const k = (y * W + x) * 4; atas.set(asas.warna[2].subarray(k, k + 4), k); }
  return { ...asas, sdf: hasil, aras: Math.min(2, asas.aras + 1), warna: [dasar, kecilkan(asas.warna[0], W, m), asas.aras ? kecilkan(atas, W, m) : asas.warna[1]] };
}
