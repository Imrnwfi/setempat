// Jana Gambar: teks kepada gambar dengan Cloudflare Workers AI melalui penghubung dalam akaun pengguna sendiri (folder pekerja-ai).
// Hanya arahan, saiz dan gambar rujukan (jika dipilih) dihantar. Alamat dan kata laluan disimpan dalam peranti ini sahaja.
import { t as tr } from './bahasa.js';
import { $, bersihNama, muatTurun, RalatPengguna } from './util.js';
import { pasangKongsi } from './kongsi.js';

const SIMPAN = 'setempat-ai', seksyen = $('jana'), PASANG = 'https://deploy.workers.cloudflare.com/?url=https://github.com/Imrnwfi/setempat/tree/main/pekerja-ai';
let sambungan = null, hasil = [], kini = null, rujukan = null; // rujukan: { b64, url }
try { sambungan = JSON.parse(localStorage.getItem(SIMPAN)); } catch { /* simpanan disekat */ }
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
const fail = () => ({ blob: kini.blob, nama: `${bersihNama(kini.arahan.slice(0, 40).trim()) || 'gambar'}.${kini.blob.type === 'image/png' ? 'png' : 'jpg'}` });
const kongsi = pasangKongsi($('ai-kongsi'), async () => [fail()]);
function papar() {
  $('ai-sambung').hidden = !!sambungan; $('ai-jana').hidden = !sambungan; salah('');
  $('ai-hasil').hidden = !kini; seksyen.dataset.keadaan = kini ? 'hasil' : 'mula'; $('ai-buat').textContent = kini ? tr('Jana lagi') : tr('Jana gambar'); $('ai-buat').classList.toggle('dua', !!kini);
  if (!kini) return;
  $('ai-nota').hidden = kini.model !== 'kuota' && kini.model !== 'ringkas'; $('ai-nota').textContent = kini.model === 'kuota' ? tr('Kuota kualiti tinggi hari ini sudah habis, jadi gambar ini guna model ringkas. Ia diset semula pada 8 pagi.') : tr('Model kualiti tinggi tak dapat digunakan, jadi gambar ini guna model ringkas.');
  $('ai-gambar').src = kini.url; $('ai-gambar').alt = kini.arahan; kongsi?.semula();
  $('ai-lama').replaceChildren(...(hasil.length < 2 ? [] : hasil.map((h, i) => { const b = document.createElement('button'), g = document.createElement('img'); b.type = 'button'; b.setAttribute('aria-label', tr('Gambar {0}', i + 1)); b.setAttribute('aria-pressed', h === kini); g.src = h.url; g.alt = ''; b.append(g); b.onclick = () => { kini = h; papar(); }; return b; })));
}
function sibuk(ya) {
  seksyen.classList.toggle('sibuk', ya); $('ai-buat').disabled = ya; if (!ya) return;
  $('ai-buat').textContent = tr('Sedang dijana'); seksyen.dataset.keadaan = 'kerja'; $('ai-hasil').hidden = false;
  const [a, b] = nilai('aisaiz').split(':'); seksyen.style.setProperty('--bentuk', a / b); $('ai-gambar').src = 'data:image/gif;base64,R0lGODlhAQABAAAAACH5BAEKAAEALAAAAAABAAEAAAICTAEAOw=='; $('ai-gambar').alt = '';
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
  e.preventDefault(); const arahan = $('ai-arahan').value.trim(); if (!arahan) { salah(tr('Tulis dahulu gambar yang awak nak.')); $('ai-arahan').focus(); return; }
  salah(''); $('ai-arahan').blur(); sibuk(true); $('ai-hasil').scrollIntoView({ block: 'nearest', behavior: 'smooth' });
  try {
    const r = await minta(sambungan, { arahan, saiz: nilai('aisaiz'), ...(rujukan && { rujukan: rujukan.b64 }) }), blob = await r.blob();
    if (!/^image\/(jpeg|png)$/.test(blob.type)) throw new RalatPengguna(MESEJ.model());
    kini = { blob, arahan, model: r.headers.get('X-Model'), url: URL.createObjectURL(blob) }; hasil.push(kini); if (hasil.length > 12) URL.revokeObjectURL(hasil.shift().url);
    sibuk(false); papar(); $('ai-hasil').scrollIntoView({ block: 'nearest', behavior: 'smooth' });
  } catch (r) { sibuk(false); papar(); salah(mesej(r)); }
};
$('ai-arahan').oninput = () => salah('');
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
function paparRujukan() { $('ai-adarujukan').hidden = !rujukan; $('ai-rujukan').parentElement.hidden = !!rujukan; if (rujukan) $('ai-gambarrujukan').src = rujukan.url; }
$('ai-buangrujukan').onclick = () => { rujukan = null; paparRujukan(); };
$('ai-turun').onclick = () => { const { blob, nama } = fail(); muatTurun(blob, nama); };
$('ai-putus').onclick = () => { sambungan = null; try { localStorage.removeItem(SIMPAN); } catch { /* simpanan disekat */ } papar(); };
papar();
