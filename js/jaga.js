// Jaga data: minta pelayar jangan padam data app bila ruang telefon hampir penuh, dan tunjuk keadaannya dalam Tetapan.
import { t as tr } from './bahasa.js';
import { $, nombor } from './util.js';

const simpanan = navigator.storage; let diminta = false;
async function minta() { if (diminta || !simpanan?.persist) return; diminta = true; try { if (!await simpanan.persisted()) await simpanan.persist(); } catch { /* tak disokong */ } paparJaga(); }
export async function paparJaga() {
  const e = $('e-lindung'); if (!simpanan?.persisted) { e.hidden = true; return; } let ya = false, guna = 0; try { ya = await simpanan.persisted(); guna = (await simpanan.estimate?.())?.usage || 0; } catch { /* tak disokong */ }
  e.hidden = false; e.classList.toggle('ya', ya); e.textContent = `${ya ? tr('Data dilindungi. Browser tak akan padam sendiri walaupun telefon penuh.') : tr('Belum dilindungi. Pasang Setempat di Home screen, kemudian buka dari situ.')}${guna > 1e5 ? ` ${tr('Guna {0} MB.', nombor(guna / 1e6, guna < 1e7 ? 1 : 0))}` : ''}`;
}
// App yang dipasang: minta terus. Dalam browser biasa, tunggu sehingga pengguna menyimpan sesuatu, sebab sesetengah browser bertanya dahulu.
if (matchMedia('(display-mode: standalone)').matches) setTimeout(minta, 3000); addEventListener('setempat-ubah', minta);
