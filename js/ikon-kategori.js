// Ikon garis untuk kategori Trend, dilukis khas untuk Setempat. Setiap satu: kata kunci nama kategori, kemudian laluan SVG dalam kotak 24.
const SET = {
  dompet: ['ewallet e-wallet wallet dompet tng touch boost cashback duit', '<path d="M4 7.5A2.5 2.5 0 0 1 6.5 5H17v3"/><rect x="4" y="8" width="16" height="11.5" rx="2.5"/><path d="M20 12H16.2a1.8 1.8 0 0 0 0 3.6H20"/>'],
  bayar: ['ewallet e-wallet qr bayar bayaran pay duitnow app telefon', '<rect x="6.5" y="3" width="11" height="18" rx="2.5"/><path d="M9.8 11.8L11.4 13.4L14.4 10"/><path d="M11 18H13"/>'],
  syiling: ['ewallet duit wang cashback simpanan tunai elaun gaji pendapatan', '<circle cx="12" cy="12" r="8.5"/><path d="M14.6 9.3C14 8.4 13.1 8 12 8c-1.5 0-2.6.8-2.6 2s1 1.7 2.6 2 2.7.9 2.7 2.1S13.600 16 12 16c-1.200 0-2.200-.5-2.800-1.400M12 6.500V8M12 16v1.500"/>'],
  bank: ['bank perbankan akaun maybank cimb digital', '<path d="M3.500 9.500L12 4.500L20.500 9.500Z"/><path d="M6 12.500V17M10 12.500V17M14 12.500V17M18 12.500V17M4 20H20"/>'],
  tabung: ['simpanan tabung bank jimat bajet asb haji saving', '<path d="M4.500 12.500C4.500 9.500 7.600 7.500 11.500 7.500c1 0 2 .1 2.900.4L17.500 6v3.300c.8.600 1.400 1.400 1.700 2.200H21v4h-2.200c-.5.700-1.200 1.300-2 1.800V20h-3v-1.500h-3.600V20h-3v-2.500C5.500 16.400 4.500 14.600 4.500 12.500Z"/><path d="M15.500 12H15.600M9.500 10.500H12.500"/>'],
  naik: ['pelaburan labur saham invest kripto trading untung dividen unit amanah bisnes', '<path d="M4 17L9.500 11.500L13 15L20 7.500"/><path d="M15 7.500H20V12.500"/>'],
  palang: ['pelaburan saham bursa statistik data dividen kewangan', '<path d="M5 20V13M12 20V5M19 20V9.500"/>'],
  bitcoin: ['kripto crypto bitcoin pelaburan luno blockchain', '<circle cx="12" cy="12" r="8.500"/><path d="M9.800 8V16M9.800 8H12.600a2 2 0 0 1 0 4H9.800M12.800 12a2 2 0 0 1 0 4H9.800M11.500 6.500V8M11.500 16V17.500"/>'],
  emas: ['emas gold pelaburan dinar perak', '<path d="M8.500 6H15.500L17.500 12H6.500Z"/><path d="M5 13.500H10.500L12 19H3.500ZM13.500 13.500H19L20.500 19H12"/>'],
  kad: ['kad kredit card debit bank hutang visa', '<rect x="3.500" y="5.500" width="17" height="13" rx="2.500"/><path d="M3.500 10H20.500M7 15H10.500"/>'],
  tangan: ['pinjaman loan hutang bantuan zakat derma ptptn', '<path d="M3.500 13.500H6L9.500 12.500L13.500 14.500a1.300 1.300 0 0 1-1 2.400H10M13.500 15.500L18.500 13a1.500 1.500 0 0 1 1.500 2.500L13.500 20L3.500 18.500"/><circle cx="14" cy="7" r="3"/>'],
  kerajaan: ['bantuan kerajaan gov str sumbangan kwsp perkeso rahmah mykad', '<path d="M4 20H20M5.500 20V12H18.500V20M5.500 12C5.500 8.500 8.500 6.500 12 6.500S18.500 8.500 18.500 12M12 6.500V3.500M10 20V16a2 2 0 0 1 4 0V20"/>'],
  hadiah: ['hadiah bantuan rewards ganjaran referral promosi percuma bonus voucher', '<rect x="4" y="11" width="16" height="9" rx="1.500"/><path d="M3 8H21V11H3ZM12 8V20M12 8C9 8 7.500 6.800 7.500 5.500S9.500 3.500 12 8C14.500 3.500 16.500 4.200 16.500 5.500S15 8 12 8Z"/>'],
  cukai: ['cukai tax lhdn hasil e-filing resit invois', '<path d="M6 3.500H18V20.500L15 18.500L12 20.500L9 18.500L6 20.500Z"/><path d="M9.500 13.500L14.500 8.500M9.700 8.700H9.800M14.200 13.300H14.300"/>'],
  kalkulator: ['cukai kira kalkulator bajet pinjaman akaun faedah', '<rect x="5.500" y="3.500" width="13" height="17" rx="2"/><path d="M8.500 7.500H15.500M8.700 12H8.800M12 12H12.100M15.300 12H15.400M8.700 16H8.800M12 16H12.100M15.300 16H15.400"/>'],
  beg: ['shopping beli belah shopee lazada kedai jualan fesyen', '<path d="M5.500 8H18.500L19.500 20.500H4.500Z"/><path d="M8.500 10.500V7.500a3.500 3.500 0 0 1 7 0V10.500"/>'],
  troli: ['shopping barang dapur runcit pasar raya beli online', '<path d="M3 4.500H5.500L8 15.500H18L20 8H6.300"/><circle cx="9" cy="19" r="1.400"/><circle cx="17" cy="19" r="1.400"/>'],
  tanda: ['shopping promosi diskaun tawaran murah harga jualan', '<path d="M4 4.500H11.500L20 13L13 20L4 11.500Z"/><path d="M8 8.300H8.100"/>'],
  isyarat: ['telco internet data sim prabayar celcom maxis unifi wifi talian', '<path d="M5 20V16.500M9.700 20V13M14.300 20V9M19 20V4.500"/>'],
  sim: ['telco sim telefon prabayar esim nombor', '<path d="M7 3.500H14L18 7.500V20.500H7Z"/><rect x="10" y="11.500" width="5" height="5.500" rx="1"/>'],
  telefon: ['telefon gajet phone telco android iphone aplikasi app', '<rect x="6.500" y="3" width="11" height="18" rx="2.500"/><path d="M11 17.800H13"/>'],
  kereta: ['transport kereta pengangkutan grab minyak petrol auto lesen jpj roadtax', '<path d="M4 16.500V12.500L6 7.500H18L20 12.500V16.500ZM4 12.500H20M5.500 16.500V19M18.500 16.500V19M7.500 14.500H7.600M16.400 14.500H16.500"/>'],
  bas: ['transport bas tren lrt mrt rapid pengangkutan awam tiket', '<rect x="5" y="4" width="14" height="13.500" rx="2.500"/><path d="M5 11.500H19M8 17.500V20M16 17.500V20M8.300 14.500H8.400M15.600 14.500H15.700"/>'],
  kapalterbang: ['travel melancong pelancongan flight tiket cuti umrah haji luar negara', '<path d="M10 13.500L3.500 11.500V9.800L10 10V6a2 2 0 0 1 4 0V10L20.500 9.800V11.500L14 13.500V17.500L16.500 19.300V20.500L12 19.500L7.500 20.500V19.300L10 17.500Z"/>'],
  rumah: ['rumah hartanah sewa perumahan utiliti bil', '<path d="M4 11.500L12 4.500L20 11.500M6 10V19.500H18V10M10 19.500V14.500H14V19.500"/>'],
  kilat: ['bil elektrik utiliti tnb air api cas petua', '<path d="M13.500 3L5.500 13.500H11.500L10.500 21L18.500 10.500H12.500Z"/>'],
  makan: ['makanan food makan resepi restoran masak delivery', '<path d="M7 3.500V9a2.500 2.500 0 0 0 5 0V3.500M9.500 3.500V20.500M17.500 20.500V3.500C15.500 5 14.500 8 14.500 12.500H17.500"/>'],
  perisai: ['insurans takaful keselamatan scam penipuan selamat medical', '<path d="M12 3.500L19 6V11.500C19 16 16 19 12 20.500C8 19 5 16 5 11.500V6Z"/><path d="M9 12L11.200 14.200L15 10"/>'],
  hati: ['kesihatan health medical hospital klinik sihat keluarga', '<path d="M12 19.500C7 16 4 13 4 9.500A4 4 0 0 1 12 8a4 4 0 0 1 8 1.500C20 13 17 16 12 19.500Z"/>'],
  topi: ['pendidikan belajar kursus universiti pelajar ptptn sekolah tutorial biasiswa', '<path d="M2.500 9.500L12 5L21.500 9.500L12 14Z"/><path d="M6.500 11.500V16.500C9.500 19 14.500 19 17.500 16.500V11.500M21.500 9.500V14.500"/>'],
  begkerja: ['kerja side income job bisnes perniagaan freelance pendapatan', '<rect x="3.500" y="7.500" width="17" height="12" rx="2.500"/><path d="M9 7.500V5.500a1.500 1.500 0 0 1 1.500-1.500h3A1.500 1.500 0 0 1 15 5.500V7.500M3.500 12.500H20.500"/>'],
  main: ['video youtube tiktok hiburan filem streaming tutorial konten', '<rect x="3.500" y="5" width="17" height="14" rx="3"/><path d="M10 9V15L15.500 12Z"/>'],
  permainan: ['game permainan gaming hiburan esport', '<path d="M7.500 7.500H16.500a5 5 0 0 1 4.500 6c-.500 3-2.500 4.500-4.500 2.500L15 14.500H9L7.500 16c-2 2-4 .500-4.500-2.500a5 5 0 0 1 4.500-6ZM8 9.800V12.200M6.800 11H9.200M15.800 11H15.900"/>'],
  mentol: ['petua tips idea tutorial cara panduan', '<path d="M9 17.500H15M10 20.500H14M9 17.500C9 15 6.500 14 6.500 10a5.500 5.500 0 0 1 11 0C17.500 14 15 15 15 17.500"/>'],
  robot: ['ai teknologi software chatgpt digital app', '<rect x="5" y="8" width="14" height="11" rx="3"/><path d="M12 8V4.500M9.500 13H9.600M14.400 13H14.500M10 16H14M3 12.500V15M21 12.500V15"/>'],
  bintang: ['review ulasan terbaik popular umum', '<path d="M12 4L14.500 9.300L20.200 10L16 14L17.100 19.700L12 16.900L6.900 19.700L8 14L3.800 10L9.500 9.300Z"/>'],
  masjid: ['islam haji umrah zakat wakaf patuh syariah ramadan raya', '<path d="M14.500 5A8 8 0 1 0 19.500 15.500A6.500 6.500 0 0 1 14.500 5Z"/><path d="M18 5.500L18.700 7.300L20.500 8L18.700 8.700L18 10.500L17.300 8.700L15.500 8L17.300 7.300Z"/>'],
  folder: ['lain umum pelbagai misc', '<path d="M3.500 6.500H9.500L11.500 9H20.500V19H3.500Z"/>'],
};
export const senaraiIkon = Object.keys(SET);
export const svgIkon = (id) => (SET[id] ? `<svg viewBox="0 0 24 24" aria-hidden="true">${SET[id][1]}</svg>` : '');
/** Ikon yang sepadan dengan nama, paling sesuai dahulu. Perkataan penuh lebih kuat daripada sebahagian; kata kunci awal lebih kuat daripada yang kemudian. */
export function cadangIkon(nama) {
  const kata = nama.toLowerCase().split(/[^\p{L}\p{N}]+/u).filter((x) => x.length > 1), penuh = nama.toLowerCase();
  return senaraiIkon.map((id) => {
    let skor = 0; SET[id][0].split(' ').forEach((k, i) => { if (penuh === k || kata.includes(k)) skor += 10 - Math.min(6, i); else if (k.length > 3 && kata.some((x) => x.length > 3 && (x.startsWith(k) || k.startsWith(x)))) skor += 4 - Math.min(3, i * 0.5); }); return [id, skor];
  }).filter((x) => x[1] > 0).sort((a, b) => b[1] - a[1]).map((x) => x[0]);
}
