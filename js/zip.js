// ZIP tanpa mampatan: gambar JPG, PNG dan WebP memang sudah dimampatkan.
const JADUAL = Uint32Array.from({ length: 256 }, (_, n) => {
  for (let k = 0; k < 8; k++) n = n & 1 ? 0xedb88320 ^ (n >>> 1) : n >>> 1;
  return n;
});
function crc32(data) {
  let c = 0xffffffff;
  for (let i = 0; i < data.length; i++) c = JADUAL[(c ^ data[i]) & 255] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}

/** @param {{nama: string, blob: Blob}[]} fail */
export async function buatZip(fail) {
  const kini = new Date(), pusat = [], isi = [];
  const masa = (kini.getHours() << 11) | (kini.getMinutes() << 5) | (kini.getSeconds() >> 1);
  const tarikh = ((kini.getFullYear() - 1980) << 9) | ((kini.getMonth() + 1) << 5) | kini.getDate();
  let ofset = 0, saizPusat = 0;
  for (const { nama, blob } of fail) {
    const n = new TextEncoder().encode(nama), crc = crc32(new Uint8Array(await blob.arrayBuffer()));
    const sama = (v, o) => { // medan yang sama dalam pengepala tempatan dan pusat
      v.setUint16(o, 20, true); v.setUint16(o + 2, 0x0800, true); v.setUint16(o + 6, masa, true); v.setUint16(o + 8, tarikh, true);
      v.setUint32(o + 10, crc, true); v.setUint32(o + 14, blob.size, true); v.setUint32(o + 18, blob.size, true); v.setUint16(o + 22, n.length, true);
    };
    const a = new DataView(new ArrayBuffer(30)); a.setUint32(0, 0x04034b50, true); sama(a, 4);
    const b = new DataView(new ArrayBuffer(46)); b.setUint32(0, 0x02014b50, true); b.setUint16(4, 20, true); sama(b, 6); b.setUint32(42, ofset, true);
    isi.push(a.buffer, n, blob); pusat.push(b.buffer, n);
    ofset += 30 + n.length + blob.size; saizPusat += 46 + n.length;
  }
  const z = new DataView(new ArrayBuffer(22));
  z.setUint32(0, 0x06054b50, true); z.setUint16(8, fail.length, true); z.setUint16(10, fail.length, true);
  z.setUint32(12, saizPusat, true); z.setUint32(16, ofset, true);
  return new Blob([...isi, ...pusat, z.buffer], { type: 'application/zip' });
}
