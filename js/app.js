import { $ } from './util.js';
import { bukaLatar } from './latar.js';
import { bukaKeGambar } from './video.js';
import './teks.js';

const ALAT = { latar: 'Buang latar', video: 'Video ke gambar', teks: 'Teks ke .txt' };

function laluan() {
  const id = ALAT[location.hash.slice(1)] ? location.hash.slice(1) : 'latar';
  for (const k of Object.keys(ALAT)) $(k).hidden = k !== id;
  for (const a of document.querySelectorAll('nav a')) {
    if (a.hash === '#' + id) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current');
  }
  $('tajuk').textContent = ALAT[id];
  document.title = `${ALAT[id]}, Setempat`;
  scrollTo(0, 0);
}
addEventListener('hashchange', laluan);
laluan();

// Seret dan lepas fail di komputer
for (const [id, buka] of [['latar', bukaLatar], ['video', bukaKeGambar]]) {
  const s = $(id);
  s.addEventListener('dragover', (e) => { e.preventDefault(); s.classList.add('jatuh'); });
  s.addEventListener('dragleave', (e) => { if (!s.contains(e.relatedTarget)) s.classList.remove('jatuh'); });
  s.addEventListener('drop', (e) => { e.preventDefault(); s.classList.remove('jatuh'); const f = e.dataTransfer.files[0]; if (f) buka(f); });
}

if ('serviceWorker' in navigator && isSecureContext) navigator.serviceWorker.register('sw.js').catch(console.warn);
