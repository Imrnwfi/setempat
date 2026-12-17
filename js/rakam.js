// Rakam Suara: rakam voice over sambil membaca skrip. Audio kekal dalam telefon sebagai WAV.
import { t as tr } from './bahasa.js';
import { $, bersihNama, keadaan, kekalHidup, muatTurun, RalatPengguna } from './util.js';
import { pasangKongsi } from './kongsi.js';
import { buangRekod, letakRekod, semua } from './simpanan.js';
import { terimaAudio } from './noise.js';
import { bukaTelegram, channel, hantarTeks } from './telegram.js';

const seksyen = $('rakam'), skrip = $('k-skrip'), SKRIP = 'setempat-rakam-skrip', bacaan = $('k-bacaan'), SAIZ = 'setempat-rakam-saiz';
const jam = (s) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
const salah = (m) => { $('k-salah').textContent = m; $('k-salah').hidden = !m; };
let kerja = null, hasil = null, hidup = () => {};

/* ---------- Skrip: ditulis di sini, boleh disimpan ke Telegram, dan boleh diimport dalam Teks ke .txt ---------- */
let menghantar = false; const mesej = (m) => { $('k-mesej').textContent = m; $('k-mesej').hidden = !m; }, segarSkrip = () => { $('k-telegram').disabled = menghantar || !skrip.value.trim(); };
try { const lama = localStorage.getItem(SKRIP); skrip.value = lama ?? (JSON.parse(localStorage.getItem('setempat-skrip'))?.isi || ''); } catch { /* rosak atau disekat */ } // sebelum ini skrip dikongsi terus dengan Teks ke .txt
let tunda = 0; const selaras = () => { if (!tunda) return; clearTimeout(tunda); tunda = 0; dispatchEvent(new Event('setempat-ubah')); }; // diselaraskan selepas berhenti menaip
skrip.oninput = () => { try { localStorage.setItem(SKRIP, skrip.value); } catch { /* simpanan penuh atau disekat */ } mesej(''); segarSkrip(); clearTimeout(tunda); tunda = setTimeout(selaras, 2500); }; skrip.onblur = selaras;
addEventListener('setempat-skrip', () => { skrip.value = localStorage.getItem(SKRIP) || ''; mesej(''); segarSkrip(); }); // skrip baharu dari device lain
$('k-telegram').onclick = async () => {
  const b = $('k-telegram'); if (!channel()) { bukaTelegram((c) => mesej(tr('Channel {0} dipilih. Tekan Simpan ke Telegram untuk simpan.', c.nama))); return; }
  menghantar = b.disabled = true; b.textContent = tr('Menyimpan'); mesej('');
  try { const h = await hantarTeks(skrip.value, 'skrip.txt', (n, jumlah) => { b.textContent = tr('Menyimpan {0}/{1}', n, jumlah); }); mesej(h.fail ? tr('Skrip terlalu panjang untuk mesej, jadi ia disimpan sebagai fail di {0}.', h.channel) : h.bil > 1 ? tr('Disimpan di {0} dalam {1} mesej.', h.channel, h.bil) : tr('Disimpan di {0}.', h.channel)); } catch (e) { if (!(e instanceof RalatPengguna)) console.warn(e); mesej(e instanceof RalatPengguna ? e.message : tr('Tak menjadi. Cuba lagi.')); }
  menghantar = false; b.textContent = tr('Simpan ke Telegram'); segarSkrip();
};
segarSkrip();

/** Pengepala WAV mono 16-bit. */
function wav(bahagian, kadar) {
  const n = bahagian.reduce((a, b) => a + (b.size ?? b.byteLength), 0), v = new DataView(new ArrayBuffer(44)), t = (o, s) => [...s].forEach((c, i) => v.setUint8(o + i, c.charCodeAt(0)));
  t(0, 'RIFF'); v.setUint32(4, 36 + n, true); t(8, 'WAVEfmt '); v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, 1, true); v.setUint32(24, kadar, true); v.setUint32(28, kadar * 2, true); v.setUint16(32, 2, true); v.setUint16(34, 16, true); t(36, 'data'); v.setUint32(40, n, true);
  return new Blob([v.buffer, ...bahagian], { type: 'audio/wav' });
}

/* ---------- Rakam ---------- */
$('k-mula').onclick = async () => {
  const b = $('k-mula'); if (b.disabled) return; b.disabled = true; salah(''); let strim, ctx;
  try {
    if (!navigator.mediaDevices?.getUserMedia || !window.AudioWorkletNode) throw new Error('tiada sokongan');
    strim = await navigator.mediaDevices.getUserMedia({ audio: { channelCount: 1, echoCancellation: false, noiseSuppression: false, autoGainControl: true } });
    ctx = new AudioContext(); await ctx.audioWorklet.addModule('js/pekerja-rakam.js'); await ctx.resume();
    if (location.hash !== '#rakam') throw new DOMException('', 'AbortError');
    const nod = new AudioWorkletNode(ctx, 'rakam', { numberOfOutputs: 0 }), sumber = ctx.createMediaStreamSource(strim); sumber.connect(nod);
    const k = kerja = { strim, ctx, nod, bahagian: [], kini: [], n: 0, kuat: 0, jeda: false, lajuPos: 0 };
    nod.port.onmessage = ({ data }) => {
      if (kerja !== k || k.jeda) return;
      k.kini.push(data.isi); k.n += data.isi.length; k.kuat = Math.max(k.kuat, data.puncak); if (k.kini.length >= 120) { k.bahagian.push(new Blob(k.kini)); k.kini = []; } // ringankan memori
      $('k-masa').textContent = jam(k.n / ctx.sampleRate); $('k-aras').style.scale = `${Math.min(1, Math.sqrt(data.puncak))} 1`; $('k-aras').classList.toggle('pecah', data.puncak > 0.98);
    };
    strim.getAudioTracks()[0].onended = () => { if (kerja === k) tamat(); }; // mikrofon diambil app lain atau dicabut
    bacaan.textContent = skrip.value.trim() || tr('Tiada skrip. Cakap sahaja.'); bacaan.classList.toggle('kosong', !skrip.value.trim()); $('k-alatskrip').hidden = !skrip.value.trim();
    $('k-masa').textContent = '0:00'; jeda(false); keadaan(seksyen, 'kerja'); bacaan.scrollTop = 0; scrollTo(0, 0); hidup = await kekalHidup();
  } catch (e) {
    strim?.getTracks().forEach((t) => t.stop()); ctx?.close(); console.warn(e);
    if (e.name !== 'AbortError') salah(e.name === 'NotAllowedError' ? tr('Mikrofon tak dibenarkan. Buka tetapan laman ini dalam Chrome, benarkan Mikrofon, kemudian cuba lagi.') : e.name === 'NotFoundError' ? tr('Tiada mikrofon dijumpai.') : tr('Mikrofon tak dapat dibuka. Tutup app lain yang sedang guna mikrofon, kemudian cuba lagi.'));
  }
  b.disabled = false;
};
function jeda(x) { kerja.jeda = x; seksyen.classList.toggle('dijeda', x); $('k-jeda').textContent = x ? tr('Sambung rakam') : tr('Jeda'); $('k-aras').style.scale = '0 1'; $('k-status').textContent = x ? tr('Dijeda') : tr('Sedang merakam'); }
$('k-jeda').onclick = () => jeda(!kerja.jeda);
async function tamat() {
  const k = kerja; if (!k) return; kerja = null; hidup(); hidup = () => {};
  k.strim.getTracks().forEach((t) => t.stop()); const kadar = k.ctx.sampleRate; k.ctx.close();
  if (!k.n) { keadaan(seksyen, 'mula'); salah(tr('Tiada suara dirakam. Cuba lagi.')); return; }
  const r = { id: 'rakaman', blob: wav([...k.bahagian, ...k.kini], kadar), tempoh: k.n / kadar, kuat: k.kuat, masa: Date.now() };
  papar(r); try { await letakRekod('draf', r); } catch (e) { console.warn('rakaman', e); $('k-simpan').hidden = false; }
}
$('k-tamat').onclick = tamat;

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
  if (hasil) URL.revokeObjectURL(hasil.url); hasil = { ...r, url: URL.createObjectURL(r.blob) };
  $('k-main').src = hasil.url; $('k-info').textContent = tr('Rakaman {0}', jam(r.tempoh)); $('k-perlahan').hidden = r.kuat > 0.12; $('k-simpan').hidden = true;
  kongsi.semula(); keadaan(seksyen, 'hasil'); scrollTo(0, 0); segarLama();
}
const nama = () => `${bersihNama($('k-nama').value.replace(/\.wav$/i, '')) || 'voice-over'}.wav`;
const kongsi = pasangKongsi($('k-kongsi'), async () => [{ blob: hasil.blob, nama: nama() }]);
$('k-nama').oninput = () => kongsi.semula();
$('k-turun').onclick = () => muatTurun(hasil.blob, nama());
$('k-noise').onclick = () => { $('k-main').pause(); const f = new File([hasil.blob], nama(), { type: 'audio/wav' }); location.hash = 'noise'; terimaAudio(f); };
function segarLama() { $('k-lama').hidden = !hasil; if (hasil) $('k-infolama').textContent = tr('Rakaman terakhir, {0}', jam(hasil.tempoh)); }
$('k-semula').onclick = () => { $('k-main').pause(); keadaan(seksyen, 'mula'); segarLama(); scrollTo(0, 0); };
$('k-buka').onclick = () => papar(hasil);
$('k-buang').onclick = async () => { URL.revokeObjectURL(hasil.url); $('k-main').removeAttribute('src'); hasil = null; segarLama(); try { await buangRekod('draf', 'rakaman'); } catch { /* simpanan disekat */ } };
semua('draf').then((x) => { const r = x.find((y) => y.id === 'rakaman'); if (r && !hasil) { hasil = { ...r, url: URL.createObjectURL(r.blob) }; segarLama(); } }, () => {});
addEventListener('beforeunload', (e) => { if (kerja) e.preventDefault(); });

/** Dipanggil setiap kali skrin dibuka atau ditinggalkan. Rakaman yang ditinggalkan disimpan, tak dibuang. */
export function modRakam(buka) { if (buka) { dispatchEvent(new Event('setempat-ubah')); return; } $('k-main').pause(); tamat(); }
