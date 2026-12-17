// Paid video: bayaran daripada syarikat, dikira mengikut bulan dan tahun. Duduk dalam tab Pendapatan bersama Referral.
import { bahasa, t as tr } from './bahasa.js';
import { $, bukaBorang, RalatPengguna } from './util.js';
import { adaPenghubung, gambarIkon, ikonApp, IKONSAH, maklumatVideo } from './carian.js';
import { hariLepas } from './gerak.js';
import { bacaLink, bacaRM, jubin, linkDalam, ringkas, rm, sambungLuar, segarTrend } from './trend.js';
import { bukaYouTube, dataVideo, kunciYouTube } from './youtube.js';

// KUNCI: 'yt:id' -> { url, tajuk, syarikat, rm, bayar: 0 | 1, tarikh (tarikh duit masuk, '' jika belum), dibuat, m }. SYARIKAT: nama kecil -> { ikon, m }.
const KUNCI = 'setempat-paid', SYARIKAT = 'setempat-syarikat', REWARD = 'setempat-reward', TREND = 'setempat-trend', VIEWS = 'setempat-trend-views', SEGMEN = 'setempat-pendapatan-paparan', LUPUT = 90 * 864e5;
const BULAN = bahasa === 'en' ? ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'] : ['Januari', 'Februari', 'Mac', 'April', 'Mei', 'Jun', 'Julai', 'Ogos', 'September', 'Oktober', 'November', 'Disember'];
const buat = (n, sifat = {}, ...anak) => { const e = Object.assign(document.createElement(n), sifat); e.append(...anak.filter((x) => x || x === 0)); return e; };
const objek = (k) => { try { const d = JSON.parse(localStorage.getItem(k)); return d && typeof d === 'object' && !Array.isArray(d) ? d : {}; } catch { return {}; } };
const cap = (x) => Math.max(Date.now(), (x?.m || 0) + 1), video = (n) => (n === 1 ? tr('1 video') : tr('{0} video', n)), jumlah = (s) => Math.round(s.reduce((a, [, x]) => a + x.rm, 0) * 100) / 100;
const aktif = () => Object.entries(objek(KUNCI)).filter(([k, x]) => k.startsWith('yt:') && x && !x.padam && x.syarikat && x.rm >= 0).sort((a, b) => (b[1].tarikh || '').localeCompare(a[1].tarikh || '') || b[1].dibuat - a[1].dibuat);
const ikonSyarikat = (nama) => { const k = nama.toLowerCase(), s = objek(SYARIKAT)[k]; return s && !s.padam ? s.ikon : objek(REWARD)[k]?.ikon || ''; }; // app yang sama dalam Referral berkongsi logonya
const tajuk = (x) => x.tajuk || tr('Video YouTube'), tarikhTeks = (t) => { const [y, b, h] = t.split('-').map(Number); return `${h} ${bahasa === 'en' ? BULAN[b - 1].slice(0, 3) : ['Jan', 'Feb', 'Mac', 'Apr', 'Mei', 'Jun', 'Jul', 'Ogos', 'Sep', 'Okt', 'Nov', 'Dis'][b - 1]} ${y}`; };
let undur = () => {}, tahun = 0, bulan = 0; export const sediaBayaran = (x) => { undur = x.undur; };
function tulis(fn, kunci = KUNCI) {
  const d = objek(kunci); fn(d); for (const [k, x] of Object.entries(d)) if (x.padam && Date.now() - x.m > LUPUT) delete d[k];
  try { localStorage.setItem(kunci, JSON.stringify(d)); $('j-salah').hidden = true; } catch { $('j-salah').hidden = false; return false; }
  papar(); dispatchEvent(new Event('setempat-ubah')); return true;
}
/** Views yang diketahui sahaja dijumlahkan. null jika tiada satu pun. */
function viewsBagi(s, simpan = objek(VIEWS)) { const v = s.map(([k]) => simpan[k.slice(3)]?.v).filter((x) => typeof x === 'number'); return v.length ? v.reduce((a, x) => a + x, 0) : null; }
const butirVideo = (k, x, simpan) => { const v = viewsBagi([[k, x]], simpan); return v === null ? x.syarikat : `${x.syarikat}, ${tr('{0} views', ringkas(v))}`; };

/* ---------- Segmen Paid video | Referral ---------- */
let segmen = 'paid'; try { if (localStorage.getItem(SEGMEN) === 'referral') segmen = 'referral'; } catch { /* simpanan disekat */ }
for (const r of document.querySelectorAll('[name=pysegmen]')) r.onchange = () => { segmen = r.value; try { localStorage.setItem(SEGMEN, segmen); } catch { /* simpanan disekat */ } papar(); };
/** Butang + dalam tab Pendapatan. */
export const tambahPendapatan = (referral) => (segmen === 'paid' ? bukaPaid() : referral());

/* ---------- Paparan ---------- */
function satuBaris([k, x], simpan) {
  return buat('li', {}, buat('button', { type: 'button', className: 'py-baris', onclick: () => bukaPaid(k) }, jubin(x.syarikat, ikonSyarikat(x.syarikat)), buat('span', { className: 'py-teks' }, buat('b', {}, tajuk(x)), buat('small', {}, butirVideo(k, x, simpan))), buat('strong', {}, rm(x.rm))),
    !x.bayar && buat('button', { type: 'button', className: 'pautan py-sudah', ariaLabel: `${tr('Tandakan dibayar')}: ${tajuk(x)}`, onclick: () => tandaBayar(k) }, tr('Tandakan dibayar')));
}
function tandaBayar(k) { const x = objek(KUNCI)[k]; if (!x || x.padam) return; tahun = 0; bulan = 0; if (tulis((d) => { d[k] = { ...x, bayar: 1, tarikh: hariLepas(0), m: cap(x) }; })) undur(tr('{0} daripada {1} diterima.', rm(x.rm), x.syarikat), () => tulis((d) => { d[k] = { ...x, m: cap(d[k]) }; })); }
export function papar() {
  if ($('j-referral').hidden) return; for (const r of document.querySelectorAll('[name=pysegmen]')) r.checked = r.value === segmen; $('py-paid').hidden = segmen !== 'paid'; $('w-semua').hidden = segmen === 'paid'; if (dialogS.open) paparSyarikat(); if (segmen !== 'paid') return;
  const semua = aktif(), simpan = objek(VIEWS), dapat = semua.filter(([, x]) => x.bayar), belum = semua.filter(([, x]) => !x.bayar).sort((a, b) => a[1].dibuat - b[1].dibuat), kini = Number(hariLepas(0).slice(0, 4)), ada = dapat.map(([, x]) => Number(x.tarikh.slice(0, 4)));
  $('py-kosong').hidden = !!semua.length; $('py-ada').hidden = !semua.length; if (!semua.length) return;
  const awal = Math.min(kini, ...ada), akhir = Math.max(kini, ...ada); tahun = Math.min(akhir, Math.max(awal, tahun || kini));
  const setahun = dapat.filter(([, x]) => x.tarikh.startsWith(`${tahun}-`)), ikutBulan = BULAN.map((_, n) => setahun.filter(([, x]) => Number(x.tarikh.slice(5, 7)) === n + 1)), rmBulan = ikutBulan.map(jumlah), besar = Math.max(...rmBulan), pilih = bulan ? ikutBulan[bulan - 1] : setahun, v = viewsBagi(pilih, simpan);
  $('py-tempoh').textContent = bulan ? `${BULAN[bulan - 1]} ${tahun}` : tr('Pendapatan {0}', tahun); $('py-jumlah').textContent = rm(jumlah(pilih)); $('py-butir').textContent = [video(pilih.length), v !== null && tr('{0} views', ringkas(v))].filter(Boolean).join(', ');
  $('py-belum').hidden = !belum.length || !!bulan; $('py-belum').textContent = tr('{0} belum dibayar', rm(jumlah(belum))); $('py-dulu').disabled = tahun <= awal; $('py-depan').disabled = tahun >= akhir;
  const fokus = document.activeElement?.closest?.('#py-bar') ? [...$('py-bar').children].indexOf(document.activeElement) : -1;
  $('py-bar').replaceChildren(...rmBulan.map((n, i) => { const b = buat('button', { type: 'button', ariaLabel: `${BULAN[i]}, ${rm(n)}`, onclick: () => { bulan = bulan === i + 1 ? 0 : i + 1; papar(); } }, buat('i'), buat('span', { ariaHidden: 'true' }, BULAN[i][0])); b.setAttribute('aria-pressed', bulan === i + 1); b.firstChild.style.height = `${n ? Math.max(5, n / besar * 66) : 3}px`; b.classList.toggle('ada', n > 0); return b; })); if (fokus >= 0) $('py-bar').children[fokus].focus({ preventScroll: true });
  const rakan = new Map(); for (const [k, x] of semua) { const n = x.syarikat.toLowerCase(), y = rakan.get(n) || { nama: x.syarikat, s: [] }; y.s.push([k, x]); rakan.set(n, y); }
  $('py-rakan').replaceChildren(...[...rakan.values()].sort((a, b) => b.s.length - a.s.length || jumlah(b.s) - jumlah(a.s) || a.nama.localeCompare(b.nama)).map((y) => buat('li', {}, buat('button', { type: 'button', onclick: () => { syarikatKini = y.nama.toLowerCase(); paparSyarikat(); bukaBorang(dialogS); } }, jubin(y.nama, ikonSyarikat(y.nama)), buat('span', {}, y.nama)))));
  const kumpulan = (nama, s, kanan) => buat('section', {}, buat('h2', {}, nama, buat('span', {}, kanan)), buat('ul', { className: 'py-senarai' }, ...s.map((x) => satuBaris(x, simpan))));
  $('py-papar').replaceChildren(...(belum.length && !bulan ? [kumpulan(tr('Belum dibayar'), belum, rm(jumlah(belum)))] : []), ...ikutBulan.map((s, i) => [s, i]).filter(([s, i]) => s.length && (!bulan || bulan === i + 1)).reverse().map(([s, i]) => kumpulan(BULAN[i], s, rm(rmBulan[i]))), ...(pilih.length ? [] : [buat('p', { className: 'malap' }, bulan ? tr('Tiada bayaran pada bulan ini.') : tr('Tiada bayaran pada tahun {0}.', tahun))]));
  $('py-youtube').hidden = !!kunciYouTube();
}
$('py-dulu').onclick = () => { tahun--; bulan = 0; papar(); }; $('py-depan').onclick = () => { tahun++; bulan = 0; papar(); }; $('py-sambung').onclick = () => bukaYouTube();

/* ---------- Satu syarikat ---------- */
const dialogS = $('py-dialogsyarikat'); let syarikatKini = '';
function paparSyarikat() {
  const s = aktif().filter(([, x]) => x.syarikat.toLowerCase() === syarikatKini), simpan = objek(VIEWS); if (!s.length) { if (dialogS.open) dialogS.close(); return; }
  const dapat = s.filter(([, x]) => x.bayar), belum = s.filter(([, x]) => !x.bayar), v = viewsBagi(s, simpan), nama = s[0][1].syarikat, angka = (l, n) => buat('div', {}, buat('small', {}, l), buat('b', {}, n));
  $('py-logosyarikat').replaceChildren(jubin(nama, ikonSyarikat(nama))); $('py-namasyarikat').textContent = nama; $('py-angka').replaceChildren(angka(tr('Diterima'), rm(jumlah(dapat))), angka(tr('Video'), String(s.length)), angka(tr('Views'), v === null ? '–' : ringkas(v)));
  $('py-belumsyarikat').hidden = !belum.length; $('py-belumsyarikat').textContent = tr('{0} belum dibayar', rm(jumlah(belum)));
  $('py-videosyarikat').replaceChildren(...[...belum, ...dapat].map(([k, x]) => { const w = viewsBagi([[k, x]], simpan); return buat('li', {}, buat('button', { type: 'button', className: 'py-baris', onclick: () => { dialogS.close(); bukaPaid(k); } }, buat('span', { className: 'py-teks' }, buat('b', {}, tajuk(x)), buat('small', {}, [x.bayar ? tarikhTeks(x.tarikh) : tr('Belum dibayar'), w !== null && tr('{0} views', ringkas(w))].filter(Boolean).join(', '))), buat('strong', {}, rm(x.rm)))); }));
}
$('py-tutupsyarikat').onclick = () => dialogS.close(); dialogS.onclick = (e) => { if (e.target === dialogS) dialogS.close(); };

/* ---------- Borang ---------- */
const dialog = $('py-dialog'), ralat = (t) => { $('py-salah').textContent = t; $('py-salah').hidden = !t; }; let kini = null, ikon = '', noCari = 0, noTajuk = 0, linkTajuk = '';
const statusLogo = (t) => { $('py-statuslogo').textContent = t; $('py-statuslogo').hidden = !t; }, sudahBayar = () => document.querySelector('[name=pybayar]:checked').value === '1';
function segarBorang() { $('py-kotaktarikh').hidden = !sudahBayar(); $('py-logo').replaceChildren(jubin($('py-syarikat').value.trim() || '?', ikon)); $('py-buanglogo').hidden = !IKONSAH.test(ikon); for (const b of $('py-hasillogo').children) b.setAttribute('aria-pressed', b.ikon === ikon); }
/** Syarikat yang pernah dimasukkan, kemudian app dalam Referral. */
function cip() {
  const v = $('py-syarikat').value.trim().toLowerCase(), ada = new Set(), s = [...aktif().map(([, x]) => x.syarikat), ...Object.values(objek(REWARD)).filter((x) => !x.padam && x.app).map((x) => x.app)].filter((x) => !ada.has(x.toLowerCase()) && ada.add(x.toLowerCase())).slice(0, 10); $('py-cip').hidden = !s.length;
  $('py-cip').replaceChildren(...s.map((x) => { const b = buat('button', { type: 'button', onclick: () => { $('py-syarikat').value = x; tukarNama(); } }, x); b.setAttribute('aria-pressed', x.toLowerCase() === v); return b; }));
}
let ikonAuto = ''; function tukarNama() { const s = ikonSyarikat($('py-syarikat').value.trim()); if (!ikon || ikon === ikonAuto) ikon = ikonAuto = IKONSAH.test(s) ? s : ''; ralat(''); cip(); segarBorang(); }
export function bukaPaid(id) {
  const x = id ? objek(KUNCI)[id] : null; if (id && (!x || x.padam)) return; kini = id || null; noCari++; noTajuk++; linkTajuk = ''; ralat(''); statusLogo('');
  $('py-kepala').textContent = id ? tr('Ubah paid video') : tr('Tambah paid video'); $('py-kotaklink').hidden = !!id; $('py-ubah').hidden = !id; $('py-buka').href = x?.url || '#'; $('py-link').value = ''; $('py-tajuk').value = x?.tajuk || ''; $('py-kotaktajuk').hidden = !id; $('py-baca').hidden = true;
  $('py-syarikat').value = x?.syarikat || ''; $('py-rm').value = x ? String(x.rm) : ''; $('py-tarikh').value = x?.tarikh || hariLepas(0); $('py-tarikh').max = hariLepas(0); for (const r of document.querySelectorAll('[name=pybayar]')) r.checked = r.value === (x && !x.bayar ? '0' : '1');
  const s = x ? ikonSyarikat(x.syarikat) : ''; ikon = ikonAuto = IKONSAH.test(s) ? s : ''; $('py-hasillogo').replaceChildren(); clearTimeout(tundaLogo); $('py-linklogo').value = linkLogo = ''; tamatCari(); cip(); segarBorang(); bukaBorang(dialog);
}
/** Tajuk dibaca daripada YouTube, atau melalui Cloudflare. Kalau dua-dua tak boleh, pengguna menulisnya. */
async function bacaTajuk() {
  const l = bacaLink($('py-link').value.trim()), p = $('py-baca'); if (!l) { noTajuk++; linkTajuk = ''; p.hidden = $('py-kotaktajuk').hidden = true; $('py-tajuk').value = ''; return; } if (linkTajuk === l.kunci) return; linkTajuk = l.kunci; const no = ++noTajuk; let t = objek(TREND)[l.kunci]?.tajuk || '';
  $('py-tajuk').value = ''; $('py-kotaktajuk').hidden = true; p.hidden = false; p.textContent = tr('Membaca tajuk');
  if (!t && navigator.onLine) try { t = kunciYouTube() ? (await dataVideo([l.kunci.slice(3)])).get(l.kunci.slice(3))?.tajuk || '' : ''; if (!t && adaPenghubung()) t = String((await maklumatVideo([l.url]))[0]?.tajuk || ''); } catch (e) { if (!(e instanceof RalatPengguna)) console.warn('tajuk', e); }
  if (no !== noTajuk) return; $('py-tajuk').value = t.slice(0, 150); p.textContent = t || tr('Tajuk tak dapat dibaca. Tulis sendiri.'); $('py-kotaktajuk').hidden = !!t;
}
$('py-link').oninput = () => { ralat(''); bacaTajuk(); }; $('py-syarikat').oninput = tukarNama; $('py-rm').oninput = $('py-tajuk').oninput = $('py-tarikh').oninput = () => ralat(''); for (const r of document.querySelectorAll('[name=pybayar]')) r.onchange = segarBorang; $('py-batal').onclick = () => dialog.close();

/* Logo: daripada link (gambar, kedai app atau website), dicari dengan nama, atau dimuat naik */
const tamatCari = () => { $('py-carilogo').disabled = false; $('py-carilogo').textContent = tr('Cari logo'); };
/** 128 piksel segi empat sama. Logo yang lebar dimuatkan seluruhnya atas latar putih, tak dipotong. */
async function kecilLogo(src, kecil = 0) {
  const i = new Image(); i.src = src; await i.decode(); const n = 128, w = i.naturalWidth || n, h = i.naturalHeight || n; if (Math.min(w, h) < kecil) throw new Error('gambar terlalu kecil'); const lebar = Math.max(w, h) / Math.min(w, h) > 1.15, s = (lebar ? n * 0.88 : n) / Math.max(w, h), k = buat('canvas', { width: n, height: n }), c = k.getContext('2d');
  if (lebar) { c.fillStyle = '#fff'; c.fillRect(0, 0, n, n); } c.imageSmoothingQuality = 'high'; c.drawImage(i, (n - w * s) / 2, (n - h * s) / 2, w * s, h * s); return k.toDataURL('image/webp', 0.9);
}
const logoDaripada = async (url, kecil) => { const u = URL.createObjectURL(await gambarIkon(url)); try { return await kecilLogo(u, kecil); } finally { URL.revokeObjectURL(u); } };
async function cariLogo(link) {
  const nama = link ? '' : $('py-syarikat').value.trim(), kotak = $('py-hasillogo'); if (!link && !nama) { statusLogo(tr('Tulis nama syarikat dahulu.')); $('py-syarikat').focus(); return; } if (!adaPenghubung()) { statusLogo(tr('Sambungkan Cloudflare dalam Tetapan dahulu, atau muat naik logo sendiri.')); return; }
  const no = ++noCari, ada = new Set(); $('py-carilogo').disabled = true; $('py-carilogo').textContent = tr('Mencari logo'); statusLogo(''); kotak.replaceChildren(); let gagal = false;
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

$('py-borang').onsubmit = (e) => {
  e.preventDefault(); const l = kini ? { kunci: kini, url: objek(KUNCI)[kini]?.url } : bacaLink($('py-link').value.trim()), d0 = objek(KUNCI), n = bacaRM($('py-rm').value), bayar = sudahBayar() ? 1 : 0, tarikh = bayar ? $('py-tarikh').value : '', tulisan = $('py-syarikat').value.trim().replace(/\s+/g, ' '), sedia = aktif().find(([k, x]) => k !== kini && x.syarikat.toLowerCase() === tulisan.toLowerCase())?.[1].syarikat, syarikat = sedia || tulisan;
  const henti = (t, k) => { ralat(t); $(k).focus(); };
  if (!l) { henti($('py-link').value.trim() ? tr('Link ini tak dikenali. Guna link video YouTube.') : tr('Tampal link video dahulu.'), 'py-link'); return; } if (!kini && d0[l.kunci] && !d0[l.kunci].padam) { henti(tr('Video ini sudah ada dalam senarai.'), 'py-link'); return; }
  if (!syarikat) { henti(tr('Tulis nama syarikat dahulu.'), 'py-syarikat'); return; } if (!n) { henti(tr('Tulis jumlah dalam nombor, contohnya 1200 atau 1200.50.'), 'py-rm'); return; } if (bayar && (!/^\d{4}-\d\d-\d\d$/.test(tarikh) || tarikh > hariLepas(0))) { henti(tr('Pilih tarikh duit masuk, tak boleh selepas hari ini.'), 'py-tarikh'); return; }
  const k = syarikat.toLowerCase(), asal = kini ? d0[kini] : null; if (ikon !== ikonSyarikat(syarikat) && (ikon || objek(SYARIKAT)[k]) && !tulis((d) => { d[k] = { ikon: ikon || 'tiada', m: cap(d[k]) }; }, SYARIKAT)) return;
  if (bayar) { tahun = Number(tarikh.slice(0, 4)); bulan = 0; } if (!tulis((d) => { d[l.kunci] = { url: l.url, tajuk: $('py-tajuk').value.trim(), syarikat, rm: n, bayar, tarikh, dibuat: asal?.dibuat || Date.now(), m: cap(d[l.kunci]) }; })) return; dialog.close(); if (!asal) segarTrend();
};
$('py-padam').onclick = () => { const id = kini, x = objek(KUNCI)[id]; dialog.close(); if (!x || x.padam) return; tulis((d) => { d[id] = { padam: 1, m: cap(x) }; }); undur(tr('{0} dipadam.', tajuk(x)), () => tulis((d) => { d[id] = { ...x, m: cap(d[id]) }; })); };
export const tutupBayaran = () => { for (const d of [dialog, dialogS]) if (d.open) d.close(); };
// Views video berbayar diambil sekali dengan Trend, dan tajuk yang belum ada diisi.
sambungLuar({ papar, id: () => aktif().map(([k]) => k.slice(3)), siap: (m) => { const perlu = aktif().filter(([k, x]) => !x.tajuk && m.get(k.slice(3))?.tajuk); if (perlu.length) tulis((d) => { for (const [k] of perlu) if (d[k] && !d[k].padam) d[k] = { ...d[k], tajuk: m.get(k.slice(3)).tajuk.slice(0, 150), m: cap(d[k]) }; }); } });
addEventListener('storage', (e) => { if ([KUNCI, SYARIKAT].includes(e.key)) papar(); });
