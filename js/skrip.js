// Senarai skrip Rakam Suara. Satu rekod bagi setiap skrip, boleh disambung dengan satu video dalam Papan. Diselaraskan satu demi satu macam Urus Konten.
import { bahasa, t as tr } from './bahasa.js';
import { $, bukaBorang } from './util.js';

const KUNCI = 'setempat-skrip-senarai', LAMA = 'setempat-rakam-skrip', LUPUT = 90 * 864e5;
const objek = (k) => { try { const d = JSON.parse(localStorage.getItem(k)); return d && typeof d === 'object' && !Array.isArray(d) ? d : {}; } catch { return {}; } };
const buat = (n, sifat = {}, ...anak) => { const e = Object.assign(document.createElement(n), sifat); e.append(...anak); return e; };
const cap = (x) => Math.max(Date.now(), (x?.m || 0) + 1);
export const bacaSkrip = () => objek(KUNCI);
export const satuSkrip = (id) => { const x = id && bacaSkrip()[id]; return x && !x.padam ? x : null; };
/** Memulangkan false jika simpanan penuh atau disekat. */
export function simpanSkrip(id, isi) {
  const d = bacaSkrip(); d[id] = { isi: '', tajuk: '', dibuat: Date.now(), ...(d[id]?.padam ? {} : d[id]), ...isi, m: cap(d[id]) };
  for (const [k, x] of Object.entries(d)) if (x.padam && Date.now() - x.m > LUPUT) delete d[k];
  try { localStorage.setItem(KUNCI, JSON.stringify(d)); return true; } catch { return false; }
}
const letak = (id, x) => { const d = bacaSkrip(); d[id] = { ...x, m: cap(d[id]) }; try { localStorage.setItem(KUNCI, JSON.stringify(d)); } catch { /* simpanan penuh atau disekat */ } dispatchEvent(new Event('setempat-ubah')); };
const video = (x) => { const v = x.video && objek('setempat-jadual')[x.video]; return v && !v.padam ? v : null; };
export const namaSkrip = (x) => x.tajuk?.trim() || video(x)?.tajuk || x.isi.trim().split('\n')[0].slice(0, 60) || tr('Skrip tanpa tajuk');
export const videoSkrip = video;
/** Skrip yang ada isi, yang terakhir diubah di atas. */
export const aktifSkrip = () => Object.entries(bacaSkrip()).filter(([, x]) => x && !x.padam && (x.isi?.trim() || x.tajuk?.trim() || video(x))).sort((a, b) => b[1].m - a[1].m);
export const skripVideo = (idVideo) => Object.entries(bacaSkrip()).find(([, x]) => !x.padam && x.video === idVideo)?.[0] || null;
/** Anggaran tempoh bacaan: 150 perkataan seminit, dibundarkan kepada 5 saat. */
export function tempohBaca(n) { const s = Math.max(5, Math.round(n / 150 * 12) * 5), m = Math.floor(s / 60), b = s % 60; return [m && tr('{0} minit', m), b && tr('{0} saat', b)].filter(Boolean).join(' '); }
export const kiraKata = (t) => (t.match(/\S+/g) || []).length;

// Sebelum ini hanya ada satu skrip. Id dikira daripada isinya supaya dua device tak menggandakan skrip yang sama.
export function masukSkripLama(isi) {
  if (!isi?.trim()) return; let h = 5381; for (const c of isi.trim()) h = (h * 33 ^ c.codePointAt(0)) >>> 0; const id = `asal-${h.toString(36)}`, d = bacaSkrip(); if (d[id]) return;
  d[id] = { tajuk: '', isi, dibuat: 1, m: 1 }; localStorage.setItem(KUNCI, JSON.stringify(d));
}
try { masukSkripLama(localStorage.getItem(LAMA)); localStorage.removeItem(LAMA); } catch { /* simpanan penuh atau disekat: cuba lagi kali lain */ }

/* ---------- Senarai ---------- */
const TONG = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4.5 7H19.5M9 7V4.5H15V7M6.5 7L7.5 20H16.5L17.5 7M10.3 11V16M13.7 11V16"/></svg>';
/** Satu baris senarai dengan butang padam yang perlu ditekan dua kali. */
export function baris(nama, butir, buka, padam) {
  const li = buat('li', {}, buat('button', { type: 'button', className: 'k-buka', onclick: buka }, buat('b', {}, nama), buat('span', {}, butir)));
  if (!padam) return li; const asal = tr('Padam {0}', nama), b = buat('button', { type: 'button', className: 'k-padam', innerHTML: TONG, ariaLabel: asal }); let masa = 0;
  b.onclick = () => { if (masa) { clearTimeout(masa); padam(); return; } b.classList.add('sah'); b.textContent = tr('Padam?'); b.ariaLabel = `${tr('Tekan lagi untuk padam')}: ${nama}`; masa = setTimeout(() => { masa = 0; b.classList.remove('sah'); b.innerHTML = TONG; b.ariaLabel = asal; }, 4000); }; li.append(b); return li;
}
export const tarikhMasa = (t) => new Date(t).toLocaleString(bahasa === 'en' ? 'en-GB' : 'ms-MY', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' });
const dialog = $('k-dialogskrip'); let pilih = null, boleh = false, undur = null;
function papar() {
  const s = aktifSkrip(); $('k-tiadaskrip').hidden = !!s.length; $('k-undurskrip').hidden = !undur;
  $('k-senaraiskrip').replaceChildren(...s.map(([id, x]) => { const n = kiraKata(x.isi), v = video(x); return baris(namaSkrip(x), [n ? tr('{0} perkataan, kira-kira {1}', n, tempohBaca(n)) : tr('Belum ditulis'), v && tr('Video dalam Papan')].filter(Boolean).join('. '), () => { dialog.close(); pilih(id); }, boleh && (() => { undur = [id, x]; letak(id, { padam: 1 }); dispatchEvent(new Event('setempat-skrip')); papar(); })); }));
}
/** fn(id) dipanggil bila satu skrip dipilih. Padam hanya dibenarkan dari Rakam Suara. */
export function bukaSenarai(fn, bolehPadam) { pilih = fn; boleh = bolehPadam; undur = null; papar(); bukaBorang(dialog); }
$('k-undurskrip').onclick = () => { letak(undur[0], undur[1]); undur = null; dispatchEvent(new Event('setempat-skrip')); papar(); };
$('k-tutupskrip').onclick = () => dialog.close(); dialog.onclick = (e) => { if (e.target === dialog) dialog.close(); };
