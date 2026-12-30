// Kalendar: hari penting dan kerja perlu dibuat, bersama cuti umum dan video dari Urus Konten.
import { t as tr } from './bahasa.js';
import { $, bukaBorang, perluPetua, sudahPetua } from './util.js';
import { getar } from './sentuhan.js';
import { leretTab, tenang } from './gerakan.js';
import { hariLain, ISNIN, namaHari, pasangTarikh, PENDEK, PENUH, tempatan } from './tarikh.js';
import { cutiNegeri, NEGERI } from './cuti.js';
import { bacaTarikh } from './bacatarikh.js';
import { hantarTelefon, simpanIcs } from './kalendartelefon.js';
import { pasangBawa, sedangBawa } from './bawa.js';
import { bukaVideo, videoBertarikh } from './jadual.js';

// CATATAN (diselaraskan satu rekod demi satu rekod): id -> { teks, label, tarikh, hari, masa, ulang, siap: { tarikh mula: 1 }, m } atau { padam: 1, m }.
const CATATAN = 'setempat-kalendar', ATUR = 'setempat-kalendar-atur', LABEL = ['kerja', 'bil', 'keluarga', 'peribadi', 'cuti'], ULANG = ['', 'minggu', 'bulan', 'tahun'];
const NAMAULANG = { minggu: tr('Setiap minggu'), bulan: tr('Setiap bulan'), tahun: tr('Setiap tahun') };
const buat = (n, sifat = {}, ...anak) => { const e = Object.assign(document.createElement(n), sifat); e.append(...anak.filter((x) => x || x === 0)); return e; };
const objek = (k) => { try { const d = JSON.parse(localStorage.getItem(k)); return d && typeof d === 'object' && !Array.isArray(d) ? d : {}; } catch { return {}; } };
const seksyen = $('kalendar'), dialog = $('kl-dialog'), dAtur = $('kl-datur'), SAH = /^\d{4}-\d{2}-\d{2}$/;
const TANDA = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5.5 12.5L10 17L18.5 7.5"/></svg>', MAIN = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 6.5L17.5 12L9 17.5Z"/></svg>';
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
  const h = []; for (const [id, x] of aktif()) for (const mula of kejadian(x, a, b)) h.push({ jenis: 'k', id, siri: `${id}${mula}`, teks: x.teks, label: labelnya(x), mula, hari: x.hari || 1, masa: x.masa || '', ulang: x.ulang || '', siap: !!x.siap?.[mula] });
  const s = atur(); if (s.video) for (const v of videoBertarikh()) if (v.tarikh >= a && v.tarikh <= b) h.push({ jenis: 'v', id: v.id, siri: v.id, teks: v.tajuk, label: 'video', mula: v.tarikh, hari: 1, masa: '', ulang: '', siap: v.siap });
  if (s.negeri !== '-') for (const c of cutiNegeri(s.negeri)) if (c.tarikh <= b && lagi(c.tarikh, c.hari - 1) >= a) h.push({ jenis: 'c', id: c.tarikh, siri: c.nama, teks: c.nama, label: 'cuti', mula: c.tarikh, hari: c.hari, masa: '', ulang: '', siap: false, dijangka: c.dijangka });
  const turutan = { k: 0, v: 1, c: 2 }; return h.sort((p, q) => turutan[p.jenis] - turutan[q.jenis] || p.masa.localeCompare(q.masa) || q.hari - p.hari || (p.siri < q.siri ? -1 : 1));
}
const pada = (s, t) => s.filter((x) => x.mula <= t && lagi(x.mula, x.hari - 1) >= t);
/** Nombor pada petak skrin utama: catatan hari ini yang belum siap. */
export function bilKalendar() { const t = kini(), n = pada(acara(t, t), t).filter((x) => x.jenis === 'k' && !x.siap).length, b = $('u-bilkal'); b.hidden = !n; b.textContent = n > 9 ? '9+' : n || ''; b.setAttribute('role', 'img'); b.ariaLabel = n ? tr('{0} catatan hari ini', n) : ''; }

/* ---------- Teks ---------- */
const tarikhTeks = (t) => { const d = tarikhnya(t); return `${namaHari(d)}, ${d.getDate()} ${PENUH[d.getMonth()]}${d.getFullYear() === new Date().getFullYear() ? '' : ` ${d.getFullYear()}`}`; };
const jarak = (t) => { const n = beza(t, kini()); return n === 0 ? tr('Hari ini') : n === 1 ? tr('Esok') : n === -1 ? tr('Semalam') : n > 0 ? tr('{0} hari lagi', n) : tr('{0} hari lepas', -n); };
const masaTeks = (m) => { const [j, n] = m.split(':').map(Number); return `${j % 12 || 12}:${String(n).padStart(2, '0')} ${j < 12 ? tr('pagi') : j < 14 ? tr('tgh') : j < 19 ? tr('ptg') : tr('mlm')}`; };
const butir = (x) => (x.jenis === 'c' ? (x.dijangka ? tr('Cuti umum, tarikh dijangka') : tr('Cuti umum')) : x.jenis === 'v' ? tr('Dari Urus Konten') : [x.masa && masaTeks(x.masa), x.hari > 1 && tr('Hingga {0}', tarikhTeks(lagi(x.mula, x.hari - 1))), NAMAULANG[x.ulang]].filter(Boolean).join(', '));

/* ---------- Bulan ---------- */
let bulan = null, pilih = '', paparan = 'bulan';
function sel(t, s, i, semua) {
  const d = tarikhnya(t).getDate(), utama = s.find((x) => !x.siap) || s[0], b = buat('button', { type: 'button', className: 'kl-h' }), isi = buat('span', { className: 'kl-kotak' }, buat('b', {}, String(d)));
  if (utama) {
    isi.classList.add('w', `kl-${utama.label}`); if (s.every((x) => x.siap)) isi.classList.add('siap'); const lain = [...new Set(s.filter((x) => x !== utama && !x.siap).map((x) => x.label))].filter((l) => l !== utama.label).slice(0, 3); if (lain.length) isi.append(buat('u', {}, ...lain.map((l) => buat('i', { className: `kl-${l}` }))));
    const sama = (j) => { const q = semua[j]; if (!q) return false; const z = q.find((x) => !x.siap) || q[0]; return !!z && z.siri === utama.siri && z.siap === utama.siap; }; if (i % 7 !== 0 && sama(d - 2)) isi.classList.add('kiri'); if (i % 7 !== 6 && sama(d)) isi.classList.add('kanan');
  } else if (t < kini()) isi.classList.add('lepas');
  if (t === kini()) { b.classList.add('kini'); b.setAttribute('aria-current', 'date'); } b.append(isi); b.dataset.t = t; b.ariaPressed = String(t === pilih); b.ariaLabel = [tarikhTeks(t), ...s.map((x) => x.teks)].join(', ');
  b.onclick = () => { if (pilih === t) return; pilih = t; getar(8); for (const x of $('kl-grid').children) if (x.dataset.t) x.ariaPressed = String(x.dataset.t === t); paparHari(); }; return b;
}
function paparBulan() {
  const [th, bl] = bulan, n = new Date(th, bl + 1, 0).getDate(), awal = (new Date(th, bl, 1, 12).getDay() + 6) % 7, a = tempatan(new Date(th, bl, 1, 12)), b = tempatan(new Date(th, bl, n, 12)), semua = acara(a, b), hari = Array.from({ length: n }, (_, i) => pada(semua, lagi(a, i)));
  $('kl-nama').textContent = PENUH[bl]; $('kl-tahun').textContent = th; $('kl-pilihnegeri').hidden = 'negeri' in objek(ATUR); $('kl-kini').hidden = kini().slice(0, 7) === a.slice(0, 7);
  $('kl-grid').replaceChildren(...hari.map((s, i) => { const e = sel(lagi(a, i), s, i + awal, hari); if (!i) e.style.gridColumnStart = awal + 1; return e; })); if (!sedangBawa()) paparHari();
}
function baris(x) {
  const li = buat('li', { bawa: x.jenis === 'k' ? x : null,  className: `kl-${x.label}${x.siap ? ' siap' : ''}` }), kecil = butir(x);
  if (x.jenis === 'k') { const k = buat('button', { type: 'button', className: 'kl-tanda', innerHTML: `<span>${TANDA}</span>`, onclick: () => tanda(x) }); k.setAttribute('role', 'checkbox'); k.setAttribute('aria-checked', String(x.siap)); k.ariaLabel = x.teks; li.append(k); } else li.append(buat('span', { className: `kl-tanda ${x.jenis === 'v' ? 'video' : 'penuh'}`, innerHTML: `<span>${x.jenis === 'v' ? MAIN : ''}</span>` }));
  const isi = [buat('b', {}, x.teks), kecil && buat('small', {}, kecil)]; li.append(x.jenis === 'c' ? buat('div', { className: 'kl-isi' }, ...isi) : buat('button', { type: 'button', className: 'kl-isi', onclick: () => (x.jenis === 'v' ? bukaVideo(x.id) : sunting(x.id)) }, ...isi)); return li;
}
function paparHari() {
  const s = pada(acara(pilih, pilih), pilih); $('kl-tarikhpilih').textContent = tarikhTeks(pilih); $('kl-jarak').textContent = jarak(pilih); $('kl-senaraihari').replaceChildren(...s.sort((a, b) => a.siap - b.siap).map(baris)); $('kl-tiada').hidden = !!s.length; $('kl-petua').hidden = !(perluPetua('kal-bawa') && s.some((x) => x.jenis === 'k'));
  const d = tarikhnya(pilih); $('kl-tulis').firstChild.textContent = tr('Tulis untuk {0}', `${d.getDate()} ${PENUH[d.getMonth()]}`);
}
function tanda(x) { const d = objek(CATATAN)[x.id]; if (!d || d.padam) return; const siap = { ...d.siap }; if (x.siap) delete siap[x.mula]; else { siap[x.mula] = 1; getar(); } tulis({ [x.id]: { ...d, siap } }); }
/** Kekunci bulan baharu naik satu demi satu, bermula dari arah pergerakan. */
function ombak(n) { if (tenang()) return; for (const e of $('kl-grid').children) { if (!e.dataset.t) continue; const x = (new Date(`${e.dataset.t}T12:00`).getDay() + 6) % 7; e.animate([{ opacity: 0, translate: '0 14px' }, { opacity: 1, translate: '0 -3px', offset: 0.7 }, { opacity: 1, translate: '0 0' }], { duration: 240, delay: (n < 0 ? 6 - x : x) * 24, easing: 'cubic-bezier(.2,.8,.2,1)', fill: 'backwards' }); } }
function pergi(n) { const d = new Date(bulan[0], bulan[1] + n, 1, 12); bulan = [d.getFullYear(), d.getMonth()]; const t = tempatan(d); pilih = kini().slice(0, 7) === t.slice(0, 7) ? kini() : t; paparBulan(); ombak(n); }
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
function paparSenarai() {
  const t = kini(), hujung = lagi(t, 365), sudah = new Set(), lewat = acara(lagi(t, -30), lagi(t, -1)).filter((x) => x.jenis === 'k' && !x.siap && lagi(x.mula, x.hari - 1) < t).sort((a, b) => a.mula.localeCompare(b.mula));
  const s = acara(t, hujung).filter((x) => !x.siap).sort((a, b) => a.mula.localeCompare(b.mula)).filter((x) => { if (!x.ulang) return true; if (sudah.has(x.id)) return false; sudah.add(x.id); return true; }); // yang berulang: kejadian terdekat sahaja
  const satu = (x) => { const d = tarikhnya(x.mula), n = beza(x.mula, t), e = buat('button', { type: 'button', className: `kl-a kl-${x.label}`, onclick: () => { keTarikh(x.mula); tukar('bulan'); } }, buat('span', { className: 'kl-n' }, buat('small', {}, PENDEK[d.getDay()]), String(d.getDate())), buat('span', { className: 'kl-t' }, buat('b', {}, x.teks), butir(x) && buat('small', {}, butir(x))), buat('em', { className: n < 8 ? 'dekat' : '' }, jarak(x.mula))); return buat('li', {}, e); };
  const kumpulan = []; if (lewat.length) kumpulan.push([tr('Belum siap'), lewat]); for (const x of s) { const d = tarikhnya(x.mula < t ? t : x.mula), nama = `${PENUH[d.getMonth()]}${d.getFullYear() === new Date().getFullYear() ? '' : ` ${d.getFullYear()}`}`; if (kumpulan.at(-1)?.[0] !== nama) kumpulan.push([nama, []]); kumpulan.at(-1)[1].push(x); }
  $('kl-akan').replaceChildren(...kumpulan.flatMap(([nama, x]) => [buat('h2', {}, nama), buat('ul', {}, ...x.map(satu))])); $('kl-akantiada').hidden = !!kumpulan.length; $('kl-tulis').firstChild.textContent = tr('Tulis peringatan baharu');
}
function papar() { if (seksyen.hidden || !bulan) return; $('kl-bulan').hidden = paparan !== 'bulan'; $('kl-senarai').hidden = paparan !== 'senarai'; if (paparan === 'bulan') paparBulan(); else paparSenarai(); }
function tukar(p) { paparan = p; for (const r of document.getElementsByName('klpapar')) r.checked = r.value === p; papar(); scrollTo(0, 0); }
for (const r of document.getElementsByName('klpapar')) r.onchange = () => tukar(r.value);

/* ---------- Borang ---------- */
let idKini = ''; const nilai = () => dialog.querySelector('[name=kllabel]:checked')?.value || 'kerja', kal = pasangTarikh('kl', { titik: () => new Map() });
for (let n = 1; n <= 30; n++) $('kl-hari').append(buat('option', { value: n }, tr('{0} hari', n)));
function sunting(id = '') {
  const x = id ? objek(CATATAN)[id] : null; if (id && (!x || x.padam)) return; idKini = id; $('kl-kepala').textContent = id ? tr('Ubah catatan') : tr('Catatan baharu'); $('kl-teks').value = x?.teks || ''; $('kl-tarikh').value = x?.tarikh || (paparan === 'bulan' ? pilih : kini()); $('kl-hari').value = x?.hari || 1; $('kl-masa').value = x?.masa || ''; $('kl-ulang').value = ULANG.includes(x?.ulang) ? x.ulang : '';
  const l = x ? labelnya(x) : LABEL.includes(objek(ATUR).akhir) ? objek(ATUR).akhir : 'kerja'; for (const r of dialog.querySelectorAll('[name=kllabel]')) r.checked = r.value === l; $('kl-padam').hidden = !id; $('kl-salah').hidden = true; asal = ambil(); dibaca = null; abai = false; usik.clear(); tunjukBaca(); kal.segar(); bukaBorang(dialog); if (!id) $('kl-teks').focus();
}
$('kl-tulis').onclick = () => sunting(); $('kl-batal').onclick = () => dialog.close(); $('kl-teks').oninput = () => { $('kl-salah').hidden = true; bacaTeks(); };
/* Tarikh dan masa dibaca semasa menaip catatan baharu. Medan yang diubah dengan tangan tak disentuh lagi. */
let asal = null, dibaca = null, abai = false; const usik = new Set(), MEDAN = ['tarikh', 'masa', 'hari', 'ulang'], ambil = () => Object.fromEntries(MEDAN.map((k) => [k, $(`kl-${k}`).value]));
function bacaTeks() { if (idKini) return; dibaca = abai ? null : bacaTarikh($('kl-teks').value, kini()); for (const k of MEDAN) if (!usik.has(k)) $(`kl-${k}`).value = String(dibaca?.[k] || asal[k]); kal.segar(); tunjukBaca(); }
function tunjukBaca() { $('kl-baca').hidden = !dibaca; if (dibaca) $('kl-bacateks').textContent = [dibaca.tarikh && tarikhTeks(dibaca.tarikh), dibaca.hari > 1 && tr('{0} hari', dibaca.hari), dibaca.masa && masaTeks(dibaca.masa), NAMAULANG[dibaca.ulang]].filter(Boolean).join(', '); }
$('kl-abai').onclick = () => { abai = true; bacaTeks(); $('kl-teks').focus(); };
for (const k of MEDAN) $(`kl-${k}`).addEventListener('change', () => usik.add(k)); $('kl-pilihtarikh').addEventListener('click', () => { if (dibaca?.tarikh ? $('kl-tarikh').value !== dibaca.tarikh : $('kl-tarikh').value !== asal.tarikh) usik.add('tarikh'); });
const simpanAtur = (x) => { try { localStorage.setItem(ATUR, JSON.stringify({ ...objek(ATUR), ...x })); } catch { /* simpanan disekat */ } dispatchEvent(new Event('setempat-ubah')); };
$('kl-borang').onsubmit = (e) => {
  e.preventDefault(); const taip = $('kl-teks').value.trim(), teks = taip && dibaca ? dibaca.teks : taip, tarikh = $('kl-tarikh').value; if (!teks) { $('kl-salah').hidden = false; $('kl-teks').focus(); return; }
  const lama = idKini ? objek(CATATAN)[idKini] : null, ulang = $('kl-ulang').value, siap = lama && lama.tarikh === tarikh && (lama.ulang || '') === ulang ? lama.siap : undefined; simpanAtur({ akhir: nilai() }); keTarikh(tarikh);
  const id = idKini || crypto.randomUUID(), x = { teks, label: nilai(), tarikh, hari: Number($('kl-hari').value) || 1, masa: $('kl-masa').value, ulang, ...(siap && { siap }) };
  if (tulis({ [id]: x })) { dialog.close(); if (e.submitter?.id === 'kl-telefon') hantarTelefon(id, x); }
};
$('kl-padam').onclick = () => { const x = objek(CATATAN)[idKini], balik = tulis({ [idKini]: { padam: 1 } }); if (!balik) return; getar(); dialog.close(); mesej(tr('{0} dipadam.', x.teks), balik); };
let jam = 0; function mesej(teks, fn) { const b = $('kl-undur'); clearTimeout(jam); b.replaceChildren(buat('span', {}, teks), fn ? buat('button', { type: 'button', onclick: () => { b.hidden = true; fn(); } }, tr('Undur')) : ''); b.hidden = false; jam = setTimeout(() => { b.hidden = true; }, 8000); }

/* ---------- Tetapan kalendar ---------- */
const NOTAFAIL = tr('iPhone: buka fail itu untuk tambah. Google Calendar: import fail melalui komputer.');
$('kl-negeri').append(buat('option', { value: '' }, tr('Seluruh negara sahaja')), ...Object.entries(NEGERI).map(([k, n]) => buat('option', { value: k }, n)), buat('option', { value: '-' }, tr('Jangan tunjuk')));
$('kl-atur').onclick = () => { const s = atur(); $('kl-negeri').value = s.negeri; $('kl-video').checked = s.video; $('kl-nota').textContent = NOTAFAIL; bukaBorang(dAtur); };
$('kl-semua').onclick = () => { const t = kini(), s = aktif().filter(([, x]) => x.ulang || (!x.siap?.[x.tarikh] && lagi(x.tarikh, (x.hari || 1) - 1) >= t)); if (s.length) simpanIcs(s, 'Kalendar-Setempat.ics'); $('kl-nota').textContent = s.length ? tr('{0} catatan disimpan dalam fail.', s.length) : tr('Tiada catatan akan datang.'); };
$('kl-negeri').onchange = () => { simpanAtur({ negeri: $('kl-negeri').value }); papar(); }; $('kl-video').onchange = () => { simpanAtur({ video: $('kl-video').checked }); papar(); }; $('kl-siapatur').onclick = () => dAtur.close(); $('kl-pilihnegeri').onclick = () => $('kl-atur').click(); dAtur.addEventListener('close', () => { if (!('negeri' in objek(ATUR))) { simpanAtur({ negeri: $('kl-negeri').value }); papar(); } });
for (const d of [dialog, dAtur]) d.addEventListener('click', (e) => { if (e.target === d) d.close(); });

$('kl-namahari').append(...ISNIN.map((n) => buat('small', {}, PENDEK[n]))); $('kl-dulu').onclick = () => pergi(-1); $('kl-depan').onclick = () => pergi(1); $('kl-kini').onclick = () => { const n = Math.sign(beza(kini(), pilih)); keTarikh(kini()); paparBulan(); ombak(n); };
leretTab($('kl-kawasan'), '.tiada', pergi);
$('kl-grid').onkeydown = (e) => { const n = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -7, ArrowDown: 7 }[e.key], t = e.target.closest('[data-t]')?.dataset.t; if (!n || !t) return; e.preventDefault(); const ke = lagi(t, n); if (ke.slice(0, 7) !== t.slice(0, 7)) { keTarikh(ke); paparBulan(); } const b = $('kl-grid').querySelector(`[data-t="${ke}"]`); b.click(); b.focus(); };
addEventListener('setempat-jadual', () => { papar(); bilKalendar(); }); document.addEventListener('visibilitychange', () => { if (!document.hidden) { papar(); bilKalendar(); } });
export function modKalendar(buka) { if (!buka) { $('kl-undur').hidden = true; for (const d of [dialog, dAtur]) if (d.open) d.close(); return; } if (!bulan) keTarikh(kini()); papar(); }
