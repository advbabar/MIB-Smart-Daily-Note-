import { addDays, dayNumber, YMD } from './dates';

/**
 * Tabular (civil) Hijri calendar. It is arithmetic, not moon sighting, so it can differ
 * from the announced date by a day or two; the user corrects it with `offset` (-2..+2).
 */
export const HIJRI_MONTHS = ['محرم', 'صفر', 'ربيع الأول', 'ربيع الآخر', 'جمادى الأولى', 'جمادى الآخرة', 'رجب', 'شعبان', 'رمضان', 'شوال', 'ذو القعدة', 'ذو الحجة'];

export const clampOffset = (n: number) => Math.max(-2, Math.min(2, Math.trunc(n) || 0));

export function toHijri(ymd: YMD, offset = 0) {
  const jdn = dayNumber(addDays(ymd, clampOffset(offset))) + 2440588;
  let l = jdn - 1948440 + 10632;
  const n = Math.floor((l - 1) / 10631);
  l = l - 10631 * n + 354;
  const j =
    Math.floor((10985 - l) / 5316) * Math.floor((50 * l) / 17719) +
    Math.floor(l / 5670) * Math.floor((43 * l) / 15238);
  l = l - Math.floor((30 - j) / 15) * Math.floor((17719 * j) / 50) - Math.floor(j / 16) * Math.floor((15238 * j) / 43) + 29;
  const month = Math.floor((24 * l) / 709);
  const day = l - Math.floor((709 * month) / 24);
  return { day, month, year: 30 * n + j - 30 };
}

const arabicDigits = (n: number) => String(n).replace(/\d/g, (c) => '٠١٢٣٤٥٦٧٨٩'[Number(c)]);

export function formatHijri(ymd: YMD, offset = 0) {
  const h = toHijri(ymd, offset);
  return `${arabicDigits(h.day)} ${HIJRI_MONTHS[h.month - 1]} ${arabicDigits(h.year)} هـ`;
}
