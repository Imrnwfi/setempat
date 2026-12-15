// Simpanan gambar dalam telefon (IndexedDB). Digunakan untuk templat poster dan ikon sendiri.
const buka = () => new Promise((ok, gagal) => {
  const r = indexedDB.open('setempat', 1);
  r.onupgradeneeded = () => { for (const n of ['templat', 'ikon']) r.result.createObjectStore(n, { keyPath: 'id', autoIncrement: true }); };
  r.onsuccess = () => ok(r.result); r.onerror = () => gagal(r.error);
});
async function kerja(kedai, mod, fn) {
  const db = await buka();
  try {
    return await new Promise((ok, gagal) => { const t = db.transaction(kedai, mod), r = fn(t.objectStore(kedai)); t.oncomplete = () => ok(r.result); t.onerror = t.onabort = () => gagal(t.error); });
  } finally { db.close(); }
}
export const semua = (kedai) => kerja(kedai, 'readonly', (k) => k.getAll());
/** Simpan rekod. Rekod tanpa id mendapat id baharu. Memulangkan id. */
export const letakRekod = (kedai, rekod) => kerja(kedai, 'readwrite', (k) => k.put(rekod));
export const buangRekod = (kedai, id) => kerja(kedai, 'readwrite', (k) => k.delete(id));
