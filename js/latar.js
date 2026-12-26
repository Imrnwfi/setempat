import { pasangBalik } from './balik.js';
import { t as tr } from './bahasa.js';
import { getar, sapu } from './sentuhan.js';
import { $, RalatPengguna, bakiMasa, bukaVideo, kekalHidup, keBlob, keMasa, keadaan, muatTurun, nafas, namaAsas, nombor, tunjukRalat } from './util.js';
import { topeng } from './model.js';
import { pasangKongsi } from './kongsi.js';
import { bersihPantulan, kesanWarna, kunciVideo, topengWarna } from './kunci.js';

const seksyen = $('latar'), asal = $('l-asal'), potong = $('l-potong'), banding = $('l-banding'), berus = $('l-berus');
const MAKS_PIKSEL = 12e6, MAKS_TOPENG = 2048, MAKS_PAPAR = 1200, MAKS_VIDEO = 1280, TOPENG_SESAAT = 12;
const safari = /^((?!chrome|chromium|android|crios|fxios|edg).)*safari/i.test(navigator.userAgent);
let kerja, semasa, warna = '';

const kanvas = (w, h) => Object.assign(document.createElement('canvas'), { width: Math.max(1, Math.round(w)), height: Math.max(1, Math.round(h)) });
const muat = (w, h, maks) => { const k = Math.min(1, maks / Math.max(w, h)); return [Math.round(w * k), Math.round(h * k)]; };
const salin = (s, w, h) => { const k = kanvas(w, h), c = k.getContext('2d', { willReadFrequently: true }); c.imageSmoothingQuality = 'high'; c.drawImage(s, 0, 0, k.width, k.height); return k; };
const lengkung = (a, b) => Uint8ClampedArray.from({ length: 256 }, (_, i) => { const t = Math.min(1, Math.max(0, (i / 255 - a) / (b - a))); return t * t * (3 - 2 * t) * 255; });
const TAJAM = { pantas: lengkung(0.2, 0.8), halus: lengkung(0.08, 0.88) };
const kepekaan = () => $('l-peka').value / 100;

function topengKanvas({ nilai, sisi, nama }) {
  const k = kanvas(sisi, sisi), c = k.getContext('2d'), d = c.createImageData(sisi, sisi);
  for (let i = 0; i < nilai.length; i++) d.data[i * 4 + 3] = nama ? TAJAM[nama][nilai[i]] : nilai[i];
  c.putImageData(d, 0, 0);
  return k;
}

/** Lukis sumber, potong ikut topeng (jika ada), kemudian isi latar di belakangnya. */
function gubah(k, sumber, topengK, latar) {
  const c = k.getContext('2d');
  c.globalCompositeOperation = 'copy';
  c.imageSmoothingQuality = 'high';
  c.drawImage(sumber, 0, 0, k.width, k.height);
  if (topengK) { c.globalCompositeOperation = 'destination-in'; c.drawImage(topengK, 0, 0, k.width, k.height); }
  if (latar) { c.globalCompositeOperation = 'destination-over'; c.fillStyle = latar; c.fillRect(0, 0, k.width, k.height); }
  c.globalCompositeOperation = 'source-over';
}

function sediaPentas(w, h) {
  const [a, b] = muat(w, h, MAKS_PAPAR);
  for (const k of [asal, potong]) { k.width = a; k.height = b; }
  banding.style.setProperty('--nisbah', w / h);
}
let tuju = null, hentiSapu = () => {}; // selepas siap, latar lama disapu pergi sekali
function geser(v) { $('l-geser').value = v; banding.style.setProperty('--geser', v + '%'); }
function status(teks, nilai, nota = '') {
  if ($('l-status').textContent !== teks) $('l-status').textContent = teks;
  $('l-nota').textContent = nota;
  if (nilai == null) $('l-maju').removeAttribute('value'); else $('l-maju').value = nilai;
}
const maklum = (m) => {
  if (m.maju) status(tr('Memuat turun alat, {0} daripada {1} MB', Math.round(m.maju[0] / 1e6), Math.round(m.maju[1] / 1e6)), m.maju[0] / m.maju[1], tr('Sekali sahaja. Lain kali alat ini terus sedia, walaupun tanpa internet.'));
  else status(tr('Mencari objek utama'), null, tr('Biasanya beberapa saat, lebih lama di telefon lama.'));
};

/* ---------- Gambar ---------- */
async function bukaGambar(fail) {
  let bmp;
  try { bmp = await createImageBitmap(fail); } catch {
    throw new RalatPengguna(tr('Gambar ini tak dapat dibuka.'), tr('Cuba gambar JPG, PNG atau WebP. Gambar HEIC dari iPhone perlu ditukar kepada JPG dahulu di pelayar ini.'));
  }
  const k = Math.min(1, Math.sqrt(MAKS_PIKSEL / (bmp.width * bmp.height))), w = Math.floor(bmp.width * k), h = Math.floor(bmp.height * k);
  sediaPentas(w, h);
  asal.getContext('2d').drawImage(bmp, 0, 0, asal.width, asal.height);
  const [mw, mh] = muat(w, h, MAKS_TOPENG);
  let objek, dasar, depan = null, kerjaK = kanvas(mw, mh);
  const calit = [];

  function binaDepan() { // salinan gambar tanpa pantulan warna latar
    depan = null;
    if (g.cara === 'warna' && g.kunci.tepu) { depan = salin(bmp, w, h); bersihPantulan(depan, g.kunci, kepekaan()); }
  }
  function satuCalit(c, s) {
    c.lineWidth = s.saiz * c.canvas.width; c.lineCap = c.lineJoin = 'round';
    c.beginPath();
    s.titik.forEach(([x, y], i) => (i ? c.lineTo(x * c.canvas.width, y * c.canvas.height) : c.moveTo(x * c.canvas.width, y * c.canvas.height)));
    if (s.titik.length === 1) c.lineTo(s.titik[0][0] * c.canvas.width + 0.01, s.titik[0][1] * c.canvas.height);
    c.stroke();
  }
  function terap(s) {
    const c = kerjaK.getContext('2d');
    c.globalCompositeOperation = s.pulih ? 'source-over' : 'destination-out'; c.strokeStyle = '#000';
    satuCalit(c, s);
    if (s.pulih && depan) { const d = depan.getContext('2d'); d.strokeStyle = d.createPattern(bmp, 'no-repeat'); if (k < 1) d.strokeStyle.setTransform(new DOMMatrix().scale(k)); satuCalit(d, s); }
  }
  function semula() { gubah(kerjaK, dasar, null, ''); calit.forEach(terap); }

  const g = {
    jenis: 'gambar', nama: namaAsas(fail.name), info: `${fail.name}, ${w} × ${h} px.`,
    kunci: kesanWarna(bmp, w, h), cara: 'objek', calit,
    async bina(isyarat) {
      if (g.cara === 'warna') dasar = topengWarna(salin(bmp, mw, mh), g.kunci, kepekaan());
      else { objek ??= topengKanvas(await topeng(bmp, 'halus', isyarat, maklum)); isyarat?.throwIfAborted(); dasar = objek; }
      calit.length = 0; binaDepan(); semula();
    },
    lukis: () => gubah(potong, depan || bmp, kerjaK, warna),
    tambah(s) { calit.push(s); terap(s); },
    sambung(s) { terap({ ...s, titik: s.titik.slice(-2) }); },
    undur() { if (calit.pop()?.pulih) binaDepan(); semula(); },
    async simpan() { const p = kanvas(w, h); gubah(p, depan || bmp, kerjaK, warna); return { blob: await keBlob(p, 'image/png'), nama: `${g.nama}-tanpa-latar.png` }; },
    tutup: () => bmp.close(),
  };
  return g;
}

/* ---------- Video ---------- */
async function bukaVid(fail, isyarat) {
  const v = document.createElement('video');
  Object.assign(v, { muted: true, playsInline: true, preload: 'auto' });
  const tempoh = await bukaVideo(v, fail, isyarat), vw = v.videoWidth, vh = v.videoHeight;
  const [ew, eh] = muat(vw, vh, MAKS_VIDEO).map((n) => n - (n % 2));
  sediaPentas(vw, vh);
  asal.getContext('2d').drawImage(v, 0, 0, asal.width, asal.height);
  const campur = kanvas(320, 320), cc = campur.getContext('2d');
  let senarai, gpu, bingkai, sasaran = null, audio;

  async function cariObjek(isy) {
    const bil = Math.max(1, Math.ceil(tempoh * TOPENG_SESAAT)), s = [];
    let mula = 0, purata = 0;
    v.pause();
    for (let i = 0; i < bil; i++) {
      await keMasa(v, Math.min((i + 0.5) / TOPENG_SESAAT, Math.max(0, tempoh - 0.02)), isy);
      const t = topengKanvas(await topeng(v, 'pantas', isy, s.length ? undefined : maklum));
      isy.throwIfAborted(); s.push(t);
      asal.getContext('2d').drawImage(v, 0, 0, asal.width, asal.height);
      gubah(potong, v, t, '');
      // Bingkai pertama termasuk masa muat turun alat, jadi ia tak dikira.
      const kini = performance.now();
      if (i) purata = purata ? purata * 0.9 + (kini - mula) * 0.1 : kini - mula;
      mula = kini;
      status(i < 4 && bil > 4 ? tr('Mengira masa yang diperlukan') : bakiMasa((bil - i - 1) * purata / 1000), (i + 1) / bil, tr('{0} daripada {1} bingkai siap. Biarkan halaman ini terbuka.', i + 1, bil));
      await nafas();
    }
    senarai = s;
  }
  const topengPada = (t) => { // campur dua topeng terdekat supaya gerakan licin
    const bil = senarai.length, p = Math.max(0, Math.min(bil - 1, t * TOPENG_SESAAT - 0.5)), a = Math.floor(p), f = p - a;
    cc.globalCompositeOperation = 'copy'; cc.globalAlpha = 1 - f; cc.drawImage(senarai[a], 0, 0);
    if (f > 0) { cc.globalCompositeOperation = 'lighter'; cc.globalAlpha = f; cc.drawImage(senarai[a + 1], 0, 0); }
    return campur;
  };
  const lukis = () => {
    if (v.readyState < 2) return;
    const kunci = g.cara === 'warna', s = kunci ? gpu(v, g.kunci.warna, kepekaan()) : v, t = kunci ? null : topengPada(v.currentTime);
    if (sasaran) gubah(sasaran, s, t, warna);
    asal.getContext('2d').drawImage(v, 0, 0, asal.width, asal.height);
    gubah(potong, s, t, warna);
  };
  const henti = () => { cancelAnimationFrame(bingkai); v.pause(); };
  const main = () => { cancelAnimationFrame(bingkai); v.loop = true; v.play().catch(() => {}); const ulang = () => { lukis(); bingkai = requestAnimationFrame(ulang); }; ulang(); };

  async function rakam(isy) {
    const mime = pilihMime(!warna);
    v.pause(); v.loop = false;
    await keMasa(v, 0, isy);
    sasaran = kanvas(ew, eh); lukis();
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
        isy.addEventListener('abort', () => gagal(isy.reason), { once: true });
        r.onerror = (e) => gagal(e.error || new Error('rakam')); r.onstop = ok;
        v.onended = () => setTimeout(() => r.state !== 'inactive' && r.stop(), 80);
        v.ontimeupdate = () => status(tr('Menyimpan video. {0}', bakiMasa(tempoh - v.currentTime)), v.currentTime / tempoh, tr('Biarkan halaman ini terbuka sehingga siap.'));
        r.start(500);
        v.play().catch(gagal);
      });
    } finally {
      if (r.state !== 'inactive') r.stop();
      v.onended = v.ontimeupdate = null; sasaran = null; v.muted = true;
      aliran.getVideoTracks().forEach((t) => t.stop());
      if (semasa === g) main();
    }
    return { blob: new Blob(cebis, { type: mime.split(';')[0] }), nama: `${g.nama}-tanpa-latar.${mime.includes('mp4') ? 'mp4' : 'webm'}` };
  }

  const g = {
    jenis: 'video', nama: namaAsas(fail.name), info: tr('{0}, {1} saat.', fail.name, nombor(tempoh)),
    kunci: kesanWarna(v, vw, vh), cara: 'objek',
    async bina(isy) {
      if (g.cara === 'warna') {
        gpu ??= kunciVideo(ew, eh);
        if (!gpu) throw new RalatPengguna(tr('Pelayar ini tak menyokong cara satu warna untuk video.'), tr('Pilih fail semula dan guna Kesan objek, atau cuba Chrome.'));
      } else if (!senarai) { henti(); await cariObjek(isy); }
      main();
    },
    lukis, simpan: rakam,
    tutup: () => { henti(); gpu?.tutup(); URL.revokeObjectURL(v.src); v.removeAttribute('src'); audio?.ctx.close(); },
  };
  return g;
}

export function pilihMime(lutsinar) {
  const webm = ['video/webm;codecs=vp9,opus', 'video/webm;codecs=vp8,opus', 'video/webm'];
  const mp4 = ['video/mp4;codecs=avc1.640028,mp4a.40.2', 'video/mp4;codecs=avc1.42E01F,mp4a.40.2', 'video/mp4'];
  const senarai = lutsinar ? (safari ? [] : webm) : [...mp4, ...webm];
  return typeof MediaRecorder === 'undefined' ? undefined : senarai.find((m) => MediaRecorder.isTypeSupported(m));
}

/* ---------- Paparan hasil ---------- */
function segar() {
  kongsi.semula();
  semasa.lukis();
  const vid = semasa.jenis === 'video', mime = vid && pilihMime(!warna);
  $('l-info').textContent = semasa.info;
  seksyen.querySelector(`input[name=cara][value=${semasa.cara}]`).checked = true;
  $('l-kotakpeka').hidden = semasa.cara !== 'warna';
  $('l-kemas').hidden = vid;
  $('l-undur').disabled = !semasa.calit?.length;
  const jenis = vid ? (mime ? (mime.includes('mp4') ? tr('video MP4') : tr('video WebM')) : 'video') : 'PNG';
  $('l-turun').textContent = tr('Muat turun {0}', jenis);
  $('l-turun').disabled = $('l-kongsi').disabled = vid && !mime;
  const a = $('l-amaran');
  a.hidden = !vid || (!!mime && !!warna);
  a.textContent = mime ? tr('Video lutsinar disimpan sebagai WebM dan tak semua app boleh membukanya. Pilih warna latar jika video nak terus dikongsi.')
    : warna ? tr('Pelayar ini tak boleh menyimpan video. Cuba Chrome.') : tr('Pelayar ini tak boleh menyimpan video lutsinar. Pilih warna latar, atau guna Chrome.');
}

function tetapkanWarna(w, lain) {
  warna = w;
  for (const b of $('l-warna').querySelectorAll('button')) b.setAttribute('aria-pressed', !lain && b.dataset.w === w);
  $('l-warnalain').parentElement.classList.toggle('aktif', !!lain);
  if (semasa) segar();
}

function tutup() { hentiSapu(); jari.clear(); kini = cubit = null; kerja?.abort(); kerja = undefined; semasa?.tutup(); semasa = undefined; $('l-fail').value = ''; }
function mula() { tutup(); keadaan(seksyen, 'mula'); }

async function jalankan(fn) {
  kerja?.abort();
  const ini = kerja = new AbortController(), lepas = await kekalHidup();
  try { await fn(ini.signal); ini.signal.throwIfAborted(); segar(); keadaan(seksyen, 'hasil'); if (tuju !== null) { const ke = tuju; tuju = null; hentiSapu(); hentiSapu = sapu(100, ke, geser); getar(); } } catch (e) { tuju = null; if (!ini.signal.aborted) tunjukRalat(seksyen, e); } finally { lepas(); }
}

let mod = 'gambar';
pasangBalik(['latar', 'latar-video'], seksyen, (k) => { if (k !== 'kemas') return false; $('l-siap').onclick(); return true; }); // dari berus kembali ke hasil dahulu
/** Petak gambar dan petak video berkongsi skrin ini. */
export function modLatar(m) {
  if (m === mod) return;
  mod = m; mula();
  const vid = m === 'video';
  $('l-fail').accept = vid ? 'video/*' : 'image/*';
  $('l-pilih').textContent = vid ? tr('Pilih video') : tr('Pilih gambar');
  $('l-ajak').textContent = vid ? tr('Pilih video hingga 20 saat untuk dibuang latarnya.') : tr('Pilih gambar untuk dibuang latarnya.');
  $('l-contoh').src = vid ? 'ikon/petak-video.svg' : 'ikon/contoh.svg';
}

export function bukaLatar(fail) {
  tutup(); tetapkanWarna(''); $('l-peka').value = 30;
  for (const k of [asal, potong]) k.width = k.width;
  return jalankan(async (isyarat) => {
    geser(100); status(tr('Membuka fail'), null); keadaan(seksyen, 'kerja');
    const t = fail.type, ext = /\.(mp4|mov|webm|m4v|mkv|3gp)$/i.test(fail.name);
    let g;
    if (t.startsWith('image/')) g = await bukaGambar(fail);
    else if (t.startsWith('video/') || ext) g = await bukaVid(fail, isyarat);
    else throw new RalatPengguna(tr('Fail ini bukan gambar atau video.'), tr('Pilih fail JPG, PNG, WebP, MP4, MOV atau WebM.'));
    if (isyarat.aborted) { g.tutup(); return; }
    semasa = g;
    if (g.kunci.sesuai && (g.kunci.tepu || g.jenis === 'gambar')) g.cara = 'warna';
    await g.bina(isyarat); tuju = g.jenis === 'video' ? 50 : 25;
  });
}

$('l-fail').onchange = (e) => e.target.files[0] && bukaLatar(e.target.files[0]);
$('l-geser').onpointerdown = () => hentiSapu(); $('l-geser').oninput = (e) => { hentiSapu(); geser(e.target.value); };
$('l-batal').onclick = () => {
  if (!semasa?.sedangSimpan) return mula();
  kerja?.abort(); segar(); keadaan(seksyen, 'hasil');
};
$('l-warna').onclick = (e) => { const b = e.target.closest('button'); if (b) tetapkanWarna(b.dataset.w); };
$('l-warnalain').oninput = $('l-warnalain').onclick = (e) => tetapkanWarna(e.target.value, true);
for (const b of seksyen.querySelectorAll('[data-semula]')) b.onclick = mula;
for (const r of seksyen.querySelectorAll('input[name=cara]')) r.onchange = () => {
  semasa.cara = r.value;
  jalankan(async (isy) => { if (r.value === 'objek') { status(tr('Mencari objek utama'), null); keadaan(seksyen, 'kerja'); } await semasa.bina(isy); });
};
let tangguh;
$('l-peka').oninput = () => { clearTimeout(tangguh); tangguh = setTimeout(async () => { if (semasa?.jenis === 'gambar') await semasa.bina(); if (semasa) segar(); }, 60); };
async function hasilkan() {
  if (kongsi.ada()) return kongsi.ada(); // video yang sudah siap tak perlu dirakam semula
  const g = semasa; let f = null;
  g.sedangSimpan = true;
  await jalankan(async (isy) => { if (g.jenis === 'video') { status(tr('Menyimpan video'), 0); keadaan(seksyen, 'kerja'); } f = await g.simpan(isy); });
  g.sedangSimpan = false;
  return f && semasa === g ? [f] : null;
}
const kongsi = pasangKongsi($('l-kongsi'), hasilkan);
$('l-turun').onclick = async () => { const h = await hasilkan(); if (h) muatTurun(h[0].blob, h[0].nama); };

/* ---------- Kemaskan dengan jari ---------- */
const isi = $('l-isi'), jari = new Map();
let kini = null, cubit = null, lukisNanti = 0, zum = { s: 1, x: 0, y: 0 };
const kemas = () => seksyen.dataset.keadaan === 'kemas';
const saiz = () => $('l-saiz').value / 100 / zum.s; // berus kekal sama besar pada skrin, jadi lebih halus bila dizum
const titik = (e) => { const r = isi.getBoundingClientRect(); return [(e.clientX - r.left) / r.width, (e.clientY - r.top) / r.height]; };
function gerakBerus([x, y]) { berus.style.left = x * 100 + '%'; berus.style.top = y * 100 + '%'; berus.style.width = saiz() * 100 + '%'; }
function lukisSemula() { lukisNanti ||= requestAnimationFrame(() => { lukisNanti = 0; semasa?.lukis(); }); }
/** Tetapkan zum dan kedudukan; gambar tak boleh ditarik keluar bingkai. */
function tetapZum(s, x, y) {
  const w = banding.clientWidth, h = banding.clientHeight;
  s = Math.min(8, Math.max(1, s));
  zum = { s, x: Math.min(0, Math.max(w * (1 - s), x)), y: Math.min(0, Math.max(h * (1 - s), y)) };
  isi.style.transform = s === 1 ? '' : `translate(${zum.x}px,${zum.y}px) scale(${s})`;
  isi.style.setProperty('--z', s);
  $('l-zumteks').textContent = Math.round(s * 100) + '%';
  $('l-zumkurang').disabled = s <= 1; $('l-zumtambah').disabled = s >= 8;
  berus.style.width = saiz() * 100 + '%';
}
function zumPada(s, px, py) { const n = Math.min(8, Math.max(1, s)), k = n / zum.s; tetapZum(n, px - (px - zum.x) * k, py - (py - zum.y) * k); }
const tengah = () => { const r = banding.getBoundingClientRect(), [a, b] = [...jari.values()]; return { d: Math.hypot(a.x - b.x, a.y - b.y) || 1, x: (a.x + b.x) / 2 - r.left, y: (a.y + b.y) / 2 - r.top }; };
function undurSatu() { semasa.undur(); $('l-undur').disabled = !semasa.calit.length; semasa.lukis(); }

$('l-kemas').onclick = () => { hentiSapu(); keadaan(seksyen, 'kemas'); tetapZum(1, 0, 0); gerakBerus([0.5, 0.5]); scrollTo(0, 0); };
$('l-siap').onclick = () => { tetapZum(1, 0, 0); segar(); geser(0); keadaan(seksyen, 'hasil'); };
$('l-undur').onclick = undurSatu;
$('l-saiz').oninput = () => { berus.style.width = saiz() * 100 + '%'; };
$('l-zumtambah').onclick = () => zumPada(zum.s * 1.5, banding.clientWidth / 2, banding.clientHeight / 2);
$('l-zumkurang').onclick = () => zumPada(zum.s / 1.5, banding.clientWidth / 2, banding.clientHeight / 2);
banding.addEventListener('wheel', (e) => {
  if (!kemas()) return;
  e.preventDefault(); const r = banding.getBoundingClientRect(); zumPada(zum.s * Math.exp(-e.deltaY * 0.002), e.clientX - r.left, e.clientY - r.top);
}, { passive: false });
banding.onpointerdown = (e) => {
  if (!kemas() || e.button > 0) return;
  e.preventDefault(); try { banding.setPointerCapture(e.pointerId); } catch { /* penunjuk sudah tiada */ }
  jari.set(e.pointerId, { x: e.clientX, y: e.clientY });
  if (jari.size === 2) { // jari kedua bermaksud zum: buang calitan yang tak sengaja
    if (kini && kini.titik.length < 8) undurSatu();
    kini = null; cubit = { ...tengah(), zum: { ...zum } };
  }
  if (jari.size > 1) return;
  kini = { pulih: seksyen.querySelector('input[name=berus]:checked').value === 'pulih', saiz: saiz(), titik: [titik(e)] };
  semasa.tambah(kini); $('l-undur').disabled = false; gerakBerus(kini.titik[0]); lukisSemula();
};
banding.onpointermove = (e) => {
  if (!kemas()) return;
  if (jari.has(e.pointerId)) jari.set(e.pointerId, { x: e.clientX, y: e.clientY });
  if (cubit && jari.size === 2) {
    const t = tengah(), s = Math.min(8, Math.max(1, cubit.zum.s * t.d / cubit.d)), k = s / cubit.zum.s;
    tetapZum(s, t.x - (cubit.x - cubit.zum.x) * k, t.y - (cubit.y - cubit.zum.y) * k); return;
  }
  if (jari.size > 1) return;
  const t = titik(e); gerakBerus(t);
  if (kini) { kini.titik.push(t); semasa.sambung(kini); lukisSemula(); }
};
banding.onpointerup = banding.onpointercancel = (e) => { jari.delete(e.pointerId); if (jari.size < 2) cubit = null; kini = null; };
