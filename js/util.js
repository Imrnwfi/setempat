import { bahasa, t as tr } from './bahasa.js';
import { berjaya } from './sentuhan.js';
export const HAD_SAAT = 20;
export const $ = (id) => document.getElementById(id);

/** Ralat yang mesejnya sesuai ditunjukkan terus kepada pengguna. */
export class RalatPengguna extends Error {
  constructor(tajuk, cara = '') { super(tajuk); this.cara = cara; }
}

/** Ayat panduan hilang sendiri selepas fungsinya digunakan sekali di telefon ini. */
const PETUA = 'setempat-petua', petuaSudah = () => { try { return JSON.parse(localStorage.getItem(PETUA)) || {}; } catch { return {}; } };
export const perluPetua = (k) => !petuaSudah()[k];
export function sudahPetua(k) { if (perluPetua(k)) try { localStorage.setItem(PETUA, JSON.stringify({ ...petuaSudah(), [k]: 1 })); } catch { /* simpanan disekat */ } }

/** Butang ikon: nama untuk pembaca skrin, dan tulisan hanya bila diberi (contohnya "Tekan lagi untuk buang"). */
export function rupaIkon(btn, nama, teks = '') {
  btn.querySelector('span')?.remove(); btn.classList.toggle('bertulis', !!teks); btn.setAttribute('aria-label', teks || nama); btn.title = nama;
  if (teks) { const s = document.createElement('span'); s.textContent = teks; btn.append(s); }
}

export function keadaan(seksyen, nama) { seksyen.dataset.keadaan = nama; }

export function tunjukRalat(seksyen, e) {
  if (!(e instanceof RalatPengguna)) console.error(e);
  const kenal = e instanceof RalatPengguna;
  seksyen.querySelector('[data-ralat]').textContent = kenal ? e.message : tr('Fail ini tak dapat diproses.');
  seksyen.querySelector('[data-cara]').textContent = kenal ? e.cara : tr('Cuba fail yang lebih kecil, atau guna pelayar lain seperti Chrome.');
  const b = seksyen.querySelector('[data-butir]');
  b.hidden = kenal;
  b.textContent = kenal ? '' : tr('Butiran untuk pembaikan: {0}', e?.message || e?.name || e);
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
  setTimeout(() => URL.revokeObjectURL(a.href), 60000); berjaya();
}

export const keBlob = (kanvas, jenis, mutu) => new Promise((ok, gagal) =>
  kanvas.toBlob((b) => (b ? ok(b) : gagal(new Error('toBlob gagal'))), jenis, mutu));

export const nombor = (n, titik = 1) => n.toLocaleString('en-US', { minimumFractionDigits: titik, maximumFractionDigits: titik, useGrouping: false }).replace('.', bahasa === 'en' ? '.' : ',');

function tunggu(el, peristiwa, ms, isyarat) {
  return new Promise((ok, gagal) => {
    const tamat = (fn, v) => { clearTimeout(t); el.removeEventListener(peristiwa, ya); el.removeEventListener('error', tak); isyarat?.removeEventListener('abort', batal); fn(v); };
    const ya = () => tamat(ok), tak = () => tamat(gagal, el.error || new Error('video')), batal = () => tamat(gagal, isyarat.reason);
    const t = setTimeout(() => tamat(gagal, new Error('tamat masa: ' + peristiwa)), ms);
    el.addEventListener(peristiwa, ya); el.addEventListener('error', tak); isyarat?.addEventListener('abort', batal);
  });
}

const rehat = (ms) => new Promise((r) => setTimeout(r, ms));
const butir = (v) => `kedudukan ${v.currentTime.toFixed(2)}, sedia ${v.readyState}, rangkaian ${v.networkState}, ${v.videoWidth}x${v.videoHeight}`;

// "loadeddata" hanya berlaku sekali bagi setiap video, jadi semak keadaan terus.
async function adaBingkai(video, ms, isyarat) {
  const tamat = performance.now() + ms;
  while (video.seeking || video.readyState < 2) {
    isyarat?.throwIfAborted();
    if (video.error) throw video.error;
    if (performance.now() > tamat) throw new Error('bingkai lambat');
    await rehat(20);
  }
}

// Sesetengah telefon tak menyahkod bingkai sehingga video dimainkan seketika.
async function pancing(video) {
  video.muted = true;
  await Promise.race([video.play().catch(() => {}), rehat(1500)]);
  video.pause();
}

export async function keMasa(video, t, isyarat) {
  isyarat?.throwIfAborted();
  if (!video.seeking && Math.abs(video.currentTime - t) < 0.001 && video.readyState >= 2) return;
  for (let cuba = 0; cuba < 3; cuba++) {
    try {
      if (cuba) await pancing(video);
      const siap = tunggu(video, 'seeked', 8000, isyarat);
      video.currentTime = t + cuba * 0.01;
      await siap;
      await adaBingkai(video, 5000, isyarat);
      return;
    } catch (e) {
      isyarat?.throwIfAborted();
      if (video.error) throw video.error;
      console.warn('Cuba semula', t, e);
    }
  }
  throw new Error(`Bingkai ${t.toFixed(1)} s tak keluar (${butir(video)})`);
}

/** Buka video dan tolak yang melebihi had. Memulangkan tempoh dalam saat. */
export async function bukaVideo(video, fail, isyarat, had = HAD_SAAT) {
  if (video.src) URL.revokeObjectURL(video.src);
  const sedia = tunggu(video, 'loadedmetadata', 30000, isyarat);
  video.src = URL.createObjectURL(fail);
  video.load();
  try {
    await sedia;
    await adaBingkai(video, 3000, isyarat).catch(async (e) => {
      if (isyarat?.aborted || video.error) throw e;
      await pancing(video);
      await adaBingkai(video, 10000, isyarat);
    });
  } catch (e) {
    if (isyarat?.aborted) throw e;
    throw new RalatPengguna(tr('Video ini tak dapat dibuka.'), tr('Pelayar ini mungkin tak menyokong formatnya. Cuba video MP4 (H.264).'));
  }
  if (!video.videoWidth) throw new RalatPengguna(tr('Fail ini tiada gambar video.'), tr('Pilih fail video, bukan audio.'));
  if (!Number.isFinite(video.duration)) { // rakaman WebM kadang-kadang tiada tempoh
    await keMasa(video, 1e7, isyarat);
    await keMasa(video, 0, isyarat);
  }
  const tempoh = video.duration;
  if (tempoh > had + 0.1) {
    throw new RalatPengguna(tr('Video ini {0} saat. Hadnya {1} saat.', nombor(tempoh, tempoh < 21 ? 1 : 0), had), tr('Pendekkan video dalam galeri telefon dahulu, atau pilih video lain.'));
  }
  return tempoh;
}

/** Skrin telefon kekal hidup semasa kerja panjang, jika pelayar benarkan. */
export async function kekalHidup() {
  try { const k = await navigator.wakeLock.request('screen'); return () => k.release().catch(() => {}); } catch { return () => {}; }
}

/** Baki masa yang mudah dibaca, dibundarkan supaya teks tak berkelip setiap bingkai. */
export function bakiMasa(saat) {
  if (saat < 4) return tr('Hampir siap');
  if (saat < 55) return tr('Kira-kira {0} saat lagi', Math.ceil(saat / 5) * 5);
  return tr('Kira-kira {0} minit lagi', Math.max(1, Math.round(saat / 60)));
}

export const nafas = () => new Promise((r) => setTimeout(r));

/** Buka borang tanpa papan kekunci: fokus pada tajuknya, bukan kotak teks pertama. Papan kekunci keluar hanya bila kotak ditekan. */
export function bukaBorang(dialog) { const h = dialog.querySelector('h2'); h.tabIndex = -1; h.autofocus = true; dialog.showModal(); h.focus({ preventScroll: true }); dialog.scrollTop = 0; }

/** Tekan lama setengah saat, klik kanan atau kekunci menu. Klik yang menyusul selepas tekan lama diabaikan. */
export function tekanLama(e, fn) {
  let masa = 0, mula = null, sudah = false; const henti = () => { clearTimeout(masa); masa = 0; e.classList.remove('ditekan'); }, lama = () => { henti(); if (sudah) return; sudah = true; navigator.vibrate?.(15); fn(); };
  e.addEventListener('pointerdown', (p) => { sudah = false; if (p.button) return; mula = [p.clientX, p.clientY]; e.classList.add('ditekan'); masa = setTimeout(lama, 500); });
  e.addEventListener('pointermove', (p) => { if (masa && Math.hypot(p.clientX - mula[0], p.clientY - mula[1]) > 10) henti(); });
  for (const n of ['pointerup', 'pointercancel', 'pointerleave']) e.addEventListener(n, henti);
  e.addEventListener('contextmenu', (p) => { p.preventDefault(); lama(); }); e.addEventListener('keydown', () => { sudah = false; });
  e.addEventListener('click', (p) => { if (sudah) { p.preventDefault(); p.stopImmediatePropagation(); sudah = false; } }, true);
}
/** Jari yang diangkat selepas tekan lama menghasilkan klik pada dialog yang baru terbuka. Abaikan selagi tiada sentuhan baharu di dalamnya. */
export function jagaSentuhan(dialog) {
  let baharu = false; dialog.addEventListener('pointerdown', () => { baharu = true; }, true); dialog.addEventListener('close', () => { baharu = false; });
  dialog.addEventListener('click', (e) => { if (e.detail && !baharu) { e.stopPropagation(); e.preventDefault(); } }, true);
}
