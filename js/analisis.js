// Analisis daripada video pengguna sendiri. Kiraan sahaja, tiada DOM.
const HARI = 864e5, tengah = (a) => { const s = [...a].sort((x, y) => x - y), n = s.length >> 1; return !s.length ? 0 : s.length % 2 ? s[n] : (s[n - 1] + s[n]) / 2; };
const pada = (t) => new Date(`${t}T12:00`).getTime();
export const SLOT = [[5, 11], [11, 15], [15, 19], [19, 5]]; // pagi, tengah hari, petang, malam
const slot = (j) => SLOT.findIndex(([a, b]) => (a < b ? j >= a && j < b : j >= a || j < b));

/** Hari dan waktu upload yang biasanya mendapat views lebih tinggi.
 *  Video lama sudah lama mengumpul views, jadi setiap video dibandingkan dengan 20 video yang diupload berhampiran tarikhnya, bukan dengan semua video.
 *  video: [{ tarikh: 'YYYY-MM-DD', views, w: masa upload atau 0 }] */
export function waktuTerbaik(video, kini = Date.now()) {
  const s = video.filter((x) => typeof x.views === 'number' && x.tarikh && pada(x.tarikh) <= kini - 7 * HARI).sort((a, b) => a.tarikh.localeCompare(b.tarikh)), r = [];
  if (s.length < 30) return { cukup: false, bil: s.length };
  s.forEach((x, i) => { const a = Math.max(0, Math.min(i - 10, s.length - 21)), jiran = s.slice(a, a + 21).filter((y) => y !== x).map((y) => y.views), m = tengah(jiran); if (m > 0) r.push({ k: x.views / m, hari: new Date(pada(x.tarikh)).getDay(), slot: x.w ? slot(new Date(x.w).getHours()) : -1 }); });
  const asas = tengah(r.map((x) => x.k)) || 1;
  const kumpul = (n, medan, batas) => {
    const g = r.filter((x) => x[medan] >= 0).sort((a, b) => a.k - b.k), N = g.length, pangkat = Array(n).fill(0); g.forEach((x, i) => { pangkat[x[medan]] += i + 1; });
    const h = Array.from({ length: n }, (_, i) => { const x = r.filter((y) => y[medan] === i), k = x.map((y) => y.k / asas); return { i, n: x.length, beza: Math.round((tengah(k) - 1) * 100), z: x.length >= 8 && N > x.length ? (pangkat[i] / x.length - (N + 1) / 2) / Math.sqrt((N + 1) * (N - x.length) / (12 * x.length)) : 0 }; });
    // Views sangat turun naik, jadi sentiasa ada satu hari yang nampak tertinggi secara kebetulan. Ia hanya disebut terbaik jika ujian pangkat melepasi batas 5% selepas dibahagi dengan bilangan kumpulan.
    const t = h.filter((x) => x.n >= 8).sort((a, b) => b.beza - a.beza)[0]; return { h, terbaik: t && t.beza >= 10 && t.z >= batas ? t : null };
  };
  const jam = r.filter((x) => x.slot >= 0).length; return { cukup: true, bil: r.length, hari: kumpul(7, 'hari', 2.75), waktu: jam >= 30 ? kumpul(4, 'slot', 2.55) : null };
}

const TAHUN = /(?<!\d)20[1-4]\d(?!\d)/g, tahunDalam = (t) => Math.max(0, ...(t.match(TAHUN) || []).map(Number));
const kata = (t) => new Set(t.toLowerCase().replace(TAHUN, ' ').match(/[\p{L}\p{N}]+/gu) || []);
const serupa = (a, b) => { if (!a.size || !b.size) return false; let n = 0; for (const x of a) if (b.has(x)) n++; return n / (a.size + b.size - n) >= 0.7; }, samaTopik = (a, b) => serupa(a, b) || (Math.min(a.size, b.size) >= 2 && [...(a.size < b.size ? a : b)].every((x) => (a.size < b.size ? b : a).has(x))); // "Dividen ASB 2025: berapa?" dan "Dividen ASB 2026"
/** Video lama yang patut dibuat versi baharu: tajuknya menyebut tahun lama, atau sudah lebih setahun tetapi masih ditonton.
 *  video: [{ id, tajuk, tarikh, views, baru }], baru = views baharu dalam tempoh, null jika belum direkod. rancangan: tajuk video yang sedang dirancang. */
export function perluBaharu(video, rancangan = [], kini = new Date(), had = 5) {
  const th = kini.getFullYear(), hujung = kini.getMonth() >= 10, semua = video.filter((x) => x.tajuk).map((x) => ({ ...x, k: kata(x.tajuk), y: tahunDalam(x.tajuk), umur: Math.max(1, (kini - pada(x.tarikh)) / HARI) })), rancang = rancangan.map(kata), hasil = [];
  for (const x of semua) {
    if (x.abai || typeof x.views !== 'number') continue; const sasaran = x.y ? (x.y < th ? th : x.y === th && hujung ? th + 1 : 0) : 0, ada = x.baru !== null && x.baru !== undefined;
    if (x.y ? !sasaran : x.umur < 365 || !ada) continue; if (ada ? x.baru <= 0 : x.views / x.umur < 1) continue;
    if (rancang.some((r) => (x.y ? samaTopik : serupa)(r, x.k)) || semua.some((y) => y !== x && (x.y ? y.y > x.y && samaTopik(y.k, x.k) : y.tarikh > x.tarikh && serupa(y.k, x.k)))) continue;
    hasil.push({ ...x, sasaran, tajukBaharu: sasaran ? x.tajuk.replace(TAHUN, (t) => (Number(t) === x.y ? sasaran : t)) : x.tajuk, skor: (ada ? x.baru : x.views / x.umur) * (sasaran ? 3 : 1) });
  }
  return hasil.sort((a, b) => b.skor - a.skor).slice(0, had);
}
/** Video yang paling mirip tajuknya, untuk meneka app dan kategori atau mencari video yang sama. video: [{ tajuk, ... }], urutan asal memutuskan seri. */
export function palingMirip(tajuk, video, batas = 0.3) {
  const a = kata(tajuk); return video.map((x) => { const b = kata(x.tajuk || ''); let n = 0; for (const y of a) if (b.has(y)) n++; return { x, s: n < 2 ? 0 : n / (a.size + b.size - n) }; }).filter((y) => y.s >= batas).sort((p, q) => q.s - p.s).map((y) => y.x);
}
