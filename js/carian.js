// Carian YouTube semasa, melalui penghubung Cloudflare milik pengguna. Hanya kata kunci dihantar.
const SIMPAN = 'setempat-ai';
export const adaPenghubung = () => { try { return !!JSON.parse(localStorage.getItem(SIMPAN))?.url; } catch { return false; } };
/** Memulangkan senarai cadangan bagi setiap kata kunci. Ralat: 'lama' jika penghubung belum dikemas kini, 'carian' jika YouTube tak menjawab. */
export async function cariYouTube(kunci) {
  const s = JSON.parse(localStorage.getItem(SIMPAN)); let r;
  try { r = await fetch(s.url, { method: 'POST', headers: { Authorization: `Bearer ${s.kunci}`, 'Content-Type': 'application/json' }, body: JSON.stringify({ cari: kunci }), signal: AbortSignal.timeout(10000) }); } catch (e) { throw new Error(navigator.onLine ? 'carian' : 'luar', { cause: e }); }
  const d = await r.json().catch(() => ({})); if (!r.ok) throw new Error(d.ralat === 'arahan' ? 'lama' : d.ralat === 'kunci' ? 'kunci' : 'carian');
  return Array.isArray(d.cadangan) ? d.cadangan : [];
}
/** Berita bagi setiap nama, atau null bagi yang gagal dicari. Ralat: 'lama', 'kunci', 'luar' atau 'berita'. */
export async function cariBerita(nama) {
  const s = JSON.parse(localStorage.getItem(SIMPAN)); let r;
  try { r = await fetch(s.url, { method: 'POST', headers: { Authorization: `Bearer ${s.kunci}`, 'Content-Type': 'application/json' }, body: JSON.stringify({ berita: nama }), signal: AbortSignal.timeout(25000) }); } catch (e) { throw new Error(navigator.onLine ? 'berita' : 'luar', { cause: e }); }
  const d = await r.json().catch(() => ({})); if (!r.ok || !Array.isArray(d.berita)) throw new Error(d.ralat === 'arahan' ? 'lama' : d.ralat === 'kunci' ? 'kunci' : 'berita'); return d.berita;
}
/** Tajuk dalam Bahasa Melayu, atau null bagi yang kekal asal. Ralat: 'kuota' atau 'gagal'. */
export async function terjemahTajuk(s1) {
  const s = JSON.parse(localStorage.getItem(SIMPAN)), r = await fetch(s.url, { method: 'POST', headers: { Authorization: `Bearer ${s.kunci}`, 'Content-Type': 'application/json' }, body: JSON.stringify({ terjemah: s1 }), signal: AbortSignal.timeout(40000) }), d = await r.json().catch(() => ({}));
  if (!r.ok || !Array.isArray(d.terjemah)) throw new Error(d.ralat === 'kuota' ? 'kuota' : 'gagal'); return d.terjemah;
}
const tanya = async (badan, medan, had) => { const s = JSON.parse(localStorage.getItem(SIMPAN)), r = await fetch(s.url, { method: 'POST', headers: { Authorization: `Bearer ${s.kunci}`, 'Content-Type': 'application/json' }, body: JSON.stringify(badan), signal: AbortSignal.timeout(had) }), d = await r.json().catch(() => ({})); if (!r.ok || !Array.isArray(d[medan])) throw new Error(d.ralat === 'kuota' ? 'kuota' : 'gagal'); return d[medan]; };
/** Nota versi terkini setiap app daripada App Store. */
export const cariVersi = (nama) => tanya({ versi: nama }, 'versi', 25000);
/** Tiga cadangan video { tajuk, buka } daripada satu tajuk berita. */
export const ideaBerita = (tajuk, app) => tanya({ idea: { tajuk, app } }, 'idea', 45000);
const kata = (t) => t.toLowerCase().replace(/[^\p{L}\p{M}\p{N}\s-]/gu, ' ').split(/[\s-]+/).filter(Boolean);
/**
 * Pilih carian yang betul-betul berkaitan. topik: perkataan penting daripada tajuk dan topiknya.
 * Kedudukan tinggi dalam cadangan YouTube dan carian yang muncul bagi beberapa kata kunci diberi keutamaan.
 */
export function pilihCarian(senarai, topik, tajuk, tahun = new Date().getFullYear()) {
  const penting = new Set(topik.flatMap(kata)), dalam = new Set(kata(tajuk)), m = new Map();
  senarai.forEach((s, n) => s.forEach((x, i) => {
    const t = x.toLowerCase().replace(/[,#"<>]/g, ' ').replace(/\s+/g, ' ').trim(), k = kata(t); if (!t || t.length > 60 || k.some((y) => /^20\d\d$/.test(y) && Number(y) < tahun)) return; // carian tahun lama sudah lapuk
    const kena = k.filter((y) => penting.has(y)).length; if (!kena) return;
    const lama = m.get(t) || { t, nilai: 0 }; lama.nilai += (1 / (i + 2)) * (n ? 0.8 : 1) + kena * 0.25 + k.filter((y) => dalam.has(y)).length * 0.1; m.set(t, lama);
  }));
  return [...m.values()].sort((a, b) => b.nilai - a.nilai).map((x) => x.t);
}
/** Tajuk, pencipta dan link penuh bagi setiap link video, atau null bagi yang tak dapat dibaca. */
export async function maklumatVideo(url) {
  const s = JSON.parse(localStorage.getItem(SIMPAN)), r = await fetch(s.url, { method: 'POST', headers: { Authorization: `Bearer ${s.kunci}`, 'Content-Type': 'application/json' }, body: JSON.stringify({ maklumat: url }), signal: AbortSignal.timeout(15000) }), d = await r.json().catch(() => ({}));
  if (!r.ok || !Array.isArray(d.maklumat)) throw new Error(d.ralat || String(r.status)); return d.maklumat;
}
export const IKONSAH = /^data:image\/(png|jpeg|webp);base64,[A-Za-z0-9+/=]+$/;
const tanyaIkon = (b) => { const s = JSON.parse(localStorage.getItem(SIMPAN)); return fetch(s.url, { method: 'POST', headers: { Authorization: `Bearer ${s.kunci}`, 'Content-Type': 'application/json' }, body: JSON.stringify(b), signal: AbortSignal.timeout(20000) }); };
/** Cari ikon app. ikon: { link } atau { nama }. Pulang { ikon: [{ nama, url, pasti }], sebab: [] }; pasti bermaksud ia datang dari halaman kedai app itu sendiri. */
export async function ikonApp(ikon) {
  const r = await tanyaIkon({ ikon }), d = await r.json().catch(() => ({})); if (!r.ok || !Array.isArray(d.ikon)) throw new Error(`worker ${r.status}`); return { ikon: d.ikon.filter((x) => typeof x?.url === 'string'), sebab: Array.isArray(d.sebab) ? d.sebab : [] };
}
/** Ambil fail hasil Auphonic melalui penghubung, apabila pelayar tak dibenarkan membacanya terus. */
export async function audioAuphonic(url, kunci, isyarat) {
  const s = JSON.parse(localStorage.getItem(SIMPAN)), r = await fetch(s.url, { method: 'POST', headers: { Authorization: `Bearer ${s.kunci}`, 'Content-Type': 'application/json' }, body: JSON.stringify({ audio: { url, kunci } }), signal: isyarat, credentials: 'omit' });
  if (!r.ok) throw new Error(`audio ${r.status}`); const b = await r.blob(); if (b.size < 1000) throw new Error('audio kosong'); return b;
}
export async function gambarIkon(url) { const r = await tanyaIkon({ gambarIkon: url }); if (!r.ok) throw new Error(`gambar ${r.status}`); return r.blob(); }
