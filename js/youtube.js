// Data rasmi video YouTube (views, tajuk, tarikh upload) melalui API key milik pengguna. Hanya ID video dihantar ke Google.
import { t as tr } from './bahasa.js';
import { $, RalatPengguna } from './util.js';

const KUNCI = 'setempat-youtube-key', ASAS = 'https://www.googleapis.com/youtube/v3/videos', dialog = $('y-dialog');
export const kunciYouTube = () => { try { return localStorage.getItem(KUNCI) || ''; } catch { return ''; } };
const maklum = () => dispatchEvent(new Event('setempat-status'));
export function putusYouTube() { try { localStorage.removeItem(KUNCI); } catch { /* simpanan disekat */ } maklum(); }

async function tanya(id, bahagian, kunci = kunciYouTube()) {
  let r; try { r = await fetch(`${ASAS}?${new URLSearchParams({ part: bahagian, id: id.join(','), maxResults: 50, key: kunci })}`, { signal: AbortSignal.timeout(15000), credentials: 'omit' }); } catch { throw new RalatPengguna(tr('Tak dapat menghubungi YouTube.'), tr('Semak internet, kemudian cuba lagi.')); }
  const d = await r.json().catch(() => ({})); if (r.ok && Array.isArray(d.items)) return d.items;
  const sebab = JSON.stringify(d.error || ''); console.warn('youtube', r.status, d.error?.status, d.error?.errors?.[0]?.reason); // jangan log kunci
  if (/quotaExceeded|rateLimitExceeded|RESOURCE_EXHAUSTED/.test(sebab)) throw new RalatPengguna(tr('Had percuma YouTube untuk hari ini sudah habis.'), tr('Cuba lagi esok.'));
  if (/accessNotConfigured|SERVICE_DISABLED/.test(sebab)) throw new RalatPengguna(tr('YouTube Data API v3 belum diaktifkan.'), tr('Buat langkah 1, tunggu beberapa minit, kemudian cuba lagi.'));
  if (/API_KEY_INVALID|keyInvalid|API key not valid|API key expired/.test(sebab)) throw new RalatPengguna(tr('API key ini tak diterima.'), tr('Salin semula key penuh dari Google Cloud.'));
  if (r.status === 403) throw new RalatPengguna(tr('Key ini disekat oleh had yang ditetapkan di Google Cloud.'), tr('Benarkan YouTube Data API v3 dan laman imrnwfi.github.io.'));
  throw new RalatPengguna(tr('YouTube sedang bermasalah.'), tr('Cuba lagi sebentar lagi.'));
}
/** Map ID kepada { tajuk, saluran, tarikh (Date), views }. views null jika pemilik menyembunyikannya. Video yang tiada dalam Map sudah dipadam atau private. */
export async function dataVideo(id) {
  const m = new Map();
  for (let i = 0; i < id.length; i += 50) for (const x of await tanya(id.slice(i, i + 50), 'snippet,statistics')) m.set(x.id, { tajuk: String(x.snippet?.title || ''), saluran: String(x.snippet?.channelTitle || ''), tarikh: new Date(x.snippet?.publishedAt), views: x.statistics?.viewCount === undefined ? null : Number(x.statistics.viewCount) });
  return m;
}
export const semakYouTube = () => tanya(['jNQXAC9IVRw'], 'id');

const salah = (t) => { $('y-salah').textContent = t; $('y-salah').hidden = !t; };
export function bukaYouTube() { $('y-key').value = ''; salah(''); dialog.showModal(); dialog.scrollTop = 0; }
$('y-batal').onclick = () => dialog.close();
$('y-borang').onsubmit = async (e) => {
  e.preventDefault(); const k = $('y-key').value.replace(/\s+/g, ''), b = $('y-sambung'); if (b.disabled) return; if (!k) { salah(tr('Tampal API key dahulu.')); $('y-key').focus(); return; }
  b.disabled = true; b.textContent = tr('Menyemak'); salah('');
  try { await tanya(['jNQXAC9IVRw'], 'id', k); localStorage.setItem(KUNCI, k); dialog.close(); maklum(); dispatchEvent(new Event('setempat-youtube')); } catch (r) { salah(r instanceof RalatPengguna ? `${r.message} ${r.cara || ''}` : tr('Tak menjadi. Cuba lagi.')); }
  b.disabled = false; b.textContent = tr('Sambung');
};
export const tutupYouTube = () => { if (dialog.open) dialog.close(); };
