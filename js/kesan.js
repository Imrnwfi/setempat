// Cari maklumat peribadi dalam teks yang dibaca daripada gambar. Tiada capaian skrin di sini, jadi mudah diuji.
// perkataan: [{ t, x, y, w, h, c }]. Hasil: [{ jenis, x, y, w, h }] dalam piksel gambar.

/** Baca TSV Tesseract kepada senarai perkataan. */
export function bacaTsv(tsv, skala = 1) {
  return tsv.split('\n').map((b) => b.split('\t')).filter((b) => b[0] === '5' && b[11]?.trim() && Number(b[10]) > 20)
    .map((b) => ({ t: b[11].trim(), x: b[6] / skala, y: b[7] / skala, w: b[8] / skala, h: b[9] / skala, c: Number(b[10]) }));
}
const tindih = (a, b) => Math.max(0, Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x)) * Math.max(0, Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y));
/** Gabung dua bacaan: perkataan pada tempat sama dikira sekali, yang lebih yakin dikekalkan. */
export function gabung(a, b) {
  const hasil = [...a];
  for (const p of b) {
    const sama = hasil.filter((q) => tindih(p, q) > 0.4 * Math.min(p.w * p.h, q.w * q.h));
    if (!sama.length) hasil.push(p);
    else if (sama.length === 1 && p.c > sama[0].c) hasil[hasil.indexOf(sama[0])] = p;
  }
  return hasil;
}

/** Susun perkataan menjadi potongan teks: sebaris dan berdekatan. */
function potongan(kata) {
  const baris = [];
  for (const k of [...kata].sort((a, b) => a.y + a.h / 2 - b.y - b.h / 2)) {
    const t = k.y + k.h / 2, b = baris.find((r) => Math.abs(r.t - t) < 0.5 * Math.max(r.h, k.h) && Math.min(r.h, k.h) > 0.4 * Math.max(r.h, k.h));
    if (b) { b.kata.push(k); b.t += (t - b.t) / b.kata.length; b.h = Math.max(b.h, k.h); } else baris.push({ t, h: k.h, kata: [k] });
  }
  const hasil = [];
  baris.forEach((b, n) => {
    b.kata.sort((p, q) => p.x - q.x);
    let s = null;
    for (const k of b.kata) {
      if (s && k.x - (s.x + s.w) < 1.3 * b.h) s.kata.push(k); else { s = { n, kata: [k] }; hasil.push(s); }
      s.x = s.kata[0].x; s.w = k.x + k.w - s.x;
    }
  });
  for (const s of hasil) {
    s.y = Math.min(...s.kata.map((k) => k.y)); s.h = Math.max(...s.kata.map((k) => k.y + k.h)) - s.y; s.teks = ''; s.mula = [];
    for (const k of s.kata) { if (s.teks) s.teks += ' '; s.mula.push(s.teks.length); s.teks += k.t; }
    // Huruf yang kerap tersalah baca dalam nombor. Panjang teks kekal supaya kedudukan tak lari.
    s.angka = s.teks.replace(/\S+/g, (w) => ((w.match(/\d/g) || []).length * 2 >= w.length && !/@|^RM/i.test(w) ? w.replace(/[Oo]/g, '0').replace(/[Il|]/g, '1').replace(/S/g, '5').replace(/B/g, '8') : w));
  }
  return hasil;
}

const tarikhSah = (d) => { const b = Number(d.slice(2, 4)), h = Number(d.slice(4, 6)); return b > 0 && b < 13 && h > 0 && h < 32; };
const CORAK = [
  ['emel', /[\w.+-]+ ?@ ?[\w-]+(?:\.[\w-]+)+/g, 'teks'],
  ['kad', /(?<![\d*])(?:[\d*xX•]{4}[ -]?){3}\d{4}(?!\d)/g],
  ['telefon', /(?<![\d-])(?:\+? ?60[ -]?|0)1\d[ -]?\d{3,4}[ -]?\d{4}(?![ -]?\d)/g],
  ['telefon', /(?<![\d-])(?:\+?60[ -]?|0)[3-9]\d?-\d{3,4} ?\d{4}(?![ -]?\d)/g],
  ['ic', /(?<!\d)\d{6}[ -]?\d{2}[ -]?\d{4}(?![ -]?\d)/g, null, (m) => tarikhSah(m)],
  ['akaun', /(?<![\d.,/:])\d(?:[ -]?\d){8,19}(?![.,/:]?\d)/g],
  ['akaun', /[*•xX]{3,}[ -]?\d{3,4}(?!\d)/g],
  ['wang', /[+-]? ?(?:RM|MYR) ?[+-]?\d[\d,]*(?:\.\d{1,2})?/gi],
  ['wang', /(?<![\d.,/])\d{1,3}(?:,\d{3})*\.\d{2}(?![\d.%])/g],
];
const LABEL = [
  ['nama', /^(?:nama(?: penuh| pemilik| pemegang(?: akaun)?| penerima| pengirim| pelanggan| pemohon| ibu| bapa| suami| isteri| waris| keluarga| pertama)?|(?:full |first |last |given |family |account |customer |applicant |mother'?s |father'?s |spouse'?s? |your )?name|surname|account holder(?: name)?|penerima|pengirim|recipient|beneficiary|payee|sender|dari|kepada|from|to|name as (?:per|in) .{2,20}|nama seperti .{2,24})$/i],
  ['ic', /^(?:no\.?|nombor)? ?(?:kad pengenalan|mykad|ic|k\/p|pasport|passport|nric|id)(?: \/ ?.{2,16})?(?: no\.?| number)?$|^(?:identification|identity|id)(?: card)? (?:no\.?|number)$|^(?:ic|nric|mykad) ?\/ ?.{2,20}$/i],
  ['telefon', /^(?:no\.?|nombor)? ?(?:telefon|tel|phone|mobile|contact|h\/p|hp)(?: bimbit| rumah| phone)?(?: no\.?| number)?$/i],
  ['emel', /^(?:alamat )?e-?mel$|^(?:your )?e-?mail(?: address)?$/i],
  ['lahir', /^(?:tarikh lahir|date of birth|birth ?date|birthday|dob)$/i],
  ['alamat', /^(?:alamat|(?:home |mailing |residential |current |permanent |street )?address)(?: .{0,16})?$|^(?:poskod|postcode|postal code|zip code|bandar|city|town)$/i],
  ['akaun', /^(?:no\.?|nombor)? ?(?:akaun|ahli|pelanggan|cukai)(?: bank)?$|^(?:bank )?account (?:no\.?|number)$|^(?:user|customer|member|employee) id$|^id (?:pengguna|pelanggan|ahli)$|^(?:tax|tin|epf|kwsp)(?: identification)? (?:no\.?|number)$/i],
  ['kad', /^(?:no\.? )?kad(?: debit| kredit| bank)?$|^(?:debit |credit )?card(?: no\.?| number)?$/i],
  ['wang', /^(?:gaji|pendapatan|baki|jumlah baki)(?: .{0,16})?$|^(?:(?:monthly|annual|gross|net|basic|household) )*(?:salary|income)(?: \(?rm\)?)?$/i],
];
// Borang menulis label dengan tanda wajib atau nota, contohnya "Full Name (as per IC) *"
const bersihLabel = (t) => t.replace(/\([^)]*\)?/g, ' ').replace(/[*:：]/g, ' ').replace(/\s+/g, ' ').trim();
const labelnya = (s) => { const t = bersihLabel(s.teks); return LABEL.find(([, r]) => r.test(t))?.[0]; };
const AJAKAN = /^(?:please |sila |enter |select |choose |pilih |masukkan |e\.g|contoh:)/i; // teks petunjuk dalam kotak kosong
const berangka = (t) => (t.match(/[\d*•]/g) || []).length >= 4;
function sesuai(jenis, t) {
  if (AJAKAN.test(t)) return false;
  if (jenis === 'nama') return /\p{L}{2}/u.test(t) && !/\d|akaun|account|\bbank\b/i.test(t);
  if (jenis === 'emel') return /@/.test(t);
  if (jenis === 'alamat') return t.length > 2;
  if (jenis === 'lahir') return /\d{1,4}[ /.-]+(?:\d{1,2}|\p{L}{3,})[ /.-]+\d{2,4}/u.test(t);
  if (jenis === 'wang') return /\d/.test(t);
  return berangka(t);
}

export function cariPeribadi(kata) {
  const semua = potongan(kata), hasil = [];
  for (const s of semua) s.guna = [];
  const tambah = (jenis, s, a = 0, b = s.teks.length) => {
    while (a < b && /[\s:]/.test(s.teks[a])) a++;
    if (b <= a || s.guna.some(([p, q]) => a < q && b > p)) return;
    s.guna.push([a, b]);
    let x1 = Infinity, x2 = 0, y1 = Infinity, y2 = 0;
    s.kata.forEach((k, i) => {
      const m = s.mula[i], p = Math.max(a, m), q = Math.min(b, m + k.t.length); if (p >= q) return;
      x1 = Math.min(x1, k.x + k.w * (p - m) / k.t.length); x2 = Math.max(x2, k.x + k.w * (q - m) / k.t.length); y1 = Math.min(y1, k.y); y2 = Math.max(y2, k.y + k.h);
    });
    const h = y2 - y1, px = 0.2 * h, py = 0.16 * h;
    hasil.push({ jenis, x: x1 - px, y: y1 - py, w: x2 - x1 + 2 * px, h: h + 2 * py });
  };
  for (const s of semua) for (const [jenis, corak, guna, semak] of CORAK) for (const m of s[guna || 'angka'].matchAll(corak)) if (!semak || semak(m[0])) tambah(jenis, s, m.index, m.index + m[0].length);

  for (const s of semua) {
    // "Nama: Siti" pada baris yang sama
    const t = s.teks.indexOf(':');
    if (t > 0 && t < s.teks.length - 2) { const j = labelnya({ teks: s.teks.slice(0, t) }); if (j && sesuai(j, s.teks.slice(t + 1))) tambah(j, s, t + 1); }
    const j = labelnya(s);
    if (j) { // nilai di kanan label, atau di bawahnya
      const kanan = semua.filter((p) => p.n === s.n && p.x > s.x).sort((a, b) => a.x - b.x)[0];
      const bawah = semua.filter((p) => p.y > s.y + 0.6 * s.h && p.y - s.y - s.h < 3 * s.h && Math.abs(p.x - s.x) < 3.2 * s.h).sort((a, b) => a.y - b.y)[0];
      let v = [kanan, bawah].find((p) => p && !labelnya(p) && sesuai(j, p.teks));
      for (let n = 0; v && n < (j === 'alamat' ? 4 : 1); n++) {
        tambah(j, v); const a = v;
        v = semua.filter((p) => p.y > a.y + 0.6 * a.h && p.y - a.y - a.h < 0.9 * a.h && Math.abs(p.x - a.x) < a.h && !labelnya(p)).sort((p, q) => p.y - q.y)[0];
      }
    }
    const sapa = s.teks.match(/^(?:hai|hi|hello|helo|selamat (?:datang|pagi|petang|malam|tengah hari)|welcome(?: back)?|good (?:morning|afternoon|evening))[,!]? +(?=\p{Lu})/iu);
    if (sapa && !/\d/.test(s.teks)) tambah('nama', s, sapa[0].length);
    if (/(?:^| )(?:bin|binti|bte?|a\/[lp])(?: |$)/i.test(s.teks) && s.kata.length <= 8 && !s.guna.length) tambah('nama', s);
    if (/\b(?:jalan|jln|lorong|persiaran|kampung|kg|taman|tmn|lot)\b/i.test(s.teks) && /\d/.test(s.teks) && s.kata.length >= 3 && !s.guna.length) tambah('alamat', s);
  }
  return hasil;
}
