// Jana Gambar: teks kepada gambar dengan Cloudflare Workers AI melalui penghubung dalam akaun pengguna sendiri (folder pekerja-ai).
// Hanya arahan, saiz dan gambar rujukan atau ikon yang dipilih dihantar. Alamat dan kata laluan disimpan dalam peranti ini sahaja.
import { t as tr } from './bahasa.js';
import { $, bersihNama, muatTurun, RalatPengguna } from './util.js';
import { pasangKongsi } from './kongsi.js';
import { siapIkon } from './ikon3d.js';
import { bilaIkon, buangIkon, ikonKini, pulihIkon } from './ikon-studio.js';

const SIMPAN = 'setempat-ai', seksyen = $('jana'), PASANG = 'https://deploy.workers.cloudflare.com/?url=https://github.com/Imrnwfi/setempat/tree/main/pekerja-ai';
let sambungan = null, hasil = [], kini = null, rujukan = null, bukaAi = false; // rujukan: { b64, url }. Dalam mod ikon, bahagian AI hanya dibuka jika diminta
try { const x = JSON.parse(localStorage.getItem(SIMPAN)); if (x) { new URL(x.url); sambungan = x; } } catch { /* simpanan disekat, atau rekod rosak: anggap belum disambung */ }
$('ai-pasang').href = PASANG;

const MESEJ = { kunci: () => tr('Kata laluan tak sama dengan yang diisi di Cloudflare.'), 'kunci-belum-diset': () => tr('KUNCI belum diisi di Cloudflare, atau kurang daripada 8 aksara.'), kuota: () => tr('Kuota percuma hari ini sudah habis. Ia diset semula pada 8 pagi.'), model: () => tr('AI tak dapat buat gambar ini. Ubah arahan dan cuba lagi.') };
async function minta(x, badan) {
  let r;
  try { r = await fetch(x.url, { method: 'POST', cache: 'no-store', headers: { Authorization: `Bearer ${x.kunci}`, 'Content-Type': 'application/json' }, body: JSON.stringify(badan) }); } catch {
    throw new RalatPengguna(navigator.onLine ? tr('Alamat itu tak memberi balasan. Semak alamat workers.dev awak.') : tr('Tiada internet.'));
  }
  if (r.ok) return r;
  const k = (await r.json().catch(() => ({}))).ralat;
  throw new RalatPengguna(MESEJ[k]?.() || tr('AI memberi ralat {0}. Cuba lagi.', r.status));
}
const mesej = (e) => { if (e instanceof RalatPengguna) return e.message; console.warn(e); return tr('Tak menjadi. Cuba lagi.'); };
const salah = (t) => { for (const e of seksyen.querySelectorAll('.salah')) { e.textContent = t; e.hidden = !t; } };

const nilai = (n) => seksyen.querySelector(`[name=${n}]:checked`).value;
const jenis = () => nilai('aimod');
const modIkon = () => nilai('aimod') === 'ikon';
const fail = () => (kini.lutsinar ? { blob: kini[kini.latar].blob, nama: 'ikon-3d.png' } : { blob: kini.blob, nama: `${bersihNama(kini.arahan.slice(0, 40).trim()) || 'gambar'}.${kini.blob.type === 'image/png' ? 'png' : 'jpg'}` });
const kongsi = pasangKongsi($('ai-kongsi'), async () => [fail()]);
function segarKosong() { $('ai-kosong').hidden = !($('ai-arahan').value || rujukan || kini || $('ai-ubah').value); }
function papar() {
  segarKosong(); $('ai-jana').dataset.mod = nilai('aimod');
  $('i3').hidden = !modIkon(); $('i3-ai').setAttribute('aria-expanded', bukaAi);
  const ai = !modIkon() || (bukaAi && !!ikonKini()); $('ai-sambung').hidden = !ai || !!sambungan; $('ai-jana').hidden = !ai || !sambungan; salah('');
  if (kini?.jenis !== jenis()) kini = hasil.findLast((h) => h.jenis === jenis()) || null;
  $('ai-hasil').hidden = !kini; seksyen.dataset.keadaan = hasil.length ? 'hasil' : 'mula'; $('ai-buat').textContent = kini ? tr('Jana lagi') : modIkon() ? tr('Tukar jadi 3D') : tr('Jana gambar'); $('ai-buat').classList.toggle('dua', !!kini);
  if (!kini) return;
  $('ai-nota').hidden = kini.model !== 'kuota' && kini.model !== 'ringkas'; $('ai-nota').textContent = kini.model === 'kuota' ? tr('Kuota kualiti tinggi hari ini sudah habis, jadi gambar ini guna model ringkas. Ia diset semula pada 8 pagi.') : tr('Model kualiti tinggi tak dapat digunakan, jadi gambar ini guna model ringkas.');
  $('ai-latar').hidden = !kini.lutsinar; $('ai-gambar').classList.toggle('petak-petak-latar', kini.latar === 'lutsinar');
  if (kini.lutsinar) { seksyen.querySelector(`[name=ailatar][value=${kini.latar}]`).checked = true; kini.url = kini[kini.latar].url; }
  $('ai-gambar').src = kini.url; $('ai-gambar').alt = kini.arahan; kongsi?.semula();
  const sini = hasil.filter((h) => h.jenis === jenis());
  $('ai-lama').replaceChildren(...(sini.length < 2 ? [] : sini.map((h, i) => { const b = document.createElement('button'), g = document.createElement('img'); b.type = 'button'; b.setAttribute('aria-label', tr('Gambar {0}', i + 1)); b.setAttribute('aria-pressed', h === kini); g.src = h.url; g.alt = ''; b.append(g); b.onclick = () => { kini = h; papar(); }; return b; })));
}
function sibuk(ya) {
  seksyen.classList.toggle('sibuk', ya); $('ai-buat').disabled = $('ai-kosong').disabled = ya; if (!ya) return; tamatUndur();
  $('ai-buat').textContent = tr('Sedang dijana'); seksyen.dataset.keadaan = 'kerja'; $('ai-hasil').hidden = false;
  $('ai-latar').hidden = true; $('ai-gambar').classList.remove('petak-petak-latar');
  const [a, b] = (modIkon() ? '1:1' : nilai('aisaiz')).split(':'); seksyen.style.setProperty('--bentuk', a / b); $('ai-gambar').src = 'data:image/gif;base64,R0lGODlhAQABAAAAACH5BAEKAAEALAAAAAABAAEAAAICTAEAOw=='; $('ai-gambar').alt = '';
}
$('ai-borangsambung').onsubmit = async (e) => {
  e.preventDefault(); salah('');
  let u = $('ai-url').value.trim(); if (u && !/^https?:/.test(u)) u = `https://${u}`;
  let host = ''; try { host = new URL(u).hostname; } catch { /* alamat tak lengkap */ }
  if (!host.endsWith('.workers.dev')) { salah(tr('Alamat mesti berakhir dengan workers.dev.')); return; }
  const x = { url: `https://${host}/`, kunci: $('ai-kunci').value.trim() }, b = $('ai-sambungbtn'); if (x.kunci.length < 8) { salah(tr('Kata laluan perlu sekurang-kurangnya 8 aksara.')); return; }
  b.disabled = true; b.textContent = tr('Menyambung');
  try { await minta(x, { semak: true }); sambungan = x; $('ai-kunci').value = ''; try { localStorage.setItem(SIMPAN, JSON.stringify(x)); } catch { /* guna sehingga app ditutup */ } papar(); } catch (r) { salah(mesej(r)); }
  b.disabled = false; b.textContent = tr('Sambung');
};
$('ai-borang').onsubmit = async (e) => {
  e.preventDefault(); const jadiIkon = modIkon(), ikon = ikonKini(), kunci = ikon?.kunci, arahan = $(jadiIkon ? 'ai-ubah' : 'ai-arahan').value.trim();
  if (jadiIkon && !ikon) { salah(tr('Pilih gambar ikon dahulu.')); return; }
  if (!jadiIkon && !arahan) { salah(tr('Tulis dahulu gambar yang awak nak.')); $('ai-arahan').focus(); return; }
  salah(''); $('ai-arahan').blur(); sibuk(true); $('ai-hasil').scrollIntoView({ block: 'nearest', behavior: 'smooth' });
  try {
    const r = await minta(sambungan, jadiIkon ? { mod: 'ikon', arahan, rujukan: ikon.b64, kunci } : { arahan, saiz: nilai('aisaiz'), ...(rujukan && { rujukan: rujukan.b64 }) }), blob = await r.blob();
    if (!/^image\/(jpeg|png)$/.test(blob.type)) throw new RalatPengguna(MESEJ.model());
    kini = { jenis: jadiIkon ? 'ikon' : 'gambar', blob, arahan: arahan || tr('Ikon 3D'), model: r.headers.get('X-Model'), url: URL.createObjectURL(blob), ...(jadiIkon && await siapIkon(blob)) }; hasil.push(kini); if (hasil.length > 12) URL.revokeObjectURL(hasil.shift().url);
    sibuk(false); papar(); $('ai-hasil').scrollIntoView({ block: 'nearest', behavior: 'smooth' });
  } catch (r) { sibuk(false); papar(); salah(mesej(r)); }
};
$('ai-arahan').oninput = () => { salah(''); segarKosong(); };
$('ai-arahan').onkeydown = (e) => { if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) $('ai-borang').requestSubmit(); };
$('ai-rujukan').onchange = async (e) => {
  const f = e.target.files[0]; e.target.value = ''; if (!f) return;
  try { // model menerima rujukan di bawah 512 x 512 piksel
    const g = await createImageBitmap(f), s = Math.min(1, 504 / Math.max(g.width, g.height)), k = document.createElement('canvas'); k.width = Math.max(1, Math.round(g.width * s)); k.height = Math.max(1, Math.round(g.height * s));
    const c = k.getContext('2d'); c.fillStyle = '#fff'; c.fillRect(0, 0, k.width, k.height); c.imageSmoothingQuality = 'high'; c.drawImage(g, 0, 0, k.width, k.height); g.close();
    const url = k.toDataURL('image/jpeg', 0.92); rujukan = { url, b64: url.split(',')[1] }; salah('');
  } catch { salah(tr('Gambar ini tak dapat dibuka. Cuba JPG, PNG atau WebP.')); }
  paparRujukan();
};
bilaIkon(() => papar());
$('i3-ai').onclick = () => { bukaAi = !bukaAi; papar(); if (bukaAi) $('i3-ai').scrollIntoView({ block: 'start', behavior: 'smooth' }); };
$('ai-ubah').oninput = segarKosong;
for (const r of seksyen.querySelectorAll('[name=aimod]')) r.onchange = () => papar();
for (const r of seksyen.querySelectorAll('[name=ailatar]')) r.onchange = () => { kini.latar = r.value; papar(); };
function paparRujukan() {
  $('ai-adarujukan').hidden = !rujukan; $('ai-rujukan').parentElement.hidden = !!rujukan; if (rujukan) $('ai-gambarrujukan').src = rujukan.url; segarKosong(); }
$('ai-buangrujukan').onclick = () => { rujukan = null; paparRujukan(); };
/* Kosongkan arahan, rujukan dan hasil. Boleh diundur selama 8 saat, kerana gambar yang belum dimuat turun tiada salinan lain. */
let tamatUndur = () => {};
$('ai-kosong').onclick = () => {
  tamatUndur(); const lama = { arahan: $('ai-arahan').value, ubah: $('ai-ubah').value, rujukan, ikon: modIkon() ? ikonKini() : null, hasil, kini }, b = document.createElement('button'), n = $('ai-undur');
  $('ai-arahan').value = $('ai-ubah').value = ''; rujukan = null; if (modIkon()) buangIkon(); hasil = []; kini = null; paparRujukan(); papar();
  const habis = () => { clearTimeout(masa); n.hidden = true; tamatUndur = () => {}; }, masa = setTimeout(() => tamatUndur(), 8000);
  tamatUndur = () => { habis(); for (const h of lama.hasil) URL.revokeObjectURL(h.url); };
  b.type = 'button'; b.className = 'pautan'; b.textContent = tr('Undur');
  b.onclick = () => { habis(); $('ai-arahan').value = lama.arahan; $('ai-ubah').value = lama.ubah; ({ rujukan, hasil, kini } = lama); pulihIkon(lama.ikon); paparRujukan(); papar(); };
  n.replaceChildren(tr('Dikosongkan.'), ' ', b); n.hidden = false; scrollTo({ top: 0, behavior: 'smooth' });
};
$('ai-turun').onclick = () => { const { blob, nama } = fail(); muatTurun(blob, nama); };
export function putusAi() { sambungan = null; try { localStorage.removeItem(SIMPAN); } catch { /* simpanan disekat */ } papar(); }
$('ai-putus').onclick = putusAi;
export const alamatAi = () => sambungan && new URL(sambungan.url).hostname;
export const semakAi = () => minta(sambungan, { semak: true });
/** Tunjuk borang sambungan walaupun mod Ikon 3D dipilih. */
export function bukaSambungAi() { const r = seksyen.querySelector('[name=aimod][value=gambar]'); r.checked = true; papar(); }
papar();
