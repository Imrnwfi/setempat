// Tekan lama pada catatan, kemudian bawa ke hari lain dalam grid. Tahan pada anak panah untuk tukar bulan.
/** wadah: elemen yang boleh dimulakan. cari(sasaran): { teks, warna, elemen, tarikh } atau null. grid: sel ada data-t. anak: [[butang, arah]]. tukar(arah). lepas(barang, tarikh atau ''). */
export function pasangBawa({ wadah, cari, grid, anak, tukar, lepas }) {
  let masa = 0, awal = null, b = null, tekan = false, jam = 0, atasAnak = null, gulung = 0;
  const henti = () => { clearTimeout(masa); masa = 0; }, tanda = (e) => { if (b.sel === e) return; b.sel?.classList.remove('sasar'); b.sel = e; if (e) { e.classList.add('sasar'); navigator.vibrate?.(8); } };
  function angkat(e, x) {
    masa = 0; if (!x.elemen.isConnected) return; const h = document.createElement('div'); h.className = `kl-bawa ${x.warna}`; h.textContent = x.teks; h.setAttribute('aria-hidden', 'true'); document.body.append(h);
    b = { x, h, p: e.pointerId, sel: null, cx: awal[0], cy: awal[1] }; tekan = true; x.elemen.classList.add('dibawa'); grid.classList.add('menunggu'); navigator.vibrate?.(15); gerak(); gulung = requestAnimationFrame(tepi);
  }
  function gerak() {
    const { h, cx, cy } = b, kiri = Math.max(8, Math.min(innerWidth - h.offsetWidth - 8, cx - h.offsetWidth / 2)); h.style.translate = `${kiri}px ${cy - h.offsetHeight - 26}px`; // di atas jari supaya hari sasaran nampak
    const kena = document.elementFromPoint(cx, cy), sel = kena?.closest?.('[data-t]'); tanda(sel && grid.contains(sel) && sel.dataset.t !== b.x.tarikh ? sel : null);
    const a = anak.find(([e]) => e.contains(kena)) || null; if (a !== atasAnak) { atasAnak = a; clearInterval(jam); if (a) jam = setInterval(() => { tanda(null); const { elemen } = b.x; elemen.classList.add('hantu'); delete elemen.dataset.t; tukar(a[1]); if (!elemen.isConnected) grid.append(elemen); b.x.tarikh = ''; }, 650); } // elemen asal kekal dalam halaman supaya sentuhan tak terputus
  }
  function tepi() { if (!b) return; const v = b.cy < 80 ? (b.cy - 80) / 8 : b.cy > innerHeight - 60 ? (b.cy - innerHeight + 60) / 8 : 0; if (v) { const dulu = scrollY; scrollBy(0, Math.max(-12, Math.min(12, v))); if (scrollY !== dulu) gerak(); } gulung = requestAnimationFrame(tepi); }
  function habis(batal) {
    henti(); if (!b) return; const { x, h, sel } = b, t = batal ? '' : sel?.dataset.t || ''; cancelAnimationFrame(gulung); clearInterval(jam); atasAnak = null; tanda(null); b = null; h.remove(); x.elemen.classList.remove('dibawa', 'hantu'); grid.classList.remove('menunggu'); setTimeout(() => { tekan = false; }, 60); lepas(x, t);
  }
  for (const w of wadah) {
    w.addEventListener('pointerdown', (e) => { if (e.button || b || !e.isPrimary) return; const x = cari(e.target); if (!x) return; awal = [e.clientX, e.clientY]; henti(); masa = setTimeout(() => angkat(e, x), 420); });
    w.addEventListener('touchmove', (e) => { if (b && e.cancelable) e.preventDefault(); }, { passive: false }); w.addEventListener('touchend', (e) => { if (tekan) e.stopPropagation(); }); // leret bulan tak ikut berjalan
    w.addEventListener('contextmenu', (e) => { if (masa || tekan) e.preventDefault(); }); w.addEventListener('dragstart', (e) => e.preventDefault()); w.addEventListener('click', (e) => { if (tekan) { e.preventDefault(); e.stopPropagation(); } }, true);
  }
  addEventListener('pointermove', (e) => { if (masa && Math.hypot(e.clientX - awal[0], e.clientY - awal[1]) > 10) henti(); if (b && e.pointerId === b.p) { b.cx = e.clientX; b.cy = e.clientY; gerak(); } });
  addEventListener('pointerup', (e) => { if (b && e.pointerId === b.p) habis(false); else henti(); }); addEventListener('pointercancel', (e) => { if (b && e.pointerId === b.p) habis(true); else henti(); }); addEventListener('hashchange', () => habis(true)); addEventListener('keydown', (e) => { if (e.key === 'Escape') habis(true); });
}
export const sedangBawa = () => !!document.querySelector('.kl-bawa');
