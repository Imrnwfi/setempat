import { t as tr } from './bahasa.js';
import { muatTurun } from './util.js';

const contoh = (nama, jenis) => new File(['x'], nama, { type: jenis });
export const bolehKongsi = (() => { try { return !!navigator.canShare?.({ files: [contoh('a.png', 'image/png')] }); } catch { return false; } })();

const IKON = '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="18" cy="5" r="2.8"/><circle cx="6" cy="12" r="2.8"/><circle cx="18" cy="19" r="2.8"/><path d="M8.5 10.6L15.5 6.4M8.5 13.4L15.5 17.6"/></svg>';
/** Ikon sahaja; tulisan keluar hanya bila satu tekanan lagi diperlukan. */
function rupa(btn, teks) {
  btn.classList.toggle('ikon-sahaja', !teks);
  if (teks) { btn.textContent = teks; btn.removeAttribute('aria-label'); btn.removeAttribute('title'); } else { btn.innerHTML = IKON; btn.setAttribute('aria-label', tr('Kongsi')); btn.title = tr('Kongsi'); }
}

/**
 * Butang Kongsi. buat() memulangkan senarai { blob, nama }, atau null jika dibatalkan.
 * Pelayar hanya benarkan kongsi sejurus selepas ditekan. Jika fail ambil masa untuk
 * disiapkan, fail disimpan dahulu dan butang meminta satu tekanan lagi.
 */
export function pasangKongsi(btn, buat) {
  let sedia = null, sibuk = false;
  btn.hidden = !bolehKongsi;
  const semula = () => { sedia = null; rupa(btn); };
  btn.onclick = async () => {
    if (sibuk) return;
    sibuk = true;
    try {
      const hasil = sedia || await buat();
      if (!hasil?.length) return;
      sedia = hasil;
      const files = hasil.map((h) => new File([h.blob], h.nama, { type: h.blob.type }));
      if (!navigator.canShare({ files })) { hasil.forEach((h) => muatTurun(h.blob, h.nama)); return; }
      await navigator.share({ files });
      rupa(btn);
    } catch (e) {
      if (e.name === 'NotAllowedError') rupa(btn, tr('Sedia, tekan lagi'));
      else if (e.name !== 'AbortError') { console.warn(e); sedia?.forEach((h) => muatTurun(h.blob, h.nama)); }
    } finally { sibuk = false; }
  };
  semula();
  return { semula, ada: () => sedia };
}
