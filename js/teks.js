import { t as tr } from './bahasa.js';
import { $, bersihNama, muatTurun } from './util.js';
import { aktifSkrip, bukaSenarai, satuSkrip, tempohBaca } from './skrip.js';
import { hantarNanti } from './kongsi-data.js';
import { pasangKongsi } from './kongsi.js';

const isi = $('t-isi'), namaEl = $('t-nama'), mesej = $('t-mesej');

let kongsi;
function beritahu(teks, ...tambah) { mesej.replaceChildren(teks, ...tambah); mesej.hidden = !teks; }
const SIMPAN = 'setempat-skrip';
function simpan() { try { if (isi.value) localStorage.setItem(SIMPAN, JSON.stringify({ isi: isi.value, nama: namaEl.value })); else localStorage.removeItem(SIMPAN); } catch { /* simpanan penuh atau disekat */ } }
try { const d = JSON.parse(localStorage.getItem(SIMPAN)); if (typeof d?.isi === 'string') { isi.value = d.isi; if (d.nama) namaEl.value = d.nama; } } catch { /* rosak atau disekat */ }
function segar() {
  const n = (isi.value.match(/\S+/g) || []).length;
  $('t-kira').textContent = n ? tr('{0} perkataan, kira-kira {1}', n, tempohBaca(n)) : tr('{0} perkataan', 0); $('t-kosong').disabled = !isi.value; simpan();
  $('t-simpan').disabled = $('t-kongsi').disabled = !isi.value;
  kongsi?.semula();
}
isi.oninput = () => { hantarNanti(); if (!mesej.querySelector('button') || isi.value.length > 20) beritahu(''); segar(); };
$('t-tampal').onclick = async () => {
  try {
    const t = await navigator.clipboard.readText();
    if (!t) return beritahu(tr('Tiada teks yang disalin. Salin teks dahulu, kemudian tekan Tampal.'));
    isi.setRangeText(t, isi.selectionStart, isi.selectionEnd, 'end');
    beritahu(''); segar();
  } catch {
    isi.focus();
    beritahu(tr('Pelayar tak benarkan butang ini. Tekan lama dalam ruang teks dan pilih Tampal.'));
  }
};
$('t-import').onclick = () => { const s = aktifSkrip().filter(([, x]) => x.isi.trim()); if (!s.length) beritahu(tr('Belum ada skrip dalam Rakam Suara.')); else if (s.length === 1) masuk(s[0][0]); else bukaSenarai(masuk, false); };
function masuk(id) {
  const s = satuSkrip(id)?.isi, lama = isi.value; if (!s?.trim()) return; if (s === lama) { beritahu(tr('Skrip ini sudah ada di sini.')); return; }
  isi.value = s; isi.scrollTop = 0; segar(); if (!lama.trim()) { beritahu(tr('Skrip dari Rakam Suara diimport.')); return; }
  const b = document.createElement('button'); b.type = 'button'; b.className = 'pautan'; b.textContent = tr('Undur'); b.onclick = () => { isi.value = lama; beritahu(''); segar(); }; beritahu(tr('Teks lama diganti dengan skrip dari Rakam Suara.'), ' ', b);
}
$('t-kosong').onclick = () => {
  const lama = isi.value, b = document.createElement('button'); b.type = 'button'; b.className = 'pautan'; b.textContent = tr('Undur');
  b.onclick = () => { isi.value = lama + isi.value; beritahu(''); segar(); };
  isi.value = ''; segar(); hantarNanti(8000); beritahu(tr('Teks dikosongkan.'), ' ', b);
};
const fail = () => ({ blob: new Blob([isi.value], { type: 'text/plain' }), nama: (bersihNama(namaEl.value.replace(/\.txt$/i, '')) || 'script') + '.txt' });
kongsi = pasangKongsi($('t-kongsi'), async () => [fail()]);
namaEl.oninput = () => { kongsi.semula(); simpan(); };
$('t-simpan').onclick = () => {
  const { blob, nama } = fail();
  muatTurun(blob, nama);
  beritahu(tr('{0} disimpan.', nama));
};
segar();
