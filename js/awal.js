// Dijalankan sebelum paparan pertama: petak di skrin utama masuk berperingkat sekali bagi setiap kali app dibuka (js/sentuhan.js memulakannya).
try {
  if (['', '#', '#utama'].includes(location.hash) && !sessionStorage.getItem('setempat-masuk') && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
    document.documentElement.classList.add('masuk'); setTimeout(function () { document.documentElement.classList.remove('masuk'); }, 2500); // jika app gagal dimuat, petak tetap keluar
  }
  sessionStorage.setItem('setempat-masuk', '1');
} catch (e) { /* simpanan disekat: terus papar */ }
