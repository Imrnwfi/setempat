// Hantar catatan ke kalendar telefon, supaya telefon sendiri yang memberi peringatan. Android dan komputer: Google Calendar. iPhone: fail .ics.
import { hariLain, tempatan } from './tarikh.js';
import { muatTurun } from './util.js';

export const EPAL = /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
const rapat = (t) => t.replace(/-/g, ''), tolak = (t, n) => tempatan(hariLain(n, new Date(`${t}T12:00`)));
/** Peraturan ulangan. Tarikh 29 hingga 31 jatuh pada hari terakhir bulan pendek, sama seperti Kalendar Setempat. */
export function peraturan(x) {
  const [, b, d] = x.tarikh.split('-').map(Number); if (x.ulang === 'minggu') return 'FREQ=WEEKLY';
  if (x.ulang === 'bulan') return `FREQ=MONTHLY${d < 29 ? '' : d === 31 ? ';BYMONTHDAY=-1' : `;BYMONTHDAY=${d === 30 ? '28,29,30' : '28,29'};BYSETPOS=-1`}`;
  return x.ulang === 'tahun' ? `FREQ=YEARLY${b === 2 && d === 29 ? ';BYMONTH=2;BYMONTHDAY=-1' : ''}` : '';
}
/** Mula dan tamat. Ada masa: 30 minit. Tiada masa: sepanjang hari, tamat pada hari berikutnya mengikut format kalendar. */
function julat(x) {
  const akhir = tolak(x.tarikh, (x.hari || 1) - 1); if (!x.masa) return [rapat(x.tarikh), rapat(tolak(akhir, 1))];
  const e = new Date(`${akhir}T${x.masa}`); e.setMinutes(e.getMinutes() + 30); return [`${rapat(x.tarikh)}T${x.masa.replace(':', '')}00`, `${rapat(tempatan(e))}T${String(e.getHours()).padStart(2, '0')}${String(e.getMinutes()).padStart(2, '0')}00`];
}
export function linkGoogle(x) {
  const [a, b] = julat(x), r = peraturan(x), q = new URLSearchParams({ action: 'TEMPLATE', text: x.teks, dates: `${a}/${b}`, ctz: Intl.DateTimeFormat().resolvedOptions().timeZone || 'Asia/Kuala_Lumpur' }); if (r) q.set('recur', `RRULE:${r}`); return `https://calendar.google.com/calendar/render?${q}`;
}
const lari = (t) => t.replace(/[\\;,]/g, '\\$&').replace(/\r?\n/g, '\\n');
function lipat(b) { const h = []; let s = '', n = 0; for (const c of b) { const k = new TextEncoder().encode(c).length; if (n + k > 73) { h.push(s); s = ' '; n = 1; } s += c; n += k; } return [...h, s].join('\r\n'); } // had 75 bait sebaris
/** senarai: [id, rekod]. Peringatan: 30 minit awal jika ada masa, 9 pagi hari itu jika tiada. */
export function failIcs(senarai) {
  const cap = `${new Date().toISOString().slice(0, 19).replace(/[-:]/g, '')}Z`, b = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Setempat//Kalendar//MS', 'CALSCALE:GREGORIAN'];
  for (const [id, x] of senarai) { const [m, t] = julat(x), r = peraturan(x), j = x.masa ? '' : ';VALUE=DATE'; b.push('BEGIN:VEVENT', `UID:${id}@setempat`, `DTSTAMP:${cap}`, `DTSTART${j}:${m}`, `DTEND${j}:${t}`, ...(r ? [`RRULE:${r}`] : []), `SUMMARY:${lari(x.teks)}`, 'BEGIN:VALARM', 'ACTION:DISPLAY', `DESCRIPTION:${lari(x.teks)}`, `TRIGGER:${x.masa ? '-PT30M' : 'PT9H'}`, 'END:VALARM', 'END:VEVENT'); }
  return `${[...b, 'END:VCALENDAR'].map(lipat).join('\r\n')}\r\n`;
}
export const simpanIcs = (senarai, nama) => muatTurun(new Blob([failIcs(senarai)], { type: 'text/calendar' }), nama);
export function hantarTelefon(id, x) { if (EPAL) simpanIcs([[id, x]], 'Catatan-Setempat.ics'); else Object.assign(document.createElement('a'), { href: linkGoogle(x), target: '_blank', rel: 'noopener' }).click(); }
