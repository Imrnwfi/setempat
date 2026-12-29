import { pasangBalik } from './balik.js';
import { t as tr } from './bahasa.js';
import { $, RalatPengguna, bukaVideo, kekalHidup, keBlob, keMasa, keadaan, muatTurun, namaAsas, nombor, tunjukRalat } from './util.js';
import { buatZip } from './zip.js';
import { pasangKongsi } from './kongsi.js';

const seksyen = $('video'), v = $('v-papar'), jalur = $('v-jalur');
const HAD = 20; // saat yang diambil sekali gus
let kongsi, kerja, nama = '', tempoh = 0, awal = 0, bingkai = [];

const nilai = (n) => seksyen.querySelector(`input[name=${n}]:checked`).value;
const terpilih = () => bingkai.filter((b) => b.ya);
const panjang = () => tempoh > HAD + 0.1, minit = (t) => `${Math.floor(t / 60)}:${String(Math.floor(t % 60)).padStart(2, '0')}${t % 1 ? `,${Math.round((t % 1) * 10)}` : ''}`;
const label = (t) => (tempoh > 60 ? minit(t) : `${nombor(t)} s`);
function status(teks, n) { $('v-status').textContent = teks; $('v-maju').value = n; }

function segar() {
  const n = terpilih().length, f = { jpeg: 'JPG', png: 'PNG', webp: 'WebP' }[nilai('format')];
  $('v-kira').textContent = n ? tr('{0} daripada {1} dipilih', n, bingkai.length) : tr('Tanda gambar yang awak nak');
  $('v-semua').textContent = n === bingkai.length ? tr('Nyahpilih semua') : tr('Pilih semua');
  $('v-turun').textContent = n ? tr('Muat turun {0} gambar {1}', n, f) : tr('Belum ada gambar dipilih');
  $('v-turun').disabled = $('v-kongsi').disabled = !n;
  kongsi?.semula();
}
function kini(b) {
  for (const x of bingkai) x.el.classList.toggle('kini', x === b);
  v.currentTime = b.t;
}

async function ambil() { // lukis imej kecil; imej penuh dibuat semasa muat turun
  const ini = kerja = new AbortController(), jarak = Number(nilai('jarak')), had = panjang() ? HAD : tempoh; v.pause();
  keadaan(seksyen, 'kerja');
  jalur.replaceChildren(); jalur.scrollLeft = 0; bingkai = [];
  const bil = Math.max(1, Math.ceil((had - 0.02) / jarak));
  for (let i = 0; i < bil; i++) {
    status(tr('Mengambil gambar {0} daripada {1}', i + 1, bil), i / bil);
    const t = awal + i * jarak;
    await keMasa(v, t, ini.signal);
    const k = document.createElement('canvas');
    k.width = 224; k.height = Math.max(1, Math.round(224 * v.videoHeight / v.videoWidth));
    k.getContext('2d').drawImage(v, 0, 0, k.width, k.height);
    const el = document.createElement('label'), s = document.createElement('span'), c = document.createElement('input');
    c.type = 'checkbox';
    s.append(c, label(t)); el.append(k, s); jalur.append(el);
    const b = { t, ya: false, el, tanda(ya) { b.ya = c.checked = ya; el.classList.toggle('ya', ya); } };
    c.onchange = () => { b.tanda(c.checked); kini(b); segar(); };
    bingkai.push(b);
  }
  kini(bingkai[0]); segar(); keadaan(seksyen, 'hasil');
}

async function jalankan(fn) {
  const lepas = await kekalHidup();
  try { await fn(); } catch (e) { if (!kerja?.signal.aborted) tunjukRalat(seksyen, e); } finally { lepas(); }
}
function mula() { kerja?.abort(); $('v-fail').value = ''; keadaan(seksyen, 'mula'); }

export function bukaKeGambar(fail) {
  kerja?.abort();
  const ini = kerja = new AbortController();
  return jalankan(async () => {
    status(tr('Membuka video'), 0); keadaan(seksyen, 'kerja');
    if (fail.type.startsWith('image/')) throw new RalatPengguna(tr('Fail ini gambar, bukan video.'), tr('Pilih fail MP4, MOV atau WebM.'));
    nama = namaAsas(fail.name);
    v.pause(); tempoh = await bukaVideo(v, fail, ini.signal, Infinity); awal = 0; $('v-tukar').hidden = !panjang();
    $('v-info').textContent = tr('{0}, {1} saat, {2} × {3} px.', fail.name, nombor(tempoh), v.videoWidth, v.videoHeight);
    if (panjang()) await sediaPotong(ini.signal); else await ambil();
  });
}

/* ---------- Video panjang: seret tetingkap 20 saat di atas jalur gambar ---------- */
const wadah = $('v-pilihjalur'), tetingkap = $('v-tetingkap'), luncur = $('v-mula'); let seret = null, mahu = null;
async function sediaPotong(isyarat) {
  const BIL = 8, imej = []; $('v-panjang').textContent = tr('Video ini {0}. Seret kotak kuning.', minit(Math.round(tempoh)));
  for (let i = 0; i < BIL; i++) {
    status(tr('Membuka video'), i / BIL); const k = document.createElement('canvas'); k.width = 96; k.height = 112; imej.push(k);
    try { await keMasa(v, tempoh * (i + 0.5) / BIL, isyarat); } catch (e) { isyarat.throwIfAborted(); console.warn('jalur', e); break; }
    const s = Math.max(k.width / v.videoWidth, k.height / v.videoHeight), w = v.videoWidth * s, h = v.videoHeight * s; k.getContext('2d').drawImage(v, (k.width - w) / 2, (k.height - h) / 2, w, h);
  }
  $('v-filem').replaceChildren(...imej); wadah.style.setProperty('--f', HAD / tempoh); luncur.max = Math.floor((tempoh - HAD) * 2) / 2;
  bukaPotong();
}
function bukaPotong() { keadaan(seksyen, 'potong'); mahu = null; letak(awal); }
function cari() { if (mahu === null || v.seeking) return; v.currentTime = mahu; mahu = null; } // satu carian pada satu masa, supaya gambar ikut jari
v.addEventListener('seeked', () => { if (seksyen.dataset.keadaan === 'potong') cari(); });
function letak(t) {
  awal = Math.min(Number(luncur.max), Math.max(0, Math.round(t * 2) / 2)); luncur.value = awal; const teks = tr('{0} hingga {1}', minit(awal), minit(awal + HAD));
  luncur.setAttribute('aria-valuetext', teks); $('v-julat').textContent = teks; wadah.style.setProperty('--p', Number(luncur.max) ? awal / Number(luncur.max) : 0); henti(); mahu = awal; cari();
}
const labelMain = () => { $('v-main').textContent = v.paused ? tr('Tonton') : tr('Berhenti'); }, henti = () => { v.pause(); labelMain(); };
wadah.addEventListener('pointerdown', (e) => {
  if (e.button || seret || !e.isPrimary) return; const r = tetingkap.getBoundingClientRect(), dalam = e.clientX >= r.left && e.clientX <= r.right; seret = { p: e.pointerId, dx: dalam ? e.clientX - r.left : r.width / 2 }; wadah.setPointerCapture(e.pointerId); luncur.focus({ preventScroll: true }); if (!dalam) alih(e);
});
function alih(e) { const r = wadah.getBoundingClientRect(), ruang = r.width - tetingkap.offsetWidth; letak(ruang > 0 ? (e.clientX - r.left - seret.dx) / ruang * Number(luncur.max) : 0); }
wadah.addEventListener('pointermove', (e) => { if (seret?.p === e.pointerId) alih(e); });
for (const n of ['pointerup', 'pointercancel']) wadah.addEventListener(n, (e) => { if (seret?.p === e.pointerId) seret = null; });
luncur.oninput = () => letak(Number(luncur.value));
$('v-undur').onclick = () => letak(awal - 1); $('v-maju1').onclick = () => letak(awal + 1);
$('v-main').onclick = async () => { if (!v.paused) { henti(); return; } mahu = null; v.currentTime = awal; try { await v.play(); } catch (e) { console.warn('main', e); } labelMain(); };
v.addEventListener('timeupdate', () => { if (seksyen.dataset.keadaan === 'potong' && !v.paused && v.currentTime >= awal + HAD) { henti(); mahu = awal; cari(); } });
v.addEventListener('ended', labelMain); addEventListener('hashchange', () => { if (!v.paused) henti(); });
$('v-guna').onclick = () => jalankan(ambil); $('v-tukar').onclick = bukaPotong;

async function hasilkan() {
  const ini = kerja = new AbortController(), jenis = nilai('format'), ext = jenis === 'jpeg' ? 'jpg' : jenis;
  const pilihan = terpilih(), hasil = [], k = document.createElement('canvas');
  k.width = v.videoWidth; k.height = v.videoHeight;
  keadaan(seksyen, 'kerja');
  for (const [i, b] of pilihan.entries()) {
    status(tr('Menyimpan gambar {0} daripada {1}', i + 1, pilihan.length), i / pilihan.length);
    await keMasa(v, b.t, ini.signal);
    k.getContext('2d').drawImage(v, 0, 0);
    hasil.push({ nama: `${nama}-${b.t.toFixed(1).padStart(tempoh >= 100 ? 5 : 4, '0').replace('.', '_')}s.${ext}`, blob: await keBlob(k, 'image/' + jenis, 0.92) });
  }
  keadaan(seksyen, 'hasil');
  return hasil;
}
async function simpan() {
  const hasil = await hasilkan();
  if (hasil.length === 1) muatTurun(hasil[0].blob, hasil[0].nama);
  else muatTurun(await buatZip(hasil), `${nama}-gambar.zip`);
}
// Kongsi menghantar gambar terus, bukan ZIP, supaya boleh masuk galeri atau WhatsApp.
kongsi = pasangKongsi($('v-kongsi'), async () => { let h = null; await jalankan(async () => { h = await hasilkan(); }); return h; });

$('v-fail').onchange = (e) => e.target.files[0] && bukaKeGambar(e.target.files[0]);
$('v-semua').onclick = () => { const ya = terpilih().length < bingkai.length; bingkai.forEach((b) => b.tanda(ya)); segar(); };
$('v-batal').onclick = mula;
$('v-turun').onclick = () => jalankan(simpan);
for (const b of seksyen.querySelectorAll('[data-semula]')) b.onclick = mula;
for (const r of seksyen.querySelectorAll('input[name=jarak]')) r.onchange = () => jalankan(ambil);
for (const r of seksyen.querySelectorAll('input[name=format]')) r.onchange = segar;
// Safari tak boleh menulis WebP: sorokkan pilihan itu.
{ const k = document.createElement('canvas'); k.width = k.height = 1; $('v-webp').hidden = !k.toDataURL('image/webp').startsWith('data:image/webp'); }
pasangBalik(['video'], seksyen, (k) => { if (k !== 'hasil' || !panjang()) return false; bukaPotong(); return true; }); // video panjang: dari hasil kembali ke pilihan bahagian dahulu
