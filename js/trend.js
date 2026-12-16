// Trend: kumpul link video YouTube, kira bilangan dan views mengikut kategori dan app, dan tunjuk yang paling naik.
import { bahasa, t as tr } from './bahasa.js';
import { $, RalatPengguna } from './util.js';
import { adaPenghubung, maklumatVideo } from './carian.js';
import { bukaYouTube, dataVideo, kunciYouTube, tutupYouTube } from './youtube.js';

const KUNCI = 'setempat-trend', REWARD = 'setempat-reward', VIEWS = 'setempat-trend-views', LUPUT = 90 * 864e5, SEGAR = 6 * 36e5, SEDIA = ['eWallet', 'Bank', 'Bantuan kerajaan', 'Pelaburan', 'Pinjaman', 'Kad kredit', 'Cukai', 'Shopping', 'Telco'];
const dialog = $('r-dialog'), medan = { app: $('r-app'), kategori: $('r-kategori') };
const buat = (n, sifat = {}, ...anak) => { const e = Object.assign(document.createElement(n), sifat); e.append(...anak.filter((x) => x !== null && x !== false)); return e; };
const bacaObjek = (k) => { try { const d = JSON.parse(localStorage.getItem(k)); return d && typeof d === 'object' && !Array.isArray(d) ? d : {}; } catch { return {}; } };
const baca = () => bacaObjek(KUNCI);
let undur = () => {}, tempoh = 30, ikut = 'kategori', susun = 'video', bahagian = 'video', terbuka = new Set();
const tempatan = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const hariLepas = (n) => { const d = new Date(); d.setHours(12, 0, 0, 0); d.setDate(d.getDate() - n); return tempatan(d); };
function tulis(fn, kunci = KUNCI) {
  const d = bacaObjek(kunci); fn(d); for (const [k, x] of Object.entries(d)) if (x.padam && Date.now() - x.m > LUPUT) delete d[k];
  try { localStorage.setItem(kunci, JSON.stringify(d)); $('j-salah').hidden = true; } catch { $('j-salah').hidden = false; return false; }
  paparTrend(); dispatchEvent(new Event('setempat-ubah')); return true;
}
const cap = (x) => Math.max(Date.now(), (x?.m || 0) + 1);

/* ---------- Link ---------- */
/** Kenal pasti satu link YouTube. Kunci yang sama bermaksud video yang sama, walaupun bentuk linknya berbeza. */
export function bacaLink(teks) {
  let u; try { u = new URL(/^https?:\/\//i.test(teks) ? teks : `https://${teks}`); } catch { return null; }
  const hos = u.hostname.toLowerCase().replace(/^(www|m|music)\./, ''), p = u.pathname.split('/').filter(Boolean);
  const id = hos === 'youtu.be' ? p[0] : hos === 'youtube.com' ? (p[0] === 'watch' ? u.searchParams.get('v') : ['shorts', 'live', 'embed'].includes(p[0]) ? p[1] : '') : '';
  return /^[\w-]{11}$/.test(id || '') ? { kunci: `yt:${id}`, url: `https://www.youtube.com/watch?v=${id}` } : null;
}
const pisah = (t) => t.split(/[\s,]+/).filter(Boolean);

/* ---------- Data dari YouTube ---------- */
// Views disimpan berasingan dan tak diselaraskan, supaya kemas kini views tak menimpa suntingan dari device lain.
let sedang = false, ralatViews = '';
const masaViews = () => Math.max(0, ...Object.values(bacaObjek(VIEWS)).map((x) => x.t || 0));
/** Ambil views semua video. paksa: abaikan had 6 jam. */
async function ambilViews(paksa) {
  if (sedang || !kunciYouTube()) return; const lama = bacaObjek(VIEWS), id = aktif().map(([k]) => k.slice(3)).filter((k) => paksa || !lama[k] || Date.now() - lama[k].t > SEGAR); if (!id.length) return;
  if (!navigator.onLine) { if (paksa) { ralatViews = tr('Tiada internet. Views terakhir masih ditunjuk.'); paparTrend(); } return; }
  sedang = true; ralatViews = ''; paparTrend();
  try {
    const m = await dataVideo(id), kini = Date.now(), v = bacaObjek(VIEWS), ada = new Set(aktif().map(([k]) => k.slice(3)));
    for (const k of id) v[k] = m.has(k) ? { v: m.get(k).views, t: kini } : { v: null, tiada: 1, t: kini }; for (const k of Object.keys(v)) if (!ada.has(k)) delete v[k];
    localStorage.setItem(VIEWS, JSON.stringify(v));
    const d0 = baca(), perlu = [...m].filter(([k]) => d0[`yt:${k}`] && !d0[`yt:${k}`].padam && !d0[`yt:${k}`].rasmi); // tajuk dan tarikh sebenar hanya ditulis sekali
    if (perlu.length) tulis((d) => { for (const [k, h] of perlu) { const x = d[`yt:${k}`]; if (x && !x.padam) d[`yt:${k}`] = { ...x, tajuk: x.tajuk || h.tajuk.slice(0, 150), saluran: h.saluran.slice(0, 80), tarikh: Number.isNaN(+h.tarikh) ? x.tarikh : tempatan(h.tarikh), rasmi: 1, m: cap(x) }; } });
  } catch (e) { if (!(e instanceof RalatPengguna)) console.warn('views', e); ralatViews = e instanceof RalatPengguna ? `${e.message} ${e.cara || ''}`.trim() : tr('Tak menjadi. Cuba lagi.'); }
  sedang = false; paparTrend();
}
/** Tanpa API key, tajuk masih boleh diambil melalui penghubung Cloudflare. */
async function ambilTajuk(kunci) {
  if (kunciYouTube() || !adaPenghubung() || !navigator.onLine) return;
  for (let i = 0; i < kunci.length; i += 10) {
    const d0 = baca(), ada = kunci.slice(i, i + 10).filter((k) => d0[k] && !d0[k].padam); if (!ada.length) continue;
    let h; try { h = await maklumatVideo(ada.map((k) => d0[k].url)); } catch (e) { console.warn('maklumat video', e); return; }
    if (h.some(Boolean)) tulis((d) => ada.forEach((k, n) => { const x = d[k]; if (h[n] && x && !x.padam) d[k] = { ...x, tajuk: x.tajuk || String(h[n].tajuk || '').slice(0, 150), saluran: String(h[n].pencipta || '').slice(0, 80), m: cap(x) }; }));
  }
}

/* ---------- Kiraan ---------- */
const aktif = () => Object.entries(baca()).filter(([k, x]) => k.startsWith('yt:') && !x.padam && x.kategori);
/** Kira setiap kumpulan. beza: bilangan video lebih atau kurang berbanding tempoh sebelumnya. Purata hanya mengira video yang viewsnya diketahui. */
export function kira(senarai, medanNama, hari, views = {}, kini = hariLepas(0), lepas = hariLepas) {
  const mula = hari ? lepas(hari - 1) : '', dulu = hari ? lepas(hari * 2 - 1) : '', m = new Map(); let adaDulu = false;
  for (const [id, x] of senarai) {
    const nama = x[medanNama]; if (!nama || x.tarikh > kini) continue;
    const k = m.get(nama.toLowerCase()) || { nama, dulu: 0, views: 0, tahu: 0, video: [] }; m.set(nama.toLowerCase(), k);
    if (x.tarikh >= mula) { const v = views[id.slice(3)]?.v; k.video.push([id, x, v ?? null]); if (typeof v === 'number') { k.views += v; k.tahu++; } } else if (x.tarikh >= dulu) { k.dulu++; adaDulu = true; }
  }
  return { adaDulu, senarai: [...m.values()].map((k) => ({ ...k, jumlah: k.video.length, beza: hari ? k.video.length - k.dulu : 0, purata: k.tahu ? k.views / k.tahu : 0 })).filter((k) => k.jumlah) };
}
const nilai = (k) => (susun === 'views' ? k.views : susun === 'purata' ? k.purata : k.jumlah);
/** 12.5k, 1.2j (juta) atau 1.2M */
export function ringkas(n) { const [b, s] = n >= 999500 ? [1e6, bahasa === 'en' ? 'M' : 'j'] : n >= 1000 ? [1e3, 'k'] : [1, '']; const v = n / b; return `${b > 1 && v < 100 ? Math.round(v * 10) / 10 : Math.round(v)}${s}`; }

/* ---------- Paparan ---------- */
const BULAN = bahasa === 'en' ? ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'] : ['Jan', 'Feb', 'Mac', 'Apr', 'Mei', 'Jun', 'Jul', 'Ogos', 'Sep', 'Okt', 'Nov', 'Dis'];
const tarikhTeks = (t) => { const [y, b, h] = t.split('-').map(Number); return `${h} ${BULAN[b - 1]}${y === new Date().getFullYear() ? '' : ` ${y}`}`; };
const video = (n) => (n === 1 ? tr('1 video') : tr('{0} video', n)), tajukVideo = (x) => x.tajuk || tr('Video YouTube');
function baris(k, besar, adaKunci, adaDulu) { // anak panah mengira video, jadi ia hanya keluar di sebelah bilangan video
  const kunci = `${ikut}:${k.nama.toLowerCase()}`, beza = adaDulu && susun === 'video' && k.beza ? buat('em', { className: k.beza > 0 ? 'naik' : 'turun' }, k.beza > 0 ? `▲ ${k.beza}` : `▼ ${-k.beza}`, buat('span', { className: 'sr' }, ' ', k.beza > 0 ? tr('video lebih daripada tempoh sebelumnya') : tr('video kurang daripada tempoh sebelumnya'))) : null;
  const palang = buat('i', { className: 'r-palang', ariaHidden: 'true' }, buat('u')); palang.firstChild.style.width = `${besar ? nilai(k) / besar * 100 : 0}%`;
  const butir = [susun !== 'video' && video(k.jumlah), k.tahu > 0 && susun !== 'views' && tr('{0} views', ringkas(k.views)), k.tahu > 0 && susun !== 'purata' && tr('purata {0}', ringkas(k.purata)), adaKunci && !k.tahu && tr('views belum ada')].filter(Boolean).join(', ') || video(k.jumlah);
  const d = buat('details', { className: 'r-baris', open: terbuka.has(kunci) }, buat('summary', {}, buat('span', { className: 'r-nama' }, buat('b', {}, k.nama), beza, buat('strong', {}, susun === 'video' ? String(k.jumlah) : k.tahu ? ringkas(nilai(k)) : '–')), palang, buat('span', { className: 'r-pecah' }, butir)));
  const isi = () => {
    if (d.children.length > 1) return; const pecah = kira(k.video, ikut === 'kategori' ? 'app' : 'kategori', 0).senarai.sort((a, b) => b.jumlah - a.jumlah), urut = [...k.video].sort((a, b) => (susun === 'video' ? 0 : (b[2] ?? -1) - (a[2] ?? -1)) || b[1].tarikh.localeCompare(a[1].tarikh) || b[1].dibuat - a[1].dibuat);
    d.append(buat('div', { className: 'r-isi' }, pecah.length > 0 && buat('p', { className: 'r-app' }, ...pecah.map((a) => buat('span', {}, `${a.nama} `, buat('b', {}, String(a.jumlah))))),
      buat('ul', {}, ...urut.map(([id, x, v]) => buat('li', {}, buat('button', { type: 'button', onclick: () => bukaTrend(id) }, buat('span', {}, buat('b', {}, tajukVideo(x)), buat('small', {}, [tarikhTeks(x.tarikh), x.saluran].filter(Boolean).join(', '))), v !== null && buat('em', {}, ringkas(v), buat('small', {}, ' views'))))))));
  };
  if (d.open) isi(); d.ontoggle = () => { if (d.open) { terbuka.add(kunci); isi(); } else terbuka.delete(kunci); }; return d;
}
function kad(id, label, nama, teks) { const k = $(id); k.hidden = !nama; k.replaceChildren(buat('p', {}, label), buat('b', {}, nama || ''), buat('p', {}, teks)); }
export function paparTrend() {
  $('r-video').hidden = bahagian !== 'video'; $('r-referral').hidden = bahagian !== 'referral'; if (bahagian === 'referral') { paparReward(); return; }
  const ada = aktif(), adaKunci = !!kunciYouTube(); $('r-kosong').hidden = !!ada.length; $('r-ada').hidden = !ada.length; if (!ada.length) return;
  const simpan = bacaObjek(VIEWS), { senarai, adaDulu } = kira(ada, ikut, tempoh, simpan), semua = kira(ada, 'kategori', tempoh, simpan).senarai, jumlah = semua.reduce((a, k) => a + k.jumlah, 0), tahu = semua.reduce((a, k) => a + k.tahu, 0), views = semua.reduce((a, k) => a + k.views, 0);
  if (!tahu && susun !== 'video') { susun = 'video'; document.querySelector('[name=rsusun][value=video]').checked = true; }
  // Tanpa data tempoh lepas, kita hanya tahu yang paling banyak, bukan yang paling naik.
  const ikutBeza = [...senarai].sort((a, b) => b.beza - a.beza || b.jumlah - a.jumlah), ikutJumlah = [...senarai].sort((a, b) => b.jumlah - a.jumlah), naik = adaDulu && ikutBeza[0]?.beza > 0 ? ikutBeza[0] : null, seri = ikutJumlah.filter((k) => k.jumlah === ikutJumlah[0]?.jumlah);
  kad('r-juara', naik ? tr('Tengah trending') : seri.length > 1 ? tr('Paling banyak, seri') : tr('Paling banyak'), naik ? naik.nama : seri.slice(0, 3).map((k) => k.nama).join(', '), naik ? tr('{0} dalam {1} hari, {2} lebih daripada sebelumnya', video(naik.jumlah), tempoh, naik.beza) : seri.length ? video(seri[0].jumlah) : '');
  const tinggi = [...senarai].filter((k) => k.tahu).sort((a, b) => b.purata - a.purata)[0]; kad('r-tinggi', tr('Purata views tertinggi'), senarai.length > 1 && tinggi?.nama, tinggi ? tr('{0} setiap video, daripada {1}', ringkas(tinggi.purata), video(tinggi.tahu)) : '');
  $('r-jumlah').replaceChildren(buat('span', {}, buat('b', {}, String(jumlah)), ` ${jumlah === 1 || bahasa !== 'en' ? 'video' : 'videos'}`), ...(tahu ? [buat('span', {}, buat('b', {}, ringkas(views)), ' views')] : []));
  $('r-susun').hidden = !tahu; $('r-sambung').hidden = adaKunci; $('r-bawahviews').hidden = !adaKunci; const t = masaViews(), w = new Date(t), b = $('r-segar'); b.disabled = sedang; b.textContent = sedang ? tr('Mengambil views') : tr('Kemas kini views');
  $('r-masaviews').textContent = t ? tr('Views dikemas kini {0}', `${tempatan(w) === hariLepas(0) ? '' : `${tarikhTeks(tempatan(w))}, `}${String(w.getHours()).padStart(2, '0')}:${String(w.getMinutes()).padStart(2, '0')}`) : ''; $('r-ralatviews').textContent = ralatViews; $('r-ralatviews').hidden = !ralatViews;
  const urut = [...senarai].sort((a, c) => nilai(c) - nilai(a) || c.jumlah - a.jumlah || a.nama.localeCompare(c.nama)), besar = Math.max(0, ...urut.map(nilai)), tanpa = ikut === 'app' ? jumlah - senarai.reduce((a, k) => a + k.jumlah, 0) : 0, hilang = adaKunci && !sedang ? jumlah - tahu : 0;
  $('r-senarai').replaceChildren(...(urut.length ? urut.map((k) => baris(k, besar, adaKunci, adaDulu)) : [buat('p', { className: 'malap' }, ikut === 'app' && jumlah ? tr('Belum ada nama app pada video dalam tempoh ini.') : tr('Tiada video dalam tempoh ini.'))]));
  $('r-nota').textContent = [tanpa && urut.length && tr('{0} tiada nama app.', video(tanpa)), hilang && tahu && tr('{0} tak dikira dalam views sebab viewsnya disorok atau video sudah tiada.', video(hilang)), tr('Dikira daripada link yang awak masukkan, bukan semua video di YouTube.')].filter(Boolean).join(' ');
}
for (const r of document.querySelectorAll('[name=rbahagian]')) r.onchange = () => { bahagian = r.value; paparTrend(); if (bahagian === 'referral') ambilViews(); };
for (const r of document.querySelectorAll('[name=rtempoh]')) r.onchange = () => { tempoh = Number(r.value); paparTrend(); };
for (const r of document.querySelectorAll('[name=rikut]')) r.onchange = () => { ikut = r.value; paparTrend(); };
for (const r of document.querySelectorAll('[name=rsusun]')) r.onchange = () => { susun = r.value; paparTrend(); };
$('r-segar').onclick = () => ambilViews(true); $('r-sambungkan').onclick = bukaYouTube;

/* ---------- Borang ---------- */
let kini = null, kategoriAuto = '';
const guna = (nama) => { const m = new Map(); for (const [, x] of aktif()) if (x[nama]) { const k = x[nama].toLowerCase(), y = m.get(k) || { n: 0, nama: x[nama] }; y.n++; m.set(k, y); } const s = [...m.values()].sort((a, b) => b.n - a.n).map((x) => x.nama); return nama === 'app' ? [...s, ...aktifReward().map(([, x]) => x.app).filter((x) => !m.has(x.toLowerCase()))] : s; };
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
  const s = pisah($('r-link').value), v = s.map(bacaLink), baik = v.filter(Boolean), d = baca(), n = baik.filter((x, i) => baik.findIndex((y) => y.kunci === x.kunci) === i), lama = n.filter((x) => d[x.kunci] && !d[x.kunci].padam).length;
  $('r-kenal').textContent = s.length ? [n.length && video(n.length), lama && tr('{0} sudah ada', lama), v.length > baik.length && tr('{0} link tak dikenali', v.length - baik.length)].filter(Boolean).join(', ') : tr('Boleh tampal banyak link sekali gus.'); return n;
}
$('r-link').oninput = () => { ralat(''); semakLink(); };
export function bukaTrend(id) {
  if (!id && bahagian === 'referral') { bukaReward(); return; }
  const x = id ? baca()[id] : null; if (id && (!x || x.padam)) return; kini = id || null; kategoriAuto = ''; ralat('');
  $('r-kepala').textContent = id ? tr('Ubah video') : tr('Tambah link video'); $('r-kotaklink').hidden = !!id; $('r-kotaktajuk').hidden = !id; $('r-ubah').hidden = !id; const auto = id ? !!x.rasmi : !!kunciYouTube(); $('r-kotaktarikh').hidden = auto; $('r-notatarikh').hidden = !auto || !!id; // tarikh sebenar datang dari YouTube
  $('r-link').value = ''; $('r-tajuk').value = x?.tajuk || ''; $('r-buka').href = x?.url || '#'; medan.app.value = x?.app || ''; medan.kategori.value = x?.kategori || ''; $('r-tarikh').value = x?.tarikh || hariLepas(0); $('r-tarikh').max = hariLepas(0); cip('app'); cip('kategori'); semakLink(); dialog.showModal(); if (!id) $('r-link').focus(); dialog.scrollTop = 0;
}
$('r-borang').onsubmit = (e) => {
  e.preventDefault(); const kategori = seragam('kategori', medan.kategori.value), app = seragam('app', medan.app.value), tarikh = $('r-tarikh').value || hariLepas(0), link = kini ? [] : semakLink();
  if (!kini && !link.length) { const t = $('r-link').value.trim(); ralat(/tiktok\.com/i.test(t) ? tr('Trend guna video YouTube sahaja.') : t ? tr('Link ini tak dikenali. Guna link video YouTube.') : tr('Tampal link video dahulu.')); $('r-link').focus(); return; }
  if (!kategori) { ralat(tr('Pilih atau tulis kategori dahulu.')); medan.kategori.focus(); return; }
  if (tarikh > hariLepas(0)) { ralat(tr('Tarikh upload tak boleh selepas hari ini.')); return; }
  if (kini) { const id = kini; tulis((d) => { d[id] = { ...d[id], tajuk: $('r-tajuk').value.trim(), app, kategori, tarikh, m: cap(d[id]) }; }); dialog.close(); return; }
  const d0 = baca(), baharu = link.filter((x) => !d0[x.kunci] || d0[x.kunci].padam); if (!baharu.length) { ralat(link.length > 1 ? tr('Semua link ini sudah ada dalam senarai.') : tr('Video ini sudah ada dalam senarai.')); return; }
  if (!tulis((d) => { for (const x of baharu) d[x.kunci] = { p: 0, url: x.url, app, kategori, tarikh, tajuk: '', saluran: '', dibuat: Date.now(), m: cap(d[x.kunci]) }; })) return;
  dialog.close(); const k = baharu.map((x) => x.kunci); undur(baharu.length > 1 ? tr('{0} video ditambah ke {1}.', baharu.length, kategori) : tr('Video ditambah ke {0}.', kategori), () => tulis((d) => { for (const y of k) if (d[y]) d[y] = { padam: 1, m: cap(d[y]) }; })); ambilViews(); ambilTajuk(k);
};
$('r-batal').onclick = () => dialog.close();
$('r-padam').onclick = () => { const id = kini, x = baca()[id]; dialog.close(); tulis((d) => { d[id] = { padam: 1, m: cap(x) }; }); undur(tr('{0} dipadam.', tajukVideo(x)), () => tulis((d) => { d[id] = { ...x, m: cap(d[id]) }; })); };
/* ---------- Referral reward ---------- */
const dialogW = $('w-dialog'), aktifReward = () => Object.entries(bacaObjek(REWARD)).filter(([, x]) => !x.padam && x.app);
const rm = (n) => `RM${n.toLocaleString('en-US', { minimumFractionDigits: n % 1 ? 2 : 0, maximumFractionDigits: 2 })}`;
/** "RM1,000.50", "10" atau "10,50" kepada nombor. null jika bukan jumlah yang sah. */
export function bacaRM(t) { let s = t.replace(/rm|\s/gi, ''); s = /^\d+,\d{1,2}$/.test(s) ? s.replace(',', '.') : s.replace(/,(?=\d{3}(\D|$))/g, ''); return /^\d+(\.\d{1,2})?$/.test(s) && Number(s) <= 1e6 ? Number(s) : null; }
function paparReward() {
  const simpan = bacaObjek(VIEWS), video1 = new Map(kira(aktif(), 'app', 0, simpan).senarai.map((k) => [k.nama.toLowerCase(), k]));
  const senarai = aktifReward().map(([id, x]) => { const k = video1.get(x.app.toLowerCase()); return { id, app: x.app, rm: x.rm, jumlah: k?.jumlah || 0, views: k?.views || 0, tahu: k?.tahu || 0 }; }).sort((a, b) => b.rm - a.rm || b.views - a.views || a.app.localeCompare(b.app)), tiada = senarai.filter((x) => !x.jumlah).length, besar = senarai[0]?.rm || 0;
  $('w-kosong').hidden = !!senarai.length; $('w-ada').hidden = !senarai.length; if (!senarai.length) return;
  $('w-jumlah').replaceChildren(buat('span', {}, buat('b', {}, String(senarai.length)), bahasa === 'en' && senarai.length !== 1 ? ' apps' : ' app'), ...(tiada ? [buat('span', {}, buat('b', {}, String(tiada)), ` ${tr('belum ada video')}`)] : []));
  $('w-senarai').replaceChildren(...senarai.map((x) => {
    const palang = buat('i', { className: 'r-palang', ariaHidden: 'true' }, buat('u')); palang.firstChild.style.width = `${besar ? x.rm / besar * 100 : 0}%`;
    return buat('li', {}, buat('button', { type: 'button', onclick: () => bukaReward(x.id) }, buat('span', { className: 'r-nama' }, buat('b', {}, x.app), buat('strong', {}, rm(x.rm))), palang, buat('span', { className: x.jumlah ? 'w-butir' : 'w-butir tiada' }, x.jumlah ? [video(x.jumlah), x.tahu ? tr('{0} views', ringkas(x.views)) : tr('views belum ada')].join(', ') : tr('Belum ada video'))));
  }));
}
let kiniW = null; const ralatW = (t) => { $('w-salah').textContent = t; $('w-salah').hidden = !t; };
function cipW() {
  const v = $('w-app').value.trim().toLowerCase(), ada = new Set(aktifReward().map(([, x]) => x.app.toLowerCase())), s = guna('app').filter((x) => !ada.has(x.toLowerCase())).slice(0, 12); $('w-cip').hidden = !s.length || !!kiniW; // app dalam Trend yang belum ada reward
  $('w-cip').replaceChildren(...s.map((x) => { const b = buat('button', { type: 'button', onclick: () => { $('w-app').value = x; cipW(); ralatW(''); $('w-rm').focus(); } }, x); b.setAttribute('aria-pressed', x.toLowerCase() === v); return b; }));
}
function bukaReward(id) {
  const x = id ? bacaObjek(REWARD)[id] : null; if (id && (!x || x.padam)) return; kiniW = id || null; ralatW(''); $('w-kepala').textContent = id ? tr('Ubah reward') : tr('Tambah reward'); $('w-padam').hidden = !id;
  $('w-app').value = x?.app || ''; $('w-rm').value = x ? String(x.rm) : ''; cipW(); dialogW.showModal(); dialogW.scrollTop = 0; $(id ? 'w-rm' : 'w-app').focus();
}
$('w-app').oninput = () => { cipW(); ralatW(''); }; $('w-rm').oninput = () => ralatW(''); $('w-batal').onclick = () => dialogW.close();
$('w-borang').onsubmit = (e) => {
  e.preventDefault(); const app = seragam('app', $('w-app').value), n = bacaRM($('w-rm').value), id = app.toLowerCase(), lamaId = kiniW;
  if (!app) { ralatW(tr('Tulis nama app dahulu.')); $('w-app').focus(); return; } if (n === null) { ralatW(tr('Tulis jumlah reward dalam nombor, contohnya 10 atau 10.50.')); $('w-rm').focus(); return; }
  const d0 = bacaObjek(REWARD), lama = d0[id], ganti = lama && !lama.padam && lamaId !== id; if (lamaId && ganti) { ralatW(tr('App ini sudah ada dalam senarai.')); return; }
  if (!tulis((d) => { if (lamaId && lamaId !== id) d[lamaId] = { padam: 1, m: cap(d[lamaId]) }; d[id] = { app, rm: n, m: cap(d[id]) }; }, REWARD)) return; dialogW.close();
  if (ganti) undur(tr('Reward {0} ditukar kepada {1}.', app, rm(n)), () => tulis((d) => { d[id] = { ...lama, m: cap(d[id]) }; }, REWARD));
};
$('w-padam').onclick = () => { const id = kiniW, x = bacaObjek(REWARD)[id]; dialogW.close(); tulis((d) => { d[id] = { padam: 1, m: cap(x) }; }, REWARD); undur(tr('{0} dipadam.', x.app), () => tulis((d) => { d[id] = { ...x, m: cap(d[id]) }; }, REWARD)); };
addEventListener('storage', (e) => { if ([KUNCI, VIEWS, REWARD].includes(e.key)) paparTrend(); });
addEventListener('setempat-youtube', () => { ralatViews = ''; ambilViews(true); });
export function sediaTrend(x) { undur = x.undur; }
export const tutupTrend = () => { if (dialog.open) dialog.close(); if (dialogW.open) dialogW.close(); tutupYouTube(); };
/** Dipanggil apabila Trend dibuka: views yang lebih 6 jam disegarkan, dan tajuk yang belum ada dicuba sekali lagi. */
let sudahCuba = false;
export function segarTrend() { ambilViews(); if (sudahCuba) return; sudahCuba = true; ambilTajuk(aktif().filter(([, x]) => !x.saluran).map(([k]) => k).slice(-40)); }
