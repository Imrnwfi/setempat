// Skrip biasa, bukan modul: digunakan oleh pekerja (importScripts) dan halaman utama.
self.Enjin = (() => {
  const ORT = 'https://cdn.jsdelivr.net/npm/onnxruntime-web@1.23.0/dist/';
  const MODEL = {
    halus: { fail: 'isnet8.onnx', bait: 46724964, sisi: 1024, purata: [0.5, 0.5, 0.5], sisihan: [1, 1, 1] },
    pantas: { fail: 'u2netp.onnx', bait: 4574861, sisi: 320, purata: [0.485, 0.456, 0.406], sisihan: [0.229, 0.224, 0.225] },
  };
  const sesi = {};

  async function muatOrt() {
    if (!self.ort) {
      if (self.importScripts) importScripts(ORT + 'ort.wasm.min.js');
      else await new Promise((ok, gagal) => {
        const s = document.createElement('script');
        s.src = ORT + 'ort.wasm.min.js'; s.onload = ok; s.onerror = () => { s.remove(); gagal(new Error('enjin tak dapat dimuat turun')); };
        document.head.append(s);
      });
    }
    ort.env.wasm.wasmPaths = ORT;
    ort.env.wasm.numThreads = 1; // GitHub Pages tiada pengepala untuk berbilang bebenang
  }

  async function muatFail(url, bait, maju) {
    const r = await fetch(url);
    if (!r.ok) throw new Error('model ' + r.status);
    const data = new Uint8Array(bait), baca = r.body.getReader();
    let n = 0;
    for (;;) {
      const { done, value } = await baca.read();
      if (done) break;
      if (n + value.length > bait) throw new Error('saiz model salah');
      data.set(value, n); n += value.length; maju?.(n, bait);
    }
    if (n !== bait) throw new Error('muat turun model terputus');
    return data;
  }

  async function sedia(nama, asas, maju) {
    if (!sesi[nama]) {
      const m = MODEL[nama];
      await muatOrt();
      const data = await muatFail(asas + 'model/' + m.fail, m.bait, maju);
      sesi[nama] = await ort.InferenceSession.create(data, { executionProviders: ['wasm'], enableCpuMemArena: false });
    }
    return sesi[nama];
  }

  /** rgba: piksel sisi x sisi. Memulangkan topeng 0 hingga 255 dengan saiz yang sama. */
  async function jalan(nama, rgba, asas, maju) {
    const m = MODEL[nama], s = await sedia(nama, asas, maju), n = m.sisi * m.sisi, x = new Float32Array(3 * n);
    let maks = 1;
    for (let i = 0; i < rgba.length; i += 4) maks = Math.max(maks, rgba[i], rgba[i + 1], rgba[i + 2]);
    for (let c = 0; c < 3; c++) for (let i = 0; i < n; i++) x[c * n + i] = (rgba[i * 4 + c] / maks - m.purata[c]) / m.sisihan[c];
    const keluar = await s.run({ [s.inputNames[0]]: new ort.Tensor('float32', x, [1, 3, m.sisi, m.sisi]) }, [s.outputNames[0]]);
    const y = keluar[s.outputNames[0]].data;
    let lo = Infinity, hi = -Infinity;
    for (let i = 0; i < n; i++) { if (y[i] < lo) lo = y[i]; if (y[i] > hi) hi = y[i]; }
    const hasil = new Uint8ClampedArray(n), j = hi - lo || 1;
    for (let i = 0; i < n; i++) hasil[i] = ((y[i] - lo) / j) * 255;
    return hasil;
  }
  return { MODEL, sedia, jalan };
})();
