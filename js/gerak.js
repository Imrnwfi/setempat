// Pergerakan views daripada gambaran harian. Tiada DOM di sini.
// titik: [{ t, v: Map(id -> views) }] ikut masa. Antara dua gambaran, views baharu dianggap datang sekata, jadi hari yang terlepas dianggarkan.
const HARI = 864e5;
/** muatNaik(id) memulangkan masa upload. Video lama yang baru dimasukkan ke senarai tak dikira sebagai views baharu; video yang baru diupload dikira dari sifar. */
export function buatGerak(titik, muatNaik) {
  const s = [...titik].sort((a, b) => a.t - b.t), kini = s.at(-1)?.t || 0, mula = s[0]?.t || 0;
  const jurang = s.slice(1).map((b, i) => { const a = s[i], d = new Map(); for (const [id, v] of b.v) { const w = a.v.get(id); if (w !== undefined) { if (v !== w) d.set(id, v - w); } else if (muatNaik(id) >= a.t - HARI && v) d.set(id, v); } return { a: a.t, b: b.t, d }; }).filter((x) => x.b > x.a);
  const antara = (id, dari, hingga) => { let n = 0; for (const j of jurang) { const p = Math.min(hingga, j.b) - Math.max(dari, j.a); if (p <= 0) continue; let x = 0; for (const [k, v] of j.d) if (id.has(k)) x += v; n += x * p / (j.b - j.a); } return n; };
  const simpan = new Map(), setiap = (n) => { if (!simpan.has(n)) { const m = new Map(); for (const j of jurang) { const p = j.b - Math.max(kini - n * HARI, j.a); if (p > 0) for (const [k, v] of j.d) m.set(k, (m.get(k) || 0) + v * Math.min(p, j.b - j.a) / (j.b - j.a)); } for (const [k, v] of m) m.set(k, Math.round(v)); simpan.set(n, m); } return simpan.get(n); };
  return {
    kini, mula, hari: (kini - mula) / HARI,
    /** Views baharu setiap video dalam n hari terakhir. */
    setiap,
    /** baru: views dalam n hari terakhir (atau sejak rekod bermula). peratus: banding n hari sebelumnya, null jika belum cukup data atau asasnya terlalu kecil. */
    minggu(id, n = 7) { let baru = 0; for (const [k, v] of setiap(n)) if (id.has(k)) baru += v; const dulu = antara(id, kini - 2 * n * HARI, kini - n * HARI); return { baru, peratus: (kini - mula) / HARI >= 2 * n - 1 && dulu >= 50 ? Math.round((baru - dulu) / dulu * 100) : null }; },
    /** Views baharu setiap 24 jam, yang terakhir berakhir sekarang. */
    harian(id, n = 14) { const ada = Math.min(n, Math.floor((kini - mula) / HARI + 0.1)); return Array.from({ length: ada }, (_, i) => { const t = kini - (ada - 1 - i) * HARI; return { t, n: Math.max(0, Math.round(antara(id, t - HARI, t))) }; }); },
  };
}
/** Hari yang disimpan: setiap hari dalam tempoh harian, kemudian hari pertama setiap bulan. had dan tua ialah 'YYYY-MM-DD'. */
export function hariKekal(hari, had, tua) { const ada = new Set(), bulan = new Set(); for (const k of [...hari].sort()) { if (k >= had) ada.add(k); else if (k >= tua && !bulan.has(k.slice(0, 7))) { bulan.add(k.slice(0, 7)); ada.add(k); } } return ada; }
export const HARIAN = 62, BULANAN = 400;
export const hariLepas = (n) => { const d = new Date(); d.setHours(12, 0, 0, 0); d.setDate(d.getDate() - n); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
