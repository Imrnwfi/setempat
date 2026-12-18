// Selaras antara peranti melalui satu fail dalam repo GitHub private milik pengguna.
// Data dimampatkan dan dikunci (AES-GCM) dalam pelayar sebelum dihantar. GitHub hanya menyimpan teks yang tak boleh dibaca.
import { t as tr } from './bahasa.js';
import { RalatPengguna } from './util.js';
import { buangRekod, letakRekod, semua } from './simpanan.js';

const API = 'https://api.github.com', FAIL = 'setempat.json', PUTARAN = 600000, enk = new TextEncoder();
let shaAkhir = '', etag = ''; // fail terakhir yang dilihat, untuk semakan ringan adaBaharu()
let s = null; // { id, token, pemilik, repo, garam, kunci, masa }. Kunci disimpan sebagai CryptoKey yang tak boleh dieksport; kata laluan tak disimpan.

export async function mulaSelaras() { s = (await semua('selaras')).find((x) => x.id === 'sambungan') || null; return s; }
export const sambungan = () => s && { tempat: `${s.pemilik}/${s.repo}`, masa: s.masa };
export async function putus() { await buangRekod('selaras', 'sambungan'); s = null; }

/* ---------- Kunci ---------- */
export const ke64 = (b) => { let t = ''; for (let i = 0; i < b.length; i += 32768) t += String.fromCharCode(...b.subarray(i, i + 32768)); return btoa(t); };
export const dari64 = (t) => Uint8Array.from(atob(t.replace(/\s/g, '')), (c) => c.charCodeAt(0));
const alir = async (b, a) => new Uint8Array(await new Response(new Blob([b]).stream().pipeThrough(a)).arrayBuffer());
async function buatKunci(kata, garam) {
  const asas = await crypto.subtle.importKey('raw', enk.encode(kata.normalize('NFC')), 'PBKDF2', false, ['deriveKey']);
  return crypto.subtle.deriveKey({ name: 'PBKDF2', hash: 'SHA-256', salt: dari64(garam), iterations: PUTARAN }, asas, { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']);
}
const garamBaharu = () => ke64(crypto.getRandomValues(new Uint8Array(16)));
async function kunci(data, k, garam) {
  const iv = crypto.getRandomValues(new Uint8Array(12)), isi = await alir(enk.encode(JSON.stringify(data)), new CompressionStream('gzip'));
  return JSON.stringify({ app: 'setempat', v: 1, garam, iv: ke64(iv), data: ke64(new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, k, isi))) });
}
async function bukaKunci(f, k) {
  let b; try { b = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: dari64(f.iv) }, k, dari64(f.data)); } catch { throw new RalatPengguna(tr('Kata laluan tak sama dengan device pertama.')); }
  return JSON.parse(new TextDecoder().decode(await alir(b, new DecompressionStream('gzip'))));
}

/* ---------- GitHub ---------- */
let disekat = false; // index.html versi lama belum membenarkan sambungan ke GitHub
document.addEventListener('securitypolicyviolation', (e) => { if (String(e.blockedURI).startsWith(API)) disekat = true; });
async function sebab(e) {
  await new Promise((ok) => setTimeout(ok, 50));
  if (disekat) return new RalatPengguna(tr('App ini masih versi lama. Tutup Setempat sepenuhnya, buka semula dan cuba lagi.'));
  if (!navigator.onLine) return new RalatPengguna(tr('Tak dapat hubungi GitHub. Semak internet.'));
  const sampai = await fetch(`${API}/zen`, { mode: 'no-cors', cache: 'no-store' }).then(() => true, () => false);
  return new RalatPengguna(sampai ? tr('GitHub dapat dihubungi, tetapi sambungan terputus. Cuba lagi. ({0})', e?.message || e) : tr('api.github.com disekat di device atau rangkaian ini. Matikan ad blocker atau Private DNS, atau tukar WiFi, kemudian cuba lagi.'));
}
async function minta(token, laluan, { kaedah = 'GET', badan, boleh = [] } = {}) {
  let r;
  try { r = await fetch(API + laluan, { method: kaedah, cache: 'no-store', headers: { Authorization: `Bearer ${token}`, Accept: 'application/vnd.github+json', ...(badan && { 'Content-Type': 'application/json' }) }, body: badan && JSON.stringify(badan) }); } catch (e) { throw await sebab(e); }
  if (r.ok || boleh.includes(r.status)) return { status: r.status, isi: await r.json().catch(() => ({})) };
  if (r.status === 401) throw new RalatPengguna(tr('Token tak sah atau sudah tamat tempoh. Buat token baharu dan sambung semula.'));
  if (r.status === 404) throw new RalatPengguna(tr('Repo tak dijumpai. Pastikan token diberi akses kepada repo itu.'));
  if (r.status === 429 || r.headers.get('x-ratelimit-remaining') === '0') throw new RalatPengguna(tr('GitHub sibuk. Cuba lagi sebentar.'));
  if (r.status === 403) throw new RalatPengguna(tr('Token ini tak boleh menulis. Contents mesti Read and write.'));
  throw new RalatPengguna(tr('GitHub memberi ralat {0}. Cuba lagi.', r.status));
}
const alamat = (x) => `/repos/${encodeURIComponent(x.pemilik)}/${encodeURIComponent(x.repo)}`;
async function ambil(x) {
  const r = await minta(x.token, `${alamat(x)}/contents/${FAIL}`, { boleh: [404] });
  if (r.status === 404) return { fail: null };
  let t = r.isi.content; if (!t) t = (await minta(x.token, `${alamat(x)}/git/blobs/${r.isi.sha}`)).isi.content; // fail melebihi 1 MB
  let fail; try { fail = JSON.parse(new TextDecoder().decode(dari64(t))); } catch { fail = null; }
  if (fail?.app !== 'setempat' || !fail.garam) throw new RalatPengguna(tr('Fail {0} dalam repo itu bukan milik Setempat.', FAIL));
  return { fail, sha: r.isi.sha };
}
/** Memulangkan false jika peranti lain sempat menulis dahulu. */
async function hantar(x, teks, sha) {
  const r = await minta(x.token, `${alamat(x)}/contents/${FAIL}`, { kaedah: 'PUT', badan: { message: 'Selaras', content: ke64(enk.encode(teks)), ...(sha && { sha }) }, boleh: [409, 422] });
  if (r.status < 300) shaAkhir = r.isi.content?.sha || ''; return r.status < 300;
}

/* Fail gambar berkunci, satu bagi setiap templat atau ikon. Namanya rawak dan tak pernah ditulis semula. */
export async function naikAset(bait) {
  const f = `aset/${crypto.randomUUID()}`;
  for (let i = 0; i < 4; i++) if ((await minta(s.token, `${alamat(s)}/contents/${f}`, { kaedah: 'PUT', badan: { message: 'Selaras', content: ke64(bait) }, boleh: [409] })).status < 300) return f;
  throw new RalatPengguna(tr('GitHub sibuk. Cuba lagi sebentar.'));
}
export async function turunAset(f) {
  if (!/^aset\/[\w-]+$/.test(f)) return null;
  const r = await minta(s.token, `${alamat(s)}/contents/${f}`, { boleh: [404] }); if (r.status === 404) return null;
  return dari64(r.isi.content || (await minta(s.token, `${alamat(s)}/git/blobs/${r.isi.sha}`)).isi.content);
}

/* ---------- Aliran ---------- */
/** gabung(data jauh atau null) mesti memulangkan { data, beza }. beza = true bila salinan di GitHub perlu dikemas kini. */
async function jalan(x, gabung, kata) {
  for (let i = 0; i < 4; i++) {
    const { fail, sha } = await ambil(x); shaAkhir = sha || '';
    if (kata) { x.garam = fail?.garam || garamBaharu(); x.kunci = await buatKunci(kata, x.garam); } else if (fail && fail.garam !== x.garam) throw new RalatPengguna(tr('Kata laluan selaras sudah ditukar di device lain. Putuskan, kemudian sambung semula.'));
    const { data, beza } = await gabung(fail ? await bukaKunci(fail, x.kunci) : null);
    if ((!beza && fail) || await hantar(x, await kunci(data, x.kunci, x.garam), sha)) { x.masa = Date.now(); return x; }
  }
  throw new RalatPengguna(tr('GitHub sibuk. Cuba lagi sebentar.'));
}
export async function sambung({ token, repo, kata }, gabung) {
  token = token.replace(/\W/g, ''); // salin di telefon boleh membawa ruang atau aksara halimunan
  repo = repo.trim().replace(/^https:\/\/github\.com\//, '').replace(/\.git$|\/$/g, '');
  if (!token.startsWith('github_pat_')) throw new RalatPengguna(tr('Token mesti bermula dengan github_pat_. Token jenis lama memberi akses kepada semua repo awak.'));
  if (!/^([\w.-]+\/)?[\w.-]+$/.test(repo)) throw new RalatPengguna(tr('Isi nama repo, contohnya setempat-data.'));
  if (kata.length < 8) throw new RalatPengguna(tr('Kata laluan perlu sekurang-kurangnya 8 aksara.'));
  const [a, b] = repo.split('/'), x = { id: 'sambungan', token, pemilik: b ? a : (await minta(token, '/user')).isi.login, repo: b || a };
  // Data pelanggan tak boleh masuk ke repo awam walaupun berkunci
  if ((await minta(token, alamat(x))).isi.private !== true) throw new RalatPengguna(tr('Repo ini awam. Tukar kepada Private dahulu.'));
  await jalan(x, gabung, kata); await letakRekod('selaras', x); s = x;
}
/** Semakan ringan: adakah device lain sudah menulis? Jawapan 304 daripada GitHub tak dikira dalam had permintaan. */
export async function adaBaharu() {
  if (!s || !shaAkhir) return false; let r; try { r = await fetch(`${API}${alamat(s)}/contents/${FAIL}`, { cache: 'no-store', headers: { Authorization: `Bearer ${s.token}`, Accept: 'application/vnd.github+json', ...(etag && { 'If-None-Match': etag }) }, signal: AbortSignal.timeout(15000) }); } catch { return false; }
  if (r.status !== 200) return false; etag = r.headers.get('etag') || ''; const sha = (await r.json().catch(() => ({}))).sha; return !!sha && sha !== shaAkhir;
}
export async function selaras(gabung) { const x = s; await jalan(x, gabung); if (s === x) await letakRekod('selaras', x); }
export async function tukarKata(kata, gabung) {
  if (kata.length < 8) throw new RalatPengguna(tr('Kata laluan perlu sekurang-kurangnya 8 aksara.'));
  const garam = garamBaharu(), k = await buatKunci(kata, garam), { fail, sha } = await ambil(s);
  const lama = fail && fail.garam === s.garam ? await bukaKunci(fail, s.kunci) : null; // dari device ini, kata laluan yang terlupa pun boleh diganti
  if (!await hantar(s, await kunci((await gabung(lama)).data, k, garam), sha)) throw new RalatPengguna(tr('GitHub sibuk. Cuba lagi sebentar.'));
  Object.assign(s, { garam, kunci: k, masa: Date.now() }); await letakRekod('selaras', s);
}
