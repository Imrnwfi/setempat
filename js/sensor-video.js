// Auto Sensor untuk video: tonton video sekali, baca teks pada bingkai yang berubah, jejak setiap maklumat, kemudian simpan semula dengan maklumat ditutup.
import { t as tr } from './bahasa.js';
import { dedah } from './gerakan.js';
import { $, RalatPengguna, bakiMasa, bukaVideo, keadaan, kekalHidup, keMasa, muatTurun, nafas, namaAsas, nombor, tunjukRalat } from './util.js';
import { bacaTsv, cariPeribadi, gabung } from './kesan.js';
import { beza, indeks, jejak, kotakPada, sambungHujung } from './jejak.js';
import { pasangKongsi } from './kongsi.js';
import { pilihMime } from './latar.js';

export const HAD_VIDEO = 180; // saat
const seksyen = $('sensor'), pentas = $('sv-pentas'), isi = $('sv-isi'), kanvas = $('sv-kanvas'), lapis = $('sv-lapis'), ASAS = new URL('../', import.meta.url).href;
const KECIL = 240, SESAAT = 10, PEKERJA = 2, WARNA = 160; // lebar sampel kelabu; sampel sesaat; pembaca teks serentak; lebar bingkai warna untuk tampalan
const JENIS = { nama: tr('Nama'), ic: tr('No. IC'), telefon: tr('Telefon'), emel: tr('Emel'), alamat: tr('Alamat'), akaun: tr('No. akaun'), lahir: tr('Tarikh lahir'), kad: tr('No. kad'), wang: tr('Jumlah RM'), qr: tr('Kod QR'), sendiri: tr('Sendiri') };
const had = (x, a, b) => Math.min(b, Math.max(a, x)), kanvasBaru = (w, h) => Object.assign(document.createElement('canvas'), { width: Math.max(1, Math.round(w)), height: Math.max(1, Math.round(h)) });
const videoBaharu = () => Object.assign(document.createElement('video'), { playsInline: true, preload: 'auto', muted: true }); let v = videoBaharu(); // elemen baharu setiap kali: pelayar kadangkala membekukan gambar pada elemen yang diguna semula
let henti = null, fail = null, tempoh = 0, sampel = null, skala = 1, trek = [], cara = 'blur', siap = null, bingkai = 0, audio = null, main = false, menyimpan = false;

function status(t, n, nota = '') { $('s-status').textContent = t; $('s-nota').textContent = nota; if (n === null) $('s-maju').removeAttribute('value'); else $('s-maju').value = n; }

/* ---------- Membaca teks ---------- */
let kolam = []; const tutupKolam = () => { for (const p of kolam) p.terminate(); kolam = []; };
function bacaTeks(p, pgm, psm, maklum) {
  return new Promise((ok, gagal) => { p.onmessage = ({ data: d }) => { if (d.tsv !== undefined) ok(d.tsv); else if (d.ralat) gagal(new Error(d.ralat)); else if (d.maju) maklum(d.maju); }; p.onerror = (e) => { e.preventDefault?.(); gagal(new Error(e.message || 'pekerja')); }; p.postMessage({ id: 1, pgm, psm, asas: ASAS }); });
}
function kelabuPenuh(c, w, h) {
  const d = c.getImageData(0, 0, w, h).data, kepala = new TextEncoder().encode(`P5\n${w} ${h}\n255\n`), pgm = new Uint8Array(kepala.length + w * h); pgm.set(kepala); for (let i = 0, o = kepala.length; i < d.length; i += 4) pgm[o++] = (d[i] * 77 + d[i + 1] * 150 + d[i + 2] * 29) >> 8; return pgm;
}

/* ---------- Analisis ---------- */
/** Mainkan video sekali tanpa bunyi. Sampel kecil diambil 10 kali sesaat; bingkai penuh diambil bila skrin berubah. */
async function tonton(isyarat) {
  const vw = v.videoWidth, vh = v.videoHeight, w = Math.round(vw >= vh ? KECIL * 1.5 : KECIL), h = Math.round(w * vh / vw), k = kanvasBaru(w, h), c = k.getContext('2d', { willReadFrequently: true }); c.imageSmoothingQuality = 'high'; skala = w / vw;
  const s = had(Math.max(1, 1100 / Math.min(vw, vh)), 0.1, 1.6) * Math.min(1, 2400 / Math.max(vw, vh)), pw = Math.round(vw * Math.min(s, 1.6)), ph = Math.round(vh * Math.min(s, 1.6)), penuh = kanvasBaru(pw, ph), pc = penuh.getContext('2d', { willReadFrequently: true }); pc.imageSmoothingQuality = 'high';
  sampel = { w, h, t: [], g: [] }; const kunci = [], giliran = []; let akhir = null, tAkhir = -9, dibaca = 0, muat = null, gagal = null, habis = false, bangun = () => {}; const petak = Math.ceil(w / 12) * Math.ceil(h / 12), mula = performance.now();
  const papar = () => { if (muat && muat[0] < muat[1] && !dibaca) status(tr('Memuat turun alat, {0} daripada {1} MB', Math.round(muat[0] / 1e6), Math.round(muat[1] / 1e6)), muat[0] / muat[1], tr('Sekali sahaja. Lain kali alat ini terus sedia, walaupun tanpa internet.')); else { const p = had(v.currentTime / tempoh * 0.5 + (kunci.length ? dibaca / kunci.length * 0.5 * (habis ? 1 : v.currentTime / tempoh) : 0), 0, 1), lalu = (performance.now() - mula) / 1000; status(habis ? tr('Membaca teks dalam video') : tr('Menonton video awak'), p * 0.95, p > 0.08 ? `${bakiMasa(lalu / p * (1 - p))}. ${tr('Biarkan halaman ini terbuka.')}` : tr('Video dibaca dalam telefon ini sahaja.')); } };
  // Pembaca teks berjalan serentak dengan tontonan
  const kerja = async (p) => {
    for (;;) {
      if (isyarat.aborted || gagal) return; const x = giliran.shift(); if (!x) { if (habis) return; await new Promise((r) => setTimeout(r, 30)); continue; }
      try { const a = bacaTsv(await bacaTeks(p, x.pgm, 11, (m) => { muat = m; papar(); }), 1), b = bacaTsv(await bacaTeks(p, x.pgm, 3, () => {}), 1); x.pgm = null; const q = x.q; x.kata = gabung(a, b).map((z) => ({ ...z, x: z.x / q, y: (z.y + x.atas) / q, w: z.w / q, h: z.h / q })); } catch (e) { gagal ||= e; return; }
      dibaca++; papar(); bangun();
    }
  };
  kolam = Array.from({ length: Math.min(PEKERJA, navigator.hardwareConcurrency || 1) }, () => new Worker(new URL('pekerja-ocr.js', import.meta.url))); const pembaca = kolam.map(kerja);
  const ambil = (t, terakhir) => {
    pc.drawImage(v, 0, 0, pw, ph); c.drawImage(penuh, 0, 0, w, h); const d = c.getImageData(0, 0, w, h).data; let g = new Uint8Array(w * h); for (let i = 0, o = 0; i < d.length; i += 4) g[o++] = (d[i] * 77 + d[i + 1] * 150 + d[i + 2] * 29) >> 8;
    const lama = sampel.g.at(-1), gerak = lama ? beza(lama, g, w, h, 2).n : petak; if (!gerak) g = lama; sampel.t.push(t); sampel.g.push(g); // sampel sama berkongsi ingatan
    const u = akhir ? beza(akhir, g, w, h) : { n: petak, atas: 0, bawah: h }; if (!u.n) return gerak; const tenang = gerak <= petak * 0.02;
    if (!(terakhir || t - tAkhir >= 0.7 || (tenang && t - tAkhir >= 0.25) || u.n > petak * 0.55 && t - tAkhir >= 0.5)) return gerak;
    // Hanya jalur yang berubah dibaca jika perubahan kecil, dengan ruang di atas untuk labelnya
    let atas = 0, bawah = ph; const jalur = (u.bawah - u.atas) / h; if (akhir && jalur < 0.45) { atas = Math.max(0, Math.floor((u.atas / h - 0.09) * ph)); bawah = Math.min(ph, Math.ceil((u.bawah / h + 0.05) * ph)); }
    const x = { i: sampel.t.length - 1, t, atas, q: pw / vw, kata: [], qr: [] }; const pot = kanvasBaru(pw, bawah - atas), oc = pot.getContext('2d', { willReadFrequently: true }); oc.drawImage(penuh, 0, -atas); x.pgm = kelabuPenuh(oc, pw, bawah - atas);
    x.warna = kanvasBaru(WARNA, WARNA * vh / vw); x.warna.getContext('2d', { willReadFrequently: true }).drawImage(penuh, 0, 0, x.warna.width, x.warna.height); if ('BarcodeDetector' in self) x.tunggu = new BarcodeDetector({ formats: ['qr_code'] }).detect(penuh).then((s) => { x.qr = s.map(({ boundingBox: b }) => ({ jenis: 'qr', x: (b.x - b.width * 0.06) / x.q, y: (b.y - b.height * 0.06) / x.q, w: b.width * 1.12 / x.q, h: b.height * 1.12 / x.q })); }, () => {});
    kunci.push(x); giliran.push(x); akhir = g; tAkhir = t; return gerak;
  };
  await keMasa(v, 0, isyarat); ambil(0); v.muted = true; v.loop = false; v.playbackRate = 1;
  await new Promise((ok, tolak) => {
    const batal = () => tolak(isyarat.reason); isyarat.addEventListener('abort', batal, { once: true }); let dijeda = false, rapat = false;
    const tamat = () => { isyarat.removeEventListener('abort', batal); ok(); };
    const langkah = (t) => {
      if (isyarat.aborted) return; if (gagal) { v.pause(); tamat(); return; } if (t - (sampel.t.at(-1) ?? -1) >= (rapat ? 1 / 22 : 1 / SESAAT) - 0.012) { rapat = ambil(t) > petak * 0.1 && sampel.t.length / Math.max(t, 1) * tempoh < 1800; papar(); } // sampel lebih rapat semasa skrin bergerak
      if (giliran.length > 5 && !dijeda) { dijeda = true; v.pause(); bangun = () => { if (giliran.length < 3) { bangun = () => {}; dijeda = false; v.play().catch(tolak); } }; } // pembaca ketinggalan: tunggu
      seterusnya();
    };
    const seterusnya = () => { if (v.ended) return; if (v.requestVideoFrameCallback) v.requestVideoFrameCallback((_, m) => langkah(m.mediaTime)); else requestAnimationFrame(() => langkah(v.currentTime)); };
    v.onended = () => { if (v.currentTime - sampel.t.at(-1) > 0.02 || akhir !== sampel.g.at(-1)) ambil(Math.max(v.currentTime, sampel.t.at(-1) + 0.001), true); tamat(); }; seterusnya(); v.play().catch(tolak);
  }).finally(() => { v.onended = null; v.pause(); });
  habis = true; papar(); await Promise.all(pembaca); isyarat.throwIfAborted(); if (gagal) throw gagal; await Promise.all(kunci.map((x) => x.tunggu)); return kunci;
}

const dalam = (k, b) => { const x = k.x + k.w / 2, y = k.y + k.h / 2; return x > b.x && x < b.x + b.w && y > b.y && y < b.y + b.h; };
/** Nama yang sudah dikenal pasti pada satu skrin dicari juga pada skrin lain, walaupun tanpa label. */
function cariNama(kunci) {
  const nama = new Map(); const bersih = (t) => t.toLowerCase().replace(/[^\p{L}/]/gu, ''); for (const x of kunci) for (const b of x.jumpa) if (b.jenis === 'nama') { const s = x.kata.filter((k) => dalam(k, b)).sort((a, c) => a.x - c.x).map((k) => bersih(k.t)).filter((t) => t.length > 1); if (s.length >= 2) nama.set(s.join(' '), s); }
  for (const x of kunci) { const kata = [...x.kata].sort((a, b) => a.y - b.y || a.x - b.x); for (const s of nama.values()) for (const k of kata) { if (bersih(k.t) !== s[0] || x.jumpa.some((b) => dalam(k, b))) continue; const baris = kata.filter((p) => Math.abs(p.y + p.h / 2 - k.y - k.h / 2) < k.h * 0.6 && p.x >= k.x).sort((a, b) => a.x - b.x); if (bersih(baris[1]?.t || '') !== s[1]) continue; let n = 0; while (n < s.length && bersih(baris[n]?.t || '') === s[n]) n++; const g = baris.slice(0, n), X = g[0].x, Y = Math.min(...g.map((p) => p.y)), h = Math.max(...g.map((p) => p.y + p.h)) - Y; x.jumpa.push({ jenis: 'nama', x: X - h * 0.2, y: Y - h * 0.16, w: g.at(-1).x + g.at(-1).w - X + h * 0.4, h: h * 1.32 }); } }
}
const bertindih = (a, b) => Math.max(0, Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x)) * Math.max(0, Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y));
async function jejakSemua(kunci, isyarat) {
  const kongsiGerak = new Map(); let lalu = performance.now();
  // Pusingan pertama mengundi ke mana skrin bergerak pada setiap saat; pusingan kedua menjejak mengikut undian itu
  for (const undi of [true, false]) { trek = []; for (const [n, x] of kunci.entries()) for (const b of x.jumpa) {
    const z = { x: b.x * skala, y: b.y * skala, w: b.w * skala, h: b.h * skala }, sedia = trek.some((j) => { const i = x.i - j.k0; return i >= 0 && x.i <= j.k1 && bertindih(z, { x: j.x[i] - 1.5, y: j.y[i] - 1.5, w: j.w + 3, h: j.h + 3 }) > 0.82 * z.w * z.h; }); if (sedia) continue;
    trek.push({ jenis: b.jenis, aktif: true, ...jejak(sampel, x.i, z, kongsiGerak, undi), ...warnaTampal(x.warna, x.warna.width / v.videoWidth, b) });
    if (performance.now() - lalu > 40) { status(tr('Menjejak gerakan'), 0.95 + 0.05 * ((undi ? 0 : 0.5) + n / kunci.length / 2), tr('Biarkan halaman ini terbuka.')); await nafas(); isyarat.throwIfAborted(); lalu = performance.now(); }
  } }
  for (const j of trek) sambungHujung(j, kongsiGerak, sampel); sampel.gerak = kongsiGerak;
}

/* ---------- Menutup maklumat ---------- */
/** Satu tampalan tetap bagi setiap maklumat sepanjang video. Kabur yang berubah setiap bingkai boleh dicantum semula menjadi teks, jadi ia tak digunakan. */
function warnaTampal(k, s, b) {
  const c = k.getContext('2d', { willReadFrequently: true }), x = had(Math.floor(b.x * s), 0, k.width - 1), y = had(Math.floor(b.y * s), 0, k.height - 1), w = had(Math.ceil(b.w * s), 1, k.width - x), h = had(Math.ceil(b.h * s), 1, k.height - y), d = c.getImageData(x, y, w, h).data, lajur = Math.max(4, Math.round(b.w / b.h * 2)), petak = [];
  for (let i = 0; i < lajur * 2; i++) { const u0 = Math.floor(i % lajur * w / lajur), u1 = Math.max(u0 + 1, Math.ceil((i % lajur + 1) * w / lajur)), v0 = i < lajur ? 0 : h >> 1, v1 = i < lajur ? Math.max(1, h >> 1) : h, z = [0, 0, 0]; let n = 0; for (let q = v0; q < v1; q++) for (let p = u0; p < Math.min(w, u1); p++) { const o = (q * w + p) * 4; z[0] += d[o]; z[1] += d[o + 1]; z[2] += d[o + 2]; n++; } petak.push(z.map((a) => a / (n || 1))); }
  for (let i = petak.length - 1; i > 0; i--) { const r = crypto.getRandomValues(new Uint32Array(1))[0] % (i + 1); [petak[i], petak[r]] = [petak[r], petak[i]]; }
  const tampal = kanvasBaru(lajur, 2), tc = tampal.getContext('2d'), o = tc.createImageData(lajur, 2); petak.forEach((z, i) => { o.data.set([...z, 255], i * 4); }); tc.putImageData(o, 0, 0);
  const tepi = [], X0 = Math.max(0, x - 2), Y0 = Math.max(0, y - 2), X1 = Math.min(k.width, x + w + 2), Y1 = Math.min(k.height, y + h + 2), e = c.getImageData(X0, Y0, X1 - X0, Y1 - Y0).data; for (let q = Y0; q < Y1; q++) for (let p = X0; p < X1; p++) if (p < x || p >= x + w || q < y || q >= y + h) { const i = ((q - Y0) * (X1 - X0) + p - X0) * 4; tepi.push([e[i], e[i + 1], e[i + 2]]); }
  const tengah = (q) => tepi.map((z) => z[q]).sort((a, c2) => a - c2)[tepi.length >> 1] ?? 128; return { tampal, latar: `rgb(${tengah(0)},${tengah(1)},${tengah(2)})` };
}
/** Semua kotak yang perlu ditutup pada masa t, dalam pecahan bingkai. */
export const kotakMasa = (t, semua = false) => trek.filter((j) => semua || j.aktif).map((j) => { const b = kotakPada(j, sampel.t, t); return b && { j, x: b.x / sampel.w, y: b.y / sampel.h, w: b.w / sampel.w, h: b.h / sampel.h }; }).filter(Boolean);
function lukis(c, t, gerak = false) {
  const W = c.canvas.width, H = c.canvas.height; c.drawImage(v, 0, 0, W, H); c.imageSmoothingEnabled = true; c.imageSmoothingQuality = 'high';
  // Semasa dimainkan, gambar mungkin sudah sebingkai di hadapan masanya, jadi kotak bingkai seterusnya ditutup juga
  for (const { j, x, y, w, h } of gerak ? [...kotakMasa(t), ...kotakMasa(Math.min(t + 0.04, tempoh))] : kotakMasa(t)) { const X = Math.floor(x * W), Y = Math.floor(y * H), L = Math.ceil(w * W) + 1, T = Math.ceil(h * H) + 1; if (cara === 'buang') { c.fillStyle = j.latar; c.fillRect(X, Y, L, T); } else c.drawImage(j.tampal, 0.25, 0.25, j.tampal.width - 0.5, 1.5, X, Y, L, T); }
}

/* ---------- Skrin ---------- */
const kini = () => v.currentTime, jam = (s) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
function susun() { if (!sampel || !pentas.clientWidth) return; const s = Math.min(pentas.clientWidth / kanvas.width, pentas.clientHeight / kanvas.height); Object.assign(isi.style, { width: `${kanvas.width * s}px`, height: `${kanvas.height * s}px` }); }
function paparBingkai(t = kini()) {
  lukis(kanvas.getContext('2d'), t, main); $('sv-luncur').value = t; $('sv-masa').textContent = `${jam(t)} / ${jam(tempoh)}`;
  lapis.replaceChildren(...(main ? [] : kotakMasa(t, true)).map(({ j, x, y, w, h }) => { const e = document.createElement('i'); e.className = j.aktif ? '' : 'mati'; Object.assign(e.style, { left: `${x * 100}%`, top: `${y * 100}%`, width: `${w * 100}%`, height: `${h * 100}%` }); return e; }));
}
function segar() {
  siap = null; kongsi.semula(); $('sv-turun').textContent = tr('Simpan video'); paparBingkai(); const n = trek.filter((j) => j.jenis !== 'sendiri').length; $('sv-tajuk').textContent = n ? tr('{0} maklumat dijumpai', n) : tr('Tiada maklumat dikesan');
  $('sv-jenis').replaceChildren(...Object.keys(JENIS).filter((j) => trek.some((b) => b.jenis === j)).map((j) => { const k = trek.filter((b) => b.jenis === j), hidup = k.some((b) => b.aktif), b = document.createElement('button'); b.type = 'button'; b.textContent = `${JENIS[j]} ${k.length}`; b.setAttribute('aria-pressed', hidup); b.onclick = () => { for (const x of k) x.aktif = !hidup; segar(); }; return b; }));
}
function hentiMain() { main = false; cancelAnimationFrame(bingkai); v.pause(); $('sv-main').classList.remove('main'); $('sv-main').setAttribute('aria-label', tr('Mainkan')); }
function mainkan() {
  if (main) { hentiMain(); paparBingkai(); return; } main = true; v.muted = false; v.loop = false; $('sv-main').classList.add('main'); $('sv-main').setAttribute('aria-label', tr('Berhenti'));
  const langkah = (t) => { if (!main) return; paparBingkai(t); if (v.ended) { hentiMain(); paparBingkai(); return; } ulang(); }, ulang = () => { if (v.requestVideoFrameCallback) v.requestVideoFrameCallback((_, m) => langkah(m.mediaTime)); else bingkai = requestAnimationFrame(() => langkah(kini())); }; v.onended = () => { v.onended = null; hentiMain(); paparBingkai(); }; ulang(); v.play().catch(hentiMain);
}
$('sv-main').onclick = mainkan; let tuju = null, mencari = false;
$('sv-luncur').oninput = async (e) => { hentiMain(); tuju = Number(e.target.value); if (mencari) return; mencari = true; while (tuju !== null) { const t = tuju; tuju = null; try { await keMasa(v, Math.min(t, tempoh - 0.02)); paparBingkai(); } catch { break; } } mencari = false; };
for (const r of seksyen.querySelectorAll('input[name=svcara]')) r.onchange = () => { cara = r.value; segar(); };
new ResizeObserver(susun).observe(pentas);

/* Tekan kotak untuk hidup atau mati, seret untuk kotak baharu yang turut dijejak */
let lukisan = null; const titik = (e) => { const r = isi.getBoundingClientRect(); return { x: had((e.clientX - r.left) / r.width, 0, 1), y: had((e.clientY - r.top) / r.height, 0, 1) }; };
pentas.onpointerdown = (e) => { if (e.button > 0 || !sampel || !e.isPrimary) return; e.preventDefault(); if (main) { mainkan(); return; } try { pentas.setPointerCapture(e.pointerId); } catch { /* penunjuk sudah tiada */ } lukisan = { p: titik(e), x: e.clientX, y: e.clientY }; };
pentas.onpointermove = (e) => { const l = lukisan; if (!l || !e.isPrimary || (!l.e && Math.hypot(e.clientX - l.x, e.clientY - l.y) < 7)) return; if (!l.e) { l.e = document.createElement('i'); l.e.className = 'baharu'; lapis.append(l.e); } const p = titik(e); l.b = { x: Math.min(p.x, l.p.x), y: Math.min(p.y, l.p.y), w: Math.abs(p.x - l.p.x), h: Math.abs(p.y - l.p.y) }; Object.assign(l.e.style, { left: `${l.b.x * 100}%`, top: `${l.b.y * 100}%`, width: `${l.b.w * 100}%`, height: `${l.b.h * 100}%` }); };
pentas.onpointerup = pentas.onpointercancel = (e) => {
  const l = lukisan; if (!l || !e.isPrimary) return; lukisan = null; l.e?.remove(); if (e.type === 'pointercancel') return;
  if (l.b) { const { w, h, t } = sampel, b = { x: l.b.x * w, y: l.b.y * h, w: l.b.w * w, h: l.b.h * h }; if (b.w < 3 || b.h < 3) return; const k = kanvasBaru(WARNA, WARNA * v.videoHeight / v.videoWidth); k.getContext('2d').drawImage(v, 0, 0, k.width, k.height); const i = indeks(t, kini()), dekat = i + 1 < t.length && t[i + 1] - kini() < kini() - t[i] ? i + 1 : i; trek.push({ jenis: 'sendiri', aktif: true, ...jejak(sampel, dekat, b, sampel.gerak, false), ...warnaTampal(k, WARNA / w, b) }); segar(); return; }
  const r = 10 / isi.clientWidth, q = 10 / isi.clientHeight, kena = kotakMasa(kini(), true).filter((b) => l.p.x > b.x - r && l.p.x < b.x + b.w + r && l.p.y > b.y - q && l.p.y < b.y + b.h + q).sort((a, b) => a.w * a.h - b.w * b.h)[0]; if (!kena) return; if (kena.j.jenis === 'sendiri') trek.splice(trek.indexOf(kena.j), 1); else { const hidup = !kena.j.aktif; for (const b of kotakMasa(kini(), true)) if (b.j.jenis !== 'sendiri' && bertindih(b, kena) > 0.7 * Math.min(b.w * b.h, kena.w * kena.h)) b.j.aktif = hidup; } segar();
};

/* ---------- Buka dan simpan ---------- */
export async function bukaSensorVideo(f) {
  henti?.abort(); const kerja = henti = new AbortController(), { signal } = kerja; hentiMain(); seksyen.dataset.fail = 'video'; status(tr('Membuka video'), null); keadaan(seksyen, 'kerja'); const lepas = await kekalHidup();
  try {
    if (typeof MediaRecorder === 'undefined' || !pilihMime(false)) throw new RalatPengguna(tr('Pelayar ini tak dapat menyimpan video.'), tr('Guna Chrome versi terkini.'));
    v.pause(); v.removeAttribute('src'); v.load(); v = videoBaharu(); audio?.ctx.close().catch(() => {}); audio = null; tempoh = await bukaVideo(v, f, signal, HAD_VIDEO); fail = f; siap = null; trek = []; sampel = null; let gagal = false, kunci = [];
    try { kunci = await tonton(signal); } catch (e) { signal.throwIfAborted(); if (e instanceof RalatPengguna || !sampel?.t.length) throw e; console.warn('Pembaca teks gagal', e); gagal = true; } finally { tutupKolam(); }
    for (const x of kunci) x.jumpa = [...cariPeribadi(x.kata), ...x.qr]; cariNama(kunci); await jejakSemua(kunci, signal);
    const s = Math.min(1, 1920 / Math.max(v.videoWidth, v.videoHeight)); kanvas.width = Math.round(v.videoWidth * s / 2) * 2; kanvas.height = Math.round(v.videoHeight * s / 2) * 2; $('sv-luncur').max = tempoh; $('sv-gagal').hidden = !gagal; await keMasa(v, 0, signal); keadaan(seksyen, 'filem'); susun(); segar(); dedah(kotakMasa(0, true).map(({ x, y, w, h: t }, i) => [lapis.children[i], x * v.videoWidth, y * v.videoHeight, w * v.videoWidth, t * v.videoHeight]).filter(([e]) => e), v);
  } catch (e) { if (signal.aborted) return; tunjukRalat(seksyen, e); } finally { lepas(); if (henti === kerja) henti = null; }
}
async function simpan() {
  const kerja = henti = new AbortController(), { signal } = kerja, mime = pilihMime(false); hentiMain(); menyimpan = true; status(tr('Menyimpan video'), 0); keadaan(seksyen, 'kerja'); const lepas = await kekalHidup(), k = kanvasBaru(kanvas.width, kanvas.height), c = k.getContext('2d'); let r = null, aliran = null, id = 0;
  try {
    await keMasa(v, 0, signal); lukis(c, 0); aliran = k.captureStream(30);
    try { audio ??= (() => { const ctx = new AudioContext(), d = ctx.createMediaStreamDestination(), s = ctx.createMediaElementSource(v); return { ctx, d, s }; })(); await audio.ctx.resume(); audio.s.disconnect(); audio.s.connect(audio.d); v.muted = false; for (const t of audio.d.stream.getAudioTracks()) aliran.addTrack(t); } catch (e) { console.warn('Tanpa bunyi', e); }
    const cebis = []; r = new MediaRecorder(aliran, { mimeType: mime, videoBitsPerSecond: 8e6 }); r.ondataavailable = (e) => e.data.size && cebis.push(e.data);
    await new Promise((ok, gagal) => {
      signal.addEventListener('abort', () => gagal(signal.reason), { once: true }); r.onerror = (e) => gagal(e.error || new Error('rakam')); r.onstop = ok; v.onended = () => setTimeout(() => r.state !== 'inactive' && r.stop(), 80);
      const langkah = (t) => { if (signal.aborted || r.state === 'inactive') return; lukis(c, t, true); status(tr('Menyimpan video'), t / tempoh, `${bakiMasa(tempoh - t)}. ${tr('Biarkan halaman ini terbuka.')}`); ulang(); }, ulang = () => { if (v.requestVideoFrameCallback) v.requestVideoFrameCallback((_, m) => langkah(m.mediaTime)); else id = requestAnimationFrame(() => langkah(kini())); }; ulang(); r.start(500); v.play().catch(gagal);
    });
    const jenis = mime.includes('mp4') ? 'mp4' : 'webm'; siap = { blob: new Blob(cebis, { type: mime.split(';')[0] }), nama: `${namaAsas(fail.name)}-sensor.${jenis}` };
  } catch (e) { if (!signal.aborted) { tunjukRalat(seksyen, e); return; } } finally {
    cancelAnimationFrame(id); v.onended = null; v.pause(); if (r && r.state !== 'inactive') r.stop(); aliran?.getVideoTracks().forEach((t) => t.stop()); if (audio) { audio.s.disconnect(); audio.s.connect(audio.ctx.destination); } lepas(); menyimpan = false; if (henti === kerja) henti = null;
  }
  if (seksyen.dataset.keadaan !== 'kerja') return; await keMasa(v, 0).catch(() => {}); keadaan(seksyen, 'filem'); paparBingkai(); if (siap) { $('sv-turun').textContent = tr('Muat turun'); kongsi.semula(); muatTurun(siap.blob, siap.nama); }
}
const kongsi = pasangKongsi($('sv-kongsi'), async () => { if (!siap) throw new RalatPengguna(tr('Simpan video dahulu.'), ''); return [siap]; });
$('sv-fail').onchange = (e) => { const f = e.target.files[0]; e.target.value = ''; if (f) bukaSensorVideo(f); };
$('sv-turun').onclick = () => (siap ? muatTurun(siap.blob, siap.nama) : simpan());
/** Batal semasa menyimpan kembali ke pratonton; batal semasa membaca kembali ke mula. */
export function batalVideo() { if (!henti) return false; henti.abort(); if (!menyimpan) { henti = null; tutupKolam(); keadaan(seksyen, 'mula'); } return true; }
addEventListener('hashchange', () => { if (main) { hentiMain(); paparBingkai(); } }); // jangan terus berbunyi selepas keluar dari alat
