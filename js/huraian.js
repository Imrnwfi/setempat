// Description YouTube: susun maklumat video menjadi teks sedia tampal.
import { t as tr } from './bahasa.js';
import { $ } from './util.js';
import { salin } from './tag.js';

const HAD = 5000, MAKS_HASHTAG = 60;
const DRAF = 'setempat-huraian-draf', TETAP = 'setempat-huraian-tetap';
const baca = (k) => { try { return JSON.parse(localStorage.getItem(k)) || {}; } catch { return {}; } };
const tulis = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* simpanan disekat */ } };
const URL_DALAM = /(?:https?:\/\/|www\.)\S+/i;

/** Pulangkan pautan yang lengkap, atau null jika bukan pautan. */
export function kemasPautan(teks) {
  const t = teks.trim();
  if (!t || /\s/.test(t)) return null;
  try {
    const u = new URL(/^[a-z][a-z\d+.-]*:/i.test(t) ? t : 'https://' + t);
    return /^https?:$/.test(u.protocol) && /[^.]\.[^.]/.test(u.hostname) ? (/^https?:/i.test(t) ? t : 'https://' + t) : null;
  } catch { return null; }
}

/** Baca senarai yang ditampal: "Nama https://..." sebaris, atau nama dan pautan pada baris berasingan. */
export function bacaSenarai(teks) {
  const hasil = [];
  let nama = '';
  for (const baris of teks.split(/\r?\n/).map((b) => b.trim()).filter(Boolean)) {
    const m = baris.match(URL_DALAM);
    if (!m) { if (nama) hasil.push({ nama, pautan: '' }); nama = baris; continue; }
    const sisa = baris.replace(m[0], '').replace(/^(?:\d+[.)]|[-•*])\s+/, '').replace(/[\s:|–—-]+$/, '').trim();
    hasil.push({ nama: sisa || nama, pautan: m[0] });
    if (sisa && nama) hasil.splice(-1, 0, { nama, pautan: '' });
    nama = '';
  }
  if (nama) hasil.push({ nama, pautan: '' });
  return hasil.map((h) => ({ ...h, nama: h.nama.replace(/^(?:\d+[.)]|[-•*])\s+/, '').replace(/\s*:$/, '') }));
}

export function kemasHashtag(teks) {
  const ada = new Set(), hasil = [];
  for (const t of teks.split(/[\s,#]+/).map((x) => x.replace(/[^\p{L}\p{M}\p{N}_]/gu, ''))) {
    if (t && !ada.has(t.toLowerCase())) { ada.add(t.toLowerCase()); hasil.push('#' + t); }
  }
  return hasil;
}

const bersih = (t) => t.replace(/</g, '‹').replace(/>/g, '›').trim(); // YouTube menolak < dan >
export function susun(d) {
  const sah = (s) => s.map((b) => ({ nama: bersih(b.nama), pautan: kemasPautan(b.pautan) })).filter((b) => b.pautan);
  const senarai = (tajuk, s, f) => (s.length ? `${tajuk}\n${s.map(f).join('\n')}` : '');
  const sebaris = (b) => (b.nama ? `${b.nama}: ${b.pautan}` : b.pautan), duaBaris = (b) => (b.nama ? `${b.nama}\n${b.pautan}` : b.pautan);
  return [
    bersih(d.tajuk),
    senarai(tr('APLIKASI DAN LAMAN WEB'), sah(d.app), sebaris),
    senarai(tr('VIDEO BERKAITAN'), sah(d.video), duaBaris),
    senarai(tr('SENARAI LINK SHOPEE'), sah(d.shopee), (b, i) => `${i + 1}. ${sebaris(b)}`),
    [...sah(d.penutup).map(sebaris), kemasHashtag(d.hashtag).join(' ')].filter(Boolean).join('\n'), // hashtag rapat di bawah link penutup
  ].filter(Boolean).join('\n\n');
}

/* ---------- Borang ---------- */
const JENIS = {
  app: { nama: tr('Nama, contoh CapCut'), pautan: tr('Pautan'), satu: tr('aplikasi atau laman web') },
  video: { nama: tr('Tajuk video'), pautan: tr('Pautan video'), satu: 'video' },
  shopee: { nama: tr('Nama barang'), pautan: tr('Pautan Shopee'), satu: tr('barang'), tetap: true },
  penutup: { nama: tr('Nama, contoh Telegram'), pautan: tr('Pautan'), satu: 'link', tetap: true },
};
const draf = baca(DRAF), simpanan = baca(TETAP);
const data = { tajuk: draf.tajuk || '', hashtag: draf.hashtag || '' };
for (const k of Object.keys(JENIS)) { const s = (JENIS[k].tetap ? simpanan : draf)[k]; data[k] = Array.isArray(s) && s.length ? s : [{ nama: '', pautan: '' }]; }

const kosong = (b) => !b.nama.trim() && !b.pautan.trim();
let masa;
function segar() {
  tulis(DRAF, { tajuk: data.tajuk, hashtag: data.hashtag, app: data.app, video: data.video });
  tulis(TETAP, { shopee: data.shopee.filter((b) => !kosong(b)), penutup: data.penutup.filter((b) => !kosong(b)) });
  for (const k of ['shopee', 'penutup']) { const n = data[k].filter((b) => kemasPautan(b.pautan)).length; $(`p-kira-${k}`).textContent = n ? tr('{0} link, default', n) : tr('Belum ditetapkan'); }
  const teks = susun(data), h = kemasHashtag(data.hashtag).length, lebih = teks.length > HAD;
  $('p-hasil').textContent = teks || tr('Description akan tersusun di sini bila awak mula mengisi.');
  $('p-hasil').classList.toggle('malap', !teks);
  $('p-kira').textContent = tr('{0} daripada {1} aksara', teks.length, HAD);
  $('p-amaran').textContent = lebih ? tr('Terlalu panjang. Kurangkan {0} aksara.', teks.length - HAD) : h > MAKS_HASHTAG ? tr('{0} hashtag terlalu banyak. YouTube abaikan semuanya jika melebihi {1}.', h, MAKS_HASHTAG) : '';
  $('p-salin').disabled = !teks || lebih;
  clearTimeout(masa); $('p-salin').textContent = tr('Salin description');
}

function papar(k, fokus) {
  const j = JENIS[k];
  $(`p-${k}`).replaceChildren(...data[k].map((b, i) => {
    const div = document.createElement('div'), x = document.createElement('button'), salah = document.createElement('p');
    div.className = 'pasangan'; div.setAttribute('role', 'group'); div.setAttribute('aria-label', `${j.satu} ${i + 1}`);
    salah.className = 'salah'; salah.hidden = true;
    const medan = ['nama', 'pautan'].map((m) => {
      const e = document.createElement('input');
      Object.assign(e, { type: 'text', value: b[m], placeholder: j[m], autocomplete: 'off', maxLength: 500 });
      e.setAttribute('aria-label', j[m]);
      if (m === 'pautan') { e.inputMode = 'url'; e.autocapitalize = 'none'; e.spellcheck = false; }
      e.oninput = () => { b[m] = e.value; salah.hidden = true; segar(); };
      e.onpaste = (p) => { // tampal senarai sekali gus, atau "Nama https://..."
        const s = p.clipboardData.getData('text'), baru = bacaSenarai(s);
        if (baru.length < 2 && !(m === 'nama' && baru[0]?.pautan)) return;
        p.preventDefault();
        const asal = kosong(b) ? [] : [b];
        if (baru.length === 1) { b.nama = baru[0].nama || b.nama; b.pautan = baru[0].pautan; } else data[k].splice(i, 1, ...asal, ...baru);
        papar(k); segar();
      };
      return e;
    });
    const semak = () => {
      const p = b.pautan.trim();
      salah.textContent = p && !kemasPautan(p) ? tr('Ini bukan pautan yang lengkap.') : b.nama.trim() && !p ? tr('Pautan belum diisi, jadi baris ini tak dimasukkan.') : '';
      salah.hidden = !salah.textContent;
    };
    div.addEventListener('focusout', (e) => { if (!div.contains(e.relatedTarget)) semak(); });
    x.type = 'button'; x.className = 'buang'; x.setAttribute('aria-label', tr('Buang {0}', `${j.satu} ${i + 1}`));
    x.onclick = () => { data[k].splice(i, 1); if (!data[k].length) data[k].push({ nama: '', pautan: '' }); papar(k, Math.min(i, data[k].length - 1)); segar(); };
    div.append(...medan, x, salah);
    if (!kosong(b)) semak();
    return div;
  }));
  if (fokus !== undefined) $(`p-${k}`).children[fokus]?.querySelector('input').focus();
}

function paparSemua() {
  $('p-tajuk').value = data.tajuk; $('p-hashtag').value = data.hashtag;
  for (const k of Object.keys(JENIS)) papar(k);
  segar();
}
for (const k of Object.keys(JENIS)) $(`p-tambah-${k}`).onclick = () => { data[k].push({ nama: '', pautan: '' }); papar(k, data[k].length - 1); segar(); };
$('p-tajuk').oninput = (e) => { data.tajuk = e.target.value; segar(); };
$('p-hashtag').oninput = (e) => { data.hashtag = e.target.value; segar(); };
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
    Object.assign(data, { tajuk: '', hashtag: '', app: [{ nama: '', pautan: '' }], video: [{ nama: '', pautan: '' }] });
    $('p-baharu').textContent = tr('Undur');
    setTimeout(() => { lama = undefined; $('p-baharu').textContent = tr('Video baharu'); }, 8000);
  }
  paparSemua(); scrollTo(0, 0);
};
for (const k of ['shopee', 'penutup']) $(`p-kotak-${k}`).open = data[k].every(kosong);
paparSemua();
