// Description YouTube: susun maklumat video menjadi teks sedia tampal.
import { t as tr } from './bahasa.js';
import { $ } from './util.js';
import { salin } from './tag.js';
import { hantarNanti } from './kongsi-data.js';

const HAD = 5000, MAKS_HASHTAG = 60;
const DRAF = 'setempat-huraian-draf', TETAP = 'setempat-huraian-tetap';
const baca = (k) => { try { return JSON.parse(localStorage.getItem(k)) || {}; } catch { return {}; } };
const tulis = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* simpanan disekat */ } };
// Pautan yang ditaip tanpa https://. YouTube hanya menjadikan pautan boleh ditekan jika alamatnya lengkap.
const TANPA_HTTPS = /(^|[\s(:|])((?:www\.(?:[a-z\d-]+\.)+[a-z]{2,}|(?:[a-z\d-]+\.)+(?:com|my|net|org|me|io|co|app|ly|gl|be|tv|gov|edu|link|shop|store|site|page|dev))(?:[/?#][^\s)]*)?)(?=$|[\s),])/gim;

/** Kemaskan teks bebas: buang ruang di hujung dan lengkapkan pautan. Susunan baris pengguna dikekalkan. */
export function kemasTeks(teks) {
  return bersih(teks.replace(/\r\n?/g, '\n').replace(/[ \t]+$/gm, '').replace(/\n{3,}/g, '\n\n')).replace(TANPA_HTTPS, '$1https://$2');
}

/** Koma atau # memisahkan hashtag. Ruang di dalamnya dibuang, kerana hashtag tak boleh ada ruang. */
export function kemasHashtag(teks) {
  const ada = new Set(), hasil = [];
  for (const t of teks.split(/[,#\n]+/).map((x) => x.replace(/[^\p{L}\p{M}\p{N}_]/gu, ''))) {
    if (t && !ada.has(t.toLowerCase())) { ada.add(t.toLowerCase()); hasil.push('#' + t); }
  }
  return hasil;
}

const bersih = (t) => t.replace(/</g, '‹').replace(/>/g, '›').trim(); // YouTube menolak < dan >
/** Hanya teks yang ditaip pengguna, tanpa tajuk bahagian. */
export function susun(d) {
  return [bersih(d.tajuk), kemasTeks(d.app), kemasTeks(d.video), kemasTeks(d.shopee),
    [kemasTeks(d.penutup), kemasHashtag(d.hashtag).join(' ')].filter(Boolean).join('\n'), // hashtag rapat di bawah link penutup
  ].filter(Boolean).join('\n\n');
}

/* ---------- Borang ---------- */
const KOTAK = ['app', 'video', 'shopee', 'penutup'], TETAP_KOTAK = ['shopee', 'penutup'];
/** Versi lama menyimpan nama dan pautan berasingan. Tukar kepada teks dengan susunan yang sama. */
function keTeks(k, s) {
  if (typeof s === 'string') return s;
  if (!Array.isArray(s)) return '';
  return s.filter((b) => b?.nama?.trim() || b?.pautan?.trim()).map((b, i) => `${k === 'shopee' ? `${i + 1}. ` : ''}${[b.nama?.trim(), b.pautan?.trim()].filter(Boolean).join(k === 'video' ? '\n' : ': ')}`).join('\n');
}
const draf = baca(DRAF), simpanan = baca(TETAP);
const data = { tajuk: draf.tajuk || '', hashtag: draf.hashtag || '' };
if (!/[,#]/.test(data.hashtag)) data.hashtag = data.hashtag.trim().split(/\s+/).join(','); // draf lama dipisahkan dengan ruang
data.hashtag = kemasHashtag(data.hashtag).join(' ');
for (const k of KOTAK) data[k] = keTeks(k, (TETAP_KOTAK.includes(k) ? simpanan : draf)[k]);

let masa, sedia = false; // sedia: pengguna sudah boleh menaip
function segar() {
  const dulu = JSON.stringify(baca(DRAF)); tulis(DRAF, { tajuk: data.tajuk, hashtag: data.hashtag, app: data.app, video: data.video }); if (sedia && JSON.stringify(baca(DRAF)) !== dulu) hantarNanti();
  tulis(TETAP, { shopee: data.shopee, penutup: data.penutup });
  for (const k of TETAP_KOTAK) { const n = (kemasTeks(data[k]).match(/https?:\/\//gi) || []).length; $(`p-kira-${k}`).textContent = data[k].trim() ? tr('{0} link, default', n) : tr('Belum ditetapkan'); }
  const teks = susun(data), h = kemasHashtag(data.hashtag).length, lebih = teks.length > HAD;
  $('p-hasil').textContent = teks || tr('Description akan tersusun di sini bila awak mula mengisi.');
  $('p-hasil').classList.toggle('malap', !teks);
  $('p-kira').textContent = tr('{0} daripada {1} aksara', teks.length, HAD);
  $('p-amaran').textContent = lebih ? tr('Terlalu panjang. Kurangkan {0} aksara.', teks.length - HAD) : h > MAKS_HASHTAG ? tr('{0} hashtag terlalu banyak. YouTube abaikan semuanya jika melebihi {1}.', h, MAKS_HASHTAG) : '';
  $('p-salin').disabled = !teks || lebih;
  clearTimeout(masa); $('p-salin').textContent = tr('Salin description');
}

function besarkan(e) { e.style.height = 'auto'; if (e.scrollHeight) e.style.height = e.scrollHeight + 4 + 'px'; } // kotak memanjang ikut teks
function paparSemua() {
  for (const k of ['tajuk', 'hashtag', ...KOTAK]) $(`p-${k}`).value = data[k];
  segar(); KOTAK.forEach((k) => besarkan($(`p-${k}`)));
}
for (const k of KOTAK) $(`p-${k}`).oninput = (e) => { data[k] = e.target.value; besarkan(e.target); segar(); };
for (const k of TETAP_KOTAK) $(`p-kotak-${k}`).ontoggle = () => besarkan($(`p-${k}`));
new ResizeObserver(() => KOTAK.forEach((k) => besarkan($(`p-${k}`)))).observe($('p-tajuk')); // skrin baru dibuka atau telefon diputar
$('p-tajuk').oninput = (e) => { data.tajuk = e.target.value; segar(); };
// Hashtag: # pertama keluar bila kotak disentuh, dan setiap koma menjadi # baharu.
const tukarKoma = (t) => t.replace(/[\s,#]*,[\s,#]*/g, ' #').replace(/#\s+/g, '#').replace(/^\s+/, '');
$('p-hashtag').onfocus = (e) => { if (!e.target.value.trim()) { e.target.value = '#'; e.target.setSelectionRange(1, 1); } };
$('p-hashtag').oninput = (e) => {
  const k = e.target;
  if (k.value.includes(',') || /#\s/.test(k.value)) {
    const n = k.selectionStart, kiri = tukarKoma(k.value.slice(0, n)), kanan = k.value.slice(n);
    k.value = kiri + (/^\s*#/.test(kanan) ? ' ' : '') + tukarKoma(kanan); k.setSelectionRange(kiri.length, kiri.length);
  }
  data.hashtag = k.value; segar();
};
$('p-hashtag').onblur = (e) => { e.target.value = data.hashtag = kemasHashtag(e.target.value).join(' '); segar(); };
$('p-lihat').onclick = () => $('p-kotak').scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
$('p-salin').onclick = async () => {
  const ok = await salin(susun(data));
  $('p-salin').textContent = ok ? tr('Disalin') : tr('Tak dapat disalin');
  if (!ok) $('p-amaran').textContent = tr('Pelayar tak benarkan salin. Tekan lama pada teks untuk menyalinnya.');
  masa = setTimeout(() => { $('p-salin').textContent = tr('Salin description'); }, 2500);
};
$('p-borang').onsubmit = (e) => e.preventDefault();
let lama;
$('p-baharu').onclick = () => {
  if (lama) { Object.assign(data, lama); lama = undefined; $('p-baharu').textContent = tr('Video baharu'); } else {
    lama = { tajuk: data.tajuk, hashtag: data.hashtag, app: data.app, video: data.video };
    Object.assign(data, { tajuk: '', hashtag: '', app: '', video: '' });
    $('p-baharu').textContent = tr('Undur');
    setTimeout(() => { lama = undefined; $('p-baharu').textContent = tr('Video baharu'); }, 8000);
  }
  paparSemua(); scrollTo(0, 0);
};
for (const k of TETAP_KOTAK) $(`p-kotak-${k}`).open = !data[k].trim();
paparSemua(); sedia = true;
