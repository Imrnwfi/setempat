// Peringatan lewat post: notifikasi telefon melalui penghubung Cloudflare milik pengguna. Penghubung hanya menyimpan alamat notifikasi device ini dan masa; tajuk video kekal dalam telefon.
import { bahasa, t as tr } from './bahasa.js';
import { $, bukaBorang } from './util.js';
import { adaPenghubung } from './carian.js';
import { sambungan } from './selaras.js';
import { hariLain, tempatan } from './tarikh.js';

// SIMPAN (device ini): { hidup, jam, tanda }. tanda: jadual terakhir yang diterima penghubung. STOR: cache yang dibaca oleh sw.js.
const SIMPAN = 'setempat-peringatan', STOR = 'peringatan-setempat', dialog = $('pr-dialog'), JAM = [18, 20, 21, 22], ULANG = 3;
const baca = () => { try { return { jam: 21, ...JSON.parse(localStorage.getItem(SIMPAN)) }; } catch { return { jam: 21 }; } }, tulis = (x) => { try { localStorage.setItem(SIMPAN, JSON.stringify({ ...baca(), ...x })); } catch { /* simpanan disekat */ } };
const boleh = 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window;
export const jamPost = () => baca().jam;
let senarai = () => [], papar = () => {}, sibuk = false, masa = 0;
async function minta(badan, kekal) {
  const s = JSON.parse(localStorage.getItem('setempat-ai')), r = await fetch(s.url, { method: 'POST', headers: { Authorization: `Bearer ${s.kunci}`, 'Content-Type': 'application/json' }, body: JSON.stringify({ peringatan: badan }), keepalive: !!kekal, ...(!kekal && { signal: AbortSignal.timeout(15000) }) });
  const d = await r.json().catch(() => ({})); if (!r.ok) throw new Error(d.ralat || String(r.status)); return d;
}
const simpanData = async (lain = {}) => { const c = await caches.open(STOR); await c.put('data', new Response(JSON.stringify({ senarai: senarai(), en: bahasa === 'en', selaras: !!sambungan(), ...lain }), { headers: { 'Content-Type': 'application/json' } })); };
/** Masa notifikasi: pada jam pilihan hari siar, kemudian hari-hari berikutnya sehingga tiga kali. */
export function jadualMasa(s, jam, kini = Date.now()) {
  const m = new Set(); for (const x of s) for (let i = 0; i < ULANG; i++) { const d = hariLain(i, new Date(`${x.tarikh}T12:00`)); d.setHours(jam, 0, 0, 0); if (+d > kini) m.add(+d); } return [...m].sort((a, b) => a - b).slice(0, 60);
}
async function langganan() { const r = await navigator.serviceWorker.ready; return r.pushManager.getSubscription(); }
/** Hantar jadual terkini jika berubah. */
async function hantar(kekal) {
  const s = baca(); if (!s.hidup || !boleh || !adaPenghubung()) return; await simpanData(); if (Notification.permission !== 'granted' || !navigator.onLine) return; const l = await langganan(); if (!l) { tulis({ hidup: false }); segar(); return; }
  const m = jadualMasa(senarai(), s.jam), tanda = `${l.endpoint.slice(-24)}|${m.join()}`; if (tanda === s.tanda) return; await minta({ langgan: l.endpoint, masa: m }, kekal); tulis({ tanda });
}
const cuba = (kekal) => hantar(kekal).catch((e) => console.warn('peringatan', String(e?.message || e)));
const nanti = () => { clearTimeout(masa); masa = setTimeout(cuba, 1500); };
const SEBAB = { arahan: () => tr('Worker Cloudflare awak belum dikemas kini. Tunggu beberapa minit, kemudian cuba lagi.'), 'peringatan-belum': () => tr('Worker Cloudflare awak belum dikemas kini. Tunggu beberapa minit, kemudian cuba lagi.'), kunci: () => tr('Kata laluan tak sama dengan yang diisi di Cloudflare.'), 'peringatan-hantar': () => tr('Notifikasi tak dapat dihantar ke telefon ini. Tutup dan hidupkan semula peringatan.') };
const tunjukRalat = (e) => { if (e) console.warn('peringatan', String(e.message || e)); $('pr-salah').textContent = e ? SEBAB[e.message]?.() || (navigator.onLine ? tr('Tak menjadi. Cuba lagi.') : tr('Tiada internet. Cuba lagi nanti.')) : ''; $('pr-salah').hidden = !e; };
const bytes = (t) => Uint8Array.from(atob(t.replace(/-/g, '+').replace(/_/g, '/')), (c) => c.charCodeAt(0));
async function hidupkan() {
  if (await Notification.requestPermission() !== 'granted') { segar(); return; } const r = await navigator.serviceWorker.ready, { kunci } = await minta({ kunci: true }); let l = await r.pushManager.getSubscription();
  if (l && l.options.applicationServerKey && String(new Uint8Array(l.options.applicationServerKey)) !== String(bytes(kunci))) { await l.unsubscribe(); l = null; }
  l ||= await r.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: bytes(kunci) }); tulis({ hidup: true, tanda: '' }); await hantar();
}
async function tutupkan() { const l = await langganan(); tulis({ hidup: false, tanda: '' }); if (l) { if (adaPenghubung()) await minta({ langgan: l.endpoint, masa: [] }).catch(() => {}); await l.unsubscribe(); } }
const nyata = (j) => (bahasa === 'en' ? `${j - 12} pm` : `${j - 12} ${j < 19 ? 'petang' : 'malam'}`);
function segar() {
  const s = baca(), hidup = !!s.hidup && boleh && Notification.permission === 'granted'; $('pr-buka').classList.toggle('hidup', hidup); $('pr-buka').ariaLabel = hidup ? tr('Peringatan post, hidup') : tr('Peringatan post'); if (!dialog.open) return;
  const halang = !boleh ? tr('Browser ini tak menyokong notifikasi. Buka Setempat yang dipasang dari Chrome.') : !adaPenghubung() ? tr('Sambung Cloudflare dalam Tetapan dahulu. Peringatan dihantar melaluinya.') : Notification.permission === 'denied' ? tr('Notifikasi disekat. Buka tetapan telefon, Apps, Setempat, kemudian benarkan Notifications.') : '';
  $('pr-halang').textContent = halang; $('pr-halang').hidden = !halang; $('pr-suis').checked = hidup; $('pr-suis').disabled = !!halang || sibuk; $('pr-cuba').hidden = !hidup; $('pr-cuba').disabled = sibuk;
  $('pr-jam').replaceChildren(...JAM.map((j) => { const b = document.createElement('button'); b.type = 'button'; b.textContent = nyata(j); b.ariaPressed = String(j === s.jam); b.onclick = () => { tulis({ jam: j }); segar(); papar(); cuba(); }; return b; }));
}
const jalankan = async (fn) => { if (sibuk) return; sibuk = true; tunjukRalat(); segar(); try { await fn(); } catch (e) { tunjukRalat(e); } sibuk = false; segar(); };
$('pr-buka').onclick = () => { tunjukRalat(); $('pr-cuba').textContent = tr('Hantar contoh sekarang'); bukaBorang(dialog); segar(); }; $('pr-tutup').onclick = () => dialog.close(); dialog.onclick = (e) => { if (e.target === dialog) dialog.close(); };
$('pr-suis').onchange = (e) => { const ya = e.target.checked; jalankan(ya ? hidupkan : tutupkan); };
$('pr-cuba').onclick = () => jalankan(async () => { const l = await langganan(); if (!l) throw new Error('peringatan-hantar'); await simpanData({ uji: Date.now() }); await minta({ langgan: l.endpoint, uji: true }); $('pr-cuba').textContent = tr('Dihantar, tengok notifikasi'); });
for (const n of ['setempat-ubah', 'setempat-jadual', 'online']) addEventListener(n, nanti);
document.addEventListener('visibilitychange', () => { if (document.hidden) { clearTimeout(masa); cuba(true); } else dariNotifikasi(); });
/** App dibuka dengan menekan notifikasi: terus ke tab Minggu. */
async function dariNotifikasi() { if (!('caches' in window)) return; const c = await caches.open(STOR), r = await c.match('buka'); if (!r) return; await c.delete('buka'); if (Date.now() - Number(await r.text()) > 6e4) return; location.hash = 'jadual'; setTimeout(() => document.querySelector('[name=jpapar][value=minggu]')?.click(), 300); }
export function sediaPeringatan(x) { senarai = x.senarai; papar = x.papar; segar(); setTimeout(cuba, 4000); dariNotifikasi().catch(() => {}); }
export const tutupPeringatan = () => { if (dialog.open) dialog.close(); };
