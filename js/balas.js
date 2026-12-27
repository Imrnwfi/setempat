// Balas Komen: jawapan siap mengikut app. Satu tekan untuk salin, atau hantar semuanya ke keyboard Android "Balas Komen" (repo Imrnwfi/balas-komen).
import { t as tr } from './bahasa.js';
import { $, bukaBorang, perluPetua, rupaIkon, sudahPetua } from './util.js';
import { getar } from './sentuhan.js';
import { salin } from './tag.js';
import { pasangSeret, sedangSeret } from './seret.js';
import { adaPenghubung, ikonApp, IKONSAH } from './carian.js';
import { ikonDaripada, jubin, kecilIkon } from './trend.js';

// BALAS (diselaraskan satu rekod demi satu rekod): id -> { j: 'a', nama, warna, ikon, l, u, m } bagi app, { j: 'b', teks, app, u, m } bagi jawapan, atau { padam: 1, m }.
// l: butiran keyboard (store, art, pkg, own, lock) yang tak diguna di sini tetapi dikekalkan supaya data boleh berulang-alik.
const BALAS = 'setempat-balas', LAMA = 'balas-komen', REWARD = 'setempat-reward', ASAL = ['#FF9466', '#F2C6A8', '#8C4A33', '#59301F'], HADLINK = 300000;
const PASANG = 'https://imrnwfi.github.io/balas-komen/#pasang', android = /Android/i.test(navigator.userAgent);
const buat = (n, sifat = {}, ...anak) => { const e = Object.assign(document.createElement(n), sifat); e.append(...anak.filter((x) => x || x === 0)); return e; };
const objek = (k) => { try { const d = JSON.parse(localStorage.getItem(k)); return d && typeof d === 'object' && !Array.isArray(d) ? d : {}; } catch { return {}; } };
const seksyen = $('balas'), dApp = $('bk-dapp'), dJawab = $('bk-djawab'), dMasuk = $('bk-dmasuk');
const cap = (x) => Math.max(Date.now(), (x?.m || 0) + 1), idBaharu = () => crypto.randomUUID().slice(0, 13);
const SVG = {
  ubah: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4.5 19.5L5.6 15L16 4.6L19.4 8L9 18.4Z"/></svg>',
  tambah: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 5V19M5 12H19"/></svg>',
};

/* ---------- Data ---------- */
const susunU = (a, b) => (a[1].u || 0) - (b[1].u || 0) || (a[0] < b[0] ? -1 : 1);
const senaraiApp = (d = objek(BALAS)) => Object.entries(d).filter(([, x]) => x?.j === 'a' && !x.padam).sort(susunU);
/** Jawapan yang appnya sudah tiada (dipadam di device lain) masih ditunjukkan, di bawah app pertama. */
const jawapanApp = (id, d = objek(BALAS)) => { const pertama = senaraiApp(d)[0]?.[0]; return Object.entries(d).filter(([, x]) => x?.j === 'b' && !x.padam && (x.app === id || (id === pertama && (d[x.app]?.j !== 'a' || d[x.app].padam)))).sort(susunU); };
// GUNA (diselaraskan): id jawapan -> { n, m }. n: markah guna. Jawapan bermarkah tinggi naik ke atas; seri ikut susunan pengguna (u).
// Susunan `u` tak berubah bila jawapan disalin, jadi keyboard tak perlu dihantar semula setiap kali.
const GUNA = 'setempat-balas-guna', markah = (g, id) => Number(g[id]?.n) || 0;
const ikutGuna = (s, g = objek(GUNA)) => s.map((x, i) => [x, markah(g, x[0]), i]).sort((a, b) => b[1] - a[1] || a[2] - b[2]).map(([x]) => x);
const tulisGuna = (g) => { try { localStorage.setItem(GUNA, JSON.stringify(g)); } catch { /* ruang penuh: susunan sahaja terjejas */ } };
function catatGuna(id) { const g = objek(GUNA); g[id] = { n: markah(g, id) + 1, m: cap(g[id]) }; tulisGuna(g); dispatchEvent(new Event('setempat-ubah')); }
/** Susunan yang diseret menjadi titik mula baharu: 10, 8, 6, 4, 2, 0, 0. Jadi satu dua kali guna tak terus merosakkannya, tetapi jawapan yang kerap dipakai tetap naik. */
function susunJawapan(app, id) {
  const d = objek(BALAS), g = objek(GUNA); id.forEach((k, i) => { g[k] = { n: Math.max(0, 10 - 2 * i), m: cap(g[k]) }; });
  tulisGuna(g); return tulis({ ...Object.fromEntries(id.map((k, i) => [k, { ...d[k], u: i }])), ...(d[app]?.j === 'a' && { [app]: { ...d[app], s: Date.now() } }) }); // s: masa disusun, supaya keyboard tahu susunan ini baharu
}
/** Tulis perubahan { id: rekod baharu }. Memulangkan fungsi undur, atau null jika ruang penuh. */
function tulis(ubah) {
  const d = objek(BALAS), dulu = {}; for (const [id, x] of Object.entries(ubah)) { dulu[id] = d[id]; d[id] = { ...x, m: cap(d[id]) }; }
  try { localStorage.setItem(BALAS, JSON.stringify(d)); } catch { mesej(tr('Ruang simpanan penuh.')); return null; }
  dispatchEvent(new Event('setempat-ubah')); papar(); hantarAuto();
  return () => tulis(Object.fromEntries(Object.entries(dulu).map(([id, x]) => [id, x || { padam: 1 }])));
}
const hujung = (s, depan) => (s.length ? (depan ? Math.min(...s.map(([, x]) => x.u || 0)) - 1 : Math.max(...s.map(([, x]) => x.u || 0)) + 1) : 0);

/* ---------- Format keyboard (versi 2) ---------- */
const teksOk = (v, n) => (typeof v === 'string' ? v.trim().slice(0, n) : '');
/** Data Balas Komen (versi 1 atau 2) kepada rekod. null jika bukan data Balas Komen. */
export function dariKeyboard(teks) {
  let o; try { o = JSON.parse(teks); } catch { return null; } const petak = o?.tiles || o?.cats; if (!Array.isArray(petak) || !Array.isArray(o.replies)) return null;
  const h = {}, sah = (id) => /^[\w-]{1,60}$/.test(id) && id !== '__proto__', idApp = new Map();
  petak.forEach((t, i) => {
    const nama = teksOk(t?.name, 40), id = String(t?.id ?? ''); if (!nama || idApp.has(id)) return; const k = `a-${sah(id) ? id : idBaharu()}`; idApp.set(id, k);
    const l = Object.fromEntries(['store', 'art', 'pkg', 'own', 'lock'].filter((n) => ['string', 'number', 'boolean'].includes(typeof t[n])).map((n) => [n, t[n]]));
    h[k] = { j: 'a', nama, warna: /^#[0-9a-f]{6}$/i.test(t.color) ? t.color : ASAL[i % 4], ikon: IKONSAH.test(t.icon) ? t.icon : '', l, u: i };
  });
  o.replies.forEach((r, i) => {
    const isi = teksOk(r?.text, 2000), id = String(r?.id ?? ''); if (!isi) return; let app = idApp.get(String(r.tile ?? r.cat ?? ''));
    if (!app) { app = 'a-lain'; h[app] ||= { j: 'a', nama: 'Lain-lain', warna: ASAL[3], ikon: '', l: {}, u: petak.length }; }
    h[`b-${sah(id) ? id : idBaharu()}`] = { j: 'b', teks: isi, app, u: i };
  });
  return Object.keys(h).length ? h : null;
}
/** Tambah tanpa memadam. App yang senama disatukan, dan jawapan yang sama tak diulang. */
function masukkan(h) {
  const d = objek(BALAS), ubah = {}, nama = new Map(senaraiApp(d).map(([id, x]) => [x.nama.toLowerCase(), id])), tuju = new Map(), ada = new Set(); let u = hujung(senaraiApp(d)), n = 0;
  for (const [id] of senaraiApp(d)) for (const [, x] of jawapanApp(id, d)) ada.add(`${id}\n${x.teks}`);
  for (const [id, x] of Object.entries(h)) if (x.j === 'a') { const k = nama.get(x.nama.toLowerCase()); if (k) { tuju.set(id, k); continue; } tuju.set(id, id); nama.set(x.nama.toLowerCase(), id); ubah[id] = { ...x, u: u++ }; }
  let v = Math.max(0, ...Object.values(d).filter((x) => x?.j === 'b').map((x) => (x.u || 0) + 1));
  for (const [id, x] of Object.entries(h)) if (x.j === 'b') { const app = tuju.get(x.app), k = `${app}\n${x.teks}`; if (ada.has(k)) continue; ada.add(k); const ganti = d[id] && !d[id].padam ? `b-${idBaharu()}` : id; ubah[ganti] = { ...x, app, u: v++ }; n++; }
  const balik = Object.keys(ubah).length ? tulis(ubah) : () => {}; return balik && { n, balik };
}
function keKeyboard(ikon = (x) => x.ikon) {
  const d = objek(BALAS), app = senaraiApp(d);
  return { v: 2, tiles: app.map(([id, x]) => ({ ...x.l, ...(x.s && { order: x.s }), id, name: x.nama, color: x.warna, icon: ikon(x) || '' })), replies: app.flatMap(([id]) => jawapanApp(id, d).map(([k, x]) => ({ id: k, text: x.teks, tile: id }))) };
}
const ke64url = (o) => { const b = new TextEncoder().encode(JSON.stringify(o)); let s = ''; for (let i = 0; i < b.length; i += 8192) s += String.fromCharCode(...b.subarray(i, i + 8192)); return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''); };
// KUNCI (device ini sahaja, tak diselaraskan dan tak masuk salinan): app Balas Komen 1.8 ke atas ingat kunci ini bila pengguna pilih "Sentiasa", supaya hantaran seterusnya tak ditanya lagi.
const KUNCI = 'setempat-balas-kunci';
function kunciHantar() { let k = localStorage.getItem(KUNCI) || ''; if (!/^[0-9a-f]{32}$/.test(k)) { k = [...crypto.getRandomValues(new Uint8Array(16))].map((x) => x.toString(16).padStart(2, '0')).join(''); try { localStorage.setItem(KUNCI, k); } catch { return ''; } } return k; }
const linkHantar = (o) => `intent://import?d=${ke64url(o)}&k=${kunciHantar()}#Intent;scheme=balaskomen;package=my.balaskomen;S.browser_fallback_url=${encodeURIComponent(PASANG)};end`;
async function kecilkan(src, n) { const i = new Image(); i.src = src; await i.decode(); const k = buat('canvas', { width: n, height: n }), c = k.getContext('2d'); c.imageSmoothingQuality = 'high'; c.drawImage(i, 0, 0, n, n); return k.toDataURL('image/webp', 0.8); }
// HANTAR (device ini sahaja): tanda senarai terakhir yang dihantar. Keyboard tak boleh membaca data Setempat sendiri, jadi setiap perubahan perlu dihantar.
const HANTAR = 'setempat-balas-hantar', tandaSenarai = () => { const t = JSON.stringify(keKeyboard()); let h = 5381; for (let i = 0; i < t.length; i++) h = (h * 33 ^ t.charCodeAt(i)) >>> 0; return `${t.length}-${h}`; };
// AUTO (device ini sahaja): buka app Balas Komen sebaik sahaja perubahan disimpan. App baharu yang belum ada jawapan tak dihantar.
const AUTO = 'setempat-balas-auto'; let tahan = false, tundaAuto = 0, lengah = 60;
function hantarAuto() { const skip = tahan; tahan = false; if (skip || !android || localStorage.getItem(AUTO) !== '1') return; clearTimeout(tundaAuto); tundaAuto = setTimeout(() => { if (keKeyboard().replies.length && localStorage.getItem(HANTAR) !== tandaSenarai()) hantar(); }, lengah); lengah = 60; }
$('bk-auto').checked = localStorage.getItem(AUTO) === '1'; $('bk-kotakauto').hidden = !android;
$('bk-auto').onchange = (e) => { try { if (e.target.checked) localStorage.setItem(AUTO, '1'); else localStorage.removeItem(AUTO); } catch { /* simpanan disekat */ } };
function paparHantar() {
  if (!android) return; const lama = localStorage.getItem(HANTAR), sama = lama === tandaSenarai(); $('bk-hantar').classList.toggle('dua', sama);
  $('bk-nota').textContent = sama ? tr('Tiada perubahan sejak kali terakhir dihantar.') : tr('Belum dihantar ke keyboard.');
}
/** Link ke keyboard ada had panjang. Jika terlalu panjang, logo dikecilkan dahulu, kemudian ditinggalkan. */
export async function sediaLink() {
  let u = linkHantar(keKeyboard()); if (u.length <= HADLINK) return u;
  const peta = new Map(); for (const [, x] of senaraiApp()) if (x.ikon) peta.set(x.ikon, await kecilkan(x.ikon, 56).catch(() => ''));
  u = linkHantar(keKeyboard((x) => peta.get(x.ikon))); if (u.length <= HADLINK) return u;
  u = linkHantar(keKeyboard(() => '')); return u.length <= HADLINK ? u : '';
}

/** Jawapan siap bagi app yang disebut dalam komen, atau dalam tajuk video jika komen tak menyebut mana-mana app. */
export function siapUntuk(komen, tajuk = '') {
  const d = objek(BALAS), rapat = (t) => ` ${t.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, ' ').trim()} `, kena = (t) => senaraiApp(d).filter(([, x]) => rapat(x.nama).trim() && rapat(t).includes(rapat(x.nama))), a = kena(komen);
  return (a.length ? a : kena(tajuk)).flatMap(([id]) => ikutGuna(jawapanApp(id, d)).map(([, x]) => x.teks)).slice(0, 6);
}

/* ---------- Paparan ---------- */
let jam = 0;
function mesej(teks, fn) {
  const b = $('bk-undur'); clearTimeout(jam); b.replaceChildren(buat('span', {}, teks), fn && buat('button', { type: 'button', onclick: () => { b.hidden = true; fn(); } }, tr('Undur')) || ''); b.hidden = false; jam = setTimeout(() => { b.hidden = true; }, fn ? 8000 : 3500);
}
const terang = (h) => { const [r, g, b] = [1, 3, 5].map((i) => { const s = parseInt(h.slice(i, i + 2), 16) / 255; return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4; }); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };
const warnai = (e, w) => { e.style.background = w; e.style.color = terang(w) > 0.24 ? '#241009' : '#fff'; return e; };
const kini = () => { const [a, id] = location.hash.slice(1).split('/'); return a === 'balas' && id && senaraiApp().some(([k]) => k === id) ? id : ''; };
const butangIkon = (svg, nama, fn) => { const b = buat('button', { type: 'button', className: 'ikon-btn', innerHTML: svg, ariaLabel: nama, title: nama, onclick: fn }); return b; };

function baris([id, x], app) {
  const tanda = buat('small', { ariaLive: 'polite' }, app || ''), tekan = buat('button', { type: 'button', className: 'bk-teks' }, buat('span', {}, x.teks), tanda); let t = 0; tanda.hidden = !app;
  tekan.onclick = async () => { const ok = await salin(x.teks); if (ok) catatGuna(id); clearTimeout(t); tekan.classList.toggle('bk-ok', ok); tanda.hidden = false; tanda.textContent = tr(ok ? 'Disalin' : 'Tak dapat disalin'); t = setTimeout(() => { tekan.classList.remove('bk-ok'); tanda.textContent = app || ''; tanda.hidden = !app; }, 1800); };
  const li = buat('li', {}, tekan, butangIkon(SVG.ubah, tr('Ubah jawapan'), () => bukaJawab(id))); li.dataset.id = id; return li;
}
function papar() {
  if (seksyen.hidden || sedangSeret()) return; const d = objek(BALAS), app = senaraiApp(d), pilih = kini(), cari = pilih ? '' : $('bk-cari').value.trim().toLowerCase(), kira = app.reduce((n, [id]) => n + jawapanApp(id, d).length, 0);
  $('bk-kosong').hidden = !!app.length; $('bk-alat').hidden = !app.length || !!pilih; $('bk-petak').hidden = !app.length || !!pilih || !!cari; $('bk-satu').hidden = $('bk-tambah').hidden = !pilih; $('bk-bawah').hidden = !kira; paparHantar();
  if (pilih) {
    const x = d[pilih], s = ikutGuna(jawapanApp(pilih, d)); $('bk-kepala').replaceChildren(jubin(x.nama, x.ikon), buat('div', {}, buat('h2', {}, x.nama), buat('p', {}, tr('{0} jawapan', s.length))), butangIkon(SVG.ubah, tr('Ubah app'), () => bukaApp(pilih))); warnai($('bk-kepala'), x.warna);
    $('bk-senarai').replaceChildren(...s.map((r) => baris(r))); $('bk-tiada').textContent = s.length ? (perluPetua('balas-susun') ? tr('Tekan untuk salin. Tekan lama dan seret untuk susun.') : '') : tr('Belum ada jawapan untuk app ini.');
  } else if (cari) {
    const s = app.flatMap(([id, x]) => ikutGuna(jawapanApp(id, d)).filter(([, r]) => `${x.nama} ${r.teks}`.toLowerCase().includes(cari)).map((r) => [r, x.nama]));
    $('bk-senarai').replaceChildren(...s.map(([r, n]) => baris(r, n))); $('bk-tiada').textContent = s.length ? '' : tr('Tiada jawapan yang sepadan.');
  } else {
    $('bk-senarai').replaceChildren(); $('bk-tiada').textContent = '';
    $('bk-petak').replaceChildren(...app.map(([id, x]) => { const n = jawapanApp(id, d).length, a = buat('a', { href: `#balas/${encodeURIComponent(id)}`, ariaLabel: `${x.nama}, ${tr('{0} jawapan', n)}` }, warnai(buat('span', { className: 'bk-kotak' }, jubin(x.nama, x.ikon), buat('i', {}, String(n))), x.warna), buat('b', {}, x.nama)); a.dataset.id = id; return a; }),
      buat('button', { type: 'button', id: 'bk-tambahapp', innerHTML: `<span class="bk-kotak">${SVG.tambah}</span>`, onclick: () => bukaApp() }));
    $('bk-tambahapp').append(buat('b', {}, tr('Tambah app')));
  }
}
$('bk-cari').oninput = papar;
// Selepas menyeret, app Balas Komen dibuka lewat sedikit supaya beberapa item boleh disusun dahulu. Pelayar hanya membenarkannya dalam 5 saat selepas sentuhan.
const mulaSeret = () => clearTimeout(tundaAuto), habisSeret = (fn) => (id) => { if (id) { sudahPetua('balas-susun'); lengah = 2500; fn(id); } else { papar(); hantarAuto(); } };
pasangSeret($('bk-senarai'), { item: 'li', boleh: () => !!kini(), mula: mulaSeret, selesai: habisSeret((id) => susunJawapan(kini(), id)) });
pasangSeret($('bk-petak'), { item: 'a', boleh: () => true, mula: mulaSeret, selesai: habisSeret((id) => { const d = objek(BALAS); tulis(Object.fromEntries(id.map((k, i) => [k, { ...d[k], u: i }]))); }) });

/* ---------- Borang app ---------- */
// Nombor app rasmi di App Store Malaysia, untuk ikon. STR tiada app sendiri, jadi ia guna ikon MyTax (LHDN).
const KEDAI = { 'shopee': 959841113, 'myjpj': 6443821311, 'myasnb': 1456333347, 'mae': 1481028763, 'setel': 1441424081, 'tng ewallet': 1344696702, 'shopeepay': 6497068994, 'tabung haji': 1497670808, 'kwsp i-akaun': 1660153573, 'celcomdigi': 6482219793, 'bimb mobile': 6670779902, 'aeon bank': 6469771768, 'boost': 1235987570, 'mydigital id': 1435289143, 'mykasih': 6475543947, 'mybsn': 6449446936, 'hotlink': 920042643, 'cimb octo': 1591184221, 'wise': 612261027, 'myptptn': 1601433091, 'easybook': 668514565, 'lalamove': 735701965, 'rhb': 1440953606, 'wahed': 1440724971, str: 1632195676, mytax: 1632195676, lhdn: 1632195676 };
const nomborKedai = (nama, l) => { const k = nama.trim().toLowerCase(); return Number(l?.store) || (Object.hasOwn(KEDAI, k) ? KEDAI[k] : /\b(str|lhdn|mytax)\b/.test(k) ? KEDAI.str : 0); }, linkKedai = (n) => `https://apps.apple.com/my/app/id${n}`;
/** App Store membenarkan pelayar membacanya terus, jadi ikon tak perlukan Cloudflare. */
async function kedaiTerus(tanya) {
  const r = await fetch(`https://itunes.apple.com/${tanya}`, { signal: AbortSignal.timeout(12000), credentials: 'omit' }); if (!r.ok) throw new Error(`App Store ${r.status}`);
  return ((await r.json()).results || []).filter((a) => /^https:\/\/[\w.-]+\.mzstatic\.com\//.test(a.artworkUrl100 || '')).map((a) => ({ nama: String(a.trackName || '').slice(0, 60), url: a.artworkUrl100 }));
}
async function gambarTerus(url) { // 'reload': salinan cache tanpa pengepala CORS akan ditolak
  const r = await fetch(url, { cache: 'reload', signal: AbortSignal.timeout(12000), credentials: 'omit' }), b = await r.blob(); if (!r.ok || !b.type.startsWith('image/')) throw new Error(`gambar ${r.status}`);
  const u = URL.createObjectURL(b); try { return await kecilIkon(u); } finally { URL.revokeObjectURL(u); }
}
/** App tanpa ikon: guna ikon Referral yang senama, atau ikon rasmi dari App Store. Dicuba sekali setiap kali Setempat dibuka. */
// Petak yang bukan app: lukisan sendiri. Warna kotak dikekalkan.
const LUKISAN = {
  'tutorial': '<rect x="8" y="16" width="84" height="60" rx="13" fill="#59301F"/><path d="M41 31L64 46L41 61Z" fill="#FFFFFF" stroke="#FFFFFF" stroke-width="6" stroke-linejoin="round"/><path d="M32 89H68" stroke="#59301F" stroke-width="9" stroke-linecap="round"/>',
  'kewangan': '<g stroke="#59301F" stroke-width="5" stroke-linejoin="round"><path d="M12 66V79A32 13 0 0 0 76 79V66Z" fill="#C98A12"/><ellipse cx="44" cy="66" rx="32" ry="13" fill="#FFC94D"/><path d="M12 47V60A32 13 0 0 0 76 60V47Z" fill="#C98A12"/><ellipse cx="44" cy="47" rx="32" ry="13" fill="#FFC94D"/><path d="M12 28V41A32 13 0 0 0 76 41V28Z" fill="#C98A12"/><ellipse cx="44" cy="28" rx="32" ry="13" fill="#FFC94D"/></g><circle cx="74" cy="66" r="21" fill="#4E9B5B" stroke="#59301F" stroke-width="5"/><path d="M74 56V76M64 66H84" stroke="#fff" stroke-width="6.5" stroke-linecap="round"/>',
  'terima kasih': '<path d="M20 10H80A13 13 0 0 1 93 23V61A13 13 0 0 1 80 74H48L26 92V74H20A13 13 0 0 1 7 61V23A13 13 0 0 1 20 10Z" fill="#FFFFFF"/><path d="M50 62C36 53 29 46 29 37A11 11 0 0 1 50 32A11 11 0 0 1 71 37C71 46 64 53 50 62Z" fill="#F0463C"/>',
  'awas scam': '<path d="M50 6L88 19V47C88 70 72 86 50 95C28 86 12 70 12 47V19Z" fill="#FFC94D"/><path d="M50 29V54" stroke="#59301F" stroke-width="11" stroke-linecap="round"/><circle cx="50" cy="73" r="6.500" fill="#59301F"/>',
};
const lukis = (nama) => { const k = nama.trim().toLowerCase(); return Object.hasOwn(LUKISAN, k) ? kecilIkon(`data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="128" height="128" viewBox="0 0 100 100">${LUKISAN[k]}</svg>`)}`).catch(() => '') : ''; };
const gagalIkon = [], dicuba = new Set(); let sedangIsi = false;
async function lengkapIkon() {
  if (sedangIsi) return; sedangIsi = true;
  for (let i = 0; i < 40; i++) {
    const a = senaraiApp().find(([id, x]) => !x.ikon && !dicuba.has(id + x.nama)); if (!a) break; const [id, x] = a; dicuba.add(id + x.nama); let baru = objek(REWARD)[x.nama.toLowerCase()]?.ikon; if (!IKONSAH.test(baru)) baru = '';
    const lukisan = baru ? '' : await lukis(x.nama); baru ||= lukisan; const n = nomborKedai(x.nama, x.l);
    if (!baru && n && navigator.onLine) {
      try { const [p] = await kedaiTerus(`lookup?country=my&id=${n}`); if (p) baru = await gambarTerus(p.url); } catch (e) { console.warn('ikon terus', e); }
      if (!baru && adaPenghubung()) try { const p = (await ikonApp({ link: linkKedai(n) })).ikon.find((z) => z.pasti); if (p) baru = await ikonDaripada(p.url); } catch (e) { console.warn('ikon auto', e); }
      if (!baru) gagalIkon.push(id + x.nama);
    }
    if (!baru) continue; const w = x.l?.own || lukisan ? '' : await warnaLogo(baru).catch(() => ''), kini = objek(BALAS)[id];
    if (kini && !kini.padam && !kini.ikon && kini.nama === x.nama) { tahan = true; tulis({ [id]: { ...kini, ikon: baru, warna: w || kini.warna } }); } // tahan: tiada sentuhan pengguna, jadi app Balas Komen tak dibuka
  }
  for (const k of gagalIkon.splice(0)) dicuba.delete(k); sedangIsi = false; // yang gagal dicuba lagi bila Balas Komen dibuka semula
}
let appKini = '', ikon = '', warnaIkut = true, noCari = 0; const status = (t) => { $('bk-status').textContent = t; $('bk-status').hidden = !t; }, salah = (e, t) => { e.textContent = t; e.hidden = !t; };
const paparIkon = () => { $('bk-ikonkini').replaceChildren(jubin($('bk-nama').value, ikon)); for (const b of $('bk-hasil').children) b.setAttribute('aria-pressed', b.ikon === ikon); };
/** Warna utama logo: putih, kelabu dan hitam hanya menang jika tiada warna lain. Sama seperti keyboard. */
async function warnaLogo(src) {
  const i = new Image(); i.src = src; await i.decode(); const n = 32, k = buat('canvas', { width: n, height: n }), c = k.getContext('2d', { willReadFrequently: true }); c.drawImage(i, 0, 0, n, n); const p = c.getImageData(0, 0, n, n).data, peti = new Map();
  for (let q = 0; q < p.length; q += 4) { if (p[q + 3] < 160) continue; const [r, g, b] = p.subarray(q, q + 3), t = Math.max(r, g, b), s = t ? (t - Math.min(r, g, b)) / t : 0, w = s < 0.18 || t < 45 ? 0.04 : 0.4 + s, id = (r >> 5) << 6 | (g >> 5) << 3 | b >> 5, a = peti.get(id) || [0, 0, 0, 0]; a[0] += w; a[1] += r * w; a[2] += g * w; a[3] += b * w; peti.set(id, a); }
  const a = [...peti.values()].sort((x, y) => y[0] - x[0])[0]; return a ? `#${[1, 2, 3].map((j) => Math.round(a[j] / a[0]).toString(16).padStart(2, '0')).join('')}` : '';
}
async function pakaiIkon(x) { ikon = x; paparIkon(); const no = noCari; if (!warnaIkut || !x) return; const w = await warnaLogo(x).catch(() => ''); if (w && no === noCari && ikon === x && warnaIkut) $('bk-warna').value = w; }
function cipApp() { // app dalam Referral yang belum ada di sini, lengkap dengan ikonnya
  const ada = new Set(senaraiApp().map(([, x]) => x.nama.toLowerCase())), s = appKini ? [] : Object.values(objek(REWARD)).filter((x) => x && !x.padam && x.app && !ada.has(x.app.toLowerCase())).slice(0, 10); $('bk-cip').hidden = !s.length;
  $('bk-cip').replaceChildren(...s.map((x) => buat('button', { type: 'button', onclick: () => { $('bk-nama').value = x.app; salah($('bk-salah'), ''); pakaiIkon(IKONSAH.test(x.ikon) ? x.ikon : ''); } }, x.app)));
}
function bukaApp(id = '') {
  const x = id ? objek(BALAS)[id] : null; appKini = id; noCari++; ikon = x?.ikon || ''; warnaIkut = !x?.l?.own; $('bk-kepalaapp').textContent = tr(id ? 'Ubah app' : 'Tambah app'); $('bk-nama').value = x?.nama || ''; $('bk-warna').value = x?.warna || ASAL[senaraiApp().length % 4];
  $('bk-padamapp').hidden = $('bk-atasapp').hidden = !id; $('bk-hasil').replaceChildren(); status(''); salah($('bk-salah'), ''); tamat(); paparIkon(); cipApp(); bukaBorang(dApp);
}
const tamat = () => { $('bk-cariikon').disabled = false; rupaIkon($('bk-cariikon'), tr('Cari ikon')); };
$('bk-cariikon').onclick = async () => {
  const nama = $('bk-nama').value.trim(); if (!nama) { salah($('bk-salah'), tr('Tulis nama app dahulu.')); $('bk-nama').focus(); return; }
  const no = ++noCari, kotak = $('bk-hasil'); let n = 0, gagal = false; $('bk-cariikon').disabled = true; rupaIkon($('bk-cariikon'), tr('Cari ikon'), tr('Mencari ikon')); status(''); kotak.replaceChildren();
  try {
    const kedai = nomborKedai(nama); let h, terus = true;
    try { let a = kedai ? await kedaiTerus(`lookup?country=my&id=${kedai}`) : []; if (!a.length) a = await kedaiTerus(`search?${new URLSearchParams({ term: nama, country: 'my', entity: 'software', limit: 6 })}`); h = { ikon: a, sebab: [] }; }
    catch (e) { if (!adaPenghubung()) throw e; terus = false; h = await ikonApp(kedai ? { link: linkKedai(kedai) } : { nama }); }
    gagal = h.sebab.length > 0;
    await Promise.all(h.ikon.map(async (x) => { let i; try { i = await (terus ? gambarTerus(x.url) : ikonDaripada(x.url)); } catch (e) { console.warn('gambar ikon', e); return; } if (no !== noCari) return; n++; const b = buat('button', { type: 'button', onclick: () => pakaiIkon(i) }, buat('img', { src: i, alt: '' }), buat('span', {}, x.nama)); b.ikon = i; kotak.append(b); }));
  } catch (e) { console.warn('ikon', e); gagal = true; }
  if (no !== noCari) return; tamat(); status(n ? tr('Tekan ikon yang betul.') : gagal ? tr('Ikon tak dapat dicari sekarang. Cuba lagi, atau muat naik sendiri.') : tr('Tiada ikon dijumpai. Cuba nama penuh app, atau muat naik sendiri.'));
};
$('bk-muat').onclick = () => $('bk-fail').click();
$('bk-fail').onchange = async (e) => { const f = e.target.files[0]; e.target.value = ''; if (!f) return; const no = noCari, url = URL.createObjectURL(f); try { const i = await kecilIkon(url); if (no === noCari) { status(''); await pakaiIkon(i); } } catch (x) { console.warn(x); status(tr('Gambar ini tak dapat dibuka. Cuba JPG, PNG atau WebP.')); } URL.revokeObjectURL(url); };
$('bk-warna').oninput = () => { warnaIkut = false; };
$('bk-nama').oninput = () => { salah($('bk-salah'), ''); if (!ikon) paparIkon(); };
$('bk-borangapp').onsubmit = (e) => {
  e.preventDefault(); const nama = $('bk-nama').value.trim(); if (!nama) { salah($('bk-salah'), tr('Tulis nama app dahulu.')); $('bk-nama').focus(); return; }
  if (senaraiApp().some(([id, x]) => id !== appKini && x.nama.toLowerCase() === nama.toLowerCase())) { salah($('bk-salah'), tr('App ini sudah ada.')); return; }
  const lama = appKini ? objek(BALAS)[appKini] : null, id = appKini || `a-${idBaharu()}`, l = { ...lama?.l }; if (warnaIkut) delete l.own; else l.own = true; if (ikon && ikon !== lama?.ikon) { l.lock = true; delete l.store; delete l.art; } // lock: keyboard guna logo ini, bukan logo app dalam telefon
  tahan = !lama; if (!tulis({ [id]: { j: 'a', nama, warna: $('bk-warna').value, ikon, l, u: lama ? lama.u : hujung(senaraiApp()) } })) return; dApp.close(); if (!lama) location.hash = `#balas/${id}`;
};
$('bk-atasapp').onclick = () => { const x = objek(BALAS)[appKini]; if (tulis({ [appKini]: { ...x, u: hujung(senaraiApp(), true) } })) { dApp.close(); mesej(tr('{0} kini paling atas.', x.nama)); } };
$('bk-padamapp').onclick = () => {
  const d = objek(BALAS), id = appKini, x = d[id], balik = tulis(Object.fromEntries([id, ...jawapanApp(id, d).filter(([, r]) => r.app === id).map(([k]) => k)].map((k) => [k, { padam: 1 }]))); if (!balik) return;
  getar(); dApp.close(); if (location.hash.startsWith('#balas/')) history.back(); mesej(tr('{0} dan jawapannya dipadam.', x.nama), balik);
};

/* ---------- Borang jawapan ---------- */
let jawabKini = '';
function bukaJawab(id = '') {
  const d = objek(BALAS), x = id ? d[id] : null, app = kini() || x?.app || ''; jawabKini = id; $('bk-kepalajawab').textContent = tr(id ? 'Ubah jawapan' : 'Tambah jawapan'); $('bk-isi').value = x?.teks || ''; salah($('bk-salahjawab'), '');
  $('bk-app').replaceChildren(...senaraiApp(d).map(([k, y]) => buat('option', { value: k }, y.nama))); $('bk-app').value = senaraiApp(d).some(([k]) => k === x?.app) ? x.app : app; $('bk-padamjawab').hidden = $('bk-atasjawab').hidden = !id; bukaBorang(dJawab); if (!id) $('bk-isi').focus();
}
$('bk-tambah').onclick = () => bukaJawab(); $('bk-isi').oninput = () => salah($('bk-salahjawab'), '');
$('bk-borangjawab').onsubmit = (e) => {
  e.preventDefault(); const teks = $('bk-isi').value.trim(), app = $('bk-app').value; if (!teks) { salah($('bk-salahjawab'), tr('Tulis jawapan dahulu.')); $('bk-isi').focus(); return; }
  const lama = jawabKini ? objek(BALAS)[jawabKini] : null; if (tulis({ [jawabKini || `b-${idBaharu()}`]: { j: 'b', teks, app, u: lama?.app === app ? lama.u : hujung(jawapanApp(app)) } })) dJawab.close();
};
$('bk-atasjawab').onclick = () => { const app = kini() || objek(BALAS)[jawabKini].app, s = ikutGuna(jawapanApp(app)).map(([k]) => k); if (susunJawapan(app, [jawabKini, ...s.filter((k) => k !== jawabKini)])) dJawab.close(); };
$('bk-padamjawab').onclick = () => { const balik = tulis({ [jawabKini]: { padam: 1 } }); if (!balik) return; getar(); dJawab.close(); mesej(tr('Jawapan dipadam.'), balik); };

/* ---------- Import dan hantar ---------- */
function bukaMasuk() { $('bk-tampal').value = ''; salah($('bk-salahmasuk'), ''); $('bk-salindata').hidden = !senaraiApp().length; bukaBorang(dMasuk); }
$('bk-import').onclick = $('bk-importkosong').onclick = bukaMasuk; $('bk-mula').onclick = () => bukaApp(); $('bk-tampal').oninput = () => salah($('bk-salahmasuk'), '');
$('bk-borangmasuk').onsubmit = (e) => { e.preventDefault(); const h = dariKeyboard($('bk-tampal').value); if (!h) { salah($('bk-salahmasuk'), tr('Ini bukan data Balas Komen. Salin semula dari Sandaran.')); return; } const r = masukkan(h); if (!r) return; dMasuk.close(); mesej(r.n ? tr('{0} jawapan diimport.', r.n) : tr('Semua jawapan itu sudah ada.'), r.n ? r.balik : null); };
$('bk-salindata').onclick = async () => { const ok = await salin(JSON.stringify(keKeyboard())); dMasuk.close(); mesej(tr(ok ? 'Data disalin. Tampal dalam Sandaran di Balas Komen.' : 'Tak dapat disalin')); };
$('bk-hantar').textContent = tr(android ? 'Hantar ke keyboard' : 'Salin data untuk telefon'); $('bk-nota').hidden = !android;
$('bk-hantar').onclick = () => { if (android) hantar(); else $('bk-salindata').onclick(); };
async function hantar() { const u = await sediaLink(); if (!u) { mesej(tr('Data terlalu besar untuk dihantar. Guna Import, kemudian Salin data.')); return; } try { localStorage.setItem(HANTAR, tandaSenarai()); } catch { /* simpanan disekat */ } location.href = u; paparHantar(); }
for (const [d, b] of [[dApp, 'bk-batalapp'], [dJawab, 'bk-bataljawab'], [dMasuk, 'bk-batalmasuk']]) { $(b).onclick = () => d.close(); d.addEventListener('click', (e) => { if (e.target === d) d.close(); }); }

addEventListener('setempat-jadual', papar);
/** Kali pertama dibuka: jawapan dari laman Balas Komen dalam pelayar yang sama terus dibawa masuk. */
export function modBalas(buka) {
  if (!buka) { $('bk-undur').hidden = true; for (const d of [dApp, dJawab, dMasuk]) if (d.open) d.close(); return; }
  if (localStorage.getItem(BALAS) === null) { const lama = localStorage.getItem(LAMA), h = lama && dariKeyboard(lama), r = h && masukkan(h); if (r?.n) mesej(tr('{0} jawapan dari Balas Komen dibawa masuk.', r.n)); }
  if (location.hash.startsWith('#balas/') && !kini()) history.replaceState(null, '', '#balas');
  papar(); lengkapIkon();
}
