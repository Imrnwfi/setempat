// Trend: kumpul link video YouTube dan TikTok, kira mengikut kategori dan app, dan tunjuk yang paling naik.
import { bahasa, t as tr } from './bahasa.js';
import { $ } from './util.js';
import { adaPenghubung, maklumatVideo } from './carian.js';

const KUNCI = 'setempat-trend', LUPUT = 90 * 864e5, SEDIA = ['eWallet', 'Bank', 'Bantuan kerajaan', 'Pelaburan', 'Pinjaman', 'Kad kredit', 'Cukai', 'Shopping', 'Telco'];
const dialog = $('r-dialog'), medan = { app: $('r-app'), kategori: $('r-kategori') };
const buat = (n, sifat = {}, ...anak) => { const e = Object.assign(document.createElement(n), sifat); e.append(...anak.filter((x) => x !== null && x !== false)); return e; };
const baca = () => { try { const d = JSON.parse(localStorage.getItem(KUNCI)); return d && typeof d === 'object' && !Array.isArray(d) ? d : {}; } catch { return {}; } };
let undur = () => {}, punca = () => '', tempoh = 30, ikut = 'kategori', terbuka = new Set();
const tempatan = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const hariLepas = (n) => { const d = new Date(); d.setHours(12, 0, 0, 0); d.setDate(d.getDate() - n); return tempatan(d); };
function tulis(fn) {
  const d = baca(); fn(d); for (const [k, x] of Object.entries(d)) if (x.padam && Date.now() - x.m > LUPUT) delete d[k];
  try { localStorage.setItem(KUNCI, JSON.stringify(d)); $('j-salah').hidden = true; } catch { $('j-salah').hidden = false; return false; }
  paparTrend(); dispatchEvent(new Event('setempat-ubah')); return true;
}
const cap = (x) => Math.max(Date.now(), (x?.m || 0) + 1);

/* ---------- Link ---------- */
/** Kenal pasti satu link video. Kunci yang sama bermaksud video yang sama, walaupun bentuk linknya berbeza. */
export function bacaLink(teks) {
  let u; try { u = new URL(/^https?:\/\//i.test(teks) ? teks : `https://${teks}`); } catch { return null; }
  const hos = u.hostname.toLowerCase().replace(/^(www|m|music)\./, ''), p = u.pathname.split('/').filter(Boolean); let id;
  if (hos === 'youtu.be') id = p[0]; else if (hos === 'youtube.com') id = p[0] === 'watch' ? u.searchParams.get('v') : ['shorts', 'live', 'embed'].includes(p[0]) ? p[1] : '';
  if (id !== undefined) return /^[\w-]{11}$/.test(id || '') ? { kunci: `yt:${id}`, p: 0, url: `https://www.youtube.com/watch?v=${id}` } : null;
  if (hos === 'tiktok.com') {
    const n = p.findIndex((x) => x === 'video' || x === 'photo'), v = n >= 0 && p[n + 1]; if (/^\d{15,21}$/.test(v || '')) return { kunci: `tt:${v}`, p: 1, url: `https://www.tiktok.com/${p[0].startsWith('@') ? p[0] : '@'}/video/${v}`, tarikh: tarikhTikTok(v) };
    if (p[0] === 't' && p[1]) return { kunci: `tt:s-${p[1]}`, p: 1, url: `https://www.tiktok.com/t/${p[1]}/`, pendek: true };
  }
  if ((hos === 'vt.tiktok.com' || hos === 'vm.tiktok.com') && /^\w+$/.test(p[0] || '')) return { kunci: `tt:s-${p[0]}`, p: 1, url: `https://${hos}/${p[0]}/`, pendek: true };
  return null;
}
/** ID video TikTok mengandungi masa muat naik dalam 32 bit pertamanya. */
function tarikhTikTok(id) { const s = Number(BigInt(id) >> 32n), d = new Date(s * 1000); return s > 1.4e9 && +d < Date.now() + 864e5 ? tempatan(d) : ''; }
const pisah = (t) => t.split(/[\s,]+/).filter(Boolean);

/** Tajuk video diambil di belakang tabir. Link TikTok pendek ditukar kepada link penuh supaya video sama tak dikira dua kali. */
async function lengkapkan(kunci) {
  if (!adaPenghubung() || !navigator.onLine) return;
  for (let i = 0; i < kunci.length; i += 10) {
    const bahagian = kunci.slice(i, i + 10), d0 = baca(), ada = bahagian.filter((k) => d0[k] && !d0[k].padam); if (!ada.length) continue;
    let hasil; try { hasil = await maklumatVideo(ada.map((k) => d0[k].url)); } catch (e) { console.warn('maklumat video', e); return; }
    tulis((d) => ada.forEach((k, n) => {
      const h = hasil[n], x = d[k]; if (!h || !x || x.padam) return; const isi = { ...x, tajuk: x.tajuk || String(h.tajuk || '').slice(0, 150), saluran: String(h.pencipta || '').slice(0, 80), m: cap(x) }, penuh = k.startsWith('tt:s-') && h.url && bacaLink(h.url);
      if (!penuh || penuh.pendek) { d[k] = isi; return; }
      if (!d[penuh.kunci] || d[penuh.kunci].padam) d[penuh.kunci] = { ...isi, url: penuh.url, tarikh: penuh.tarikh || isi.tarikh, m: cap(d[penuh.kunci]) }; d[k] = { padam: 1, m: cap(x) };
    }));
  }
}

/* ---------- Kiraan ---------- */
const aktif = () => Object.entries(baca()).filter(([, x]) => !x.padam && x.kategori);
/** Kira setiap kumpulan. beza: berapa lebih atau kurang berbanding tempoh sebelumnya yang sama panjang. */
export function kira(senarai, medanNama, hari, kini = hariLepas(0), lepas = hariLepas) {
  const mula = hari ? lepas(hari - 1) : '', dulu = hari ? lepas(hari * 2 - 1) : '', m = new Map(); let adaDulu = false;
  for (const [id, x] of senarai) {
    const nama = x[medanNama]; if (!nama || x.tarikh > kini) continue;
    const k = m.get(nama.toLowerCase()) || { nama, yt: 0, tt: 0, dulu: 0, video: [] }; m.set(nama.toLowerCase(), k);
    if (x.tarikh >= mula) { k[x.p ? 'tt' : 'yt']++; k.video.push([id, x]); } else if (x.tarikh >= dulu) { k.dulu++; adaDulu = true; }
  }
  const s = [...m.values()].map((k) => ({ ...k, jumlah: k.yt + k.tt, beza: hari ? k.yt + k.tt - k.dulu : 0 })).filter((k) => k.jumlah).sort((a, b) => b.jumlah - a.jumlah || b.beza - a.beza || a.nama.localeCompare(b.nama));
  return { senarai: s, adaDulu };
}

/* ---------- Paparan ---------- */
const BULAN = bahasa === 'en' ? ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'] : ['Jan', 'Feb', 'Mac', 'Apr', 'Mei', 'Jun', 'Jul', 'Ogos', 'Sep', 'Okt', 'Nov', 'Dis'];
const tarikhTeks = (t) => { const [y, b, h] = t.split('-').map(Number); return `${h} ${BULAN[b - 1]}${y === new Date().getFullYear() ? '' : ` ${y}`}`; };
const ikon = (p) => buat('img', { src: punca(p ? 'poster' : 'thumbnail'), alt: '', className: 'r-ikon' });
const kiraan = (p, n) => buat('span', { className: p ? 'r-tt' : 'r-yt' }, ikon(p), `${p ? 'TikTok' : 'YouTube'} `, buat('b', {}, String(n)));
const tajukVideo = (x) => x.tajuk || (x.p ? tr('Video TikTok') : tr('Video YouTube'));
function baris(k, besar) {
  const kunci = `${ikut}:${k.nama.toLowerCase()}`, beza = tempoh && k.beza ? buat('em', { className: k.beza > 0 ? 'naik' : 'turun' }, k.beza > 0 ? `▲ ${k.beza}` : `▼ ${-k.beza}`, buat('span', { className: 'sr' }, ' ', k.beza > 0 ? tr('naik berbanding tempoh sebelumnya') : tr('turun berbanding tempoh sebelumnya'))) : null;
  const palang = buat('i', { className: 'r-palang', ariaHidden: 'true' }, ...[['yt', k.yt], ['tt', k.tt]].filter(([, n]) => n).map(([c, n]) => { const u = buat('u', { className: c }); u.style.width = `${n / besar * 100}%`; return u; }));
  const d = buat('details', { className: 'r-baris', open: terbuka.has(kunci) }, buat('summary', {}, buat('span', { className: 'r-nama' }, buat('b', {}, k.nama), beza, buat('strong', {}, String(k.jumlah))), palang, buat('span', { className: 'r-pecah' }, kiraan(0, k.yt), kiraan(1, k.tt))));
  const isi = () => {
    if (d.children.length > 1) return; const lain = ikut === 'kategori' ? 'app' : 'kategori', pecah = kira(k.video, lain, 0).senarai;
    d.append(buat('div', { className: 'r-isi' }, pecah.length > 0 && buat('p', { className: 'r-app' }, ...pecah.map((a) => buat('span', {}, `${a.nama} `, buat('b', {}, String(a.jumlah))))),
      buat('ul', {}, ...k.video.sort((a, b) => b[1].tarikh.localeCompare(a[1].tarikh) || b[1].dibuat - a[1].dibuat).map(([id, x]) => buat('li', {}, buat('button', { type: 'button', onclick: () => bukaTrend(id) }, ikon(x.p), buat('span', {}, buat('b', {}, tajukVideo(x)), buat('small', {}, [tarikhTeks(x.tarikh), x.saluran].filter(Boolean).join(', ')))))))));
  };
  if (d.open) isi(); d.ontoggle = () => { if (d.open) { terbuka.add(kunci); isi(); } else terbuka.delete(kunci); }; return d;
}
export function paparTrend() {
  const ada = aktif(); $('r-kosong').hidden = !!ada.length; $('r-ada').hidden = !ada.length; if (!ada.length) return;
  const { senarai, adaDulu } = kira(ada, ikut, tempoh), semua = kira(ada, 'kategori', tempoh).senarai, yt = semua.reduce((a, k) => a + k.yt, 0), tt = semua.reduce((a, k) => a + k.tt, 0);
  const naik = adaDulu ? [...senarai].filter((k) => k.beza > 0).sort((a, b) => b.beza - a.beza || b.jumlah - a.jumlah)[0] : null, juara = naik || senarai[0];
  $('r-juara').hidden = !juara;
  if (juara) { // tanpa data tempoh lepas, kita hanya tahu yang paling banyak, bukan yang paling naik
    const seri = !naik && senarai.filter((k) => k.jumlah === juara.jumlah).length > 1;
    $('r-label').textContent = naik ? tr('Tengah trending') : seri ? tr('Paling banyak, seri') : tr('Paling banyak'); $('r-namajuara').textContent = seri ? senarai.filter((k) => k.jumlah === juara.jumlah).slice(0, 3).map((k) => k.nama).join(', ') : juara.nama;
    $('r-sebab').textContent = naik ? tr('{0} video dalam {1} hari, {2} lebih daripada {1} hari sebelumnya.', juara.jumlah, tempoh, juara.beza) : tempoh ? tr('{0} video dalam {1} hari. Trend keluar bila ada video daripada tempoh sebelumnya.', juara.jumlah, tempoh) : tr('{0} video secara keseluruhan.', juara.jumlah);
  }
  $('r-jumlah').replaceChildren(buat('span', {}, buat('b', {}, String(yt + tt)), bahasa === 'en' && yt + tt !== 1 ? ' videos' : ' video'), kiraan(0, yt), kiraan(1, tt));
  const besar = senarai[0]?.jumlah || 1, tanpa = ikut === 'app' ? yt + tt - senarai.reduce((a, k) => a + k.jumlah, 0) : 0;
  $('r-senarai').replaceChildren(...(senarai.length ? senarai.map((k) => baris(k, besar)) : [buat('p', { className: 'malap' }, ikut === 'app' && yt + tt ? tr('Belum ada nama app pada video dalam tempoh ini.') : tr('Tiada video dalam tempoh ini.'))]), ...(tanpa && senarai.length ? [buat('p', { className: 'malap' }, tr('{0} video tiada nama app.', tanpa))] : []));
}
for (const r of document.querySelectorAll('[name=rtempoh]')) r.onchange = () => { tempoh = Number(r.value); paparTrend(); };
for (const r of document.querySelectorAll('[name=rikut]')) r.onchange = () => { ikut = r.value; paparTrend(); };

/* ---------- Borang ---------- */
let kini = null, kategoriAuto = '';
const guna = (nama) => { const m = new Map(); for (const [, x] of aktif()) if (x[nama]) { const k = x[nama].toLowerCase(), y = m.get(k) || { n: 0, nama: x[nama] }; y.n++; m.set(k, y); } return [...m.values()].sort((a, b) => b.n - a.n).map((x) => x.nama); };
/** Ejaan yang sudah ada dikekalkan supaya "tng" dan "TNG" dikira sebagai satu. */
const seragam = (nama, v) => { const t = v.trim().replace(/\s+/g, ' '); return [...guna(nama), ...(nama === 'kategori' ? SEDIA.map((x) => tr(x)) : [])].find((x) => x.toLowerCase() === t.toLowerCase()) || t; };
function cip(nama) {
  const kotak = $(`r-cip${nama}`), v = medan[nama].value.trim().toLowerCase(), ada = new Set(), senarai = [...guna(nama), ...(nama === 'kategori' ? SEDIA.map((x) => tr(x)) : [])].filter((x) => !ada.has(x.toLowerCase()) && ada.add(x.toLowerCase())).slice(0, 14); kotak.hidden = !senarai.length;
  kotak.replaceChildren(...senarai.map((x) => { const b = buat('button', { type: 'button', onclick: () => { medan[nama].value = x; if (nama === 'kategori') kategoriAuto = ''; medan[nama].oninput(); } }, x); b.setAttribute('aria-pressed', x.toLowerCase() === v); return b; }));
}
medan.app.oninput = () => { // app yang pernah dipakai membawa kategorinya sekali
  const v = medan.app.value.trim().toLowerCase(), lama = v && aktif().filter(([, x]) => x.app?.toLowerCase() === v).sort((a, b) => b[1].dibuat - a[1].dibuat)[0]?.[1].kategori;
  if (lama && (!medan.kategori.value.trim() || medan.kategori.value === kategoriAuto)) { medan.kategori.value = kategoriAuto = lama; cip('kategori'); } cip('app'); ralat('');
};
medan.kategori.oninput = () => { cip('kategori'); ralat(''); };
const ralat = (t) => { $('r-salah').textContent = t; $('r-salah').hidden = !t; };
function semakLink() {
  const s = pisah($('r-link').value), v = s.map(bacaLink), baik = v.filter(Boolean), d = baca(), ada = new Set(baik.map((x) => x.kunci)), lama = [...ada].filter((k) => d[k] && !d[k].padam).length, n = baik.filter((x, i) => baik.findIndex((y) => y.kunci === x.kunci) === i), yt = n.filter((x) => !x.p).length, tt = n.length - yt;
  $('r-kenal').textContent = s.length ? [yt && `${yt} YouTube`, tt && `${tt} TikTok`, lama && tr('{0} sudah ada', lama), v.length > baik.length && tr('{0} link tak dikenali', v.length - baik.length)].filter(Boolean).join(', ') : tr('Boleh tampal banyak link sekali gus.'); $('r-notatarikh').hidden = !n.some((x) => x.tarikh); return n;
}
$('r-link').oninput = () => { ralat(''); semakLink(); };
export function bukaTrend(id) {
  const x = id ? baca()[id] : null; if (id && (!x || x.padam)) return; kini = id || null; kategoriAuto = ''; ralat('');
  $('r-kepala').textContent = id ? tr('Ubah video') : tr('Tambah link video'); $('r-kotaklink').hidden = !!id; $('r-kotaktajuk').hidden = !id; $('r-ubah').hidden = !id;
  $('r-link').value = ''; $('r-tajuk').value = x?.tajuk || ''; $('r-buka').href = x?.url || '#'; medan.app.value = x?.app || ''; medan.kategori.value = x?.kategori || ''; $('r-tarikh').value = x?.tarikh || hariLepas(0); $('r-tarikh').max = hariLepas(0); cip('app'); cip('kategori'); semakLink(); if (id) $('r-notatarikh').hidden = true; dialog.showModal(); if (!id) $('r-link').focus(); dialog.scrollTop = 0;
}
$('r-borang').onsubmit = (e) => {
  e.preventDefault(); const kategori = seragam('kategori', medan.kategori.value), app = seragam('app', medan.app.value), tarikh = $('r-tarikh').value || hariLepas(0), link = kini ? [] : semakLink();
  if (!kini && !link.length) { ralat($('r-link').value.trim() ? tr('Link ini tak dikenali. Guna link video YouTube atau TikTok.') : tr('Tampal link video dahulu.')); $('r-link').focus(); return; }
  if (!kategori) { ralat(tr('Pilih atau tulis kategori dahulu.')); medan.kategori.focus(); return; }
  if (tarikh > hariLepas(0)) { ralat(tr('Tarikh upload tak boleh selepas hari ini.')); return; }
  if (kini) { const id = kini; tulis((d) => { d[id] = { ...d[id], tajuk: $('r-tajuk').value.trim(), app, kategori, tarikh, m: cap(d[id]) }; }); dialog.close(); return; }
  const d0 = baca(), baharu = link.filter((x) => !d0[x.kunci] || d0[x.kunci].padam); if (!baharu.length) { ralat(link.length > 1 ? tr('Semua link ini sudah ada dalam senarai.') : tr('Video ini sudah ada dalam senarai.')); return; }
  if (!tulis((d) => { for (const x of baharu) d[x.kunci] = { p: x.p, url: x.url, app, kategori, tarikh: x.tarikh || tarikh, tajuk: '', saluran: '', dibuat: Date.now(), m: cap(d[x.kunci]) }; })) return;
  dialog.close(); const k = baharu.map((x) => x.kunci); undur(baharu.length > 1 ? tr('{0} video ditambah ke {1}.', baharu.length, kategori) : tr('Video ditambah ke {0}.', kategori), () => tulis((d) => { for (const y of k) if (d[y]) d[y] = { padam: 1, m: cap(d[y]) }; })); lengkapkan(k);
};
$('r-batal').onclick = () => dialog.close();
$('r-padam').onclick = () => { const id = kini, x = baca()[id]; dialog.close(); tulis((d) => { d[id] = { padam: 1, m: cap(x) }; }); undur(tr('{0} dipadam.', tajukVideo(x)), () => tulis((d) => { d[id] = { ...x, m: cap(d[id]) }; })); };
addEventListener('storage', (e) => { if (e.key === KUNCI) paparTrend(); });
export function sediaTrend(x) { undur = x.undur; punca = x.punca; }
export const tutupTrend = () => { if (dialog.open) dialog.close(); };
/** Video yang belum ada tajuk dicuba semula setiap kali paparan dibuka. */
let sudahCuba = false;
export function segarTrend() { if (sudahCuba) return; sudahCuba = true; lengkapkan(aktif().filter(([k, x]) => !x.saluran || k.startsWith('tt:s-')).map(([k]) => k).slice(-40)); }
