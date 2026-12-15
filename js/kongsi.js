import { t as tr } from './bahasa.js';
import { muatTurun } from './util.js';

const contoh = (nama, jenis) => new File(['x'], nama, { type: jenis });
export const bolehKongsi = (() => { try { return !!navigator.canShare?.({ files: [contoh('a.png', 'image/png')] }); } catch { return false; } })();

/**
 * Butang Kongsi. buat() memulangkan senarai { blob, nama }, atau null jika dibatalkan.
 * Pelayar hanya benarkan kongsi sejurus selepas ditekan. Jika fail ambil masa untuk
 * disiapkan, fail disimpan dahulu dan butang meminta satu tekanan lagi.
 */
export function pasangKongsi(btn, buat) {
  let sedia = null, sibuk = false;
  btn.hidden = !bolehKongsi;
  const semula = () => { sedia = null; btn.textContent = tr('Kongsi'); };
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
      btn.textContent = tr('Kongsi');
    } catch (e) {
      if (e.name === 'NotAllowedError') btn.textContent = tr('Sedia, tekan lagi');
      else if (e.name !== 'AbortError') { console.warn(e); sedia?.forEach((h) => muatTurun(h.blob, h.nama)); }
    } finally { sibuk = false; }
  };
  semula();
  return { semula, ada: () => sedia };
}
