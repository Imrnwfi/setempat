// Jadual Kandungan: idea video dan peringkatnya. Disimpan dalam telefon dan diselaraskan bersama data lain.
import { bahasa, t as tr } from './bahasa.js';
import { $ } from './util.js';

const KUNCI = 'setempat-jadual', STATUS = ['Idea', 'Rakam', 'Edit', 'Siap'], PLATFORM = ['YouTube', 'TikTok', 'Lain-lain'], LUPUT = 90 * 864e5;
const seksyen = $('jadual'), dialog = $('j-dialog');
const buat = (n, sifat = {}, ...anak) => { const e = Object.assign(document.createElement(n), sifat); e.append(...anak); return e; };
// Sentiasa baca semula sebelum menulis, sebab selaras boleh menukar data pada bila-bila masa.
const baca = () => { try { const d = JSON.parse(localStorage.getItem(KUNCI)); return d && typeof d === 'object' && !Array.isArray(d) ? d : {}; } catch { return {}; } };
function tulis(fn) {
  const d = baca(); fn(d); for (const [k, x] of Object.entries(d)) if (x.padam && Date.now() - x.m > LUPUT) delete d[k];
  try { localStorage.setItem(KUNCI, JSON.stringify(d)); $('j-salah').hidden = true; } catch { $('j-salah').hidden = false; return false; }
  papar(); dispatchEvent(new Event('setempat-ubah')); return true;
}
const ubah = (id, isi) => tulis((d) => { d[id] = { ...d[id], ...isi, m: Math.max(Date.now(), (d[id]?.m || 0) + 1) }; });
const tempatan = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const HARI = ['Ahad', 'Isnin', 'Selasa', 'Rabu', 'Khamis', 'Jumaat', 'Sabtu'], BULAN = ['Jan', 'Feb', 'Mac', 'Apr', 'Mei', 'Jun', 'Jul', 'Ogos', 'Sep', 'Okt', 'Nov', 'Dis'];
function masaTeks(t, siap) {
  const d = new Date(`${t}T12:00`); if (!t || Number.isNaN(+d)) return null;
  const n = Math.round((d - new Date(`${tempatan(new Date())}T12:00`)) / 864e5);
  if (!siap && n < 0) return { teks: n === -1 ? tr('Lewat 1 hari') : tr('Lewat {0} hari', -n), lewat: true };
  if (!siap && n < 2) return { teks: n ? tr('Esok') : tr('Hari ini'), dekat: true };
  return { teks: bahasa === 'en' ? d.toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short' }) : `${HARI[d.getDay()]}, ${d.getDate()} ${BULAN[d.getMonth()]}` };
}

/* ---------- Senarai ---------- */
function baris(id, x) {
  const t = masaTeks(x.tarikh, x.status === 3), info = buat('span', { className: 'j-info' }, tr(PLATFORM[x.platform] || PLATFORM[0]));
  if (t) info.append(', ', buat('span', { className: t.lewat ? 'lewat' : t.dekat ? 'dekat' : '' }, t.teks));
  const buka = buat('button', { type: 'button', className: 'j-buka', onclick: () => sunting(id) }, buat('b', {}, x.tajuk), info);
  if (x.nota) buka.append(buat('span', { className: 'j-nota' }, x.nota));
  const li = buat('li', {}, buka);
  if (x.status < 3) { const s = tr(STATUS[x.status + 1]); li.append(buat('button', { type: 'button', className: 'j-maju', ariaLabel: tr('Pindahkan {0} ke {1}', x.tajuk, s), onclick: () => { ubah(id, { status: x.status + 1 }); undur(tr('Dipindahkan ke {0}.', s), () => ubah(id, { status: x.status })); } }, x.status === 2 ? tr('Siap') : tr('Ke {0}', s))); }
  return li;
}
let siapBuka = false;
function papar() {
  const ada = Object.entries(baca()).filter(([, x]) => !x.padam && x.tajuk), susun = (a, b) => (a[1].tarikh || '9').localeCompare(b[1].tarikh || '9') || a[1].dibuat - b[1].dibuat;
  $('j-kosong').hidden = !!ada.length;
  $('j-senarai').replaceChildren(...STATUS.flatMap((s, n) => {
    const ini = ada.filter(([, x]) => x.status === n).sort(n === 3 ? (a, b) => b[1].m - a[1].m : susun); if (!ini.length) return [];
    const ul = buat('ul', {}, ...ini.map(([id, x]) => baris(id, x))), kira = buat('span', {}, String(ini.length));
    if (n < 3) return [buat('section', { className: `j-k j-${n}` }, buat('h2', {}, tr(s), kira), ul)];
    const d = buat('details', { className: 'j-k j-3', open: siapBuka }, buat('summary', {}, buat('h2', {}, tr(s), kira)), ul); d.ontoggle = () => { siapBuka = d.open; }; return [d];
  }));
}
let jamUndur = 0;
function undur(teks, fn) {
  const b = $('j-undur'); clearTimeout(jamUndur); b.replaceChildren(buat('span', {}, teks), buat('button', { type: 'button', onclick: () => { b.hidden = true; fn(); } }, tr('Undur'))); b.hidden = false; jamUndur = setTimeout(() => { b.hidden = true; }, 8000);
}

/* ---------- Tambah dan sunting ---------- */
const baru = $('j-baru'); baru.oninput = () => { if (baru.value) seksyen.dataset.lain = '1'; else delete seksyen.dataset.lain; };
$('j-tambah').onsubmit = (e) => {
  e.preventDefault(); const t = baru.value.trim(); if (!t) { baru.focus(); return; }
  if (tulis((d) => { d[crypto.randomUUID()] = { tajuk: t, platform: 0, status: 0, tarikh: '', nota: '', dibuat: Date.now(), m: Date.now() }; })) { baru.value = ''; baru.oninput(); }
};
let kini = null;
const pilih = (n, v) => { for (const r of dialog.querySelectorAll(`[name=${n}]`)) r.checked = Number(r.value) === v; }, nilai = (n) => Number(dialog.querySelector(`[name=${n}]:checked`).value);
function sunting(id) {
  const x = baca()[id]; if (!x || x.padam) return; kini = id;
  $('j-tajuk').value = x.tajuk; $('j-tarikh').value = x.tarikh || ''; $('j-nota').value = x.nota || ''; pilih('jplatform', x.platform || 0); pilih('jstatus', x.status); dialog.showModal();
}
$('j-borang').onsubmit = (e) => {
  e.preventDefault(); const t = $('j-tajuk').value.trim(); if (!t) { $('j-tajuk').focus(); return; }
  ubah(kini, { tajuk: t, tarikh: $('j-tarikh').value, nota: $('j-nota').value.trim(), platform: nilai('jplatform'), status: nilai('jstatus') }); dialog.close();
};
$('j-batal').onclick = () => dialog.close();
$('j-padam').onclick = () => {
  const id = kini, x = baca()[id]; dialog.close(); tulis((d) => { d[id] = { padam: 1, m: Math.max(Date.now(), x.m + 1) }; });
  undur(tr('{0} dipadam.', x.tajuk), () => tulis((d) => { d[id] = { ...x, m: Math.max(Date.now(), d[id].m + 1) }; }));
};
addEventListener('setempat-jadual', papar); // data baharu daripada device lain
addEventListener('storage', (e) => { if (e.key === KUNCI) papar(); });
export function modJadual(buka) { if (buka) papar(); else { $('j-undur').hidden = true; if (dialog.open) dialog.close(); } }
