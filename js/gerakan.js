// Gerakan dalam app: peralihan skrin, borang yang boleh ditarik, leret antara tab, senarai yang bergerak lembut dan angka yang mengira naik.
// Semuanya dimatikan jika telefon ditetapkan untuk kurangkan animasi.
const KURANG = matchMedia('(prefers-reduced-motion: reduce)'), LEMBUT = 'cubic-bezier(.2,.8,.2,1)';
export const tenang = () => KURANG.matches;

/* ---------- Peralihan skrin ---------- */
let dariPelayar = false; addEventListener('popstate', (e) => { dariPelayar = !!e.hasUAVisualTransition; }); // pelayar sudah menganimasikan gerak kembali
/** Tukar skrin. Dari petak: petak itu mengembang jadi skrin, dan menguncup semula bila balik. Selain itu skrin menggelongsor. Pelayar lama terus bertukar tanpa animasi. */
let jalan = null; // peralihan yang sedang berjalan
export function tukarSkrin(arah, fn, alat) {
  const sudah = dariPelayar; dariPelayar = false; if (jalan || sudah || tenang() || !document.startViewTransition || document.hidden) { fn(); return; } // peralihan yang sedang berjalan dibiar tamat sendiri; memotongnya pernah meranapkan Chrome
  const h = document.documentElement, petak = alat && document.querySelector(`.petak-petak a[href="#${alat}"]`), kepala = document.querySelector('.atas'), maju = arah === 'maju', W = innerWidth, H = innerHeight;
  const kotak = () => { const r = petak.getBoundingClientRect(); return `inset(${Math.max(0, r.top)}px ${Math.max(0, W - r.right)}px ${Math.max(0, H - r.bottom)}px ${Math.max(0, r.left)}px)`; }, nama = (e, n) => { e.style.viewTransitionName = n; };
  const atas = scrollY < kepala.offsetHeight, k = maju && petak ? kotak() : ''; for (const e of document.querySelectorAll('.atas,.petak-petak a')) if (e.style.viewTransitionName) nama(e, ''); // sisa peralihan yang dipintas
  if (k) h.style.setProperty('--petak', k); h.dataset.arah = petak ? (maju ? 'kembang' : 'kuncup') : arah; if (petak) nama(maju ? petak : kepala, maju || atas ? 'petak' : '');
  const t = document.startViewTransition(() => { fn(); if (!petak) return; if (maju) { nama(petak, ''); nama(kepala, 'petak'); } else { nama(kepala, ''); if (atas) nama(petak, 'petak'); h.style.setProperty('--petak', kotak()); } }); jalan = t; t.finished.finally(() => { if (jalan === t) jalan = null; }).catch(() => {});
  if (petak) { // bingkai skrin alat membuka dari petak, atau menutup kepadanya
    t.finished.finally(() => { if (h.dataset.giliran === giliran) { nama(petak, ''); nama(kepala, ''); } }).catch(() => {}); const giliran = h.dataset.giliran = String(++bil);
  }
  for (const p of [t.ready, t.finished, t.updateCallbackDone]) p.catch((e) => { if (e?.name !== 'AbortError' && e?.name !== 'InvalidStateError') console.warn(e); });
}
let bil = 0;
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

/* ---------- Penanda tab meluncur ---------- */
// Segmen dengan latar lutsinar: pil yang sama meluncur di bawah teks. Butang pilihan biasa: warnanya mengisi dari arah pilihan lama.
const SEGMEN = '#py-segmen,#r-lihat,#g-susun'; let dulu = null;
const ingat = (e) => { const g = e.target.closest?.(`.pilih,${SEGMEN}`), r = g?.querySelector('input[type=radio]:checked'); dulu = r ? { g, span: r.nextElementSibling, x: r.nextElementSibling.getBoundingClientRect().left } : null; };
for (const n of ['pointerdown', 'keydown']) document.addEventListener(n, ingat, true);
document.addEventListener('change', (e) => {
  const d = dulu; dulu = null; if (!d || tenang() || e.target.type !== 'radio' || !d.g.contains(e.target)) return; const s = e.target.nextElementSibling, a = d.span; if (!s || s === a || !a.isConnected) return;
  const gaya = getComputedStyle(s), o = { duration: 200, easing: LEMBUT };
  if (d.g.matches(SEGMEN)) {
    const g = d.g.getBoundingClientRect(), p = a.getBoundingClientRect(), q = s.getBoundingClientRect(), i = document.createElement('i'); d.g.querySelector('.penanda')?.remove(); i.className = 'penanda';
    Object.assign(i.style, { left: `${q.left - g.left}px`, top: `${q.top - g.top}px`, width: `${q.width}px`, height: `${q.height}px`, borderRadius: gaya.borderRadius, background: gaya.backgroundColor }); d.g.prepend(i); d.g.classList.add('meluncur');
    const x = i.animate([{ translate: `${p.left - q.left}px 0`, width: `${p.width}px` }, { translate: '0 0', width: `${q.width}px` }], o); x.onfinish = x.oncancel = () => { i.remove(); if (!d.g.querySelector('.penanda')) d.g.classList.remove('meluncur'); }; return;
  }
  const w = gaya.backgroundColor, lain = getComputedStyle(a).backgroundColor, sama = { backgroundImage: `linear-gradient(${w},${w})`, backgroundRepeat: 'no-repeat', backgroundPosition: a.getBoundingClientRect().left < s.getBoundingClientRect().left ? '0 0' : '100% 0', backgroundColor: lain, borderColor: lain };
  s.animate([{ ...sama, backgroundSize: '0% 100%' }, { ...sama, backgroundSize: '100% 100%' }], o);
}, true);

/* ---------- Tarik ke bawah untuk kemas kini ---------- */
/** boleh(): tarikan dibenarkan sekarang. fn(): mulakan kemas kini. Penunjuk keluar di bawah kepala skrin dan berpusing selagi sibuk(). */
export function tarikSegar(bekas, boleh, fn, sibuk) {
  const HAD = 64, i = document.createElement('div'); i.id = 'tarik-segar'; i.setAttribute('aria-hidden', 'true'); i.innerHTML = '<svg viewBox="0 0 24 24"><path d="M19.4 13.2A7.5 7.5 0 1 1 17.6 6.9L20 9.2M20 4.4V9.2H15.2"/></svg>'; i.hidden = true; document.body.append(i); let m = null;
  const letak = (n) => { i.style.translate = `-50% ${Math.min(n, HAD + 14)}px`; i.style.opacity = Math.min(1, n / HAD); i.firstChild.style.rotate = `${n * 3}deg`; i.classList.toggle('cukup', n >= HAD); };
  const tutup = () => { i.classList.remove('pusing', 'cukup'); i.style.transition = ''; i.style.translate = '-50% 0'; i.style.opacity = 0; setTimeout(() => { if (!m && !i.classList.contains('pusing')) i.hidden = true; }, 220); };
  bekas.addEventListener('touchstart', (e) => { const t = e.touches[0]; m = e.touches.length === 1 && scrollY <= 0 && !i.classList.contains('pusing') && !e.target.closest('dialog,input,select,textarea,.r-svg') && boleh() ? { x: t.clientX, y: t.clientY, n: 0, sah: false } : null; }, { passive: true });
  bekas.addEventListener('touchmove', (e) => {
    if (!m) return; const t = e.touches[0], dx = t.clientX - m.x, dy = t.clientY - m.y; if (!m.sah) { if (Math.abs(dx) > 10 && Math.abs(dx) > dy) { m = null; return; } if (dy < -4 || scrollY > 0) { m = null; return; } if (dy < 8) return; m.sah = true; i.hidden = false; i.style.transition = 'none'; }
    if (e.cancelable) e.preventDefault(); m.n = Math.max(0, (dy - 8) * 0.5); letak(m.n);
  }, { passive: false });
  const lepas = (e) => { const x = m; m = null; if (!x?.sah) return; if (e.type === 'touchend' && x.n >= HAD) { i.style.transition = ''; i.style.translate = `-50% ${HAD}px`; i.classList.add('pusing'); fn(); const mula = performance.now(), semak = setInterval(() => { if (performance.now() - mula > 500 && !sibuk()) { clearInterval(semak); tutup(); } }, 150); } else tutup(); };
  bekas.addEventListener('touchend', lepas); bekas.addEventListener('touchcancel', lepas);
}

/* ---------- Tambahan yang timbul di sebelah angka ---------- */
export function timbul(e, teks) {
  const r = e.getBoundingClientRect(); if (tenang() || r.bottom < 0 || r.top > innerHeight || !r.width) return; const i = document.createElement('i'); i.className = 'timbul'; i.textContent = teks; i.setAttribute('aria-hidden', 'true'); e.append(i);
  const a = i.animate([{ opacity: 0, translate: '0 8px' }, { opacity: 1, translate: '0 0', offset: 0.14 }, { opacity: 1, translate: '0 0', offset: 0.8 }, { opacity: 0, translate: '0 -6px' }], { duration: 2400, easing: 'ease-out' }); a.onfinish = a.oncancel = () => i.remove();
}

/* ---------- Maklumat ditutup satu demi satu ---------- */
/** e: kotak penanda di atas gambar yang SUDAH ditutup. Cebisan asal dipapar di atasnya sekejap, kemudian pudar mengikut giliran. Gambar sebenar tak disentuh. */
export function dedah(kotak, sumber) {
  if (tenang() || !kotak.length) return; const jarak = Math.min(130, 1100 / kotak.length);
  kotak.forEach(([e, x, y, w, h], n) => {
    const s = Math.min(1, 480 / w), k = document.createElement('canvas'); k.className = 'asal'; k.width = Math.max(1, Math.round(w * s)); k.height = Math.max(1, Math.round(h * s)); k.getContext('2d').drawImage(sumber, x, y, w, h, 0, 0, k.width, k.height); e.append(k); const o = { duration: 260, delay: 350 + n * jarak, easing: 'ease-out', fill: 'both' };
    e.animate([{ scale: 1.06, outlineColor: 'transparent' }, { scale: 1 }], o); const a = k.animate([{ opacity: 1, filter: 'blur(0)' }, { opacity: 0, filter: 'blur(5px)' }], o); a.onfinish = a.oncancel = () => k.remove();
  });
}
