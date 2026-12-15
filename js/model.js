import { t as tr } from './bahasa.js';
import { RalatPengguna } from './util.js';

const ASAS = new URL('../', import.meta.url).href;
let pekerja, nombor = 0, tiadaPekerja = false;

function hentikan() { pekerja?.terminate(); pekerja = undefined; }

function melaluiPekerja(nama, rgba, isyarat, maklum) {
  return new Promise((ok, gagal) => {
    pekerja ??= new Worker(new URL('pekerja.js', import.meta.url));
    const p = pekerja, id = ++nombor;
    const tamat = (fn, v) => { p.removeEventListener('message', mesej); p.removeEventListener('error', rosak); isyarat?.removeEventListener('abort', batal); fn(v); };
    const mesej = ({ data: d }) => {
      if (d.id !== id) return;
      if (d.maju) maklum?.({ maju: d.maju });
      else if (d.sedia) maklum?.({ sedia: true });
      else if (d.hasil) tamat(ok, d.hasil);
      else tamat(gagal, Object.assign(new Error(d.ralat), { peringkat: d.peringkat }));
    };
    const rosak = (e) => { e.preventDefault?.(); tamat(gagal, Object.assign(new Error(e.message || 'pekerja'), { peringkat: 'muat' })); };
    const batal = () => { hentikan(); tamat(gagal, isyarat.reason); };
    p.addEventListener('message', mesej); p.addEventListener('error', rosak); isyarat?.addEventListener('abort', batal);
    p.postMessage({ id, nama, rgba, asas: ASAS });
  });
}

async function muatEnjin() {
  if (self.Enjin) return;
  await new Promise((ok, gagal) => {
    const s = document.createElement('script');
    s.src = new URL('enjin.js', import.meta.url).href; s.onload = ok; s.onerror = gagal;
    document.head.append(s);
  });
}

const kecil = document.createElement('canvas'), kc = kecil.getContext('2d', { willReadFrequently: true });
const SISI = { halus: 1024, pantas: 320 };
function piksel(sumber, nama) {
  const n = SISI[nama];
  kecil.width = kecil.height = n;
  kc.imageSmoothingQuality = 'high';
  kc.fillStyle = '#fff'; kc.fillRect(0, 0, n, n);
  kc.drawImage(sumber, 0, 0, n, n);
  return kc.getImageData(0, 0, n, n).data;
}

/**
 * Cari objek utama. nama: 'halus' (gambar) atau 'pantas' (video).
 * Memulangkan { nilai, sisi, nama }; nama ialah model yang akhirnya digunakan.
 */
export async function topeng(sumber, nama, isyarat, maklum) {
  if (!tiadaPekerja) {
    try { return { nilai: await melaluiPekerja(nama, piksel(sumber, nama), isyarat, maklum), sisi: SISI[nama], nama }; } catch (e) {
      isyarat?.throwIfAborted();
      console.warn('Pekerja gagal', e.peringkat, e);
      hentikan(); // bebaskan memorinya
      if (e.peringkat === 'jalan' && nama === 'halus') return topeng(sumber, 'pantas', isyarat, maklum); // telefon kurang memori
      tiadaPekerja = true;
    }
  }
  try {
    await muatEnjin();
    const lapor = (n, j) => maklum?.({ maju: [n, j] });
    await Enjin.sedia(nama, ASAS, lapor);
    maklum?.({ sedia: true });
    await new Promise((r) => setTimeout(r, 50)); // beri skrin peluang dikemas kini
    return { nilai: await Enjin.jalan(nama, piksel(sumber, nama), ASAS), sisi: SISI[nama], nama };
  } catch (e) {
    isyarat?.throwIfAborted();
    console.error(e);
    if (nama === 'halus') return topeng(sumber, 'pantas', isyarat, maklum);
    throw new RalatPengguna(tr('Alat buang latar tak dapat dimuat turun.'), tr('Semak sambungan internet, kemudian cuba lagi. Internet hanya diperlukan kali pertama.'));
  }
}
