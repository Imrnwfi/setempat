// Pastikan app sentiasa versi terbaru bila ada internet.
// sw.js mengambil fail terbaru setiap kali app dibuka; modul ini menjaga app yang sudah lama terbuka.
import { $ } from './util.js';

let asal, semak = 0;
const ambil = async () => {
  const r = await fetch('versi.json', { cache: 'no-store' });
  if (!r.ok) throw new Error(r.status);
  return (await r.json()).versi;
};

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
    if (kini === asal) return;
    if (lapang() && sessionStorage.getItem('dimuat') !== kini) { sessionStorage.setItem('dimuat', kini); location.reload(); } else $('kemaskini').hidden = false;
  } catch { /* tiada internet: teruskan dengan versi yang ada */ }
}

/** Semakan yang diminta pengguna dalam Tetapan. */
export async function semakVersi() { const kini = await ambil(); asal ??= kini; return { asal, kini, baharu: kini !== asal }; }
export function jagaVersi() {
  ambil().then((v) => { asal ??= v; }).catch(() => {});
  $('kemaskini').querySelector('button').onclick = () => location.reload();
  document.addEventListener('visibilitychange', () => { if (!document.hidden) periksa(); });
  addEventListener('online', () => { semak = 0; periksa(); });
  addEventListener('pageshow', (e) => { if (e.persisted) periksa(); });
  setInterval(() => { if (!document.hidden) periksa(); }, 15 * 60 * 1000);
  if ('serviceWorker' in navigator && isSecureContext) {
    navigator.serviceWorker.register('sw.js', { updateViaCache: 'none' }).then((r) => r.update()).catch(() => {});
  }
}
