// Salinan data dalam satu fail JSON. Hanya kunci dalam senarai ini disalin, jadi API key, token dan sambungan tak pernah masuk.
import { t as tr } from './bahasa.js';
import { dariTeks, gabungJadual, JADUAL, keTeks, TETAPAN } from './kongsi-data.js';
import { letakRekod, semua } from './simpanan.js';
import { masukSkripLama } from './skrip.js';
import { RalatPengguna } from './util.js';

const SEJARAH = 'setempat-views-sejarah', VIEWS = 'setempat-trend-views', KEDAI = ['templat', 'ikon', 'invois', 'pelanggan'];
const KUNCI = [...TETAPAN, SEJARAH, VIEWS, ...['bahasa', 'invois-tetapan', 'invois-tetapan-masa', 'skrip', 'huraian-draf', 'trend-paparan'].map((k) => `setempat-${k}`)];
const baca = (k) => { try { return localStorage.getItem(k); } catch { return null; } };
const objek = (t) => { try { const d = JSON.parse(t); return d && typeof d === 'object' && !Array.isArray(d) ? d : {}; } catch { return {}; } };
export async function buatSalinan() {
  const tetapan = {}, rekod = {}; for (const k of KUNCI) { const v = baca(k); if (v !== null) tetapan[k] = v; }
  for (const k of KEDAI) rekod[k] = await Promise.all((await semua(k)).map(({ url, ...x }) => keTeks(x)));
  return new Blob([JSON.stringify({ app: 'setempat', jenis: 'salinan', format: 1, masa: Date.now(), tetapan, rekod })], { type: 'application/json' });
}
const hidup = (t) => Object.values(objek(t)).filter((x) => x && !x.padam).length;
export async function bacaSalinan(fail) {
  let d; try { d = JSON.parse(await fail.text()); } catch { d = null; }
  if (d?.app !== 'setempat' || d.jenis !== 'salinan' || !d.tetapan || typeof d.tetapan !== 'object' || !d.rekod) throw new RalatPengguna(tr('Fail ini bukan salinan Setempat.'));
  if (d.format !== 1) throw new RalatPengguna(tr('Salinan ini dibuat oleh versi app yang lebih baharu. Kemas kini app dahulu.'));
  return { d, masa: Number(d.masa) || 0, video: hidup(d.tetapan['setempat-trend']), jadual: hidup(d.tetapan['setempat-jadual']), app: hidup(d.tetapan['setempat-reward']), hari: Object.keys(objek(d.tetapan[SEJARAH])).length, invois: (d.rekod.invois || []).length };
}
/** Rekod yang dipadam selepas salinan dibuat dihidupkan semula, dengan masa yang lebih baharu daripada tanda padamnya supaya selaras tak memadamnya lagi. */
function hidupkan(ini, salinan) {
  const a = objek(ini), b = objek(salinan), h = {}; for (const [k, x] of Object.entries(b)) h[k] = a[k]?.padam && x && !x.padam ? { ...x, m: Math.max(Date.now(), (a[k].m || 0) + 1) } : x;
  return gabungJadual(ini, JSON.stringify(h));
}
/** Gabung: tiada apa-apa dipadam. Senarai digabung satu rekod demi satu rekod; tetapan hanya diisi jika belum ada di sini. */
export async function pulihSalinan({ d }) {
  for (const k of KUNCI) {
    const v = d.tetapan[k], ini = baca(k); if (typeof v !== 'string') continue;
    if (JADUAL.includes(k)) { if (Object.keys(objek(v)).length) localStorage.setItem(k, ini ? hidupkan(ini, v) : v); } else if (k === SEJARAH) localStorage.setItem(k, JSON.stringify({ ...objek(v), ...objek(ini) })); else if (k === VIEWS) localStorage.setItem(k, JSON.stringify({ ...objek(v), ...objek(ini) })); else if (ini === null) localStorage.setItem(k, v);
  }
  if (typeof d.tetapan['setempat-rakam-skrip'] === 'string') masukSkripLama(d.tetapan['setempat-rakam-skrip']); // salinan daripada versi satu skrip
  const tanda = await semua('selaras'), padamInvois = tanda.find((x) => x.id === 'padam') || {}, padamAset = tanda.find((x) => x.id === 'aset')?.padam || {};
  for (const k of KEDAI) {
    const ada = await semua(k);
    for (const r of d.rekod[k] || []) {
      const x = dariTeks(r); if (!x || typeof x !== 'object' || x.id === undefined) continue; const sama = ada.find((y) => (x.uid ? y.uid === x.uid : y.id === x.id));
      if (sama) { if ((x.masa || 0) > (sama.masa || 0)) await letakRekod(k, { ...x, id: sama.id }); continue; }
      const mati = x.uid ? padamAset[x.uid] : padamInvois[k]?.[x.id]; if (mati) x[x.uid ? 'masa' : 'updatedAt'] = Math.max(Date.now(), mati + 1);
      const { id, ...tanpa } = x; await letakRekod(k, ada.some((y) => y.id === id) && typeof id === 'number' ? tanpa : x);
    }
  }
}
