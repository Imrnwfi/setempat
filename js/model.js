import { RalatPengguna } from './util.js';

// Enjin ONNX Runtime Web dimuat dari CDN pada versi tetap; model ada dalam repo ini.
const ORT = 'https://cdn.jsdelivr.net/npm/onnxruntime-web@1.23.0/dist/';
export const SISI = 320;
const PURATA = [0.485, 0.456, 0.406], SISIHAN = [0.229, 0.224, 0.225];
let sesi;

const muatSkrip = (src) => new Promise((ok, gagal) => {
  const s = document.createElement('script');
  s.src = src; s.onload = ok; s.onerror = () => { s.remove(); gagal(new Error('skrip')); };
  document.head.append(s);
});

async function sedia() {
  if (!globalThis.ort) await muatSkrip(ORT + 'ort.wasm.min.js');
  ort.env.wasm.wasmPaths = ORT;
  ort.env.wasm.numThreads = 1; // GitHub Pages tiada pengepala untuk berbilang bebenang
  const r = await fetch('model/u2netp.onnx');
  if (!r.ok) throw new Error('model ' + r.status);
  return ort.InferenceSession.create(await r.arrayBuffer(), { executionProviders: ['wasm'] });
}

export function sediaModel() {
  sesi ??= sedia().catch((e) => {
    sesi = undefined;
    console.error(e);
    throw new RalatPengguna('Alat buang latar tak dapat dimuat turun.', 'Semak sambungan internet, kemudian cuba lagi. Internet hanya diperlukan kali pertama.');
  });
  return sesi;
}

const kecil = document.createElement('canvas');
kecil.width = kecil.height = SISI;
const kc = kecil.getContext('2d', { willReadFrequently: true });

/** Pulangkan topeng SISI x SISI (0 = latar, 255 = subjek). */
export async function topeng(sumber) {
  const s = await sediaModel(), n = SISI * SISI;
  kc.imageSmoothingQuality = 'high';
  kc.fillStyle = '#fff'; kc.fillRect(0, 0, SISI, SISI);
  kc.drawImage(sumber, 0, 0, SISI, SISI);
  const px = kc.getImageData(0, 0, SISI, SISI).data, x = new Float32Array(3 * n);
  let maks = 1;
  for (let i = 0; i < px.length; i += 4) maks = Math.max(maks, px[i], px[i + 1], px[i + 2]);
  for (let i = 0; i < n; i++) for (let c = 0; c < 3; c++) x[c * n + i] = (px[i * 4 + c] / maks - PURATA[c]) / SISIHAN[c];
  const keluar = await s.run({ [s.inputNames[0]]: new ort.Tensor('float32', x, [1, 3, SISI, SISI]) });
  const y = keluar[s.outputNames[0]].data;
  let lo = Infinity, hi = -Infinity;
  for (let i = 0; i < n; i++) { if (y[i] < lo) lo = y[i]; if (y[i] > hi) hi = y[i]; }
  const hasil = new Uint8ClampedArray(n), j = hi - lo || 1;
  for (let i = 0; i < n; i++) hasil[i] = ((y[i] - lo) / j) * 255;
  return hasil;
}
