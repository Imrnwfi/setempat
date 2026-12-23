// Pastikan app sentiasa versi terbaru bila ada internet.
// sw.js membuka app dari salinan dalam telefon. Modul ini membandingkannya dengan pelayan, dan memuat semula bila versi baharu sudah siap dimuat turun.
import { $ } from './util.js';

let asal = document.documentElement.dataset.versi || undefined, semak = 0; // data-versi ditulis oleh sw.js
const ambil = async () => {
  const r = await fetch('versi.json', { cache: 'no-store' });
  if (!r.ok) throw new Error(r.status);
  return (await r.json()).versi;
};

/** Tunggu sw.js selesai memuat turun versi baharu. false: tak dapat, atau versi itu sedang dielakkan. */
let pasang = Promise.resolve(); // sw.js sedang disemak
async function sediakan() {
  await Promise.race([pasang, new Promise((ok) => { setTimeout(ok, 10000); })]); await globalThis.setempatTenang?.();
  const k = navigator.serviceWorker?.controller; if (!k) return true;
  return new Promise((ok) => { const c = new MessageChannel(), t = setTimeout(() => ok(false), 90000); c.port1.onmessage = (e) => { clearTimeout(t); ok(e.data === true); }; k.postMessage({ jenis: 'sedia' }, [c.port2]); });
}
export async function muatSemula() { if (!await sediakan()) return false; location.reload(); return true; }

/** Selamat dimuat semula hanya jika pengguna tiada kerja yang akan hilang. */
export function lapang() {
  return location.hash !== '#terima' && !document.querySelector('dialog[open]') && [...document.querySelectorAll('[data-keadaan]')].every((s) => s.dataset.keadaan === 'mula' && !s.dataset.lain) && !(location.hash === '#teks' && $('t-isi').value) && !(location.hash === '#rakam' && $('k-skrip').value) && !$('g-tajuk').value && !document.body.classList.contains('menyusun');
}

async function periksa() {
  if (!navigator.onLine || Date.now() - semak < 5000) return;
  semak = Date.now();
  try {
    const kini = await ambil();
    asal ??= kini;
    if (kini === asal || !await sediakan()) return;
    if (lapang() && sessionStorage.getItem('dimuat') !== kini) { sessionStorage.setItem('dimuat', kini); location.reload(); } else $('kemaskini').hidden = false;
  } catch { /* tiada internet: teruskan dengan versi yang ada */ }
}

/** Semakan yang diminta pengguna dalam Tetapan. */
export async function semakVersi() { const kini = await ambil(); asal ??= kini; return { asal, kini, baharu: kini !== asal }; }
export function jagaVersi() {
  $('kemaskini').querySelector('button').onclick = async (e) => { e.target.disabled = true; if (!await muatSemula()) location.reload(); };
  document.addEventListener('visibilitychange', () => { if (!document.hidden) periksa(); });
  addEventListener('online', () => { semak = 0; periksa(); });
  addEventListener('pageshow', (e) => { if (e.persisted) periksa(); });
  setInterval(() => { if (!document.hidden) periksa(); }, 15 * 60 * 1000);
  if ('serviceWorker' in navigator && isSecureContext) {
    pasang = navigator.serviceWorker.register('sw.js', { updateViaCache: 'none' }).then((r) => r.update()).catch(() => {});
  }
  periksa();
}
