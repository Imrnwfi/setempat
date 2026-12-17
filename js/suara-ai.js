// Suara AI: skrip dijadikan audio oleh ElevenLabs melalui penghubung Cloudflare milik pengguna. API key berada di Cloudflare, bukan dalam app ini.
import { t as tr } from './bahasa.js';
import { $, bukaBorang, RalatPengguna } from './util.js';
import { adaPenghubung } from './carian.js';
import { pecahTeks } from './telegram.js';

const SIMPAN = 'setempat-suara-ai', SEKALI = 4500, KADAR = 44100, CONTOH = 260, dialog = $('sa-dialog'); // SEKALI: aksara bagi satu permintaan, di bawah had semua model
const baca = () => { try { const d = JSON.parse(localStorage.getItem(SIMPAN)); return d && typeof d === 'object' ? d : {}; } catch { return {}; } };
const simpan = (isi) => { try { localStorage.setItem(SIMPAN, JSON.stringify({ ...baca(), ...isi })); } catch { /* simpanan disekat */ } };
const buat = (n, sifat = {}, ...anak) => { const e = Object.assign(document.createElement(n), sifat); e.append(...anak); return e; };
const nom = (n) => Math.round(n).toLocaleString('en-US');
const MESEJ = {
  kunci: () => tr('Kata laluan tak sama dengan yang diisi di Cloudflare.'), arahan: () => tr('Worker Cloudflare awak belum dikemas kini untuk Suara AI.'),
  'intonasi-kuota': () => tr('Had percuma AI Cloudflare hari ini dah habis. Cuba esok, atau taip tag sendiri.'), intonasi: () => tr('Intonasi tak dapat ditambah. Cuba lagi.'),
  'suara-kunci': () => tr('API key tak diterima ElevenLabs. Semak ELEVENLABS di Cloudflare.'), 'suara-izin': () => tr('API key ini tak cukup kebenaran. Benarkan Text to Speech, Voices, Models dan User di ElevenLabs.'),
  'suara-kuota': () => tr('Kredit ElevenLabs tak cukup untuk skrip ini.'), 'suara-had': () => tr('ElevenLabs sedang sibuk. Cuba lagi selepas seminit.'), 'suara-tiada': () => tr('Suara ini tak boleh digunakan melalui API. Pilih suara lain.'),
};
const minta = (badan, isyarat) => hantar({ suara: badan }, isyarat);
async function hantar(badan, isyarat) {
  let s, r; try { s = JSON.parse(localStorage.getItem('setempat-ai')); } catch { /* simpanan disekat */ } if (!s?.url) throw new RalatPengguna(tr('Cloudflare belum disambung.'));
  try { r = await fetch(s.url, { method: 'POST', cache: 'no-store', headers: { Authorization: `Bearer ${s.kunci}`, 'Content-Type': 'application/json' }, body: JSON.stringify(badan), signal: isyarat }); } catch (e) { if (isyarat?.aborted) throw e; throw new RalatPengguna(navigator.onLine ? tr('ElevenLabs tak dapat dihubungi. Cuba lagi.') : tr('Tiada internet.')); }
  if (r.ok) return r; const d = await r.json().catch(() => ({})); if (d.ralat === 'suara-belum') throw Object.assign(new RalatPengguna(tr('ELEVENLABS belum diisi di Cloudflare.')), { belum: true });
  throw new RalatPengguna(MESEJ[d.ralat]?.() || tr('ElevenLabs tak menjawab. Cuba lagi.'));
}

/* ---------- Suara, model dan baki ---------- */
let senarai = null, model = [], baki = null, kerja = null, teks = '', siap = null;
const TETAP = [['eleven_v4', 'Eleven v4'], ['eleven_v3', 'Eleven v3'], ['eleven_multilingual_v2', 'Multilingual v2'], ['eleven_flash_v2_5', 'Flash v2.5']].map(([id, nama]) => ({ id, nama, kos: id.includes('flash') ? 0.5 : 1 }));
const biasa = (x) => /\bshahrul\b/i.test(x.nama); // suara yang biasa digunakan untuk channel
const MILIK = ['cloned', 'professional', 'generated'];
async function muat() {
  const [v, m, b] = await Promise.allSettled([minta({ ambil: 'suara' }), minta({ ambil: 'model' }), minta({ ambil: 'baki' })].map((p) => p.then((r) => r.json()))); if (v.status === 'rejected') throw v.reason;
  senarai = (v.value.voices || []).filter((x) => x?.voice_id).map((x) => ({ id: String(x.voice_id), nama: String(x.name || '').slice(0, 80), milik: MILIK.includes(x.category) && x.is_owner !== false, contoh: /^https:\/\//.test(x.preview_url || '') ? x.preview_url : '', butir: [{ male: tr('Lelaki'), female: tr('Perempuan') }[x.labels?.gender], x.labels?.accent, x.labels?.language].filter((y) => typeof y === 'string').join(', ') })).sort((a, c) => biasa(c) - biasa(a) || c.milik - a.milik || a.nama.localeCompare(c.nama));
  const ada = m.status === 'fulfilled' && Array.isArray(m.value) ? m.value.filter((x) => x.can_do_text_to_speech && (x.languages || []).some((y) => y.language_id === 'ms')).map((x) => ({ id: String(x.model_id), nama: String(x.name || x.model_id), kos: Number(x.model_rates?.character_cost_multiplier) || 1 })) : [];
  model = ada.length ? ada : TETAP; segarBaki(b.status === 'fulfilled' ? b.value : null);
}
function segarBaki(b) { baki = b && Number.isFinite(b.character_limit) ? Math.max(0, b.character_limit - b.character_count) : null; }
const modelKini = () => model.find((x) => x.id === baca().model) || ['eleven_v4', 'eleven_multilingual_v2'].map((k) => model.find((x) => x.id === k)).find(Boolean) || model[0], suaraKini = () => senarai?.find((x) => x.id === baca().id) || senarai?.find(biasa) || null, stabilKini = () => [0, 0.5, 1].includes(baca().stabil) ? baca().stabil : 0.5; // 0 Creative, 0.5 Natural, 1 Robust

/* ---------- Intonasi ---------- */
let bertag = null, menambah = false; // { asal, teks }: salinan skrip dengan tag, skrip asal tak disentuh
const bolehTag = () => /^eleven_v[34]/.test(modelKini().id), adaTag = () => bertag?.asal === teks && bolehTag(), teksKini = () => (adaTag() ? bertag.teks.trim() : '') || teks;
/** Kedudukan mula setiap ayat. Titik dalam angka seperti 6.00 tak dikira. */
function mulaAyat(t) { const p = [0]; for (const m of t.matchAll(/[.!?…]+["”')\]]*\s+|\n+/g)) { const i = m.index + m[0].length; if (i < t.length && i !== p.at(-1)) p.push(i); } return p; }
async function tambahIntonasi() {
  if (menambah) return; const asal = teks, p = mulaAyat(asal), ayat = p.map((x, i) => asal.slice(x, p[i + 1])), tag = new Map(); menambah = true; salah(''); segar();
  try {
    for (let i = 0; i < ayat.length; i += 40) { const d = await (await hantar({ intonasi: ayat.slice(i, i + 40) })).json(); for (const [n, t] of d.tag || []) if (ayat[i + n] && !/^\s*\[/.test(ayat[i + n])) tag.set(i + n, t); }
    if (!tag.size) throw new RalatPengguna(MESEJ.intonasi()); bertag = { asal, teks: ayat.map((x, i) => (tag.has(i) ? `[${tag.get(i)}] ${x}` : x)).join('') }; if (asal === teks) { $('sa-tag').value = bertag.teks; $('sa-hasilcuba').hidden = true; }
  } catch (e) { if (!(e instanceof RalatPengguna)) console.warn(e); if (asal === teks) salah(e instanceof RalatPengguna ? e.message : MESEJ.intonasi()); }
  menambah = false; segar();
}
$('sa-tambahtag').onclick = tambahIntonasi; $('sa-tag').oninput = (e) => { bertag = { asal: teks, teks: e.target.value }; kos(); }; $('sa-buangtag').onclick = () => { bertag = null; segar(); };

/* ---------- Skrin ---------- */
const salah = (t) => { $('sa-salah').textContent = t || ''; $('sa-salah').hidden = !t; };
const main = new Audio(); main.preload = 'none'; let mainButang = null;
function henti() { main.pause(); if (mainButang) { mainButang.classList.remove('main'); mainButang = null; } } main.onended = main.onerror = henti;
function dengar(b, url) { const sama = mainButang === b; henti(); if (sama) return; mainButang = b; b.classList.add('main'); main.src = url; main.play().catch(henti); }
const IKON = '<svg viewBox="0 0 24 24" aria-hidden="true"><path class="mula" d="M8 5.5V18.5L19 12Z"/><path class="henti" d="M8 6V18M16 6V18"/></svg>';
function paparSuara() {
  const kini = suaraKini(), cari = $('sa-cari').value.trim().toLowerCase(), s = senarai.filter((x) => !cari || `${x.nama} ${x.butir}`.toLowerCase().includes(cari)); $('sa-kotakcari').hidden = senarai.length < 9;
  $('sa-senarai').replaceChildren(...s.map((x) => { const b = buat('button', { type: 'button', className: 'sa-pilih', onclick: () => { simpan({ id: x.id, nama: x.nama }); paparSuara(); segar(); } }, buat('b', {}, x.nama), buat('span', {}, [x.milik && tr('Suara saya'), x.butir].filter(Boolean).join(', '))); b.setAttribute('aria-pressed', x === kini); return buat('li', {}, b, ...(x.contoh ? [(() => { const m = buat('button', { type: 'button', className: 'sa-main', innerHTML: IKON, ariaLabel: tr('Dengar {0}', x.nama) }); m.onclick = () => dengar(m, x.contoh); return m; })()] : [])); }));
  if (!s.length) $('sa-senarai').replaceChildren(buat('li', { className: 'malap' }, senarai.length ? tr('Tiada suara dengan nama itu. Simpan suara itu ke My Voices di ElevenLabs dahulu.') : tr('Tiada suara dalam akaun ini. Tambah di ElevenLabs dahulu.')));
}
function kos() {
  const n = teksKini().length * modelKini().kos; $('sa-kos').textContent = baki === null ? tr('Skrip ini guna kira-kira {0} kredit.', nom(n)) : tr('Skrip ini guna kira-kira {0} kredit. Baki awak {1}.', nom(n), nom(baki)); $('sa-kos').className = baki !== null && n > baki ? 'salah' : 'malap'; $('sa-cuba').hidden = teksKini().length <= CONTOH;
}
function segar() {
  const m = modelKini(), x = suaraKini(), ada = adaTag(); $('sa-intonasi').hidden = !bolehTag(); $('sa-kotaktag').hidden = $('sa-buangtag').hidden = !ada; $('sa-tambahtag').disabled = menambah || !!kerja; $('sa-tambahtag').textContent = menambah ? tr('Menambah intonasi') : ada ? tr('Cuba intonasi lain') : tr('Tambah intonasi'); $('sa-model').replaceChildren(...model.map((y) => buat('option', { value: y.id, selected: y === m }, y.nama))); for (const r of dialog.querySelectorAll('[name=vbahasa]')) r.checked = r.value === (baca().bahasa ?? 'ms'); for (const r of dialog.querySelectorAll('[name=vstabil]')) r.checked = +r.value === stabilKini();
  kos(); $('sa-jana').disabled = $('sa-cuba').disabled = !x || !!kerja || menambah;
}
const tunjuk = (n) => { for (const k of ['tiada', 'langkah', 'muat', 'isi', 'kerja']) $(`sa-${k}`).hidden = k !== n; $('sa-tutup').hidden = n === 'kerja'; };
async function sediakan() {
  salah(''); if (!adaPenghubung()) { tunjuk('tiada'); return; } if (senarai) { tunjuk('isi'); paparSuara(); segar(); return; } tunjuk('muat');
  try { await muat(); tunjuk('isi'); paparSuara(); segar(); } catch (e) { if (!(e instanceof RalatPengguna)) console.warn(e); tunjuk('langkah'); if (!e.belum) salah(e instanceof RalatPengguna ? e.message : tr('Tak menjadi. Cuba lagi.')); }
}
/** fn({ blob, tempoh, kuat }) dipanggil bila audio penuh siap. */
export function bukaSuara(t, fn) { teks = t.trim(); siap = fn; if (bertag?.asal === teks) $('sa-tag').value = bertag.teks; $('sa-cari').value = ''; $('sa-hasilcuba').hidden = true; if (!kerja) sediakan(); bukaBorang(dialog); }
export const suaraSibuk = () => !!kerja;
$('sa-semak').onclick = () => { senarai = null; sediakan(); }; $('sa-cari').oninput = paparSuara;
$('sa-model').onchange = (e) => { simpan({ model: e.target.value }); segar(); }; for (const r of dialog.querySelectorAll('[name=vbahasa]')) r.onchange = () => simpan({ bahasa: r.value }); for (const r of dialog.querySelectorAll('[name=vstabil]')) r.onchange = () => simpan({ stabil: +r.value });

/* ---------- Jana ---------- */
let bahagian = new Map(); // bahagian yang sudah dijana dan dibayar, supaya cuba semula selepas terputus tak mengenakan kredit dua kali
async function janaSatu(isi, isyarat, maju) {
  const r = await minta(isi, isyarat), baca1 = r.body.getReader(), b = [], jangka = Math.max(20000, isi.teks.length / 15 * 16000); let n = 0; // MP3 128 kbps, kira-kira 15 aksara sesaat
  try { for (;;) { const { done, value } = await baca1.read(); if (done) break; b.push(value); n += value.length; maju(Math.min(0.97, n / jangka)); } } catch (e) { if (isyarat.aborted) throw e; throw new RalatPengguna(tr('Sambungan terputus semasa menjana. Cuba lagi.')); }
  if (n < 400) throw new RalatPengguna(tr('ElevenLabs tak menjawab. Cuba lagi.')); return new Blob(b, { type: 'audio/mpeg' });
}
async function jana(t, isyarat, maju) {
  const m = modelKini(), s = suaraKini(), b = pecahTeks(t, SEKALI), bh = baca().bahasa ?? 'ms', lama = m.id === 'eleven_multilingual_v2', klip = [], ctx = new OfflineAudioContext(1, 1, KADAR);
  for (let i = 0; i < b.length; i++) {
    const isi = { id: s.id, model: m.id, teks: b[i], stabil: stabilKini(), ...(bh && !lama && { bahasa: bh }), ...(lama && { sebelum: b[i - 1] || '', selepas: b[i + 1] || '' }) }, k = JSON.stringify(isi); // hanya Multilingual v2 menyokong teks sebelum dan selepas, dan ia tak menerima kod bahasa
    if (!bahagian.has(k)) bahagian.set(k, await janaSatu(isi, isyarat, (p) => maju((i + p) / b.length)));
    const a = await ctx.decodeAudioData(await bahagian.get(k).arrayBuffer()); klip.push(a.getChannelData(0)); maju((i + 1) / b.length);
  }
  const n = klip.reduce((x, y) => x + y.length, 0), pcm = new Int16Array(n); let o = 0, kuat = 0; for (const c of klip) for (let i = 0; i < c.length; i++) { const v = Math.max(-1, Math.min(1, c[i])); if (Math.abs(v) > kuat) kuat = Math.abs(v); pcm[o++] = v * 32767; }
  return { pcm, kadar: KADAR, tempoh: n / KADAR, kuat };
}
async function jalankan(t, selesai) {
  if (kerja || !suaraKini()) return; henti(); salah(''); const c = kerja = new AbortController(); tunjuk('kerja'); const maju = (p) => { $('sa-maju').value = p; $('sa-peratus').textContent = `${Math.round(p * 100)}%`; }; maju(0);
  try { const h = await jana(t, c.signal, maju); kerja = null; tunjuk('isi'); await selesai(h); bahagian.clear(); minta({ ambil: 'baki' }).then((r) => r.json()).then((x) => { segarBaki(x); if (dialog.open) segar(); }, () => {}); } catch (e) { kerja = null; tunjuk('isi'); if (!c.signal.aborted) { if (!(e instanceof RalatPengguna)) console.warn(e); salah(e instanceof RalatPengguna ? e.message : tr('Tak menjadi. Cuba lagi.')); if (!dialog.open) bukaBorang(dialog); } }
  segar();
}
let urlCuba = '';
$('sa-cuba').onclick = () => { const p = pecahTeks(teksKini(), CONTOH)[0]; jalankan(p, async (h) => { URL.revokeObjectURL(urlCuba); urlCuba = URL.createObjectURL(siap.wav(h)); $('sa-bunyi').src = urlCuba; $('sa-hasilcuba').hidden = false; $('sa-bunyi').play().catch(() => {}); }); };
$('sa-jana').onclick = () => { $('sa-bunyi').pause(); jalankan(teksKini(), async (h) => { await siap.simpan(h, suaraKini().nama); dialog.close(); }); };
$('sa-batalkerja').onclick = () => kerja?.abort(); $('sa-tutup').onclick = () => dialog.close(); $('sa-sambung').onclick = () => dialog.close();
dialog.onclick = (e) => { if (e.target === dialog && !kerja) dialog.close(); }; dialog.oncancel = (e) => { if (kerja) e.preventDefault(); }; dialog.onclose = () => { henti(); $('sa-bunyi').pause(); };
addEventListener('beforeunload', (e) => { if (kerja) e.preventDefault(); });
