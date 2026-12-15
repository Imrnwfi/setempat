// Fail yang dikongsi dari galeri: sw.js menyimpannya sebentar, modul ini mengambil dan memadamnya.
export async function ambilTerima() {
  try {
    const c = await caches.open('terima-setempat'), r = await c.match('fail');
    if (!r) return null;
    await c.delete('fail');
    const b = await r.blob(), nama = decodeURIComponent(r.headers.get('x-nama') || '') || 'fail';
    return new File([b], nama, { type: r.headers.get('content-type') || b.type });
  } catch { return null; }
}
export const iaVideo = (f) => f.type.startsWith('video/') || (!f.type.startsWith('image/') && /\.(mp4|mov|webm|m4v|mkv|3gp)$/i.test(f.name));
