// Pembaca teks (Tesseract 5) di luar halaman utama. Enjin dan data bahasa datang dari folder ocr/ app ini sendiri.
// Masuk: { id, pgm, asas }. Keluar: { id, maju: [bait, jumlah] }, { id, sedia }, { id, peratus }, kemudian { id, tsv } atau { id, ralat, peringkat }.
let api = null, modul = null, kini = 0;
// Modul WebAssembly kecil yang hanya sah jika SIMD disokong
const SIMD = WebAssembly.validate(new Uint8Array([0, 97, 115, 109, 1, 0, 0, 0, 1, 5, 1, 96, 0, 1, 123, 3, 2, 1, 0, 10, 10, 1, 8, 0, 65, 0, 253, 15, 253, 98, 11]));

async function ambil(url, lapor) {
  const r = await fetch(url);
  if (!r.ok) throw new Error(`${r.status} ${url}`);
  const bahagian = [], baca = r.body.getReader(); let n = 0;
  for (;;) { const { done, value } = await baca.read(); if (done) break; bahagian.push(value); n += value.length; lapor(n); }
  const semua = new Uint8Array(n); let i = 0;
  for (const b of bahagian) { semua.set(b, i); i += b.length; }
  return semua;
}
async function sedia(asas, maju) {
  if (api) return;
  const teras = SIMD ? 'teras-simd' : 'teras', jumlah = 2.86e6 + 4113088, kira = [0, 0];
  const lapor = (k) => (n) => { kira[k] = n; maju(Math.min(jumlah, kira[0] + kira[1]), jumlah); };
  const [wasm, data] = await Promise.all([ambil(`${asas}ocr/${teras}.wasm`, lapor(0)), ambil(`${asas}ocr/eng.traineddata`, lapor(1))]);
  importScripts(`${asas}ocr/${teras}.js`);
  modul = await self.TesseractCore({ wasmBinary: wasm, TesseractProgress: (p) => postMessage({ id: kini, peratus: p }) });
  modul.FS.writeFile('/eng.traineddata', data);
  const a = new modul.TessBaseAPI();
  if (a.Init('/', 'eng')) throw new Error('Init');
  api = a;
}
onmessage = async ({ data: { id, pgm, asas, psm = 11 } }) => {
  let peringkat = 'muat'; kini = id;
  try {
    await sedia(asas, (n, j) => postMessage({ id, maju: [n, j] }));
    peringkat = 'jalan'; postMessage({ id, sedia: true });
    modul.FS.writeFile('/input', pgm);
    api.SetPageSegMode(psm); // 11: teks berselerak, seperti skrin app
    if (api.SetImageFile()) throw new Error('imej');
    api.Recognize(null);
    postMessage({ id, tsv: api.GetTSVText(0) });
    api.Clear();
  } catch (e) { postMessage({ id, ralat: String(e?.message || e), peringkat }); }
};
