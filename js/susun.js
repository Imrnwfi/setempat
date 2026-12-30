// Susun petak di skrin utama: tekan lama untuk mula, kemudian seret. Susunan disimpan dan diselaraskan.
import { t as tr } from './bahasa.js';
import { $ } from './util.js';

const KUNCI = 'setempat-susunan-utama', nav = document.querySelector('.petak-petak'), bar = $('u-susun'), petak = () => [...nav.querySelectorAll('a')];
const id = (a) => a.getAttribute('href').slice(1), ASAL = petak().map(id);
const dalamMod = () => document.body.classList.contains('menyusun');
let susunan = petak(), seret = null, masa = 0, mula = null, sudah = false;

/** Dengan 17 petak, petak terakhir selebar dua lajur. Dengan 14 petak, petak terakhir selebar dua lajur supaya ia memenuhi grid 3 x 5 dan 5 x 3. Semasa menyeret hanya `order` berubah, supaya sentuhan tak terputus. */
function letak() { susunan.forEach((a, i) => { a.style.order = i; a.classList.toggle('lebar', [14, 17].includes(susunan.length) && i === susunan.length - 1); a.classList.toggle('penuh', susunan.length % 15 === 1 && i === susunan.length - 1); }); }
function ikut(senarai) { const peta = new Map(petak().map((a) => [id(a), a])); susunan = [...new Set([...senarai.filter((k) => peta.has(k)), ...ASAL])]; if (senarai.length && !senarai.includes('berita')) { const i = susunan.indexOf('jadual'); susunan.splice(susunan.indexOf('berita'), 1); susunan.splice(i, 0, 'berita'); } const baharu = senarai.length ? ['balas', 'kalendar'].filter((k) => !senarai.includes(k)) : []; susunan = susunan.filter((k) => !baharu.includes(k)); susunan.splice(-1, 0, ...baharu); susunan = susunan.map((k) => peta.get(k)); nav.append(...susunan); letak(); }
function simpan() {
  nav.append(...susunan); const k = susunan.map(id);
  try { if (k.join() === ASAL.join() && !localStorage.getItem(KUNCI)) return; localStorage.setItem(KUNCI, JSON.stringify(k)); } catch { /* simpanan disekat */ }
  dispatchEvent(new Event('setempat-ubah'));
}
function gerakkan(fn) { // petak lain meluncur ke tempat baharu
  const lama = new Map(susunan.map((a) => [a, [a.offsetLeft, a.offsetTop]])); fn(); letak();
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  for (const a of susunan) { const [x, y] = lama.get(a), dx = x - a.offsetLeft, dy = y - a.offsetTop; if (a !== seret?.a && (dx || dy)) a.animate([{ translate: `${dx}px ${dy}px` }, { translate: '0 0' }], { duration: 180, easing: 'ease-out' }); }
}
function mod(buka) { document.body.classList.toggle('menyusun', buka); bar.hidden = !buka; if (!buka) { seret = null; simpan(); } }
const henti = () => { clearTimeout(masa); masa = 0; };
function pindah(a, ke) { gerakkan(() => { susunan.splice(susunan.indexOf(a), 1); susunan.splice(ke, 0, a); }); }

nav.addEventListener('pointerdown', (e) => {
  const a = e.target.closest('a'); sudah = false; if (!a || e.button || seret) return;
  if (!dalamMod()) { mula = [e.clientX, e.clientY]; masa = setTimeout(() => { masa = 0; sudah = true; navigator.vibrate?.(15); mod(true); }, 500); return; }
  e.preventDefault(); seret = { a, p: e.pointerId, dx: e.clientX - a.offsetLeft - a.offsetWidth / 2, dy: e.clientY - a.offsetTop - a.offsetHeight / 2 }; a.classList.add('diseret');
});
addEventListener('pointermove', (e) => {
  if (masa && Math.hypot(e.clientX - mula[0], e.clientY - mula[1]) > 10) henti();
  if (!seret || e.pointerId !== seret.p) return;
  const { a } = seret, x = e.clientX - seret.dx, y = e.clientY - seret.dy, tuju = susunan.findIndex((b) => b !== a && Math.abs(x - b.offsetLeft - b.offsetWidth / 2) < b.offsetWidth * 0.36 && Math.abs(y - b.offsetTop - b.offsetHeight / 2) < b.offsetHeight * 0.36);
  if (tuju >= 0) pindah(a, tuju);
  a.style.translate = `${x - a.offsetLeft - a.offsetWidth / 2}px ${y - a.offsetTop - a.offsetHeight / 2}px`;
});
for (const n of ['pointerup', 'pointercancel']) addEventListener(n, (e) => { henti(); if (!seret || e.pointerId !== seret.p) return; seret.a.style.translate = ''; seret.a.classList.remove('diseret'); seret = null; });
nav.addEventListener('contextmenu', (e) => { if (masa || sudah || dalamMod()) e.preventDefault(); });
nav.addEventListener('dragstart', (e) => e.preventDefault());
nav.addEventListener('click', (e) => { if (sudah || dalamMod()) e.preventDefault(); sudah = false; });
nav.addEventListener('keydown', (e) => { // papan kekunci: anak panah mengalihkan petak semasa menyusun
  const a = e.target.closest('a'), lajur = getComputedStyle(nav).gridTemplateColumns.split(' ').length, d = { ArrowLeft: -1, ArrowUp: -lajur, ArrowRight: 1, ArrowDown: lajur }[e.key]; if (!dalamMod()) return;
  if (e.key === 'Escape') mod(false); else if (a && d) { e.preventDefault(); pindah(a, Math.min(susunan.length - 1, Math.max(0, susunan.indexOf(a) + d))); }
});
$('u-siapsusun').onclick = () => mod(false);
$('u-asalsusun').onclick = () => gerakkan(() => { susunan = ASAL.map((k) => susunan.find((a) => id(a) === k)); });
addEventListener('hashchange', () => { if (dalamMod()) mod(false); });
let simpanan = []; try { simpanan = JSON.parse(localStorage.getItem(KUNCI)) || []; } catch { /* rosak atau disekat */ }
ikut(Array.isArray(simpanan) ? simpanan : []);
bar.querySelector('span').textContent = tr('Seret untuk susun');
