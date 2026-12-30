import { t as tr, pasangBahasa } from './bahasa.js';
import { $ } from './util.js';
import { bukaLatar, modLatar } from './latar.js';
import { bukaKeGambar } from './video.js';
import { jagaVersi, lapang } from './kemaskini.js';
import { ambilTerima, iaVideo } from './terima.js';
import { tukarSkrin } from './gerakan.js';
import { masukPetak } from './sentuhan.js';
import './susun.js';
import './teks.js';
import './tag.js';
import './huraian.js';
import './jana.js';
import { modInvois } from './invois.js';
import { modNoise } from './noise.js';
import { modRakam } from './rakam.js';
import { modSuara } from './suara-ai.js';
import { ingatSalinan, modTetapan } from './tetapan.js';
import { modJadual, ringkasHari } from './jadual.js';
import { modBerita } from './berita.js';
import { modBalas } from './balas.js';
import { bilKalendar, modKalendar } from './kalendar.js';
import { bukaSensor } from './sensor.js';
import { modPenyunting } from './thumbnail.js';
import './jaga.js';

const ALAT = {
  utama: { tajuk: 'Setempat', seksyen: 'utama', warna: '#FFFFFF' },
  latar: { tajuk: tr('Buang latar gambar'), seksyen: 'latar', warna: '#1747D1' },
  'latar-video': { tajuk: tr('Buang latar video'), seksyen: 'latar', warna: '#0B1F5E' },
  video: { tajuk: tr('Video ke gambar'), seksyen: 'video', warna: '#F2BE3A' },
  teks: { tajuk: tr('Teks ke .txt'), seksyen: 'teks', warna: '#A9C4FF' },
  terima: { tajuk: tr('Video dari galeri'), seksyen: 'terima', warna: '#0B1F5E' },
  thumbnail: { tajuk: tr('Thumbnail YouTube'), seksyen: 'thumbnail', warna: '#F28C38' },
  poster: { tajuk: tr('Poster TikTok'), seksyen: 'thumbnail', warna: '#F4A6C1' },
  huraian: { tajuk: tr('Description YouTube'), seksyen: 'huraian', warna: '#1F6B4C' },
  sensor: { tajuk: tr('Auto Sensor'), seksyen: 'sensor', warna: '#8FD9C0' },
  jana: { tajuk: tr('Jana Gambar'), seksyen: 'jana', warna: '#7A2E4D' },
  invois: { tajuk: tr('Invoice'), seksyen: 'invois', warna: '#C5D86D' },
  noise: { tajuk: tr('Buang Noise'), seksyen: 'noise', warna: '#0F6E7C' },
  rakam: { tajuk: tr('Rakam Suara'), seksyen: 'rakam', warna: '#5A3E9E' },
  suara: { tajuk: tr('Suara AI'), seksyen: 'suara', warna: '#CDB8F5' },
  jadual: { tajuk: tr('Urus Konten'), seksyen: 'jadual', warna: '#FFFFFF' },
  berita: { tajuk: tr('Berita'), seksyen: 'berita', warna: '#A5E3EE' },
  balas: { tajuk: tr('Balas Komen'), seksyen: 'balas', warna: '#59301F' },
  kalendar: { tajuk: tr('Kalendar'), seksyen: 'kalendar', warna: '#E4E7EC', malam: '#14161B' },
  tetapan: { tajuk: tr('Tetapan'), seksyen: 'tetapan', warna: '#D5D9E0' },
  tag: { tajuk: tr('Tag YouTube'), seksyen: 'tag', warna: '#C9352A' },
};

const GELAP = matchMedia('(prefers-color-scheme: dark)');
GELAP.addEventListener('change', () => laluan());

function laluan() {
  const penuh = location.hash.slice(1), n = penuh.split('/')[0], id = Object.hasOwn(ALAT, n) ? n : 'utama', a = ALAT[id];
  for (const s of document.querySelectorAll('main > section')) s.hidden = s.id !== a.seksyen;
  document.body.dataset.alat = id;
  $('tajuk').textContent = a.tajuk;
  document.title = id === 'utama' ? tr('Setempat: alat fail dalam pelayar') : `${a.tajuk}, Setempat`;
  document.querySelector('meta[name=theme-color]').content = GELAP.matches && (a.malam || a.warna === '#FFFFFF') ? a.malam || '#0A1024' : a.warna;
  if (a.seksyen === 'latar') modLatar(id === 'latar-video' ? 'video' : 'gambar');
  if (a.seksyen === 'thumbnail') modPenyunting(id, laluan.akhir === id);
  if (id === 'utama') { ingatSalinan(); ringkasHari(); bilKalendar(); } modRakam(id === 'rakam'); modSuara(id === 'suara'); modJadual(id === 'jadual'); modBerita(id === 'berita'); modBalas(id === 'balas'); modKalendar(id === 'kalendar'); modTetapan(id === 'tetapan'); modNoise(id === 'noise'); modInvois(id === 'invois');
  if (laluan.akhir === 'tetapan' && id !== 'tetapan') laluan.dari = id; else if (id !== laluan.dari) laluan.dari = ''; // dibuka dari Tetapan: butang kembali membawa ke sana semula
  document.querySelector('.balik').href = laluan.dari === id && id !== 'utama' ? '#tetapan' : location.hash.includes('/') && id !== 'utama' ? `#${id}` : '#utama';
  if (id !== laluan.akhir) scrollTo(0, 0);
  laluan.akhir = id;
}
// Fail dikongsi dari galeri: gambar terus dibuka, video perlu pilih alat dahulu.
async function bukaTerima() {
  const pergi = (alat) => { history.replaceState(null, '', '#' + alat); laluan(); };
  const f = await ambilTerima();
  if (location.hash !== '#terima') return;
  if (!f) { pergi('utama'); return; }
  if (!iaVideo(f)) { pergi('latar'); bukaLatar(f); return; }
  $('r-nama').textContent = f.name;
  $('r-pilih').hidden = false;
  $('r-latar').onclick = () => { pergi('latar-video'); bukaLatar(f); };
  $('r-gambar').onclick = () => { pergi('video'); bukaKeGambar(f); };
  $('r-sensor').onclick = () => { pergi('sensor'); bukaSensor(f); };
}
function tukar() {
  const n = location.hash.slice(1).split('/')[0], id = Object.hasOwn(ALAT, n) ? n : 'utama', lama = laluan.akhir, jalan = () => { laluan(); if (location.hash === '#terima') bukaTerima(); };
  if (!lama || id === lama) jalan(); else tukarSkrin(id === 'utama' || (id === 'tetapan' && lama !== 'utama') ? 'balik' : 'maju', jalan, lama === 'utama' ? id : id === 'utama' ? lama : '');
}
document.querySelector('.balik').addEventListener('click', (e) => { if (history.state?.reka) { e.preventDefault(); history.back(); } }); // sama seperti butang back telefon, jadi tiada skrin berulang
addEventListener('hashchange', tukar);
tukar(); masukPetak();

// Seret dan lepas fail di komputer
for (const [id, buka] of [['latar', bukaLatar], ['sensor', bukaSensor], ['video', bukaKeGambar]]) {
  const s = $(id);
  s.addEventListener('dragover', (e) => { e.preventDefault(); s.classList.add('jatuh'); });
  s.addEventListener('dragleave', (e) => { if (!s.contains(e.relatedTarget)) s.classList.remove('jatuh'); });
  s.addEventListener('drop', (e) => { e.preventDefault(); s.classList.remove('jatuh'); const f = e.dataTransfer.files[0]; if (f) buka(f); });
}

pasangBahasa(() => !lapang());
jagaVersi();
globalThis.setempatSedia?.(); // js/awal.js: app berjaya dibuka, skrin pemulihan tak diperlukan
