// Suara AI: skrip dijadikan audio oleh ElevenLabs melalui penghubung Cloudflare milik pengguna. API key berada di Cloudflare, bukan dalam app ini.
import { pasangBalik } from './balik.js';
import { t as tr } from './bahasa.js';
import { gelombangFail } from './sentuhan.js';
import { $, bersihNama, bukaBorang, keadaan, kekalHidup, muatTurun, RalatPengguna, rupaIkon } from './util.js';
import { adaPenghubung } from './carian.js';
import { pasangKongsi } from './kongsi.js';
import { jam, mb, wav } from './rakam.js';
import { buangRekod, letakRekod, semua } from './simpanan.js';
import { aktifSkrip, baris, bukaSenarai, namaSkrip, satuSkrip, tarikhMasa } from './skrip.js';
import { pecahTeks } from './telegram.js';

const SIMPAN = 'setempat-suara-ai', SEKALI = 4500, KADAR = 44100, CONTOH = 260, DRAF = 'setempat-suara-skrip', DRAF_LAMA = 'setempat-suara-draf', seksyen = $('suara'), dialog = $('sa-dialog'), kotak = $('sa-skrip'); // SEKALI: aksara bagi satu permintaan, di bawah had semua model
const baca = () => { try { const d = JSON.parse(localStorage.getItem(SIMPAN)); return d && typeof d === 'object' ? d : {}; } catch { return {}; } };
const simpan = (isi) => { try { localStorage.setItem(SIMPAN, JSON.stringify({ ...baca(), ...isi })); } catch { /* simpanan disekat */ } };
const buat = (n, sifat = {}, ...anak) => { const e = Object.assign(document.createElement(n), sifat); e.append(...anak); return e; };
const nom = (n) => Math.round(n).toLocaleString('en-US');
const MESEJ = {
  kunci: () => tr('Kata laluan tak sama dengan yang diisi di Cloudflare.'), arahan: () => tr('Worker Cloudflare awak belum dikemas kini untuk Suara AI.'),
  'intonasi-kuota': () => tr('Had percuma AI Cloudflare hari ini dah habis. Cuba esok, atau taip tag sendiri.'), intonasi: () => tr('Intonasi tak dapat ditambah. Cuba lagi.'),
  'suara-kunci': () => tr('API key tak diterima ElevenLabs. Semak ELEVENLABS di Cloudflare.'), 'suara-izin': () => tr('API key ini tak cukup kebenaran. Benarkan Text to Speech, Voices, Models dan User di ElevenLabs.'),
  'suara-izintts': () => tr('API key ini belum dibenarkan menjana suara. Di ElevenLabs, ubah key Setempat dan pilih Access untuk Text to Speech.'), 'suara-pelan': () => tr('Pelan ElevenLabs awak tak membenarkan suara atau model ini melalui API.'),
  'suara-kuota': () => tr('Kredit ElevenLabs tak cukup untuk skrip ini.'), 'suara-had': () => tr('ElevenLabs sedang sibuk. Cuba lagi selepas seminit.'), 'suara-tiada': () => tr('Suara ini tak boleh digunakan melalui API. Pilih suara lain.'),
};
const minta = (badan, isyarat) => hantar({ suara: badan }, isyarat);
async function hantar(badan, isyarat) {
  let s, r; try { s = JSON.parse(localStorage.getItem('setempat-ai')); } catch { /* simpanan disekat */ } if (!s?.url) throw new RalatPengguna(tr('Cloudflare belum disambung.'));
  try { r = await fetch(s.url, { method: 'POST', cache: 'no-store', headers: { Authorization: `Bearer ${s.kunci}`, 'Content-Type': 'application/json' }, body: JSON.stringify(badan), signal: isyarat }); } catch (e) { if (isyarat?.aborted) throw e; throw new RalatPengguna(navigator.onLine ? tr('ElevenLabs tak dapat dihubungi. Cuba lagi.') : tr('Tiada internet.')); }
  if (r.ok) return r; const d = await r.json().catch(() => ({})); if (d.ralat === 'suara-belum') throw Object.assign(new RalatPengguna(tr('ELEVENLABS belum diisi di Cloudflare.')), { belum: true });
  throw new RalatPengguna((MESEJ[d.ralat]?.() || tr('ElevenLabs tak menjawab. Cuba lagi.')) + (d.butir ? ` (${d.butir})` : d.ralat ? '' : ` (${r.status})`));
}

/* ---------- Suara, model dan baki ---------- */
let senarai = null, baki = null, kerja = null, audio = [];
const TETAP = [['eleven_v4', 'Eleven v4'], ['eleven_v3', 'Eleven v3'], ['eleven_multilingual_v2', 'Multilingual v2'], ['eleven_flash_v2_5', 'Flash v2.5']].map(([id, nama]) => ({ id, nama, kos: id.includes('flash') ? 0.5 : 1 })); let model = TETAP;
const biasa = (x) => (/shahrul.*natural\s*podcast/i.test(x.nama) ? 2 : /\bshahrul\b/i.test(x.nama) ? 1 : 0); // senarai disusun ikut ini, jadi Natural Podcast dahulu: suara yang biasa digunakan untuk channel
const MILIK = ['cloned', 'professional', 'generated'];
async function muat() {
  const [v, m, b] = await Promise.allSettled([minta({ ambil: 'suara' }), minta({ ambil: 'model' }), minta({ ambil: 'baki' })].map((p) => p.then((r) => r.json()))); if (v.status === 'rejected') throw v.reason;
  senarai = (v.value.voices || []).filter((x) => x?.voice_id).map((x) => ({ id: String(x.voice_id), nama: String(x.name || '').slice(0, 80), milik: MILIK.includes(x.category) && x.is_owner !== false, contoh: /^https:\/\//.test(x.preview_url || '') ? x.preview_url : '', butir: [{ male: tr('Lelaki'), female: tr('Perempuan') }[x.labels?.gender], x.labels?.accent, x.labels?.language].filter((y) => typeof y === 'string').join(', ') })).sort((a, c) => biasa(c) - biasa(a) || c.milik - a.milik || a.nama.localeCompare(c.nama));
  const ada = m.status === 'fulfilled' && Array.isArray(m.value) ? m.value.filter((x) => x.can_do_text_to_speech && (x.languages || []).some((y) => y.language_id === 'ms')).map((x) => ({ id: String(x.model_id), nama: String(x.name || x.model_id), kos: Number(x.model_rates?.character_cost_multiplier) || 1 })) : [];
  model = ada.length ? ada : TETAP; segarBaki(b.status === 'fulfilled' ? b.value : null);
}
let mintaKe = 0, tungguBaki = 0;
async function ambilBaki() { const n = ++mintaKe; try { const x = await (await minta({ ambil: 'baki' })).json(); if (n === mintaKe) { segarBaki(x); segar(); } } catch { /* baki lama kekal */ } }
/** ElevenLabs kadang-kadang lambat menolak kredit, jadi baki disemak beberapa kali sehingga ia berubah. */
function tungguTolak() {
  clearTimeout(tungguBaki); const asal = baki, lewat = [4000, 12000, 30000];
  const cuba = async () => { await ambilBaki(); if (asal !== null && baki !== null && baki < asal) paparTolak(asal - baki); else if (lewat.length) tungguBaki = setTimeout(cuba, lewat.shift()); }; cuba();
}
function segarBaki(b) { baki = b && Number.isFinite(b.character_limit) ? Math.max(0, b.character_limit - b.character_count) : null; }
const modelKini = () => model.find((x) => x.id === baca().model) || ['eleven_v4', 'eleven_multilingual_v2'].map((k) => model.find((x) => x.id === k)).find(Boolean) || model[0], suaraKini = () => senarai?.find((x) => x.id === baca().id) || senarai?.find(biasa) || null, stabilKini = () => [0, 0.5, 1].includes(baca().stabil) ? baca().stabil : 0.5; // 0 Creative, 0.5 Natural, 1 Robust

/* ---------- Meter kredit ---------- */
const TENANG = matchMedia('(prefers-reduced-motion: reduce)');
/** Angka bergerak dari nilai yang sedang dipapar ke nilai baharu. */
function gerakAngka(e, ke) {
  const dari = e.nilai ?? 0; if (e.ke === ke) return; e.ke = ke; cancelAnimationFrame(e.bingkai); const letak = (n) => { e.nilai = n; e.textContent = nom(n); };
  if (TENANG.matches || !e.offsetParent) { letak(ke); return; } const mula = performance.now(), lama = 650;
  const langkah = (t) => { const p = Math.min(1, Math.max(0, (t - mula) / lama)); letak(p === 1 ? ke : dari + (ke - dari) * (1 - (1 - p) ** 3)); if (p < 1) e.bingkai = requestAnimationFrame(langkah); }; e.bingkai = requestAnimationFrame(langkah);
}
/** Sebaik ElevenLabs menolak kredit, jumlahnya dipapar sekejap di atas baki, yang turun pada masa sama. */
let masaTolak = 0; function paparTolak(n) { const e = $('sa-baki'); $('sa-tolak').textContent = `\u2212${nom(n)}`; e.classList.add('tolak'); clearTimeout(masaTolak); masaTolak = setTimeout(() => e.classList.remove('tolak'), 3500); }

/* ---------- Skrip ---------- */
// Satu rekod, { semasa: { teks, tajuk, m } }, diselaraskan macam skrip Rakam Suara. Yang terakhir diubah menang di semua device.
let tajuk = '', menambah = false, tundaDraf = 0;
const bacaDraf = () => { try { const x = JSON.parse(localStorage.getItem(DRAF))?.semasa; return x && typeof x.teks === 'string' ? x : null; } catch { return null; } }, tulisDraf = (x) => { try { localStorage.setItem(DRAF, JSON.stringify({ semasa: x })); } catch { /* simpanan penuh atau disekat */ } };
try { const d = JSON.parse(localStorage.getItem(DRAF_LAMA)); if (d?.teks && !bacaDraf()) tulisDraf({ teks: String(d.teks), tajuk: String(d.tajuk || ''), m: 1 }); localStorage.removeItem(DRAF_LAMA); } catch { /* tiada draf lama */ }
{ const d = bacaDraf(); if (d) { kotak.value = d.teks; tajuk = String(d.tajuk || ''); } }
function hantarDraf() { if (!tundaDraf) return; clearTimeout(tundaDraf); tundaDraf = 0; dispatchEvent(new Event('setempat-ubah')); } // diselaraskan selepas berhenti menaip
function simpanDraf() { if (!kotak.value.trim()) tajuk = ''; tulisDraf({ teks: kotak.value, tajuk, m: Math.max(Date.now(), (bacaDraf()?.m || 0) + 1) }); clearTimeout(tundaDraf); tundaDraf = setTimeout(hantarDraf, 2500); }
/** Skrip yang baru diubah di device lain. Kotak yang sedang ditaip atau dijana tak diganggu. */
function terimaDraf() {
  const d = bacaDraf(); if (!d || d.teks === kotak.value || menambah || kerja || document.activeElement === kotak) return; const lama = kotak.value, namaLama = tajuk;
  kotak.value = d.teks; tajuk = String(d.tajuk || ''); $('sa-hasilcuba').hidden = true; segar(); if (lama.trim()) mesej(tr('Skrip dikemas kini dari device lain.'), () => { tajuk = namaLama; letakTeks(lama); mesej(''); }); else mesej('');
}
addEventListener('setempat-jadual', terimaDraf); kotak.onblur = () => { hantarDraf(); setTimeout(terimaDraf); };
const TAG = /\[[a-z][a-z ,'-]{1,38}\][ \t]?/g, buangTag = (t) => t.replace(TAG, ''), adaTag = () => kotak.value.search(TAG) >= 0;
const bolehTag = () => /^eleven_v[34]/.test(modelKini().id), teksKini = () => (bolehTag() ? kotak.value : buangTag(kotak.value)).trim(); // model lain akan membaca tag itu kuat-kuat
/** Mesej di bawah skrip, dengan butang Undur jika teks lama diganti. */
function mesej(t, undur) { $('sa-mesej').replaceChildren(t || '', ...(undur ? [' ', buat('button', { type: 'button', className: 'pautan', onclick: undur }, tr('Undur'))] : [])); $('sa-mesej').hidden = !t; }
function letakTeks(t) { kotak.value = t; kotak.scrollTop = 0; $('sa-hasilcuba').hidden = true; simpanDraf(); segar(); }
kotak.oninput = () => { mesej(''); simpanDraf(); segar(); };
function masuk(id) {
  const x = satuSkrip(id), lama = kotak.value, namaLama = tajuk; if (!x?.isi.trim()) return; tajuk = namaSkrip(x); letakTeks(x.isi);
  if (lama.trim() && lama !== x.isi) mesej(tr('Teks lama diganti dengan skrip dari Rakam Suara.'), () => { tajuk = namaLama; letakTeks(lama); mesej(''); }); else mesej(tr('Skrip dari Rakam Suara diimport.'));
}
$('sa-kosongkan').onclick = () => { const lama = kotak.value, namaLama = tajuk; letakTeks(''); salah(''); mesej(tr('Skrip dikosongkan.'), () => { tajuk = namaLama; letakTeks(lama); mesej(''); }); hantarDraf(); };
$('sa-import').onclick = () => { const s = aktifSkrip().filter(([, x]) => x.isi.trim()); if (!s.length) mesej(tr('Belum ada skrip dalam Rakam Suara.')); else if (s.length === 1) masuk(s[0][0]); else bukaSenarai(masuk, false); };

/* ---------- Intonasi ---------- */
/** Kedudukan mula setiap ayat. Titik dalam angka seperti 6.00 tak dikira. */
function mulaAyat(t) { const p = [0]; for (const m of t.matchAll(/[.!?…]+["”')\]]*\s+|\n+/g)) { const i = m.index + m[0].length; if (i < t.length && i !== p.at(-1)) p.push(i); } return p; }
async function tambahIntonasi() {
  if (menambah || kerja) return; const asal = kotak.value, bersih = buangTag(asal).trim(), p = mulaAyat(bersih), ayat = p.map((x, i) => bersih.slice(x, p[i + 1])), tag = new Map(); menambah = true; kotak.readOnly = true; salah(''); mesej(''); segar();
  try {
    for (let i = 0; i < ayat.length; i += 40) { const d = await (await hantar({ intonasi: ayat.slice(i, i + 40) })).json(); for (const [n, t] of d.tag || []) if (ayat[i + n]?.trim()) tag.set(i + n, t); }
    if (!tag.size) throw new RalatPengguna(MESEJ.intonasi()); letakTeks(ayat.map((x, i) => (tag.has(i) ? `[${tag.get(i)}] ${x}` : x)).join('')); // perkataan asal tak pernah ditulis semula
  } catch (e) { if (!(e instanceof RalatPengguna)) console.warn(e); salah(e instanceof RalatPengguna ? e.message : MESEJ.intonasi()); }
  menambah = kotak.readOnly = false; segar(); terimaDraf();
}
$('sa-tambahtag').onclick = tambahIntonasi; $('sa-buangtag').onclick = () => letakTeks(buangTag(kotak.value));

/* ---------- Skrin ---------- */
const salah = (t) => { $('sa-salah').textContent = t || ''; $('sa-salah').hidden = !t; };
const main = new Audio(); main.preload = 'none'; let mainButang = null;
function henti() { main.pause(); if (mainButang) { mainButang.classList.remove('main'); mainButang = null; } } main.onended = main.onerror = henti;
function dengar(b, url) { const sama = mainButang === b; henti(); if (sama) return; mainButang = b; b.classList.add('main'); main.src = url; main.play().catch(henti); }
const IKON = '<svg viewBox="0 0 24 24" aria-hidden="true"><path class="mula" d="M8 5.5V18.5L19 12Z"/><path class="henti" d="M8 6V18M16 6V18"/></svg>', butirSuara = (x) => [x.milik && tr('Suara saya'), x.butir].filter(Boolean).join(', ');
function paparSuara() {
  const kini = suaraKini(), cari = $('sa-cari').value.trim().toLowerCase(), s = senarai.filter((x) => !cari || `${x.nama} ${x.butir}`.toLowerCase().includes(cari)); $('sa-kotakcari').hidden = senarai.length < 9;
  $('sa-senarai').replaceChildren(...s.map((x) => { const b = buat('button', { type: 'button', className: 'sa-pilih', onclick: () => { simpan({ id: x.id, nama: x.nama }); paparSuara(); segar(); } }, buat('b', {}, x.nama), buat('span', {}, butirSuara(x))); b.setAttribute('aria-pressed', x === kini); return buat('li', {}, b, ...(x.contoh ? [(() => { const m = buat('button', { type: 'button', className: 'sa-main', innerHTML: IKON, ariaLabel: tr('Dengar {0}', x.nama) }); m.onclick = () => dengar(m, x.contoh); return m; })()] : [])); }));
  if (!s.length) $('sa-senarai').replaceChildren(buat('li', { className: 'malap' }, senarai.length ? tr('Tiada suara dengan nama itu. Simpan suara itu ke My Voices di ElevenLabs dahulu.') : tr('Tiada suara dalam akaun ini. Tambah di ElevenLabs dahulu.')));
}
function segar() {
  const m = modelKini(), x = suaraKini(), t = teksKini(), n = t.length * m.kos, ada = adaTag(), sedia = !!senarai && !!t && !menambah && !kerja;
  $('sa-namasuara').textContent = x?.nama || (senarai ? tr('Pilih suara') : baca().nama || tr('Mengambil suara awak')); $('sa-butirsuara').textContent = x ? butirSuara(x) : ''; $('sa-suara').disabled = !senarai;
  $('sa-model').replaceChildren(...model.map((y) => buat('option', { value: y.id, selected: y === m }, y.nama))); for (const r of seksyen.querySelectorAll('[name=vbahasa]')) r.checked = r.value === (baca().bahasa ?? 'ms'); for (const r of seksyen.querySelectorAll('[name=vstabil]')) r.checked = +r.value === stabilKini();
  $('sa-intonasi').hidden = !bolehTag(); $('sa-buangtag').hidden = !ada; $('sa-petuatag').hidden = !ada || !bolehTag(); $('sa-buangtag').disabled = menambah; $('sa-tambahtag').disabled = menambah || !t; $('sa-import').disabled = menambah; $('sa-tambahtag').textContent = menambah ? tr('Menambah intonasi') : ada ? tr('Cuba intonasi lain') : tr('Tambah intonasi');
  const kurang = baki !== null && n > baki, angka = $('sa-baki'); $('sa-guna').hidden = !t; gerakAngka($('sa-guna').querySelector('b'), Math.round(n)); $('sa-kurang').hidden = !kurang; $('sa-kurang').textContent = kurang ? tr('Kredit tak cukup. Kurang {0}.', nom(n - baki)) : '';
  angka.hidden = baki === null || $('sa-isi').hidden; if (baki !== null) { gerakAngka(angka.lastElementChild, baki); angka.setAttribute('aria-label', tr('Baki {0} kredit', nom(baki))); } $('sa-kosongkan').hidden = !kotak.value; $('sa-kosongkan').disabled = menambah;
  $('sa-cuba').disabled = $('sa-jana').disabled = !sedia || !x; $('sa-cuba').hidden = !!t && t.length <= CONTOH; $('sa-audio').hidden = !audio.length; $('sa-audio').textContent = tr('Audio saya {0}', audio.length);
}
const tunjuk = (n) => { for (const k of ['tiada', 'langkah', 'isi']) $(`sa-${k}`).hidden = k !== n; };
let memuat = false;
async function sediakan() {
  if (!adaPenghubung()) { salah(''); tunjuk('tiada'); return; } if (senarai) { tunjuk('isi'); segar(); if (!kerja) ambilBaki(); return; } if (memuat) return; memuat = true; salah('');
  tunjuk('isi'); segar(); // skrip boleh terus ditulis sementara suara dimuatkan
  try { await muat(); simpan({ sah: 1 }); } catch (e) {
    if (!(e instanceof RalatPengguna)) console.warn(e); if (e.belum || !baca().sah) tunjuk('langkah'); if (!e.belum) { salah(e instanceof RalatPengguna ? e.message : tr('Tak menjadi. Cuba lagi.')); if (baca().sah) $('sa-salah').append(' ', buat('button', { type: 'button', className: 'pautan', onclick: sediakan }, tr('Cuba lagi'))); }
  }
  memuat = false; segar();
}
$('sa-semak').onclick = sediakan; $('sa-cari').oninput = paparSuara; $('sa-suara').onclick = () => { $('sa-cari').value = ''; paparSuara(); bukaBorang(dialog); }; $('sa-tutup').onclick = () => dialog.close(); dialog.onclick = (e) => { if (e.target === dialog) dialog.close(); }; dialog.onclose = henti;
$('sa-model').onchange = (e) => { simpan({ model: e.target.value }); segar(); }; for (const r of seksyen.querySelectorAll('[name=vbahasa]')) r.onchange = () => simpan({ bahasa: r.value }); for (const r of seksyen.querySelectorAll('[name=vstabil]')) r.onchange = () => simpan({ stabil: +r.value });

/* ---------- Jana ---------- */
let bahagian = new Map(); // bahagian yang sudah dijana dan dibayar, supaya cuba semula selepas terputus tak mengenakan kredit dua kali
async function janaSatu(isi, isyarat, maju) {
  const r = await minta(isi, isyarat), baca1 = r.body.getReader(), b = [], jangka = Math.max(20000, isi.teks.length / 15 * 16000); let n = 0; // MP3 128 kbps, kira-kira 15 aksara sesaat
  try { for (;;) { const { done, value } = await baca1.read(); if (done) break; b.push(value); n += value.length; maju(Math.min(0.97, n / jangka)); } } catch (e) { if (isyarat.aborted) throw e; throw new RalatPengguna(tr('Sambungan terputus semasa menjana. Cuba lagi.')); }
  if (n < 400) throw new RalatPengguna(tr('ElevenLabs menghantar audio kosong. Cuba lagi.')); return new Blob(b, { type: 'audio/mpeg' });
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
  if (kerja) { keadaan(seksyen, 'kerja'); return; } // ditinggalkan dengan butang back semasa masih menjana
  if (kerja || !suaraKini() || !t) return; henti(); $('sa-bunyi').pause(); salah(''); mesej(''); const c = kerja = new AbortController(); keadaan(seksyen, 'kerja'); scrollTo(0, 0); const maju = (p) => { $('sa-maju').value = p; $('sa-peratus').textContent = `${Math.round(p * 100)}%`; }; maju(0); const lepas = await kekalHidup();
  try { const h = await jana(t, c.signal, maju); kerja = null; keadaan(seksyen, 'mula'); await selesai(h); bahagian.clear(); tungguTolak(); } catch (e) { kerja = null; keadaan(seksyen, 'mula'); if (!c.signal.aborted) { if (!(e instanceof RalatPengguna)) console.warn(e); salah(e instanceof RalatPengguna ? e.message : tr('Tak menjadi. Cuba lagi.')); } }
  lepas(); segar(); terimaDraf(); if (!$('sa-salah').hidden) $('sa-salah').scrollIntoView({ block: 'center' });
}
const jadiWav = (h) => wav([h.pcm], h.kadar); let urlCuba = '';
$('sa-cuba').onclick = () => jalankan(pecahTeks(teksKini(), CONTOH)[0], async (h) => { URL.revokeObjectURL(urlCuba); urlCuba = URL.createObjectURL(jadiWav(h)); $('sa-bunyi').src = urlCuba; $('sa-hasilcuba').hidden = false; if (!seksyen.hidden) $('sa-bunyi').play().catch(() => {}); });
$('sa-jana').onclick = () => jalankan(teksKini(), async (h) => {
  const r = { id: crypto.randomUUID(), nama: namaBaharu(), blob: jadiWav(h), tempoh: h.tempoh, kuat: h.kuat, masa: Date.now(), ai: 1 }; papar(r);
  try { await letakRekod('rakaman', r); audio.unshift(r); navigator.storage?.persist?.().catch(() => {}); } catch (e) { console.warn('suara', e); $('sa-taksimpan').hidden = false; }
});
$('sa-batalkerja').onclick = () => kerja?.abort(); addEventListener('beforeunload', (e) => { if (kerja) e.preventDefault(); });

/* ---------- Hasil dan audio tersimpan ---------- */
let hasil = null; const dialogA = $('sa-dialogaudio');
function namaBaharu() { const asas = bersihNama(tajuk || buangTag(kotak.value).trim().split('\n')[0]).slice(0, 60).trim().replace(/\.+$/, '') || 'suara-ai', ada = new Set(audio.map((r) => r.nama.toLowerCase())); let n = asas; for (let i = 2; ada.has(n.toLowerCase()); i++) n = `${asas} ${i}`; return n; }
function papar(r) { if (hasil) URL.revokeObjectURL(hasil.url); hasil = { r, url: URL.createObjectURL(r.blob) }; $('sa-main').src = hasil.url; $('sa-info').textContent = tr('Audio {0}', jam(r.tempoh)); $('sa-taksimpan').hidden = true; $('sa-nama').value = r.nama; batalBuang(); kongsi.semula(); keadaan(seksyen, 'hasil'); scrollTo(0, 0); ombakFail(r.blob); }
const ombakFail = gelombangFail($('sa-ombak'), $('sa-main'));
const namaFail = () => `${bersihNama($('sa-nama').value.replace(/\.wav$/i, '')) || 'suara-ai'}.wav`, kongsi = pasangKongsi($('sa-kongsi'), async () => [{ blob: hasil.r.blob, nama: namaFail() }]);
$('sa-nama').oninput = () => kongsi.semula(); $('sa-nama').onchange = () => { const r = hasil.r; r.nama = namaFail().slice(0, -4); if (audio.includes(r)) letakRekod('rakaman', r).catch((e) => console.warn('nama', e)); };
$('sa-turun').onclick = () => muatTurun(hasil.r.blob, namaFail()); $('sa-semula').onclick = () => { $('sa-main').pause(); keadaan(seksyen, 'mula'); segar(); scrollTo(0, 0); };
async function buangAudio(r) { await buangRekod('rakaman', r.id); audio = audio.filter((x) => x.id !== r.id); segar(); }
let sah = 0; function batalBuang() { clearTimeout(sah); sah = 0; rupaIkon($('sa-buang'), tr('Buang audio')); }
$('sa-buang').onclick = async () => {
  if (!sah) { rupaIkon($('sa-buang'), tr('Buang audio'), tr('Tekan lagi untuk buang')); sah = setTimeout(batalBuang, 4000); return; }
  batalBuang(); const { r, url } = hasil; $('sa-main').pause(); $('sa-main').removeAttribute('src'); URL.revokeObjectURL(url); hasil = null; keadaan(seksyen, 'mula'); scrollTo(0, 0); try { await buangAudio(r); } catch (e) { console.warn('buang', e); }
};
function paparAudio() {
  $('sa-senaraiaudio').replaceChildren(...audio.map((r) => baris(r.nama, [jam(r.tempoh), tarikhMasa(r.masa), mb(r.blob.size)].join(', '), () => { dialogA.close(); papar(r); }, () => buangAudio(r).then(() => { if (audio.length) paparAudio(); else dialogA.close(); }))));
  $('sa-jumlah').textContent = tr('{0} dalam telefon ini. Audio tak diselaraskan dan tak masuk dalam salinan data.', mb(audio.reduce((n, r) => n + r.blob.size, 0)));
}
$('sa-audio').onclick = () => { $('sa-bunyi').pause(); paparAudio(); bukaBorang(dialogA); }; $('sa-tutupaudio').onclick = () => dialogA.close(); dialogA.onclick = (e) => { if (e.target === dialogA) dialogA.close(); };
semua('rakaman').then((s) => { audio = s.filter((x) => x.ai).sort((a, b) => b.masa - a.masa); segar(); }).catch((e) => console.warn('suara', e));

document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible' && !seksyen.hidden && senarai && !kerja) ambilBaki(); }); // contohnya selepas menambah kredit di laman ElevenLabs

pasangBalik(['suara'], seksyen, (k) => { if (k !== 'hasil') return false; $('sa-semula').onclick(); return true; }); // audio siap ada dalam senarai
/** Dipanggil setiap kali skrin dibuka atau ditinggalkan. Penjanaan diteruskan walaupun pengguna buka fungsi lain. */
export function modSuara(buka) { if (buka) { sediakan(); terimaDraf(); dispatchEvent(new Event('setempat-ubah')); return; } hantarDraf(); henti(); $('sa-bunyi').pause(); $('sa-main').pause(); }
