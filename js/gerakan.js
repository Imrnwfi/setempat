// Gerakan dalam app: peralihan skrin, borang yang boleh ditarik, leret antara tab, senarai yang bergerak lembut dan angka yang mengira naik.
// Semuanya dimatikan jika telefon ditetapkan untuk kurangkan animasi.
const KURANG = matchMedia('(prefers-reduced-motion: reduce)'), LEMBUT = 'cubic-bezier(.2,.8,.2,1)';
export const tenang = () => KURANG.matches;

/* ---------- Peralihan skrin ---------- */
let dariPelayar = false; addEventListener('popstate', (e) => { dariPelayar = !!e.hasUAVisualTransition; }); // pelayar sudah menganimasikan gerak kembali
/** Tukar skrin dengan gelongsor. arah: 'maju' atau 'balik'. Pelayar lama terus bertukar tanpa animasi. */
export function tukarSkrin(arah, fn) {
  const sudah = dariPelayar; dariPelayar = false; if (sudah || tenang() || !document.startViewTransition || document.hidden) { fn(); return; }
  document.documentElement.dataset.arah = arah; const t = document.startViewTransition(fn); for (const p of [t.ready, t.finished, t.updateCallbackDone]) p.catch((e) => { if (e?.name !== 'AbortError' && e?.name !== 'InvalidStateError') console.warn(e); });
}
/** Panel masuk sedikit dari sisi. n positif: dari kanan. */
export function masukSisi(e, n) { if (!tenang() && n) e.animate([{ translate: `${Math.sign(n) * 36}px 0`, opacity: 0.2 }, { translate: '0 0', opacity: 1 }], { duration: 220, easing: LEMBUT }); }

/* ---------- Leret antara tab ---------- */
const bolehSkrol = (e, had) => { for (let x = e; x && x !== had; x = x.parentElement) if (x.scrollWidth > x.clientWidth + 4 && /auto|scroll/.test(getComputedStyle(x).overflowX)) return true; return false; };
/** fn(1) bila dileret ke kiri (tab seterusnya), fn(-1) ke kanan. Kawasan yang ada leretan sendiri dan tepi skrin diabaikan. */
export function leretTab(bekas, kecuali, fn) {
  let m = null; const buang = () => { m = null; };
  bekas.addEventListener('touchstart', (e) => { const t = e.touches[0]; m = e.touches.length === 1 && t.clientX > 24 && t.clientX < innerWidth - 24 && !e.target.closest(`dialog,input,select,textarea,${kecuali}`) && !bolehSkrol(e.target, bekas) ? [t.clientX, t.clientY, e.timeStamp] : null; }, { passive: true });
  bekas.addEventListener('touchmove', (e) => { if (m && (e.touches.length > 1 || (Math.abs(e.touches[0].clientY - m[1]) > 45))) buang(); }, { passive: true });
  bekas.addEventListener('touchcancel', buang); bekas.addEventListener('touchend', (e) => { if (!m) return; const t = e.changedTouches[0], dx = t.clientX - m[0], dy = t.clientY - m[1], lama = e.timeStamp - m[2]; m = null; if (Math.abs(dx) > 64 && Math.abs(dx) > Math.abs(dy) * 2 && lama < 700) { if (e.cancelable) e.preventDefault(); fn(dx < 0 ? 1 : -1); } }, { passive: false });
}

/* ---------- Tarik borang ke bawah untuk tutup ---------- */
// Hanya dari bahagian tajuk, supaya skrol dan medan dalam borang tak terganggu.
let tarik = null;
document.addEventListener('touchstart', (e) => {
  const d = e.target.closest?.('dialog.lembar[open]'); tarik = null; if (!d || e.touches.length > 1 || innerWidth >= 860 || e.target.closest('input,textarea,select,button,a')) return;
  const t = e.touches[0]; if (d.scrollTop <= 0 && t.clientY - d.getBoundingClientRect().top < 64) tarik = { d, y: t.clientY, n: 0, masa: e.timeStamp };
}, { passive: true });
document.addEventListener('touchmove', (e) => { if (!tarik) return; tarik.n = Math.max(0, e.touches[0].clientY - tarik.y); if (e.cancelable) e.preventDefault(); tarik.d.style.transition = 'none'; tarik.d.style.translate = `0 ${tarik.n}px`; }, { passive: false });
const lepas = (e) => {
  if (!tarik) return; const { d, n, masa } = tarik; tarik = null; const tutup = e.type === 'touchend' && (n > 110 || (n > 40 && n / (e.timeStamp - masa) > 0.6));
  void d.offsetHeight; d.style.transition = ''; if (tutup && d.dispatchEvent(new Event('cancel', { cancelable: true }))) d.close(); d.style.translate = '';
};
document.addEventListener('touchend', lepas); document.addEventListener('touchcancel', lepas);

/* ---------- Senarai bergerak lembut ---------- */
/** Jalankan fn yang melukis semula senarai. Item yang kekal meluncur ke tempat baharu; yang hilang mengecil di tempat lama. Item dikenal melalui data-id. */
export function susunLembut(bekas, fn) {
  const dalam = bekas.offsetParent !== null && !tenang() ? [...bekas.querySelectorAll('[data-id]')] : []; if (!dalam.length || dalam.length > 200) { fn(); return; }
  const kunci = (e) => { const k = e.parentElement.closest('[data-id]'); return `${k ? k.dataset.id : ''}/${e.dataset.id}`; }, lama = new Map(dalam.map((e) => [kunci(e), [e, e.getBoundingClientRect()]])), nampak = (r) => r.bottom > 0 && r.top < innerHeight && r.width > 0; fn();
  const baharu = new Map([...bekas.querySelectorAll('[data-id]')].map((e) => [kunci(e), e])), beza = new Map();
  for (const [k, e] of baharu) { const l = lama.get(k); if (!l) continue; const r = e.getBoundingClientRect(); beza.set(e, [l[1].left - r.left, l[1].top - r.top, nampak(l[1]) || nampak(r)]); }
  for (const [e, [x, y, ada]] of beza) { const p = beza.get(e.parentElement.closest('[data-id]')) || [0, 0], dx = x - p[0], dy = y - p[1]; if (ada && (Math.abs(dx) > 1 || Math.abs(dy) > 1)) e.animate([{ translate: `${dx}px ${dy}px` }, { translate: '0 0' }], { duration: 240, easing: LEMBUT }); }
  const induk = (k) => (k.startsWith('/') ? '' : `/${k.slice(0, k.lastIndexOf('/'))}`), rumah = bekas.closest('section.alat') || document.body;
  for (const [k, [e, r]] of lama) if (!baharu.has(k) && nampak(r) && !(induk(k) && !baharu.has(induk(k)))) {
    e.setAttribute('aria-hidden', 'true'); e.inert = true; delete e.dataset.id; for (const x of e.querySelectorAll('[data-id],[id]')) { delete x.dataset.id; x.removeAttribute('id'); } e.removeAttribute('id');
    Object.assign(e.style, { position: 'fixed', zIndex: 3, left: `${r.left}px`, top: `${r.top}px`, width: `${r.width}px`, height: `${r.height}px`, margin: 0, boxSizing: 'border-box', pointerEvents: 'none', listStyle: 'none' }); rumah.append(e);
    const a = e.animate([{ opacity: 1, scale: 1 }, { opacity: 0, scale: 0.92 }], { duration: 200, easing: 'ease-out', fill: 'forwards' }); a.onfinish = a.oncancel = () => e.remove(); setTimeout(() => e.remove(), 400);
  }
}

/* ---------- Angka dan graf ---------- */
/** Nombor dalam teks akhir pada pecahan p, dengan pemisah di tempat yang sama: 12,4 atau 1,234. */
export function nomborPada(teks, p) {
  return teks.replace(/\d[\d.,]*\d|\d/, (s) => {
    const n = Math.round(Number(s.replace(/\D/g, '')) * p); let d = String(n).padStart(s.replace(/\D/g, '').length, '0'), h = ''; for (const c of s) if (/\d/.test(c)) { h += d[0]; d = d.slice(1); } else h += c;
    return h.replace(/^(?:0[.,]?)+(?=\d{3}(?:\D|$))|^0+(?=\d)/, '');
  });
}
/** Angka mengira naik sekali daripada sifar kepada nilai yang sudah dipapar. Jika bahagian itu dilukis semula di tengah jalan dengan nilai yang sama, kiraan diteruskan. */
export function kiraNaik(pilih) {
  if (tenang()) return; const cari = () => [...(document.querySelector(pilih)?.childNodes || [])].find((x) => x.nodeType === 3 && /\d/.test(x.data)), awal = cari(); if (!awal) return; const akhir = awal.data, mula = performance.now(); let kini = akhir;
  const langkah = (m) => { const t = cari(); if (!t || (t.data !== kini && t.data !== akhir)) return; const p = Math.min(1, Math.max(0, m - mula) / 600); kini = t.data = p < 1 ? nomborPada(akhir, 1 - (1 - p) ** 3) : akhir; if (p < 1) requestAnimationFrame(langkah); }; requestAnimationFrame(langkah);
  setTimeout(() => { const t = cari(); if (t && t.data === kini) t.data = akhir; }, 900); // jika tab disorok di tengah jalan
}
/** Bar dan garis tumbuh sekali (gaya.css, .hidup). */
const jamHidup = new WeakMap(); export function tumbuh(e) { if (tenang()) return; clearTimeout(jamHidup.get(e)); e.classList.remove('hidup'); void e.offsetWidth; e.classList.add('hidup'); jamHidup.set(e, setTimeout(() => e.classList.remove('hidup'), 800)); }

/** Gambar dari internet muncul perlahan selepas siap dimuat. */
export function pudar(img) { if (img.complete || tenang()) return img; img.classList.add('belum'); img.addEventListener('load', () => img.classList.remove('belum'), { once: true }); return img; }
