import { $, bersihNama, muatTurun } from './util.js';

const isi = $('t-isi'), namaEl = $('t-nama'), mesej = $('t-mesej');

function beritahu(teks) { mesej.textContent = teks; mesej.hidden = !teks; }
function segar() {
  $('t-kira').textContent = `${(isi.value.match(/\S+/g) || []).length} perkataan`;
  $('t-simpan').disabled = !isi.value;
}
isi.oninput = () => { beritahu(''); segar(); };
$('t-tampal').onclick = async () => {
  try {
    const t = await navigator.clipboard.readText();
    if (!t) return beritahu('Tiada teks yang disalin. Salin teks dahulu, kemudian tekan Tampal.');
    isi.setRangeText(t, isi.selectionStart, isi.selectionEnd, 'end');
    beritahu(''); segar();
  } catch {
    isi.focus();
    beritahu('Pelayar tak benarkan butang ini. Tekan lama dalam ruang teks dan pilih Tampal.');
  }
};
$('t-kosong').onclick = () => { isi.value = ''; beritahu(''); segar(); isi.focus(); };
$('t-simpan').onclick = () => {
  const nama = (bersihNama(namaEl.value.replace(/\.txt$/i, '')) || 'teks') + '.txt';
  muatTurun(new Blob([isi.value], { type: 'text/plain;charset=utf-8' }), nama);
  beritahu(`${nama} disimpan.`);
};
segar();
