import { t as tr } from './bahasa.js';
import { $, bersihNama, muatTurun } from './util.js';
import { pasangKongsi } from './kongsi.js';

const isi = $('t-isi'), namaEl = $('t-nama'), mesej = $('t-mesej');

let kongsi;
function beritahu(teks) { mesej.textContent = teks; mesej.hidden = !teks; }
function segar() {
  $('t-kira').textContent = tr('{0} perkataan', (isi.value.match(/\S+/g) || []).length);
  $('t-simpan').disabled = $('t-kongsi').disabled = !isi.value;
  kongsi?.semula();
}
isi.oninput = () => { beritahu(''); segar(); };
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
$('t-kosong').onclick = () => { isi.value = ''; beritahu(''); segar(); isi.focus(); };
const fail = () => ({ blob: new Blob([isi.value], { type: 'text/plain' }), nama: (bersihNama(namaEl.value.replace(/\.txt$/i, '')) || 'script') + '.txt' });
kongsi = pasangKongsi($('t-kongsi'), async () => [fail()]);
namaEl.oninput = () => kongsi.semula();
$('t-simpan').onclick = () => {
  const { blob, nama } = fail();
  muatTurun(blob, nama);
  beritahu(tr('{0} disimpan.', nama));
};
segar();
