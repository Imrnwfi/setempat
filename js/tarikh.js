// Kalendar pilih tarikh yang dikongsi oleh borang jadual, Trend dan Paid video.
import { bahasa, t as tr } from './bahasa.js';
import { $ } from './util.js';
import { masukSisi, tenang } from './gerakan.js';

const en = bahasa === 'en', buat = (n, sifat = {}, ...anak) => { const e = Object.assign(document.createElement(n), sifat); e.append(...anak); return e; };
export const HARI = ['Ahad', 'Isnin', 'Selasa', 'Rabu', 'Khamis', 'Jumaat', 'Sabtu'], BULAN = ['Jan', 'Feb', 'Mac', 'Apr', 'Mei', 'Jun', 'Jul', 'Ogos', 'Sep', 'Okt', 'Nov', 'Dis'], ISNIN = [1, 2, 3, 4, 5, 6, 0];
export const PENUH = en ? ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'] : ['Januari', 'Februari', 'Mac', 'April', 'Mei', 'Jun', 'Julai', 'Ogos', 'September', 'Oktober', 'November', 'Disember'];
export const PENDEK = en ? ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'] : ['Ahd', 'Isn', 'Sel', 'Rab', 'Kha', 'Jum', 'Sab'];
export const tempatan = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
export const hariLain = (n, dari = new Date()) => { const d = new Date(dari); d.setHours(12, 0, 0, 0); d.setDate(d.getDate() + n); return d; };
export const namaHari = (d) => (en ? d.toLocaleDateString('en-GB', { weekday: 'long' }) : HARI[d.getDay()]);
export const namaBulan = (d) => (en ? PENUH[d.getMonth()].slice(0, 3) : BULAN[d.getMonth()]);
const teks = (d) => `${PENDEK[d.getDay()]}, ${d.getDate()} ${namaBulan(d)}${d.getFullYear() === new Date().getFullYear() ? '' : ` ${d.getFullYear()}`}`;
const ANAK = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="{}"/></svg>';

/**
 * Hidupkan kalendar bagi borang dengan awalan id p: p-tarikh (input tersembunyi, nilai YYYY-MM-DD, max jika ada), p-bukatarikh, p-tekstarikh dan p-pilihtarikh.
 * titik(): Map tarikh -> senarai { status }. upload(): hari dalam minggu yang diserlahkan. ubah(): dipanggil selepas tarikh dipilih.
 */
export function pasangTarikh(p, { titik = () => new Map(), upload = () => [], ubah = () => {} } = {}) {
  const input = $(`${p}-tarikh`), butang = $(`${p}-bukatarikh`), panel = $(`${p}-pilihtarikh`); let bulan = null;
  const nama = buat('h3', { id: `${p}-namabulan`, className: 't-bulan' }), hari = buat('div', { id: `${p}-harian`, className: 't-harian' }), anak = (id, label, d, n) => buat('button', { type: 'button', id: `${p}-${id}`, ariaLabel: label, innerHTML: ANAK.replace('{}', d), onclick: () => tukar(n) });
  nama.setAttribute('role', 'status'); hari.setAttribute('role', 'group'); hari.setAttribute('aria-labelledby', nama.id); const minggu = buat('div', { className: 't-namahari', id: `${p}-namahari` }, ...ISNIN.map((n) => buat('small', {}, PENDEK[n]))); minggu.setAttribute('aria-hidden', 'true');
  panel.append(buat('div', { className: 'j-bulan' }, nama, anak('bulandulu', tr('Bulan sebelum'), 'M15 4L7 12L15 20', -1), anak('bulandepan', tr('Bulan berikut'), 'M9 4L17 12L9 20', 1)), minggu, hari);
  function papar() {
    const kini = tempatan(new Date()), v = input.value, up = upload(), ada = titik(), [th, bl] = bulan, n = new Date(th, bl + 1, 0, 12).getDate(); nama.textContent = `${PENUH[bl]} ${th}`;
    $(`${p}-bulandepan`).disabled = !!input.max && tempatan(new Date(th, bl + 1, 1, 12)) > input.max;
    hari.replaceChildren(...Array.from({ length: n }, (_, i) => {
      const d = new Date(th, bl, i + 1, 12), t = tempatan(d), s = ada.get(t) || [], b = buat('button', { type: 'button', disabled: !!input.max && t > input.max, className: [t === kini && 'kini', t < kini && !input.max && 'lepas', up.includes(d.getDay()) && 'up'].filter(Boolean).join(' '), onclick: () => { input.value = t; segar(); papar(); ubah(); buka(false, true); butang.focus({ preventScroll: true }); } }, buat('b', {}, String(i + 1)), buat('span', {}, ...s.slice(0, 3).map((x) => buat('i', { className: `s${x.status}` }))));
      b.dataset.t = t; b.ariaPressed = String(t === v); b.ariaLabel = [`${namaHari(d)}, ${i + 1} ${PENUH[bl]}`, s.length && (s.length === 1 ? tr('1 video') : tr('{0} video', s.length))].filter(Boolean).join(', '); if (!i) b.style.gridColumnStart = (d.getDay() + 6) % 7 + 1; return b;
    }));
  }
  function segar() { const d = input.value && new Date(`${input.value}T12:00`); $(`${p}-tekstarikh`).textContent = d && !Number.isNaN(+d) ? teks(d) : tr('Pilih tarikh'); }
  function buka(ya, lembut) {
    if (panel.hidden === !ya) return; butang.ariaExpanded = String(ya); for (const a of panel.getAnimations()) a.cancel();
    if (ya) { const d = input.value ? new Date(`${input.value}T12:00`) : new Date(); bulan = [d.getFullYear(), d.getMonth()]; papar(); panel.hidden = false; }
    const gaya = [{ height: 0, marginTop: '-14px', opacity: 0 }, { height: `${panel.offsetHeight}px`, marginTop: 0, opacity: 1 }]; if (!ya && (!lembut || tenang())) { panel.hidden = true; return; } if (tenang()) { panel.scrollIntoView({ block: 'nearest' }); return; }
    panel.style.overflow = 'hidden'; const a = panel.animate(ya ? gaya : gaya.reverse(), { duration: 220, easing: 'cubic-bezier(.2,.7,.2,1)' }); a.oncancel = () => { panel.style.overflow = ''; }; a.onfinish = () => { panel.style.overflow = ''; if (ya) panel.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); else panel.hidden = true; };
  }
  function tukar(n) { const d = new Date(bulan[0], bulan[1] + n, 1); bulan = [d.getFullYear(), d.getMonth()]; papar(); masukSisi(hari, n); }
  butang.onclick = () => buka(panel.hidden, true);
  hari.onkeydown = (e) => { const n = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -7, ArrowDown: 7 }[e.key], t = e.target.closest('[data-t]')?.dataset.t; if (!n || !t) return; e.preventDefault(); const d = hariLain(n, new Date(`${t}T12:00`)); if (input.max && tempatan(d) > input.max) return; const b = (d.getFullYear() - bulan[0]) * 12 + d.getMonth() - bulan[1]; if (b) tukar(b); hari.querySelector(`[data-t="${tempatan(d)}"]`)?.focus(); };
  /** Panggil selepas nilai input ditukar dari luar: teks dikemas kini dan kalendar ditutup. */
  return { segar() { segar(); buka(false); }, tulis: segar, tutup: (lembut) => buka(false, lembut) };
}
