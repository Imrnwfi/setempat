// Menu pilihan Setempat: menggantikan menu asal telefon. <select> kekal sebagai sumber nilai, jadi kod lain tak berubah.
const TANDA = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12.5L10 17.5L19.5 7"/></svg>';
let terbuka = null;
export const tutupMenu = () => terbuka?.();
export function hiasMenu(pilih) {
  const bungkus = pilih.parentElement, nama = pilih.getAttribute('aria-label'), b = document.createElement('button'), m = document.createElement('div');
  b.type = 'button'; b.className = 'pl-butang'; b.setAttribute('aria-haspopup', 'listbox'); b.setAttribute('aria-expanded', 'false'); m.className = 'pl-menu'; m.hidden = true; m.setAttribute('role', 'listbox'); m.setAttribute('aria-label', nama);
  const segar = () => { const t = pilih.selectedOptions[0]?.textContent || ''; b.textContent = t; b.setAttribute('aria-label', `${nama}, ${t}`); };
  const luar = (e) => { if (!bungkus.contains(e.target)) tutup(); };
  function tutup(fokus) { if (m.hidden) return; m.hidden = true; b.setAttribute('aria-expanded', 'false'); terbuka = null; removeEventListener('pointerdown', luar, true); if (fokus) b.focus({ preventScroll: true }); }
  function buka() {
    terbuka?.(); m.replaceChildren(...[...pilih.options].filter((o) => !o.disabled).map((o) => {
      const i = document.createElement('button'), s = document.createElement('span'); i.type = 'button'; i.setAttribute('role', 'option'); i.setAttribute('aria-selected', o.selected); i.dataset.nilai = o.value; i.innerHTML = TANDA; s.textContent = o.textContent; i.prepend(s);
      i.onclick = () => { const beza = pilih.value !== o.value; pilih.value = o.value; segar(); tutup(true); if (beza) pilih.dispatchEvent(new Event('change')); }; return i;
    }));
    m.hidden = false; m.classList.remove('kanan', 'ke-atas'); const q = m.getBoundingClientRect(), bawah = document.getElementById('j-nav')?.getBoundingClientRect().top || innerHeight; // elak terlindung di tepi skrin atau di bawah bar navigasi
    m.classList.toggle('kanan', q.right > document.documentElement.clientWidth - 8); m.classList.toggle('ke-atas', q.bottom > bawah - 8 && b.getBoundingClientRect().top > q.height + 16);
    b.setAttribute('aria-expanded', 'true'); terbuka = tutup; addEventListener('pointerdown', luar, true); m.querySelector('[aria-selected=true]')?.focus({ preventScroll: true });
  }
  b.onclick = () => { if (m.hidden) buka(); else tutup(); };
  bungkus.onkeydown = (e) => {
    if (e.key === 'Escape' && !m.hidden) { e.stopPropagation(); tutup(true); return; }
    if (e.key === 'Tab') { tutup(); return; } const arah = { ArrowDown: 1, ArrowUp: -1 }[e.key]; if (!arah) return; e.preventDefault(); if (m.hidden) { buka(); return; }
    const s = [...m.children]; s[(s.indexOf(document.activeElement) + arah + s.length) % s.length].focus();
  };
  pilih.hidden = true; pilih.tabIndex = -1; bungkus.append(b, m); segar(); pilih.addEventListener('setempat-menu', segar); // pilihan ditukar oleh kod
}
