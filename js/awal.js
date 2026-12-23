// Dijalankan sebelum paparan pertama: petak di skrin utama masuk berperingkat sekali bagi setiap kali app dibuka (js/sentuhan.js memulakannya).
try {
  if (['', '#', '#utama'].includes(location.hash) && !sessionStorage.getItem('setempat-masuk') && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
    document.documentElement.classList.add('masuk'); setTimeout(function () { document.documentElement.classList.remove('masuk'); }, 2500); // jika app gagal dimuat, petak tetap keluar
  }
  sessionStorage.setItem('setempat-masuk', '1');
} catch (e) { /* simpanan disekat: terus papar */ }

/* Pemulihan. Fail ini sengaja berdiri sendiri (tiada import), supaya ia tetap berjalan walaupun modul app rosak selepas satu kemas kini.
   Gagal kali pertama: salinan app dibuang dan dimuat semula sendiri. Gagal lagi: skrin pemulihan dengan versi sebelum ini dan simpan data. */
(function () {
  var siap = false, sebab = '', kotak = null, CUBA = 'setempat-cuba', en = false; try { en = localStorage.getItem('setempat-bahasa') === 'en'; } catch (e) { /* simpanan disekat */ }
  function t(ms, inggeris) { return en ? inggeris : ms; }
  function kerja() { return navigator.serviceWorker && navigator.serviceWorker.controller; }
  function hantar(m, had) { return new Promise(function (ok) { var k = kerja(); if (!k) { ok(false); return; } var c = new MessageChannel(); c.port1.onmessage = function (e) { ok(e.data); }; setTimeout(function () { ok(false); }, had || 5000); k.postMessage(m, [c.port2]); }); }
  /** Tunggu sehingga tiada sw.js yang sedang dipasang atau bertukar. Memuat semula pada saat ia bertukar boleh membuat laman tergantung. */
  window.setempatTenang = function () {
    return new Promise(function (ok) {
      if (!navigator.serviceWorker) { ok(); return; } var mula = Date.now(), lega = 0;
      (function semak() {
        navigator.serviceWorker.getRegistration().then(function (r) {
          lega = r && (r.installing || r.waiting || (r.active && r.active.state !== 'activated')) ? 0 : lega + 1; if (lega > 4 || Date.now() - mula > 12000) ok(); else setTimeout(semak, 100);
        }, ok);
      })();
    });
  };
  /** Dipanggil oleh js/app.js selepas skrin pertama siap. Selepas 15 saat tanpa masalah, versi ini disimpan sebagai versi yang baik. */
  window.setempatSedia = function () { siap = true; if (kotak) kotak.remove(); try { sessionStorage.removeItem(CUBA); } catch (e) { /* simpanan disekat */ } setTimeout(function () { hantar({ jenis: 'sihat' }); }, 15000); };
  addEventListener('error', function (e) {
    if (siap) return; var s = e.target; if (s && s !== window && !(s.tagName === 'SCRIPT' && /\/js\//.test(s.src))) return; // gambar yang gagal bukan masalah app
    sebab = sebab || String(e.message || 'fail tak dapat dimuat').slice(0, 160); setTimeout(gagal, 1200);
  }, true);
  setTimeout(function () { if (!siap) { sebab = sebab || 'lambat'; tunjuk(); } }, 25000);
  function gagal() {
    if (siap || kotak) return; var pertama = false; try { pertama = !sessionStorage.getItem(CUBA); sessionStorage.setItem(CUBA, '1'); } catch (e) { /* simpanan disekat */ }
    if (!pertama || !navigator.onLine || !window.caches) { tunjuk(); return; }
    // sw.js memuat turun semula semua fail. Jika ia tak menjawab, salinan dibuang supaya fail datang terus dari internet.
    window.setempatTenang().then(function () { return hantar({ jenis: 'segar' }, 20000); }).then(function (sudah) { if (sudah) location.reload(); else buangSalinan(); });
  }
  function buangSalinan() {
    caches.keys().then(function (k) { return Promise.all(k.filter(function (n) { return /^setempat-(v\d+|app-.*|penunjuk)$/.test(n); }).map(function (n) { return caches.delete(n); })); }).then(function () { location.reload(); }, tunjuk);
  }
  function data() { // salinan yang boleh dipulihkan dalam Tetapan. API key, token dan sambungan tak disertakan
    var d = { app: 'setempat', jenis: 'salinan', format: 1, masa: Date.now(), tetapan: {}, rekod: {} }, i, k; for (i = 0; i < localStorage.length; i++) { k = localStorage.key(i); if (/^setempat-/.test(k) && k !== 'setempat-ai' && !/key|selaras|peringatan/.test(k)) d.tetapan[k] = localStorage.getItem(k); }
    return new Promise(function (ok) {
      if (!indexedDB.databases) { ok(d); return; }
      indexedDB.databases().then(function (s) {
        if (!s.some(function (x) { return x.name === 'setempat'; })) { ok(d); return; } var r = indexedDB.open('setempat'); r.onerror = function () { ok(d); };
        r.onsuccess = function () { try { var x = r.result.transaction(['invois', 'pelanggan']); ['invois', 'pelanggan'].forEach(function (n) { var q = x.objectStore(n).getAll(); q.onsuccess = function () { d.rekod[n] = q.result; }; }); x.oncomplete = function () { r.result.close(); ok(d); }; x.onerror = function () { ok(d); }; } catch (e) { ok(d); } };
      }, function () { ok(d); });
    });
  }
  function simpan() { data().then(function (d) { var a = document.createElement('a'), u = URL.createObjectURL(new Blob([JSON.stringify(d)], { type: 'application/json' })), w = new Date(); a.href = u; a.download = 'Setempat-salinan-' + w.getFullYear() + '-' + ('0' + (w.getMonth() + 1)).slice(-2) + '-' + ('0' + w.getDate()).slice(-2) + '.json'; a.click(); setTimeout(function () { URL.revokeObjectURL(u); }, 60000); }); }
  function tunjuk() {
    if (siap || kotak) return; if (!document.body) { addEventListener('DOMContentLoaded', tunjuk); return; }
    function buat(n, teks, gaya) { var e = document.createElement(n); e.textContent = teks; e.style.cssText = gaya; return e; }
    var asas = 'font:400 17px/1.45 Schibsted,system-ui,sans-serif;', btn = asas + 'display:block;width:100%;min-height:54px;margin:0 0 10px;border:0;border-radius:14px;font-weight:700;cursor:pointer;', luar = !navigator.onLine;
    kotak = document.createElement('div'); kotak.id = 'pulih'; kotak.setAttribute('role', 'alertdialog'); kotak.setAttribute('aria-labelledby', 'pulih-kepala'); kotak.style.cssText = asas + 'position:fixed;inset:0;z-index:2147483647;display:flex;flex-direction:column;justify-content:center;padding:28px 24px;overflow:auto;background:light-dark(#fff,#0A1024);color:light-dark(#0B1230,#fff)';
    var h = buat('h1', luar ? t('Tiada internet', 'No internet') : t('App tak dapat dibuka', "The app couldn't open"), asas + 'margin:0 0 8px;font-size:27px;line-height:1.15;font-weight:800'); h.id = 'pulih-kepala';
    var a = buat('p', luar ? t('Setempat perlukan internet untuk dibuka kali ini.', 'Setempat needs the internet to open this time.') : t('Mungkin ada masalah pada kemas kini terakhir. Data awak masih selamat dalam telefon ini.', 'The last update may have a problem. Your data is still safe on this phone.'), 'margin:0 0 22px'), isi = buat('div', '', 'width:100%;max-width:420px;margin:0 auto');
    var lama = buat('button', t('Guna versi sebelum ini', 'Use the previous version'), btn + 'background:#1747D1;color:#fff'), cuba = buat('button', t('Cuba semula', 'Try again'), btn + 'background:light-dark(#DDE6FB,#1F2B59);color:inherit'), salin = buat('button', t('Simpan data saya', 'Save my data'), btn + 'background:light-dark(#DDE6FB,#1F2B59);color:inherit');
    lama.hidden = true; lama.onclick = function () { lama.disabled = true; hantar({ jenis: 'balik' }).then(function () { location.reload(); }); }; cuba.onclick = function () { location.reload(); }; salin.onclick = simpan; [lama, cuba, salin].forEach(function (b) { b.type = 'button'; });
    isi.append(h, a, lama, cuba, salin, buat('p', sebab && sebab !== 'lambat' ? sebab : '', 'margin:14px 0 0;font-size:13.5px;opacity:.7;overflow-wrap:anywhere')); kotak.append(isi); document.body.append(kotak);
    if (!luar) hantar({ jenis: 'ada-lama' }).then(function (ada) { if (ada) { lama.hidden = false; } });
  }
})();
