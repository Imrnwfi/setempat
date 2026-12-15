// Pemilih warna: grid, spektrum, kod warna dan warna yang baru digunakan.
import { $ } from './util.js';

const had = (v, a, b) => Math.min(b, Math.max(a, v));
export const keHex = (r, g, b) => '#' + [r, g, b].map((v) => Math.round(v).toString(16).padStart(2, '0')).join('').toUpperCase();
const keRgb = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
function hsvHex(h, s, v) { const f = (n) => { const k = (n + h / 60) % 6; return (v - v * s * Math.max(0, Math.min(k, 4 - k, 1))) * 255; }; return keHex(f(5), f(3), f(1)); }
function hexHsv(hex) {
  const [r, g, b] = keRgb(hex).map((v) => v / 255), m = Math.max(r, g, b), d = m - Math.min(r, g, b);
  const h = d ? 60 * (m === r ? ((g - b) / d + 6) % 6 : m === g ? (b - r) / d + 2 : (r - g) / d + 4) : 0;
  return [h, m ? d / m : 0, m];
}
/** Baca kod warna yang ditaip: #RGB atau #RRGGBB, dengan atau tanpa #. */
export function bacaHex(t) { const m = t.trim().match(/^#?([\da-f]{3}|[\da-f]{6})$/i); return m ? '#' + (m[1].length === 3 ? [...m[1]].map((c) => c + c).join('') : m[1]).toUpperCase() : null; }

/* Warna yang baru digunakan, dikongsi antara thumbnail dan poster */
const SIMPAN = 'setempat-warna-terkini', MAKS = 10;
let terkini = [];
try { const t = JSON.parse(localStorage.getItem(SIMPAN)); if (Array.isArray(t)) terkini = t.filter((w) => /^#[\dA-F]{6}$/.test(w)).slice(0, MAKS); } catch { /* simpanan disekat */ }
export const warnaTerkini = () => terkini;
export function catatWarna(w) {
  terkini = [w, ...terkini.filter((x) => x !== w)].slice(0, MAKS);
  try { localStorage.setItem(SIMPAN, JSON.stringify(terkini)); } catch { /* simpanan disekat */ }
}
export function petakWarna(w, klik, kini) {
  const b = document.createElement('button');
  b.type = 'button'; b.dataset.w = w; b.style.background = w; b.setAttribute('aria-label', w); b.setAttribute('aria-pressed', w === kini); b.onclick = () => klik(w); return b;
}

/* Grid: baris kelabu, kemudian 12 rona daripada gelap kepada cerah */
const RONA = [0, 18, 34, 48, 60, 90, 130, 170, 200, 220, 265, 320], CERAH = [[1, 0.3], [1, 0.5], [1, 0.72], [1, 1], [0.7, 1], [0.45, 1], [0.22, 1]];
const GRID = [...RONA.map((_, i) => keHex(...Array(3).fill(255 - i * 255 / 11))), ...CERAH.flatMap(([s, v]) => RONA.map((h) => hsvHex(h, s, v)))];

let kini = '#FFFFFF', hsv = [0, 0, 1], ubah = () => {};
const kotak = $('w-kotak'), rona = $('w-rona');
function segar(abaiHex) {
  $('w-contoh').style.background = kini;
  if (!abaiHex) $('w-hex').value = kini;
  for (const b of $('w-grid').children) b.setAttribute('aria-pressed', b.dataset.w === kini);
  kotak.style.backgroundColor = hsvHex(hsv[0], 1, 1); rona.value = hsv[0];
  Object.assign($('w-titik').style, { left: hsv[1] * 100 + '%', top: (1 - hsv[2]) * 100 + '%', background: kini });
  kotak.setAttribute('aria-valuetext', kini);
}
function pilih(w, abaiHex) { kini = w; const n = hexHsv(w); hsv = [n[1] && n[2] ? n[0] : hsv[0], n[2] ? n[1] : hsv[1], n[2]]; segar(abaiHex); ubah(w); }
function ikutHsv() { kini = hsvHex(...hsv); segar(); ubah(kini); }
$('w-grid').append(...GRID.map((w) => petakWarna(w, pilih)));
const seret = (e) => { const r = kotak.getBoundingClientRect(); hsv[1] = had((e.clientX - r.left) / r.width, 0, 1); hsv[2] = 1 - had((e.clientY - r.top) / r.height, 0, 1); ikutHsv(); };
kotak.onpointerdown = (e) => { if (e.button > 0) return; kotak.setPointerCapture(e.pointerId); seret(e); };
kotak.onpointermove = (e) => { if (kotak.hasPointerCapture(e.pointerId)) seret(e); };
kotak.onkeydown = (e) => { const g = { ArrowLeft: [1, -1], ArrowRight: [1, 1], ArrowUp: [2, 1], ArrowDown: [2, -1] }[e.key]; if (!g) return; e.preventDefault(); hsv[g[0]] = had(hsv[g[0]] + g[1] * 0.02, 0, 1); ikutHsv(); };
rona.oninput = () => { hsv[0] = Number(rona.value); if (!hsv[1]) hsv[1] = 1; if (!hsv[2]) hsv[2] = 1; ikutHsv(); }; // putih, kelabu dan hitam tiada rona
$('w-hex').oninput = (e) => { const w = bacaHex(e.target.value), sah = !!w; e.target.setAttribute('aria-invalid', !sah); if (sah) pilih(w, true); };
$('w-hex').onchange = (e) => { e.target.value = kini; e.target.removeAttribute('aria-invalid'); };
for (const r of document.querySelectorAll('input[name=wcara]')) r.onchange = () => { $('w-grid').hidden = r.value !== 'grid'; $('w-spektrum').hidden = r.value === 'grid'; };

export function bukaWarna(w, fn) {
  ubah = fn; kini = w; hsv = hexHsv(w); segar();
  $('w-terkini').replaceChildren(...terkini.map((x) => petakWarna(x, pilih))); $('w-kotakterkini').hidden = !terkini.length;
}
export const warnaKini = () => kini;
