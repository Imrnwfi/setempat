import { pasangBalik } from './balik.js';
import { t as tr } from './bahasa.js';
import { $, RalatPengguna, bukaVideo, kekalHidup, keBlob, keMasa, keadaan, muatTurun, namaAsas, nombor, tunjukRalat } from './util.js';
import { buatZip } from './zip.js';
import { pasangKongsi } from './kongsi.js';

const seksyen = $('video'), v = $('v-papar'), jalur = $('v-jalur');
let kongsi, kerja, nama = '', tempoh = 0, bingkai = [];

const nilai = (n) => seksyen.querySelector(`input[name=${n}]:checked`).value;
const terpilih = () => bingkai.filter((b) => b.ya);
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
  const ini = kerja = new AbortController(), jarak = Number(nilai('jarak'));
  keadaan(seksyen, 'kerja');
  jalur.replaceChildren(); jalur.scrollLeft = 0; bingkai = [];
  const bil = Math.max(1, Math.ceil((tempoh - 0.02) / jarak));
  for (let i = 0; i < bil; i++) {
    status(tr('Mengambil gambar {0} daripada {1}', i + 1, bil), i / bil);
    const t = i * jarak;
    await keMasa(v, t, ini.signal);
    const k = document.createElement('canvas');
    k.width = 224; k.height = Math.max(1, Math.round(224 * v.videoHeight / v.videoWidth));
    k.getContext('2d').drawImage(v, 0, 0, k.width, k.height);
    const el = document.createElement('label'), s = document.createElement('span'), c = document.createElement('input');
    c.type = 'checkbox';
    s.append(c, `${nombor(t)} s`); el.append(k, s); jalur.append(el);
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
    tempoh = await bukaVideo(v, fail, ini.signal);
    $('v-info').textContent = tr('{0}, {1} saat, {2} × {3} px.', fail.name, nombor(tempoh), v.videoWidth, v.videoHeight);
    await ambil();
  });
}

async function hasilkan() {
  const ini = kerja = new AbortController(), jenis = nilai('format'), ext = jenis === 'jpeg' ? 'jpg' : jenis;
  const pilihan = terpilih(), hasil = [], k = document.createElement('canvas');
  k.width = v.videoWidth; k.height = v.videoHeight;
  keadaan(seksyen, 'kerja');
  for (const [i, b] of pilihan.entries()) {
    status(tr('Menyimpan gambar {0} daripada {1}', i + 1, pilihan.length), i / pilihan.length);
    await keMasa(v, b.t, ini.signal);
    k.getContext('2d').drawImage(v, 0, 0);
    hasil.push({ nama: `${nama}-${b.t.toFixed(1).padStart(4, '0').replace('.', '_')}s.${ext}`, blob: await keBlob(k, 'image/' + jenis, 0.92) });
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
pasangBalik(['video'], seksyen);
