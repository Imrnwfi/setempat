import { t as tr } from './bahasa.js';
import { berjaya } from './sentuhan.js';
import { $ } from './util.js';
import { adaPenghubung, cariYouTube, pilihCarian } from './carian.js';

const HAD = 500;
const SASARAN = 350; // beberapa tag yang tepat lebih baik daripada memenuhkan had
// Perkataan yang memisahkan frasa. Frasa diambil bersebelahan supaya tag berbunyi seperti carian sebenar.
const HENTI = new Set(('cara buat macam mana bagaimana nak yang dan atau di ke dari daripada untuk dengan ini itu saya awak anda kami kita korang ada tak tidak jadi paling sangat pada oleh guna gunakan pakai '
  + 'boleh berapa kenapa mengapa apa siapa bila mana perlu patut kena wajib tahu sebelum selepas lepas jangan rugi mesti supaya agar kalau jika bawah atas setiap bulan hari tahun sahaja je dalam masa '
  + 'masih lagi tengok tonton memang benar betul sebenarnya '
  + 'resepi panduan langkah tips belajar tutorial review ulasan vlog unboxing lengkap terkini terbaru mudah senang cepat '
  + 'the a an how to what why when which best of in on for and with my your is are do i you using use step by guide beginners beginner').split(' '));

// Topik dalam niche saluran: cara lain orang mencari perkara yang sama, termasuk English, singkatan dan ejaan biasa.
const TOPIK = [
  [/\b(kwsp|epf)\b/, ['kwsp', 'epf', 'kwsp malaysia', 'epf malaysia', 'i-akaun kwsp', 'i akaun'], 'wang', 1],
  [/\b(asb|asnb|amanah saham)\b/, ['asb', 'asnb', 'amanah saham bumiputera', 'pelaburan asb', 'dividen asb'], 'wang', 1],
  [/\b(lhdn|e-?filing|cukai)\b/, ['e-filing lhdn', 'efiling', 'e filing', 'cukai pendapatan', 'income tax malaysia', 'lhdn'], 'wang', 1],
  [/\b(ptptn)\b/, ['ptptn', 'pinjaman ptptn', 'bayar ptptn'], 'wang', 1],
  [/\b(tabung haji|th)\b/, ['tabung haji', 'simpanan tabung haji'], 'wang', 1],
  [/\b(saham|bursa|stock|stocks)\b/, ['pelaburan saham', 'saham malaysia', 'bursa malaysia', 'saham untuk pemula', 'stock market malaysia'], 'wang'],
  [/\b(etf|unit trust|pelaburan|labur|melabur|invest|investing|investment)\b/, ['pelaburan', 'pelaburan malaysia', 'pelaburan untuk pemula', 'invest malaysia', 'cara melabur'], 'wang'],
  [/\b(emas|gold)\b/, ['simpan emas', 'pelaburan emas', 'emas malaysia', 'gold investment malaysia'], 'wang'],
  [/\b(kripto|crypto|bitcoin)\b/, ['kripto malaysia', 'crypto malaysia', 'bitcoin malaysia'], 'wang'],
  [/\b(hutang|pinjaman|loan)\b/, ['urus hutang', 'cara bayar hutang', 'selesaikan hutang', 'pinjaman peribadi'], 'wang'],
  [/\b(kad kredit|credit card)\b/, ['kad kredit malaysia', 'credit card malaysia', 'cara guna kad kredit'], 'wang'],
  [/\b(takaful|insurans|insurance)\b/, ['takaful malaysia', 'insurans malaysia', 'medical card malaysia'], 'wang'],
  [/\b(bajet|budget|belanjawan)\b/, ['cara buat bajet', 'bajet bulanan', 'budget bulanan', 'urus gaji'], 'wang'],
  [/\b(simpan|simpanan|jimat|menabung|tabungan|saving|savings)\b/, ['cara simpan duit', 'tips simpan duit', 'cara jimat duit', 'simpanan bulanan', 'saving money malaysia'], 'wang'],
  [/\b(gaji|salary)\b/, ['urus gaji', 'cara urus gaji'], 'wang'],
  [/\b(persaraan|pencen|retirement)\b/, ['simpanan persaraan', 'rancang persaraan'], 'wang'],
  [/\b(side income|pendapatan|duit tambahan)\b/, ['pendapatan sampingan', 'side income malaysia', 'cara buat duit tambahan'], 'wang'],
  [/\bcap ?cut\b/, ['capcut', 'cap cut', 'tutorial capcut', 'cara edit video capcut', 'capcut tutorial malay'], 'ajar'],
  [/\bcanva\b/, ['canva', 'tutorial canva', 'cara guna canva', 'canva tutorial malay'], 'ajar'],
  [/\b(excel|google sheets?|spreadsheet)\b/, ['tutorial excel', 'excel untuk pemula', 'google sheet', 'formula excel'], 'ajar'],
  [/\b(chatgpt|claude|gemini|ai)\b/, ['tutorial ai', 'cara guna ai', 'ai tools malaysia'], 'ajar'],
  [/\bshopee\b/, ['shopee malaysia', 'cara beli di shopee'], 'ajar'],
  [/\b(tng|touch ?n ?go)\b/, ['tng ewallet', 'touch n go', 'touch n go ewallet'], 'ajar'],
  [/\b(duitnow|maybank|cimb|mae|bank islam|rhb)\b/, ['online banking malaysia', 'perbankan online'], 'ajar'],
];
const WANG = /(^|\s)(duit|wang|kewangan|money|finance|financial|bank|kaya|zakat|kos sara hidup|dividen|kredit)(?=\s|$)/;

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

/**
 * Susunan ikut kepentingan: tag saluran, frasa utama, tajuk penuh, carian yang serupa, kemudian tag luas.
 * awal: tag yang sudah ada dan sentiasa di hadapan.
 */
export function janaTag(tajuk, awal = [], tahun = new Date().getFullYear(), carian = []) {
  const bersih = tajuk.toLowerCase().replace(/[^\p{L}\p{M}\p{N}\s-]/gu, ' ').replace(/(^|\s)-+|-+(?=\s|$)/g, ' ').replace(/\s+/g, ' ').trim();
  if (!bersih) return [];
  const frasa = [[]];
  for (const k of bersih.split(' ')) { if (HENTI.has(k)) { if (frasa.at(-1).length) frasa.push([]); } else frasa.at(-1).push(k); }
  // Nombor tunggal di hadapan ("5 tips") dan tahun bukan sebahagian frasa utama.
  const f = frasa.map((x) => x.filter((k, i) => !/^20\d\d$/.test(k) && !(i === 0 && /^\d+$/.test(k)))).filter((x) => x.length);
  const kena = TOPIK.filter(([r]) => r.test(bersih)), wang = kena.some((t) => t[2] === 'wang') || WANG.test(bersih);
  const utama = f[0] || [bersih], pendek = (utama.length > 3 ? utama.slice(0, kena.length ? 2 : 3) : utama).join(' '), penuh = utama.slice(0, 5).join(' ');
  const gabung = f[1] && pendek.split(' ').length + f[1].length <= 4 ? `${pendek} ${f[1].join(' ')}` : '';
  const badan = kena.find((t) => t[3])?.[1][0]; // topik yang peraturannya berubah setiap tahun
  const ajar = /(^|\s)(cara|macam mana|bagaimana|panduan|langkah|tutorial|belajar|tips|how to)(?=\s|$)/.test(bersih) && pendek.includes(' ');
  const tahunTajuk = /\b20\d\d\b/.exec(bersih)?.[0];
  // Kata kunci untuk ditanya kepada YouTube, daripada yang paling tepat kepada yang luas.
  if (carian === true) return { kunci: [...new Set([gabung, penuh, pendek, `cara ${pendek}`, ...kena.slice(0, 2).map((t) => t[1][0]), f[1]?.length > 1 && f[1].join(' ')].filter(Boolean))].slice(0, 6), topik: [...f.flat(), ...kena.flatMap((t) => t[1].slice(0, 4))].filter((x) => !['malaysia', 'cara', 'untuk', 'pemula', 'tutorial', 'malay'].includes(x)) };
  const calon = [
    ...carian.slice(0, 12),
    gabung, penuh, bersih, pendek,
    ajar && `cara ${pendek}`,
    badan ? `${badan} ${tahunTajuk || tahun}` : tahunTajuk && `${pendek} ${tahunTajuk}`,
    wang && !badan && !/malaysia/.test(pendek) && `${pendek} malaysia`,
    ajar && !badan && `${pendek} untuk pemula`,
    // Ambil bergilir supaya setiap topik dalam tajuk dapat tempat.
    ...Array.from({ length: 6 }, (_, i) => kena.map((t) => t[1][i])).flat(),
    ...f.slice(1).map((x) => x.join(' ')).filter((x) => x.includes(' ')),
    ...(wang ? ['kewangan malaysia', 'tips kewangan', 'urus duit'] : [`tutorial ${pendek}`, 'tutorial bahasa melayu']),
  ];
  const hasil = [...awal], ada = new Set(awal.map((t) => t.toLowerCase())), had = Math.min(HAD, jumlah(awal) + SASARAN);
  let n = jumlah(awal);
  for (const t of calon) {
    if (!t || ada.has(t) || t.length > 70 || n + kos(t) > had) continue;
    ada.add(t); hasil.push(t); n += kos(t);
  }
  return hasil;
}

export async function salin(teks) {
  try { await navigator.clipboard.writeText(teks); berjaya(); return true; } catch {
    const a = document.createElement('textarea');
    a.value = teks; a.readOnly = true; a.style.cssText = 'position:fixed;opacity:0';
    document.body.append(a); a.select();
    let ok = false;
    try { ok = document.execCommand('copy'); } catch { /* tak disokong */ }
    a.remove(); if (ok) berjaya(); return ok;
  }
}

const tajuk = $('g-tajuk'), senarai = $('g-senarai'), nota = $('g-nota'), semua = $('g-semua'), tetapEl = $('g-tetap');
const NOTA = tr('Tekan tag untuk salin. Tekan tanda pangkah untuk buang.'), SIMPAN = 'setempat-tag-saluran';
let tag = [], tetap = [], dicari = new Set(), giliran = 0, masa;

function semulaKeadaan() {
  clearTimeout(masa);
  senarai.querySelector('.disalin')?.classList.remove('disalin');
  semua.textContent = tr('Salin semua tag'); nota.textContent = NOTA;
}
function beritahu(teks, fn) { semulaKeadaan(); fn?.(); nota.textContent = teks; masa = setTimeout(semulaKeadaan, 3000); }
const hasilSalin = (ok, teks, fn) => (ok ? beritahu(teks, fn) : beritahu(tr('Pelayar tak benarkan salin. Tekan lama pada teks untuk menyalinnya.')));

function cip(t) {
  const c = document.createElement('span'), b = document.createElement('button'), x = document.createElement('button');
  c.className = tetap.includes(t) ? 'cip tetap' : dicari.has(t) ? 'cip dicari' : 'cip';
  b.type = x.type = 'button'; b.className = 'salin'; b.textContent = t; x.className = 'buang'; x.setAttribute('aria-label', tr('Buang {0}', t));
  b.onclick = async () => hasilSalin(await salin(t), tr('"{0}" disalin.', t), () => c.classList.add('disalin'));
  x.onclick = () => {
    const i = tag.indexOf(t); tag.splice(i, 1); c.remove(); kira(); beritahu(tr('"{0}" dibuang.', t));
    (senarai.children[Math.min(i, tag.length - 1)]?.querySelector('.buang') || $('g-baru')).focus({ preventScroll: true });
  };
  c.append(b, x); return c;
}
function kira() { $('g-kira').textContent = tr('{0} tag, {1} daripada {2} aksara', tag.length, jumlah(tag), HAD); semua.disabled = !tag.length; }
function papar() { senarai.replaceChildren(...tag.map(cip)); kira(); semulaKeadaan(); }

const SEBAB = { lama: 'Penghubung Cloudflare awak belum dikemas kini. Cuba lagi beberapa minit lagi.', kunci: 'Kata laluan penghubung tak sepadan. Sambungkan semula AI di Jana Gambar.', luar: 'Tiada internet, jadi tag ini dibina daripada tajuk sahaja.', carian: 'YouTube tak menjawab, jadi tag ini dibina daripada tajuk sahaja.', kosong: 'YouTube tiada cadangan carian untuk tajuk ini. Cuba tajuk yang lebih ringkas.' };
async function jana() {
  const t = tajuk.value.trim(), no = ++giliran, butang = $('g-jana'); let carian = [], sebab = '';
  const asas = t ? janaTag(t, [], undefined, true) : [];
  if (asas.kunci && adaPenghubung()) {
    butang.disabled = true; butang.textContent = tr('Melihat carian YouTube');
    try { carian = pilihCarian(await cariYouTube(asas.kunci), asas.topik, t); if (!carian.length) sebab = 'kosong'; } catch (e) { console.warn('carian', e); sebab = SEBAB[e.message] ? e.message : 'carian'; }
    if (no !== giliran) return; butang.disabled = false; butang.textContent = tr('Jana tag');
  }
  const baru = t ? janaTag(t, tetap, undefined, carian) : [], ada = baru.length > 0; dicari = new Set(carian);
  $('g-sumber').hidden = !carian.length; $('g-sebab').hidden = !sebab; $('g-sebab').textContent = sebab && tr(SEBAB[sebab]); $('g-sambung').hidden = adaPenghubung();
  paparTajuk(t, carian);
  $('g-hasil').hidden = !ada; $('g-kosong').hidden = ada;
  $('g-kosong').textContent = t ? tr('Tiada tag untuk tajuk ini. Guna huruf atau nombor dalam tajuk.') : tr('Taip tajuk video dahulu.');
  tag = baru;
  if (ada) { papar(); tajuk.blur(); } else tajuk.focus();
}
/** Carian popular yang membawa perkataan baharu, untuk dijadikan bahan tajuk. */
function paparTajuk(t, carian) {
  const ada = new Set(t.toLowerCase().match(/[\p{L}\p{N}]+/gu)), pilihan = carian.filter((c) => c.split(' ').length > 1 && c.split(' ').some((k) => !ada.has(k))).slice(0, 5); $('g-tajukbaru').hidden = !pilihan.length;
  $('g-senaraitajuk').replaceChildren(...pilihan.map((c) => {
    const b = document.createElement('button'), li = document.createElement('li'); b.type = 'button'; b.setAttribute('aria-label', tr('Salin {0}', c));
    b.append(...c.split(' ').flatMap((k) => { const e = document.createElement(ada.has(k) ? 'span' : 'b'); e.textContent = k; return [e, ' ']; }));
    b.onclick = async () => hasilSalin(await salin(c), tr('"{0}" disalin.', c), () => { for (const x of $('g-senaraitajuk').querySelectorAll('.disalin')) x.classList.remove('disalin'); b.classList.add('disalin'); }); li.append(b); return li;
  }));
}
$('g-huraian').onclick = () => { // isi Description YouTube tanpa memadam hashtag yang sudah ditulis
  const h = $('p-hashtag'), ada = new Set((h.value.match(/#[^\s#,]+/g) || []).map((x) => x.toLowerCase())), baru = tag.filter((t) => !tetap.includes(t) && t.split(' ').length < 4).map((t) => `#${t.replace(/[^\p{L}\p{M}\p{N}]/gu, '')}`).filter((t) => t.length > 3 && t.length < 26 && !ada.has(t) && ada.add(t)).slice(0, 3);
  $('p-tajuk').value = tajuk.value.trim(); h.value = [h.value.trim(), ...baru].filter(Boolean).join(' ');
  for (const e of [$('p-tajuk'), h]) e.dispatchEvent(new Event('input', { bubbles: true })); location.hash = 'huraian';
};
$('g-borang').onsubmit = (e) => { e.preventDefault(); jana(); };
semua.onclick = async () => hasilSalin(await salin(tag.join(', ')), tr('{0} tag disalin.', tag.length), () => { semua.textContent = tr('Disalin'); });

$('g-tambah').onsubmit = (e) => {
  e.preventDefault();
  const ada = new Set(tag.map((t) => t.toLowerCase())), baru = pecah($('g-baru').value).filter((t) => !ada.has(t.toLowerCase()));
  if (!baru.length) { if ($('g-baru').value.trim()) beritahu(tr('Tag itu sudah ada.')); return; }
  const muat = [];
  for (const t of baru) if (jumlah(tag) + jumlah(muat) + kos(t) <= HAD) muat.push(t);
  if (!muat.length) { beritahu(tr('Tak muat. Buang beberapa tag dahulu, hadnya {0} aksara.', HAD)); return; }
  tag.splice(tag.filter((t) => tetap.includes(t)).length, 0, ...muat);
  papar(); const lebih = baru.filter((t) => !muat.includes(t)); $('g-baru').value = lebih.join(', ');
  beritahu(lebih.length ? tr('{0} tag ditambah, {1} lagi tak muat.', muat.length, lebih.length) : muat.length > 1 ? tr('{0} tag ditambah.', muat.length) : tr('"{0}" ditambah.', muat[0]));
};
$('g-baru').onpaste = (e) => { // senarai satu tag sebaris: kekalkan pemisahnya
  const t = e.clipboardData.getData('text');
  if (!/[\r\n]/.test(t.trim())) return;
  e.preventDefault(); e.target.setRangeText(t.trim().replace(/\s*[\r\n]+\s*/g, ', '), e.target.selectionStart, e.target.selectionEnd, 'end');
};

// Tag saluran: diisi sekali, masuk dalam setiap video.
function kiraTetap() { $('g-kiratetap').textContent = tetap.length ? tr('Tag saluran: {0} disimpan', tetap.length) : tr('Tambah tag saluran untuk setiap video'); }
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
