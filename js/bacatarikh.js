// Baca tarikh, masa, ulangan dan tempoh daripada teks biasa: "bayar bil esok 3 petang", "balik kampung 22-24 jan".
import { hariLain, tempatan } from './tarikh.js';

const BULAN = { januari: 1, january: 1, jan: 1, februari: 2, february: 2, feb: 2, mac: 3, march: 3, mar: 3, april: 4, apr: 4, mei: 5, may: 5, jun: 6, june: 6, julai: 7, july: 7, jul: 7, ogos: 8, ogo: 8, august: 8, aug: 8, september: 9, sept: 9, sep: 9, oktober: 10, october: 10, okt: 10, oct: 10, november: 11, nov: 11, disember: 12, december: 12, dis: 12, dec: 12 };
const HARI = { ahad: 0, sunday: 0, isnin: 1, monday: 1, selasa: 2, tuesday: 2, rabu: 3, wednesday: 3, khamis: 4, thursday: 4, jumaat: 5, friday: 5, sabtu: 6, saturday: 6 };
const senarai = (o) => Object.keys(o).sort((a, b) => b.length - a.length).join('|'), B = senarai(BULAN), H = senarai(HARI), MULA = '(^|[\\s,(])', PADA = '(?:(?:pada|sebelum|hingga|on|by|before)\\s+)?', TAMAT = '(?=$|[\\s,.!?)])';
const pola = (x) => new RegExp(MULA + x + TAMAT, 'i');
const RENTAS = pola(`${PADA}(\\d{1,2})(?:\\s*hb)?\\s*(?:-|–|hingga|sampai|to)\\s*(\\d{1,2})(?:\\s*hb)?\\s+(${B})(?:\\s+(20\\d\\d))?`), TARIKH = pola(`${PADA}(\\d{1,2})(?:\\s*hb|st|nd|rd|th)?\\s*(${B})(?:\\s+(20\\d\\d))?`), GARIS = pola(`${PADA}(\\d{1,2})/(\\d{1,2})(?:/(20\\d\\d|\\d\\d))?`), HB = pola(`${PADA}(\\d{1,2})\\s*hb`);
const ULANGHARI = pola(`(?:setiap|tiap-tiap|tiap|every)\\s+(?:hari\\s+)?(${H})`), ULANGHB = pola('(?:setiap|tiap-tiap|tiap)\\s+(\\d{1,2})\\s*hb'), ULANG = pola('(?:setiap|tiap-tiap|tiap|every)\\s+(minggu|bulan|tahun|week|month|year)');
const NAMAHARI = pola(`${PADA}(next\\s+)?(?:hari\\s+)?(${H})(?:\\s+(ini|ni|depan))?`), DEKAT = pola(`${PADA}(hari ini|hari ni|harini|malam ini|malam ni|today|tonight|esok|tomorrow|tmr|lusa|tulat)`), LAGI = pola('(?:in\\s+)?(\\d{1,3})\\s+(hari|minggu|bulan|days?|weeks?|months?)\\s+(?:lagi|from now)'), DEPAN = pola('(?:(minggu|bulan|tahun)\\s+depan|next\\s+(week|month|year))'), SELAMA = pola('(?:selama|for)\\s+(\\d{1,2})\\s+(?:hari|days?)');
const WAKTU = 'pagi|tengah\\s*hari|tghari|tgh|petang|ptg|malam|mlm|am|pm', JAM = pola(`(?:pukul|pkl|jam|at)\\s+(\\d{1,2})(?:[:.](\\d{2}))?(?:\\s*(${WAKTU}))?`), JAMW = pola(`(\\d{1,2})(?:[:.](\\d{2}))?\\s*(${WAKTU})`), JAMT = pola('(\\d{1,2}):(\\d{2})');

/** kini: 'yyyy-mm-dd'. Memulangkan { teks, tarikh?, masa?, hari?, ulang? }, atau null jika tiada apa yang dikenal. teks: tajuk tanpa perkataan tarikh dan masa. */
export function bacaTarikh(asal, kini) {
  let s = asal, h = {}; const hariIni = new Date(`${kini}T12:00`), [ty, tb, th] = kini.split('-').map(Number);
  const cuba = (p, fn) => { const m = p.exec(s); if (!m) return false; const x = fn(...m.slice(2).map((v) => v?.toLowerCase())); if (!x) return false; h = { ...h, ...x }; s = `${s.slice(0, m.index)}${m[1]} ${s.slice(m.index + m[0].length)}`; return true; };
  const sah = (y, b, d) => { const x = new Date(y, b - 1, d, 12); return b >= 1 && b <= 12 && x.getDate() === d && x.getMonth() === b - 1 ? tempatan(x) : ''; }, terdekat = (b, d, y) => { if (y) return sah(y < 100 ? 2000 + y : y, b, d); for (let i = 0; i < 5; i++) { const t = sah(ty + i, b, d); if (t && t >= kini) return t; } return ''; };
  const hbDekat = (d) => { for (let i = 0; i < 3; i++) { const x = new Date(ty, tb - 1 + i, 1), t = sah(x.getFullYear(), x.getMonth() + 1, d); if (t && t >= kini) return t; } return ''; }, tambah = (n) => tempatan(hariLain(n, hariIni)), bulanDepan = (n) => { const x = new Date(ty, tb - 1 + n, 1), akhir = new Date(x.getFullYear(), x.getMonth() + 1, 0).getDate(); return sah(x.getFullYear(), x.getMonth() + 1, Math.min(th, akhir)); };
  const hariKe = (n) => (n - hariIni.getDay() + 7) % 7, ada = (t, x = {}) => (t ? { tarikh: t, ...x } : null);

  if (cuba(ULANGHARI, (n) => ada(tambah(hariKe(HARI[n])), { ulang: 'minggu' })) || cuba(ULANGHB, (d) => ada(hbDekat(+d), { ulang: 'bulan' }))) { /* tarikh dan ulangan sekali */ } else cuba(ULANG, (n) => ({ ulang: { week: 'minggu', month: 'bulan', year: 'tahun' }[n] || n }));
  cuba(SELAMA, (n) => (+n >= 1 && +n <= 30 ? { hari: +n } : null));
  if (!h.tarikh) cuba(RENTAS, (a, b, n, y) => { const t = terdekat(BULAN[n], +a, +y || 0), hari = +b - +a + 1; return hari > 1 && hari <= 30 && sah(+(t || '0').slice(0, 4), BULAN[n], +b) ? ada(t, { hari }) : null; })
    || cuba(TARIKH, (d, n, y) => ada(terdekat(BULAN[n], +d, +y || 0))) || cuba(GARIS, (d, b, y) => (+d === 24 && +b === 7 && !y ? null : ada(terdekat(+b, +d, +y || 0)))) || cuba(HB, (d) => ada(hbDekat(+d)))
    || cuba(DEKAT, (n) => ada(tambah({ esok: 1, tomorrow: 1, tmr: 1, lusa: 2, tulat: 3 }[n] || 0))) || cuba(LAGI, (n, u) => ada(/^(bulan|month)/.test(u) ? bulanDepan(+n) : tambah(+n * (/^(minggu|week)/.test(u) ? 7 : 1))))
    || cuba(NAMAHARI, (next, n, akhir) => ada(tambah(next || akhir === 'depan' ? 7 - ((hariIni.getDay() + 6) % 7) + ((HARI[n] + 6) % 7) : hariKe(HARI[n]) || (akhir ? 0 : 7)))) || cuba(DEPAN, (a, b) => { const u = a || b; return ada(/minggu|week/.test(u) ? tambah(7) : bulanDepan(/tahun|year/.test(u) ? 12 : 1)); });
  const jam = (awalan) => (j, n, w) => {
    j = +j; n = +(n || 0); if (n > 59 || j > 23) return null; w = (w || '').replace(/\s/g, ''); if (w && (j > 12 || j < 1)) return null;
    if (w === 'malam' || w === 'mlm') { if (j < 6 && !awalan) return null; if (j === 12) return { masa: n ? `00:${String(n).padStart(2, '0')}` : '23:59' }; if (j >= 6) j += 12; } // "2 malam" ialah tempoh, bukan masa
    else if (w === 'pagi' || w === 'am') j %= 12; else if (/^(petang|ptg|pm)$/.test(w)) j = j % 12 + 12; else if (w) { if (j < 4) j += 12; } else if (awalan && j >= 1 && j <= 6) j += 12;
    return { masa: `${String(j).padStart(2, '0')}:${String(n).padStart(2, '0')}` };
  };
  cuba(JAM, jam(true)) || cuba(JAMW, jam(false)) || cuba(JAMT, (j, n) => (+j < 24 && +n < 60 ? { masa: `${j.padStart(2, '0')}:${n}` } : null));
  if (!Object.keys(h).length) return null; if ((h.masa || h.ulang || h.hari) && !h.tarikh) h.tarikh = '';
  const teks = s.replace(/\s+/g, ' ').replace(/\s+([,.!?)])/g, '$1').replace(/^[\s,.-]+|[\s,-]+$/g, '').replace(/\s+(?:pada|on|at)$/i, ''); return { ...h, teks: teks || asal.trim() };
}
