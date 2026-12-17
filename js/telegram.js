// Hantar teks ke channel Telegram melalui penghubung Cloudflare milik pengguna. Token bot berada di Cloudflare, bukan dalam app ini.
import { t as tr } from './bahasa.js';
import { $, bukaBorang, RalatPengguna } from './util.js';
import { adaPenghubung } from './carian.js';

const SIMPAN = 'setempat-telegram', HAD = 4096, BANYAK = 10, dialog = $('tg-dialog'); // HAD: had Telegram bagi satu mesej
export const channel = () => { try { const c = JSON.parse(localStorage.getItem(SIMPAN)); return /^-100\d+$/.test(c?.id) ? c : null; } catch { return null; } };
export const putusTelegram = () => { localStorage.removeItem(SIMPAN); };

const MESEJ = {
  kunci: () => tr('Kata laluan tak sama dengan yang diisi di Cloudflare.'), arahan: () => tr('Worker Cloudflare awak belum dikemas kini untuk Telegram.'),
  'telegram-belum': () => tr('TELEGRAM_BOT belum diisi di Cloudflare.'), 'telegram-token': () => tr('Token bot tak diterima Telegram. Semak TELEGRAM_BOT di Cloudflare.'),
  'telegram-channel': () => tr('Bot tak dapat hantar ke channel ini. Pastikan bot masih admin dan boleh post.'), 'telegram-had': () => tr('Telegram minta tunggu sekejap. Cuba lagi selepas seminit.'), 'telegram-webhook': () => tr('Bot ini sedang digunakan oleh sistem lain. Buat bot baharu untuk Setempat.'),
};
async function minta(badan) {
  let s, r; try { s = JSON.parse(localStorage.getItem('setempat-ai')); } catch { /* simpanan disekat */ } if (!s?.url) throw new RalatPengguna(tr('Cloudflare belum disambung.'));
  try { r = await fetch(s.url, { method: 'POST', cache: 'no-store', headers: { Authorization: `Bearer ${s.kunci}`, 'Content-Type': 'application/json' }, body: JSON.stringify({ telegram: badan }), signal: AbortSignal.timeout(25000) }); } catch { throw new RalatPengguna(navigator.onLine ? tr('Tiada balasan. Semak channel dahulu sebelum hantar semula.') : tr('Tiada internet.')); }
  const d = await r.json().catch(() => ({})); if (!r.ok) throw new RalatPengguna(MESEJ[d.ralat]?.() || tr('Telegram tak menjawab. Cuba lagi.')); return d;
}
/** Pecahkan teks panjang di hujung perenggan, baris, ayat atau perkataan, supaya setiap bahagian muat satu mesej. */
export function pecahTeks(teks, had = HAD) {
  const hasil = []; let baki = teks.trim();
  while (baki.length > had) {
    const t = baki.slice(0, had + 1); let n = -1; for (const [tanda, tambah] of [['\n\n', 0], ['\n', 0], ['. ', 1], [' ', 0]]) { const i = t.lastIndexOf(tanda, had - tambah); if (i > had / 2) { n = i + tambah; break; } }
    if (n < 0) { n = had; if (/[\uD800-\uDBFF]/.test(baki[n - 1])) n--; }
    hasil.push(baki.slice(0, n).trimEnd()); baki = baki.slice(n).trimStart();
  }
  if (baki) hasil.push(baki); return hasil;
}
let separuh = null; // kalau terputus di tengah, hantaran seterusnya menyambung dari bahagian yang belum dihantar
export async function hantarTeks(teks, fail, kemajuan) {
  const c = channel(), b = pecahTeks(teks); if (b.length > BANYAK) { await minta({ ke: c.id, teks, fail }); return { channel: c.nama, fail: true }; }
  let i = separuh?.teks === teks && separuh.id === c.id ? separuh.n : 0; separuh = null;
  for (; i < b.length; i++) { if (b.length > 1) kemajuan(i + 1, b.length); try { await minta({ ke: c.id, teks: b[i] }); } catch (e) { if (i) { separuh = { teks, id: c.id, n: i }; throw new RalatPengguna(`${tr('{0} daripada {1} bahagian dihantar.', i, b.length)} ${e.message} ${tr('Tekan lagi untuk sambung.')}`); } throw e; } }
  return { channel: c.nama, bil: b.length };
}

/* ---------- Pilih channel ---------- */
let selepas = null; const salah = (t) => { $('tg-salah').textContent = t; $('tg-salah').hidden = !t; };
export function bukaTelegram(fn) { selepas = fn || null; const ada = adaPenghubung(); salah(''); $('tg-pilih').replaceChildren(); $('tg-tiada').hidden = ada; $('tg-langkah').hidden = !ada; $('tg-cari').hidden = !ada; $('tg-cari').classList.remove('dua'); bukaBorang(dialog); }
$('tg-cari').onclick = async () => {
  const b = $('tg-cari'); b.disabled = true; b.textContent = tr('Mencari'); salah(''); $('tg-pilih').replaceChildren();
  try {
    const d = await minta({ channel: true }), s = Array.isArray(d.channel) ? d.channel : [];
    if (!s.length) salah(tr('Channel belum dijumpai. Pastikan @{0} sudah jadi admin, hantar satu post dalam channel itu, kemudian cari lagi.', d.bot));
    $('tg-pilih').replaceChildren(...s.map((c) => { const p = document.createElement('button'); p.type = 'button'; p.className = 'btn'; p.textContent = tr('Guna {0}', c.nama); p.onclick = () => { try { localStorage.setItem(SIMPAN, JSON.stringify({ id: c.id, nama: c.nama })); } catch { salah(tr('Simpanan pelayar disekat atau penuh.')); return; } dialog.close(); selepas?.(c); }; return p; }));
  } catch (e) { salah(e instanceof RalatPengguna ? e.message : tr('Tak menjadi. Cuba lagi.')); }
  b.disabled = false; b.textContent = tr('Cari channel'); b.classList.toggle('dua', !!$('tg-pilih').children.length);
};
$('tg-tutup').onclick = () => dialog.close(); $('tg-sambung').onclick = () => dialog.close(); dialog.onclick = (e) => { if (e.target === dialog) dialog.close(); };
