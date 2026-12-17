// Pergerakan views daripada gambaran harian. Tiada DOM di sini.
// titik: [{ t, v: Map(id -> views) }] ikut masa. Antara dua gambaran, views baharu dianggap datang sekata, jadi hari yang terlepas dianggarkan.
const HARI = 864e5;
/** muatNaik(id) memulangkan masa upload. Video lama yang baru dimasukkan ke senarai tak dikira sebagai views baharu; video yang baru diupload dikira dari sifar. */
export function buatGerak(titik, muatNaik) {
  const s = [...titik].sort((a, b) => a.t - b.t), kini = s.at(-1)?.t || 0, mula = s[0]?.t || 0;
  const jurang = s.slice(1).map((b, i) => { const a = s[i], d = new Map(); for (const [id, v] of b.v) { const w = a.v.get(id); if (w !== undefined) { if (v !== w) d.set(id, v - w); } else if (muatNaik(id) >= a.t - HARI && v) d.set(id, v); } return { a: a.t, b: b.t, d }; }).filter((x) => x.b > x.a);
  const antara = (id, dari, hingga) => { let n = 0; for (const j of jurang) { const p = Math.min(hingga, j.b) - Math.max(dari, j.a); if (p <= 0) continue; let x = 0; for (const [k, v] of j.d) if (id.has(k)) x += v; n += x * p / (j.b - j.a); } return n; };
  return {
    kini, mula, hari: (kini - mula) / HARI,
    /** baru: views dalam 7 hari terakhir (atau sejak rekod bermula). peratus: banding 7 hari sebelumnya, null jika belum cukup data atau asasnya terlalu kecil. */
    minggu(id) { const baru = Math.round(antara(id, kini - 7 * HARI, kini)), dulu = antara(id, kini - 14 * HARI, kini - 7 * HARI); return { baru, peratus: (kini - mula) / HARI >= 13 && dulu >= 50 ? Math.round((baru - dulu) / dulu * 100) : null }; },
    /** Views baharu setiap 24 jam, yang terakhir berakhir sekarang. */
    harian(id, n = 14) { const ada = Math.min(n, Math.floor((kini - mula) / HARI + 0.1)); return Array.from({ length: ada }, (_, i) => { const t = kini - (ada - 1 - i) * HARI; return { t, n: Math.max(0, Math.round(antara(id, t - HARI, t))) }; }); },
  };
}
