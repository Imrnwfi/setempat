// Menjejak kotak dalam video: cari semula tampalan kecil yang sama pada sampel seterusnya. Tiada capaian skrin di sini, jadi mudah diuji.
// sampel: { w, h, t: [saat], g: [Uint8Array kelabu w*h] }. Sampel yang tak berubah berkongsi Uint8Array yang sama.

/** Petak 12x12 yang berubah antara dua bingkai kelabu. Pulangan: { n, atas, bawah } dalam piksel kecil. */
export function beza(a, b, w, h, had = 4) {
  if (a === b) return { n: 0, atas: 0, bawah: 0 }; const P = 12; let n = 0, atas = h, bawah = 0;
  for (let y = 0; y < h; y += P) for (let x = 0; x < w; x += P) {
    const y2 = Math.min(h, y + P), x2 = Math.min(w, x + P); let j = 0; for (let v = y; v < y2; v++) for (let u = x, i = v * w + x; u < x2; u++, i++) { const d = a[i] - b[i]; j += d < 0 ? -d : d; }
    if (j > had * (y2 - y) * (x2 - x)) { n++; if (y < atas) atas = y; if (y2 > bawah) bawah = y2; }
  }
  return { n, atas: n ? atas : 0, bawah };
}

/** Tampalan sekeliling kotak, dengan sedikit latar supaya ia unik. */
function tampalan(g, w, h, b) {
  const x = Math.max(0, Math.round(b.x) - 4), y = Math.max(0, Math.round(b.y) - 3), X = Math.min(w, Math.round(b.x + b.w) + 4), Y = Math.min(h, Math.round(b.y + b.h) + 3), pw = X - x, ph = Y - y; if (pw < 6 || ph < 5) return null;
  const p = new Float32Array(pw * ph); for (let v = 0; v < ph; v++) for (let u = 0; u < pw; u++) p[v * pw + u] = g[(y + v) * w + x + u]; return { p, w: pw, h: ph, x, y };
}
/** Persamaan -1 hingga 1 pada kedudukan (x, y). Bahagian di luar bingkai diabaikan; kurang daripada 45% kelihatan dikira tiada. */
function sama(T, g, w, h, x, y) {
  const u0 = Math.max(0, -x), v0 = Math.max(0, -y), u1 = Math.min(T.w, w - x), v1 = Math.min(T.h, h - y), n = (u1 - u0) * (v1 - v0); if (u1 <= u0 || v1 <= v0 || n < 0.45 * T.w * T.h) return -1;
  let a = 0, b = 0, aa = 0, bb = 0, ab = 0; for (let v = v0; v < v1; v++) { let i = v * T.w + u0, j = (y + v) * w + x + u0; for (let u = u0; u < u1; u++, i++, j++) { const p = T.p[i], q = g[j]; a += p; b += q; aa += p * p; bb += q * q; ab += p * q; } }
  const va = aa - a * a / n, vb = bb - b * b / n; return va < n * 6 || vb < n * 6 ? -1 : (ab - a * b / n) / Math.sqrt(va * vb);
}
/** Kedudukan terbaik di sekitar (x, y). */
function halus(T, g, w, h, x, y, r) { let m = { s: -1, x, y }; for (let v = -r; v <= r; v++) for (let u = -r; u <= r; u++) { const s = sama(T, g, w, h, x + u, y + v); if (s > m.s) m = { s, x: x + u, y: y + v }; } return m; }
function cari(T, g, w, h, x, y, calon) {
  let m = { s: -1, x, y }; const cuba = (u, v) => { const s = sama(T, g, w, h, u, v); if (s > m.s) m = { s, x: u, y: v }; };
  for (const [dx, dy] of calon) { cuba(x + dx, y + dy); if (m.s > 0.97) return m; } if (m.s > 0.6) { const k = halus(T, g, w, h, m.x, m.y, 2); if (k.s > 0.88) return k; }
  // Skrol: sepanjang menegak, kemudian mendatar. Kamera: sekitar kedudukan lama.
  for (let v = -T.h + 4; v < h - 4; v++) cuba(x, v); for (let u = -T.w + 4; u < w - 4; u++) cuba(u, y); for (let v = -10; v <= 10; v += 2) for (let u = -10; u <= 10; u += 2) cuba(x + u, y + v);
  return m.s > 0.4 ? halus(T, g, w, h, m.x, m.y, 2) : m;
}

/** Anjakan yang sudah dilihat antara dua sampel, termasuk yang ditemui ketika menjejak ke arah sebaliknya. */
function gerakan(kongsi, i, n) {
  const s = []; for (const [k, t] of [[`${i}>${n}`, 1], [`${n}>${i}`, -1]]) for (const [a, b, u] of kongsi.get(k) || []) { const p = s.find((q) => Math.abs(q[0] - a * t) < 2 && Math.abs(q[1] - b * t) < 2); if (p) p[2] += u; else s.push([a * t, b * t, u]); }
  return s.sort((a, b) => b[2] - a[2]);
}
const dekat = (a, b, had = 3) => Math.abs(a[0] - b[0]) <= had && Math.abs(a[1] - b[1]) <= had;

const CUKUP = 0.74, SAUH = 0.5, LUNCUR = 3;
/**
 * Jejak satu kotak dari sampel k ke depan dan ke belakang sehingga ia hilang. kongsi: Map anjakan yang berjaya bagi setiap langkah, supaya kotak sebelah membantu.
 * Pulangan: { k0, k1, x: Float32Array, y: Float32Array, w, h } dalam piksel kecil.
 */
export function jejak(sampel, k, b, kongsi = new Map(), undi = true) {
  const { w, h, g } = sampel, T0 = tampalan(g[k], w, h, b), pos = new Map([[k, [b.x, b.y]]]); let k0 = k, k1 = k; const longgar = new Set();
  if (T0) for (const arah of [1, -1]) {
    let T = T0, px = T0.x, py = T0.y, laju = [0, 0], hilang = 0; const simpan = [];
    for (let i = k + arah; i >= 0 && i < g.length; i += arah) {
      const kunci = `${i - arah}>${i}`, kaw = gerakan(kongsi, i - arah, i);
      if (g[i] === g[i - arah] && !hilang) { pos.set(i, [b.x + px - T0.x, b.y + py - T0.y]); laju = [0, 0]; if (arah > 0) k1 = i; else k0 = i; continue; }
      let m = cari(T, g[i], w, h, px, py, [[0, 0], laju, ...kaw]); const asal = m.s > 0.2 ? halus(T0, g[i], w, h, m.x, m.y, 1) : m;
      if (asal.s > m.s) m = asal;
      // Nombor lain yang serupa rupanya boleh menipu. Lompatan jauh hanya diterima jika kotak lain turut bergerak begitu, atau jika padanannya hampir tepat.
      const ramai = kaw.filter((q) => q[2] >= 2), selari = (m) => { const a = [m.x - px, m.y - py]; return dekat(a, [0, 0], 4) || (ramai.length ? ramai : kaw).some((q) => dekat(a, q, 4)); };
      let sah = selari(m) || asal.s > (ramai.length ? 0.93 : 0.86); if (!sah) for (const q of kaw.slice(0, 4)) { const n = halus(T0, g[i], w, h, px + Math.round(q[0]), py + Math.round(q[1]), 3); if (n.s >= CUKUP) { m = n; asal.s = n.s; sah = true; break; } }
      if (m.s >= CUKUP && asal.s >= SAUH && sah) {
        // Dijumpai semula selepas hilang sebentar: isi jurang di antara kedudukan sah terakhir dengan kedudukan ini
        if (hilang) { const [ax, ay] = pos.get(i - arah * (hilang + 1)), cx = b.x + m.x - T0.x, cy = b.y + m.y - T0.y; for (let n = 1; n <= hilang; n++) { const s = n / (hilang + 1), j = i - arah * (hilang + 1 - n); pos.set(j, [ax + (cx - ax) * s, ay + (cy - ay) * s]); longgar.add(j); } simpan.length = 0; }
        laju = hilang ? [0, 0] : [m.x - px, m.y - py]; px = m.x; py = m.y; const hilang0 = hilang; hilang = 0; pos.set(i, [b.x + px - T0.x, b.y + py - T0.y]); if (arah > 0) k1 = i; else k0 = i;
        if (undi && !hilang0) { const s = kongsi.get(kunci) || [], q = s.find((z) => Math.abs(z[0] - laju[0]) < 2 && Math.abs(z[1] - laju[1]) < 2); if (q) q[2]++; else s.push([...laju, 1]); kongsi.set(kunci, s); }
        if (asal.s < 0.85) longgar.add(i); // separuh terlindung atau kabur: beri ruang lebih
        if (asal.s < 0.9) { const t = tampalan(g[i], w, h, { x: px + 4, y: py + 3, w: T0.w - 8, h: T0.h - 6 }); if (t && t.w === T0.w && t.h === T0.h) T = t; } else T = T0; continue;
      }
      // Tak dijumpai: ikut gerakan kotak lain atau gerakan terakhir sebentar, contohnya semasa ia masuk ke bawah pengepala
      ++hilang; if (hilang > LUNCUR && !(ramai.length && Math.abs(sampel.t[i] - sampel.t[i - arah * hilang]) < 0.6)) break; const d = kaw[0] || laju; px += d[0]; py += d[1]; const keluar = px + T0.w < 0 || py + T0.h < 0 || px > w || py > h;
      simpan.push([i, [b.x + px - T0.x, b.y + py - T0.y]]); if (d[0] || d[1]) { while (simpan.length) { const [j, a] = simpan.shift(); pos.set(j, a); } if (arah > 0) k1 = i; else k0 = i; }
      if (keluar) break; // kedudukan terakhir di luar bingkai turut disimpan, supaya laluannya ditutup
    }
  }
  const n = k1 - k0 + 1, x = new Float32Array(n), y = new Float32Array(n); let a = pos.get(k0); for (let i = 0; i < n; i++) { a = pos.get(k0 + i) || a; x[i] = a[0]; y[i] = a[1]; }
  return { k0, k1, x, y, w: b.w, h: b.h, longgar };
}

/** Kotak yang terhenti di hujung ketika skrin bergerak laju diteruskan selangkah lagi mengikut gerakan kotak lain. */
export function sambungHujung(j, kongsi, sampel) {
  for (const arah of [1, -1]) {
    const i = arah > 0 ? j.k1 : j.k0, n = i + arah; if (n < 0 || n >= sampel.g.length) continue; const d = gerakan(kongsi, i, n)[0]; if (!d || Math.hypot(d[0], d[1]) < 3) continue;
    const q = arah > 0 ? j.x.length - 1 : 0, x = new Float32Array(j.x.length + 1), y = new Float32Array(x.length), m = arah > 0 ? 0 : 1; x.set(j.x, m); y.set(j.y, m); const h = arah > 0 ? x.length - 1 : 0; x[h] = j.x[q] + d[0]; y[h] = j.y[q] + d[1]; j.x = x; j.y = y; if (arah > 0) j.k1 = n; else j.k0 = n;
  }
}
/** Indeks sampel terakhir pada atau sebelum masa t. */
export function indeks(T, t) { let a = 0, b = T.length - 1; while (a < b) { const m = (a + b + 1) >> 1; if (T[m] <= t + 1e-4) a = m; else b = m - 1; } return a; }
/** Kotak pada masa t, dalam piksel kecil. Antara dua sampel, kedua-dua kedudukan dan laluan di antaranya ditutup, jadi gerakan laju tak mendedahkan apa-apa. */
export function kotakPada(j, T, t) {
  const a = indeks(T, t), s = []; for (const i of [a, Math.min(a + 1, T.length - 1)]) if (i >= j.k0 && i <= j.k1) s.push(i - j.k0); if (!s.length) return null;
  if (T[a] >= t - 1e-3 && a >= j.k0 && a <= j.k1) s.length = 1;
  // Padanan kurang pasti, contohnya rakaman kamera yang kabur: tutup juga laluan sampel sebelum dan selepasnya
  const ragu = s.some((i) => j.longgar.has(i + j.k0)); if (ragu) for (const i of [a - 1, a + 2]) if (i >= j.k0 && i <= j.k1) s.push(i - j.k0);
  const r = ragu ? 3 : 1, x = Math.min(...s.map((i) => j.x[i])) - r, y = Math.min(...s.map((i) => j.y[i])) - r; return { x, y, w: Math.max(...s.map((i) => j.x[i])) + j.w + r - x, h: Math.max(...s.map((i) => j.y[i])) + j.h + r - y };
}
