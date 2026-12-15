// Susun atur invoice A4 (mm). Satu susunan dilukis dua kali: PDF untuk dimuat turun, SVG untuk pratonton.
// Penulis PDF ringkas ini hanya guna fon standard Helvetica, jadi tiada pustaka luar diperlukan.
// Lebar huruf Helvetica, kod WinAnsi 32 hingga 255.
const LEBAR = [[278,278,355,556,556,889,667,191,333,333,389,584,278,333,278,278,556,556,556,556,556,556,556,556,556,556,278,278,584,584,584,556,1015,667,667,722,722,667,611,778,722,278,500,667,556,833,722,778,667,778,722,667,611,722,667,944,667,667,611,278,278,278,469,556,333,556,556,500,556,556,278,556,556,222,222,500,222,833,556,556,556,556,333,500,278,556,500,722,500,500,500,334,260,334,584,350,556,350,222,556,333,1000,556,556,333,1000,667,333,1000,350,611,350,350,222,222,333,333,350,556,1000,333,1000,500,333,944,350,500,667,278,333,556,556,556,556,260,556,333,737,370,556,584,333,737,333,400,584,333,333,333,556,537,278,333,333,365,556,834,834,834,611,667,667,667,667,667,667,1000,722,667,667,667,667,278,278,278,278,722,722,778,778,778,778,778,584,778,722,722,722,722,667,667,611,556,556,556,556,556,556,889,500,556,556,556,556,278,278,278,278,556,556,556,556,556,556,556,584,611,556,556,556,556,500,556,500], [278,333,474,556,556,889,722,238,333,333,389,584,278,333,278,278,556,556,556,556,556,556,556,556,556,556,333,333,584,584,584,611,975,722,722,722,722,667,611,778,722,278,556,722,611,833,722,778,667,778,722,667,611,722,667,944,667,667,611,333,278,333,584,556,333,556,611,556,611,556,333,611,611,278,278,556,278,889,611,611,611,611,389,556,333,611,556,778,556,556,500,389,280,389,584,350,556,350,278,556,500,1000,556,556,333,1000,667,333,1000,350,611,350,350,278,278,500,500,350,556,1000,333,1000,556,333,944,350,500,667,278,333,556,556,556,556,280,556,333,737,370,556,584,333,737,333,400,584,333,333,333,611,556,278,333,333,365,556,834,834,834,611,722,722,722,722,722,722,1000,722,667,667,667,667,278,278,278,278,722,722,778,778,778,778,778,584,778,722,722,722,722,667,667,611,556,556,556,556,556,556,889,556,556,556,556,556,278,278,278,278,611,611,611,611,611,611,611,584,611,611,611,611,611,556,611,556]];
const PT = 0.352778, W = 210, H = 297;
const KHAS = { '€': 128, '‚': 130, '„': 132, '…': 133, '‘': 145, '’': 146, '“': 147, '”': 148, '•': 149, '–': 150, '—': 151, '™': 153 };
const BULAN = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];

const kod = (c) => { const n = c.codePointAt(0); return KHAS[c] || ((n >= 32 && n < 127) || (n >= 160 && n < 256) ? n : 0); };
/** Buang aksara yang tiada dalam fon PDF standard, contohnya emoji. */
const bersih = (s) => [...String(s ?? '').replace(/\t/g, ' ')].filter(kod).join('');
const lebar = (s, saiz, tebal) => [...s].reduce((j, c) => j + LEBAR[tebal ? 1 : 0][kod(c) - 32], 0) / 1000 * saiz * PT;
function bungkus(s, maks, saiz, tebal) {
  const hasil = [];
  for (const baris of String(s ?? '').split(/\r?\n/)) {
    let kini = '';
    for (let k of bersih(baris).split(' ')) {
      if (kini && lebar(`${kini} ${k}`, saiz, tebal) > maks) { hasil.push(kini); kini = ''; }
      while (lebar(k, saiz, tebal) > maks) { let n = k.length; while (n > 1 && lebar(k.slice(0, n), saiz, tebal) > maks) n--; hasil.push(k.slice(0, n)); k = k.slice(n); }
      kini = kini ? `${kini} ${k}` : k;
    }
    if (kini.trim()) hasil.push(kini);
  }
  return hasil;
}

/* ---------- Kiraan. Semua wang dalam sen supaya tiada ralat pembundaran ---------- */
export const sen = (n) => Math.round((parseFloat(n) || 0) * 100);
export const wang = (c) => `${c < 0 ? '-' : ''}RM${(Math.abs(c) / 100).toFixed(2).replace(/\B(?=(\d{3})+(?!\d)\.)/g, ',')}`;
const angka = (n) => String(Math.round((parseFloat(n) || 0) * 100) / 100);
const pecah = (iso) => { const p = String(iso || '').split('-').map(Number); return p.length === 3 && p[0] ? p : null; };
export const tarikh = (iso) => { const p = pecah(iso); return p ? `${p[2]} ${BULAN[p[1] - 1]} ${p[0]}` : '-'; };
export const bezaHari = (a, b) => { const x = pecah(a), y = pecah(b); return x && y ? Math.round((Date.UTC(y[0], y[1] - 1, y[2]) - Date.UTC(x[0], x[1] - 1, x[2])) / 864e5) : null; };
export function kira(v) {
  const baris = (v.items || []).map((i) => Math.round((parseFloat(i.qty) || 0) * sen(i.rate))), sub = baris.reduce((a, b) => a + b, 0), d = v.discount || {}, dv = parseFloat(d.value) || 0;
  const diskaun = dv > 0 ? (d.type === 'percent' ? Math.round(sub * Math.min(dv, 100) / 100) : Math.min(sen(dv), Math.max(sub, 0))) : 0;
  const caj = (v.charges || []).filter((c) => sen(c.amount)).map((c) => ({ label: String(c.label || '').trim() || 'Additional charge', amount: sen(c.amount) }));
  return { baris, sub, diskaun, labelDiskaun: d.type === 'percent' ? `Discount (${angka(dv)}%)` : 'Discount', caj, jumlah: sub - diskaun + caj.reduce((a, c) => a + c.amount, 0) };
}

/* ---------- Susun atur ---------- */
function susun(v) {
  const halaman = [], f = v.from || {}, c = v.client || {}, b = v.bank || {}, k = kira(v), X0 = 20, X1 = 190, HAD = 278, HITAM = '#111111', KELABU = '#555555', TEKS = '#222222';
  let ops;
  const T = (x, y, s, saiz, { tebal = false, kanan = false, warna = HITAM } = {}) => { s = bersih(s); if (s) ops.push({ t: 'teks', x: kanan ? x - lebar(s, saiz, tebal) : x, y, s, saiz, tebal, warna }); };
  const L = (x1, y, x2, tebal, warna) => ops.push({ t: 'garis', x1, y, x2, tebal, warna });
  const baharu = () => { ops = []; halaman.push(ops); };
  const sambung = () => { baharu(); T(X0, 24, String(f.name || '').toUpperCase(), 10, { tebal: true }); T(X1, 24, `${v.number || ''} (continued)`, 8.5, { kanan: true, warna: KELABU }); L(X0, 29, X1, 0.35, '#333333'); return 40; };

  baharu();
  T(X0, 26.5, String(f.name || '').toUpperCase(), 15, { tebal: true });
  let kiri = 31.2;
  for (const s of [f.phone, f.email, ...String(f.address || '').split('\n')]) for (const l of bungkus(s, 95, 8.5)) { T(X0, kiri, l, 8.5, { warna: KELABU }); kiri += 4.4; }
  T(X1, 30.7, 'INVOICE', 26, { tebal: true, kanan: true }); T(X1, 37.2, v.number, 8.5, { tebal: true, kanan: true, warna: KELABU });
  let y = Math.max(kiri + 8, 48);
  L(X0, y, X1, 0.35, '#333333');

  y += 11; T(X0, y, 'BILL TO', 9, { tebal: true }); T(108, y, 'INVOICE DETAILS', 9, { tebal: true });
  let a = y + 6.2, d = y + 6.2;
  for (const l of bungkus(c.company, 82, 9.5, true)) { T(X0, a, l, 9.5, { tebal: true }); a += 5; }
  for (const s of [c.regNo && `Registration No.: ${c.regNo}`, ...String(c.address || '').split('\n'), c.phone && `Tel: ${c.phone}`, c.email && `Email: ${c.email}`]) for (const l of bungkus(s, 82, 9.5)) { T(X0, a, l, 9.5, { warna: TEKS }); a += 5; }
  for (const [p, q] of [['Invoice Date:', tarikh(v.date)], ['Due Date:', tarikh(v.due)], ['Invoice No.:', v.number || '-']]) { T(108, d, p, 9.5, { tebal: true }); T(108 + lebar(`${p} `, 9.5, true), d, q, 9.5, { warna: TEKS }); d += 5; }

  y = Math.max(a, d) + 10.6; T(X0, y, 'DESCRIPTION OF SERVICES', 9, { tebal: true }); y += 2.9;
  const kepala = (yy) => { ops.push({ t: 'kotak', x: X0, y: yy, w: X1 - X0, h: 11.3, warna: '#f2f2f2' }); for (const [x, s, kanan] of [[22.5, 'Description'], [131, 'Qty', 1], [159, 'Rate', 1], [188, 'Amount', 1]]) T(x, yy + 6.9, s, 9.5, { tebal: true, kanan: !!kanan }); L(X0, yy + 11.3, X1, 0.35, '#333333'); return yy + 11.3; };
  y = kepala(y);
  (v.items || []).forEach((i, n) => {
    const l = bungkus(i.desc, 94, 9.5); if (!l.length) l.push('');
    const h = 11.4 + (l.length - 1) * 4.6;
    if (y + h > HAD - 10 && y > 70) y = kepala(sambung());
    l.forEach((s, q) => T(22.5, y + 6.8 + q * 4.6, s, 9.5, { warna: TEKS }));
    T(131, y + 6.8, angka(i.qty), 9.5, { kanan: true, warna: TEKS }); T(159, y + 6.8, wang(sen(i.rate)), 9.5, { kanan: true, warna: TEKS }); T(188, y + 6.8, wang(k.baris[n] || 0), 9.5, { tebal: true, kanan: true });
    y += h; L(X0, y, X1, 0.25, '#dddddd');
  });

  const jumlah = [['Subtotal', k.sub], ...(k.diskaun ? [[k.labelDiskaun, -k.diskaun]] : []), ...k.caj.map((x) => [x.label, x.amount])];
  const bank = [['Bank', b.bankName], ['Account Name', b.holder], ['Account Number', b.accountNo], ['Payment Method', b.method]].filter((r) => String(r[1] || '').trim()), nota = bungkus(v.notes, 166, 8);
  // Jumlah, butiran bayaran dan nota dikekalkan pada halaman yang sama
  if (y + 11 + jumlah.length * 6.5 + 29 + bank.length * 7.1 + 24 + nota.length * 4.2 > HAD) y = sambung();
  y += 10.9;
  jumlah.forEach(([s, n], q) => { if (q) y += 6.5; T(X0, y, bungkus(s, 120, 9.5)[0], 9.5, { warna: TEKS }); T(X1, y, wang(n), 9.5, { kanan: true, warna: TEKS }); });
  y += 3.5; L(X0, y, X1, 0.35, '#333333');
  y += 8; T(X0, y, 'TOTAL DUE', 9.5, { tebal: true }); T(X1, y + 0.6, wang(k.jumlah), 17, { tebal: true, kanan: true });
  if (bank.length) { y += 18.5; T(X0, y, 'PAYMENT DETAILS', 9.5, { tebal: true }); for (const [s, q] of bank) { y += 7.1; T(X0, y, s, 8.5, { tebal: true, warna: '#666666' }); T(58, y, bungkus(q, 128, 9.5)[0], 9.5, { warna: TEKS }); } }
  y += 13; L(X0, y, X1, 0.25, '#d6d6d6'); y += 7.5;
  for (const s of bungkus(v.thanks, 166, 9, true)) { T(X0, y, s, 9, { tebal: true }); y += 4.9; }
  for (const s of nota) { T(X0, y, s, 8, { warna: '#666666' }); y += 4.2; }
  if (halaman.length > 1) halaman.forEach((p, i) => { ops = p; T(X1, 289, `Page ${i + 1} of ${halaman.length}`, 7.5, { kanan: true, warna: '#888888' }); });
  return halaman;
}

/* ---------- PDF ---------- */
const n2 = (n) => String(Math.round(n * 1000) / 1000), rgb = (h) => [1, 3, 5].map((i) => n2(parseInt(h.slice(i, i + 2), 16) / 255)).join(' ');
const rentetan = (s) => `(${[...s].map((c) => { const n = kod(c); return n === 40 || n === 41 || n === 92 ? `\\${c}` : n < 127 ? c : `\\${n.toString(8)}`; }).join('')})`;
export function kePdf(v) {
  const mm = (n) => n2(n / PT), Y = (y) => mm(H - y), halaman = susun(v), objek = [null, null, '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>', '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold /Encoding /WinAnsiEncoding >>'], anak = [];
  for (const ops of halaman) {
    const isi = ops.map((o) => (o.t === 'kotak' ? `${rgb(o.warna)} rg ${mm(o.x)} ${Y(o.y + o.h)} ${mm(o.w)} ${mm(o.h)} re f`
      : o.t === 'garis' ? `${rgb(o.warna)} RG ${mm(o.tebal)} w ${mm(o.x1)} ${Y(o.y)} m ${mm(o.x2)} ${Y(o.y)} l S`
        : `BT ${rgb(o.warna)} rg /F${o.tebal ? 2 : 1} ${o.saiz} Tf ${mm(o.x)} ${Y(o.y)} Td ${rentetan(o.s)} Tj ET`)).join('\n');
    objek.push(`<< /Length ${isi.length} >>\nstream\n${isi}\nendstream`);
    anak.push(objek.push(`<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${mm(W)} ${mm(H)}] /Resources << /Font << /F1 3 0 R /F2 4 0 R >> >> /Contents ${objek.length} 0 R >>`));
  }
  objek[0] = '<< /Type /Catalog /Pages 2 0 R >>'; objek[1] = `<< /Type /Pages /Kids [${anak.map((i) => `${i} 0 R`).join(' ')}] /Count ${anak.length} >>`;
  objek.push(`<< /Title ${rentetan(bersih(v.number || 'Invoice'))} /Author ${rentetan(bersih(v.from?.name))} /Creator (Setempat) >>`);
  let teks = '%PDF-1.4\n'; const mula = objek.map((o, i) => { const p = teks.length; teks += `${i + 1} 0 obj\n${o}\nendobj\n`; return p; }), x = teks.length;
  teks += `xref\n0 ${objek.length + 1}\n0000000000 65535 f \n${mula.map((p) => `${String(p).padStart(10, '0')} 00000 n \n`).join('')}trailer\n<< /Size ${objek.length + 1} /Root 1 0 R /Info ${objek.length} 0 R >>\nstartxref\n${x}\n%%EOF`;
  return new Blob([teks], { type: 'application/pdf' }); // semua aksara ASCII, jadi panjang teks sama dengan bilangan bait
}

/* ---------- Pratonton ---------- */
/** Halaman sebagai elemen SVG. textLength memastikan susunannya sama walaupun telefon tiada fon Helvetica. */
export function keSvg(v) {
  const buat = (nama, a, s) => { const e = document.createElementNS('http://www.w3.org/2000/svg', nama); for (const [k, q] of Object.entries(a)) e.setAttribute(k, q); if (s) e.textContent = s; return e; };
  return susun(v).map((ops) => {
    const g = buat('svg', { viewBox: `0 0 ${W} ${H}`, class: 'i-kertas', 'font-family': 'Arimo, Helvetica, Arial, sans-serif' }); g.append(buat('rect', { width: W, height: H, fill: '#fff' }));
    for (const o of ops) g.append(o.t === 'kotak' ? buat('rect', { x: o.x, y: o.y, width: o.w, height: o.h, fill: o.warna }) : o.t === 'garis' ? buat('line', { x1: o.x1, y1: o.y, x2: o.x2, y2: o.y, stroke: o.warna, 'stroke-width': o.tebal })
      : buat('text', { x: o.x, y: o.y, 'font-size': o.saiz * PT, 'font-weight': o.tebal ? 700 : 400, fill: o.warna, textLength: lebar(o.s, o.saiz, o.tebal), lengthAdjust: 'spacingAndGlyphs' }, o.s));
    return g;
  });
}
