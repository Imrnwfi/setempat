import { $, RalatPengguna, bukaVideo, kekalHidup, keBlob, keMasa, keadaan, muatTurun, nafas, namaAsas, nombor, tunjukRalat } from './util.js';
import { SISI, sediaModel, topeng } from './model.js';

const seksyen = $('latar'), asal = $('l-asal'), potong = $('l-potong');
const MAKS_PIKSEL = 16e6;     // had kanvas Safari di iPhone
const MAKS_PAPAR = 1200, MAKS_VIDEO = 1280, TOPENG_SESAAT = 12;
const safari = /^((?!chrome|chromium|android|crios|fxios|edg).)*safari/i.test(navigator.userAgent);
let kerja, semasa, warna = '';

const kanvas = (w, h) => Object.assign(document.createElement('canvas'), { width: Math.max(1, Math.round(w)), height: Math.max(1, Math.round(h)) });
const muat = (w, h, maks) => { const k = Math.min(1, maks / Math.max(w, h)); return [Math.round(w * k), Math.round(h * k)]; };
// Tajamkan sempadan: model memberi tepi yang lembut kerana resolusinya kecil.
const TAJAM = Uint8ClampedArray.from({ length: 256 }, (_, i) => { const t = Math.min(1, Math.max(0, (i / 255 - 0.2) / 0.6)); return t * t * (3 - 2 * t) * 255; });

function topengKanvas(nilai, jadual) {
  const k = kanvas(SISI, SISI), c = k.getContext('2d'), d = c.createImageData(SISI, SISI);
  for (let i = 0; i < nilai.length; i++) d.data[i * 4 + 3] = jadual ? jadual[nilai[i]] : nilai[i];
  c.putImageData(d, 0, 0);
  return k;
}

/** Lukis sumber, potong ikut topeng, kemudian isi latar di belakangnya. */
function gubah(k, sumber, topengK, latar) {
  const c = k.getContext('2d');
  c.globalCompositeOperation = 'copy';
  c.imageSmoothingQuality = 'high';
  c.drawImage(sumber, 0, 0, k.width, k.height);
  c.globalCompositeOperation = 'destination-in';
  c.drawImage(topengK, 0, 0, k.width, k.height);
  if (latar) { c.globalCompositeOperation = 'destination-over'; c.fillStyle = latar; c.fillRect(0, 0, k.width, k.height); }
  c.globalCompositeOperation = 'source-over';
}

function topengHalus(nilai, w, h) { // besarkan dahulu, baru tajamkan
  const k = kanvas(w, h), c = k.getContext('2d', { willReadFrequently: true });
  c.imageSmoothingQuality = 'high';
  c.drawImage(topengKanvas(nilai), 0, 0, k.width, k.height);
  const d = c.getImageData(0, 0, k.width, k.height);
  for (let i = 3; i < d.data.length; i += 4) d.data[i] = TAJAM[d.data[i]];
  c.putImageData(d, 0, 0);
  return k;
}

function sediaPentas(w, h) {
  const [a, b] = muat(w, h, MAKS_PAPAR);
  for (const k of [asal, potong]) { k.width = a; k.height = b; }
  $('l-banding').style.setProperty('--nisbah', w / h);
}
function geser(v) { $('l-geser').value = v; $('l-banding').style.setProperty('--geser', v + '%'); }
function status(teks, nilai, nota = '') {
  $('l-status').textContent = teks; $('l-nota').textContent = nota;
  if (nilai == null) $('l-maju').removeAttribute('value'); else $('l-maju').value = nilai;
}

async function gambar(fail, isyarat) {
  let bmp;
  try { bmp = await createImageBitmap(fail); } catch {
    throw new RalatPengguna('Gambar ini tak dapat dibuka.', 'Cuba gambar JPG, PNG atau WebP. Gambar HEIC dari iPhone perlu ditukar kepada JPG dahulu di pelayar ini.');
  }
  const k = Math.min(1, Math.sqrt(MAKS_PIKSEL / (bmp.width * bmp.height)));
  const w = Math.floor(bmp.width * k), h = Math.floor(bmp.height * k);
  sediaPentas(w, h); geser(100);
  asal.getContext('2d').drawImage(bmp, 0, 0, asal.width, asal.height);
  keadaan(seksyen, 'kerja');
  const nilai = await topeng(bmp);
  isyarat.throwIfAborted();
  const halus = topengHalus(nilai, potong.width, potong.height);
  semasa = {
    jenis: 'gambar', nama: namaAsas(fail.name),
    lukis: () => gubah(potong, asal, halus, warna),
    simpan: async () => {
      const penuh = kanvas(w, h);
      gubah(penuh, bmp, topengHalus(nilai, w, h), warna);
      muatTurun(await keBlob(penuh, 'image/png'), `${semasa.nama}-tanpa-latar.png`);
    },
    tutup: () => bmp.close(),
  };
  $('l-info').textContent = `${fail.name}, ${w} × ${h} px.`;
}

async function video(fail, isyarat) {
  const v = document.createElement('video');
  Object.assign(v, { muted: true, playsInline: true, preload: 'auto' });
  const tempoh = await bukaVideo(v, fail, isyarat);
  const bil = Math.max(1, Math.ceil(tempoh * TOPENG_SESAAT)), senarai = [];
  sediaPentas(v.videoWidth, v.videoHeight); geser(50);
  asal.getContext('2d').drawImage(v, 0, 0, asal.width, asal.height);
  keadaan(seksyen, 'kerja');
  await sediaModel();
  const nota = 'Biarkan halaman ini terbuka. Video ambil masa lebih lama daripada gambar.';
  for (let i = 0; i < bil; i++) {
    await keMasa(v, Math.min((i + 0.5) / TOPENG_SESAAT, Math.max(0, tempoh - 0.02)), isyarat);
    const t = topengKanvas(await topeng(v), TAJAM);
    senarai.push(t);
    asal.getContext('2d').drawImage(v, 0, 0, asal.width, asal.height);
    gubah(potong, v, t, '');
    status(`${i + 1} daripada ${bil} bingkai siap`, (i + 1) / bil, nota);
    await nafas(); isyarat.throwIfAborted();
  }
  const campur = kanvas(SISI, SISI), cc = campur.getContext('2d');
  const topengPada = (t) => { // campur dua topeng terdekat supaya gerakan licin
    const p = Math.max(0, Math.min(bil - 1, t * TOPENG_SESAAT - 0.5)), a = Math.floor(p), f = p - a;
    cc.globalCompositeOperation = 'copy'; cc.globalAlpha = 1 - f; cc.drawImage(senarai[a], 0, 0);
    if (f > 0) { cc.globalCompositeOperation = 'lighter'; cc.globalAlpha = f; cc.drawImage(senarai[a + 1], 0, 0); }
    return campur;
  };
  let bingkai, sasaran = null;
  const lukis = () => {
    const t = topengPada(v.currentTime);
    if (sasaran) gubah(sasaran, v, t, warna);
    asal.getContext('2d').drawImage(v, 0, 0, asal.width, asal.height);
    gubah(potong, v, t, warna);
  };
  const ulang = () => { lukis(); bingkai = requestAnimationFrame(ulang); };
  let audio;
  semasa = {
    jenis: 'video', nama: namaAsas(fail.name), lukis,
    simpan: (isy) => rakam(isy),
    tutup: () => { cancelAnimationFrame(bingkai); v.pause(); URL.revokeObjectURL(v.src); v.removeAttribute('src'); audio?.ctx.close(); },
  };
  async function rakam(isy) {
    const mime = pilihMime(!warna);
    const [w, h] = muat(v.videoWidth, v.videoHeight, MAKS_VIDEO).map((n) => n - (n % 2));
    v.pause(); v.loop = false;
    await keMasa(v, 0, isy);
    sasaran = kanvas(w, h); lukis();
    const aliran = sasaran.captureStream(30);
    try {
      audio ??= (() => { const ctx = new AudioContext(), d = ctx.createMediaStreamDestination(); ctx.createMediaElementSource(v).connect(d); return { ctx, d }; })();
      await audio.ctx.resume(); v.muted = false;
      audio.d.stream.getAudioTracks().forEach((t) => aliran.addTrack(t));
    } catch (e) { console.warn('Tanpa bunyi', e); }
    const cebis = [], r = new MediaRecorder(aliran, { mimeType: mime, videoBitsPerSecond: 8e6 });
    r.ondataavailable = (e) => e.data.size && cebis.push(e.data);
    try {
      await new Promise((ok, gagal) => {
        const batal = () => gagal(isy.reason);
        isy.addEventListener('abort', batal, { once: true });
        r.onerror = (e) => gagal(e.error || new Error('rakam')); r.onstop = ok;
        v.onended = () => setTimeout(() => r.state !== 'inactive' && r.stop(), 80);
        v.ontimeupdate = () => status('Menyimpan video', v.currentTime / tempoh, 'Biarkan halaman ini terbuka sehingga siap.');
        r.start(500);
        v.play().catch(gagal);
      });
    } finally {
      if (r.state !== 'inactive') r.stop();
      v.onended = v.ontimeupdate = null; sasaran = null; v.muted = true; v.loop = true;
      aliran.getVideoTracks().forEach((t) => t.stop());
      v.play().catch(() => {});
    }
    muatTurun(new Blob(cebis, { type: mime.split(';')[0] }), `${semasa.nama}-tanpa-latar.${mime.includes('mp4') ? 'mp4' : 'webm'}`);
  }
  v.loop = true; v.currentTime = 0; v.play().catch(() => {}); ulang();
  $('l-info').textContent = `${fail.name}, ${nombor(tempoh)} saat.`;
}

function pilihMime(lutsinar) {
  const webm = ['video/webm;codecs=vp9,opus', 'video/webm;codecs=vp8,opus', 'video/webm'];
  const mp4 = ['video/mp4;codecs=avc1.640028,mp4a.40.2', 'video/mp4;codecs=avc1.42E01F,mp4a.40.2', 'video/mp4'];
  const senarai = lutsinar ? (safari ? [] : webm) : [...mp4, ...webm];
  return typeof MediaRecorder === 'undefined' ? undefined : senarai.find((m) => MediaRecorder.isTypeSupported(m));
}

function segar() {
  semasa.lukis();
  const vid = semasa.jenis === 'video', mime = vid && pilihMime(!warna);
  const jenis = vid ? (mime ? (mime.includes('mp4') ? 'video MP4' : 'video WebM') : 'video') : 'PNG';
  $('l-turun').textContent = `Muat turun ${jenis}`;
  $('l-turun').disabled = vid && !mime;
  const a = $('l-amaran');
  a.hidden = !vid || (!!mime && !!warna);
  a.textContent = mime ? 'Video lutsinar disimpan sebagai WebM dan tak semua app boleh membukanya. Pilih warna latar jika video nak terus dikongsi.'
    : warna ? 'Pelayar ini tak boleh menyimpan video. Cuba Chrome.' : 'Pelayar ini tak boleh menyimpan video lutsinar. Pilih warna latar, atau guna Chrome.';
}

function tetapkanWarna(w, lain) {
  warna = w;
  for (const b of $('l-warna').querySelectorAll('button')) b.setAttribute('aria-pressed', !lain && b.dataset.w === w);
  $('l-warnalain').parentElement.classList.toggle('aktif', !!lain);
  if (semasa) segar();
}

function tutup() { kerja?.abort(); kerja = undefined; semasa?.tutup(); semasa = undefined; $('l-fail').value = ''; }
function mula() { tutup(); keadaan(seksyen, 'mula'); }

export async function bukaLatar(fail) {
  tutup(); tetapkanWarna('');
  const ini = kerja = new AbortController(), lepas = await kekalHidup();
  for (const k of [asal, potong]) k.width = k.width;
  status('Membuang latar', null, 'Kali pertama lebih lama kerana alat ini perlu dimuat turun sekali.');
  try {
    const t = fail.type, ext = /\.(mp4|mov|webm|m4v|mkv|3gp)$/i.test(fail.name);
    if (t.startsWith('image/')) await gambar(fail, ini.signal);
    else if (t.startsWith('video/') || ext) await video(fail, ini.signal);
    else throw new RalatPengguna('Fail ini bukan gambar atau video.', 'Pilih fail JPG, PNG, WebP, MP4, MOV atau WebM.');
    geser(50); segar(); keadaan(seksyen, 'hasil');
  } catch (e) { if (!ini.signal.aborted) tunjukRalat(seksyen, e); } finally { lepas(); }
}

$('l-fail').onchange = (e) => e.target.files[0] && bukaLatar(e.target.files[0]);
$('l-geser').oninput = (e) => geser(e.target.value);
$('l-batal').onclick = () => { if (semasa) { kerja?.abort(); } else mula(); };
$('l-warna').onclick = (e) => { const b = e.target.closest('button'); if (b) tetapkanWarna(b.dataset.w); };
$('l-warnalain').oninput = $('l-warnalain').onclick = (e) => tetapkanWarna(e.target.value, true);
for (const b of seksyen.querySelectorAll('[data-semula]')) b.onclick = mula;
$('l-turun').onclick = async () => {
  const ini = kerja = new AbortController(), vid = semasa.jenis === 'video', lepas = await kekalHidup();
  if (vid) { status('Menyimpan video', 0); keadaan(seksyen, 'kerja'); }
  $('l-turun').disabled = true;
  try { await semasa.simpan(ini.signal); keadaan(seksyen, 'hasil'); } catch (e) {
    if (ini.signal.aborted) { if (semasa) keadaan(seksyen, 'hasil'); } else tunjukRalat(seksyen, e);
  } finally { $('l-turun').disabled = false; lepas(); }
};
