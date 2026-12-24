// Idea dari komen: cari soalan dalam komen terkini di saluran sendiri. Komen dibaca terus dari YouTube dan disaring dalam telefon; tiada AI dan tiada pelayan lain.
import { bahasa, t as tr } from './bahasa.js';
import { $, bukaBorang, RalatPengguna } from './util.js';
import { masukSisi, susunLembut } from './gerakan.js';
import { siapUntuk } from './balas.js';
import { salin } from './tag.js';
import { bukaYouTube, dataKomen, dataVideo, kunciYouTube } from './youtube.js';

// DATA (device ini sahaja): { t, bil, s: [{ id, v, tajuk, teks, masa, suka, balas, ramai: [id lain yang tanya perkara sama] }] }. SELESAI (diselaraskan): id komen -> { j: 'idea' | 'buang', m }.
const DATA = 'setempat-komen', SELESAI = 'setempat-komen-selesai', JAWAPAN = 'setempat-jawapan', TREND = 'setempat-trend', SEHARI = 20 * 36e5, LUPUT = 400 * 864e5, dialog = $('ko-dialog');
const objek = (k) => { try { const d = JSON.parse(localStorage.getItem(k)); return d && typeof d === 'object' && !Array.isArray(d) ? d : {}; } catch { return {}; } };
const buat = (n, sifat = {}, ...anak) => { const e = Object.assign(document.createElement(n), sifat); e.append(...anak.filter((x) => x || x === 0)); return e; };

/* ---------- Kenal pasti soalan ---------- */
// Ejaan singkat yang biasa dalam komen Melayu
const SINGKAT = { mcm: 'macam', mcmana: 'macam mana', mcmne: 'macam mana', mcmna: 'macam mana', cmne: 'macam mana', cmna: 'macam mana', camne: 'macam mana', camana: 'macam mana', camna: 'macam mana', cemana: 'macam mana', cane: 'macam mana', macamana: 'macam mana', mne: 'mana', mn: 'mana', knp: 'kenapa', nape: 'kenapa', npe: 'kenapa', kenape: 'kenapa', brp: 'berapa', brape: 'berapa', berape: 'berapa', bape: 'berapa', bole: 'boleh', blh: 'boleh', bleh: 'boleh', leh: 'boleh', xleh: 'tak boleh', xboleh: 'tak boleh', xblh: 'tak boleh', takleh: 'tak boleh', xdpt: 'tak dapat', xdapat: 'tak dapat', tkdpt: 'tak dapat', dpt: 'dapat', x: 'tak', tk: 'tak', xde: 'tiada', xda: 'tiada', takde: 'tiada', takda: 'tiada', ape: 'apa', ap: 'apa', nk: 'nak', utk: 'untuk', dgn: 'dengan', yg: 'yang', dh: 'dah', tp: 'tapi', klu: 'kalau', klau: 'kalau', kalo: 'kalau', sy: 'saya', sye: 'saya', sya: 'saya', duwit: 'duit', dkt: 'dekat', kt: 'dekat', kat: 'dekat', bilo: 'bila', ckp: 'cakap', akaun: 'akaun', acc: 'akaun', account: 'akaun', apk: 'app', apps: 'app', aplikasi: 'app', withdraw: 'keluarkan', wd: 'keluarkan', register: 'daftar', tlg: 'tolong', plz: 'tolong', pls: 'tolong' };
export const kemasTeks = (t) => t.toLowerCase().replace(/https?:\/\/\S+/g, ' ').replace(/[^\p{L}\p{N}?\s]/gu, ' ').replace(/\?/g, ' ? ').split(/\s+/).filter(Boolean).map((k) => SINGKAT[k] || k).join(' ');
const TANYA = /\b(macam mana|bagaimana|kenapa|mengapa|berapa|apa beza|apa maksud|apa itu|boleh ke|boleh tak|boleh guna|ada tak|ada ke|betul ke|kena ke|perlu ke|selamat ke|dekat mana|mana nak|mana satu|bila nak|bila boleh|how|why|what|where|when|which|can i|can you|is it|does it|do i)\b/, MASALAH = /\b(tak boleh|tak dapat|tak keluar|tak masuk|tak jumpa|tersangkut|gagal|error|ditolak|kena reject|pending)\b/, MINTA = /\b(buat video|buatkan video|next video|video pasal|video tentang|tutorial|request|minta cara|nak cara|ajar|tolong)\b/;
/** 'tanya', 'masalah', 'minta' atau ''. Ucapan terima kasih, komen terlalu pendek dan iklan diabaikan. */
export function jenisKomen(teks) {
  const t = kemasTeks(teks), n = t.split(' ').filter((k) => k !== '?').length; if (n < 3 || teks.length > 600 || /(wa\.me|t\.me|whatsapp|telegram)\S*/i.test(teks) || /\b(slot|jackpot|free credit)\b/.test(t)) return '';
  if (TANYA.test(t) || (/\?/.test(t) && n >= 3)) return 'tanya'; if (MASALAH.test(t)) return 'masalah'; return MINTA.test(t) ? 'minta' : '';
}
const UMUM = new Set('? saya awak bro sis tuan puan encik bang abang kak admin min assalamualaikum salam hai hi hello nak dah tak ke ni tu itu ini yang dan di dekat untuk dengan kalau tapi ada boleh macam mana kenapa apa berapa bila je lah la pun lagi sebab jadi guna cara video terima kasih tq thanks thank you the a is it to i my in of and how why what can do does for on tolong bagaimana mengapa sangat sekali juga akan buat sini situ dari daripada pada'.split(' '));
const penting = (t) => new Set(kemasTeks(t).split(' ').filter((k) => k.length > 1 && !UMUM.has(k)));
/** Soalan yang sama dikumpul menjadi satu: perkataan pentingnya hampir sama, atau video yang sama dengan sekurang-kurangnya dua perkataan penting yang sama. */
export function kumpul(soalan) {
  const h = []; for (const x of soalan) {
    const p = penting(x.teks), sama = p.size && h.find((y) => { const n = [...p].filter((k) => y.p.has(k)).length, j = n / (p.size + y.p.size - n); return j >= 0.6 || (y.x.v === x.v && n >= 2 && j >= 0.4); });
    if (sama) sama.x.ramai.push(x.id); else h.push({ p, x: { ...x, ramai: [] } });
  } return h.map((y) => y.x);
}
const ISTILAH = new Set(['keluarkan', 'daftar', 'akaun', 'app', 'cakap']); // perkataan ini kekal seperti yang ditulis penonton
/** Tajuk idea daripada soalan: baris pertama yang bermakna, tanpa salam dan emoji. */
export function tajukIdea(teks) {
  let t = teks.replace(/[\p{Extended_Pictographic}\u200d\ufe0f]/gu, '').replace(/\s+/g, ' ').trim().replace(/^((assalamualaikum|salam|hai|hi|hello|bro|sis|tuan|puan|bang|abang|kak|min|admin)\b[\s,.!]*)+/i, ''); const tanya = t.match(/[^.!?]*\?/)?.[0]?.trim(); if (tanya && tanya.split(' ').length >= 3) t = tanya;
  t = t.replace(/[\p{L}]+/gu, (k) => { const b = SINGKAT[k.toLowerCase()]; return b && !ISTILAH.has(b) ? b : k; }).replace(/[\s,]+(bro|sis|bang|abang|kak|min|admin|tuan|puan|pls|plz|please)(?=\s*[?.!]*$)/i, ''); if (t.length > 90) t = `${t.slice(0, 90).replace(/\s+\S*$/, '')}…`; return t.charAt(0).toUpperCase() + t.slice(1);
}

/** Jawapan lama untuk soalan yang serupa, yang paling serupa dahulu. pasangan: [{ s: soalan, j: jawapan }] */
export function jawapanSerupa(teks, pasangan, had = 3) {
  const p = penting(teks), ada = new Set(); if (!p.size) return [];
  return pasangan.map((x) => { const q = penting(x.s), n = [...p].filter((k) => q.has(k)).length; return { j: x.j, n, skor: n / (p.size + q.size - n || 1) }; }).filter((x) => (x.n >= 2 && x.skor >= 0.2) || x.skor >= 0.5).sort((a, b) => b.skor - a.skor).filter((x) => !ada.has(x.j) && ada.add(x.j)).slice(0, had).map((x) => x.j);
}
// JAWAPAN (diselaraskan): id komen -> { s, j, m }, jawapan yang disalin dari app. Jawapan lama di YouTube disimpan di device sahaja (DATA.j).
const pasangan = () => [...Object.values(objek(JAWAPAN)).filter((x) => x.j).sort((a, b) => b.m - a.m), ...(objek(DATA).j || [])];
function ingatJawapan(x, j) { const d = objek(JAWAPAN); d[x.id] = { s: x.teks.slice(0, 300), j: j.slice(0, 1000), m: Date.now() }; for (const [k] of Object.entries(d).sort((a, b) => b[1].m - a[1].m).slice(200)) delete d[k]; try { localStorage.setItem(JAWAPAN, JSON.stringify(d)); } catch { /* ruang penuh: jawapan tetap disalin */ } dispatchEvent(new Event('setempat-ubah')); }

/* ---------- Ambil ---------- */
let sedang = false, ralat = '', susun = 'baharu', rancang = () => {};
const videoSaya = () => Object.entries(objek(TREND)).filter(([k, x]) => k.startsWith('yt:') && !x.padam).sort((a, b) => (b[1].tarikh || '').localeCompare(a[1].tarikh || ''));
const senarai = () => { const d = objek(DATA), s = objek(SELESAI); return (Array.isArray(d.s) ? d.s : []).filter((x) => !s[x.id]); };
async function ambil(paksa) {
  const v = videoSaya(); if (sedang || !kunciYouTube() || !v.length || (!paksa && Date.now() - (objek(DATA).t || 0) < SEHARI)) return; if (!navigator.onLine) { if (paksa) { ralat = tr('Tiada internet. Cuba lagi nanti.'); papar(); } return; }
  sedang = true; ralat = ''; papar();
  try {
    const m = await dataVideo(v.slice(0, 50).map(([k]) => k.slice(3))), kira = new Map(); for (const x of m.values()) if (x.idSaluran) kira.set(x.idSaluran, (kira.get(x.idSaluran) || 0) + 1); // saluran sendiri: yang paling banyak dalam Trend
    const milik = [...kira].sort((a, b) => b[1] - a[1]).filter(([, n], i, a) => n >= a[0][1] * 0.25).slice(0, 2).map(([k]) => k); if (!milik.length) throw new RalatPengguna(tr('Saluran awak tak dapat dikenal pasti.'), tr('Tambah link video awak dalam Trend dahulu.'));
    const komen = (await Promise.all(milik.map((k) => dataKomen(k, 400)))).flat(), semua = objek(TREND), soalan = komen.filter((x) => !milik.includes(x.oleh)).map((x) => ({ ...x, jenis: jenisKomen(x.teks) })).filter((x) => x.jenis).sort((a, b) => b.masa - a.masa);
    const s = kumpul(soalan).slice(0, 150), tiada = [...new Set(s.map((x) => x.v))].filter((k) => !semua[`yt:${k}`]?.tajuk && !m.has(k)), lain = tiada.length ? await dataVideo(tiada) : new Map();
    for (const x of s) { x.tajuk = semua[`yt:${x.v}`]?.tajuk || m.get(x.v)?.tajuk || lain.get(x.v)?.tajuk || ''; delete x.oleh; }
    const j = komen.filter((x) => x.jawab && !milik.includes(x.oleh) && x.jawab.split(/\s+/).length >= 3 && jenisKomen(x.teks)).slice(0, 150).map((x) => ({ s: x.teks.slice(0, 300), j: x.jawab.replace(/^@\S+\s+/, '').slice(0, 600) })); for (const x of s) { x.dibalas = x.jawab ? 1 : 0; delete x.jawab; }
    localStorage.setItem(DATA, JSON.stringify({ t: Date.now(), bil: komen.length, s, j }));
  } catch (e) { if (!(e instanceof RalatPengguna)) console.warn('komen', e); ralat = e instanceof RalatPengguna ? `${e.message} ${e.cara || ''}`.trim() : tr('Tak menjadi. Cuba lagi.'); }
  sedang = false; papar();
}
function tanda(x, j) { const d = objek(SELESAI), kini = Date.now(); for (const id of [x.id, ...x.ramai]) d[id] = { j, m: kini }; for (const [k, y] of Object.entries(d)) if (kini - y.m > LUPUT) delete d[k]; try { localStorage.setItem(SELESAI, JSON.stringify(d)); } catch { /* ruang penuh: soalan ini keluar lagi nanti */ } dispatchEvent(new Event('setempat-ubah')); }

/* ---------- Paparan ---------- */
const lepas = (t) => { const n = Math.floor((Date.now() - t) / 864e5); return n < 1 ? tr('hari ini') : n === 1 ? tr('semalam') : n < 60 ? tr('{0} hari lepas', n) : tr('{0} bulan lepas', Math.round(n / 30)); };
let dibalas = null; // id komen yang ruang balasnya sedang dibuka
function ruangBalas(x) {
  const dulu = jawapanSerupa(x.teks, pasangan()), c = [...new Set([...dulu, ...siapUntuk(x.teks, x.tajuk)])], kotak = buat('textarea', { rows: 3, maxLength: 2000, value: c[0] || '', placeholder: tr('Tulis jawapan. App ingat untuk soalan serupa nanti.'), ariaLabel: tr('Jawapan') }), b = buat('button', { type: 'button', className: 'btn', disabled: !c.length }, tr('Salin dan buka komen'));
  kotak.oninput = () => { b.disabled = !kotak.value.trim(); for (const y of cip) y.ariaPressed = String(y.teks === kotak.value); };
  const cip = c.length > 1 ? c.map((j, i) => Object.assign(buat('button', { type: 'button', ariaPressed: String(!i), onclick: () => { kotak.value = j; kotak.oninput(); } }, tr('Jawapan {0}', i + 1)), { teks: j })) : [];
  b.onclick = async () => { const j = kotak.value.trim(), buka = pautan(x); if (!j) return; if (!await salin(j)) { b.textContent = tr('Tak dapat disalin'); return; } ingatJawapan(x, j); dibalas = null; window.open(buka, '_blank', 'noopener'); papar(); };
  return buat('div', { className: 'ko-balas' }, c.length > 0 && buat('small', {}, dulu.length ? tr('Daripada jawapan awak sebelum ini') : tr('Daripada Balas Komen')), cip.length > 0 && buat('span', { className: 'ko-cip' }, ...cip), kotak, b);
}
const pautan = (x) => `https://www.youtube.com/watch?v=${encodeURIComponent(x.v)}&lc=${encodeURIComponent(x.id)}`;
function kad(x) {
  const sudah = x.dibalas || objek(JAWAPAN)[x.id], buka = dibalas === x.id, li = buat('li', {}, buat('a', { href: pautan(x), target: '_blank', rel: 'noopener noreferrer' }, buat('b', {}, x.teks.length > 220 ? `${x.teks.slice(0, 220)}…` : x.teks), buat('small', {}, x.ramai.length > 0 && buat('em', {}, `${tr('{0} orang tanya', x.ramai.length + 1)}, `), [lepas(x.masa), x.tajuk].filter(Boolean).join(', '))),
    buat('div', {}, buat('button', { type: 'button', className: 'pautan', onclick: () => { dialog.close(); rancang({ tajuk: tajukIdea(x.teks), nota: `${tr('Soalan penonton')}: "${x.teks.slice(0, 400)}"${x.tajuk ? `\n${tr('Pada video')}: ${x.tajuk}` : ''}` }, () => { tanda(x, 'idea'); papar(); }); } }, tr('Jadikan idea')),
      buat('button', { type: 'button', className: 'pautan', ariaExpanded: String(buka), onclick: () => { dibalas = buka ? null : x.id; papar(); if (!buka) { const k = $('ko-senarai').querySelector('textarea'); if (k && !k.value) k.focus(); } } }, sudah ? tr('Balas lagi') : tr('Balas')), buat('span'),
      buat('button', { type: 'button', className: 'ko-buang', ariaLabel: tr('Abaikan soalan ini'), innerHTML: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6L18 18M18 6L6 18"/></svg>', onclick: () => { tanda(x, 'buang'); papar(); } })), buka && ruangBalas(x));
  li.dataset.id = x.id; return li;
}
let pernah = false;
function papar() {
  const s = senarai(), d = objek(DATA), b = $('ko-buka'), ada = !!kunciYouTube() && videoSaya().length > 0; $('ko-bil').hidden = !s.length; $('ko-bil').textContent = s.length > 99 ? '99+' : s.length || ''; b.ariaLabel = s.length ? tr('Idea dari komen, {0} soalan', s.length) : tr('Idea dari komen');
  if (!dialog.open) return; const w = new Date(d.t || 0);
  $('ko-nota').textContent = !ada || !d.t ? tr('App cari soalan dalam komen di saluran awak, supaya awak tahu video apa yang penonton nak.') : tr('{0} soalan daripada {1} komen terkini.', s.length, d.bil || 0);
  $('ko-salah').textContent = ralat; $('ko-salah').hidden = !ralat; $('ko-sambung').hidden = !!kunciYouTube(); $('ko-susun').hidden = s.length < 2; $('ko-bawah').hidden = !ada; $('ko-segar').classList.toggle('pusing', sedang); $('ko-segar').disabled = sedang; $('ko-masa').textContent = sedang ? tr('Membaca komen') : d.t ? tr('Disemak {0}', `${w.toDateString() === new Date().toDateString() ? '' : `${w.toLocaleDateString(bahasa === 'en' ? 'en-GB' : 'ms-MY', { day: 'numeric', month: 'short' })}, `}${String(w.getHours()).padStart(2, '0')}:${String(w.getMinutes()).padStart(2, '0')}`) : '';
  const isi = susun === 'ramai' ? [...s].sort((x, y) => y.ramai.length - x.ramai.length || y.suka - x.suka || y.masa - x.masa) : s, e = $('ko-senarai');
  const letak = () => e.replaceChildren(...(sedang && !s.length ? [1, 2, 3].map(() => buat('li', { className: 'ko-rangka' }, buat('span', { className: 'kilau' }), buat('span', { className: 'kilau' }))) : isi.slice(0, 60).map(kad)), ...(!sedang && !s.length && d.t && !ralat ? [buat('li', { className: 'ko-kosong' }, tr('Tiada soalan baharu. App semak semula esok.'))] : !sedang && !ada && kunciYouTube() ? [buat('li', { className: 'ko-kosong' }, tr('Tambah link video awak dalam Trend dahulu.'))] : []));
  if (pernah) susunLembut(e, letak); else letak(); pernah = true;
}
$('ko-buka').onclick = () => { pernah = false; dibalas = null; bukaBorang(dialog); papar(); ambil(); }; $('ko-segar').onclick = () => ambil(true); $('ko-tutup').onclick = () => dialog.close(); dialog.onclick = (e) => { if (e.target === dialog) dialog.close(); };
$('ko-sambung').onclick = () => { dialog.close(); bukaYouTube(); };
for (const r of document.querySelectorAll('[name=kosusun]')) r.onchange = () => { const n = susun === 'baharu' ? 1 : -1; susun = r.value; pernah = false; papar(); masukSisi($('ko-senarai'), n); };
addEventListener('setempat-youtube', () => ambil(true)); addEventListener('setempat-jadual', papar);
/** Dipanggil bila Papan dibuka: nombor dikemas kini dan komen disemak sekali sehari. */
export function segarKomen() { papar(); ambil(); }
export const sediaKomen = (fn) => { rancang = fn; }, tutupKomen = () => { if (dialog.open) dialog.close(); };
