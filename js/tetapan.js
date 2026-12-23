// Tetapan: semua sambungan luar dan versi app di satu tempat. Borang sambungan kekal dalam alat masing-masing.
import { t as tr } from './bahasa.js';
import { $, bukaBorang, muatTurun, RalatPengguna, nombor } from './util.js';
import { cariYouTube } from './carian.js';
import { bacaSalinan, buatSalinan, pulihSalinan } from './salinan.js';
import { aturKunci, statusKunci } from './kongsi-data.js';
import { lapang, muatSemula, semakVersi } from './kemaskini.js';
import { paparJaga } from './jaga.js';
import { selarasSekarang, statusSelaras } from './invois.js';
import { alamatAi, bukaSambungAi, putusAi, semakAi } from './jana.js';
import { bukaYouTube, kunciYouTube, putusYouTube, semakYouTube } from './youtube.js';
import { bukaTelegram, channel, putusTelegram } from './telegram.js';
import { akaunAuphonic, putusAuphonic, semakAuphonic } from './noise.js';

const buat = (n, sifat = {}, ...anak) => { const e = Object.assign(document.createElement(n), sifat); e.append(...anak.filter(Boolean)); return e; };
const keadaan = { awan: null, suara: null, video: null }; // null: belum disemak, { baik, teks }
let buka = false, giliran = 0;
const mesej = (e) => { if (e instanceof RalatPengguna) return `${e.message} ${e.cara || ''}`.trim(); console.warn(e); return tr('Tak menjadi. Cuba lagi.'); };

const terbuka = new Map(); // sambungan yang elok dilipat jadi satu baris sehingga ditekan
function kad({ tajuk, guna, ada, s, butiran = [], aksi, tambah, perlu }) {
  const jenis = !ada ? 'tiada' : !s ? 'sedang' : s.baik ? 'baik' : 'salah', teks = !ada ? tr('Belum disambung') : !s ? tr('Menyemak') : s.baik ? tr('Disambungkan') : tr('Ada masalah');
  const kepala = [buat('h2', {}, tajuk), buat('span', { className: `e-status ${jenis}` }, teks)], isi = [buat('p', { className: 'malap' }, guna),
    ...butiran.filter(Boolean).map((b) => buat('p', { className: 'e-butir' }, b)), ada && s && !s.baik && buat('p', { className: 'salah', role: 'alert' }, s.teks), buat('div', { className: 's-pautan' }, ...aksi), tambah].filter(Boolean);
  if (jenis !== 'baik' && jenis !== 'sedang') return buat('section', { className: 'e-kad' }, buat('div', { className: 'e-atas' }, ...kepala), ...isi);
  const d = buat('details', { open: terbuka.get(tajuk) ?? !!perlu }, buat('summary', { className: 'e-atas' }, ...kepala), ...isi); d.firstChild.onclick = () => terbuka.set(tajuk, !d.open);
  return buat('section', { className: 'e-kad lipat' }, d);
}
const pautan = (teks, href, onclick) => buat('a', { className: 'pautan', href, onclick: onclick || null }, teks), butang = (teks, onclick) => buat('button', { type: 'button', className: 'pautan', onclick }, teks);
function putus(fn) { // dua tekanan supaya tak terputus secara tak sengaja
  let masa = 0; const b = butang(tr('Putuskan'), () => { if (masa) { clearTimeout(masa); fn(); papar(); return; } b.textContent = tr('Tekan lagi untuk putuskan'); masa = setTimeout(() => { masa = 0; b.textContent = tr('Putuskan'); }, 4000); }); b.classList.add('e-putus'); return b;
}
/** Suis: key sambungan dikongsi dengan device lain melalui repo private. */
function suisKunci() {
  const k = statusKunci(), i = buat('input', { type: 'checkbox', checked: k.hidup, id: 'e-suiskunci', onchange: () => { try { aturKunci(i.checked); } catch { i.checked = !i.checked; return; } papar(); selarasSekarang(); } }); i.setAttribute('role', 'switch');
  return buat('label', { className: 'e-suis' }, buat('span', {}, buat('b', {}, tr('Selaraskan sambungan')), buat('small', {}, k.hidup ? tr('Cloudflare, YouTube dan Auphonic sama di semua device yang suisnya hidup. Putuskan di sini, semua turut terputus.') : k.adaJauh ? tr('Sambungan dari device lain sudah ada. Hidupkan untuk guna di sini.') : tr('Guna Cloudflare, YouTube dan Auphonic di device lain tanpa isi semula. Key dikunci dengan kata laluan selaras.'))), i);
}
function papar() {
  if (!buka) return; const g = statusSelaras(), ai = alamatAi(), au = akaunAuphonic(), tg = channel();
  $('e-senarai').replaceChildren(
    kad({ tajuk: 'GitHub', guna: tr('Selaraskan invoice, jadual, templat dan tetapan antara device.'), ada: g.ada, s: g.sedang ? null : { baik: !g.ralat, teks: g.ralat }, butiran: g.ada ? [g.tempat, !g.ralat && g.teks] : [],
      aksi: g.ada ? [butang(tr('Selaraskan sekarang'), selarasSekarang), pautan(tr('Urus'), '#invois/selaras')] : [pautan(tr('Sambung'), '#invois/selaras')], tambah: g.ada && suisKunci(), perlu: g.ada && !statusKunci().hidup }),
    kad({ tajuk: 'Cloudflare', guna: tr('Untuk Jana Gambar, Tag YouTube, Telegram dan Suara AI.'), ada: !!ai, s: keadaan.awan, butiran: ai ? [ai, keadaan.awan?.baik && keadaan.awan.teks] : [],
      aksi: ai ? [butang(tr('Semak'), semakAwan), putus(() => { putusAi(); keadaan.awan = null; })] : [pautan(tr('Sambung'), '#jana', bukaSambungAi)] }),
    kad({ tajuk: 'YouTube', guna: tr('Untuk views, tajuk dan tarikh video dalam Trend.'), ada: !!kunciYouTube(), s: keadaan.video, butiran: [],
      aksi: kunciYouTube() ? [butang(tr('Semak'), semakVideo), putus(() => { putusYouTube(); keadaan.video = null; })] : [butang(tr('Sambung'), bukaYouTube)] }),
    kad({ tajuk: 'Auphonic', guna: tr('Untuk Buang Noise.'), ada: !!au, s: keadaan.suara, butiran: [keadaan.suara?.baik && keadaan.suara.teks],
      aksi: au ? [butang(tr('Semak'), semakSuara), putus(() => { putusAuphonic(); keadaan.suara = null; })] : [pautan(tr('Sambung'), '#noise')] }),
    kad({ tajuk: 'Telegram', guna: tr('Untuk simpan skrip Rakam Suara dalam channel awak.'), ada: !!tg, s: { baik: true }, butiran: tg ? [tg.nama] : [],
      aksi: tg ? [butang(tr('Tukar channel'), () => bukaTelegram(papar)), putus(putusTelegram)] : [butang(tr('Sambung'), () => bukaTelegram(papar))] }));
}
async function semakAwan() {
  const no = ++giliran; keadaan.awan = null; papar(); let h;
  try { await semakAi(); h = { baik: true, teks: await cariYouTube(['kwsp']).then((x) => (x[0]?.length ? tr('Carian YouTube berfungsi.') : tr('Carian YouTube tak menjawab. Jana Gambar masih boleh digunakan.')), (e) => (e.message === 'lama' ? tr('Carian YouTube belum ada dalam worker awak.') : tr('Carian YouTube tak menjawab. Jana Gambar masih boleh digunakan.'))) }; } catch (e) { h = { baik: false, teks: mesej(e) }; }
  if (no === giliran && alamatAi()) { keadaan.awan = h; papar(); }
}
async function semakVideo() {
  keadaan.video = null; papar(); let h; try { await semakYouTube(); h = { baik: true }; } catch (e) { h = { baik: false, teks: mesej(e) }; }
  if (kunciYouTube()) { keadaan.video = h; papar(); }
}
async function semakSuara() {
  keadaan.suara = null; papar(); let h;
  try { const a = await semakAuphonic(), n = Number(a?.credits); h = { baik: true, teks: Number.isFinite(n) ? tr('Baki Auphonic: {0} jam.', nombor(n, 1)) : '' }; } catch (e) { h = { baik: false, teks: e.kunci ? tr('API key ini tak diterima. Putuskan, kemudian sambung semula dengan key baharu.') : mesej(e) }; }
  if (akaunAuphonic()) { keadaan.suara = h; papar(); }
}
/* ---------- Salinan data ---------- */
const AKHIR = 'setempat-salinan-masa', dua = (n) => String(n).padStart(2, '0'), tarikh = (t) => { const d = new Date(t); return `${dua(d.getDate())}/${dua(d.getMonth() + 1)}/${d.getFullYear()}, ${dua(d.getHours())}:${dua(d.getMinutes())}`; };
const nota = (t, salah) => { $('e-notasalinan').hidden = !t; $('e-notasalinan').textContent = t; $('e-notasalinan').className = salah ? 'salah' : 'malap'; };
function paparAkhir() { let t = 0; try { t = Number(localStorage.getItem(AKHIR)); } catch { /* simpanan disekat */ } $('e-salinanakhir').hidden = !t; $('e-salinanakhir').textContent = t ? tr('Salinan terakhir: {0}', tarikh(t)) : ''; }
$('e-salin').onclick = async () => {
  const b = $('e-salin'); b.disabled = true; nota('');
  try { const d = new Date(), f = await buatSalinan(); muatTurun(f, `Setempat-salinan-${d.getFullYear()}-${dua(d.getMonth() + 1)}-${dua(d.getDate())}.json`); localStorage.setItem(AKHIR, Date.now()); paparAkhir(); nota(tr('Fail disimpan dalam Download. Ia tak berkunci dan ada maklumat pelanggan, jadi simpan di tempat peribadi, contohnya Google Drive awak.')); } catch (e) { nota(mesej(e), true); }
  b.disabled = false;
};
// Peringatan di skrin utama selepas 30 hari tanpa salinan. "Nanti" menangguhkannya seminggu.
const MULA = 'setempat-salinan-mula', NANTI = 'setempat-salinan-nanti', SEBULAN = 30 * 864e5;
export function ingatSalinan() {
  let n = 0; try {
    const kini = Date.now(), ambil = (k) => Number(localStorage.getItem(k)) || 0; if (!ambil(MULA)) localStorage.setItem(MULA, kini);
    const asas = Math.max(ambil(AKHIR), ambil(MULA)), ada = ['trend', 'jadual', 'reward', 'skrip-senarai', 'paid'].some((k) => (localStorage.getItem(`setempat-${k}`) || '').length > 2); if (ada && kini - asas >= SEBULAN && kini >= ambil(NANTI)) n = Math.floor((kini - asas) / 864e5);
  } catch { /* simpanan disekat */ }
  $('u-salinan').hidden = !n; if (n) $('u-tekssalinan').textContent = tr('Dah {0} hari tak simpan salinan data.', n);
}
$('u-nanti').onclick = () => { try { localStorage.setItem(NANTI, Date.now() + 7 * 864e5); } catch { /* simpanan disekat */ } $('u-salinan').hidden = true; };
$('u-simpan').onclick = () => { $('u-salinan').hidden = true; location.hash = 'tetapan'; setTimeout(() => { $('e-salin').scrollIntoView({ block: 'center' }); $('e-salin').click(); }, 60); };
let akanPulih = null; const sah = $('e-sahpulih');
$('e-pulih').onclick = () => { nota(''); $('e-failsalinan').click(); };
$('e-failsalinan').onchange = async (e) => {
  const f = e.target.files[0]; e.target.value = ''; if (!f) return;
  try { const x = akanPulih = await bacaSalinan(f); $('e-isipulih').textContent = [tr('Dibuat {0}.', tarikh(x.masa)), tr('Ada {0} video Trend, {1} app Referral, {2} idea, {3} hari rekod views dan {4} invoice.', x.video, x.app, x.jadual, x.hari, x.invois)].join(' '); bukaBorang(sah); } catch (x) { nota(mesej(x), true); }
};
$('e-batalpulih').onclick = () => sah.close(); sah.onclick = (e) => { if (e.target === sah) sah.close(); };
$('e-terus').onclick = async () => {
  $('e-terus').disabled = true; try { await pulihSalinan(akanPulih); sessionStorage.setItem('setempat-pulih', '1'); location.reload(); } catch (e) { sah.close(); nota(e?.name === 'QuotaExceededError' ? tr('Ruang telefon penuh, jadi salinan tak dapat dipulihkan sepenuhnya.') : mesej(e), true); } $('e-terus').disabled = false;
};
try { if (sessionStorage.getItem('setempat-pulih')) { sessionStorage.removeItem('setempat-pulih'); nota(tr('Salinan sudah dipulihkan.')); } } catch { /* simpanan disekat */ }
paparAkhir();
$('e-semak').onclick = async () => {
  const b = $('e-semak'); b.disabled = true; $('e-notaversi').textContent = tr('Menyemak');
  try { const v = await semakVersi(); $('e-versi').textContent = v.kini; $('e-notaversi').textContent = !v.baharu ? tr('App ini sudah versi terkini.') : lapang() ? tr('Versi baharu dijumpai. App dimuat semula.') : tr('Versi baharu dijumpai. Simpan kerja awak dahulu, kemudian tekan Kemas kini di atas.'); if (v.baharu && !lapang()) $('kemaskini').hidden = false; else if (v.baharu && !await muatSemula()) throw new Error('muat semula'); } catch { $('e-notaversi').textContent = tr('Tak dapat semak. Pastikan ada internet.'); }
  b.disabled = false;
};
addEventListener('setempat-status', papar);
addEventListener('setempat-youtube', () => { if (buka) semakVideo(); });
/** Dipanggil setiap kali skrin dibuka atau ditinggalkan. */
export function modTetapan(x) {
  const baru = x && !buka; buka = x; if (!baru) return;
  $('e-notaversi').textContent = ''; paparJaga(); semakVersi().then((v) => { $('e-versi').textContent = v.asal; }, () => {});
  papar(); if (alamatAi()) semakAwan(); if (kunciYouTube()) semakVideo(); if (akaunAuphonic()) semakSuara();
}
