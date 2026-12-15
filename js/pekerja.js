// Jalankan model di luar halaman utama supaya skrin tak beku.
importScripts('enjin.js');
onmessage = async ({ data: { id, nama, rgba, asas } }) => {
  let peringkat = 'muat';
  try {
    const maju = (n, j) => postMessage({ id, maju: [n, j] });
    await Enjin.sedia(nama, asas, maju);
    peringkat = 'jalan';
    postMessage({ id, sedia: true });
    const hasil = await Enjin.jalan(nama, rgba, asas);
    postMessage({ id, hasil }, [hasil.buffer]);
  } catch (e) { postMessage({ id, ralat: String(e?.message || e), peringkat }); }
};
