// Kalendar: hari penting dan kerja perlu dibuat, bersama cuti umum dan video dari Urus Konten.
import { t as tr } from './bahasa.js';
import { $, bukaBorang, perluPetua, sudahPetua } from './util.js';
import { getar } from './sentuhan.js';
import { leretTab, masukSisi, tenang } from './gerakan.js';
import { hariLain, ISNIN, namaHari, pasangTarikh, PENDEK, PENUH, tempatan } from './tarikh.js';
import { cutiNegeri, NEGERI } from './cuti.js';
import { bacaTarikh } from './bacatarikh.js';
import { pasangBawa, sedangBawa } from './bawa.js';
import { bukaVideo, videoBertarikh } from './jadual.js';

// CATATAN (diselaraskan satu rekod demi satu rekod): id -> { teks, jenis: 'ingat' (makluman, tak perlu ditanda) atau 'task', label, tarikh, hari, masa, ulang, siap: { tarikh mula: 1 }, m } atau { padam: 1, m }.
const CATATAN = 'setempat-kalendar', ATUR = 'setempat-kalendar-atur', LABEL = ['kerja', 'bil', 'keluarga', 'peribadi', 'cuti'], ULANG = ['', 'minggu', 'bulan', 'tahun'];
const NAMAULANG = { minggu: tr('Setiap minggu'), bulan: tr('Setiap bulan'), tahun: tr('Setiap tahun') };
const buat = (n, sifat = {}, ...anak) => { const e = Object.assign(document.createElement(n), sifat); e.append(...anak.filter((x) => x || x === 0)); return e; };
const objek = (k) => { try { const d = JSON.parse(localStorage.getItem(k)); return d && typeof d === 'object' && !Array.isArray(d) ? d : {}; } catch { return {}; } };
const seksyen = $('kalendar'), dialog = $('kl-dialog'), dAtur = $('kl-datur'), SAH = /^\d{4}-\d{2}-\d{2}$/;
const LOCENG = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6.5 16.5V11A5.5 5.5 0 0 1 17.5 11V16.5L19 18H5ZM10 20.5H14"/></svg>', TANDA = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5.5 12.5L10 17L18.5 7.5"/></svg>', MAIN = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 6.5L17.5 12L9 17.5Z"/></svg>';
const atur = () => ({ video: true, negeri: '', ...objek(ATUR) }), kini = () => tempatan(new Date()), tarikhnya = (t) => new Date(`${t}T12:00`), lagi = (t, n) => tempatan(hariLain(n, tarikhnya(t))), beza = (a, b) => Math.round((tarikhnya(a) - tarikhnya(b)) / 864e5);
const cap = (x) => Math.max(Date.now(), (x?.m || 0) + 1);

/* ---------- Data ---------- */
/** Tulis { id: rekod }. Memulangkan fungsi undur, atau null jika ruang penuh. */
function tulis(ubah) {
  const d = objek(CATATAN), dulu = {}; for (const [id, x] of Object.entries(ubah)) { dulu[id] = d[id]; d[id] = { ...x, m: cap(d[id]) }; }
  try { localStorage.setItem(CATATAN, JSON.stringify(d)); } catch { mesej(tr('Ruang simpanan penuh.')); return null; }
  dispatchEvent(new Event('setempat-ubah')); papar(); bilKalendar(); return () => tulis(Object.fromEntries(Object.entries(dulu).map(([id, x]) => [id, x || { padam: 1 }])));
}
/** Tarikh mula setiap kejadian yang menyentuh julat a hingga b. Tarikh 31 menjadi hari terakhir dalam bulan pendek. */
export function kejadian(x, a, b) {
  const awal = lagi(a, 1 - (x.hari || 1)), h = [], masuk = (t) => { if (t >= x.tarikh && t >= awal && t <= b) h.push(t); };
  if (!x.ulang) masuk(x.tarikh);
  else if (x.ulang === 'minggu') for (let t = lagi(x.tarikh, Math.max(0, Math.ceil(beza(awal, x.tarikh) / 7)) * 7); t <= b; t = lagi(t, 7)) masuk(t);
  else {
    const [th, bl, hr] = x.tarikh.split('-').map(Number), langkah = x.ulang === 'tahun' ? 12 : 1, [ta, ba] = awal.split('-').map(Number); let n = Math.max(0, Math.floor(((ta - th) * 12 + ba - bl) / langkah) * langkah);
    for (;; n += langkah) { const p = new Date(th, bl - 1 + n, 1, 12), akhir = new Date(p.getFullYear(), p.getMonth() + 1, 0).getDate(); p.setDate(Math.min(hr, akhir)); const t = tempatan(p); if (t > b) break; masuk(t); }
  }
  return h;
}
const aktif = () => Object.entries(objek(CATATAN)).filter(([, x]) => x && !x.padam && x.teks && SAH.test(x.tarikh)), labelnya = (x) => (LABEL.includes(x.label) ? x.label : 'kerja');
/** Semua acara antara a dan b: satu objek bagi setiap kejadian. siri: kejadian yang sama dicantum pada kalendar. */
function acara(a, b) {
  const h = []; for (const [id, x] of aktif()) for (const mula of kejadian(x, a, b)) { const ingat = jenisnya(x) === 'ingat'; h.push({ jenis: 'k', ingat, id, siri: `${id}${mula}`, teks: x.teks, label: labelnya(x), mula, hari: x.hari || 1, masa: x.masa || '', ulang: x.ulang || '', siap: ingat ? lagi(mula, (x.hari || 1) - 1) < kini() : !!x.siap?.[mula] }); } // peringatan pudar sendiri selepas harinya
  const s = atur(); if (s.video) for (const v of videoBertarikh()) if (v.tarikh >= a && v.tarikh <= b) h.push({ jenis: 'v', id: v.id, siri: v.id, teks: v.tajuk, label: 'video', mula: v.tarikh, hari: 1, masa: '', ulang: '', siap: v.siap });
  if (s.negeri !== '-') for (const c of cutiNegeri(s.negeri)) if (c.tarikh <= b && lagi(c.tarikh, c.hari - 1) >= a) h.push({ jenis: 'c', id: c.tarikh, siri: c.nama, teks: c.nama, label: 'cuti', mula: c.tarikh, hari: c.hari, masa: '', ulang: '', siap: false, dijangka: c.dijangka });
  const turutan = { k: 0, v: 1, c: 2 }; return h.sort((p, q) => turutan[p.jenis] - turutan[q.jenis] || p.masa.localeCompare(q.masa) || q.hari - p.hari || (p.siri < q.siri ? -1 : 1));
}
/* Bingkai pada kekunci: topi parti untuk hari jadi, butang main untuk hari pos konten, resit untuk bil. */
const HARIJADI = /(^|[^a-z])(birthday|b'?day|besday|hbd|hari\s?jadi|ulang\s?tahun kelahiran)(?![a-z])/i, BUKANHARIJADI = /^(beli|cari|tempah|order|buy|buat|hantar|bayar)\s/i;
const KONFETI = '<svg class="kl-konfeti" viewBox="0 0 48 34" preserveAspectRatio="none" aria-hidden="true"><circle cx="6" cy="4.6" r="1.2" fill="#FFC233"/><rect x="10.2" y="2.6" width="3.6" height="2" rx=".6" fill="#3D6BFF" transform="rotate(70 12 3.6)"/><rect x="16.7" y="3.6" width="3.6" height="2" rx=".6" fill="#1FA36B" transform="rotate(-20 18.5 4.6)"/><circle cx="25" cy="3.4" r="1.2" fill="#fff"/><rect x="3.4" y="10.0" width="3.6" height="2" rx=".6" fill="#E2453C" transform="rotate(-40 5.2 11)"/><circle cx="43" cy="21" r="1.2" fill="#FFC233"/><rect x="41.2" y="26.0" width="3.6" height="2" rx=".6" fill="#E2453C" transform="rotate(20 43 27)"/><circle cx="9" cy="30" r="1.2" fill="#fff"/><rect x="13.7" y="29.3" width="3.6" height="2" rx=".6" fill="#FFC233" transform="rotate(-30 15.5 30.3)"/><rect x="20.2" y="29.0" width="3.6" height="2" rx=".6" fill="#3D6BFF" transform="rotate(15 22 30)"/><circle cx="28.5" cy="30.4" r="1.2" fill="#1FA36B"/><rect x="33.2" y="29.0" width="3.6" height="2" rx=".6" fill="#FFC233" transform="rotate(-20 35 30)"/><rect x="38.2" y="29.5" width="3.6" height="2" rx=".6" fill="#3D6BFF" transform="rotate(35 40 30.5)"/></svg>', TOPI = '<svg class="kl-topi" viewBox="0 0 19 22" aria-hidden="true"><path d="M2 19L9.5 3.6 17 19Q9.5 22.4 2 19Z" fill="#3355F0"/><path d="M4.5 13.900Q9.5 16.5 14.5 13.900L12.7 10.200Q9.5 11.9 6.3 10.200Z" fill="#FFC233"/><path d="M2.3 18.900Q9.5 22.2 16.7 18.9" stroke="#fff" stroke-width="2.3" stroke-linecap="round" fill="none"/><circle cx="9.5" cy="3.5" r="2.5" fill="#E2453C"/><circle cx="8.7" cy="2.7" r=".8" fill="#fff" opacity=".8"/></svg>', RESIT = '<svg class="kl-resit" viewBox="8.5 1 31 32" aria-hidden="true"><path class="bayang" transform="translate(0 1.3)" d="M8.5 0H39.5V28.5L36.92 31.7L34.33 28.5L31.75 31.7L29.17 28.5L26.58 31.7L24.00 28.5L21.42 31.7L18.83 28.5L16.25 31.7L13.66 28.5L11.08 31.7L8.50 28.5Z"/><path class="kertas" d="M8.5 0H39.5V28.5L36.92 31.7L34.33 28.5L31.75 31.7L29.17 28.5L26.58 31.7L24.00 28.5L21.42 31.7L18.83 28.5L16.25 31.7L13.66 28.5L11.08 31.7L8.50 28.5Z"/><path class="baris" d="M13 24.2H26" stroke="#A9AFBC"/><path class="baris" d="M31 24.2H35" stroke="#E2453C"/></svg>', PEMAIN = '<svg class="kl-main" viewBox="0 0 16 16" aria-hidden="true"><circle cx="8" cy="8" r="8" fill="#E8142C"/><path d="M2.3 4.5A6.5 6.5 0 0 1 13.7 4.5" fill="none" stroke="#fff" stroke-opacity=".5"/><path d="M5.5 4.5Q5.5 3.6 6.400 4L11.800 7.3Q12.5 8 11.800 8.7L6.400 12Q5.5 12.400 5.5 11.5Z" fill="#fff"/></svg>';
const bingkai = (x) => (x.jenis === 'v' ? 'video' : x.jenis === 'k' && iniJadi(x.teks) ? 'jadi' : x.jenis === 'k' && x.label === 'bil' ? 'bil' : ''), lukis = (e, x) => { const j = bingkai(x); if (!j) return; e.classList.add(`kl-f-${j}`); e.prepend(buat('span', { className: 'kl-f', innerHTML: j === 'bil' ? RESIT : j === 'video' ? PEMAIN : KONFETI + TOPI })); };
/** Catatan lama tanpa jenis: hari jadi ialah peringatan, yang lain task. */
const iniJadi = (t) => HARIJADI.test(t) && !BUKANHARIJADI.test(t), jenisnya = (x) => (x.jenis === 'ingat' || x.jenis === 'task' ? x.jenis : iniJadi(x.teks) ? 'ingat' : 'task');
/** Acara yang menentukan rupa kekunci: hari jadi dahulu, kemudian yang belum siap. */
const utamaHari = (s) => s.find((x) => !x.siap && bingkai(x) === 'jadi') || s.find((x) => !x.siap) || s[0];
const pada = (s, t) => s.filter((x) => x.mula <= t && lagi(x.mula, x.hari - 1) >= t);
/** Nombor pada petak skrin utama: task hari ini yang belum siap, dan peringatan hari ini sehingga Kalendar dibuka. */
export function bilKalendar() { const t = kini(), n = pada(acara(t, t), t).filter((x) => x.jenis === 'k' && !x.siap && !(x.ingat && objek(ATUR).lihat === t)).length, b = $('u-bilkal'); b.hidden = !n; b.textContent = n > 9 ? '9+' : n || ''; b.setAttribute('role', 'img'); b.ariaLabel = n ? tr('{0} catatan hari ini', n) : ''; }

/* ---------- Teks ---------- */
const tarikhTeks = (t) => { const d = tarikhnya(t); return `${namaHari(d)}, ${d.getDate()} ${PENUH[d.getMonth()]}${d.getFullYear() === new Date().getFullYear() ? '' : ` ${d.getFullYear()}`}`; };
const jarak = (t) => { const n = beza(t, kini()); return n === 0 ? tr('Hari ini') : n === 1 ? tr('Esok') : n === -1 ? tr('Semalam') : n > 0 ? tr('{0} hari lagi', n) : tr('{0} hari lepas', -n); };
const masaTeks = (m) => { const [j, n] = m.split(':').map(Number); return `${j % 12 || 12}:${String(n).padStart(2, '0')} ${j < 12 ? tr('pagi') : j < 14 ? tr('tgh') : j < 19 ? tr('ptg') : tr('mlm')}`; };
const butir = (x) => (x.jenis === 'c' ? (x.dijangka ? tr('Cuti umum, tarikh dijangka') : tr('Cuti umum')) : x.jenis === 'v' ? tr('Dari Urus Konten') : [x.masa && masaTeks(x.masa), x.hari > 1 && tr('Hingga {0}', tarikhTeks(lagi(x.mula, x.hari - 1))), NAMAULANG[x.ulang]].filter(Boolean).join(', '));

/* ---------- Bulan ---------- */
let bulan = null, pilih = '', paparan = 'bulan', setahun = false;
function sel(t, s, i, semua) {
  const d = tarikhnya(t).getDate(), utama = utamaHari(s), b = buat('button', { type: 'button', className: 'kl-h' }), isi = buat('span', { className: 'kl-kotak' }, buat('b', {}, String(d)));
  if (utama) {
    isi.classList.add('w', `kl-${utama.label}`); if (s.every((x) => x.siap)) isi.classList.add('siap'); const lain = [...new Set(s.filter((x) => x !== utama && !x.siap).map((x) => x.label))].filter((l) => l !== utama.label).slice(0, 3); if (lain.length) isi.append(buat('u', {}, ...lain.map((l) => buat('i', { className: `kl-${l}` }))));
    const sama = (j) => { const q = semua[j]; if (!q) return false; const z = utamaHari(q); return !!z && z.siri === utama.siri && z.siap === utama.siap; }; if (i % 7 !== 0 && sama(d - 2)) isi.classList.add('kiri'); if (i % 7 !== 6 && sama(d)) isi.classList.add('kanan'); lukis(isi, utama); if (hariBeres(s)) isi.append(buat('span', { className: 'kl-beres', innerHTML: TANDA }));
  } else if (t < kini()) isi.classList.add('lepas');
  if (t === kini()) { b.classList.add('kini'); b.setAttribute('aria-current', 'date'); } b.append(isi); b.dataset.t = t; b.ariaPressed = String(t === pilih); b.ariaLabel = [tarikhTeks(t), ...s.map((x) => x.teks)].join(', ');
  b.onclick = () => { if (pilih === t) return; pilih = t; getar(8); for (const x of $('kl-grid').children) if (x.dataset.t) x.ariaPressed = String(x.dataset.t === t); paparHari(); }; return b;
}
/** Semua task hari itu dah siap, dan tiada apa lagi yang menunggu. */
const hariBeres = (s) => s.some((x) => x.jenis === 'k' && !x.ingat) && s.every((x) => x.siap);
/** Dua belas kekunci bulan. Titik: warna label catatan dan video dalam bulan itu. Cuti umum tak dikira. */
function paparTahun() {
  const th = bulan[0], semua = acara(`${th}-01-01`, `${th}-12-31`).filter((x) => x.jenis !== 'c'), ini = kini().slice(0, 7);
  $('kl-setahun').replaceChildren(...PENUH.map((nama, i) => {
    const k = `${th}-${String(i + 1).padStart(2, '0')}`, s = semua.filter((x) => x.mula.slice(0, 7) <= k && lagi(x.mula, x.hari - 1).slice(0, 7) >= k), label = [...new Set(s.filter((x) => !x.siap).map((x) => x.label))].slice(0, 5);
    const b = buat('button', { type: 'button', className: `kl-bln${k === ini ? ' kini' : k < ini ? ' lepas' : ''}`, onclick: () => { getar(8); setahun = false; keTarikh(k === ini ? kini() : `${k}-01`); paparBulan(); ombak(1); $('kl-bukatahun').focus({ preventScroll: true }); } }, buat('b', {}, nama), buat('u', {}, ...label.map((l) => buat('i', { className: `kl-${l}` })))); b.ariaPressed = String(i === bulan[1]); b.ariaLabel = s.length ? tr('{0}, {1} catatan', nama, s.length) : nama; return b;
  }));
}
/** Tiga perkara terdekat selepas hari ini. Catatan dan video dahulu, cuti umum hanya mengisi baki. */
function paparHampir() {
  const s = akanDatang(lagi(kini(), 1)).filter((x) => !(x.mula <= pilih && lagi(x.mula, x.hari - 1) >= pilih)), sendiri = s.filter((x) => x.jenis !== 'c').slice(0, 3), h = [...sendiri, ...s.filter((x) => x.jenis === 'c').slice(0, 3 - sendiri.length)].sort((a, b) => a.mula.localeCompare(b.mula));
  $('kl-hampir').hidden = !h.length; $('kl-hampir').lastElementChild.replaceChildren(...h.map(barisAkan));
}
function paparBulan() {
  const [th, bl] = bulan, n = new Date(th, bl + 1, 0).getDate(), awal = (new Date(th, bl, 1, 12).getDay() + 6) % 7, a = tempatan(new Date(th, bl, 1, 12)), b = tempatan(new Date(th, bl, n, 12)), semua = acara(a, b), hari = Array.from({ length: n }, (_, i) => pada(semua, lagi(a, i)));
  $('kl-nama').textContent = setahun ? th : PENUH[bl]; $('kl-tahun').textContent = setahun ? '' : th; $('kl-bukatahun').setAttribute('aria-expanded', String(setahun)); for (const x of ['kl-grid', 'kl-namahari']) $(x).hidden = setahun; $('kl-setahun').hidden = !setahun; if (setahun) paparTahun(); $('kl-pilihnegeri').hidden = 'negeri' in objek(ATUR); $('kl-kini').hidden = !setahun && kini().slice(0, 7) === a.slice(0, 7); $('kl-kini').firstChild.textContent = new Date().getDate();
  $('kl-grid').replaceChildren(...hari.map((s, i) => { const e = sel(lagi(a, i), s, i + awal, hari); if (!i) e.style.gridColumnStart = awal + 1; return e; })); if (!sedangBawa()) paparHari();
}
function baris(x) {
  const li = buat('li', { bawa: x.jenis === 'k' ? x : null,  className: `kl-${x.label}${x.siap ? (x.ingat ? ' lalu' : ' siap') : ''}` }), kecil = butir(x);
  if (x.jenis === 'k' && !x.ingat) { const k = buat('button', { type: 'button', className: 'kl-tanda', innerHTML: `<span>${TANDA}</span>`, onclick: () => tanda(x) }); k.setAttribute('role', 'checkbox'); k.setAttribute('aria-checked', String(x.siap)); k.ariaLabel = x.teks; li.append(k); } else li.append(buat('span', { className: `kl-tanda ${x.jenis === 'v' ? 'video' : 'penuh'}`, innerHTML: `<span>${x.jenis === 'v' ? MAIN : x.ingat ? LOCENG : ''}</span>` }));
  const isi = [buat('b', {}, x.teks), kecil && buat('small', {}, kecil)]; li.append(x.jenis === 'c' ? buat('div', { className: 'kl-isi' }, ...isi) : buat('button', { type: 'button', className: 'kl-isi', onclick: () => (x.jenis === 'v' ? bukaVideo(x.id) : sunting(x.id)) }, ...isi)); return li;
}
function paparHari() {
  const s = pada(acara(pilih, pilih), pilih); $('kl-tarikhpilih').textContent = tarikhTeks(pilih); $('kl-jarak').textContent = jarak(pilih); $('kl-senaraihari').replaceChildren(...s.sort((a, b) => a.siap - b.siap).map(baris)); $('kl-tiada').hidden = !!s.length; $('kl-petua').hidden = !(perluPetua('kal-bawa') && s.some((x) => x.jenis === 'k'));
  const d = tarikhnya(pilih); $('kl-tulis').firstChild.textContent = tr('Tulis untuk {0}', `${d.getDate()} ${PENUH[d.getMonth()]}`); paparHampir();
}
function tanda(x) { const d = objek(CATATAN)[x.id]; if (!d || d.padam) return null; const siap = { ...d.siap }; if (x.siap) delete siap[x.mula]; else { siap[x.mula] = 1; getar(); } const balik = tulis({ [x.id]: { ...d, siap } }); if (balik && !x.siap && paparan === 'bulan') raikan(x.mula, x.hari); return balik; }
/** Task terakhir hari itu siap: kekunci tertekan dan tanda siap muncul. */
function raikan(mula, n) {
  if (tenang()) return; const t = pilih >= mula && pilih <= lagi(mula, n - 1) ? pilih : mula, e = $('kl-grid').querySelector(`[data-t="${t}"]`), v = e?.querySelector('.kl-beres'); if (!v || !hariBeres(pada(acara(t, t), t))) return;
  e.firstChild.animate([{ scale: '1' }, { scale: '.86', offset: 0.35 }, { scale: '1.07', offset: 0.7 }, { scale: '1' }], { duration: 420, easing: 'ease-out' }); v.animate([{ scale: '0', rotate: '-40deg' }, { scale: '0', rotate: '-40deg', offset: 0.35 }, { scale: '1.5', rotate: '6deg', offset: 0.75 }, { scale: '1', rotate: '0deg' }], { duration: 560, easing: 'ease-out' }); setTimeout(() => getar(14), 180);
}
/** Kekunci bulan baharu naik satu demi satu, bermula dari arah pergerakan. */
function ombak(n) { if (tenang()) return; for (const e of $('kl-grid').children) { if (!e.dataset.t) continue; const x = (new Date(`${e.dataset.t}T12:00`).getDay() + 6) % 7; e.animate([{ opacity: 0, translate: '0 14px' }, { opacity: 1, translate: '0 -3px', offset: 0.7 }, { opacity: 1, translate: '0 0' }], { duration: 240, delay: (n < 0 ? 6 - x : x) * 24, easing: 'cubic-bezier(.2,.8,.2,1)', fill: 'backwards' }); } }
function pergi(n) { if (setahun) { bulan = [bulan[0] + n, bulan[1]]; paparBulan(); masukSisi($('kl-setahun'), n); return; } const d = new Date(bulan[0], bulan[1] + n, 1, 12); bulan = [d.getFullYear(), d.getMonth()]; const t = tempatan(d); pilih = kini().slice(0, 7) === t.slice(0, 7) ? kini() : t; paparBulan(); ombak(n); }
function keTarikh(t) { pilih = t; const d = tarikhnya(t); bulan = [d.getFullYear(), d.getMonth()]; }

/* ---------- Bawa catatan ke hari lain ---------- */
/** Rekod selepas kejadian yang bermula pada mula dipindahkan ke tarikh ke. Catatan berulang: seluruh siri ikut berubah, dan tanda siap dikekalkan. */
export function alih(x, mula, ke) {
  const n = beza(ke, mula), [ty, tb, th] = ke.split('-').map(Number), [my, mb] = mula.split('-').map(Number), bl = (ty - my) * 12 + tb - mb;
  const satu = (t) => { if (!x.ulang || x.ulang === 'minggu') return lagi(t, n); const [y, b] = t.split('-').map(Number), p = new Date(y, b - 1 + bl, 1, 12); p.setDate(Math.min(th, new Date(p.getFullYear(), p.getMonth() + 1, 0).getDate())); return tempatan(p); };
  return { ...x, tarikh: satu(x.tarikh), ...(x.siap && { siap: Object.fromEntries(Object.keys(x.siap).map((t) => [satu(t), 1])) }) };
}
pasangBawa({
  wadah: [$('kl-senaraihari'), $('kl-grid')], grid: $('kl-grid'), anak: [[$('kl-dulu'), -1], [$('kl-depan'), 1]], tukar: (n) => pergi(n),
  cari(e) { const li = e.closest('li'), sel = e.closest('[data-t]'), t = sel ? sel.dataset.t : pilih, k = li ? li.bawa : sel && pada(acara(t, t), t).filter((x) => x.jenis === 'k').sort((a, b) => a.siap - b.siap)[0]; return k ? { teks: k.teks, warna: `kl-${k.label}`, elemen: li || sel, tarikh: t, dari: t, k } : null; },
  lepas(b, t) {
    const d = objek(CATATAN)[b.k.id]; if (!t || t === b.dari || !d || d.padam) { keTarikh(b.dari); papar(); return; }
    sudahPetua('kal-bawa'); getar(); keTarikh(t); const balik = tulis({ [b.k.id]: alih(d, b.k.mula, lagi(b.k.mula, beza(t, b.dari))) }); if (!balik) return;
    const h = tarikhnya(t), nama = `${h.getDate()} ${PENUH[h.getMonth()]}`; mesej(d.ulang ? tr('Dipindahkan ke {0}. Semua ulangan ikut berubah.', nama) : tr('Dipindahkan ke {0}.', nama), () => { keTarikh(b.dari); balik(); });
  },
});

/* ---------- Senarai akan datang ---------- */
/** Acara belum siap dari tarikh t hingga setahun. Yang berulang: kejadian terdekat sahaja. */
function akanDatang(t) { const sudah = new Set(); return acara(t, lagi(t, 365)).filter((x) => !x.siap).sort((a, b) => a.mula.localeCompare(b.mula)).filter((x) => { if (!x.ulang) return true; if (sudah.has(x.id)) return false; sudah.add(x.id); return true; }); }
/** Kotak task dalam senarai: ditanda, baris hilang, dan boleh diundur. */
function kotakTask(x, li) {
  const k = buat('button', { type: 'button', className: `kl-tanda kl-${x.label}`, innerHTML: `<span>${TANDA}</span>` }); k.setAttribute('role', 'checkbox'); k.setAttribute('aria-checked', 'false'); k.ariaLabel = x.teks;
  k.onclick = () => { k.disabled = true; k.setAttribute('aria-checked', 'true'); li.classList.add('keluar'); setTimeout(() => { const balik = tanda(x); if (balik) mesej(tr('{0} siap.', x.teks), balik); }, tenang() ? 0 : 380); }; return k;
}
function barisAkan(x) { const bawah = [x.jenis === 'k' && !x.ingat && tr('Task'), butir(x)].filter(Boolean).join(', '), d = tarikhnya(x.mula), n = beza(x.mula, kini()), e = buat('button', { type: 'button', className: `kl-a kl-${x.label}`, onclick: () => { keTarikh(x.mula); tukar('bulan'); } }, buat('span', { className: 'kl-n' }, buat('small', {}, PENDEK[d.getDay()]), String(d.getDate())), buat('span', { className: 'kl-t' }, buat('b', {}, x.teks), bawah && buat('small', {}, bawah)), buat('em', { className: n < 8 ? 'dekat' : '' }, jarak(x.mula))); lukis(e.firstChild, x); const li = buat('li', {}, e); if (x.jenis === 'k' && !x.ingat) li.append(kotakTask(x, li)); return li; }
function paparSenarai() {
  const t = kini(), lewat = acara(lagi(t, -30), lagi(t, -1)).filter((x) => x.jenis === 'k' && !x.siap && lagi(x.mula, x.hari - 1) < t).sort((a, b) => a.mula.localeCompare(b.mula));
  const s = akanDatang(t);
  const kumpulan = []; if (lewat.length) kumpulan.push([tr('Belum siap'), lewat]); for (const x of s) { const d = tarikhnya(x.mula < t ? t : x.mula), nama = `${PENUH[d.getMonth()]}${d.getFullYear() === new Date().getFullYear() ? '' : ` ${d.getFullYear()}`}`; if (kumpulan.at(-1)?.[0] !== nama) kumpulan.push([nama, []]); kumpulan.at(-1)[1].push(x); }
  $('kl-akan').replaceChildren(...kumpulan.flatMap(([nama, x]) => [buat('h2', {}, nama), buat('ul', {}, ...x.map(barisAkan))])); $('kl-akantiada').hidden = !!kumpulan.length; $('kl-tulis').firstChild.textContent = tr('Tulis catatan baharu');
}
function papar() { if (seksyen.hidden || !bulan) return; $('kl-bulan').hidden = paparan !== 'bulan'; $('kl-senarai').hidden = paparan !== 'senarai'; if (paparan === 'bulan') paparBulan(); else paparSenarai(); }
function tukar(p) { paparan = p; setahun = false; for (const r of document.getElementsByName('klpapar')) r.checked = r.value === p; papar(); scrollTo(0, 0); }
for (const r of document.getElementsByName('klpapar')) r.onchange = () => tukar(r.value);

/* ---------- Borang ---------- */
let idKini = ''; const nilai = () => dialog.querySelector('[name=kllabel]:checked')?.value || 'kerja', kal = pasangTarikh('kl', { titik: () => new Map() });
for (let n = 1; n <= 30; n++) $('kl-hari').append(buat('option', { value: n }, tr('{0} hari', n)));
function sunting(id = '') {
  const x = id ? objek(CATATAN)[id] : null; if (id && (!x || x.padam)) return; idKini = id; $('kl-kepala').textContent = id ? tr('Ubah catatan') : tr('Catatan baharu'); $('kl-teks').value = x?.teks || ''; $('kl-tarikh').value = x?.tarikh || (paparan === 'bulan' ? pilih : kini()); $('kl-hari').value = x?.hari || 1; $('kl-masa').value = x?.masa || ''; $('kl-ulang').value = ULANG.includes(x?.ulang) ? x.ulang : '';
  const l = x ? labelnya(x) : LABEL.includes(objek(ATUR).akhir) ? objek(ATUR).akhir : 'kerja'; for (const r of dialog.querySelectorAll('[name=kllabel]')) r.checked = r.value === l; $('kl-padam').hidden = !id; $('kl-salah').hidden = true; pilihJenis(x ? jenisnya(x) : objek(ATUR).akhirJenis === 'task' ? 'task' : 'ingat'); jenisAsal = jenisKini(); usikJenis = !!id; asal = ambil(); dibaca = null; abai = false; usik.clear(); tunjukBaca(); kal.segar(); bukaLagi(!!x && !!(x.masa || x.ulang || x.hari > 1)); bukaBorang(dialog); if (!id) $('kl-teks').focus();
}
$('kl-tulis').onclick = () => sunting(); $('kl-batal').onclick = () => dialog.close(); $('kl-teks').oninput = () => { $('kl-salah').hidden = true; bacaTeks(); };
let jenisAsal = 'ingat', usikJenis = false; const jenisKini = () => dialog.querySelector('[name=kljenis]:checked').value;
function pilihJenis(j) { for (const r of document.getElementsByName('kljenis')) r.checked = r.value === j; $('kl-terang').textContent = j === 'task' ? tr('Tanda kotaknya bila dah siap.') : tr('Untuk makluman sahaja, tak perlu ditanda.'); }
for (const r of document.getElementsByName('kljenis')) r.onchange = () => { usikJenis = true; pilihJenis(r.value); };
/* Masa, tempoh dan ulang disimpan di bawah Lagi supaya borang pendek. */
function bukaLagi(b) { $('kl-butir').hidden = !b; $('kl-lagi').setAttribute('aria-expanded', String(b)); teksLagi(); }
function teksLagi() { const n = Number($('kl-hari').value), isi = [$('kl-masa').value && masaTeks($('kl-masa').value), n > 1 && tr('{0} hari', n), NAMAULANG[$('kl-ulang').value]].filter(Boolean).join(', '); $('kl-lagiteks').textContent = isi || tr('Masa, tempoh, ulang'); $('kl-lagi').classList.toggle('ada', !!isi); }
$('kl-lagi').onclick = () => { const b = $('kl-butir').hidden; bukaLagi(b); if (b) $('kl-butir').scrollIntoView({ block: 'nearest' }); }; $('kl-butir').addEventListener('input', () => teksLagi());
/* Tarikh dan masa dibaca semasa menaip catatan baharu. Medan yang diubah dengan tangan tak disentuh lagi. */
let asal = null, dibaca = null, abai = false; const usik = new Set(), MEDAN = ['tarikh', 'masa', 'hari', 'ulang'], ambil = () => Object.fromEntries(MEDAN.map((k) => [k, $(`kl-${k}`).value]));
function bacaTeks() { if (idKini) return; if (!usikJenis) pilihJenis(iniJadi($('kl-teks').value) ? 'ingat' : jenisAsal); dibaca = abai ? null : bacaTarikh($('kl-teks').value, kini()); for (const k of MEDAN) if (!usik.has(k)) $(`kl-${k}`).value = String(dibaca?.[k] || asal[k]); kal.segar(); tunjukBaca(); teksLagi(); }
function tunjukBaca() { $('kl-baca').hidden = !dibaca; if (dibaca) $('kl-bacateks').textContent = [dibaca.tarikh && tarikhTeks(dibaca.tarikh), dibaca.hari > 1 && tr('{0} hari', dibaca.hari), dibaca.masa && masaTeks(dibaca.masa), NAMAULANG[dibaca.ulang]].filter(Boolean).join(', '); }
$('kl-abai').onclick = () => { abai = true; bacaTeks(); $('kl-teks').focus(); };
for (const k of MEDAN) $(`kl-${k}`).addEventListener('change', () => usik.add(k)); $('kl-pilihtarikh').addEventListener('click', () => { if (dibaca?.tarikh ? $('kl-tarikh').value !== dibaca.tarikh : $('kl-tarikh').value !== asal.tarikh) usik.add('tarikh'); });
const simpanAtur = (x) => { try { localStorage.setItem(ATUR, JSON.stringify({ ...objek(ATUR), ...x })); } catch { /* simpanan disekat */ } dispatchEvent(new Event('setempat-ubah')); };
$('kl-borang').onsubmit = (e) => {
  e.preventDefault(); const taip = $('kl-teks').value.trim(), teks = taip && dibaca ? dibaca.teks : taip, tarikh = $('kl-tarikh').value; if (!teks) { $('kl-salah').hidden = false; $('kl-teks').focus(); return; }
  const lama = idKini ? objek(CATATAN)[idKini] : null, ulang = $('kl-ulang').value, siap = lama && lama.tarikh === tarikh && (lama.ulang || '') === ulang ? lama.siap : undefined; simpanAtur({ akhir: nilai(), ...(usikJenis && !idKini && { akhirJenis: jenisKini() }) }); keTarikh(tarikh);
  if (tulis({ [idKini || crypto.randomUUID()]: { teks, jenis: jenisKini(), label: nilai(), tarikh, hari: Number($('kl-hari').value) || 1, masa: $('kl-masa').value, ulang, ...(siap && { siap }) } })) dialog.close();
};
$('kl-padam').onclick = () => { const x = objek(CATATAN)[idKini], balik = tulis({ [idKini]: { padam: 1 } }); if (!balik) return; getar(); dialog.close(); mesej(tr('{0} dipadam.', x.teks), balik); };
let jam = 0; function mesej(teks, fn) { const b = $('kl-undur'); clearTimeout(jam); b.replaceChildren(buat('span', {}, teks), fn ? buat('button', { type: 'button', onclick: () => { b.hidden = true; fn(); } }, tr('Undur')) : ''); b.hidden = false; jam = setTimeout(() => { b.hidden = true; }, 8000); }

/* ---------- Tetapan kalendar ---------- */
$('kl-negeri').append(buat('option', { value: '' }, tr('Seluruh negara sahaja')), ...Object.entries(NEGERI).map(([k, n]) => buat('option', { value: k }, n)), buat('option', { value: '-' }, tr('Jangan tunjuk')));
$('kl-atur').onclick = () => { const s = atur(); $('kl-negeri').value = s.negeri; $('kl-video').checked = s.video; bukaBorang(dAtur); };
$('kl-negeri').onchange = () => { simpanAtur({ negeri: $('kl-negeri').value }); papar(); }; $('kl-video').onchange = () => { simpanAtur({ video: $('kl-video').checked }); papar(); }; $('kl-siapatur').onclick = () => dAtur.close(); $('kl-pilihnegeri').onclick = () => $('kl-atur').click(); dAtur.addEventListener('close', () => { if (!('negeri' in objek(ATUR))) { simpanAtur({ negeri: $('kl-negeri').value }); papar(); } });
for (const d of [dialog, dAtur]) d.addEventListener('click', (e) => { if (e.target === d) d.close(); });

$('kl-namahari').append(...ISNIN.map((n) => buat('small', {}, PENDEK[n]))); $('kl-dulu').onclick = () => pergi(-1); $('kl-depan').onclick = () => pergi(1); $('kl-bukatahun').onclick = () => { setahun = !setahun; getar(8); if (!setahun) keTarikh(pilih); paparBulan(); }; $('kl-kini').onclick = () => { setahun = false; const n = Math.sign(beza(kini(), pilih)); keTarikh(kini()); paparBulan(); ombak(n); };
leretTab($('kl-kawasan'), '.tiada', pergi);
$('kl-grid').onkeydown = (e) => { const n = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -7, ArrowDown: 7 }[e.key], t = e.target.closest('[data-t]')?.dataset.t; if (!n || !t) return; e.preventDefault(); const ke = lagi(t, n); if (ke.slice(0, 7) !== t.slice(0, 7)) { keTarikh(ke); paparBulan(); } const b = $('kl-grid').querySelector(`[data-t="${ke}"]`); b.click(); b.focus(); };
addEventListener('setempat-jadual', () => { papar(); bilKalendar(); }); document.addEventListener('visibilitychange', () => { if (!document.hidden) { papar(); bilKalendar(); } });
export function modKalendar(buka) { if (!buka) { $('kl-undur').hidden = true; for (const d of [dialog, dAtur]) if (d.open) d.close(); return; } if (!bulan) keTarikh(kini()); papar(); const t = kini(); if (objek(ATUR).lihat !== t && acara(t, t).some((x) => x.ingat)) { simpanAtur({ lihat: t }); bilKalendar(); } }
