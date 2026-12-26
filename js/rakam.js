// Rakam Suara: rakam voice over sambil membaca skrip. Audio kekal dalam telefon sebagai WAV.
import { t as tr } from './bahasa.js';
import { gelombangFail, gelombangLangsung, getar } from './sentuhan.js';
import { $, bersihNama, bukaBorang, keadaan, kekalHidup, muatTurun, RalatPengguna, rupaIkon } from './util.js';
import { pasangKongsi } from './kongsi.js';
import { buangRekod, letakRekod, semua } from './simpanan.js';
import { terimaAudio } from './noise.js';
import { pasangBalik } from './balik.js';
import { aktifSkrip, baris, bukaSenarai, namaSkrip, satuSkrip, simpanSkrip, skripVideo, tarikhMasa, videoSkrip } from './skrip.js';
import { bukaTelegram, channel, hantarTeks } from './telegram.js';

const seksyen = $('rakam'), skrip = $('k-skrip'), bacaan = $('k-bacaan'), SAIZ = 'setempat-rakam-saiz';
export const jam = (s) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
const salah = (m) => { $('k-salah').textContent = m; $('k-salah').hidden = !m; };
let kerja = null, hasil = null, hidup = () => {};

/* ---------- Skrip: ditulis di sini, boleh disimpan ke Telegram, dan boleh diimport dalam Teks ke .txt ---------- */
let idSkrip = null, sengajaKosong = false, lihat = 0; const tajuk = $('k-tajuk');
let menghantar = false; const mesej = (m) => { $('k-mesej').textContent = m; $('k-mesej').hidden = !m; }, segarSkrip = () => { $('k-telegram').disabled = menghantar || !skrip.value.trim(); };
/** Tunjuk skrip semasa daripada simpanan. Kotak yang sedang ditaip tak diganggu. */
function segarKotak(paksa) {
  const [idBaru, baru] = aktifSkrip()[0] || []; // skrip yang baru diubah di device lain terus dibuka, kecuali ada skrip lain di skrin
  if (!satuSkrip(idSkrip)) idSkrip = sengajaKosong ? null : idBaru || null; else if (seksyen.hidden && baru?.m > lihat) idSkrip = idBaru; lihat = Math.max(lihat, baru?.m || 0);
  const x = satuSkrip(idSkrip); if (!paksa && [skrip, tajuk].includes(document.activeElement)) { segarKira(); return; }
  if (skrip.value !== (x?.isi || '')) { skrip.value = x?.isi || ''; mesej(''); } tajuk.value = x ? x.tajuk || videoSkrip(x)?.tajuk || '' : '';
  segarKira(); segarSkrip();
}
function segarKira() { const n = aktifSkrip().length, x = satuSkrip(idSkrip); $('k-senarai').textContent = n ? tr('Skrip saya {0}', n) : tr('Skrip saya'); $('k-senarai').disabled = !n; $('k-baharu').disabled = !skrip.value && !tajuk.value; $('k-video').hidden = !(x && videoSkrip(x)); }
/** Buka satu skrip, atau kotak kosong jika id null. */
function pilihSkrip(id) { selaras(); idSkrip = id; sengajaKosong = !id; mesej(''); segarKotak(true); skrip.scrollTop = 0; }
/** Dipanggil dari Papan: buka skrip video itu, atau mulakan yang baharu. */
export function skripUntuk(idVideo) { const ada = skripVideo(idVideo), id = ada || crypto.randomUUID(); if (!ada) simpanSkrip(id, { video: idVideo }); pilihSkrip(id); location.hash = 'rakam'; }
let tunda = 0; function selaras() { if (!tunda) return; clearTimeout(tunda); tunda = 0; dispatchEvent(new Event('setempat-ubah')); } // diselaraskan selepas berhenti menaip
function taip() {
  if (!idSkrip) { if (!skrip.value.trim() && !tajuk.value.trim()) { segarKira(); segarSkrip(); return; } idSkrip = crypto.randomUUID(); }
  const x = satuSkrip(idSkrip), isi = { isi: skrip.value }, v = x && videoSkrip(x)?.tajuk; if (tajuk.value !== (x?.tajuk || v || '')) isi.tajuk = tajuk.value;
  const ok = simpanSkrip(idSkrip, isi); mesej(ok ? '' : tr('Ruang telefon penuh, jadi skrip ini tak disimpan.')); lihat = Math.max(lihat, satuSkrip(idSkrip)?.m || 0); segarKira(); segarSkrip(); clearTimeout(tunda); tunda = setTimeout(selaras, 2500);
}
skrip.oninput = tajuk.oninput = taip; skrip.onblur = tajuk.onblur = () => { selaras(); };
for (const n of ['setempat-skrip', 'setempat-jadual']) addEventListener(n, () => segarKotak()); // dipadam dari senarai, atau skrip baharu dari device lain
$('k-senarai').onclick = () => bukaSenarai(pilihSkrip, true); $('k-baharu').onclick = () => { pilihSkrip(null); tajuk.focus(); };
$('k-telegram').onclick = async () => {
  const b = $('k-telegram'); if (!channel()) { bukaTelegram((c) => mesej(tr('Channel {0} dipilih. Tekan Simpan ke Telegram untuk simpan.', c.nama))); return; }
  menghantar = b.disabled = true; b.textContent = tr('Menyimpan'); mesej('');
  try { const h = await hantarTeks(skrip.value, 'skrip.txt', (n, jumlah) => { b.textContent = tr('Menyimpan {0}/{1}', n, jumlah); }); mesej(h.fail ? tr('Skrip terlalu panjang untuk mesej, jadi ia disimpan sebagai fail di {0}.', h.channel) : h.bil > 1 ? tr('Disimpan di {0} dalam {1} mesej.', h.channel, h.bil) : tr('Disimpan di {0}.', h.channel)); } catch (e) { if (!(e instanceof RalatPengguna)) console.warn(e); mesej(e instanceof RalatPengguna ? e.message : tr('Tak menjadi. Cuba lagi.')); }
  menghantar = false; b.textContent = tr('Simpan ke Telegram'); segarSkrip();
};
segarKotak(true);

/** Pengepala WAV mono 16-bit. */
export function wav(bahagian, kadar) {
  const n = bahagian.reduce((a, b) => a + (b.size ?? b.byteLength), 0), v = new DataView(new ArrayBuffer(44)), t = (o, s) => [...s].forEach((c, i) => v.setUint8(o + i, c.charCodeAt(0)));
  t(0, 'RIFF'); v.setUint32(4, 36 + n, true); t(8, 'WAVEfmt '); v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, 1, true); v.setUint32(24, kadar, true); v.setUint32(28, kadar * 2, true); v.setUint16(32, 2, true); v.setUint16(34, 16, true); t(36, 'data'); v.setUint32(40, n, true);
  return new Blob([v.buffer, ...bahagian], { type: 'audio/wav' });
}

/* ---------- Rakaman dalam telefon ---------- */
const SEMENTARA = '~'; let rakaman = [];
/** Kunci sesi dipegang selagi merakam, supaya tetingkap lain tak menganggap rakaman ini terputus. */
function kunciSesi(sesi) { let lepas = () => {}; navigator.locks?.request(`rakam-${sesi}`, () => new Promise((ok) => { lepas = ok; })).catch(() => {}); return () => lepas(); }
async function buangBahagian(sesi) { for (const x of await semua('rakaman')) if (x.sesi === sesi) await buangRekod('rakaman', x.id); }
function namaBaharu() { const x = satuSkrip(idSkrip), asas = bersihNama(x ? namaSkrip(x) : '').slice(0, 60).trim() || 'voice-over', ada = new Set(rakaman.map((r) => r.nama.toLowerCase())); let n = asas; for (let i = 2; ada.has(n.toLowerCase()); i++) n = `${asas} ${i}`; return n; }
async function sambungTerputus(sesi, isi) {
  isi.sort((a, b) => a.id.localeCompare(b.id)); const a = isi[0], z = isi.at(-1), bait = isi.reduce((n, x) => n + x.blob.size, 0);
  const r = { id: sesi, nama: a.nama, blob: wav(isi.map((x) => x.blob), a.kadar), tempoh: bait / 2 / a.kadar, kuat: z.kuat, masa: a.masa }; await letakRekod('rakaman', r); for (const x of isi) await buangRekod('rakaman', x.id); return r;
}
async function muatRakaman() {
  const lama = (await semua('draf')).find((x) => x.id === 'rakaman'); // sebelum ini hanya satu rakaman disimpan
  if (lama) { await letakRekod('rakaman', { ...lama, id: crypto.randomUUID(), nama: 'voice-over' }); await buangRekod('draf', 'rakaman'); }
  const s = await semua('rakaman'), siap = new Set(s.filter((x) => !x.sesi).map((x) => x.id)), putus = Map.groupBy ? Map.groupBy(s.filter((x) => x.sesi), (x) => x.sesi) : s.filter((x) => x.sesi).reduce((m, x) => m.set(x.sesi, [...(m.get(x.sesi) || []), x]), new Map());
  rakaman = s.filter((x) => !x.sesi && !x.ai); let selamat = null;
  for (const [sesi, isi] of putus) {
    const buatnya = async () => { if (siap.has(sesi)) { for (const x of isi) await buangRekod('rakaman', x.id); } else rakaman.push(selamat = await sambungTerputus(sesi, isi)); };
    if (navigator.locks) await navigator.locks.request(`rakam-${sesi}`, { ifAvailable: true }, (l) => l && buatnya()); else await buatnya();
  }
  rakaman.sort((a, b) => b.masa - a.masa); segarLama();
  if (selamat) tawar(selamat, tr('Rakaman yang terputus berjaya diselamatkan, {0}.', jam(selamat.tempoh)));
}
function tawar(r, teks) { $('k-infolama').textContent = teks; $('k-lama').hidden = false; $('k-buka').onclick = () => { $('k-lama').hidden = true; if (rakaman.includes(r)) papar(r); }; }
export const mb = (n) => `${Math.max(0.1, n / 1048576).toFixed(n < 10485760 ? 1 : 0)} MB`;
const dialogR = $('k-dialograkaman');
function segarLama() { $('k-rakaman').textContent = `${tr('Rakaman')} ${rakaman.length}`; $('k-rakaman').hidden = !rakaman.length; }
function paparRakaman() {
  $('k-senarairakaman').replaceChildren(...rakaman.map((r) => baris(r.nama, [jam(r.tempoh), tarikhMasa(r.masa), mb(r.blob.size)].join(', '), () => { dialogR.close(); papar(r); }, () => buangRakaman(r).then(() => { if (rakaman.length) paparRakaman(); else dialogR.close(); }))));
  $('k-jumlah').textContent = tr('{0} dalam telefon ini. Rakaman tak diselaraskan dan tak masuk dalam salinan data.', mb(rakaman.reduce((n, r) => n + r.blob.size, 0)));
}
async function buangRakaman(r) { await buangRekod('rakaman', r.id); rakaman = rakaman.filter((x) => x.id !== r.id); segarLama(); }
$('k-rakaman').onclick = () => { paparRakaman(); bukaBorang(dialogR); }; $('k-tutuprakaman').onclick = () => dialogR.close(); dialogR.onclick = (e) => { if (e.target === dialogR) dialogR.close(); };

/* ---------- Rakam ---------- */
$('k-mula').onclick = async () => {
  const b = $('k-mula'); if (b.disabled) return; b.disabled = true; salah(''); let strim, ctx;
  try {
    if (!navigator.mediaDevices?.getUserMedia || !window.AudioWorkletNode) throw new Error('tiada sokongan');
    strim = await navigator.mediaDevices.getUserMedia({ audio: { channelCount: 1, echoCancellation: false, noiseSuppression: false, autoGainControl: true } });
    ctx = new AudioContext(); await ctx.audioWorklet.addModule('js/pekerja-rakam.js'); await ctx.resume();
    if (location.hash !== '#rakam') throw new DOMException('', 'AbortError');
    const nod = new AudioWorkletNode(ctx, 'rakam', { numberOfOutputs: 0 }), sumber = ctx.createMediaStreamSource(strim); sumber.connect(nod);
    const sesi = crypto.randomUUID(), k = kerja = { strim, ctx, nod, sesi, nama: namaBaharu(), masa: Date.now(), bahagian: [], kini: [], n: 0, kuat: 0, jeda: false, lajuPos: 0, tulis: Promise.resolve(), lepas: kunciSesi(sesi) };
    nod.port.onmessage = ({ data }) => {
      if (kerja !== k || k.jeda) return;
      k.kini.push(data.isi); k.n += data.isi.length; k.kuat = Math.max(k.kuat, data.puncak); if (k.kini.length >= 60) simpanBahagian(k); // kira-kira setiap 5 saat
      $('k-masa').textContent = jam(k.n / ctx.sampleRate); ombak.tambah(data.puncak);
    };
    $('k-lama').hidden = true;
    strim.getAudioTracks()[0].onended = () => { if (kerja === k) tamat(); }; // mikrofon diambil app lain atau dicabut
    bacaan.textContent = skrip.value.trim() || tr('Tiada skrip. Cakap sahaja.'); bacaan.classList.toggle('kosong', !skrip.value.trim()); $('k-alatskrip').hidden = !skrip.value.trim();
    $('k-masa').textContent = '0:00'; jeda(false); keadaan(seksyen, 'kerja'); ombak.kosong(); getar(); bacaan.scrollTop = 0; scrollTo(0, 0); hidup = await kekalHidup();
  } catch (e) {
    strim?.getTracks().forEach((t) => t.stop()); ctx?.close(); console.warn(e);
    if (e.name !== 'AbortError') salah(e.name === 'NotAllowedError' ? tr('Mikrofon tak dibenarkan. Buka tetapan laman ini dalam Chrome, benarkan Mikrofon, kemudian cuba lagi.') : e.name === 'NotFoundError' ? tr('Tiada mikrofon dijumpai.') : tr('Mikrofon tak dapat dibuka. Tutup app lain yang sedang guna mikrofon, kemudian cuba lagi.'));
  }
  b.disabled = false;
};
const ombak = gelombangLangsung($('k-aras')), ombakFail = gelombangFail($('k-ombak'), $('k-main'));
function jeda(x) { kerja.jeda = x; seksyen.classList.toggle('dijeda', x); $('k-jeda').textContent = x ? tr('Sambung rakam') : tr('Jeda'); $('k-status').textContent = x ? tr('Dijeda') : tr('Sedang merakam'); }
$('k-jeda').onclick = () => jeda(!kerja.jeda);
/** Setiap bahagian terus ditulis ke telefon, jadi rakaman masih ada kalau app tertutup di tengah jalan. */
function simpanBahagian(k) {
  if (!k.kini.length) return; const b = new Blob(k.kini), n = k.bahagian.push(b); k.kini = [];
  k.tulis = k.tulis.then(() => letakRekod('rakaman', { id: `${SEMENTARA}${k.sesi}~${String(n).padStart(6, '0')}`, sesi: k.sesi, kadar: k.ctx.sampleRate, kuat: k.kuat, nama: k.nama, masa: k.masa, blob: b })).catch((e) => console.warn('bahagian', e));
}
/** keMula: ditamatkan dengan butang back, jadi kembali ke skrin mula. Rakaman tetap disimpan. */
async function tamat(keMula) {
  const k = kerja; if (!k) return; kerja = null; hidup(); hidup = () => {};
  k.strim.getTracks().forEach((t) => t.stop()); const kadar = k.ctx.sampleRate; k.ctx.close();
  if (!k.n) { k.lepas(); keadaan(seksyen, 'mula'); salah(tr('Tiada suara dirakam. Cuba lagi.')); return; }
  const r = { id: k.sesi, nama: k.nama, blob: wav([...k.bahagian, ...k.kini], kadar), tempoh: k.n / kadar, kuat: k.kuat, masa: k.masa };
  if (keMula === true) { keadaan(seksyen, 'mula'); scrollTo(0, 0); } else papar(r);
  try { await letakRekod('rakaman', r); rakaman.unshift(r); segarLama(); if (keMula === true) tawar(r, tr('Rakaman disimpan, {0}.', jam(r.tempoh))); await k.tulis; await buangBahagian(k.sesi); navigator.storage?.persist?.().catch(() => {}); } catch (e) { console.warn('rakaman', e); if (keMula === true) papar(r); $('k-simpan').hidden = false; } k.lepas();
}
$('k-tamat').onclick = () => tamat();

/* ---------- Skrip bergerak ---------- */
let lalu = 0;
function gerak(t) {
  const beza = Math.min(100, t - lalu); lalu = t; const v = Number($('k-laju').value);
  if (kerja && !kerja.jeda && v) { const b = bacaan; if (Math.abs(b.scrollTop - kerja.lajuPos) > 2) kerja.lajuPos = b.scrollTop; kerja.lajuPos = Math.min(b.scrollHeight - b.clientHeight, kerja.lajuPos + v * beza / 1000 * 6); b.scrollTop = kerja.lajuPos; } // jari boleh mengubah kedudukan bila-bila masa
  if (kerja) requestAnimationFrame(gerak); else gerak.jalan = false;
}
new MutationObserver(() => { if (kerja && !gerak.jalan) { gerak.jalan = true; lalu = performance.now(); requestAnimationFrame(gerak); } }).observe(seksyen, { attributeFilter: ['data-keadaan'] });
let saiz = 30; try { saiz = Number(localStorage.getItem(SAIZ)) || 30; } catch { /* simpanan disekat */ }
function tukarSaiz(d) { saiz = Math.max(20, Math.min(56, saiz + d)); bacaan.style.fontSize = `${saiz}px`; try { localStorage.setItem(SAIZ, saiz); } catch { /* simpanan disekat */ } }
$('k-kecil').onclick = () => tukarSaiz(-4); $('k-besar').onclick = () => tukarSaiz(4); tukarSaiz(0);

/* ---------- Hasil ---------- */
function papar(r) {
  if (hasil) URL.revokeObjectURL(hasil.url); hasil = { r, url: URL.createObjectURL(r.blob) };
  $('k-main').src = hasil.url; $('k-info').textContent = tr('Rakaman {0}', jam(r.tempoh)); $('k-perlahan').hidden = r.kuat > 0.12; $('k-simpan').hidden = true; $('k-nama').value = r.nama; batalBuang();
  kongsi.semula(); keadaan(seksyen, 'hasil'); ombakFail(r.blob); scrollTo(0, 0);
}
const nama = () => `${bersihNama($('k-nama').value.replace(/\.wav$/i, '')) || 'voice-over'}.wav`;
const kongsi = pasangKongsi($('k-kongsi'), async () => [{ blob: hasil.r.blob, nama: nama() }]);
$('k-nama').oninput = () => kongsi.semula();
$('k-nama').onchange = () => { const r = hasil.r; r.nama = nama().slice(0, -4); if (rakaman.includes(r)) letakRekod('rakaman', r).catch((e) => console.warn('nama', e)); };
$('k-turun').onclick = () => muatTurun(hasil.r.blob, nama());
$('k-noise').onclick = () => { $('k-main').pause(); const f = new File([hasil.r.blob], nama(), { type: 'audio/wav' }); location.hash = 'noise'; terimaAudio(f); };
$('k-semula').onclick = () => { $('k-main').pause(); keadaan(seksyen, 'mula'); scrollTo(0, 0); };
let sah = 0; function batalBuang() { clearTimeout(sah); sah = 0; rupaIkon($('k-buang'), tr('Buang rakaman')); }
$('k-buang').onclick = async () => {
  if (!sah) { rupaIkon($('k-buang'), tr('Buang rakaman'), tr('Tekan lagi untuk buang')); sah = setTimeout(batalBuang, 4000); return; }
  batalBuang(); const { r, url } = hasil; $('k-main').pause(); $('k-main').removeAttribute('src'); URL.revokeObjectURL(url); hasil = null; keadaan(seksyen, 'mula'); scrollTo(0, 0); try { await buangRakaman(r); } catch (e) { console.warn('buang', e); }
};
segarLama(); muatRakaman().catch((e) => console.warn('rakaman', e));
addEventListener('beforeunload', (e) => { if (kerja) e.preventDefault(); });

pasangBalik(['rakam'], seksyen, () => { if (kerja) tamat(true); else $('k-semula').onclick(); return true; }); // rakaman sentiasa disimpan dalam senarai

/** Dipanggil setiap kali skrin dibuka atau ditinggalkan. Rakaman yang ditinggalkan disimpan, tak dibuang. */
export function modRakam(buka) { if (buka) { segarKotak(); dispatchEvent(new Event('setempat-ubah')); return; } $('k-main').pause(); tamat(); }
