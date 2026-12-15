export const HAD_SAAT = 20;
export const $ = (id) => document.getElementById(id);

/** Ralat yang mesejnya sesuai ditunjukkan terus kepada pengguna. */
export class RalatPengguna extends Error {
  constructor(tajuk, cara = '') { super(tajuk); this.cara = cara; }
}

export function keadaan(seksyen, nama) { seksyen.dataset.keadaan = nama; }

export function tunjukRalat(seksyen, e) {
  if (!(e instanceof RalatPengguna)) console.error(e);
  const kenal = e instanceof RalatPengguna;
  seksyen.querySelector('[data-ralat]').textContent = kenal ? e.message : 'Fail ini tak dapat diproses.';
  seksyen.querySelector('[data-cara]').textContent = kenal ? e.cara : 'Cuba fail yang lebih kecil, atau guna pelayar lain seperti Chrome.';
  keadaan(seksyen, 'ralat');
}

export const namaAsas = (nama) => nama.replace(/\.[^.]+$/, '') || 'fail';

export function bersihNama(nama) {
  return nama.replace(/[\\/:*?"<>|\u0000-\u001f]/g, '-').replace(/^[.\s]+|[.\s]+$/g, '').slice(0, 120);
}

export function muatTurun(blob, nama) {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = nama;
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 60000);
}

export const keBlob = (kanvas, jenis, mutu) => new Promise((ok, gagal) =>
  kanvas.toBlob((b) => (b ? ok(b) : gagal(new Error('toBlob gagal'))), jenis, mutu));

export const nombor = (n, titik = 1) => n.toLocaleString('en-US', { minimumFractionDigits: titik, maximumFractionDigits: titik, useGrouping: false }).replace('.', ',');

function tunggu(el, peristiwa, ms, isyarat) {
  return new Promise((ok, gagal) => {
    const tamat = (fn, v) => { clearTimeout(t); el.removeEventListener(peristiwa, ya); el.removeEventListener('error', tak); isyarat?.removeEventListener('abort', batal); fn(v); };
    const ya = () => tamat(ok), tak = () => tamat(gagal, el.error || new Error('video')), batal = () => tamat(gagal, isyarat.reason);
    const t = setTimeout(() => tamat(gagal, new Error('tamat masa: ' + peristiwa)), ms);
    el.addEventListener(peristiwa, ya); el.addEventListener('error', tak); isyarat?.addEventListener('abort', batal);
  });
}

export async function keMasa(video, t, isyarat) {
  isyarat?.throwIfAborted();
  if (Math.abs(video.currentTime - t) < 0.001 && video.readyState >= 2) return;
  const siap = tunggu(video, 'seeked', 15000, isyarat);
  video.currentTime = t;
  await siap;
  if (video.readyState < 2) await tunggu(video, 'loadeddata', 15000, isyarat);
}

/** Buka video dan tolak yang melebihi had. Memulangkan tempoh dalam saat. */
export async function bukaVideo(video, fail, isyarat) {
  if (video.src) URL.revokeObjectURL(video.src);
  const sedia = tunggu(video, 'loadeddata', 30000, isyarat);
  video.src = URL.createObjectURL(fail);
  video.load();
  try { await sedia; } catch (e) {
    if (isyarat?.aborted) throw e;
    throw new RalatPengguna('Video ini tak dapat dibuka.', 'Pelayar ini mungkin tak menyokong formatnya. Cuba video MP4 (H.264).');
  }
  if (!video.videoWidth) throw new RalatPengguna('Fail ini tiada gambar video.', 'Pilih fail video, bukan audio.');
  if (!Number.isFinite(video.duration)) { // rakaman WebM kadang-kadang tiada tempoh
    await keMasa(video, 1e7, isyarat);
    await keMasa(video, 0, isyarat);
  }
  const tempoh = video.duration;
  if (tempoh > HAD_SAAT + 0.1) {
    throw new RalatPengguna(`Video ini ${nombor(tempoh, tempoh < 21 ? 1 : 0)} saat. Hadnya ${HAD_SAAT} saat.`, 'Pendekkan video dalam galeri telefon dahulu, atau pilih video lain.');
  }
  return tempoh;
}

/** Skrin telefon kekal hidup semasa kerja panjang, jika pelayar benarkan. */
export async function kekalHidup() {
  try { const k = await navigator.wakeLock.request('screen'); return () => k.release().catch(() => {}); } catch { return () => {}; }
}

export const nafas = () => new Promise((r) => setTimeout(r));
