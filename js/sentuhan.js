// Maklum balas kecil: getaran, tanda semak, gelombang suara dan kesan sekali lalu. Kesan visual dimatikan jika telefon ditetapkan untuk kurangkan animasi.
import { tenang } from './gerakan.js';

/* ---------- Getaran dan tanda semak ---------- */
export const getar = (n = 10) => { try { navigator.vibrate?.(n); } catch { /* tak disokong */ } };
let akhir = null; addEventListener('click', (e) => { const b = e.target.closest?.('button'); if (b) akhir = { b, masa: performance.now() }; }, true);
const SEMAK = '<svg class="semak" viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12.5L10 17.5L19.5 7"/></svg>';
/** Dipanggil bila salin atau simpan berjaya: getaran pendek, dan tanda semak dilukis dalam butang yang baru ditekan. */
export function berjaya() {
  getar(); const x = akhir; if (!x || performance.now() - x.masa > 2500) return;
  setTimeout(() => { const { b } = x; if (!b.isConnected || !b.offsetParent || b.querySelector('svg')) return; b.insertAdjacentHTML('afterbegin', SEMAK); const s = b.firstElementChild; setTimeout(() => s.remove(), 1800); }, 30); // selepas alat menukar teks butangnya
}
// Borang yang berjaya disimpan menutup helaiannya sendiri
document.addEventListener('submit', (e) => { const d = e.target.closest?.('dialog[open]'); if (d) setTimeout(() => { if (!d.open) getar(); }, 80); }, true); // sebelum alat sempat menutupnya

/* ---------- Petak masuk berperingkat ---------- */
export function masukPetak() {
  const h = document.documentElement; if (!h.classList.contains('masuk')) return; const a = [...document.querySelectorAll('.petak-petak a')].sort((x, y) => x.style.order - y.style.order);
  a.forEach((e, i) => e.animate([{ opacity: 0, scale: 0.9, translate: '0 14px' }, { opacity: 1, scale: 1, translate: '0 0' }], { duration: 260, delay: i * 22, easing: 'cubic-bezier(.2,.8,.2,1)', fill: 'backwards' })); h.classList.remove('masuk');
}

/* ---------- Sapuan sebelum dan selepas ---------- */
/** Gerakkan gelongsor banding dari dari ke ke. Memulangkan fungsi untuk menghentikannya bila pengguna menyentuh. */
export function sapu(dari, ke, fn) {
  if (tenang()) { fn(ke); return () => {}; } let hidup = true; const mula = performance.now() + 250; fn(dari);
  const langkah = (m) => { if (!hidup) return; const p = Math.min(1, Math.max(0, m - mula) / 1000), q = p < 0.5 ? 4 * p ** 3 : 1 - (2 - 2 * p) ** 3 / 2; fn(dari + (ke - dari) * q); if (p < 1) requestAnimationFrame(langkah); }; requestAnimationFrame(langkah); return () => { hidup = false; };
}

/* ---------- Gelombang suara ---------- */
const LEBAR = 3, RUANG = 2;
function sedia(k) { const z = Math.min(3, devicePixelRatio || 1), w = k.clientWidth, h = k.clientHeight; if (k.width !== Math.round(w * z) || k.height !== Math.round(h * z)) { k.width = Math.round(w * z); k.height = Math.round(h * z); } const c = k.getContext('2d'); c.setTransform(z, 0, 0, z, 0, 0); c.clearRect(0, 0, w, h); return [c, w, h]; }
const batang = (c, x, h, n, w) => { const t = Math.max(LEBAR, n * h); c.fillStyle = w; c.beginPath(); c.roundRect(x, (h - t) / 2, LEBAR, t, LEBAR / 2); c.fill(); };
/** Gelombang langsung semasa merakam: bunyi terbaru di kanan. */
export function gelombangLangsung(k) {
  let n = []; const lukis = () => { const [c, w, h] = sedia(k), g = getComputedStyle(k), biasa = g.color, pecah = g.getPropertyValue('--pecah'), muat = Math.floor((w + RUANG) / (LEBAR + RUANG)); n = n.slice(-muat); for (let i = 0; i < muat; i++) { const v = n[n.length - 1 - i]; batang(c, w - LEBAR - i * (LEBAR + RUANG), h, v === undefined ? 0 : Math.min(1, Math.sqrt(v)), v > 0.98 ? pecah : biasa); } };
  return { tambah: (v) => { n.push(v); lukis(); }, kosong: () => { n = []; lukis(); } };
}
/** Gelombang satu fail WAV 16-bit mono di atas pemain audio. Bahagian yang sudah dimainkan berwarna, dan tekan untuk lompat. */
export function gelombangFail(k, audio) {
  let n = [], bingkai = 0, no = 0;
  const lukis = () => { const [c, w, h] = sedia(k), g = getComputedStyle(k), muat = Math.max(1, Math.floor((w + RUANG) / (LEBAR + RUANG))), p = audio.duration ? audio.currentTime / audio.duration : 0; if (n.length) for (let i = 0; i < muat; i++) batang(c, i * (LEBAR + RUANG), h, n[Math.floor(i * n.length / muat)], (i + 0.5) / muat <= p ? g.outlineColor : g.color); };
  const jalan = () => { lukis(); bingkai = audio.paused ? 0 : requestAnimationFrame(jalan); }; for (const x of ['play', 'pause', 'seeked', 'loadedmetadata', 'ended']) audio.addEventListener(x, () => { cancelAnimationFrame(bingkai); jalan(); });
  k.onpointerdown = (e) => { if (!audio.duration) return; const r = k.getBoundingClientRect(); audio.currentTime = Math.max(0, Math.min(1, (e.clientX - r.left) / r.width)) * audio.duration; };
  new ResizeObserver(() => { if (k.clientWidth) lukis(); }).observe(k);
  return async (blob) => { // hanya cebisan kecil dibaca bagi setiap batang, jadi rakaman panjang pun ringan
    const ini = ++no, B = 160, isi = blob.size - 44, s = []; n = []; if (isi < B * 4) { k.hidden = true; return; } k.hidden = false;
    for (let i = 0; i < B; i++) { const a = 44 + Math.floor(i * isi / B / 2) * 2, d = new Int16Array(await blob.slice(a, a + Math.min(6000, Math.floor(isi / B / 2) * 2)).arrayBuffer()); let m = 0; for (const v of d) if (Math.abs(v) > m) m = Math.abs(v); s.push(m); if (ini !== no) return; }
    const besar = Math.max(800, ...s); n = s.map((v) => Math.sqrt(v / besar)); lukis();
  };
}
