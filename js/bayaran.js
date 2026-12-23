// Paid video: bayaran daripada syarikat, dikira mengikut bulan dan tahun. Duduk dalam tab Pendapatan bersama Referral.
import { bahasa, t as tr } from './bahasa.js';
import { pasangTarikh } from './tarikh.js';
import { $, bukaBorang, RalatPengguna, rupaIkon } from './util.js';
import { adaPenghubung, gambarIkon, ikonApp, IKONSAH, maklumatVideo } from './carian.js';
import { hariLepas } from './gerak.js';
import { bacaLink, bacaRM, jubin, linkDalam, ringkas, rm, sambungLuar, segarTrend } from './trend.js';
import { susunLembut } from './gerakan.js';
import { bukaYouTube, dataVideo, kunciYouTube } from './youtube.js';

// KUNCI: 'yt:id' -> { url, tajuk, syarikat, rm, bayar: 0 | 1, tarikh (tarikh duit masuk, '' jika belum), dibuat, m }. SYARIKAT: nama kecil -> { ikon, nama?, dibuat?, m }. Ada nama: syarikat yang ditambah sendiri, dipapar walaupun tiada video.
const KUNCI = 'setempat-paid', SYARIKAT = 'setempat-syarikat', REWARD = 'setempat-reward', TREND = 'setempat-trend', VIEWS = 'setempat-trend-views', LUPUT = 90 * 864e5;
const BULAN = bahasa === 'en' ? ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'] : ['Januari', 'Februari', 'Mac', 'April', 'Mei', 'Jun', 'Julai', 'Ogos', 'September', 'Oktober', 'November', 'Disember'];
const buat = (n, sifat = {}, ...anak) => { const e = Object.assign(document.createElement(n), sifat); e.append(...anak.filter((x) => x || x === 0)); return e; };
const objek = (k) => { try { const d = JSON.parse(localStorage.getItem(k)); return d && typeof d === 'object' && !Array.isArray(d) ? d : {}; } catch { return {}; } };
const cap = (x) => Math.max(Date.now(), (x?.m || 0) + 1), video = (n) => (n === 1 ? tr('1 video') : tr('{0} video', n)), jumlah = (s) => Math.round(s.reduce((a, [, x]) => a + x.rm, 0) * 100) / 100;
const aktif = () => Object.entries(objek(KUNCI)).filter(([k, x]) => k.startsWith('yt:') && x && !x.padam && x.syarikat && x.rm >= 0).sort((a, b) => (b[1].tarikh || '').localeCompare(a[1].tarikh || '') || b[1].dibuat - a[1].dibuat);
const ikonSyarikat = (nama) => { const k = nama.toLowerCase(), s = objek(SYARIKAT)[k]; return (s && !s.padam && s.ikon) || objek(REWARD)[k]?.ikon || ''; }; // app yang sama dalam Referral berkongsi logonya
const tajuk = (x) => x.tajuk || tr('Video YouTube'), tarikhTeks = (t) => { const [y, b, h] = t.split('-').map(Number); return `${h} ${bahasa === 'en' ? BULAN[b - 1].slice(0, 3) : ['Jan', 'Feb', 'Mac', 'Apr', 'Mei', 'Jun', 'Jul', 'Ogos', 'Sep', 'Okt', 'Nov', 'Dis'][b - 1]} ${y}`; };
/** Semua syarikat: daripada paid video, kemudian yang ditambah sendiri. Kunci ialah nama dalam huruf kecil. */
function senaraiSyarikat(semua = aktif()) {
  const m = new Map(); for (const [k, x] of semua) { const n = x.syarikat.toLowerCase(), y = m.get(n) || { nama: x.syarikat, s: [], dibuat: 0 }; y.s.push([k, x]); m.set(n, y); }
  for (const [n, x] of Object.entries(objek(SYARIKAT))) if (!x.padam && x.nama && !m.has(n)) m.set(n, { nama: x.nama, s: [], dibuat: x.dibuat || 0 });
  return new Map([...m].sort(([, a], [, b]) => b.s.length - a.s.length || jumlah(b.s) - jumlah(a.s) || b.dibuat - a.dibuat || a.nama.localeCompare(b.nama)));
}
const dibuka = new Set(); // bulan lama yang dibuka pengguna, 'tahun-bulan'
let undur = () => {}, tahun = 0, bulan = 0; export const sediaBayaran = (x) => { undur = x.undur; };
function tulis(fn, kunci = KUNCI) {
  const d = objek(kunci); fn(d); for (const [k, x] of Object.entries(d)) if (x.padam && Date.now() - x.m > LUPUT) delete d[k];
  try { localStorage.setItem(kunci, JSON.stringify(d)); $('j-salah').hidden = true; } catch { $('j-salah').hidden = false; return false; }
  papar(); dispatchEvent(new Event('setempat-ubah')); return true;
}
/** Views yang diketahui sahaja dijumlahkan. null jika tiada satu pun. */
function viewsBagi(s, simpan = objek(VIEWS)) { const v = s.map(([k]) => simpan[k.slice(3)]?.v).filter((x) => typeof x === 'number'); return v.length ? v.reduce((a, x) => a + x, 0) : null; }
/** Nama syarikat tak diulang jika logonya sudah ada di sebelah. */
const butirVideo = (k, x, simpan) => { const v = viewsBagi([[k, x]], simpan), w = v === null ? '' : tr('{0} views', ringkas(v)); return w && IKONSAH.test(ikonSyarikat(x.syarikat)) ? w : [x.syarikat, w].filter(Boolean).join(', '); };

/* ---------- Segmen Paid video | Referral ---------- */
// Pendapatan sentiasa bermula dengan Referral setiap kali dibuka; pilihan tak diingat.
let segmen = 'referral'; export const mulaPendapatan = () => { segmen = 'referral'; }; addEventListener('hashchange', () => { if (!location.hash.startsWith('#jadual') && !$('jadual').hidden) mulaPendapatan(); });
for (const r of document.querySelectorAll('[name=pysegmen]')) r.onchange = () => { segmen = r.value; papar(); };
/** Butang + dalam tab Pendapatan. */
export const tambahPendapatan = (referral) => (segmen === 'paid' ? bukaPaid() : referral());

/* ---------- Paparan ---------- */
let dilukis = '';
function satuBaris([k, x], simpan) {
  const li = buat('li', {}, buat('button', { type: 'button', className: 'py-baris', onclick: () => bukaPaid(k) }, jubin(x.syarikat, ikonSyarikat(x.syarikat)), buat('span', { className: 'py-teks' }, buat('b', {}, tajuk(x)), buat('small', {}, butirVideo(k, x, simpan))), buat('strong', {}, rm(x.rm))),
    !x.bayar && buat('button', { type: 'button', className: 'pautan py-sudah', ariaLabel: `${tr('Tandakan dibayar')}: ${tajuk(x)}`, onclick: () => tandaBayar(k) }, tr('Tandakan dibayar'))); li.dataset.id = k; return li;
}
function tandaBayar(k) { const x = objek(KUNCI)[k]; if (!x || x.padam) return; tahun = 0; bulan = 0; if (tulis((d) => { d[k] = { ...x, bayar: 1, tarikh: hariLepas(0), m: cap(x) }; })) undur(tr('{0} daripada {1} diterima.', rm(x.rm), x.syarikat), () => tulis((d) => { d[k] = { ...x, m: cap(d[k]) }; })); }
export function papar() {
  if ($('j-referral').hidden) return; for (const r of document.querySelectorAll('[name=pysegmen]')) r.checked = r.value === segmen; $('py-paid').hidden = segmen !== 'paid'; $('w-semua').hidden = segmen === 'paid'; if (dialogS.open) paparSyarikat(); if (segmen !== 'paid') return;
  const semua = aktif(), simpan = objek(VIEWS), dapat = semua.filter(([, x]) => x.bayar), belum = semua.filter(([, x]) => !x.bayar).sort((a, b) => a[1].dibuat - b[1].dibuat), kini = Number(hariLepas(0).slice(0, 4)), ada = dapat.map(([, x]) => Number(x.tarikh.slice(0, 4)));
  $('py-kosong').hidden = !!semua.length; for (const k of ['py-wira', 'py-papar', 'py-youtube']) $(k).hidden = !semua.length;
  paparRakan(senaraiSyarikat(semua)); $('py-tiadarakan').hidden = !!$('py-rakan').children.length; if (!semua.length) return;
  const awal = Math.min(kini, ...ada), akhir = Math.max(kini, ...ada); tahun = Math.min(akhir, Math.max(awal, tahun || kini));
  const setahun = dapat.filter(([, x]) => x.tarikh.startsWith(`${tahun}-`)), ikutBulan = BULAN.map((_, n) => setahun.filter(([, x]) => Number(x.tarikh.slice(5, 7)) === n + 1)), rmBulan = ikutBulan.map(jumlah), besar = Math.max(...rmBulan), pilih = bulan ? ikutBulan[bulan - 1] : setahun, v = viewsBagi(pilih, simpan);
  $('py-tempoh').textContent = bulan ? `${BULAN[bulan - 1]} ${tahun}` : tr('Pendapatan {0}', tahun); $('py-jumlah').textContent = rm(jumlah(pilih)); $('py-butir').textContent = [video(pilih.length), v !== null && tr('{0} views', ringkas(v))].filter(Boolean).join(', ');
  $('py-belum').hidden = !belum.length || !!bulan; $('py-belum').textContent = tr('{0} belum dibayar', rm(jumlah(belum))); $('py-dulu').disabled = tahun <= awal; $('py-depan').disabled = tahun >= akhir;
  const fokus = document.activeElement?.closest?.('#py-bar') ? [...$('py-bar').children].indexOf(document.activeElement) : -1;
  $('py-bar').replaceChildren(...rmBulan.map((n, i) => { const b = buat('button', { type: 'button', ariaLabel: `${BULAN[i]}, ${rm(n)}`, onclick: () => { bulan = bulan === i + 1 ? 0 : i + 1; papar(); } }, n > 0 && buat('b', { ariaHidden: 'true' }, n >= 999.5 ? `${Math.round(n / 100) / 10}k` : String(Math.round(n))), buat('i'), buat('span', { ariaHidden: 'true' }, BULAN[i][0])); b.setAttribute('aria-pressed', bulan === i + 1); b.querySelector('i').style.height = `${n ? Math.max(5, n / besar * 46) : 3}px`; b.classList.toggle('ada', n > 0); return b; })); if (fokus >= 0) $('py-bar').children[fokus].focus({ preventScroll: true });
  const kumpulan = (nama, s, kanan) => buat('section', {}, buat('h2', {}, nama, buat('span', {}, kanan)), buat('ul', { className: 'py-senarai kad' }, ...s.map((x) => satuBaris(x, simpan))));
  const adaBulan = ikutBulan.map((s, i) => [s, i]).filter(([s, i]) => s.length && (!bulan || bulan === i + 1)).reverse(), terbuka = adaBulan.slice(0, 2), lama = adaBulan.slice(2); // dua bulan terkini terbuka, yang lain satu baris
  const lipat = ([s, i]) => {
    const k = `${tahun}-${i}`, buka = dibuka.has(k), b = buat('button', { type: 'button', className: 'py-bukabulan', innerHTML: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9L12 17L20 9"/></svg>', onclick: () => { if (!dibuka.delete(k)) dibuka.add(k); papar(); [...document.querySelectorAll('.py-bukabulan')].find((x) => x.dataset.k === k)?.focus({ preventScroll: true }); } }); b.dataset.k = k;
    b.prepend(buat('b', {}, BULAN[i], buat('small', {}, video(s.length))), buat('strong', {}, rm(rmBulan[i]))); b.setAttribute('aria-expanded', buka); return buat('li', {}, b, buka && buat('ul', { className: 'py-senarai' }, ...s.map((x) => satuBaris(x, simpan))));
  };
  const tanda = [tahun, bulan].join(), isi = [...(belum.length && !bulan ? [kumpulan(tr('Belum dibayar'), belum, rm(jumlah(belum)))] : []), ...terbuka.map(([s, i]) => kumpulan(BULAN[i], s, rm(rmBulan[i]))), ...(lama.length ? [buat('ul', { className: 'py-lipat kad' }, ...lama.map(lipat))] : []), ...(pilih.length ? [] : [buat('p', { className: 'malap' }, bulan ? tr('Tiada bayaran pada bulan ini.') : tr('Tiada bayaran pada tahun {0}.', tahun))])], letak = () => $('py-papar').replaceChildren(...isi); if (tanda === dilukis) susunLembut($('py-papar'), letak); else letak(); dilukis = tanda;
  $('py-youtube').hidden = !!kunciYouTube();
}
$('py-dulu').onclick = () => { tahun--; bulan = 0; papar(); }; $('py-depan').onclick = () => { tahun++; bulan = 0; papar(); }; $('py-sambung').onclick = () => bukaYouTube();

/* ---------- Logo bergerak ---------- */
// Logo bergerak ke kiri tanpa nama. Sentuhan pertama menghentikannya dan memaparkan nama; sentuhan seterusnya membuka syarikat itu. Disambung selepas 7 saat tanpa sentuhan.
const jalur = $('py-rakan'), TENANG = matchMedia('(prefers-reduced-motion: reduce)'), REHAT = 7000, LAJU = 26; let tandaRakan = '', separuh = 0, tempat = 0, lalu = 0, bingkai = 0, jamRehat = 0, rehat = false, baruHenti = false, nampak = true, putar = 0, skrolApp = -1; // skrolApp: kedudukan yang diletak oleh app sendiri
function paparRakan(senarai) {
  const tanda = JSON.stringify([...senarai].map(([n, y]) => { const i = ikonSyarikat(y.nama); return [n, y.nama, i.length, i.slice(-40)]; })); if (tanda === tandaRakan) { aturGerak(); return; } tandaRakan = tanda; rehat = false; clearTimeout(jamRehat); putar = 0;
  const satu = ([n, y]) => buat('li', {}, buat('button', { type: 'button', onclick: () => { if (baruHenti) { baruHenti = false; return; } syarikatKini = n; paparSyarikat(); bukaBorang(dialogS); } }, jubin(y.nama, ikonSyarikat(y.nama)), buat('span', {}, buat('span', {}, y.nama))));
  jalur.replaceChildren(...[...senarai].map(satu), ...[...senarai].map((x) => { const e = satu(x); e.className = 'salinan'; e.setAttribute('aria-hidden', 'true'); e.firstChild.tabIndex = -1; return e; })); tempat = 0; jalur.scrollLeft = 0; susunUrut(); aturGerak();
}
const susunUrut = () => { const n = jalur.children.length / 2; [...jalur.children].forEach((e, i) => { e.style.order = ((i % n) - putar + n) % n + (i < n ? 0 : n); }); };
/** Salinan disembunyikan bila berhenti, supaya setiap logo nampak sekali sahaja. Senarai diputar supaya logo di skrin kekal di tempatnya. */
function satuSet() {
  const n = jalur.children.length / 2, lebar = separuh / n, x = jalur.scrollLeft, j = Math.round(x / lebar); putar = (putar + j) % n; susunUrut(); jalur.classList.add('satu'); jalur.scrollLeft = Math.max(0, x - j * lebar); skrolApp = jalur.scrollLeft;
  const anjak = j * lebar - x + jalur.scrollLeft; if (Math.abs(anjak) > 1) for (const e of jalur.children) e.animate([{ translate: `${anjak}px 0` }, { translate: '0 0' }], { duration: 220, easing: 'ease-out' });
}
/** Bergerak hanya jika logo tak muat di skrin. Salinan kedua menyambung hujung ke pangkal. */
function aturGerak() {
  if (rehat) return; jalur.classList.remove('satu');
  const asal = jalur.children.length / 2, s = jalur.children[asal]; if (!s || !jalur.offsetParent) { henti(); return; } jalur.classList.remove('muat'); separuh = s.offsetLeft - jalur.children[0].offsetLeft;
  const perlu = separuh > jalur.clientWidth - 30 && !TENANG.matches; jalur.classList.toggle('muat', !perlu); if (!perlu) { henti(); jalur.classList.remove('gerak'); return; } if (!rehat) mula();
}
function henti() { cancelAnimationFrame(bingkai); bingkai = 0; }
function mula() { jalur.classList.add('gerak'); if (bingkai || !nampak || document.hidden) return; tempat = jalur.scrollLeft; lalu = performance.now(); bingkai = requestAnimationFrame(langkah); }
function langkah(t) {
  if (!jalur.offsetParent) { bingkai = 0; return; } if (!dialog.open && !dialogS.open) { tempat += Math.min(64, Math.max(0, t - lalu)) / 1000 * LAJU; if (tempat >= separuh) tempat -= separuh; jalur.scrollLeft = tempat; } lalu = t; bingkai = requestAnimationFrame(langkah);
}
function tungguSambung() { clearTimeout(jamRehat); jamRehat = setTimeout(() => { if (dialog.open || dialogS.open || jalur.matches(':focus-within:has(:focus-visible)')) { tungguSambung(); return; } rehat = false; aturGerak(); }, REHAT); }
function rehatkan() { if (jalur.classList.contains('muat')) return false; const tadi = jalur.classList.contains('gerak'); rehat = true; henti(); if (tadi) satuSet(); jalur.classList.remove('gerak'); tungguSambung(); return tadi; }
jalur.addEventListener('pointerdown', () => { baruHenti = rehatkan(); }); for (const n of ['pointerup', 'pointercancel', 'touchend']) jalur.addEventListener(n, () => { if (rehat) tungguSambung(); setTimeout(() => { baruHenti = false; }, 400); }, { passive: true }); // klik daripada sentuhan yang sama tiba sebelum ini
jalur.addEventListener('scroll', () => { if (rehat && Math.abs(jalur.scrollLeft - skrolApp) > 1) { skrolApp = -1; baruHenti = false; tungguSambung(); } }, { passive: true }); jalur.addEventListener('focusin', (e) => { if (e.target.matches(':focus-visible')) rehatkan(); });
jalur.addEventListener('click', () => { baruHenti = false; });
new IntersectionObserver(([x]) => { nampak = x.isIntersecting; if (!nampak) henti(); else if (!rehat && jalur.children.length) aturGerak(); }).observe(jalur);
document.addEventListener('visibilitychange', () => { if (document.hidden) henti(); else if (!rehat) aturGerak(); }); TENANG.addEventListener('change', aturGerak); addEventListener('resize', aturGerak);

/* ---------- Satu syarikat ---------- */
const dialogS = $('py-dialogsyarikat'); let syarikatKini = '';
function paparSyarikat() {
  const y = senaraiSyarikat().get(syarikatKini), simpan = objek(VIEWS); if (!y) { if (dialogS.open) dialogS.close(); return; } const { s } = y;
  const dapat = s.filter(([, x]) => x.bayar), belum = s.filter(([, x]) => !x.bayar), v = viewsBagi(s, simpan), { nama } = y, angka = (l, n) => buat('div', {}, buat('small', {}, l), buat('b', {}, n));
  $('py-logosyarikat').replaceChildren(jubin(nama, ikonSyarikat(nama))); $('py-namasyarikat').textContent = nama; $('py-buangsyarikat').hidden = !!s.length; $('py-angka').hidden = !s.length; $('py-tiadavideo').hidden = !!s.length; $('py-angka').replaceChildren(angka(tr('Diterima'), rm(jumlah(dapat))), angka(tr('Video'), String(s.length)), angka(tr('Views'), v === null ? '–' : ringkas(v)));
  $('py-belumsyarikat').hidden = !belum.length; $('py-belumsyarikat').textContent = tr('{0} belum dibayar', rm(jumlah(belum)));
  $('py-videosyarikat').replaceChildren(...[...belum, ...dapat].map(([k, x]) => { const w = viewsBagi([[k, x]], simpan); return buat('li', {}, buat('button', { type: 'button', className: 'py-baris', onclick: () => { dialogS.close(); bukaPaid(k); } }, buat('span', { className: 'py-teks' }, buat('b', {}, tajuk(x)), buat('small', {}, [x.bayar ? tarikhTeks(x.tarikh) : tr('Belum dibayar'), w !== null && tr('{0} views', ringkas(w))].filter(Boolean).join(', '))), buat('strong', {}, rm(x.rm)))); }));
}
$('py-tambahsyarikat').onclick = () => bukaSyarikat('');
$('py-ubahsyarikat').onclick = () => { dialogS.close(); bukaSyarikat(syarikatKini); };
$('py-buangsyarikat').onclick = () => { const k = syarikatKini, x = objek(SYARIKAT)[k]; dialogS.close(); if (!x || x.padam) return; tulis((d) => { d[k] = { padam: 1, m: cap(x) }; }, SYARIKAT); undur(tr('{0} dibuang.', x.nama), () => tulis((d) => { d[k] = { ...x, m: cap(d[k]) }; }, SYARIKAT)); };
$('py-tutupsyarikat').onclick = () => dialogS.close(); dialogS.onclick = (e) => { if (e.target === dialogS) dialogS.close(); };

/* ---------- Borang ---------- */
const dialog = $('py-dialog'), ralat = (t) => { $('py-salah').textContent = t; $('py-salah').hidden = !t; }; let kini = null, ikon = '', noCari = 0, noTajuk = 0, linkTajuk = '';
const statusLogo = (t) => { $('py-statuslogo').textContent = t; $('py-statuslogo').hidden = !t; }, sudahBayar = () => document.querySelector('[name=pybayar]:checked').value === '1';
const kalP = pasangTarikh('py', { ubah: () => ralat('') });
function segarBorang() { $('py-kotaktarikh').hidden = !sudahBayar(); if (!sudahBayar()) kalP.tutup(); $('py-logo').replaceChildren(jubin($('py-syarikat').value.trim() || '?', ikon)); $('py-buanglogo').hidden = !IKONSAH.test(ikon); for (const b of $('py-hasillogo').children) b.setAttribute('aria-pressed', b.ikon === ikon); }
/** Syarikat yang pernah dimasukkan, kemudian app dalam Referral. */
function cip() {
  const v = $('py-syarikat').value.trim().toLowerCase(), ada = new Set(), s = [...[...senaraiSyarikat().values()].map((x) => x.nama), ...Object.values(objek(REWARD)).filter((x) => !x.padam && x.app).map((x) => x.app)].filter((x) => !ada.has(x.toLowerCase()) && ada.add(x.toLowerCase())).slice(0, 10); $('py-cip').hidden = !s.length || modSyarikat !== null;
  $('py-cip').replaceChildren(...s.map((x) => { const b = buat('button', { type: 'button', onclick: () => { $('py-syarikat').value = x; tukarNama(); } }, x); b.setAttribute('aria-pressed', x.toLowerCase() === v); return b; }));
}
let ikonAuto = '', modSyarikat = null; // null: paid video. '' atau kunci: tambah atau ubah syarikat sahaja
function tukarNama() { const s = ikonSyarikat($('py-syarikat').value.trim()); if (!ikon || ikon === ikonAuto) ikon = ikonAuto = IKONSAH.test(s) ? s : ''; ralat(''); cip(); segarBorang(); }
/** Borang yang sama, dengan nama dan logo sahaja. */
function bukaSyarikat(k) {
  const y = k && senaraiSyarikat().get(k); if (k && !y) return; bukaPaid(null, k, y?.nama || '');
}
export function bukaPaid(id, syarikat = null, namaAsal = '') {
  modSyarikat = syarikat; const hanya = syarikat !== null;
  const x = id ? objek(KUNCI)[id] : null; if (id && (!x || x.padam)) return; kini = id || null; noCari++; noTajuk++; linkTajuk = ''; ralat(''); statusLogo('');
  $('py-kepala').textContent = hanya ? (syarikat ? tr('Ubah syarikat') : tr('Tambah syarikat')) : id ? tr('Ubah paid video') : tr('Tambah paid video'); $('py-status').hidden = $('py-dua').hidden = hanya; $('py-kotaklink').hidden = !!id || hanya; $('py-ubah').hidden = !id; $('py-buka').href = x?.url || '#'; $('py-link').value = ''; $('py-tajuk').value = x?.tajuk || ''; $('py-kotaktajuk').hidden = !id; $('py-baca').hidden = true;
  $('py-syarikat').value = x?.syarikat || namaAsal; $('py-rm').value = x ? String(x.rm) : ''; $('py-tarikh').value = x?.tarikh || hariLepas(0); $('py-tarikh').max = hariLepas(0); kalP.segar(); for (const r of document.querySelectorAll('[name=pybayar]')) r.checked = r.value === (x && !x.bayar ? '0' : '1');
  const s = x || namaAsal ? ikonSyarikat(x?.syarikat || namaAsal) : ''; ikon = ikonAuto = IKONSAH.test(s) ? s : ''; $('py-hasillogo').replaceChildren(); clearTimeout(tundaLogo); $('py-linklogo').value = linkLogo = ''; tamatCari(); cip(); segarBorang(); bukaBorang(dialog);
}
/** Tajuk dibaca daripada YouTube, atau melalui Cloudflare. Kalau dua-dua tak boleh, pengguna menulisnya. */
async function bacaTajuk() {
  const l = bacaLink($('py-link').value.trim()), p = $('py-baca'); if (!l) { noTajuk++; linkTajuk = ''; p.hidden = $('py-kotaktajuk').hidden = true; $('py-tajuk').value = ''; return; } if (linkTajuk === l.kunci) return; linkTajuk = l.kunci; const no = ++noTajuk; let t = objek(TREND)[l.kunci]?.tajuk || '';
  $('py-tajuk').value = ''; $('py-kotaktajuk').hidden = true; p.hidden = false; p.textContent = tr('Membaca tajuk');
  if (!t && navigator.onLine) try { t = kunciYouTube() ? (await dataVideo([l.kunci.slice(3)])).get(l.kunci.slice(3))?.tajuk || '' : ''; if (!t && adaPenghubung()) t = String((await maklumatVideo([l.url]))[0]?.tajuk || ''); } catch (e) { if (!(e instanceof RalatPengguna)) console.warn('tajuk', e); }
  if (no !== noTajuk) return; $('py-tajuk').value = t.slice(0, 150); p.textContent = t || tr('Tajuk tak dapat dibaca. Tulis sendiri.'); $('py-kotaktajuk').hidden = !!t;
}
$('py-link').oninput = () => { ralat(''); bacaTajuk(); }; $('py-syarikat').oninput = tukarNama; $('py-rm').oninput = $('py-tajuk').oninput = () => ralat(''); for (const r of document.querySelectorAll('[name=pybayar]')) r.onchange = segarBorang; $('py-batal').onclick = () => dialog.close();

/* Logo: daripada link (gambar, kedai app atau website), dicari dengan nama, atau dimuat naik */
const tamatCari = () => { $('py-carilogo').disabled = false; rupaIkon($('py-carilogo'), tr('Cari logo')); };
/** 128 piksel segi empat sama. Logo yang lebar dimuatkan seluruhnya atas latar putih, tak dipotong. */
async function kecilLogo(src, kecil = 0) {
  const i = new Image(); i.src = src; await i.decode(); const n = 128, w = i.naturalWidth || n, h = i.naturalHeight || n; if (Math.min(w, h) < kecil) throw new Error('gambar terlalu kecil'); const lebar = Math.max(w, h) / Math.min(w, h) > 1.15, s = (lebar ? n * 0.88 : n) / Math.max(w, h), k = buat('canvas', { width: n, height: n }), c = k.getContext('2d');
  if (lebar) { c.fillStyle = '#fff'; c.fillRect(0, 0, n, n); } c.imageSmoothingQuality = 'high'; c.drawImage(i, (n - w * s) / 2, (n - h * s) / 2, w * s, h * s); return k.toDataURL('image/webp', 0.9);
}
const logoDaripada = async (url, kecil) => { const u = URL.createObjectURL(await gambarIkon(url)); try { return await kecilLogo(u, kecil); } finally { URL.revokeObjectURL(u); } };
async function cariLogo(link) {
  const nama = link ? '' : $('py-syarikat').value.trim(), kotak = $('py-hasillogo'); if (!link && !nama) { statusLogo(tr('Tulis nama syarikat dahulu.')); $('py-syarikat').focus(); return; } if (!adaPenghubung()) { statusLogo(tr('Sambungkan Cloudflare dalam Tetapan dahulu, atau muat naik logo sendiri.')); return; }
  const no = ++noCari, ada = new Set(); $('py-carilogo').disabled = true; rupaIkon($('py-carilogo'), tr('Cari logo'), tr('Mencari logo')); statusLogo(''); kotak.replaceChildren(); let gagal = false;
  const satu = async (x, kecil) => {
    let i; try { i = await logoDaripada(x.url, kecil); } catch (e) { console.warn('gambar logo', e); return; } if (no !== noCari || ada.has(i)) return; const b = buat('button', { type: 'button', onclick: () => { ikon = i; segarBorang(); } }, buat('img', { src: i, alt: '' }), buat('span', {}, x.nama)); b.ikon = i; kotak.append(b);
    if (link && !ada.size) ikon = i; ada.add(i); segarBorang(); // link menunjuk kepada satu syarikat, jadi logonya terus dipakai
  };
  if (link) {
    const u = new URL(link), hos = u.hostname.replace(/^www\./, ''), kedai = /^(play\.google\.com|(apps|itunes)\.apple\.com)$/.test(u.hostname); if (!kedai) await satu({ nama: hos, url: link }); // link gambar terus
    if (!ada.size && no === noCari) { try { for (const x of (await ikonApp({ link })).ikon) await satu(x, kedai ? 0 : 48); } catch (e) { console.warn('logo', e); gagal = true; } }
    if (!ada.size && !kedai && no === noCari) await satu({ nama: hos, url: `https://www.google.com/s2/favicons?domain=${encodeURIComponent(u.hostname)}&sz=128` }, 48); // website tanpa ikon besar
  } else try { await Promise.all((await ikonApp({ nama })).ikon.map((x) => satu(x))); } catch (e) { console.warn('logo', e); gagal = true; }
  if (no !== noCari) return; if (link && ada.size === 1) kotak.replaceChildren(); tamatCari(); statusLogo(ada.size ? (link ? tr('Logo diambil daripada link.') : tr('Tekan logo yang betul.')) : link ? tr('Tiada logo dijumpai pada link ini. Cuba link gambar, atau muat naik sendiri.') : gagal ? tr('Logo tak dapat dicari sekarang. Cuba lagi, atau muat naik sendiri.') : tr('Tiada logo dijumpai. Tampal link website mereka, atau muat naik sendiri.'));
}
$('py-carilogo').onclick = () => cariLogo('');
let tundaLogo = 0, linkLogo = ''; $('py-linklogo').oninput = () => { clearTimeout(tundaLogo); const l = linkDalam($('py-linklogo').value); if (!l) { linkLogo = ''; statusLogo(''); return; } if (l !== linkLogo) tundaLogo = setTimeout(() => { linkLogo = l; cariLogo(l); }, 500); }; // tunggu pengguna siap menaip
$('py-muatlogo').onclick = () => $('py-faillogo').click(); $('py-buanglogo').onclick = () => { ikon = 'tiada'; noCari++; tamatCari(); segarBorang(); $('py-carilogo').focus(); };
$('py-faillogo').onchange = async (e) => { const f = e.target.files[0]; e.target.value = ''; if (!f) return; const no = ++noCari, u = URL.createObjectURL(f); tamatCari(); try { const i = await kecilLogo(u); if (no === noCari) { ikon = i; statusLogo(''); segarBorang(); } } catch (x) { console.warn(x); statusLogo(tr('Gambar ini tak dapat dibuka. Cuba JPG, PNG atau WebP.')); } URL.revokeObjectURL(u); };

/** Simpan syarikat tanpa video. Menukar nama turut menukar nama pada semua videonya. */
function simpanSyarikat() {
  const nama = $('py-syarikat').value.trim().replace(/\s+/g, ' '), k = nama.toLowerCase(), lama = modSyarikat, semua = senaraiSyarikat(), henti = (t) => { ralat(t); $('py-syarikat').focus(); }; if (!nama) { henti(tr('Tulis nama syarikat dahulu.')); return; } if (k !== lama && semua.has(k)) { henti(tr('Syarikat ini sudah ada.')); return; }
  const d0 = objek(SYARIKAT)[lama], asal = lama && d0 && !d0.padam ? d0 : {}, sendiri = !lama || !semua.get(lama)?.s.length || asal.nama;
  if (!tulis((d) => { if (lama && lama !== k && d[lama]) d[lama] = { padam: 1, m: cap(d[lama]) }; d[k] = { ikon: ikon || '', ...(sendiri && { nama, dibuat: asal.dibuat || Date.now() }), m: cap(d[k]) }; }, SYARIKAT)) return;
  if (lama) tulis((d) => { for (const [i, x] of Object.entries(d)) if (!x.padam && x.syarikat?.toLowerCase() === lama && x.syarikat !== nama) d[i] = { ...x, syarikat: nama, m: cap(x) }; }); dialog.close();
}
$('py-borang').onsubmit = (e) => {
  e.preventDefault(); if (modSyarikat !== null) { simpanSyarikat(); return; } const l = kini ? { kunci: kini, url: objek(KUNCI)[kini]?.url } : bacaLink($('py-link').value.trim()), d0 = objek(KUNCI), n = bacaRM($('py-rm').value), bayar = sudahBayar() ? 1 : 0, tarikh = bayar ? $('py-tarikh').value : '', tulisan = $('py-syarikat').value.trim().replace(/\s+/g, ' '), sedia = aktif().find(([k, x]) => k !== kini && x.syarikat.toLowerCase() === tulisan.toLowerCase())?.[1].syarikat || objek(SYARIKAT)[tulisan.toLowerCase()]?.nama, syarikat = sedia || tulisan;
  const henti = (t, k) => { ralat(t); $(k).focus(); };
  if (!l) { henti($('py-link').value.trim() ? tr('Link ini tak dikenali. Guna link video YouTube.') : tr('Tampal link video dahulu.'), 'py-link'); return; } if (!kini && d0[l.kunci] && !d0[l.kunci].padam) { henti(tr('Video ini sudah ada dalam senarai.'), 'py-link'); return; }
  if (!syarikat) { henti(tr('Tulis nama syarikat dahulu.'), 'py-syarikat'); return; } if (!n) { henti(tr('Tulis jumlah dalam nombor, contohnya 1200 atau 1200.50.'), 'py-rm'); return; } if (bayar && (!/^\d{4}-\d\d-\d\d$/.test(tarikh) || tarikh > hariLepas(0))) { henti(tr('Pilih tarikh duit masuk, tak boleh selepas hari ini.'), 'py-bukatarikh'); return; }
  const k = syarikat.toLowerCase(), asal = kini ? d0[kini] : null; if (ikon !== ikonSyarikat(syarikat) && (ikon || objek(SYARIKAT)[k]) && !tulis((d) => { d[k] = { ...(d[k]?.padam ? {} : d[k]), ikon: ikon || 'tiada', m: cap(d[k]) }; }, SYARIKAT)) return;
  if (bayar) { tahun = Number(tarikh.slice(0, 4)); bulan = 0; } if (!tulis((d) => { d[l.kunci] = { url: l.url, tajuk: $('py-tajuk').value.trim(), syarikat, rm: n, bayar, tarikh, dibuat: asal?.dibuat || Date.now(), m: cap(d[l.kunci]) }; })) return; dialog.close(); if (!asal) segarTrend();
};
$('py-padam').onclick = () => { const id = kini, x = objek(KUNCI)[id]; dialog.close(); if (!x || x.padam) return; tulis((d) => { d[id] = { padam: 1, m: cap(x) }; }); undur(tr('{0} dipadam.', tajuk(x)), () => tulis((d) => { d[id] = { ...x, m: cap(d[id]) }; })); };
export const tutupBayaran = () => { for (const d of [dialog, dialogS]) if (d.open) d.close(); };
// Views video berbayar diambil sekali dengan Trend, dan tajuk yang belum ada diisi.
sambungLuar({ papar, id: () => aktif().map(([k]) => k.slice(3)), siap: (m) => { const perlu = aktif().filter(([k, x]) => !x.tajuk && m.get(k.slice(3))?.tajuk); if (perlu.length) tulis((d) => { for (const [k] of perlu) if (d[k] && !d[k].padam) d[k] = { ...d[k], tajuk: m.get(k.slice(3)).tajuk.slice(0, 150), m: cap(d[k]) }; }); } });
addEventListener('storage', (e) => { if ([KUNCI, SYARIKAT].includes(e.key)) papar(); });
