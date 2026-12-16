// Studio Ikon 3D: tukar ikon rata kepada objek 3D dalam telefon, tanpa AI.
import { t as tr } from './bahasa.js';
import { $, keBlob, muatTurun } from './util.js';
import { pasangKongsi } from './kongsi.js';
import { sediaIkon } from './ikon3d.js';
import { adaTapak, bina, ubahBentuk, warnaTapak } from './bentuk3d.js';
import { pemapar } from './papar3d.js';

const k = $('i3-kanvas'), LARAS = ['tebal', 'kilau', 'pusing', 'condong'], ASAL = Object.fromEntries(LARAS.map((n) => [n, Number($(`i3-${n}`).value)])), SISI = 1024;
const BENTUK = { bentuk: 'asal', bucu: 35, tepi: 1 };
let t = { ...ASAL, ...BENTUK }, p = null, asas = null, data = null, ikon = null, bingkai = 0, halus = 0, nombor = 0, maklum = () => {};
export const ikonKini = () => ikon;
export const bilaIkon = (fn) => { maklum = fn; };
const salah = (m) => { $('i3-salah').textContent = m; $('i3-salah').hidden = !m; };

/** Bina semula tapak mengikut bentuk yang dipilih, kemudian lukis. */
function bentukkan() {
  if (!asas) return; t.tepi = t.bentuk === 'petak' && !t.bucu ? 0.3 : 1; data = ubahBentuk(asas, t); alat()?.data(data);
  for (const r of document.querySelectorAll('[name=i3bentuk]')) r.checked = r.value === t.bentuk;
  for (const r of document.querySelectorAll('[name=i3bucu]')) r.checked = Number(r.value) === t.bucu;
  $('i3-bucu').hidden = t.bentuk !== 'petak'; $('i3-tapak').hidden = t.bentuk === 'asal' || asas.adaTapak; $('i3-warnatapak').value = t.tapak; lukis();
}
function pasang(d, tetap) { asas = d; d.adaTapak = adaTapak(d); t = tetap || { ...ASAL, ...BENTUK, tapak: warnaTapak(d) }; }
function alat() { if (p && !p.hilang()) return p; p = pemapar(k); if (p && data) p.data(data); return p; }
function lukis() {
  kongsi?.semula(); for (const n of LARAS) $(`i3-${n}`).value = t[n];
  bingkai ||= requestAnimationFrame(() => { bingkai = 0; if (data) alat()?.lukis(t, 360, false); });
  clearTimeout(halus); halus = setTimeout(() => { if (data) alat()?.lukis(t, Math.min(800, Math.round((k.clientWidth || 340) * Math.min(2, devicePixelRatio || 1))), true); }, 130); // licinkan bila jari berhenti
}
function papar() {
  $('i3-kosong').hidden = !!ikon; $('i3-kerja').hidden = !ikon; $('jana').dataset.lain = ikon ? '1' : ''; if (!ikon) delete $('jana').dataset.lain;
  $('i3-pentas').classList.toggle('petak-petak-latar', latar() === 'lutsinar'); maklum();
}
const latar = () => document.querySelector('[name=i3latar]:checked').value;
async function buat() {
  const g = await alat().gambar(t, SISI); if (latar() === 'lutsinar') return [{ blob: await keBlob(g, 'image/png'), nama: 'ikon-3d.png' }];
  const o = Object.assign(document.createElement('canvas'), { width: SISI, height: SISI }), c = o.getContext('2d'); c.fillStyle = '#fff'; c.fillRect(0, 0, SISI, SISI); c.drawImage(g, 0, 0); return [{ blob: await keBlob(o, 'image/png'), nama: 'ikon-3d.png' }];
}
const kongsi = pasangKongsi($('i3-kongsi'), buat);
$('i3-turun').onclick = async () => {
  const b = $('i3-turun'); b.disabled = true; b.textContent = tr('Menyediakan'); salah('');
  try { const [{ blob, nama }] = await buat(); muatTurun(blob, nama); } catch (e) { console.warn(e); salah(tr('Tak menjadi. Cuba lagi.')); }
  b.disabled = false; b.textContent = tr('Muat turun');
};
$('ai-ikon').onchange = async (e) => {
  const f = e.target.files[0]; e.target.value = ''; if (!f) return; const no = ++nombor, b = $('ai-ikon').parentElement.firstChild; salah(''); b.textContent = tr('Sedang dibina');
  try {
    const baru = await sediaIkon(f); await new Promise((r) => requestAnimationFrame(() => setTimeout(r))); const d = bina(baru.besar, baru.kasar); if (no !== nombor) return;
    pasang(d); data = d; ikon = baru;
    if (!alat()) { salah(tr('Pelayar ini tak menyokong paparan 3D. Cuba Chrome terkini, atau guna versi AI.')); }
    papar(); bentukkan();
  } catch (r) { console.warn(r); salah(tr('Gambar ini tak dapat dibuka. Cuba JPG, PNG atau WebP.')); }
  b.textContent = tr('Pilih gambar ikon');
};
export function buangIkon() { nombor++; ikon = asas = data = null; salah(''); papar(); }
export function pulihIkon(x) { if (!x) return; ikon = x; pasang(bina(x.besar, x.kasar), t); papar(); bentukkan(); }
$('ai-buangikon').onclick = buangIkon;
$('i3-asal').onclick = () => { t = { ...ASAL, ...BENTUK, tapak: warnaTapak(asas) }; bentukkan(); };
for (const r of document.querySelectorAll('[name=i3bentuk]')) r.onchange = () => { t.bentuk = r.value; bentukkan(); };
for (const r of document.querySelectorAll('[name=i3bucu]')) r.onchange = () => { t.bucu = Number(r.value); bentukkan(); };
let tunda = 0; $('i3-warnatapak').oninput = (e) => { t.tapak = e.target.value; clearTimeout(tunda); tunda = setTimeout(bentukkan, 60); };
for (const n of LARAS) $(`i3-${n}`).oninput = (e) => { t[n] = Number(e.target.value); lukis(); };
for (const r of document.querySelectorAll('[name=i3latar]')) r.onchange = () => { kongsi.semula(); papar(); };
let mula = null; const had = (v, a) => Math.max(-a, Math.min(a, v));
k.onpointerdown = (e) => { if (e.button) return; mula = [e.clientX, e.clientY, t.pusing, t.condong]; k.setPointerCapture(e.pointerId); };
k.onpointermove = (e) => { if (!mula) return; t.pusing = had(mula[2] + (e.clientX - mula[0]) * 0.35, 60); t.condong = had(mula[3] + (e.clientY - mula[1]) * 0.35, 45); lukis(); };
k.onpointerup = k.onpointercancel = () => { mula = null; };
k.addEventListener('webglcontextlost', (e) => { e.preventDefault(); p = null; }); k.addEventListener('webglcontextrestored', () => { if (data) lukis(); });
