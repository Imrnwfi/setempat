// Tekan lama, kemudian terus seret untuk susun senarai atau grid. Semasa menyeret hanya `order` berubah, supaya sentuhan tak terputus.
let aktif = null;
export const sedangSeret = () => !!aktif;
/** item: pemilih CSS item yang boleh diseret (perlu data-id). boleh(): benarkan sekarang? mula(): seretan bermula. selesai(senarai id): dipanggil hanya jika susunan berubah. */
export function pasangSeret(wadah, { item, boleh, mula, selesai }) {
  let masa = 0, awal = null, tekan = false, gulung = 0;
  const henti = () => { clearTimeout(masa); masa = 0; }, semua = () => [...wadah.querySelectorAll(item)];
  const susun = () => aktif.s.forEach((e, i) => { e.style.order = i; });
  function angkat(e, a) {
    masa = 0; if (!a.isConnected || !boleh()) return; const r = a.getBoundingClientRect(), s = semua(); if (s.length < 2) return;
    aktif = { a, p: e.pointerId, s, dulu: s.map((x) => x.dataset.id).join(), dx: awal[0] - r.left, dy: awal[1] - r.top, x: awal[0], y: awal[1] }; tekan = true; susun(); a.classList.add('diseret'); wadah.classList.add('menyeret'); navigator.vibrate?.(15); mula?.(); letak(); gulung = requestAnimationFrame(tepi);
  }
  function letak() {
    const { a, s, dx, dy, x, y } = aktif, r = wadah.getBoundingClientRect(), kiri = x - r.left - dx, atas = y - r.top - dy, cx = kiri + a.offsetWidth / 2, cy = atas + a.offsetHeight / 2, i = s.indexOf(a); let ke = i;
    if (s.every((b) => b.offsetLeft === a.offsetLeft)) s.forEach((b, j) => { const t = b.offsetTop + b.offsetHeight / 2; if (j < i && cy < t) ke = Math.min(ke, j); else if (j > i && cy > t) ke = Math.max(ke, j); });
    else { const j = s.findIndex((b) => b !== a && Math.abs(cx - b.offsetLeft - b.offsetWidth / 2) < b.offsetWidth * 0.4 && Math.abs(cy - b.offsetTop - b.offsetHeight / 2) < b.offsetHeight * 0.4); if (j >= 0) ke = j; }
    if (ke !== i) {
      const lama = new Map(s.map((b) => [b, [b.offsetLeft, b.offsetTop]])); s.splice(i, 1); s.splice(ke, 0, a); susun();
      if (!matchMedia('(prefers-reduced-motion: reduce)').matches) for (const b of s) { const [p, q] = lama.get(b), u = p - b.offsetLeft, v = q - b.offsetTop; if (b !== a && (u || v)) b.animate([{ translate: `${u}px ${v}px` }, { translate: '0 0' }], { duration: 170, easing: 'ease-out' }); }
    }
    a.style.translate = `${kiri - a.offsetLeft}px ${atas - a.offsetTop}px`;
  }
  function tepi() { // skrol sendiri bila item dibawa ke tepi skrin
    if (!aktif) return; const y = aktif.y, atas = 100, bawah = innerHeight - 170, v = y < atas ? (y - atas) / 8 : y > bawah ? (y - bawah) / 8 : 0, dulu = scrollY; if (v) { scrollBy(0, Math.max(-14, Math.min(14, v))); if (scrollY !== dulu) letak(); } gulung = requestAnimationFrame(tepi);
  }
  function lepas(batal) {
    henti(); if (!aktif) return; cancelAnimationFrame(gulung); const { a, s, dulu } = aktif, id = s.map((x) => x.dataset.id); aktif = null; a.style.translate = ''; a.classList.remove('diseret'); wadah.classList.remove('menyeret'); setTimeout(() => { tekan = false; }, 60);
    if (batal) for (const x of s) x.style.order = ''; selesai(batal || id.join() === dulu ? null : id, a.dataset.id);
  }
  wadah.addEventListener('pointerdown', (e) => { const a = e.target.closest(item); if (!a || e.button || aktif || !e.isPrimary || !boleh()) return; awal = [e.clientX, e.clientY]; henti(); masa = setTimeout(() => angkat(e, a), 420); });
  addEventListener('pointermove', (e) => {
    if (masa && Math.hypot(e.clientX - awal[0], e.clientY - awal[1]) > 10) henti();
    if (aktif && e.pointerId === aktif.p && wadah.contains(aktif.a)) { aktif.x = e.clientX; aktif.y = e.clientY; letak(); }
  });
  for (const n of ['pointerup', 'pointercancel']) addEventListener(n, (e) => { henti(); if (aktif && e.pointerId === aktif.p && wadah.contains(aktif.a)) lepas(n === 'pointercancel'); });
  addEventListener('hashchange', () => { if (aktif && wadah.contains(aktif.a)) lepas(true); });
  wadah.addEventListener('touchmove', (e) => { if (aktif && e.cancelable) e.preventDefault(); }, { passive: false }); // halaman tak ikut diskrol
  wadah.addEventListener('contextmenu', (e) => { if (masa || tekan) e.preventDefault(); });
  wadah.addEventListener('dragstart', (e) => e.preventDefault());
  wadah.addEventListener('click', (e) => { if (tekan) { e.preventDefault(); e.stopPropagation(); } }, true);
}
