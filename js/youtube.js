// Data rasmi video YouTube (views, tajuk, tarikh upload) melalui API key milik pengguna. Hanya ID video dihantar ke Google.
import { t as tr } from './bahasa.js';
import { $, bukaBorang, RalatPengguna } from './util.js';

const KUNCI = 'setempat-youtube-key', ASAS = 'https://www.googleapis.com/youtube/v3/', dialog = $('y-dialog');
export const kunciYouTube = () => { try { return localStorage.getItem(KUNCI) || ''; } catch { return ''; } };
const maklum = () => dispatchEvent(new Event('setempat-status'));
export function putusYouTube() { try { localStorage.removeItem(KUNCI); } catch { /* simpanan disekat */ } maklum(); }

async function minta(laluan, soalan, kunci = kunciYouTube()) {
  let r; try { r = await fetch(`${ASAS}${laluan}?${new URLSearchParams({ maxResults: 50, ...soalan, key: kunci })}`, { signal: AbortSignal.timeout(15000), credentials: 'omit' }); } catch { throw new RalatPengguna(tr('Tak dapat menghubungi YouTube.'), tr('Semak internet, kemudian cuba lagi.')); }
  const d = await r.json().catch(() => ({})); if (r.ok && Array.isArray(d.items)) return d;
  const sebab = JSON.stringify(d.error || ''); console.warn('youtube', r.status, d.error?.status, d.error?.errors?.[0]?.reason); // jangan log kunci
  if (/quotaExceeded|rateLimitExceeded|RESOURCE_EXHAUSTED/.test(sebab)) throw new RalatPengguna(tr('Had percuma YouTube untuk hari ini sudah habis.'), tr('Cuba lagi esok.'));
  if (/accessNotConfigured|SERVICE_DISABLED/.test(sebab)) throw new RalatPengguna(tr('YouTube Data API v3 belum diaktifkan.'), tr('Buat langkah 1, tunggu beberapa minit, kemudian cuba lagi.'));
  if (/API_KEY_INVALID|keyInvalid|API key not valid|API key expired/.test(sebab)) throw new RalatPengguna(tr('API key ini tak diterima.'), tr('Salin semula key penuh dari Google Cloud.'));
  if (laluan.startsWith('playlist') && (r.status === 404 || /playlistNotFound|playlistItemsNotAccessible/.test(sebab))) throw tiadaPlaylist();
  if (r.status === 403) throw new RalatPengguna(tr('Key ini disekat oleh had yang ditetapkan di Google Cloud.'), tr('Benarkan YouTube Data API v3 dan laman imrnwfi.github.io.'));
  throw new RalatPengguna(tr('YouTube sedang bermasalah.'), tr('Cuba lagi sebentar lagi.'));
}
const tiadaPlaylist = () => new RalatPengguna(tr('Playlist ini tak dapat dibaca.'), tr('Pastikan ia Public atau Unlisted di YouTube, kemudian cuba lagi.'));
const tanya = async (id, bahagian, kunci) => (await minta('videos', { part: bahagian, id: id.join(',') }, kunci)).items;
/** Semua video dalam satu playlist: { tajuk, video: [{ id, tajuk, saluran, tarikh (Date) }], lebih }. Video yang private atau sudah dipadam dilangkau. */
const HADPLAYLIST = 500;
export async function dataPlaylist(id) {
  const [p, isi] = await Promise.all([minta('playlists', { part: 'snippet', id }), (async () => {
    const s = []; let token = ''; do { const d = await minta('playlistItems', { part: 'snippet,contentDetails', playlistId: id, ...(token && { pageToken: token }) }); s.push(...d.items); token = d.nextPageToken || ''; } while (token && s.length < HADPLAYLIST); return { s, lebih: !!token };
  })()]); if (!p.items.length && !isi.s.length) throw tiadaPlaylist();
  const ada = new Set(), video = isi.s.map((x) => ({ id: String(x.contentDetails?.videoId || x.snippet?.resourceId?.videoId || ''), tajuk: String(x.snippet?.title || ''), saluran: String(x.snippet?.videoOwnerChannelTitle || ''), tarikh: new Date(x.contentDetails?.videoPublishedAt || NaN) }))
    .filter((x) => /^[\w-]{11}$/.test(x.id) && !(Number.isNaN(+x.tarikh) && /^(private|deleted) video$/i.test(x.tajuk)) && !ada.has(x.id) && ada.add(x.id)); // playlist boleh mengandungi video yang sama dua kali
  return { tajuk: String(p.items[0]?.snippet?.title || ''), video, lebih: isi.lebih };
}
/** Map ID kepada { tajuk, saluran, tarikh (Date), views }. views null jika pemilik menyembunyikannya. Video yang tiada dalam Map sudah dipadam atau private. */
export async function dataVideo(id) {
  const m = new Map();
  for (let i = 0; i < id.length; i += 50) for (const x of await tanya(id.slice(i, i + 50), 'snippet,statistics')) m.set(x.id, { tajuk: String(x.snippet?.title || ''), huraian: String(x.snippet?.description || ''), saluran: String(x.snippet?.channelTitle || ''), idSaluran: String(x.snippet?.channelId || ''), tarikh: new Date(x.snippet?.publishedAt), views: x.statistics?.viewCount === undefined ? null : Number(x.statistics.viewCount) });
  return m;
}
/** Komen peringkat atas yang terkini di semua video satu saluran, sehingga had. jawab: balasan saluran itu sendiri, jika ada. Nama penulis tak diambil. */
export async function dataKomen(saluran, had) {
  const s = []; let token = ''; do { const d = await minta('commentThreads', { part: 'snippet,replies', allThreadsRelatedToChannelId: saluran, order: 'time', textFormat: 'plainText', maxResults: 100, ...(token && { pageToken: token }) });
    for (const x of d.items) { const k = x.snippet?.topLevelComment, y = k?.snippet; if (k?.id && x.snippet.videoId && y?.textDisplay) s.push({ id: String(k.id), v: String(x.snippet.videoId), teks: String(y.textDisplay), masa: +new Date(y.publishedAt) || 0, suka: Number(y.likeCount) || 0, balas: Number(x.snippet.totalReplyCount) || 0, oleh: String(y.authorChannelId?.value || ''), jawab: String((x.replies?.comments || []).map((z) => z.snippet).filter((z) => z?.authorChannelId?.value === saluran).sort((a, b) => new Date(a.publishedAt) - new Date(b.publishedAt))[0]?.textDisplay || '') }); } token = d.nextPageToken || '';
  } while (token && s.length < had); return s;
}
export const semakYouTube = () => tanya(['jNQXAC9IVRw'], 'id');

const salah = (t) => { $('y-salah').textContent = t; $('y-salah').hidden = !t; };
export function bukaYouTube() { $('y-key').value = ''; salah(''); bukaBorang(dialog); }
$('y-batal').onclick = () => dialog.close();
$('y-borang').onsubmit = async (e) => {
  e.preventDefault(); const k = $('y-key').value.replace(/\s+/g, ''), b = $('y-sambung'); if (b.disabled) return; if (!k) { salah(tr('Tampal API key dahulu.')); $('y-key').focus(); return; }
  b.disabled = true; b.textContent = tr('Menyemak'); salah('');
  try { await tanya(['jNQXAC9IVRw'], 'id', k); localStorage.setItem(KUNCI, k); dialog.close(); maklum(); dispatchEvent(new Event('setempat-youtube')); } catch (r) { salah(r instanceof RalatPengguna ? `${r.message} ${r.cara || ''}` : tr('Tak menjadi. Cuba lagi.')); }
  b.disabled = false; b.textContent = tr('Sambung');
};
export const tutupYouTube = () => { if (dialog.open) dialog.close(); };
