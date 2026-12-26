// Skrin kerja dan hasil dalam sesuatu alat ada laluan sendiri (#rakam/kerja), jadi butang back membawa ke skrin mula alat itu, bukan terus ke skrin utama.
// history.state.reka menandakan skrin sebelum ini ialah skrin mula alat yang sama (lihat juga app.js dan thumbnail.js).
import { t as tr } from './bahasa.js';

/**
 * ids: alat yang berkongsi skrin ini. dalam(keadaan): perlukah laluan sendiri? Asalnya semua kecuali 'mula'.
 * pulang(keadaan): kembali ke skrin mula. Pulangkan true jika sudah diuruskan; jika tidak, kerja disimpan sebagai "Sambung" pada skrin mula.
 */
export function pasangBalik(ids, seksyen, pulang = () => false, dalam = (k) => k !== 'mula') {
  const perlu = () => dalam(seksyen.dataset.keadaan); let tunggu = false, bar = null;
  const alat = () => { const n = location.hash.slice(1).split('/')[0]; return ids.includes(n) ? `#${n}` : ''; };
  function selaras() {
    const asas = alat(); if (tunggu || seksyen.hidden || !asas) return;
    if (perlu() && location.hash === asas) { location.hash = `${asas}/kerja`; history.replaceState({ reka: 1 }, ''); } else if (!perlu() && location.hash === `${asas}/kerja`) {
      if (history.state?.reka) { tunggu = true; history.back(); } else { history.replaceState(null, '', asas); document.querySelector('.balik').href = '#utama'; }
    }
  }
  function lepas() { if (!seksyen.dataset.tahan) return; delete seksyen.dataset.tahan; delete seksyen.dataset.lain; bar.hidden = true; }
  /** Kerja tak dibuang dan tak dihentikan; hanya skrinnya ditutup. dataset.lain menghalang app dimuat semula sendiri (kemaskini.js). */
  function tahan(k) {
    seksyen.dataset.keadaan = 'mula'; jaga.takeRecords(); if (k === 'ralat') return; seksyen.dataset.tahan = k; seksyen.dataset.lain = '1';
    if (!bar) {
      bar = document.createElement('div'); bar.className = 'a-sambung sambung-kerja'; const p = document.createElement('p'), b = document.createElement('button'); p.setAttribute('role', 'status'); b.type = 'button'; b.className = 'pautan'; b.textContent = tr('Sambung kerja');
      b.onclick = () => { const ke = seksyen.dataset.tahan; if (ke) { seksyen.dataset.keadaan = ke; scrollTo(0, 0); } }; bar.append(p, b); seksyen.querySelector('.bila-mula.timbun').prepend(bar);
    }
    for (const f of seksyen.querySelectorAll('input[type=file]')) f.value = ''; // supaya fail yang sama boleh dipilih semula
    bar.firstChild.textContent = k === 'kerja' ? tr('Kerja tadi masih berjalan.') : tr('Kerja tadi masih ada.'); bar.hidden = false; scrollTo(0, 0);
  }
  addEventListener('hashchange', (e) => {
    const kami = tunggu, asas = alat(), k = seksyen.dataset.keadaan; tunggu = false;
    if (!kami && asas && location.hash === asas && new URL(e.oldURL).hash === `${asas}/kerja` && perlu() && !pulang(k)) tahan(k);
    setTimeout(selaras); // skrin mungkin berubah semasa menunggu
  });
  const jaga = new MutationObserver((r) => { if (r.some((x) => x.attributeName === 'data-keadaan')) lepas(); selaras(); }); jaga.observe(seksyen, { attributeFilter: ['data-keadaan', 'hidden'] });
}
