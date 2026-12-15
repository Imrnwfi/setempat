import { $ } from './util.js';

const HAD = 500;
const HENTI = new Set(('cara buat macam mana bagaimana nak resepi panduan langkah tips belajar yang dan atau di ke dari untuk dengan ini itu saya awak kami kita ada tak jadi paling sangat pada oleh '
  + 'the a an how to make of in on for and with my is are review ulasan vlog tutorial unboxing gameplay bawah atas hari malam').split(' '));
// Saluran ini tentang tutorial dan kewangan, jadi jenis video dikesan daripada tajuk.
const KEWANGAN = /(^|\s)(duit|wang|kewangan|simpan(an)?|tabung(an)?|labur|pelabur(an)?|saham|bursa|asb|asnb|kwsp|epf|perkeso|ptptn|hutang|pinjaman|loan|gaji|bajet|budget|cukai|lhdn|e-filing|efiling|insurans|takaful|emas|kripto|crypto|bitcoin|dividen|dividend|etf|unit trust|amanah|kredit|bank|kaya|pendapatan|income|money|finance|financial|invest(ing|ment)?|saving(s)?|persaraan|pencen|zakat|rumah pertama|kos sara hidup)(?=\s|$)/;
const AJAR = /(^|\s)(cara|macam mana|bagaimana|tutorial|panduan|langkah|belajar|tips|how to|guide)(?=\s|$)/;
const TUTORIAL = (p) => [`cara ${p}`, `tutorial ${p}`, `${p} untuk pemula`, `panduan ${p}`, `${p} langkah demi langkah`, `tips ${p}`, 'tutorial bahasa melayu', 'tutorial malaysia'];
const WANG = (p) => [`${p} malaysia`, `tips ${p}`, `${p} untuk pemula`, 'kewangan malaysia', 'tips kewangan', 'urus duit', 'pengurusan kewangan', 'literasi kewangan', 'kewangan peribadi'];

// YouTube mengira koma, dan tanda petik bagi tag yang ada ruang.
const kos = (t) => t.length + (t.includes(' ') ? 2 : 0) + 1;

export function janaTag(tajuk) {
  const bersih = tajuk.toLowerCase().replace(/[^\p{L}\p{M}\p{N}\s-]/gu, ' ').replace(/\s+/g, ' ').trim();
  if (!bersih) return [];
  const nombor = (k) => /^\d/.test(k), kata = bersih.split(' '), isi = kata.filter((k) => !HENTI.has(k) && !/^\d$/.test(k));
  const x = isi.slice(0, 4).join(' ') || bersih, p = isi.slice(0, 2).join(' ') || x;
  const pasang = kata.slice(0, -1).map((k, i) => [k, kata[i + 1]]).filter((b) => b.every((k) => isi.includes(k) && !nombor(k))).map((b) => b.join(' '));
  const wang = KEWANGAN.test(bersih), ajar = AJAR.test(bersih) || !wang;
  const hasil = [];
  let n = 0;
  for (const t of new Set([x, bersih, ...(ajar ? TUTORIAL(p) : []), ...(wang ? WANG(p) : []), ...pasang, ...isi.filter((k) => k.length > 3 && !nombor(k))])) {
    if (t.length > 60 || n + kos(t) > HAD) continue;
    hasil.push(t); n += kos(t);
  }
  return hasil;
}

async function salin(teks) {
  try { await navigator.clipboard.writeText(teks); return true; } catch {
    const a = document.createElement('textarea');
    a.value = teks; a.readOnly = true; a.style.cssText = 'position:fixed;opacity:0';
    document.body.append(a); a.select();
    let ok = false;
    try { ok = document.execCommand('copy'); } catch { /* tak disokong */ }
    a.remove(); return ok;
  }
}

const tajuk = $('g-tajuk'), senarai = $('g-senarai'), nota = $('g-nota'), semua = $('g-semua');
const NOTA = 'Tekan satu tag untuk menyalinnya.';
let tag = [], masa;

function semulaKeadaan() {
  clearTimeout(masa);
  senarai.querySelector('.disalin')?.classList.remove('disalin');
  semua.textContent = 'Salin semua tag'; nota.textContent = NOTA;
}
function beritahu(ok, teks, fn) {
  semulaKeadaan();
  if (ok) fn();
  nota.textContent = ok ? teks : 'Pelayar tak benarkan salin. Tekan lama pada teks untuk menyalinnya.';
  masa = setTimeout(semulaKeadaan, 2500);
}
function jana() {
  if (!tajuk.value.trim()) { $('g-hasil').hidden = true; $('g-kosong').hidden = false; $('g-kosong').textContent = 'Taip tajuk video dahulu.'; tajuk.focus(); return; }
  tag = janaTag(tajuk.value);
  $('g-hasil').hidden = !tag.length; $('g-kosong').hidden = !!tag.length;
  if (!tag.length) { $('g-kosong').textContent = 'Tiada tag untuk tajuk ini. Guna huruf atau nombor dalam tajuk.'; return; }
  senarai.replaceChildren(...tag.map((t) => {
    const b = document.createElement('button');
    b.type = 'button'; b.textContent = t;
    b.onclick = async () => beritahu(await salin(t), `"${t}" disalin.`, () => b.classList.add('disalin'));
    return b;
  }));
  $('g-kira').textContent = `${tag.length} tag, ${tag.reduce((n, t) => n + kos(t), 0)} daripada ${HAD} aksara`;
  semulaKeadaan();
}

$('g-borang').onsubmit = (e) => { e.preventDefault(); jana(); if (tag.length) tajuk.blur(); };
semua.onclick = async () => beritahu(await salin(tag.join(', ')), `${tag.length} tag disalin.`, () => { semua.textContent = 'Disalin'; });
