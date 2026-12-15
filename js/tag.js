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
const jumlah = (senarai) => senarai.reduce((n, t) => n + kos(t), 0);
const pecah = (teks) => { // senarai koma kepada tag unik yang muat
  const hasil = [];
  for (const t of teks.split(/[,\n]/).map((x) => x.replace(/^[\s#]+|\s+$/g, '').replace(/\s+/g, ' ').slice(0, 100))) {
    if (t && !hasil.some((h) => h.toLowerCase() === t.toLowerCase()) && jumlah(hasil) + kos(t) <= HAD) hasil.push(t);
  }
  return hasil;
};

/** awal: tag yang sudah ada dan sentiasa di hadapan. */
export function janaTag(tajuk, awal = []) {
  const bersih = tajuk.toLowerCase().replace(/[^\p{L}\p{M}\p{N}\s-]/gu, ' ').replace(/\s+/g, ' ').trim();
  if (!bersih) return [];
  const nombor = (k) => /^\d/.test(k), kata = bersih.split(' '), isi = kata.filter((k) => !HENTI.has(k) && !/^\d$/.test(k));
  const x = isi.slice(0, 4).join(' ') || bersih, p = isi.slice(0, 2).join(' ') || x;
  const pasang = kata.slice(0, -1).map((k, i) => [k, kata[i + 1]]).filter((b) => b.every((k) => isi.includes(k) && !nombor(k))).map((b) => b.join(' '));
  const wang = KEWANGAN.test(bersih), ajar = AJAR.test(bersih) || !wang;
  const hasil = [...awal], ada = new Set(awal.map((t) => t.toLowerCase()));
  let n = jumlah(awal);
  for (const t of new Set([x, bersih, ...(ajar ? TUTORIAL(p) : []), ...(wang ? WANG(p) : []), ...pasang, ...isi.filter((k) => k.length > 3 && !nombor(k))])) {
    if (ada.has(t) || t.length > 60 || n + kos(t) > HAD) continue;
    hasil.push(t); n += kos(t);
  }
  return hasil;
}

export async function salin(teks) {
  try { await navigator.clipboard.writeText(teks); return true; } catch {
    const a = document.createElement('textarea');
    a.value = teks; a.readOnly = true; a.style.cssText = 'position:fixed;opacity:0';
    document.body.append(a); a.select();
    let ok = false;
    try { ok = document.execCommand('copy'); } catch { /* tak disokong */ }
    a.remove(); return ok;
  }
}

const tajuk = $('g-tajuk'), senarai = $('g-senarai'), nota = $('g-nota'), semua = $('g-semua'), tetapEl = $('g-tetap');
const NOTA = 'Tekan tag untuk salin. Tekan tanda pangkah untuk buang.', SIMPAN = 'setempat-tag-saluran';
let tag = [], tetap = [], masa;

function semulaKeadaan() {
  clearTimeout(masa);
  senarai.querySelector('.disalin')?.classList.remove('disalin');
  semua.textContent = 'Salin semua tag'; nota.textContent = NOTA;
}
function beritahu(teks, fn) { semulaKeadaan(); fn?.(); nota.textContent = teks; masa = setTimeout(semulaKeadaan, 3000); }
const hasilSalin = (ok, teks, fn) => (ok ? beritahu(teks, fn) : beritahu('Pelayar tak benarkan salin. Tekan lama pada teks untuk menyalinnya.'));

function cip(t) {
  const c = document.createElement('span'), b = document.createElement('button'), x = document.createElement('button');
  c.className = tetap.includes(t) ? 'cip tetap' : 'cip';
  b.type = x.type = 'button'; b.className = 'salin'; b.textContent = t; x.className = 'buang'; x.setAttribute('aria-label', `Buang ${t}`);
  b.onclick = async () => hasilSalin(await salin(t), `"${t}" disalin.`, () => c.classList.add('disalin'));
  x.onclick = () => {
    const i = tag.indexOf(t); tag.splice(i, 1); c.remove(); kira(); beritahu(`"${t}" dibuang.`);
    (senarai.children[Math.min(i, tag.length - 1)]?.querySelector('.buang') || $('g-baru')).focus({ preventScroll: true });
  };
  c.append(b, x); return c;
}
function kira() { $('g-kira').textContent = `${tag.length} tag, ${jumlah(tag)} daripada ${HAD} aksara`; semua.disabled = !tag.length; }
function papar() { senarai.replaceChildren(...tag.map(cip)); kira(); semulaKeadaan(); }

function jana() {
  const t = tajuk.value.trim(), baru = t ? janaTag(t, tetap) : [], ada = baru.length > 0;
  $('g-hasil').hidden = !ada; $('g-kosong').hidden = ada;
  $('g-kosong').textContent = t ? 'Tiada tag untuk tajuk ini. Guna huruf atau nombor dalam tajuk.' : 'Taip tajuk video dahulu.';
  tag = baru;
  if (ada) { papar(); tajuk.blur(); } else tajuk.focus();
}
$('g-borang').onsubmit = (e) => { e.preventDefault(); jana(); };
semua.onclick = async () => hasilSalin(await salin(tag.join(', ')), `${tag.length} tag disalin.`, () => { semua.textContent = 'Disalin'; });

$('g-tambah').onsubmit = (e) => {
  e.preventDefault();
  const ada = new Set(tag.map((t) => t.toLowerCase())), baru = pecah($('g-baru').value).filter((t) => !ada.has(t.toLowerCase()));
  if (!baru.length) { if ($('g-baru').value.trim()) beritahu('Tag itu sudah ada.'); return; }
  if (jumlah(tag) + jumlah(baru) > HAD) { beritahu(`Tak muat. Buang beberapa tag dahulu, hadnya ${HAD} aksara.`); return; }
  tag.splice(tag.filter((t) => tetap.includes(t)).length, 0, ...baru);
  papar(); $('g-baru').value = ''; beritahu(baru.length > 1 ? `${baru.length} tag ditambah.` : `"${baru[0]}" ditambah.`);
};

// Tag saluran: diisi sekali, masuk dalam setiap video.
function kiraTetap() { $('g-kiratetap').textContent = tetap.length ? `Tag saluran: ${tetap.length} disimpan` : 'Tambah tag saluran untuk setiap video'; }
try { tetapEl.value = localStorage.getItem(SIMPAN) || ''; } catch { /* simpanan disekat */ }
tetap = pecah(tetapEl.value); kiraTetap();
tetapEl.oninput = () => {
  const lama = tetap;
  tetap = pecah(tetapEl.value); kiraTetap();
  try { localStorage.setItem(SIMPAN, tetap.join(', ')); } catch { /* simpanan disekat */ }
  if ($('g-hasil').hidden) return;
  const kecil = new Set(tetap.map((t) => t.toLowerCase())), lain = tag.filter((t) => !lama.includes(t) && !kecil.has(t.toLowerCase()));
  tag = [...tetap];
  for (const t of lain) if (jumlah(tag) + kos(t) <= HAD) tag.push(t);
  papar();
};
