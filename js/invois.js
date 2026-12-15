// Invoice: senarai, borang, pelanggan dan maklumat pengguna. Semua rekod disimpan dalam pelayar sahaja.
// Format sandaran sama dengan app invoice lama: { settings, clients: [...], invoices: [...] }.
import { t as tr } from './bahasa.js';
import { $, muatTurun } from './util.js';
import { pasangKongsi } from './kongsi.js';
import { semua, letakRekod, buangRekod } from './simpanan.js';
import { bezaHari, kePdf, keSvg, kira, tarikh, wang } from './invois-pdf.js';

const seksyen = $('invois'), isi = $('i-isi'), TETAPAN = 'setempat-invois-tetapan';
// Maklumat peribadi sengaja dibiarkan kosong: repo ini awam. Pengguna mengisinya dalam app, atau mengimport sandaran.
const ASAL = { name: '', phone: '', email: '', address: '', bankName: '', holder: '', accountNo: '', method: 'Bank Transfer', prefix: 'INV', termDays: 7, svcDesc: '', svcQty: 1, svcRate: '', notes: 'Please make payment by the due date stated above. Kindly use the invoice number as payment reference.', thanks: 'Thank you for your business.' };
let tetapan = { ...ASAL }, invois = new Map(), pelanggan = new Map(), dimuat = null, ed = null, lihatId = null, tapis = 'semua', editPelanggan = null, nota = '';
try { tetapan = { ...ASAL, ...JSON.parse(localStorage.getItem(TETAPAN) || '{}') }; } catch { /* simpanan disekat */ }

/* ---------- Data ---------- */
const dua = (n) => String(n).padStart(2, '0'), iso = (d) => `${d.getFullYear()}-${dua(d.getMonth() + 1)}-${dua(d.getDate())}`, hariIni = () => iso(new Date());
const tambahHari = (s, n) => { const p = s.split('-').map(Number); return iso(new Date(p[0], p[1] - 1, p[2] + (parseInt(n, 10) || 0))); };
const idBaharu = (p) => p + Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
const status = (v) => (v.status === 'paid' ? 'paid' : v.due && v.due < hariIni() ? 'overdue' : 'unpaid');
const STATUS = { paid: tr('Dibayar'), unpaid: tr('Belum dibayar'), overdue: tr('Lewat') };
const senarai = () => [...invois.values()].sort((a, b) => (b.date || '').localeCompare(a.date || '') || (b.createdAt || 0) - (a.createdAt || 0));
const senaraiPelanggan = () => [...pelanggan.values()].sort((a, b) => (a.company || '').localeCompare(b.company || ''));
async function muat() {
  const [i, p] = await Promise.all([semua('invois'), semua('pelanggan')]);
  invois = new Map(i.map((x) => [x.id, x])); pelanggan = new Map(p.map((x) => [x.id, x]));
}
async function simpan(kedai, peta, r) { await letakRekod(kedai, r); peta.set(r.id, r); navigator.storage?.persist?.().catch(() => {}); } // minta pelayar jangan buang rekod bila ruang telefon penuh
const gagalSimpan = () => tr('Tak dapat disimpan. Semak ruang telefon, atau sama ada awak guna mod Incognito.');
/** INV-01-1226: nombor bermula semula setiap bulan. */
function nomborSeterusnya(t, kecuali) {
  const bulan = t.slice(5, 7) + t.slice(2, 4), awal = String(tetapan.prefix || 'INV').toUpperCase(); let maks = 0;
  for (const v of invois.values()) { const p = String(v.number || '').trim().toUpperCase().split('-'); if (v.id !== kecuali && p.length === 3 && p[0] === awal && p[2] === bulan && /^\d+$/.test(p[1])) maks = Math.max(maks, Number(p[1])); }
  return `${awal}-${dua(maks + 1)}-${bulan}`;
}
const nomborAda = (n, kecuali) => [...invois.values()].some((v) => v.id !== kecuali && String(v.number).trim().toUpperCase() === n.trim().toUpperCase());

/* ---------- Pembina elemen. Teks pengguna sentiasa melalui textContent ---------- */
function el(nama, sifat = {}, ...anak) {
  const e = document.createElement(nama);
  for (const [k, v] of Object.entries(sifat)) { if (v === undefined || v === false || v === null) continue; if (k.startsWith('on')) e[k] = v; else if (k === 'kelas') e.className = v; else if (k === 'value') e.value = v; else e.setAttribute(k, v === true ? '' : v); }
  e.append(...anak.flat().filter((x) => x !== null && x !== undefined && x !== false)); return e;
}
const butang = (t, onclick, kelas = 'btn') => el('button', { type: 'button', kelas, onclick }, t);
const pautan = (t, onclick) => butang(t, onclick, 'pautan');
function medan(label, objek, kunci, { jenis = 'text', baris, tukar, ...lain } = {}) {
  const oninput = (e) => { objek[kunci] = e.target.value; if (baris) besar(e.target); tukar?.(); };
  return el('label', { kelas: 'medan' }, label, baris ? el('textarea', { kelas: 'kotak', rows: baris, value: objek[kunci] ?? '', oninput, ...lain }) : el('span', {}, el('input', { type: jenis, value: objek[kunci] ?? '', autocomplete: 'off', oninput, ...lain })));
}
const besar = (e) => { e.style.height = 'auto'; if (e.scrollHeight) e.style.height = e.scrollHeight + 4 + 'px'; };
function pilihan(label, nama, senarai2, kini, tukar) {
  return el('fieldset', {}, el('legend', {}, label), el('div', { kelas: 'pilih' }, senarai2.map(([v, t]) => el('label', {}, el('input', { type: 'radio', name: nama, value: v, checked: v === kini, onchange: () => tukar(v) }), el('span', {}, t)))));
}
/** Tindakan yang tak boleh diundur: perlu ditekan dua kali. */
function duaKali(t, sah, fn) { const b = pautan(t, () => { if (b.dataset.sah) { fn(); return; } b.dataset.sah = '1'; b.textContent = sah; setTimeout(() => { delete b.dataset.sah; b.textContent = t; }, 4000); }); b.classList.add('buang'); return b; }
const pergi = (p) => { const h = p ? `#invois/${p}` : '#invois'; if (location.hash === h) papar(); else location.hash = h; };
const bawah = (...b) => el('div', { kelas: 'huraian-bawah berdua' }, b);
const lencana = (v) => { const s = status(v); return el('span', { kelas: `i-status ${s}` }, STATUS[s]); };

/* ---------- Senarai ---------- */
function paparSenarai() {
  const s = senarai(), jumlah = (j) => s.filter((v) => status(v) === j).reduce((a, v) => a + (v.total || 0), 0), kiraan = (j) => s.filter((v) => status(v) === j).length;
  if (!tetapan.name) {
    return [el('div', { kelas: 'i-badan' }, el('p', { kelas: 'besar' }, tr('Isi maklumat awak dahulu.')), el('p', { kelas: 'malap' }, tr('Nama, bank dan servis biasa. Sekali sahaja, kemudian ia keluar dalam setiap invoice.')), butang(tr('Isi maklumat'), () => pergi('tetapan')), butangImport(tr('Import dari app lama'), 'btn dua'), el('p', { kelas: 'malap' }, tr('Dalam app lama: Settings, kemudian Export backup. Semua maklumat, pelanggan dan invoice lama akan masuk.')))];
  }
  const lewat = jumlah('overdue'), tunggu = jumlah('unpaid') + lewat, turut = s.filter((v) => tapis === 'semua' || status(v) === tapis);
  return [
    el('div', { kelas: 'i-ringkas' }, el('p', {}, tr('Belum diterima')), el('p', { kelas: 'i-besar' }, wang(tunggu)), lewat ? el('p', { kelas: 'i-lewat' }, tr('{0} lewat', wang(lewat))) : el('p', {}, tr('{0} sudah dibayar', wang(jumlah('paid'))))),
    el('div', { kelas: 'i-badan' },
      el('div', { kelas: 's-pautan' }, pautan(tr('Pelanggan'), () => pergi('pelanggan')), pautan(tr('Maklumat saya'), () => pergi('tetapan'))),
      s.length ? el('div', { kelas: 'i-tapis', role: 'group', 'aria-label': tr('Tapis') }, [['semua', tr('Semua'), s.length], ['unpaid', STATUS.unpaid, kiraan('unpaid')], ['overdue', STATUS.overdue, kiraan('overdue')], ['paid', STATUS.paid, kiraan('paid')]].map(([k, t, n]) => el('button', { type: 'button', 'aria-pressed': String(tapis === k), onclick: () => { tapis = k; papar(); } }, `${t} ${n}`))) : null,
      s.length ? el('div', { kelas: 'i-senarai' }, turut.length ? turut.map((v) => el('button', { type: 'button', onclick: () => { lihatId = v.id; pergi('lihat'); } }, el('span', {}, el('b', {}, v.client?.company || '-'), el('small', {}, `${v.number}, ${tarikh(v.date)}`)), el('span', {}, el('b', {}, wang(v.total || 0)), lencana(v)))) : el('p', { kelas: 'malap' }, tr('Tiada invoice di sini.')))
        : el('p', { kelas: 'malap' }, tr('Belum ada invoice. Yang pertama akan bernombor {0}.', nomborSeterusnya(hariIni())))),
    bawah(butang(tr('Invoice baharu'), () => { ed = baharu(); pergi('edit'); })),
  ];
}

/* ---------- Borang ---------- */
const itemAsal = () => ({ desc: tetapan.svcDesc, qty: tetapan.svcQty, rate: tetapan.svcRate });
function baharu(clientId) {
  const t = hariIni(), akhir = senarai().find((v) => pelanggan.has(v.clientId));
  return { id: null, number: nomborSeterusnya(t), manual: false, date: t, due: tambahHari(t, tetapan.termDays), clientId: clientId || akhir?.clientId || senaraiPelanggan()[0]?.id || '', snap: null, items: [itemAsal()], discount: { type: 'amount', value: '' }, charges: [], notes: tetapan.notes, thanks: tetapan.thanks, status: 'unpaid', paidOn: null, createdAt: null };
}
function dari(v, salin) {
  const t = hariIni(), k = structuredClone(v), e = { ...k, id: salin ? null : v.id, manual: !salin, snap: k.client, discount: { type: 'amount', value: '', ...k.discount }, charges: k.charges || [] };
  if (!e.discount.value) e.discount.value = '';
  return salin ? { ...e, number: nomborSeterusnya(t), date: t, due: tambahHari(t, Math.max(0, bezaHari(v.date, v.due) || 0)), status: 'unpaid', paidOn: null, createdAt: null } : e;
}
function bina() {
  const p = pelanggan.get(ed.clientId) || ed.snap || {}, s = tetapan, n = (x) => parseFloat(x) || 0;
  const v = {
    number: ed.number.trim(), date: ed.date, due: ed.due, clientId: ed.clientId || null, client: Object.fromEntries(['company', 'regNo', 'email', 'phone', 'address'].map((k) => [k, p[k] || ''])),
    from: { name: s.name, phone: s.phone, email: s.email, address: s.address }, bank: { bankName: s.bankName, holder: s.holder, accountNo: s.accountNo, method: s.method },
    items: ed.items.map((i) => ({ desc: String(i.desc || '').trim(), qty: n(i.qty), rate: n(i.rate) })), discount: { type: ed.discount.type, value: n(ed.discount.value) },
    charges: ed.charges.map((c) => ({ label: String(c.label || '').trim(), amount: n(c.amount) })).filter((c) => c.amount), notes: ed.notes || '', thanks: ed.thanks || '', status: ed.status, paidOn: ed.status === 'paid' ? ed.paidOn || hariIni() : null,
  };
  v.total = kira(v).jumlah; return v;
}
function semak(v) {
  if (!v.number) return tr('Isi nombor invoice.');
  if (nomborAda(v.number, ed.id)) return tr('Nombor {0} sudah digunakan.', v.number);
  if (!v.date || !v.due) return tr('Pilih tarikh invoice dan tarikh akhir bayaran.');
  if (v.due < v.date) return tr('Tarikh akhir bayaran lebih awal daripada tarikh invoice.');
  if (!v.client.company) return tr('Pilih atau tambah pelanggan.');
  if (!v.items.some((i) => i.desc)) return tr('Isi sekurang-kurangnya satu servis.');
  if (v.items.some((i) => i.qty < 0 || i.rate < 0) || v.total < 0) return tr('Jumlah tak boleh kurang daripada sifar.');
  return '';
}
function paparEdit() {
  if (!ed) ed = baharu();
  const jumlah = el('b'), salah = el('p', { kelas: 'salah', role: 'alert', hidden: true }), pratonton = el('div', { kelas: 'i-pratonton' }), kecil = [];
  let tunda;
  const segar = () => {
    const v = bina(), k = kira(v); jumlah.textContent = wang(k.jumlah); kecil.forEach((e, i) => { e.textContent = wang(k.baris[i] || 0); }); salah.hidden = true;
    clearTimeout(tunda); tunda = setTimeout(() => pratonton.replaceChildren(...keSvg(v)), 120);
  };
  const no = medan(tr('Nombor invoice'), ed, 'number', { autocapitalize: 'characters', tukar: () => { ed.manual = true; segar(); } });
  const due = medan(tr('Bayar sebelum'), ed, 'due', { jenis: 'date', tukar: segar });
  const tarikhInv = medan(tr('Tarikh invoice'), ed, 'date', { jenis: 'date', tukar: () => {
    if (ed.date) { ed.due = tambahHari(ed.date, tempoh); due.querySelector('input').value = ed.due; if (!ed.manual) { ed.number = nomborSeterusnya(ed.date, ed.id); no.querySelector('input').value = ed.number; } } segar();
  } });
  const tempoh = Math.max(0, bezaHari(ed.date, ed.due) ?? Number(tetapan.termDays));
  const p = senaraiPelanggan(), ada = pelanggan.has(ed.clientId), pilih = el('select', { onchange: (e) => { ed.clientId = e.target.value; segar(); } }, el('option', { value: '' }, tr('Pilih pelanggan')), p.map((x) => el('option', { value: x.id }, x.company)), ed.snap && !ada ? el('option', { value: ed.clientId || '-' }, ed.snap.company) : null);
  pilih.value = ada ? ed.clientId : ed.snap ? ed.clientId || '-' : '';
  const item = el('div', { kelas: 'i-item' }, ed.items.map((x, i) => { const a = el('b'); kecil.push(a); return el('fieldset', {}, el('legend', {}, tr('Servis {0}', i + 1)), medan(tr('Keterangan'), x, 'desc', { baris: 2, tukar: segar }), el('div', { kelas: 'i-dua' }, medan(tr('Kuantiti'), x, 'qty', { inputmode: 'decimal', tukar: segar }), medan(tr('Harga (RM)'), x, 'rate', { inputmode: 'decimal', tukar: segar })), el('div', { kelas: 'baris' }, ed.items.length > 1 ? pautan(tr('Buang servis'), () => { ed.items.splice(i, 1); papar(); }) : null, el('span', { kelas: 'kanan' }, a))); }));
  const borang = el('div', { kelas: 'i-badan i-borang' },
    el('div', { kelas: 'medan' }, tr('Pelanggan'), pilih), pautan(tr('Tambah pelanggan'), () => { editPelanggan = { data: {}, balik: 'edit' }; pergi('pelanggan'); }),
    item, el('div', { kelas: 's-pautan' }, pautan(tr('Tambah servis'), () => { ed.items.push(itemAsal()); papar(); })),
    no, el('div', { kelas: 'i-dua' }, tarikhInv, due),
    el('details', { open: !!(ed.discount.value || ed.charges.length) }, el('summary', {}, tr('Diskaun dan caj tambahan')), el('div', { kelas: 'i-lipat' }, pilihan(tr('Jenis diskaun'), 'idisk', [['amount', 'RM'], ['percent', '%']], ed.discount.type, (v) => { ed.discount.type = v; segar(); }), medan(tr('Diskaun'), ed.discount, 'value', { inputmode: 'decimal', placeholder: '0', tukar: segar }),
      ed.charges.map((c, i) => el('div', { kelas: 'i-dua' }, medan(tr('Caj tambahan'), c, 'label', { tukar: segar }), medan(tr('Jumlah (RM)'), c, 'amount', { inputmode: 'decimal', tukar: segar }), pautan(tr('Buang caj'), () => { ed.charges.splice(i, 1); papar(); }))), pautan(tr('Tambah caj'), () => { ed.charges.push({ label: '', amount: '' }); papar(); }))),
    el('details', {}, el('summary', {}, tr('Nota dalam invoice')), el('div', { kelas: 'i-lipat' }, medan(tr('Ucapan terima kasih'), ed, 'thanks', { baris: 2, tukar: segar }), medan(tr('Nota bayaran'), ed, 'notes', { baris: 3, tukar: segar }))),
    pilihan(tr('Status bayaran'), 'istatus', [['unpaid', STATUS.unpaid], ['paid', STATUS.paid]], ed.status, (v) => { ed.status = v; }));
  const simpanlah = async () => {
    const v = bina(); v.items = v.items.filter((i) => i.desc || i.qty * i.rate); const r = semak(v);
    if (r) { salah.textContent = r; salah.hidden = false; return; }
    Object.assign(v, { id: ed.id || idBaharu('inv'), createdAt: ed.createdAt || Date.now(), updatedAt: Date.now() });
    try { await simpan('invois', invois, v); } catch (e) { console.warn(e); salah.textContent = gagalSimpan(); salah.hidden = false; return; }
    ed = null; lihatId = v.id; pergi('lihat');
  };
  const tab = pilihan(tr('Paparan'), 'itab', [['borang', tr('Butiran')], ['kertas', tr('Pratonton')]], 'borang', (v) => { bekas.dataset.tab = v; }); tab.classList.add('i-tab');
  const bekas = el('div', { kelas: 'i-edit', 'data-tab': 'borang' }, tab, borang, pratonton);
  segar();
  return [bekas, el('div', { kelas: 'huraian-bawah' }, salah, el('div', { kelas: 'i-jumlah' }, el('span', {}, tr('Jumlah'), jumlah), pautan(tr('Batal'), () => { const id = ed.id; ed = null; if (id) { lihatId = id; pergi('lihat'); } else pergi(); }), butang(tr('Simpan'), simpanlah)))];
}

/* ---------- Satu invoice ---------- */
const namaPdf = (v) => `${String(v.number || 'invoice').replace(/[^\w-]+/g, '-')}.pdf`;
function paparLihat() {
  const v = invois.get(lihatId); if (!v) { pergi(); return []; }
  const s = status(v), kongsi = butang(tr('Kongsi'), null, 'btn dua kongsi');
  pasangKongsi(kongsi, async () => [{ blob: kePdf(v), nama: namaPdf(v) }]);
  const bayar = async () => { const b = { ...v, status: s === 'paid' ? 'unpaid' : 'paid', paidOn: s === 'paid' ? null : hariIni(), updatedAt: Date.now() }; try { await simpan('invois', invois, b); } catch (e) { console.warn(e); nota = gagalSimpan(); } papar(); };
  return [el('div', { kelas: 'i-badan' },
    el('div', { kelas: 'baris' }, el('p', { kelas: 'besar' }, v.number), el('span', { kelas: 'kanan' }, lencana(v))),
    el('p', { kelas: 'malap' }, s === 'paid' && v.paidOn ? tr('Dibayar pada {0}', tarikh(v.paidOn)) : tr('Bayar sebelum {0}', tarikh(v.due))),
    el('div', { kelas: 's-pautan' }, pautan(s === 'paid' ? tr('Tandakan belum dibayar') : tr('Tandakan dibayar'), bayar), pautan(tr('Edit'), () => { ed = dari(v); pergi('edit'); }), pautan(tr('Salin jadi invoice baharu'), () => { ed = dari(v, true); pergi('edit'); }), duaKali(tr('Padam'), tr('Tekan lagi untuk padam'), async () => { await buangRekod('invois', v.id); invois.delete(v.id); pergi(); })),
    el('div', { kelas: 'i-pratonton' }, keSvg(v))),
  bawah(kongsi, butang(tr('Muat turun PDF'), () => muatTurun(kePdf(v), namaPdf(v))))];
}

/* ---------- Pelanggan ---------- */
function paparPelanggan() {
  if (editPelanggan) {
    const { id, balik } = editPelanggan, d = editPelanggan.data, salah = el('p', { kelas: 'salah', role: 'alert', hidden: true });
    const tutup = () => { editPelanggan = null; pergi(balik || 'pelanggan'); };
    return [el('div', { kelas: 'i-badan' }, el('p', { kelas: 'besar' }, id ? tr('Edit pelanggan') : tr('Pelanggan baharu')), medan(tr('Nama syarikat atau pelanggan'), d, 'company'), medan(tr('No. pendaftaran'), d, 'regNo'), medan(tr('Telefon'), d, 'phone', { jenis: 'tel' }), medan(tr('Emel'), d, 'email', { jenis: 'email' }), medan(tr('Alamat'), d, 'address', { baris: 4 }), salah,
      id ? duaKali(tr('Padam pelanggan'), tr('Tekan lagi untuk padam'), async () => { await buangRekod('pelanggan', id); pelanggan.delete(id); tutup(); }) : null),
    bawah(butang(tr('Batal'), tutup, 'btn dua kongsi'), butang(tr('Simpan pelanggan'), async () => {
      if (!d.company?.trim()) { salah.textContent = tr('Isi nama pelanggan.'); salah.hidden = false; return; }
      const r = { ...d, company: d.company.trim(), id: id || idBaharu('c'), createdAt: d.createdAt || Date.now(), updatedAt: Date.now() };
      try { await simpan('pelanggan', pelanggan, r); } catch (e) { console.warn(e); salah.textContent = gagalSimpan(); salah.hidden = false; return; }
      if (balik === 'edit' && ed) ed.clientId = r.id; tutup();
    }))];
  }
  const p = senaraiPelanggan();
  return [el('div', { kelas: 'i-badan' }, p.length ? el('div', { kelas: 'i-senarai' }, p.map((c) => { const s = [...invois.values()].filter((v) => v.clientId === c.id); return el('button', { type: 'button', onclick: () => { editPelanggan = { id: c.id, data: { ...c } }; papar(); } }, el('span', {}, el('b', {}, c.company), el('small', {}, [c.phone, c.email].filter(Boolean).join(', '))), el('span', {}, el('b', {}, wang(s.reduce((a, v) => a + (v.total || 0), 0))), el('small', {}, tr('{0} invoice', s.length)))); })) : el('p', { kelas: 'malap' }, tr('Belum ada pelanggan.'))),
    bawah(butang(tr('Tambah pelanggan'), () => { editPelanggan = { data: {} }; papar(); }))];
}

/* ---------- Maklumat saya ---------- */
function paparTetapan() {
  const d = { ...tetapan }, m = (k, l, o) => medan(l, d, k, o);
  return [el('div', { kelas: 'i-badan' }, el('p', { kelas: 'malap' }, tr('Disimpan dalam telefon ini sahaja, dan digunakan dalam setiap invoice baharu.')),
    el('h2', {}, tr('Maklumat saya')), m('name', tr('Nama perniagaan')), m('phone', tr('Telefon'), { jenis: 'tel' }), m('email', tr('Emel'), { jenis: 'email' }), m('address', tr('Alamat (jika perlu)'), { baris: 2 }),
    el('h2', {}, tr('Bank')), m('bankName', tr('Nama bank')), m('holder', tr('Nama pemegang akaun')), m('accountNo', tr('No. akaun'), { inputmode: 'numeric' }), m('method', tr('Cara bayaran')),
    el('h2', {}, tr('Default invoice')), m('svcDesc', tr('Servis biasa'), { baris: 2 }), el('div', { kelas: 'i-dua' }, m('svcQty', tr('Kuantiti'), { inputmode: 'decimal' }), m('svcRate', tr('Harga (RM)'), { inputmode: 'decimal' })), el('div', { kelas: 'i-dua' }, m('prefix', tr('Awalan nombor'), { autocapitalize: 'characters', maxlength: 8 }), m('termDays', tr('Tempoh bayaran (hari)'), { inputmode: 'numeric' })), m('thanks', tr('Ucapan terima kasih'), { baris: 2 }), m('notes', tr('Nota bayaran'), { baris: 3 }),
    el('h2', {}, tr('Sandaran')), el('p', { kelas: 'malap' }, tr('Rekod hilang kalau data pelayar dipadam. Simpan sandaran sekali-sekala.')), el('div', { kelas: 'i-dua' }, butang(tr('Simpan sandaran'), eksport, 'btn dua'), butangImport(tr('Import sandaran'), 'btn dua'))),
  bawah(butang(tr('Simpan maklumat'), () => {
    if (!d.name.trim()) { nota = tr('Isi nama perniagaan.'); papar(); return; }
    tetapan = { ...d, prefix: d.prefix.toUpperCase().replace(/[^A-Z0-9]/g, '') || 'INV', termDays: Math.max(0, parseInt(d.termDays, 10) || 0), svcQty: parseFloat(d.svcQty) || 1 };
    nota = simpanTetapan() ? tr('Maklumat disimpan.') : gagalSimpan(); pergi();
  }))];
}
function simpanTetapan() { try { localStorage.setItem(TETAPAN, JSON.stringify(tetapan)); return true; } catch { return false; } }
function eksport() { muatTurun(new Blob([JSON.stringify({ app: 'setempat-invois', version: 1, exportedAt: new Date().toISOString(), settings: tetapan, clients: senaraiPelanggan(), invoices: senarai() }, null, 2)], { type: 'application/json' }), `invois-sandaran-${hariIni()}.json`); }
function butangImport(t, kelas) { return el('label', { kelas }, t, el('input', { type: 'file', accept: '.json,application/json', onchange: (e) => { const f = e.target.files[0]; e.target.value = ''; if (f) importFail(f); } })); }
const teksSahaja = (o, kunci) => Object.fromEntries(kunci.map((k) => [k, typeof o?.[k] === 'number' ? o[k] : String(o?.[k] ?? '').slice(0, 2000)]));
/** Terima hanya medan yang dikenali, supaya fail yang rosak tak merosakkan rekod. */
function kemasInvois(v) {
  const tarikhSah = (t) => (/^\d{4}-\d\d-\d\d$/.test(t) ? t : hariIni()), P = ['company', 'regNo', 'email', 'phone', 'address'], a = (x) => (Array.isArray(x) ? x.slice(0, 200) : []);
  const r = { id: String(v.id), number: String(v.number || '').slice(0, 60), date: tarikhSah(v.date), due: tarikhSah(v.due), clientId: v.clientId ? String(v.clientId) : null, client: teksSahaja(v.client, P), from: teksSahaja(v.from, ['name', 'phone', 'email', 'address']), bank: teksSahaja(v.bank, ['bankName', 'holder', 'accountNo', 'method']), items: a(v.items).map((i) => ({ desc: String(i?.desc || ''), qty: Number(i?.qty) || 0, rate: Number(i?.rate) || 0 })), discount: { type: v.discount?.type === 'percent' ? 'percent' : 'amount', value: Number(v.discount?.value) || 0 }, charges: a(v.charges).map((c) => ({ label: String(c?.label || ''), amount: Number(c?.amount) || 0 })), notes: String(v.notes || ''), thanks: String(v.thanks || ''), status: v.status === 'paid' ? 'paid' : 'unpaid', paidOn: v.status === 'paid' && v.paidOn ? tarikhSah(v.paidOn) : null, createdAt: Number(v.createdAt) || Date.now(), updatedAt: Number(v.updatedAt) || Date.now() };
  r.total = kira(r).jumlah; return r;
}
async function importFail(f) {
  let d; try { d = JSON.parse(await f.text()); } catch { d = null; }
  if (!Array.isArray(d?.clients) || !Array.isArray(d?.invoices)) { nota = tr('Fail ini bukan sandaran invoice.'); papar(); return; }
  try {
    for (const c of d.clients) if (c?.id && c.company) await simpan('pelanggan', pelanggan, { ...teksSahaja(c, ['company', 'regNo', 'email', 'phone', 'address']), id: String(c.id), createdAt: Number(c.createdAt) || Date.now() });
    for (const v of d.invoices) if (v?.id) { const r = kemasInvois(v); await simpan('invois', invois, r); }
    // Fail dari app lama membawa tempoh lama (14 hari), jadi tempoh Setempat dikekalkan
    if (d.settings) { const lama = d.app !== 'setempat-invois' ? { termDays: tetapan.termDays } : {}; tetapan = { ...ASAL, ...teksSahaja({ ...ASAL, ...d.settings, ...lama }, Object.keys(ASAL)) }; simpanTetapan(); }
    nota = tr('Import siap: {0} pelanggan, {1} invoice.', d.clients.length, d.invoices.length);
  } catch (e) { console.warn(e); nota = gagalSimpan(); }
  pergi();
}

/* ---------- Paparan ---------- */
const PAPARAN = { '': paparSenarai, edit: paparEdit, lihat: paparLihat, pelanggan: paparPelanggan, tetapan: paparTetapan };
let kini = null;
function papar() {
  const p = location.hash.split('/')[1] || '', k = Object.hasOwn(PAPARAN, p) ? p : '';
  if (k !== 'pelanggan') editPelanggan = null;
  seksyen.dataset.keadaan = ed || editPelanggan || k === 'tetapan' ? 'edit' : 'mula'; // app tak dimuat semula sendiri semasa borang sedang diisi
  const n = nota; nota = '';
  isi.replaceChildren(...(n ? [el('p', { kelas: 'i-nota', role: 'status' }, n)] : []), ...PAPARAN[k]());
  isi.querySelectorAll('textarea').forEach(besar); for (const x of isi.querySelectorAll('details')) x.addEventListener('toggle', () => x.querySelectorAll('textarea').forEach(besar));
  if (kini !== k || n) scrollTo(0, 0); kini = k;
}
export async function modInvois(buka) {
  if (!buka) { kini = null; return; }
  try { await (dimuat ||= muat()); } catch (e) { console.warn(e); dimuat = null; nota = tr('Rekod tak dapat dibuka. Pelayar mungkin menyekat simpanan dalam mod Incognito.'); }
  if (/^#invois(\/|$)/.test(location.hash)) papar();
}
